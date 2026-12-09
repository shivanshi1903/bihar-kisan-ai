import React from 'react';
import { CloudRain, RefreshCw, Thermometer, Wind } from 'lucide-react';
import { HorizontalBarChart } from '../components/Charts';
import { BIHAR_DISTRICTS } from '../data/biharDistricts';
import { useAgriData } from '../context/AgriDataContext';

export const MausamAlertPage: React.FC = () => {
  const {
    selectedDistrict,
    districtInfo,
    weather,
    weatherLoading,
    weatherError,
    refreshWeather,
  } = useAgriData();

  const total7DayForecastRain = weather
    ? Number(weather.dailyForecast.reduce((s, d) => s + d.precipitationMm, 0).toFixed(1))
    : 0;

  const zoneDistrictRainfall = BIHAR_DISTRICTS.filter((d) => d.zone === districtInfo.zone)
    .slice(0, 10)
    .map((d) => ({
      label: d.name,
      value: d.normalAnnualRainfallMm,
      secondaryText: `Monsoon ${d.normalMonsoonRainfallMm} mm`,
      highlight: d.name === selectedDistrict,
    }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C3025]">
            MausamAlert – Live Weather &amp; Historical Rainfall
          </h1>
          <p className="text-sm text-[#546B5C] mt-1">
            Live Open-Meteo meteorological forecast for {selectedDistrict} ({districtInfo.lat.toFixed(2)}°N, {districtInfo.lon.toFixed(2)}°E), separated cleanly from historical IMD normal rainfall baselines.
          </p>
        </div>
        <button
          type="button"
          onClick={refreshWeather}
          disabled={weatherLoading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#174D32] text-white text-sm font-medium hover:bg-[#103B27] disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${weatherLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Live Weather</span>
        </button>
      </div>

      {/* Live Current Conditions */}
      {weatherLoading && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-white border border-[#DFE6D5] rounded-xl animate-pulse" />
          ))}
        </div>
      )}

      {weatherError && !weatherLoading && (
        <div className="bg-[#FFF4C2] border border-[#E8AC23] rounded-xl p-4 text-sm text-[#1C3025]">
          <p className="font-semibold">Live Weather Feed Unavailable</p>
          <p className="mt-1">{weatherError}</p>
        </div>
      )}

      {weather && !weatherLoading && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#DFE6D5] rounded-xl p-4">
              <div className="flex items-center justify-between text-xs text-[#546B5C]">
                <span>Current Temperature</span>
                <Thermometer className="w-4 h-4 text-[#174D32]" />
              </div>
              <p className="text-2xl font-mono tabular-nums font-bold text-[#174D32] mt-1">
                {weather.current.temperatureC}°C
              </p>
              <p className="text-xs text-[#546B5C] mt-0.5">{weather.current.weatherLabel}</p>
            </div>

            <div className="bg-white border border-[#DFE6D5] rounded-xl p-4">
              <div className="flex items-center justify-between text-xs text-[#546B5C]">
                <span>Relative Humidity</span>
                <CloudRain className="w-4 h-4 text-[#278A4D]" />
              </div>
              <p className="text-2xl font-mono tabular-nums font-bold text-[#174D32] mt-1">
                {weather.current.relativeHumidityPct}%
              </p>
              <p className="text-xs text-[#546B5C] mt-0.5">Live observation</p>
            </div>

            <div className="bg-white border border-[#DFE6D5] rounded-xl p-4">
              <div className="flex items-center justify-between text-xs text-[#546B5C]">
                <span>Wind Speed (10m)</span>
                <Wind className="w-4 h-4 text-[#174D32]" />
              </div>
              <p className="text-2xl font-mono tabular-nums font-bold text-[#174D32] mt-1">
                {weather.current.windSpeedKmh} km/h
              </p>
              <p className="text-xs text-[#546B5C] mt-0.5">Open-Meteo Live</p>
            </div>

            <div className="bg-white border border-[#DFE6D5] rounded-xl p-4">
              <div className="flex items-center justify-between text-xs text-[#546B5C]">
                <span>7-Day Forecast Rain</span>
                <CloudRain className="w-4 h-4 text-[#E8AC23]" />
              </div>
              <p className="text-2xl font-mono tabular-nums font-bold text-[#174D32] mt-1">
                {total7DayForecastRain} mm
              </p>
              <p className="text-xs text-[#546B5C] mt-0.5">Model forecast (7 days)</p>
            </div>
          </div>

          {/* 7-Day Forecast Table */}
          <div className="bg-white border border-[#DFE6D5] rounded-2xl p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
              <h2 className="font-display text-lg font-semibold text-[#1C3025]">
                7-Day Live Meteorological Forecast · {weather.district}
              </h2>
              <span className="text-xs text-[#5C7464]">
                Source: {weather.source} · Updated {new Date(weather.fetchedAt).toLocaleTimeString()}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#DFE6D5] text-xs text-[#546B5C]">
                    <th className="py-2 font-medium">Date</th>
                    <th className="py-2 font-medium">Condition</th>
                    <th className="py-2 font-medium text-right">Min / Max (°C)</th>
                    <th className="py-2 font-medium text-right">Rain (mm)</th>
                    <th className="py-2 font-medium text-right">Rain Prob.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF4E8]">
                  {weather.dailyForecast.map((day) => (
                    <tr key={day.date} className="hover:bg-[#F8FAF2]">
                      <td className="py-2.5 font-mono tabular-nums text-[#1C3025]">{day.date}</td>
                      <td className="py-2.5 text-[#4B6354]">{day.weatherLabel}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums">
                        {day.tempMinC}° / {day.tempMaxC}°
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-[#174D32]">
                        {day.precipitationMm.toFixed(1)} mm
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums">
                        {day.precipitationProbPct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Historical Rainfall Baseline (Clearly separated from live forecast) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-[#DFE6D5] rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#278A4D]">
              Historical Government Baseline (Not a Live Forecast)
            </p>
            <h2 className="font-display text-lg font-semibold text-[#1C3025] mt-1">
              {selectedDistrict} Normal Rainfall (LPA)
            </h2>
            <div className="mt-4 space-y-3">
              <div className="flex justify-between py-2 border-b border-[#EFF4E8] text-sm">
                <span className="text-[#546B5C]">Normal Annual Rainfall</span>
                <span className="font-mono tabular-nums font-bold text-[#174D32]">
                  {districtInfo.normalAnnualRainfallMm.toLocaleString()} mm
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-[#EFF4E8] text-sm">
                <span className="text-[#546B5C]">Normal Monsoon (Jun–Sep)</span>
                <span className="font-mono tabular-nums font-bold text-[#174D32]">
                  {districtInfo.normalMonsoonRainfallMm.toLocaleString()} mm
                </span>
              </div>
              <div className="flex justify-between py-2 text-sm">
                <span className="text-[#546B5C]">Monsoon Share of Annual</span>
                <span className="font-mono tabular-nums font-semibold">
                  {Math.round(
                    (districtInfo.normalMonsoonRainfallMm / districtInfo.normalAnnualRainfallMm) *
                      100
                  )}
                  %
                </span>
              </div>
            </div>
          </div>

          <p className="mt-4 pt-3 border-t border-[#EBF0E4] text-[11px] text-[#5C7464]">
            Source: IMD &amp; Bihar e-Statistics Long-Period Average Reference · Note: Actual seasonal departure requires current-season IMD district bulletins.
          </p>
        </div>

        <div className="lg:col-span-7">
          <HorizontalBarChart
            title={`Normal Annual Rainfall Across ${districtInfo.zone}`}
            subtitle="Historical Long-Period Average (mm/year) for agro-climatic zone comparison"
            data={zoneDistrictRainfall}
            unit="mm / year"
            source="IMD & Bihar DES Long-Period Average"
            year="LPA Baseline"
            coverage={districtInfo.zone}
            barColor="#278A4D"
          />
        </div>
      </div>
    </div>
  );
};
