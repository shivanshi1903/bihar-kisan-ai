import React from 'react';
import { BIHAR_DISTRICTS } from '../data/biharDistricts';
import { useAgriData } from '../context/AgriDataContext';

export const AboutPage: React.FC = () => {
  const { navigate } = useAgriData();

  const zoneCounts = BIHAR_DISTRICTS.reduce<Record<string, number>>((acc, d) => {
    acc[d.zone] = (acc[d.zone] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-8">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-white border border-[#DFE6D5] rounded-2xl p-6 sm:p-8">
        <div className="lg:col-span-8 flex flex-col justify-between space-y-4">
          <div>
            <p className="text-xs font-medium text-[#278A4D]">
              About Bihar KisanSathi AI · Transparent Agriculture Technology
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C3025] mt-1">
              Built for Bihar&apos;s 38 Districts &amp; Four Agro-Climatic Zones
            </h1>
            <p className="text-sm text-[#4B6354] mt-3 leading-relaxed">
              Bihar KisanSathi AI is a data-driven smart farming platform tailored specifically for Bihar&apos;s diverse alluvial plains—from high-rainfall Zone II Kosi districts to Sone canal-irrigated Zone III-B paddy-wheat belts. Every chart, crop benchmark, weather alert, and AI diagnostic separates verified reference statistics from live feeds and clearly labels unavailable integrations.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/datasets')}
              className="px-4 py-2 rounded-lg bg-[#174D32] text-white text-xs font-semibold hover:bg-[#103B27]"
            >
              Inspect Active Datasets
            </button>
            <button
              type="button"
              onClick={() => navigate('/bihar-government-schemes')}
              className="px-4 py-2 rounded-lg bg-[#EFF4E8] text-[#174D32] text-xs font-semibold hover:bg-[#DFE6D5]"
            >
              View Official Schemes
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl overflow-hidden border border-[#DFE6D5]">
          <img
            src="/src/assets/images/bihar_farmer_portrait_1796453556837.jpg"
            alt="Bihar farmer and agronomist standing near green crop fields"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover min-h-[220px]"
          />
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DFE6D5] rounded-2xl p-6 space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#1C3025]">
            Official Data Sources Referenced
          </h2>
          <ul className="space-y-2 text-sm text-[#4B6354]">
            <li>• Bihar Directorate of Economics &amp; Statistics (des.bihar.gov.in)</li>
            <li>• Bihar e-Statistics Public Dashboard (e-statistics.bihar.gov.in)</li>
            <li>• Government of India Open Data Platform (data.gov.in &amp; AGMARKNET)</li>
            <li>• Open-Meteo Live Meteorological Forecast API (district coordinates)</li>
            <li>• IMD Long-Period Average (LPA) District Normal Rainfall Baselines</li>
          </ul>
        </div>

        <div className="bg-white border border-[#DFE6D5] rounded-2xl p-6 space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#1C3025]">
            Bihar Agro-Climatic Coverage (38 Districts)
          </h2>
          <ul className="space-y-2 text-sm text-[#4B6354]">
            {Object.entries(zoneCounts).map(([zone, count]) => (
              <li key={zone} className="flex justify-between border-b border-[#EFF4E8] pb-1.5 last:border-0">
                <span>{zone}</span>
                <span className="font-mono tabular-nums font-semibold text-[#174D32]">
                  {count} districts
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
};
