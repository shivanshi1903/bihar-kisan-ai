import React, { useMemo, useState } from 'react';
import { AlertCircle, BookmarkPlus, Loader2, Sprout } from 'lucide-react';
import { BIHAR_DISTRICTS } from '../data/biharDistricts';
import { useAgriData } from '../context/AgriDataContext';
import { aggregateByCrop, computeOverviewStats } from '../utils/analyticsEngine';

interface AiRecommendationItem {
  crop: string;
  suitabilityRank: number;
  waterRequirement: string;
  typicalDurationDays: string;
  explanation: string;
  keyRisks: string;
}

interface CropPlanResponse {
  recommendations: AiRecommendationItem[];
  dataLimitations: string[];
  agronomicSummary: string;
}

export const CropPlannerPage: React.FC = () => {
  const { selectedDistrict, setSelectedDistrict, districtInfo, dataset, saveReport } =
    useAgriData();

  const overview = useMemo(() => computeOverviewStats(dataset), [dataset]);

  const [blockName, setBlockName] = useState('');
  const [farmSizeAcres, setFarmSizeAcres] = useState(2.5);
  const [soilType, setSoilType] = useState(districtInfo.soilTypes[0]);
  const [season, setSeason] = useState<'Kharif' | 'Rabi' | 'Zaid'>('Rabi');
  const [irrigationAvailable, setIrrigationAvailable] = useState(true);
  const [waterAvailability, setWaterAvailability] = useState<'Adequate' | 'Moderate' | 'Scarce'>(
    'Adequate'
  );
  const [preference, setPreference] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiPlan, setAiPlan] = useState<CropPlanResponse | null>(null);

  const historicalStats = useMemo(
    () =>
      aggregateByCrop(dataset, {
        district: selectedDistrict,
        year: overview.latestYear,
      }),
    [dataset, selectedDistrict, overview.latestYear]
  );

  const seasonFilteredStats = useMemo(
    () =>
      historicalStats.filter(
        (c) => c.season.toLowerCase() === season.toLowerCase() || c.season === 'Whole Year'
      ),
    [historicalStats, season]
  );

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/ai/crop-recommendation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          district: selectedDistrict,
          block: blockName.trim() || undefined,
          farmSizeAcres,
          soilType,
          season,
          irrigationAvailable,
          waterAvailability,
          preference: preference.trim() || undefined,
          districtStats: seasonFilteredStats.length > 0 ? seasonFilteredStats : historicalStats,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to generate recommendation.');
      } else {
        setAiPlan(data as CropPlanResponse);
      }
    } catch {
      setError('Network error while contacting crop recommendation API.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveReport = () => {
    if (!aiPlan) return;
    saveReport({
      title: `Crop Recommendation – ${selectedDistrict} (${season})`,
      module: 'Crop Planner',
      district: selectedDistrict,
      crop: aiPlan.recommendations.map((r) => r.crop).join(', '),
      datasetSource: 'Bihar DES / data.gov.in Reference + Gemini Agronomic Analysis',
      agriculturalYear: overview.latestYear,
      inputs: {
        District: selectedDistrict,
        Block: blockName || 'Not specified (district-level only)',
        FarmSizeAcres: farmSizeAcres,
        SoilType: soilType,
        Season: season,
        Irrigation: irrigationAvailable ? 'Available' : 'Rainfed / Limited',
        WaterAvailability: waterAvailability,
      },
      findings: historicalStats.map(
        (s) =>
          `${s.crop} (${s.season}): ${s.totalProductionTonnes.toLocaleString()} t, avg yield ${s.weightedYieldKgPerHa.toLocaleString()} kg/ha`
      ),
      recommendations: aiPlan.recommendations.map(
        (r) => `#${r.suitabilityRank} ${r.crop} (${r.waterRequirement} water): ${r.explanation}`
      ),
      limitations: [
        ...aiPlan.dataLimitations,
        'Historical district yield does not guarantee individual farm output or market profit.',
      ],
      aiSummary: aiPlan.agronomicSummary,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C3025]">
            Smart Crop Recommendation &amp; Planner
          </h1>
          <p className="text-sm text-[#546B5C] mt-1">
            Grounded in verified {selectedDistrict} historical DES crop statistics, rainfall normals, and agro-climatic zone data.
          </p>
        </div>
        {aiPlan && (
          <button
            type="button"
            onClick={handleSaveReport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#174D32] text-white text-sm font-medium hover:bg-[#103B27] transition-colors shrink-0"
          >
            <BookmarkPlus className="w-4 h-4 text-[#F5C542]" />
            <span>Save Report</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form Panel */}
        <form
          onSubmit={handleGeneratePlan}
          className="lg:col-span-5 bg-white border border-[#DFE6D5] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#1C3025]">
            Farm &amp; Season Parameters
          </h2>

          <div>
            <label htmlFor="cp-district" className="block text-xs font-medium text-[#1C3025] mb-1">
              District (All 38 Bihar Districts)
            </label>
            <select
              id="cp-district"
              value={selectedDistrict}
              onChange={(e) => {
                setSelectedDistrict(e.target.value);
                const info = BIHAR_DISTRICTS.find((d) => d.name === e.target.value);
                if (info) setSoilType(info.soilTypes[0]);
              }}
              className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#278A4D]"
            >
              {BIHAR_DISTRICTS.map((d) => (
                <option key={d.name} value={d.name}>
                  {d.name} ({d.zone.split(':')[0]})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cp-block" className="block text-xs font-medium text-[#1C3025] mb-1">
                Block (Optional)
              </label>
              <input
                id="cp-block"
                type="text"
                value={blockName}
                onChange={(e) => setBlockName(e.target.value)}
                placeholder="e.g., Bihta / Danapur"
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#278A4D]"
              />
            </div>

            <div>
              <label htmlFor="cp-acres" className="block text-xs font-medium text-[#1C3025] mb-1">
                Farm Size (Acres)
              </label>
              <input
                id="cp-acres"
                type="number"
                min="0.25"
                step="0.25"
                value={farmSizeAcres}
                onChange={(e) => setFarmSizeAcres(Number(e.target.value) || 1)}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#278A4D]"
              />
            </div>
          </div>

          <p className="text-[11px] text-[#5C7464]">
            Note: Built-in statistics are verified at district level ({selectedDistrict}). Block-level figures are not invented unless imported via Dataset Manager.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cp-soil" className="block text-xs font-medium text-[#1C3025] mb-1">
                Soil Type
              </label>
              <select
                id="cp-soil"
                value={soilType}
                onChange={(e) => setSoilType(e.target.value)}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#278A4D]"
              >
                {Array.from(
                  new Set([
                    ...districtInfo.soilTypes,
                    'Gangetic Alluvial Loam',
                    'Calcareous Clay Loam',
                    'Tal Heavy Clay',
                    'Sandy Loam',
                  ])
                ).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cp-season" className="block text-xs font-medium text-[#1C3025] mb-1">
                Agricultural Season
              </label>
              <select
                id="cp-season"
                value={season}
                onChange={(e) => setSeason(e.target.value as 'Kharif' | 'Rabi' | 'Zaid')}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#278A4D]"
              >
                <option value="Kharif">Kharif (Monsoon / Jun–Oct)</option>
                <option value="Rabi">Rabi (Winter / Nov–Mar)</option>
                <option value="Zaid">Zaid (Summer / Mar–Jun)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="cp-irrig" className="block text-xs font-medium text-[#1C3025] mb-1">
                Irrigation Access
              </label>
              <select
                id="cp-irrig"
                value={irrigationAvailable ? 'yes' : 'no'}
                onChange={(e) => setIrrigationAvailable(e.target.value === 'yes')}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#278A4D]"
              >
                <option value="yes">Irrigated (Canal / Tubewell)</option>
                <option value="no">Rainfed / Minimal Irrigation</option>
              </select>
            </div>

            <div>
              <label htmlFor="cp-water" className="block text-xs font-medium text-[#1C3025] mb-1">
                Water Availability
              </label>
              <select
                id="cp-water"
                value={waterAvailability}
                onChange={(e) =>
                  setWaterAvailability(e.target.value as 'Adequate' | 'Moderate' | 'Scarce')
                }
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#278A4D]"
              >
                <option value="Adequate">Adequate</option>
                <option value="Moderate">Moderate</option>
                <option value="Scarce">Scarce</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="cp-pref" className="block text-xs font-medium text-[#1C3025] mb-1">
              Crop Preferences or Constraints (Optional)
            </label>
            <input
              id="cp-pref"
              type="text"
              value={preference}
              onChange={(e) => setPreference(e.target.value)}
              placeholder="e.g., Short duration pulses, vegetables, or low diesel cost"
              className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#278A4D]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#174D32] text-white text-sm font-semibold hover:bg-[#103B27] disabled:opacity-60 transition-colors"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Analyzing {selectedDistrict} Data...</span>
              </>
            ) : (
              <>
                <Sprout className="w-4 h-4 text-[#F5C542]" />
                <span>Generate AI Crop Recommendation</span>
              </>
            )}
          </button>
        </form>

        {/* Right Panel: Historical Stats + AI Recommendations */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#DFE6D5] rounded-2xl p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <h2 className="font-display text-lg font-semibold text-[#1C3025]">
                Verified Historical {selectedDistrict} Crop Benchmarks ({overview.latestYear})
              </h2>
              <span className="text-xs text-[#5C7464]">
                Rainfall LPA: {districtInfo.normalAnnualRainfallMm} mm/yr
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#DFE6D5] text-xs text-[#546B5C]">
                    <th className="py-2 font-medium">Crop</th>
                    <th className="py-2 font-medium">Season</th>
                    <th className="py-2 font-medium text-right">Area (ha)</th>
                    <th className="py-2 font-medium text-right">Production (t)</th>
                    <th className="py-2 font-medium text-right">Yield (kg/ha)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF4E8]">
                  {historicalStats.map((row) => (
                    <tr key={row.crop} className="hover:bg-[#F8FAF2]">
                      <td className="py-2.5 font-medium text-[#1C3025]">{row.crop}</td>
                      <td className="py-2.5 text-[#546B5C]">{row.season}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums">
                        {row.totalAreaHectares.toLocaleString()}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums">
                        {row.totalProductionTonnes.toLocaleString()}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-[#174D32]">
                        {row.weightedYieldKgPerHa.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[11px] text-[#5C7464]">
              Source: Bihar Directorate of Economics &amp; Statistics / data.gov.in Reference Benchmark · Year: {overview.latestYear}
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-sm text-red-900">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Recommendation Request Could Not Complete</p>
                <p className="mt-0.5">{error}</p>
              </div>
            </div>
          )}

          {aiPlan && (
            <div className="bg-white border border-[#DFE6D5] rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#1C3025]">
                  Recommended Crops for {selectedDistrict} ({season})
                </h2>
                <p className="text-sm text-[#4B6354] mt-1">{aiPlan.agronomicSummary}</p>
              </div>

              <div className="space-y-4">
                {aiPlan.recommendations.map((rec) => (
                  <div
                    key={rec.crop}
                    className="border border-[#E2E8DC] rounded-xl p-4 bg-[#F8FAF2]"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-[#174D32]">
                        {rec.suitabilityRank}. {rec.crop}
                      </h3>
                      <div className="text-xs text-[#546B5C]">
                        <span>Water: {rec.waterRequirement}</span>
                        <span className="mx-2" aria-hidden="true">
                          ·
                        </span>
                        <span>Duration: {rec.typicalDurationDays}</span>
                      </div>
                    </div>
                    <p className="text-sm text-[#1C3025] mt-2 leading-relaxed">
                      {rec.explanation}
                    </p>
                    <p className="text-xs text-[#5C7464] mt-2">
                      Key risks: {rec.keyRisks}
                    </p>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#EBF0E4]">
                <p className="text-xs font-semibold text-[#1C3025] mb-1.5">
                  Data Limitations &amp; Transparency
                </p>
                <ul className="list-disc pl-5 space-y-1 text-xs text-[#546B5C]">
                  {aiPlan.dataLimitations.map((lim, idx) => (
                    <li key={idx}>{lim}</li>
                  ))}
                  <li>
                    Historical district production does not guarantee farm-level yield or net income; verify soil health card (NPK/pH) locally.
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
