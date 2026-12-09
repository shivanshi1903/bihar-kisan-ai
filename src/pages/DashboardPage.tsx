import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookmarkPlus,
  CloudRain,
  Droplets,
  Leaf,
  Sprout,
  Stethoscope,
  Store,
  TrendingUp,
} from 'lucide-react';
import { AnimatedCounter, HorizontalBarChart, TrendLineChart } from '../components/Charts';
import { useAgriData } from '../context/AgriDataContext';
import {
  aggregateByCrop,
  aggregateByDistrict,
  aggregateBySeason,
  computeOverviewStats,
  computeYearlyTrend,
  generateStatisticalInsights,
} from '../utils/analyticsEngine';

export const DashboardPage: React.FC = () => {
  const {
    selectedDistrict,
    districtInfo,
    dataset,
    catalogue,
    weather,
    weatherLoading,
    weatherError,
    mandiRecords,
    mandiIsDemo,
    mandiSource,
    navigate,
    saveReport,
  } = useAgriData();

  const overview = useMemo(() => computeOverviewStats(dataset), [dataset]);
  const [filterYear, setFilterYear] = useState<string>(overview.latestYear);
  const [filterCrop, setFilterCrop] = useState<string>('Rice');
  const [filterSeason, setFilterSeason] = useState<string>('All');

  const availableCrops = useMemo(
    () => Array.from(new Set(dataset.map((r) => r.crop))).sort(),
    [dataset]
  );

  const primaryCatalogue = catalogue.find((c) => c.isPrimary) || catalogue[0];

  const districtRankings = useMemo(
    () =>
      aggregateByDistrict(dataset, {
        year: filterYear,
        crop: filterCrop,
        season: filterSeason,
      }).slice(0, 8),
    [dataset, filterYear, filterCrop, filterSeason]
  );

  const selectedDistrictCrops = useMemo(
    () =>
      aggregateByCrop(dataset, {
        district: selectedDistrict,
        year: filterYear,
        season: filterSeason,
      }),
    [dataset, selectedDistrict, filterYear, filterSeason]
  );

  const seasonalBreakdown = useMemo(
    () => aggregateBySeason(dataset, { district: selectedDistrict, year: filterYear }),
    [dataset, selectedDistrict, filterYear]
  );

  const yearlyTrend = useMemo(
    () =>
      computeYearlyTrend(dataset, {
        district: selectedDistrict,
        crop: filterCrop === 'All' ? undefined : filterCrop,
      }),
    [dataset, selectedDistrict, filterCrop]
  );

  const computedInsights = useMemo(
    () =>
      generateStatisticalInsights(
        dataset,
        selectedDistrict,
        filterCrop === 'All' ? 'Rice' : filterCrop
      ),
    [dataset, selectedDistrict, filterCrop]
  );

  const districtMandiMatch = useMemo(() => {
    return (
      mandiRecords.find(
        (m) => m.district.toLowerCase() === selectedDistrict.toLowerCase()
      ) || mandiRecords[0]
    );
  }, [mandiRecords, selectedDistrict]);

  const handleSaveSnapshot = () => {
    saveReport({
      title: `${selectedDistrict} District Analytical Snapshot (${filterYear})`,
      module: 'District Analytics',
      district: selectedDistrict,
      crop: filterCrop,
      datasetSource: primaryCatalogue?.source || 'Bihar DES Reference',
      agriculturalYear: filterYear,
      inputs: {
        District: selectedDistrict,
        AgroZone: districtInfo.zone,
        CropFilter: filterCrop,
        SeasonFilter: filterSeason,
        Year: filterYear,
      },
      findings: computedInsights,
      recommendations: [
        `Prioritize crop planning aligned with ${districtInfo.zone} water profile (${districtInfo.majorIrrigationSource}).`,
        `Compare local mandi modal rates before harvest dispatch.`,
      ],
      limitations: [
        'District-level aggregates reflect macro production patterns and do not guarantee individual field yield.',
      ],
    });
  };

  return (
    <div className="space-y-8">
      {/* Hero Split Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-[#174D32] text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#A6D96A] mb-3">
              <Leaf className="w-4 h-4 animate-leaf-float" />
              <span>{selectedDistrict}</span>
              <span aria-hidden="true">·</span>
              <span>{districtInfo.zone}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance] leading-tight">
              Smart Farming Starts Here.
            </h1>

            <p className="mt-3 text-sm sm:text-base text-white/85 max-w-2xl leading-relaxed">
              Your intelligent farming companion for better crop management, smarter decisions and
              improved productivity across all 38 districts of Bihar.
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-white/15 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/crop-planner')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F5C542] text-[#103B27] text-sm font-semibold hover:bg-[#E8AC23] transition-colors whitespace-nowrap"
            >
              <Sprout className="w-4 h-4" />
              <span>Open Crop Planner</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/disease-detection')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 text-white text-sm font-medium hover:bg-white/20 transition-colors whitespace-nowrap"
            >
              <Stethoscope className="w-4 h-4 text-[#A6D96A]" />
              <span>Scan Crop Leaf</span>
            </button>
            <button
              type="button"
              onClick={handleSaveSnapshot}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/25 text-white text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              <BookmarkPlus className="w-4 h-4 text-[#F5C542]" />
              <span>Save Snapshot</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-[#DFE6D5] bg-[#103B27] min-h-[240px]">
          <img
            src="/src/assets/images/hero_bihar_farmland_1796453555946.jpg"
            alt="Irrigated green paddy and wheat fields across the Gangetic plains of Bihar at sunrise"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:absolute lg:inset-0"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#103B27]/90 via-[#103B27]/35 to-transparent flex flex-col justify-end p-5 text-white">
            <p className="text-xs text-[#F5C542] font-medium">
              {districtInfo.division} Division · {districtInfo.soilTypes[0]}
            </p>
            <p className="text-sm font-semibold mt-0.5">
              Normal Rainfall: {districtInfo.normalAnnualRainfallMm.toLocaleString()} mm/yr ·{' '}
              {districtInfo.majorIrrigationSource}
            </p>
          </div>
        </div>
      </section>

      {/* 6 Core Farm Companion Tiles */}
      <section aria-label="Farm Overview Modules">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* My Farm */}
          <button
            type="button"
            onClick={() => navigate('/crop-planner')}
            className="text-left bg-white border border-[#DFE6D5] rounded-xl p-5 hover:border-[#278A4D] transition-colors group"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#278A4D]">My Farm</span>
              <ArrowRight className="w-4 h-4 text-[#5C7464] group-hover:translate-x-0.5 transition-transform" />
            </div>
            <p className="text-lg font-display font-semibold text-[#1C3025]">
              {selectedDistrict} District
            </p>
            <p className="text-xs text-[#546B5C] mt-1">
              Soils: {districtInfo.soilTypes.join(', ')}
            </p>
            <p className="text-xs text-[#546B5C] mt-1">
              Key crops: {districtInfo.majorCrops.join(', ')}
            </p>
          </button>

          {/* Crop Health */}
          <button
            type="button"
            onClick={() => navigate('/disease-detection')}
            className="text-left bg-white border border-[#DFE6D5] rounded-xl p-5 hover:border-[#278A4D] transition-colors group"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#278A4D]">Crop Health</span>
              <Stethoscope className="w-4 h-4 text-[#174D32]" />
            </div>
            <p className="text-lg font-display font-semibold text-[#1C3025]">
              FasalDoctor &amp; PestGuard
            </p>
            <p className="text-xs text-[#546B5C] mt-1">
              Upload leaf or pest photos for symptom analysis, safe next steps, and KVK guidance.
            </p>
          </button>

          {/* Weather */}
          <button
            type="button"
            onClick={() => navigate('/weather-advisory')}
            className="text-left bg-white border border-[#DFE6D5] rounded-xl p-5 hover:border-[#278A4D] transition-colors"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#278A4D]">Weather · MausamAlert</span>
              <CloudRain className="w-4 h-4 text-[#174D32]" />
            </div>
            {weatherLoading ? (
              <div className="h-10 bg-[#EFF4E8] rounded animate-pulse mt-1" />
            ) : weather ? (
              <>
                <p className="text-lg font-display font-semibold text-[#1C3025] tabular-nums">
                  {weather.current.temperatureC}°C · {weather.current.weatherLabel}
                </p>
                <p className="text-xs text-[#546B5C] mt-1 tabular-nums">
                  Humidity {weather.current.relativeHumidityPct}% · Wind {weather.current.windSpeedKmh} km/h · Live Open-Meteo
                </p>
              </>
            ) : (
              <p className="text-xs text-[#546B5C] mt-1">
                {weatherError || 'Live weather unavailable · Normal rainfall baseline ready'}
              </p>
            )}
          </button>

          {/* Irrigation */}
          <button
            type="button"
            onClick={() => navigate('/smart-irrigation')}
            className="text-left bg-white border border-[#DFE6D5] rounded-xl p-5 hover:border-[#278A4D] transition-colors"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#278A4D]">Irrigation · JalRakshak</span>
              <Droplets className="w-4 h-4 text-[#174D32]" />
            </div>
            <p className="text-lg font-display font-semibold text-[#1C3025]">
              Stage-Based Water Planner
            </p>
            <p className="text-xs text-[#546B5C] mt-1">
              Source: {districtInfo.majorIrrigationSource}
            </p>
          </button>

          {/* Market Prices */}
          <button
            type="button"
            onClick={() => navigate('/mandi-prices')}
            className="text-left bg-white border border-[#DFE6D5] rounded-xl p-5 hover:border-[#278A4D] transition-colors"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#278A4D]">
                Market Prices · {mandiIsDemo ? 'DEMO DATA' : 'Live AGMARKNET'}
              </span>
              <Store className="w-4 h-4 text-[#174D32]" />
            </div>
            {districtMandiMatch ? (
              <>
                <p className="text-lg font-display font-semibold text-[#1C3025] tabular-nums">
                  ₹{districtMandiMatch.modalPrice.toLocaleString()} / qtl · {districtMandiMatch.commodity}
                </p>
                <p className="text-xs text-[#546B5C] mt-1">
                  {districtMandiMatch.market} · Date: {districtMandiMatch.date}
                </p>
              </>
            ) : (
              <p className="text-xs text-[#546B5C] mt-1">{mandiSource}</p>
            )}
          </button>

          {/* Estimated Profit */}
          <button
            type="button"
            onClick={() => navigate('/profit-calculator')}
            className="text-left bg-white border border-[#DFE6D5] rounded-xl p-5 hover:border-[#278A4D] transition-colors"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#278A4D]">Estimated Profit</span>
              <TrendingUp className="w-4 h-4 text-[#174D32]" />
            </div>
            <p className="text-lg font-display font-semibold text-[#1C3025]">
              Break-Even &amp; Margin Tool
            </p>
            <p className="text-xs text-[#546B5C] mt-1">
              Calculate input cost per quintal and break-even price using {selectedDistrict} yield benchmarks.
            </p>
          </button>
        </div>
      </section>

      {/* Today's Farming Insights */}
      <section className="bg-white border border-[#DFE6D5] rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1C3025]">
              Today&apos;s Farming Insights · {selectedDistrict}
            </h2>
            <p className="text-xs text-[#546B5C]">
              Calculated directly from loaded Bihar agricultural statistics and meteorological records
            </p>
          </div>
          <span className="text-xs font-mono text-[#4B6354] tabular-nums">
            {overview.totalRecords.toLocaleString()} dataset rows · {overview.uniqueDistricts} districts
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ul className="space-y-2.5 text-sm text-[#1C3025]">
            {computedInsights.slice(0, 3).map((line, i) => (
              <li key={i} className="pb-2.5 border-b border-[#EFF4E8] last:border-0 last:pb-0">
                {line}
              </li>
            ))}
          </ul>
          <div className="bg-[#F8FAF2] border border-[#E2E8DC] rounded-xl p-4 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-[#174D32]">
                Meteorological &amp; Field Context
              </p>
              <p className="text-sm text-[#1C3025] mt-1.5 leading-relaxed">
                {weather
                  ? `Live forecast in ${selectedDistrict}: ${weather.current.temperatureC}°C with ${weather.current.relativeHumidityPct}% humidity (${weather.current.weatherLabel}). Next 7-day projected rain: ${weather.dailyForecast
                      .reduce((s, d) => s + d.precipitationMm, 0)
                      .toFixed(1)} mm.`
                  : `Historical normal rainfall for ${selectedDistrict} is ${districtInfo.normalAnnualRainfallMm} mm/year (${districtInfo.normalMonsoonRainfallMm} mm during monsoon).`}
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-3 text-xs">
              <button
                type="button"
                onClick={() => navigate('/farming-assistant')}
                className="font-semibold text-[#174D32] hover:underline"
              >
                Ask AI Farming Assistant →
              </button>
              <button
                type="button"
                onClick={() => navigate('/datasets')}
                className="font-semibold text-[#278A4D] hover:underline"
              >
                Explore Full Analytics &amp; Outliers →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Bihar 38-District Analytical Overview */}
      <section className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#1C3025]">
              Bihar Agricultural Data Analytics
            </h2>
            <p className="text-xs sm:text-sm text-[#546B5C] mt-0.5">
              Source: {primaryCatalogue?.source || 'Bihar DES Reference'} · Coverage: All 38 Bihar Districts
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label htmlFor="dash-year" className="block text-[11px] text-[#546B5C] mb-1">
                Agricultural Year
              </label>
              <select
                id="dash-year"
                value={filterYear}
                onChange={(e) => setFilterYear(e.target.value)}
                className="bg-white border border-[#DFE6D5] rounded-lg px-3 py-1.5 text-xs font-medium text-[#1C3025]"
              >
                {overview.yearsCovered.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="dash-crop" className="block text-[11px] text-[#546B5C] mb-1">
                Crop
              </label>
              <select
                id="dash-crop"
                value={filterCrop}
                onChange={(e) => setFilterCrop(e.target.value)}
                className="bg-white border border-[#DFE6D5] rounded-lg px-3 py-1.5 text-xs font-medium text-[#1C3025]"
              >
                <option value="All">All Crops</option>
                {availableCrops.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="dash-season" className="block text-[11px] text-[#546B5C] mb-1">
                Season
              </label>
              <select
                id="dash-season"
                value={filterSeason}
                onChange={(e) => setFilterSeason(e.target.value)}
                className="bg-white border border-[#DFE6D5] rounded-lg px-3 py-1.5 text-xs font-medium text-[#1C3025]"
              >
                <option value="All">All Seasons</option>
                <option value="Kharif">Kharif</option>
                <option value="Rabi">Rabi</option>
                <option value="Whole Year">Whole Year</option>
              </select>
            </div>
          </div>
        </div>

        {/* KPI Metric Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#DFE6D5] rounded-xl p-4">
            <p className="text-xs text-[#546B5C]">Statewide Production ({overview.latestYear})</p>
            <p className="text-xl sm:text-2xl font-bold text-[#174D32] mt-1">
              <AnimatedCounter value={overview.totalProductionTonnes} suffix=" t" />
            </p>
          </div>
          <div className="bg-white border border-[#DFE6D5] rounded-xl p-4">
            <p className="text-xs text-[#546B5C]">Cultivated Area ({overview.latestYear})</p>
            <p className="text-xl sm:text-2xl font-bold text-[#174D32] mt-1">
              <AnimatedCounter value={overview.totalAreaHectares} suffix=" ha" />
            </p>
          </div>
          <div className="bg-white border border-[#DFE6D5] rounded-xl p-4">
            <p className="text-xs text-[#546B5C]">Weighted Average Yield</p>
            <p className="text-xl sm:text-2xl font-bold text-[#174D32] mt-1">
              <AnimatedCounter value={overview.averageYieldKgPerHa} suffix=" kg/ha" />
            </p>
          </div>
          <div className="bg-white border border-[#DFE6D5] rounded-xl p-4">
            <p className="text-xs text-[#546B5C]">Districts Covered</p>
            <p className="text-xl sm:text-2xl font-bold text-[#174D32] mt-1">
              <AnimatedCounter value={overview.uniqueDistricts} suffix=" / 38" />
            </p>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <HorizontalBarChart
            title={`Top Bihar Districts · ${filterCrop === 'All' ? 'All Crops' : filterCrop} Production`}
            subtitle={`Highlighted row marks active district (${selectedDistrict}) if ranked in top 8`}
            data={districtRankings.map((d) => ({
              label: d.district,
              value: d.totalProductionTonnes,
              secondaryText: `${d.weightedYieldKgPerHa.toLocaleString()} kg/ha`,
              highlight: d.district === selectedDistrict,
            }))}
            unit="Tonnes"
            source="Bihar DES / data.gov.in Reference"
            year={filterYear}
            coverage="38 Bihar Districts"
          />

          <TrendLineChart
            title={`${selectedDistrict} · Multi-Year ${
              filterCrop === 'All' ? 'Combined' : filterCrop
            } Production Trend`}
            subtitle="Calculated across loaded agricultural years"
            points={yearlyTrend.map((pt) => ({
              label: pt.year,
              value: pt.totalProductionTonnes,
              note:
                pt.yoyProductionChangePct !== null
                  ? `YoY ${pt.yoyProductionChangePct >= 0 ? '+' : ''}${pt.yoyProductionChangePct}%`
                  : undefined,
            }))}
            unit="Tonnes"
            source="Bihar DES / data.gov.in Reference"
            year={overview.yearsCovered.join(', ')}
            coverage={selectedDistrict}
          />
        </div>

        {/* District Crop & Seasonal Distribution */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <HorizontalBarChart
            title={`${selectedDistrict} Crop Output Breakdown`}
            subtitle={`Recorded production and yield across ${selectedDistrict} crops`}
            data={selectedDistrictCrops.map((c) => ({
              label: c.crop,
              value: c.totalProductionTonnes,
              secondaryText: `${c.season} · ${c.weightedYieldKgPerHa.toLocaleString()} kg/ha`,
            }))}
            unit="Tonnes"
            source="Bihar DES / data.gov.in Reference"
            year={filterYear}
            coverage={selectedDistrict}
            barColor="#174D32"
          />

          <div className="bg-white border border-[#DFE6D5] rounded-xl p-6 flex flex-col justify-between">
            <div>
              <h3 className="text-base font-semibold text-[#1C3025] mb-1">
                {selectedDistrict} Seasonal Distribution ({filterYear})
              </h3>
              <p className="text-xs text-[#546B5C] mb-4">
                Share of cultivated area and recorded output by agricultural season
              </p>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-[#DFE6D5] text-xs text-[#546B5C]">
                      <th className="py-2 font-medium">Season</th>
                      <th className="py-2 font-medium text-right">Area (ha)</th>
                      <th className="py-2 font-medium text-right">Production (t)</th>
                      <th className="py-2 font-medium text-right">Area Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFF4E8]">
                    {seasonalBreakdown.map((s) => (
                      <tr key={s.season} className="hover:bg-[#F8FAF2]">
                        <td className="py-2.5 font-medium text-[#1C3025]">{s.season}</td>
                        <td className="py-2.5 text-right font-mono tabular-nums">
                          {s.totalAreaHectares.toLocaleString()}
                        </td>
                        <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-[#174D32]">
                          {s.totalProductionTonnes.toLocaleString()}
                        </td>
                        <td className="py-2.5 text-right font-mono tabular-nums">
                          {s.shareOfAreaPct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#EBF0E4] text-[11px] text-[#5C7464]">
              Source: Bihar DES Reference · Year: {filterYear} · Coverage: {selectedDistrict}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
