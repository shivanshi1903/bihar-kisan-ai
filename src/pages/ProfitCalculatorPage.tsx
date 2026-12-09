import React, { useMemo, useState } from 'react';
import { BookmarkPlus, Calculator } from 'lucide-react';
import { BIHAR_DISTRICTS } from '../data/biharDistricts';
import { useAgriData } from '../context/AgriDataContext';
import { aggregateByCrop, computeOverviewStats } from '../utils/analyticsEngine';

export const ProfitCalculatorPage: React.FC = () => {
  const { selectedDistrict, setSelectedDistrict, dataset, mandiRecords, mandiIsDemo, saveReport } =
    useAgriData();

  const overview = useMemo(() => computeOverviewStats(dataset), [dataset]);
  const districtCrops = useMemo(
    () => aggregateByCrop(dataset, { district: selectedDistrict, year: overview.latestYear }),
    [dataset, selectedDistrict, overview.latestYear]
  );

  const [crop, setCrop] = useState<string>('Wheat');
  const [farmSizeAcres, setFarmSizeAcres] = useState<number>(2);
  const [seedCost, setSeedCost] = useState<number>(3600);
  const [fertilizerCost, setFertilizerCost] = useState<number>(7400);
  const [labourCost, setLabourCost] = useState<number>(11500);
  const [irrigationCost, setIrrigationCost] = useState<number>(4800);
  const [machineryCost, setMachineryCost] = useState<number>(6200);
  const [transportCost, setTransportCost] = useState<number>(2200);
  const [expectedProductionQtl, setExpectedProductionQtl] = useState<number>(24);
  const [expectedPricePerQtl, setExpectedPricePerQtl] = useState<number>(2390);

  const benchmarkCrop = districtCrops.find(
    (c) => c.crop.toLowerCase() === crop.toLowerCase()
  );
  // 1 hectare = 2.47105 acres; 1 tonne = 10 quintals
  const benchmarkExpectedQtl = benchmarkCrop
    ? Number((((benchmarkCrop.weightedYieldKgPerHa / 100) / 2.47105) * farmSizeAcres).toFixed(1))
    : null;

  const matchingMandi = mandiRecords.find((m) =>
    m.commodity.toLowerCase().includes(crop.toLowerCase().split(' ')[0])
  );

  const totalCost =
    seedCost + fertilizerCost + labourCost + irrigationCost + machineryCost + transportCost;
  const estimatedRevenue = expectedProductionQtl * expectedPricePerQtl;
  const estimatedNet = estimatedRevenue - totalCost;
  const costPerQuintal =
    expectedProductionQtl > 0 ? Math.round(totalCost / expectedProductionQtl) : 0;
  const breakEvenPrice =
    expectedProductionQtl > 0 ? Math.round(totalCost / expectedProductionQtl) : 0;

  const applyDistrictYieldReference = () => {
    if (benchmarkExpectedQtl !== null) {
      setExpectedProductionQtl(benchmarkExpectedQtl);
    }
  };

  const applyMandiPriceReference = () => {
    if (matchingMandi) {
      setExpectedPricePerQtl(matchingMandi.modalPrice);
    }
  };

  const handleSave = () => {
    saveReport({
      title: `Profit & Break-Even Analysis – ${selectedDistrict} (${crop})`,
      module: 'Profit Calculator',
      district: selectedDistrict,
      crop,
      datasetSource: `User Input Ledger + ${selectedDistrict} DES Benchmark (${overview.latestYear})`,
      agriculturalYear: overview.latestYear,
      inputs: {
        District: selectedDistrict,
        Crop: crop,
        FarmSizeAcres: farmSizeAcres,
        TotalCostINR: totalCost,
        ExpectedProductionQuintals: expectedProductionQtl,
        ExpectedSellingPriceINRPerQtl: expectedPricePerQtl,
      },
      findings: [
        `Total Cultivation Cost (User-Entered): ₹${totalCost.toLocaleString()}`,
        `Estimated Gross Revenue: ₹${estimatedRevenue.toLocaleString()}`,
        `Estimated Net ${estimatedNet >= 0 ? 'Profit' : 'Loss'}: ₹${Math.abs(estimatedNet).toLocaleString()}`,
        `Cost per Quintal / Break-Even Selling Price: ₹${breakEvenPrice.toLocaleString()} / qtl`,
      ],
      recommendations: [
        `Break-even requires achieving at least ₹${breakEvenPrice.toLocaleString()} per quintal at ${expectedProductionQtl} quintals output.`,
        'Track diesel/irrigation and fertilizer outlays closely to lower per-quintal production cost.',
      ],
      limitations: [
        'Estimates reflect user-entered costs and expected yield/prices; actual harvest weights, grading deductions, and mandi fluctuations may change realized profit.',
      ],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C3025]">
            Farm Profit &amp; Break-Even Calculator
          </h1>
          <p className="text-sm text-[#546B5C] mt-1">
            Calculate cultivation cost per quintal, break-even price, and estimated profit or loss with clear separation between your inputs and reference benchmarks.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#174D32] text-white text-sm font-medium hover:bg-[#103B27] shrink-0"
        >
          <BookmarkPlus className="w-4 h-4 text-[#F5C542]" />
          <span>Save Calculation</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Ledger */}
        <div className="lg:col-span-7 bg-white border border-[#DFE6D5] rounded-2xl p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="pc-dist" className="block text-xs font-medium text-[#1C3025] mb-1">
                District
              </label>
              <select
                id="pc-dist"
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm bg-white"
              >
                {BIHAR_DISTRICTS.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pc-crop" className="block text-xs font-medium text-[#1C3025] mb-1">
                Crop
              </label>
              <select
                id="pc-crop"
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm bg-white"
              >
                {Array.from(new Set(dataset.map((r) => r.crop))).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pc-acres" className="block text-xs font-medium text-[#1C3025] mb-1">
                Farm Size (Acres)
              </label>
              <input
                id="pc-acres"
                type="number"
                min={0.25}
                step={0.25}
                value={farmSizeAcres}
                onChange={(e) => setFarmSizeAcres(Number(e.target.value) || 1)}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-[#1C3025] mb-3">
              User-Entered Cultivation Expenses (INR)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                { label: 'Seed Cost (₹)', val: seedCost, set: setSeedCost },
                { label: 'Fertilizer & Nutrients (₹)', val: fertilizerCost, set: setFertilizerCost },
                { label: 'Labour Cost (₹)', val: labourCost, set: setLabourCost },
                { label: 'Irrigation / Diesel (₹)', val: irrigationCost, set: setIrrigationCost },
                { label: 'Machinery / Tractor (₹)', val: machineryCost, set: setMachineryCost },
                { label: 'Transport & Mandi (₹)', val: transportCost, set: setTransportCost },
              ].map((item) => (
                <div key={item.label}>
                  <label className="block text-xs text-[#546B5C] mb-1">{item.label}</label>
                  <input
                    type="number"
                    min={0}
                    value={item.val}
                    onChange={(e) => item.set(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm font-mono tabular-nums"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#EBF0E4] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-[#1C3025]">
                  Expected Production (Quintals)
                </label>
                {benchmarkExpectedQtl !== null && (
                  <button
                    type="button"
                    onClick={applyDistrictYieldReference}
                    className="text-[11px] font-semibold text-[#278A4D] hover:underline"
                  >
                    Use {selectedDistrict} Avg ({benchmarkExpectedQtl} qtl)
                  </button>
                )}
              </div>
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={expectedProductionQtl}
                onChange={(e) => setExpectedProductionQtl(Math.max(0.5, Number(e.target.value) || 0.5))}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-[#1C3025]">
                  Expected Selling Price (₹ / qtl)
                </label>
                {matchingMandi && (
                  <button
                    type="button"
                    onClick={applyMandiPriceReference}
                    className="text-[11px] font-semibold text-[#278A4D] hover:underline"
                  >
                    Use Mandi Ref (₹{matchingMandi.modalPrice})
                  </button>
                )}
              </div>
              <input
                type="number"
                min={100}
                step={10}
                value={expectedPricePerQtl}
                onChange={(e) => setExpectedPricePerQtl(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* Financial Output */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#174D32] text-white rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#A6D96A] font-medium">
                Estimated Financial Outcome (User Estimate)
              </span>
              <Calculator className="w-5 h-5 text-[#F5C542]" />
            </div>

            <div>
              <p className="text-xs text-white/75">
                Estimated Net {estimatedNet >= 0 ? 'Profit' : 'Loss'}
              </p>
              <p
                className={`text-3xl font-mono tabular-nums font-bold mt-1 ${
                  estimatedNet >= 0 ? 'text-[#F5C542]' : 'text-red-300'
                }`}
              >
                {estimatedNet >= 0 ? '+' : '-'}₹{Math.abs(estimatedNet).toLocaleString()}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/15 text-sm">
              <div>
                <p className="text-xs text-white/75">Total Cost</p>
                <p className="font-mono tabular-nums font-semibold">
                  ₹{totalCost.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-white/75">Est. Revenue</p>
                <p className="font-mono tabular-nums font-semibold">
                  ₹{estimatedRevenue.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-white/75">Cost / Quintal</p>
                <p className="font-mono tabular-nums font-semibold">
                  ₹{costPerQuintal.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-white/75">Break-Even Price</p>
                <p className="font-mono tabular-nums font-semibold text-[#A6D96A]">
                  ₹{breakEvenPrice.toLocaleString()} / qtl
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#DFE6D5] rounded-2xl p-5 text-xs text-[#546B5C] space-y-2">
            <p className="font-semibold text-[#1C3025]">Source Attribution &amp; Disclaimer</p>
            <p>
              • Expense rows &amp; expected output above reflect <strong className="text-[#1C3025]">user-entered figures</strong>.
            </p>
            {benchmarkCrop && (
              <p>
                • Official District Yield Reference ({selectedDistrict}, {overview.latestYear}):{' '}
                <span className="font-mono tabular-nums text-[#174D32]">
                  {benchmarkCrop.weightedYieldKgPerHa.toLocaleString()} kg/ha
                </span>{' '}
                (approx. {benchmarkExpectedQtl} qtl for {farmSizeAcres} acres).
              </p>
            )}
            {matchingMandi && (
              <p>
                • Mandi Reference ({mandiIsDemo ? 'DEMO DATA Snapshot' : 'Live AGMARKNET'}): ₹
                {matchingMandi.modalPrice.toLocaleString()}/qtl at {matchingMandi.market} (Date:{' '}
                {matchingMandi.date}).
              </p>
            )}
            <p>
              • Profitability is never guaranteed; weather shocks, pest pressure, and mandi arrival timing affect realized returns.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
