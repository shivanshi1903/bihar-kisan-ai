import React, { useMemo, useState } from 'react';
import { Droplets } from 'lucide-react';
import { useAgriData } from '../context/AgriDataContext';

const CROP_STAGE_WATER_MM_DAY: Record<string, Record<string, number>> = {
  Rice: {
    'Nursery / Transplanting': 5.5,
    'Active Tillering': 6.0,
    'Panicle Initiation / Flowering': 7.5,
    'Grain Filling': 5.0,
    'Ripening / Pre-Harvest': 1.0,
  },
  Wheat: {
    'Crown Root Initiation (21 DAS)': 4.2,
    'Active Tillering': 4.0,
    'Flowering / Booting': 5.2,
    'Milking / Grain Filling': 4.5,
    Maturity: 1.0,
  },
  Maize: {
    'Early Vegetative': 3.5,
    'Knee-High Stage': 4.5,
    'Tasseling & Silking': 6.2,
    'Grain Filling': 4.8,
    Maturity: 1.5,
  },
  Potato: {
    'Sprouting / Emergence': 3.0,
    'Stolon & Tuber Initiation': 4.8,
    'Tuber Bulking': 5.5,
    Maturity: 1.5,
  },
};

export const JalRakshakPage: React.FC = () => {
  const { selectedDistrict, districtInfo, weather } = useAgriData();

  const [crop, setCrop] = useState<'Rice' | 'Wheat' | 'Maize' | 'Potato'>('Wheat');
  const stageOptions = Object.keys(CROP_STAGE_WATER_MM_DAY[crop]);
  const [growthStage, setGrowthStage] = useState<string>(stageOptions[0]);
  const [soilMoisturePct, setSoilMoisturePct] = useState<number>(48);
  const [recentRainMm, setRecentRainMm] = useState<number>(() =>
    weather ? Number(weather.current.precipitationMm.toFixed(1)) : 4
  );
  const [waterSource, setWaterSource] = useState<'Canal + Tubewell' | 'Tubewell' | 'Diesel Pump' | 'Rainfed'>(
    'Tubewell'
  );

  const stageRequirementMmDay = CROP_STAGE_WATER_MM_DAY[crop]?.[growthStage] ?? 4.5;
  const sevenDayDemandMm = Number((stageRequirementMmDay * 7).toFixed(1));
  const projectedForecastRainMm = weather
    ? Number(
        weather.dailyForecast.reduce((sum, d) => sum + d.precipitationMm, 0).toFixed(1)
      )
    : 0;
  const effectiveSupplyMm = Number((recentRainMm + projectedForecastRainMm * 0.7).toFixed(1));
  const netIrrigationGapMm = Math.max(0, Number((sevenDayDemandMm - effectiveSupplyMm).toFixed(1)));

  const advisory = useMemo(() => {
    if (growthStage.toLowerCase().includes('ripening') || growthStage.toLowerCase().includes('maturity')) {
      return {
        action: 'Withhold Irrigation — Pre-Harvest Drying',
        urgency: 'Low',
        detail:
          'Crop is in physiological maturity. Avoid standing water to ensure uniform grain drying and easier harvesting.',
      };
    }
    if (soilMoisturePct < 38 && netIrrigationGapMm > 15) {
      return {
        action: 'Schedule Light Irrigation Within 24–48 Hours',
        urgency: 'High',
        detail: `Soil moisture (${soilMoisturePct}%) is below optimal root-zone threshold for ${crop} (${growthStage}), and 7-day crop demand (${sevenDayDemandMm} mm) exceeds expected rainfall supply.`,
      };
    }
    if (soilMoisturePct >= 65 || effectiveSupplyMm >= sevenDayDemandMm) {
      return {
        action: 'Defer Irrigation & Monitor Drainage',
        urgency: 'Low',
        detail: `Current soil moisture (${soilMoisturePct}%) and forecasted rainfall (${projectedForecastRainMm} mm) cover near-term crop demand.`,
      };
    }
    return {
      action: 'Plan Controlled Irrigation in 3–4 Days',
      urgency: 'Moderate',
      detail: `Apply light supplemental irrigation (${Math.round(netIrrigationGapMm)} mm net depth) during early morning or evening to minimize evaporation.`,
    };
  }, [crop, growthStage, soilMoisturePct, netIrrigationGapMm, sevenDayDemandMm, effectiveSupplyMm, projectedForecastRainMm]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C3025]">
          JalRakshak – Smart Irrigation Advisory
        </h1>
        <p className="text-sm text-[#546B5C] mt-1">
          Balance crop stage water demand with root-zone moisture and {selectedDistrict} meteorological conditions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls */}
        <div className="lg:col-span-5 bg-white border border-[#DFE6D5] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#1C3025]">
            Field Moisture &amp; Crop Stage
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="jr-crop" className="block text-xs font-medium text-[#1C3025] mb-1">
                Crop
              </label>
              <select
                id="jr-crop"
                value={crop}
                onChange={(e) => {
                  const nextCrop = e.target.value as 'Rice' | 'Wheat' | 'Maize' | 'Potato';
                  setCrop(nextCrop);
                  setGrowthStage(Object.keys(CROP_STAGE_WATER_MM_DAY[nextCrop])[0]);
                }}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm bg-white"
              >
                <option value="Wheat">Wheat</option>
                <option value="Rice">Rice (Paddy)</option>
                <option value="Maize">Maize</option>
                <option value="Potato">Potato</option>
              </select>
            </div>

            <div>
              <label htmlFor="jr-stage" className="block text-xs font-medium text-[#1C3025] mb-1">
                Crop Growth Stage
              </label>
              <select
                id="jr-stage"
                value={growthStage}
                onChange={(e) => setGrowthStage(e.target.value)}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm bg-white"
              >
                {stageOptions.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <label htmlFor="jr-moisture" className="font-medium text-[#1C3025]">
                Estimated Soil Moisture
              </label>
              <span className="font-mono tabular-nums font-semibold text-[#174D32]">
                {soilMoisturePct}%
              </span>
            </div>
            <input
              id="jr-moisture"
              type="range"
              min={15}
              max={90}
              value={soilMoisturePct}
              onChange={(e) => setSoilMoisturePct(Number(e.target.value))}
              className="w-full accent-[#174D32]"
            />
            <div className="flex justify-between text-[11px] text-[#5C7464]">
              <span>Dry (15%)</span>
              <span>Field Capacity (55–65%)</span>
              <span>Saturated (90%)</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="jr-rain" className="block text-xs font-medium text-[#1C3025] mb-1">
                Recent 3-Day Rainfall (mm)
              </label>
              <input
                id="jr-rain"
                type="number"
                min={0}
                step={0.5}
                value={recentRainMm}
                onChange={(e) => setRecentRainMm(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="jr-source" className="block text-xs font-medium text-[#1C3025] mb-1">
                Water Source
              </label>
              <select
                id="jr-source"
                value={waterSource}
                onChange={(e) =>
                  setWaterSource(
                    e.target.value as 'Canal + Tubewell' | 'Tubewell' | 'Diesel Pump' | 'Rainfed'
                  )
                }
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm bg-white"
              >
                <option value="Canal + Tubewell">Canal + Tubewell</option>
                <option value="Tubewell">Electric Tubewell</option>
                <option value="Diesel Pump">Diesel Pump Set</option>
                <option value="Rainfed">Rainfed Only</option>
              </select>
            </div>
          </div>

          <div className="rounded-xl overflow-hidden border border-[#E2E8DC]">
            <img
              src="/src/assets/images/smart_irrigation_canal_1796453556443.jpg"
              alt="Regulated agricultural irrigation channel in Bihar farmland"
              referrerPolicy="no-referrer"
              className="w-full h-40 object-cover"
            />
            <p className="p-3 text-xs text-[#546B5C] bg-[#F8FAF2]">
              {selectedDistrict} Infrastructure: {districtInfo.majorIrrigationSource}
            </p>
          </div>
        </div>

        {/* Visualization & Advisory */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white border border-[#DFE6D5] rounded-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#278A4D]">
                  Urgency: {advisory.urgency}
                </p>
                <h2 className="font-display text-xl font-bold text-[#174D32] mt-0.5">
                  {advisory.action}
                </h2>
              </div>
              <Droplets className="w-6 h-6 text-[#278A4D] shrink-0" />
            </div>

            <p className="text-sm text-[#1C3025] leading-relaxed">{advisory.detail}</p>

            {/* Water Balance Bars */}
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-semibold text-[#546B5C]">
                7-Day Water Requirement vs Effective Rainfall Supply (mm)
              </h3>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Estimated Crop Water Demand ({crop} · {growthStage})</span>
                  <span className="font-mono tabular-nums font-semibold">{sevenDayDemandMm} mm</span>
                </div>
                <div className="h-3 bg-[#EFF4E8] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#174D32] rounded-full"
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Recent + Forecast Effective Rainfall</span>
                  <span className="font-mono tabular-nums font-semibold">{effectiveSupplyMm} mm</span>
                </div>
                <div className="h-3 bg-[#EFF4E8] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#65B84B] rounded-full"
                    style={{
                      width: `${Math.min(100, (effectiveSupplyMm / Math.max(sevenDayDemandMm, 1)) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Estimated Net Supplemental Irrigation Gap</span>
                  <span className="font-mono tabular-nums font-semibold text-[#E8AC23]">
                    {netIrrigationGapMm} mm
                  </span>
                </div>
                <div className="h-3 bg-[#EFF4E8] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#F5C542] rounded-full"
                    style={{
                      width: `${Math.min(100, (netIrrigationGapMm / Math.max(sevenDayDemandMm, 1)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="bg-[#F8FAF2] border border-[#E2E8DC] rounded-xl p-4 text-xs text-[#4B6354] space-y-1.5">
              <p className="font-semibold text-[#1C3025]">Water Conservation Practices</p>
              <p>
                {crop === 'Rice'
                  ? 'Adopt Alternate Wetting and Drying (AWD): allow ponded water to subside 10–15 cm below soil surface before re-irrigating during vegetative growth to cut pumping fuel.'
                  : 'Use border-strip or furrow irrigation for uniform application and avoid waterlogging in heavy clay/Tal soils.'}
              </p>
              {waterSource === 'Diesel Pump' && (
                <p>
                  Note: Farmers using diesel pump sets in Bihar may check eligibility for seasonal Bihar Diesel Anudan Yojana on dbtagriculture.bihar.gov.in.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
