import React, { useMemo, useState } from 'react';
import { AlertCircle, Store } from 'lucide-react';
import { HorizontalBarChart } from '../components/Charts';
import { useAgriData } from '../context/AgriDataContext';

export const MandiMitraPage: React.FC = () => {
  const { mandiRecords, mandiIsDemo, mandiSource, mandiLoading, selectedDistrict } = useAgriData();

  const [districtFilter, setDistrictFilter] = useState<string>('All');
  const [commodityFilter, setCommodityFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const districts = useMemo(
    () => Array.from(new Set(mandiRecords.map((r) => r.district))).sort(),
    [mandiRecords]
  );
  const commodities = useMemo(
    () => Array.from(new Set(mandiRecords.map((r) => r.commodity))).sort(),
    [mandiRecords]
  );
  const categories = useMemo(
    () => Array.from(new Set(mandiRecords.map((r) => r.category))).sort(),
    [mandiRecords]
  );

  const filtered = useMemo(() => {
    return mandiRecords.filter((r) => {
      if (districtFilter !== 'All' && r.district !== districtFilter) return false;
      if (commodityFilter !== 'All' && r.commodity !== commodityFilter) return false;
      if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
      return true;
    });
  }, [mandiRecords, districtFilter, commodityFilter, categoryFilter]);

  const marketComparisonData = useMemo(() => {
    return filtered.slice(0, 8).map((r) => ({
      label: `${r.market} (${r.commodity})`,
      value: r.modalPrice,
      secondaryText: `₹${r.minPrice}–₹${r.maxPrice}`,
      highlight: r.district.toLowerCase() === selectedDistrict.toLowerCase(),
    }));
  }, [filtered, selectedDistrict]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C3025]">
          MandiMitra – Bihar Agricultural Market Prices
        </h1>
        <p className="text-sm text-[#546B5C] mt-1">
          Compare minimum, maximum, and modal mandi prices across Bihar markets with mandatory date and source transparency.
        </p>
      </div>

      {/* Honest Data Source / Demo Banner */}
      <div
        className={`rounded-xl border p-4 flex items-start gap-3 text-sm ${
          mandiIsDemo
            ? 'bg-[#FFF4C2]/70 border-[#E8AC23] text-[#1C3025]'
            : 'bg-white border-[#278A4D] text-[#1C3025]'
        }`}
      >
        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-[#174D32]" />
        <div>
          <p className="font-semibold">
            {mandiIsDemo ? 'DEMO DATA — Reference Historical Snapshot' : 'Live Official AGMARKNET Feed'}
          </p>
          <p className="text-xs mt-0.5 text-[#4B6354]">
            Source: {mandiSource}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#DFE6D5] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="mm-dist" className="block text-xs font-medium text-[#1C3025] mb-1">
            Filter by District
          </label>
          <select
            id="mm-dist"
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm bg-white"
          >
            <option value="All">All Listed Bihar Districts</option>
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="mm-comm" className="block text-xs font-medium text-[#1C3025] mb-1">
            Filter by Commodity
          </label>
          <select
            id="mm-comm"
            value={commodityFilter}
            onChange={(e) => setCommodityFilter(e.target.value)}
            className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm bg-white"
          >
            <option value="All">All Commodities</option>
            {commodities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="mm-cat" className="block text-xs font-medium text-[#1C3025] mb-1">
            Category
          </label>
          <select
            id="mm-cat"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm bg-white"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Market Comparison Chart */}
      <HorizontalBarChart
        title="Modal Price Comparison Across Filtered Bihar Markets"
        subtitle={
          mandiIsDemo
            ? 'DEMO DATA snapshot values shown for reference comparison only'
            : 'Official AGMARKNET modal prices'
        }
        data={marketComparisonData}
        unit="INR / Quintal"
        source={mandiIsDemo ? 'DEMO DATA (AGMARKNET Reference)' : 'data.gov.in AGMARKNET'}
        year={filtered[0]?.date || 'Reference'}
        coverage="Bihar APMC Markets"
      />

      {/* Prices Table */}
      <div className="bg-white border border-[#DFE6D5] rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-semibold text-[#1C3025] flex items-center gap-2">
            <Store className="w-5 h-5 text-[#278A4D]" />
            <span>Mandi Price Ledger ({filtered.length} records)</span>
          </h2>
        </div>

        {mandiLoading ? (
          <div className="space-y-2 animate-pulse">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-10 bg-[#EFF4E8] rounded" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#546B5C]">
            No mandi records match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-[#DFE6D5] text-xs text-[#546B5C]">
                  <th className="py-2 font-medium">District</th>
                  <th className="py-2 font-medium">Market</th>
                  <th className="py-2 font-medium">Commodity</th>
                  <th className="py-2 font-medium">Date</th>
                  <th className="py-2 font-medium text-right">Min (₹)</th>
                  <th className="py-2 font-medium text-right">Max (₹)</th>
                  <th className="py-2 font-medium text-right">Modal (₹/qtl)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF4E8]">
                {filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F8FAF2]">
                    <td className="py-2.5 font-medium text-[#1C3025]">{row.district}</td>
                    <td className="py-2.5 text-[#4B6354]">{row.market}</td>
                    <td className="py-2.5 text-[#1C3025]">
                      {row.commodity}
                      <span className="text-xs text-[#5C7464] ml-1.5">· {row.category}</span>
                    </td>
                    <td className="py-2.5 font-mono tabular-nums text-xs text-[#546B5C]">
                      {row.date}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums">
                      ₹{row.minPrice.toLocaleString()}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums">
                      ₹{row.maxPrice.toLocaleString()}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums font-bold text-[#174D32]">
                      ₹{row.modalPrice.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
