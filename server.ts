import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import * as XLSX from 'xlsx';
import { BIHAR_DISTRICTS, BIHAR_DISTRICT_NAMES, getDistrictInfo } from './src/data/biharDistricts';
import { DEMO_MANDI_RECORDS } from './src/data/mandiReferenceData';
import type {
  AgriculturalSeason,
  CropProductionRecord,
  DatasetValidationReport,
  MandiPriceRecord,
  WeatherDayForecast,
} from './src/types/agri';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function wmoWeatherLabel(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code <= 3) return 'Partly Cloudy';
  if (code === 45 || code === 48) return 'Fog / Mist';
  if (code >= 51 && code <= 57) return 'Light Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Sleet / Hail';
  if (code >= 80 && code <= 82) return 'Rain Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Variable Clouds';
}

function getBaseUrl(req: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && configured !== 'MY_APP_URL') {
    return configured.replace(/\/+$/, '');
  }
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  const host = req.headers['x-forwarded-host'] || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`.replace(/\/+$/, '');
}

const PUBLIC_SEO_ROUTES = [
  '/',
  '/crop-planner',
  '/disease-detection',
  '/smart-irrigation',
  '/pest-management',
  '/weather-advisory',
  '/mandi-prices',
  '/profit-calculator',
  '/harvest-management',
  '/farming-assistant',
  '/bihar-government-schemes',
  '/about',
  '/contact',
];

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '15mb' }));

  // Health endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    const hasGeminiKey = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );
    const hasDataGovKey = Boolean(process.env.DATA_GOV_API_KEY?.trim());
    res.json({
      status: 'ok',
      geminiConfigured: hasGeminiKey,
      dataGovConfigured: hasDataGovKey,
      weatherProvider: 'Open-Meteo Live Forecast API',
    });
  });

  // SEO robots.txt
  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    const body = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      'Disallow: /datasets',
      'Disallow: /reports',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
    ].join('\n');
    res.type('text/plain').send(body);
  });

  // SEO sitemap.xml
  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    const today = new Date().toISOString().split('T')[0];
    const urls = PUBLIC_SEO_ROUTES.map(
      (route) => `  <url>
    <loc>${baseUrl}${route}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${route === '/' ? 'daily' : 'weekly'}</changefreq>
    <priority>${route === '/' ? '1.0' : '0.8'}</priority>
  </url>`
    ).join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;
    res.type('application/xml').send(xml);
  });

  // Live Weather API (Open-Meteo + Historical IMD/DES Normal Rainfall Baseline)
  app.get('/api/weather', async (req: Request, res: Response) => {
    try {
      const requestedDistrict = String(req.query.district || 'Patna').trim();
      const districtInfo = getDistrictInfo(requestedDistrict);

      const url = new URL('https://api.open-meteo.com/v1/forecast');
      url.searchParams.set('latitude', String(districtInfo.lat));
      url.searchParams.set('longitude', String(districtInfo.lon));
      url.searchParams.set(
        'current',
        'temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m'
      );
      url.searchParams.set(
        'daily',
        'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max'
      );
      url.searchParams.set('timezone', 'Asia/Kolkata');
      url.searchParams.set('forecast_days', '7');

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const upstream = await fetch(url.toString(), { signal: controller.signal });
      clearTimeout(timeout);

      if (!upstream.ok) {
        return res.status(502).json({
          error: `Weather upstream returned HTTP ${upstream.status}. Live weather is currently unavailable.`,
          district: districtInfo.name,
        });
      }

      const payload = (await upstream.json()) as {
        current?: {
          temperature_2m: number;
          relative_humidity_2m: number;
          precipitation: number;
          weather_code: number;
          wind_speed_10m: number;
        };
        daily?: {
          time: string[];
          weather_code: number[];
          temperature_2m_max: number[];
          temperature_2m_min: number[];
          precipitation_sum: number[];
          precipitation_probability_max: number[];
        };
      };

      if (!payload.current || !payload.daily) {
        return res.status(502).json({
          error: 'Weather provider returned an incomplete forecast payload.',
        });
      }

      const dailyForecast: WeatherDayForecast[] = payload.daily.time.map((date, idx) => {
        const code = payload.daily!.weather_code[idx] ?? 0;
        return {
          date,
          tempMaxC: Math.round((payload.daily!.temperature_2m_max[idx] ?? 0) * 10) / 10,
          tempMinC: Math.round((payload.daily!.temperature_2m_min[idx] ?? 0) * 10) / 10,
          precipitationMm: Math.round((payload.daily!.precipitation_sum[idx] ?? 0) * 10) / 10,
          precipitationProbPct: Math.round(payload.daily!.precipitation_probability_max[idx] ?? 0),
          weatherCode: code,
          weatherLabel: wmoWeatherLabel(code),
        };
      });

      return res.json({
        district: districtInfo.name,
        agroZone: districtInfo.zone,
        lat: districtInfo.lat,
        lon: districtInfo.lon,
        isLive: true,
        source: 'Open-Meteo Live Meteorological Forecast API (Asia/Kolkata)',
        fetchedAt: new Date().toISOString(),
        current: {
          temperatureC: payload.current.temperature_2m,
          relativeHumidityPct: payload.current.relative_humidity_2m,
          windSpeedKmh: payload.current.wind_speed_10m,
          precipitationMm: payload.current.precipitation,
          weatherCode: payload.current.weather_code,
          weatherLabel: wmoWeatherLabel(payload.current.weather_code),
        },
        dailyForecast,
        historicalReference: {
          normalAnnualRainfallMm: districtInfo.normalAnnualRainfallMm,
          normalMonsoonRainfallMm: districtInfo.normalMonsoonRainfallMm,
          source: 'IMD & Bihar Directorate of Economics and Statistics Long-Period Average',
          note: 'Historical long-period average (LPA) rainfall baseline is shown separately from live 7-day forecast.',
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown weather API error';
      return res.status(503).json({
        error: `Unable to fetch live weather right now (${msg}). Historical normal rainfall remains available in Bihar reference data.`,
      });
    }
  });

  // Mandi Prices API (data.gov.in AGMARKNET if DATA_GOV_API_KEY configured; honest DEMO DATA fallback otherwise)
  app.get('/api/mandi', async (req: Request, res: Response) => {
    const districtFilter = String(req.query.district || 'All').trim();
    const commodityFilter = String(req.query.commodity || 'All').trim();
    const categoryFilter = String(req.query.category || 'All').trim();

    const apiKey = process.env.DATA_GOV_API_KEY?.trim();

    if (apiKey) {
      try {
        const url = new URL(
          'https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070'
        );
        url.searchParams.set('api-key', apiKey);
        url.searchParams.set('format', 'json');
        url.searchParams.set('limit', '100');
        url.searchParams.set('filters[state]', 'Bihar');
        if (districtFilter !== 'All') {
          url.searchParams.set('filters[district]', districtFilter);
        }
        if (commodityFilter !== 'All') {
          url.searchParams.set('filters[commodity]', commodityFilter);
        }

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        const upstream = await fetch(url.toString(), { signal: controller.signal });
        clearTimeout(timeout);

        if (upstream.ok) {
          const data = (await upstream.json()) as {
            records?: Array<Record<string, string>>;
          };
          if (Array.isArray(data.records) && data.records.length > 0) {
            const liveRecords: MandiPriceRecord[] = data.records.map((rec, idx) => ({
              id: `live-${idx}-${rec.market || 'mandi'}`,
              district: rec.district || 'Unknown',
              market: rec.market || 'APMC Market',
              commodity: rec.commodity || 'Unknown',
              category: rec.variety || 'Agricultural Commodity',
              date: rec.arrival_date || new Date().toISOString().split('T')[0],
              minPrice: Number(rec.min_price) || 0,
              maxPrice: Number(rec.max_price) || 0,
              modalPrice: Number(rec.modal_price) || 0,
              unit: 'INR / Quintal',
              source: 'Official data.gov.in AGMARKNET Daily Price API',
              isDemo: false,
            }));

            return res.json({
              isDemo: false,
              source: 'Official data.gov.in AGMARKNET Daily Price API',
              records: liveRecords,
            });
          }
        }
      } catch (err) {
        console.error('data.gov.in AGMARKNET fetch error:', err);
      }
    }

    // Honest DEMO DATA fallback when DATA_GOV_API_KEY is not configured or returns no Bihar rows today
    const filtered = DEMO_MANDI_RECORDS.filter((rec) => {
      if (districtFilter !== 'All' && rec.district.toLowerCase() !== districtFilter.toLowerCase()) {
        return false;
      }
      if (
        commodityFilter !== 'All' &&
        !rec.commodity.toLowerCase().includes(commodityFilter.toLowerCase())
      ) {
        return false;
      }
      if (
        categoryFilter !== 'All' &&
        rec.category.toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }
      return true;
    });

    return res.json({
      isDemo: true,
      source:
        'DEMO DATA (Historical AGMARKNET Reference Snapshot — Set DATA_GOV_API_KEY in Secrets for live daily mandi feeds)',
      records: filtered,
    });
  });

  // FasalDoctor AI: Crop Disease Vision Analysis via Gemini
  app.post('/api/ai/disease', async (req: Request, res: Response) => {
    const ai = createGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to run FasalDoctor AI image diagnosis.',
      });
    }

    try {
      const { imageBase64, mimeType, cropHint, district, notes } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        cropHint?: string;
        district?: string;
        notes?: string;
      };

      if (!imageBase64 || typeof imageBase64 !== 'string') {
        return res.status(400).json({ error: 'Valid base64 image data is required.' });
      }
      const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
      const safeMime = allowedMimes.includes(mimeType || '') ? mimeType! : 'image/jpeg';
      const cleanedBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');

      const prompt = [
        'Analyze this crop/leaf photograph for visible plant disease, nutrient deficiency, or physiological stress.',
        cropHint ? `Farmer-reported crop: ${cropHint}.` : '',
        district ? `Region context: ${district} district, Bihar, India.` : '',
        notes ? `Observed field notes: ${notes}.` : '',
        'Be strictly evidence-based: describe only symptoms visible in the image.',
        'If the image is unclear, non-plant, or healthy, state that clearly and set severity to "Uncertain" or "Low".',
        'Do not invent certainty percentages; explain confidence qualitatively and provide alternative explanations.',
        'Respond in clear, plain English only.',
      ]
        .filter(Boolean)
        .join(' ');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: { mimeType: safeMime, data: cleanedBase64 } },
            { text: prompt },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are FasalDoctor AI, an agricultural plant pathology assistant for Bihar farmers. Communicate strictly in English. Never fabricate lab confirmation or exact numeric confidence percentages. Always advise verification by a Krishi Vigyan Kendra (KVK) agronomist before chemical spraying.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              diseaseName: { type: Type.STRING },
              cropDetected: { type: Type.STRING },
              severity: { type: Type.STRING },
              confidenceNote: { type: Type.STRING },
              visibleSymptoms: { type: Type.ARRAY, items: { type: Type.STRING } },
              possibleCauses: { type: Type.ARRAY, items: { type: Type.STRING } },
              alternativeExplanations: { type: Type.ARRAY, items: { type: Type.STRING } },
              preventionSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
              safeNextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
              expertVerificationWarning: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json({
        ...parsed,
        datasetDisclosure:
          'Visual diagnosis uses general botanical pathology patterns (broad multi-region reference knowledge such as PlantVillage-class symptoms, not a Bihar-exclusive lab specimen archive). Field confirmation with local KVK / Block Agriculture Officer is recommended.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Vision analysis failed';
      return res.status(500).json({
        error: `FasalDoctor AI analysis failed: ${msg}`,
      });
    }
  });

  // PestGuard AI: Pest Image Identification via Gemini
  app.post('/api/ai/pest', async (req: Request, res: Response) => {
    const ai = createGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to run PestGuard AI.',
      });
    }

    try {
      const { imageBase64, mimeType, cropHint, district } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        cropHint?: string;
        district?: string;
      };

      if (!imageBase64) {
        return res.status(400).json({ error: 'Pest image data is required.' });
      }
      const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
      const safeMime = allowedMimes.includes(mimeType || '') ? mimeType! : 'image/jpeg';
      const cleanedBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: { mimeType: safeMime, data: cleanedBase64 } },
            {
              text: `Identify the agricultural pest or insect damage visible in this image. Crop context: ${
                cropHint || 'Unspecified'
              }. District: ${district || 'Bihar'}. Be honest about visual uncertainty and prioritize Integrated Pest Management (IPM). Respond in English only.`,
            },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are PestGuard AI for Bihar farmers. Answer strictly in English. Never guarantee species identification from a single photo. Recommend safe non-chemical IPM practices first and KVK validation before restricted pesticides.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              pestName: { type: Type.STRING },
              cropContext: { type: Type.STRING },
              confidenceNote: { type: Type.STRING },
              visibleIndicators: { type: Type.ARRAY, items: { type: Type.STRING } },
              possibleSymptoms: { type: Type.ARRAY, items: { type: Type.STRING } },
              ipmPrevention: { type: Type.ARRAY, items: { type: Type.STRING } },
              safeActions: { type: Type.ARRAY, items: { type: Type.STRING } },
              uncertaintyWarning: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Pest analysis failed';
      return res.status(500).json({ error: `PestGuard AI failed: ${msg}` });
    }
  });

  // Smart Crop Recommendation (Data-grounded + Gemini Agronomic Explanation)
  app.post('/api/ai/crop-recommendation', async (req: Request, res: Response) => {
    const ai = createGeminiClient();
    const {
      district,
      block,
      farmSizeAcres,
      soilType,
      season,
      irrigationAvailable,
      waterAvailability,
      preference,
      districtStats,
    } = req.body as {
      district: string;
      block?: string;
      farmSizeAcres: number;
      soilType: string;
      season: string;
      irrigationAvailable: boolean;
      waterAvailability: string;
      preference?: string;
      districtStats: Array<{
        crop: string;
        season: string;
        totalProductionTonnes: number;
        weightedYieldKgPerHa: number;
        totalAreaHectares: number;
      }>;
    };

    if (!ai) {
      return res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to generate AI crop recommendation explanations.',
      });
    }

    try {
      const districtInfo = getDistrictInfo(district);
      const statsText = (districtStats || [])
        .map(
          (s) =>
            `${s.crop} (${s.season}): ${s.totalProductionTonnes} tonnes, avg yield ${s.weightedYieldKgPerHa} kg/ha, area ${s.totalAreaHectares} ha`
        )
        .join('; ');

      const prompt = `Provide structured crop planning advice in English for a farmer in ${districtInfo.name} district (${districtInfo.zone}), Bihar.
Inputs: Block=${block || 'Not specified (district-level stats only)'}, Farm Size=${farmSizeAcres} acres, Soil=${soilType}, Season=${season}, Irrigation=${irrigationAvailable ? 'Available' : 'Rainfed / Limited'}, Water=${waterAvailability}, Preference=${preference || 'None'}.
District Normal Rainfall: ${districtInfo.normalAnnualRainfallMm} mm/year (${districtInfo.normalMonsoonRainfallMm} mm monsoon).
Verified Historical District Crop Records (Bihar DES reference): ${statsText || 'No records matching filter'}.
Rules:
1. Recommend up to 3 suitable crops grounded in the season, water availability, and Bihar agro-climatic zone.
2. Explicitly explain why each crop fits and note data limitations (historical district aggregates cannot predict an individual plot's exact yield or profit).
3. Never guarantee profit or yield.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are an agronomist advising Bihar farmers strictly in English. Ground recommendations in the provided Bihar district historical statistics without fabricating block/village data or guaranteeing yield/income.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    crop: { type: Type.STRING },
                    suitabilityRank: { type: Type.INTEGER },
                    waterRequirement: { type: Type.STRING },
                    typicalDurationDays: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                    keyRisks: { type: Type.STRING },
                  },
                },
              },
              dataLimitations: { type: Type.ARRAY, items: { type: Type.STRING } },
              agronomicSummary: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Recommendation error';
      return res.status(500).json({ error: `Crop recommendation failed: ${msg}` });
    }
  });

  // AI Farming Assistant Chat
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const ai = createGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to chat with the AI Farming Assistant.',
      });
    }

    try {
      const { message, history, district, districtContextSummary } = req.body as {
        message?: string;
        history?: Array<{ role: 'user' | 'model'; text: string }>;
        district?: string;
        districtContextSummary?: string;
      };

      if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: 'Message text is required.' });
      }

      const districtInfo = getDistrictInfo(district || 'Patna');
      const systemInstruction = `You are the Bihar KisanSathi AI Farming Assistant.
Respond STRICTLY in English (no Hindi or Hinglish).
Active District Context: ${districtInfo.name} (${districtInfo.zone}), Soils: ${districtInfo.soilTypes.join(', ')}, Normal Rainfall: ${districtInfo.normalAnnualRainfallMm} mm/yr, Irrigation: ${districtInfo.majorIrrigationSource}.
Loaded Dataset Summary: ${districtContextSummary || 'Bihar 38-district DES reference benchmark (2020-21 to 2022-23).'}.
Honesty rules:
- Clearly state when live prices, soil test lab values, or block-level statistics are unavailable.
- Never fabricate government subsidy amounts, eligibility approvals, or guaranteed yields.
- Keep responses practical, structured, and concise for Bihar farmers.`;

      const formattedHistory = (history || []).slice(-10).map((item) => ({
        role: item.role,
        parts: [{ text: item.text }],
      }));

      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        history: formattedHistory,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const response = await chat.sendMessage({ message });
      return res.json({ reply: response.text || 'No response generated.' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Chat error';
      return res.status(500).json({ error: `AI Farming Assistant error: ${msg}` });
    }
  });

  // Dataset Management Pipeline: CSV / XLSX / JSON Parse & 10-Step Validation
  app.post('/api/datasets/parse', (req: Request, res: Response) => {
    try {
      const { fileName, fileBase64, sourceName, agriculturalYear } = req.body as {
        fileName?: string;
        fileBase64?: string;
        sourceName?: string;
        agriculturalYear?: string;
      };

      if (!fileName || !fileBase64) {
        return res.status(400).json({ error: 'fileName and fileBase64 are required.' });
      }

      const ext = fileName.split('.').pop()?.toLowerCase() || '';
      if (!['csv', 'xlsx', 'xls', 'json'].includes(ext)) {
        return res.status(400).json({
          error: 'Unsupported file format. Please upload CSV, XLSX, or JSON files.',
        });
      }

      const buffer = Buffer.from(fileBase64, 'base64');
      let rawRows: Array<Record<string, unknown>> = [];

      if (ext === 'json') {
        const parsed = JSON.parse(buffer.toString('utf8'));
        rawRows = Array.isArray(parsed) ? parsed : Array.isArray(parsed.records) ? parsed.records : [];
      } else {
        const workbook = XLSX.read(buffer, { type: 'buffer' });
        const firstSheet = workbook.SheetNames[0];
        if (!firstSheet) {
          return res.status(400).json({ error: 'Uploaded spreadsheet contains no sheets.' });
        }
        rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[firstSheet], {
          defval: null,
        });
      }

      if (rawRows.length === 0) {
        return res.status(400).json({ error: 'Uploaded dataset has 0 data rows.' });
      }

      const detectedColumns = Object.keys(rawRows[0] || {});
      const columnTypes: Record<string, string> = {};
      const missingValueCounts: Record<string, number> = {};

      for (const col of detectedColumns) {
        missingValueCounts[col] = 0;
        let numCount = 0;
        let strCount = 0;
        for (const row of rawRows) {
          const val = row[col];
          if (val === null || val === undefined || String(val).trim() === '') {
            missingValueCounts[col] += 1;
          } else if (!Number.isNaN(Number(val))) {
            numCount += 1;
          } else {
            strCount += 1;
          }
        }
        columnTypes[col] = numCount > strCount ? 'number' : 'string';
      }

      // Flexible column resolution for Bihar / data.gov.in schemas
      const findCol = (candidates: string[]) =>
        detectedColumns.find((c) =>
          candidates.some((cand) => c.toLowerCase().replace(/[^a-z0-9]/g, '').includes(cand))
        );

      const districtCol = findCol(['district']);
      const cropCol = findCol(['crop', 'commodity']);
      const seasonCol = findCol(['season']);
      const yearCol = findCol(['year', 'cropyear']);
      const areaCol = findCol(['area', 'areahectare']);
      const prodCol = findCol(['production', 'prod']);
      const yieldCol = findCol(['yield']);

      const districtLookup = new Map(BIHAR_DISTRICT_NAMES.map((d) => [d.toLowerCase(), d]));
      const invalidDistrictsSet = new Set<string>();
      const seenKeys = new Set<string>();
      let duplicateCount = 0;
      let invalidNumericRows = 0;
      let invalidYearRows = 0;

      const validRecords: CropProductionRecord[] = [];
      const todayStr = new Date().toISOString().split('T')[0];

      rawRows.forEach((row, idx) => {
        const rawDistrict = districtCol ? String(row[districtCol] ?? '').trim() : '';
        const matchedDistrict = districtLookup.get(rawDistrict.toLowerCase());
        if (rawDistrict && !matchedDistrict) {
          invalidDistrictsSet.add(rawDistrict);
        }

        const crop = cropCol ? String(row[cropCol] ?? '').trim() : '';
        const rawSeason = seasonCol ? String(row[seasonCol] ?? 'Kharif').trim() : 'Kharif';
        const season: AgriculturalSeason = ['kharif', 'rabi', 'zaid', 'whole year'].includes(
          rawSeason.toLowerCase()
        )
          ? ((rawSeason.charAt(0).toUpperCase() + rawSeason.slice(1).toLowerCase()) as AgriculturalSeason)
          : 'Kharif';

        const year = yearCol
          ? String(row[yearCol] ?? agriculturalYear ?? '2022-23').trim()
          : agriculturalYear || '2022-23';

        if (!/^\d{4}(-\d{2,4})?$/.test(year)) {
          invalidYearRows += 1;
        }

        const areaNum = areaCol ? Number(row[areaCol]) : NaN;
        const prodNum = prodCol ? Number(row[prodCol]) : NaN;
        const yieldNum = yieldCol ? Number(row[yieldCol]) : NaN;

        if (Number.isNaN(areaNum) || Number.isNaN(prodNum) || areaNum <= 0 || prodNum < 0) {
          invalidNumericRows += 1;
          return;
        }

        const finalDistrict = matchedDistrict || rawDistrict;
        if (!finalDistrict || !crop) {
          return;
        }

        const dedupKey = `${finalDistrict}|${crop}|${season}|${year}`.toLowerCase();
        if (seenKeys.has(dedupKey)) {
          duplicateCount += 1;
          return;
        }
        seenKeys.add(dedupKey);

        const districtInfo = BIHAR_DISTRICTS.find(
          (d) => d.name.toLowerCase() === finalDistrict.toLowerCase()
        );

        const computedYield =
          !Number.isNaN(yieldNum) && yieldNum > 0
            ? Math.round(yieldNum)
            : Math.round((prodNum * 1000) / areaNum);

        validRecords.push({
          id: `imp-${idx}-${finalDistrict.toLowerCase().replace(/\s+/g, '-')}-${crop.toLowerCase()}`,
          district: finalDistrict,
          agroZone: districtInfo?.zone || 'Imported / Unmapped Zone',
          crop,
          season,
          year,
          areaHectares: Math.round(areaNum),
          productionTonnes: Math.round(prodNum),
          yieldKgPerHa: computedYield,
          irrigatedSharePct: 70,
          source: sourceName?.trim() || `User Imported File (${fileName})`,
          publishedDate: todayStr,
        });
      });

      const warnings: string[] = [];
      if (!districtCol || !cropCol || !areaCol || !prodCol) {
        warnings.push(
          'Expected columns matching District, Crop, Area, and Production. Missing mapped columns reduced valid parsed rows.'
        );
      }
      if (invalidDistrictsSet.size > 0) {
        warnings.push(
          `${invalidDistrictsSet.size} district label(s) did not match the 38 official Bihar districts.`
        );
      }
      if (duplicateCount > 0) {
        warnings.push(`${duplicateCount} duplicate District+Crop+Season+Year rows were deduplicated.`);
      }
      if (invalidNumericRows > 0) {
        warnings.push(`${invalidNumericRows} rows skipped due to invalid or non-positive Area/Production numbers.`);
      }

      const report: DatasetValidationReport = {
        fileName,
        fileType: ext === 'json' ? 'JSON' : ext === 'csv' ? 'CSV' : 'XLSX',
        totalRows: rawRows.length,
        validRows: validRecords.length,
        missingValueCounts,
        duplicateCount,
        invalidDistricts: Array.from(invalidDistrictsSet).slice(0, 15),
        invalidNumericRows,
        invalidYearRows,
        detectedColumns,
        columnTypes,
        warnings,
        passed: validRecords.length > 0,
      };

      return res.json({ report, records: validRecords });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Dataset parse error';
      return res.status(400).json({ error: `Failed to parse dataset: ${msg}` });
    }
  });

  // Vite middleware in dev, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bihar KisanSathi AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
