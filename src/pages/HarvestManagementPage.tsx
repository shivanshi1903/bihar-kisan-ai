import React, { useMemo, useState } from 'react';
import { Calendar, Package, Plus, Trash2 } from 'lucide-react';
import { HorizontalBarChart } from '../components/Charts';
import { useAgriData } from '../context/AgriDataContext';
import type { HarvestStorageItem } from '../types/agri';

export const HarvestManagementPage: React.FC = () => {
  const {
    selectedDistrict,
    harvestItems,
    addHarvestItem,
    updateHarvestStatus,
    deleteHarvestItem,
  } = useAgriData();

  const [crop, setCrop] = useState('Rice');
  const [quantityQuintals, setQuantityQuintals] = useState(25);
  const [harvestDate, setHarvestDate] = useState(new Date().toISOString().split('T')[0]);
  const [storageFacility, setStorageFacility] = useState('Godown / Pusa Bin');
  const [moisturePct, setMoisturePct] = useState(12.0);
  const [reminderDate, setReminderDate] = useState('2025-05-15');
  const [notes, setNotes] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    addHarvestItem({
      crop,
      district: selectedDistrict,
      quantityQuintals,
      harvestDate,
      storageFacility: storageFacility.trim() || 'Farm Store',
      moisturePct,
      status: 'Stored',
      reminderDate,
      notes: notes.trim() || 'Routine moisture & aeration check scheduled.',
    });
    setNotes('');
  };

  const totalStoredQtl = useMemo(
    () =>
      harvestItems
        .filter((i) => i.status !== 'Sold')
        .reduce((acc, i) => acc + i.quantityQuintals, 0),
    [harvestItems]
  );

  const chartData = useMemo(() => {
    const byCrop = new Map<string, number>();
    harvestItems.forEach((item) => {
      if (item.status !== 'Sold') {
        byCrop.set(item.crop, (byCrop.get(item.crop) || 0) + item.quantityQuintals);
      }
    });
    return Array.from(byCrop.entries()).map(([c, q]) => ({
      label: c,
      value: q,
    }));
  }, [harvestItems]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C3025]">
            Harvest &amp; Post-Harvest Storage Management
          </h1>
          <p className="text-sm text-[#546B5C] mt-1">
            Track stored grain lots, moisture thresholds, inspection reminders, and dispatch readiness.
          </p>
        </div>
        <div className="bg-white border border-[#DFE6D5] rounded-xl px-4 py-2.5 text-sm">
          <span className="text-[#546B5C]">Active Stock: </span>
          <span className="font-mono tabular-nums font-bold text-[#174D32]">
            {totalStoredQtl.toLocaleString()} Quintals
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Add Storage Lot Form */}
        <form
          onSubmit={handleAdd}
          className="lg:col-span-5 bg-white border border-[#DFE6D5] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#1C3025]">
            Log Harvest &amp; Storage Lot
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="hm-crop" className="block text-xs font-medium mb-1">
                Crop
              </label>
              <select
                id="hm-crop"
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm bg-white"
              >
                <option value="Rice">Rice (Paddy)</option>
                <option value="Wheat">Wheat</option>
                <option value="Maize">Maize</option>
                <option value="Lentil">Lentil (Masoor)</option>
                <option value="Mustard">Mustard</option>
                <option value="Potato">Potato</option>
                <option value="Makhana">Makhana</option>
              </select>
            </div>

            <div>
              <label htmlFor="hm-qty" className="block text-xs font-medium mb-1">
                Quantity (Quintals)
              </label>
              <input
                id="hm-qty"
                type="number"
                min={0.5}
                step={0.5}
                value={quantityQuintals}
                onChange={(e) => setQuantityQuintals(Number(e.target.value) || 1)}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="hm-date" className="block text-xs font-medium mb-1">
                Harvest Date
              </label>
              <input
                id="hm-date"
                type="date"
                value={harvestDate}
                onChange={(e) => setHarvestDate(e.target.value)}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label htmlFor="hm-moist" className="block text-xs font-medium mb-1">
                Grain Moisture (%)
              </label>
              <input
                id="hm-moist"
                type="number"
                min={5}
                max={30}
                step={0.2}
                value={moisturePct}
                onChange={(e) => setMoisturePct(Number(e.target.value) || 12)}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="hm-fac" className="block text-xs font-medium mb-1">
                Storage Facility
              </label>
              <input
                id="hm-fac"
                type="text"
                value={storageFacility}
                onChange={(e) => setStorageFacility(e.target.value)}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="hm-rem" className="block text-xs font-medium mb-1">
                Inspection Reminder
              </label>
              <input
                id="hm-rem"
                type="date"
                value={reminderDate}
                onChange={(e) => setReminderDate(e.target.value)}
                className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>

          <div>
            <label htmlFor="hm-notes" className="block text-xs font-medium mb-1">
              Storage Notes
            </label>
            <input
              id="hm-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Neem leaf lining / Cold store receipt #14"
              className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#174D32] text-white text-sm font-semibold hover:bg-[#103B27]"
          >
            <Plus className="w-4 h-4 text-[#F5C542]" />
            <span>Add Storage Record</span>
          </button>
        </form>

        {/* Quantity Visualization & Reminders */}
        <div className="lg:col-span-7 space-y-5">
          <HorizontalBarChart
            title="Active Stored Inventory by Crop"
            subtitle="Excludes lots marked as Sold"
            data={chartData}
            unit="Quintals"
            source="Farmer Storage Ledger (Local)"
            year={new Date().getFullYear().toString()}
            coverage={selectedDistrict}
          />

          <div className="bg-white border border-[#DFE6D5] rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold text-[#1C3025] flex items-center gap-2">
              <Package className="w-5 h-5 text-[#278A4D]" />
              <span>Harvest Timeline &amp; Storage Records</span>
            </h2>

            {harvestItems.length === 0 ? (
              <p className="text-sm text-[#546B5C] py-6 text-center">
                No harvest records logged yet. Add your first stored lot using the form.
              </p>
            ) : (
              <div className="space-y-3">
                {harvestItems.map((item) => (
                  <div
                    key={item.id}
                    className="border border-[#E2E8DC] rounded-xl p-4 bg-[#F8FAF2] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#174D32]">{item.crop}</span>
                        <span className="font-mono tabular-nums text-xs font-semibold text-[#1C3025]">
                          {item.quantityQuintals} qtl
                        </span>
                        <span className="text-xs text-[#546B5C]">
                          · Moisture {item.moisturePct}%
                        </span>
                        {item.moisturePct > 14 && (
                          <span className="text-xs font-semibold text-amber-700">
                            · Dry before long storage
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#546B5C] mt-1">
                        {item.storageFacility} · Harvested {item.harvestDate}
                      </p>
                      <p className="text-xs text-[#4B6354] mt-1 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#278A4D]" />
                        <span>Reminder: {item.reminderDate} · {item.notes}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={item.status}
                        onChange={(e) =>
                          updateHarvestStatus(
                            item.id,
                            e.target.value as HarvestStorageItem['status']
                          )
                        }
                        aria-label={`Status for ${item.crop}`}
                        className="rounded-lg border border-[#D4DEC8] bg-white px-2.5 py-1.5 text-xs font-medium"
                      >
                        <option value="Stored">Stored</option>
                        <option value="Ready to Sell">Ready to Sell</option>
                        <option value="Sold">Sold</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteHarvestItem(item.id)}
                        className="p-1.5 rounded-lg text-[#5C7464] hover:text-red-700 hover:bg-red-50"
                        aria-label={`Delete ${item.crop} record`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
