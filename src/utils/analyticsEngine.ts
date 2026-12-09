import type { CropProductionRecord } from '../types/agri';

export interface DistrictSummary {
  district: string;
  agroZone: string;
  totalProductionTonnes: number;
  totalAreaHectares: number;
  weightedYieldKgPerHa: number;
  recordCount: number;
  topCrop: string;
}

export interface CropSummary {
  crop: string;
  season: string;
  totalProductionTonnes: number;
  totalAreaHectares: number;
  weightedYieldKgPerHa: number;
  districtCount: number;
}

export interface SeasonSummary {
  season: string;
  totalProductionTonnes: number;
  totalAreaHectares: number;
  shareOfAreaPct: number;
  shareOfProductionPct: number;
}

export interface YearlyTrendPoint {
  year: string;
  totalProductionTonnes: number;
  totalAreaHectares: number;
  weightedYieldKgPerHa: number;
  yoyProductionChangePct: number | null;
}

export interface YieldOutlier {
  id: string;
  district: string;
  crop: string;
  year: string;
  yieldKgPerHa: number;
  cropMedianYield: number;
  reason: string;
}

export interface OverviewMetrics {
  totalRecords: number;
  uniqueDistricts: number;
  uniqueCrops: number;
  yearsCovered: string[];
  latestYear: string;
  totalProductionTonnes: number;
  totalAreaHectares: number;
  averageYieldKgPerHa: number;
  missingFieldCount: number;
  duplicateCount: number;
}

export function computeOverviewStats(records: CropProductionRecord[]): OverviewMetrics {
  const years = Array.from(new Set(records.map((r) => r.year))).sort();
  const latestYear = years[years.length - 1] || 'N/A';
  const latestRecords = records.filter((r) => r.year === latestYear);

  const totalProductionTonnes = latestRecords.reduce((acc, r) => acc + r.productionTonnes, 0);
  const totalAreaHectares = latestRecords.reduce((acc, r) => acc + r.areaHectares, 0);
  const averageYieldKgPerHa =
    totalAreaHectares > 0 ? Math.round((totalProductionTonnes * 1000) / totalAreaHectares) : 0;

  let missingFieldCount = 0;
  const seenKeys = new Set<string>();
  let duplicateCount = 0;

  for (const r of records) {
    if (!r.district || !r.crop || !r.year || r.areaHectares <= 0 || r.productionTonnes < 0) {
      missingFieldCount += 1;
    }
    const key = `${r.district}|${r.crop}|${r.season}|${r.year}`.toLowerCase();
    if (seenKeys.has(key)) {
      duplicateCount += 1;
    } else {
      seenKeys.add(key);
    }
  }

  return {
    totalRecords: records.length,
    uniqueDistricts: new Set(records.map((r) => r.district)).size,
    uniqueCrops: new Set(records.map((r) => r.crop)).size,
    yearsCovered: years,
    latestYear,
    totalProductionTonnes,
    totalAreaHectares,
    averageYieldKgPerHa,
    missingFieldCount,
    duplicateCount,
  };
}

export function aggregateByDistrict(
  records: CropProductionRecord[],
  options?: { year?: string; crop?: string; season?: string }
): DistrictSummary[] {
  const filtered = records.filter((r) => {
    if (options?.year && options.year !== 'All' && r.year !== options.year) return false;
    if (options?.crop && options.crop !== 'All' && r.crop !== options.crop) return false;
    if (options?.season && options.season !== 'All' && r.season !== options.season) return false;
    return true;
  });

  const map = new Map<
    string,
    {
      agroZone: string;
      prod: number;
      area: number;
      count: number;
      cropProd: Map<string, number>;
    }
  >();

  for (const r of filtered) {
    const existing = map.get(r.district) || {
      agroZone: r.agroZone,
      prod: 0,
      area: 0,
      count: 0,
      cropProd: new Map<string, number>(),
    };
    existing.prod += r.productionTonnes;
    existing.area += r.areaHectares;
    existing.count += 1;
    existing.cropProd.set(r.crop, (existing.cropProd.get(r.crop) || 0) + r.productionTonnes);
    map.set(r.district, existing);
  }

  const results: DistrictSummary[] = [];
  for (const [district, val] of map.entries()) {
    let topCrop = 'N/A';
    let topVal = -1;
    for (const [crop, p] of val.cropProd.entries()) {
      if (p > topVal) {
        topVal = p;
        topCrop = crop;
      }
    }
    results.push({
      district,
      agroZone: val.agroZone,
      totalProductionTonnes: Math.round(val.prod),
      totalAreaHectares: Math.round(val.area),
      weightedYieldKgPerHa: val.area > 0 ? Math.round((val.prod * 1000) / val.area) : 0,
      recordCount: val.count,
      topCrop,
    });
  }

  return results.sort((a, b) => b.totalProductionTonnes - a.totalProductionTonnes);
}

export function aggregateByCrop(
  records: CropProductionRecord[],
  options?: { district?: string; year?: string; season?: string }
): CropSummary[] {
  const filtered = records.filter((r) => {
    if (options?.district && options.district !== 'All' && r.district !== options.district)
      return false;
    if (options?.year && options.year !== 'All' && r.year !== options.year) return false;
    if (options?.season && options.season !== 'All' && r.season !== options.season) return false;
    return true;
  });

  const map = new Map<
    string,
    { season: string; prod: number; area: number; districts: Set<string> }
  >();

  for (const r of filtered) {
    const existing = map.get(r.crop) || {
      season: r.season,
      prod: 0,
      area: 0,
      districts: new Set<string>(),
    };
    existing.prod += r.productionTonnes;
    existing.area += r.areaHectares;
    existing.districts.add(r.district);
    map.set(r.crop, existing);
  }

  return Array.from(map.entries())
    .map(([crop, val]) => ({
      crop,
      season: val.season,
      totalProductionTonnes: Math.round(val.prod),
      totalAreaHectares: Math.round(val.area),
      weightedYieldKgPerHa: val.area > 0 ? Math.round((val.prod * 1000) / val.area) : 0,
      districtCount: val.districts.size,
    }))
    .sort((a, b) => b.totalProductionTonnes - a.totalProductionTonnes);
}

export function aggregateBySeason(
  records: CropProductionRecord[],
  options?: { district?: string; year?: string }
): SeasonSummary[] {
  const filtered = records.filter((r) => {
    if (options?.district && options.district !== 'All' && r.district !== options.district)
      return false;
    if (options?.year && options.year !== 'All' && r.year !== options.year) return false;
    return true;
  });

  const map = new Map<string, { prod: number; area: number }>();
  let grandProd = 0;
  let grandArea = 0;

  for (const r of filtered) {
    const ex = map.get(r.season) || { prod: 0, area: 0 };
    ex.prod += r.productionTonnes;
    ex.area += r.areaHectares;
    grandProd += r.productionTonnes;
    grandArea += r.areaHectares;
    map.set(r.season, ex);
  }

  return Array.from(map.entries())
    .map(([season, val]) => ({
      season,
      totalProductionTonnes: Math.round(val.prod),
      totalAreaHectares: Math.round(val.area),
      shareOfAreaPct: grandArea > 0 ? Number(((val.area / grandArea) * 100).toFixed(1)) : 0,
      shareOfProductionPct: grandProd > 0 ? Number(((val.prod / grandProd) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.totalAreaHectares - a.totalAreaHectares);
}

export function computeYearlyTrend(
  records: CropProductionRecord[],
  options?: { district?: string; crop?: string }
): YearlyTrendPoint[] {
  const filtered = records.filter((r) => {
    if (options?.district && options.district !== 'All' && r.district !== options.district)
      return false;
    if (options?.crop && options.crop !== 'All' && r.crop !== options.crop) return false;
    return true;
  });

  const map = new Map<string, { prod: number; area: number }>();
  for (const r of filtered) {
    const ex = map.get(r.year) || { prod: 0, area: 0 };
    ex.prod += r.productionTonnes;
    ex.area += r.areaHectares;
    map.set(r.year, ex);
  }

  const sortedYears = Array.from(map.keys()).sort();
  return sortedYears.map((year, idx) => {
    const cur = map.get(year)!;
    let yoy: number | null = null;
    if (idx > 0) {
      const prev = map.get(sortedYears[idx - 1])!;
      if (prev.prod > 0) {
        yoy = Number((((cur.prod - prev.prod) / prev.prod) * 100).toFixed(1));
      }
    }
    return {
      year,
      totalProductionTonnes: Math.round(cur.prod),
      totalAreaHectares: Math.round(cur.area),
      weightedYieldKgPerHa: cur.area > 0 ? Math.round((cur.prod * 1000) / cur.area) : 0,
      yoyProductionChangePct: yoy,
    };
  });
}

export function detectYieldOutliers(records: CropProductionRecord[]): YieldOutlier[] {
  const byCrop = new Map<string, CropProductionRecord[]>();
  for (const r of records) {
    const list = byCrop.get(r.crop) || [];
    list.push(r);
    byCrop.set(r.crop, list);
  }

  const outliers: YieldOutlier[] = [];
  for (const [crop, list] of byCrop.entries()) {
    if (list.length < 4) continue;
    const yields = list.map((x) => x.yieldKgPerHa).sort((a, b) => a - b);
    const q1 = yields[Math.floor(yields.length * 0.25)];
    const median = yields[Math.floor(yields.length * 0.5)];
    const q3 = yields[Math.floor(yields.length * 0.75)];
    const iqr = q3 - q1;
    const upperFence = q3 + 1.5 * iqr;
    const lowerFence = Math.max(0, q1 - 1.5 * iqr);

    for (const r of list) {
      if (r.yieldKgPerHa > upperFence) {
        outliers.push({
          id: r.id,
          district: r.district,
          crop,
          year: r.year,
          yieldKgPerHa: r.yieldKgPerHa,
          cropMedianYield: median,
          reason: `Above IQR upper fence (${Math.round(upperFence)} kg/ha)`,
        });
      } else if (r.yieldKgPerHa < lowerFence) {
        outliers.push({
          id: r.id,
          district: r.district,
          crop,
          year: r.year,
          yieldKgPerHa: r.yieldKgPerHa,
          cropMedianYield: median,
          reason: `Below IQR lower fence (${Math.round(lowerFence)} kg/ha)`,
        });
      }
    }
  }

  return outliers.slice(0, 12);
}

export function generateStatisticalInsights(
  records: CropProductionRecord[],
  selectedDistrict: string,
  selectedCrop: string
): string[] {
  const overview = computeOverviewStats(records);
  const latestYear = overview.latestYear;

  const districtCrops = aggregateByCrop(records, {
    district: selectedDistrict,
    year: latestYear,
  });
  const topDistrictCrop = districtCrops[0];

  const cropDistrictRankings = aggregateByDistrict(records, {
    crop: selectedCrop,
    year: latestYear,
  }).sort((a, b) => b.weightedYieldKgPerHa - a.weightedYieldKgPerHa);
  const topYieldDistrict = cropDistrictRankings[0];

  const riceTrend = computeYearlyTrend(records, { crop: 'Rice' });
  const riceFirst = riceTrend[0];
  const riceLast = riceTrend[riceTrend.length - 1];
  const riceDeltaPct =
    riceFirst && riceLast && riceFirst.totalProductionTonnes > 0
      ? Number(
          (
            ((riceLast.totalProductionTonnes - riceFirst.totalProductionTonnes) /
              riceFirst.totalProductionTonnes) *
            100
          ).toFixed(1)
        )
      : null;

  const stateCropAreaRank = aggregateByCrop(records, { year: latestYear }).sort(
    (a, b) => b.totalAreaHectares - a.totalAreaHectares
  );
  const largestAreaCrop = stateCropAreaRank[0];

  const seasons = aggregateBySeason(records, { district: selectedDistrict, year: latestYear });
  const dominantSeason = seasons[0];

  const insights: string[] = [];

  if (topDistrictCrop) {
    insights.push(
      `In ${selectedDistrict} (${latestYear}), ${topDistrictCrop.crop} recorded the highest output at ${topDistrictCrop.totalProductionTonnes.toLocaleString()} tonnes across ${topDistrictCrop.totalAreaHectares.toLocaleString()} ha (${topDistrictCrop.weightedYieldKgPerHa.toLocaleString()} kg/ha).`
    );
  }

  if (topYieldDistrict) {
    insights.push(
      `For ${selectedCrop} in ${latestYear}, ${topYieldDistrict.district} leads recorded yield at ${topYieldDistrict.weightedYieldKgPerHa.toLocaleString()} kg/ha across ${topYieldDistrict.totalAreaHectares.toLocaleString()} ha.`
    );
  }

  if (riceDeltaPct !== null && riceFirst && riceLast) {
    insights.push(
      `Across Bihar, recorded Rice production changed by ${riceDeltaPct >= 0 ? '+' : ''}${riceDeltaPct}% from ${riceFirst.year} (${riceFirst.totalProductionTonnes.toLocaleString()} t) to ${riceLast.year} (${riceLast.totalProductionTonnes.toLocaleString()} t).`
    );
  }

  if (largestAreaCrop) {
    insights.push(
      `Statewide in ${latestYear}, ${largestAreaCrop.crop} occupies the largest cultivated area in the loaded dataset at ${largestAreaCrop.totalAreaHectares.toLocaleString()} hectares.`
    );
  }

  if (dominantSeason) {
    insights.push(
      `Seasonally in ${selectedDistrict} (${latestYear}), ${dominantSeason.season} accounts for ${dominantSeason.shareOfAreaPct}% of cultivated area and ${dominantSeason.shareOfProductionPct}% of total production.`
    );
  }

  return insights;
}
