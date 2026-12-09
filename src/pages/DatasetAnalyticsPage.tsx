import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { HorizontalBarChart } from '../components/Charts';
import { useAgriData } from '../context/AgriDataContext';
import type { CropProductionRecord, DatasetValidationReport } from '../types/agri';
import {
  aggregateByCrop,
  aggregateByDistrict,
  computeOverviewStats,
  detectYieldOutliers,
  generateStatisticalInsights,
} from '../utils/analyticsEngine';
import { exportDatasetToCsv } from '../utils/exportReports';

export const DatasetAnalyticsPage: React.FC = () => {
  const {
    dataset,
    catalogue,
    replaceDataset,
    appendDataset,
    resetDatasetToDefault,
    selectedDistrict,
    addToast,
  } = useAgriData();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [sourceName, setSourceName] = useState('Bihar DES Official Export');
  const [agriculturalYear, setAgriculturalYear] = useState('2023-24');
  const [uploading, setUploading] = useState(false);

  const [pendingReport, setPendingReport] = useState<DatasetValidationReport | null>(null);
  const [pendingRecords, setPendingRecords] = useState<CropProductionRecord[]>([]);
  const [pendingFileName, setPendingFileName] = useState<string>('');
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);

  const overview = useMemo(() => computeOverviewStats(dataset), [dataset]);
  const outliers = useMemo(() => detectYieldOutliers(dataset), [dataset]);
  const topYieldDistricts = useMemo(
    () =>
      aggregateByDistrict(dataset, { year: overview.latestYear })
        .sort((a, b) => b.weightedYieldKgPerHa - a.weightedYieldKgPerHa)
        .slice(0, 10),
    [dataset, overview.latestYear]
  );
  const cropRankings = useMemo(
    () => aggregateByCrop(dataset, { year: overview.latestYear }),
    [dataset, overview.latestYear]
  );
  const insights = useMemo(
    () => generateStatisticalInsights(dataset, selectedDistrict, 'Rice'),
    [dataset, selectedDistrict]
  );

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    setPendingReport(null);
    setPendingRecords([]);
    setPendingFileName(file.name);

    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i += 1) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64 = btoa(binary);

      const res = await fetch('/api/datasets/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          fileBase64: base64,
          sourceName,
          agriculturalYear,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast({
          title: 'Dataset Validation Failed',
          detail: data.error || 'Could not parse uploaded dataset.',
          tone: 'error',
        });
      } else {
        setPendingReport(data.report as DatasetValidationReport);
        setPendingRecords(data.records as CropProductionRecord[]);
        addToast({
          title: 'Validation Report Ready',
          detail: `${data.report.validRows} valid rows detected in ${file.name}.`,
          tone: 'info',
        });
      }
    } catch {
      addToast({
        title: 'Upload Error',
        detail: 'Network error during dataset validation.',
        tone: 'error',
      });
    } finally {
      setUploading(false);
    }
  };

  const confirmAndApplyReplace = () => {
    if (!pendingReport || pendingRecords.length === 0) return;
    const today = new Date().toISOString().split('T')[0];
    replaceDataset(pendingRecords, {
      id: `ds-${Date.now()}`,
      name: pendingFileName,
      source: sourceName.trim() || `Imported (${pendingFileName})`,
      downloadDate: today,
      geographicCoverage: `${new Set(pendingRecords.map((r) => r.district)).size} Districts`,
      agriculturalYear: agriculturalYear || 'Imported',
      recordCount: pendingRecords.length,
      lastUpdated: today,
      license: 'User / Imported Dataset',
      isPrimary: true,
    });
    setConfirmReplaceOpen(false);
    setPendingReport(null);
    setPendingRecords([]);
  };

  const handleAppend = () => {
    if (!pendingReport || pendingRecords.length === 0) return;
    const today = new Date().toISOString().split('T')[0];
    appendDataset(pendingRecords, {
      id: `ds-merge-${Date.now()}`,
      name: pendingFileName,
      source: sourceName.trim() || `Merged (${pendingFileName})`,
      downloadDate: today,
      geographicCoverage: `${new Set(pendingRecords.map((r) => r.district)).size} Districts`,
      agriculturalYear: agriculturalYear || 'Imported',
      recordCount: pendingRecords.length,
      lastUpdated: today,
      license: 'User / Imported Dataset',
      isPrimary: false,
    });
    setPendingReport(null);
    setPendingRecords([]);
  };

  const handleDownloadSampleCsv = () => {
    exportDatasetToCsv(
      dataset.slice(0, 25).map((r) => ({
        District: r.district,
        Crop: r.crop,
        Season: r.season,
        Year: r.year,
        Area_Hectares: r.areaHectares,
        Production_Tonnes: r.productionTonnes,
        Yield_Kg_Per_Ha: r.yieldKgPerHa,
      })),
      'bihar-kisansathi-sample-template.csv'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C3025]">
            Dataset Management &amp; Statistical Analytics Engine
          </h1>
          <p className="text-sm text-[#546B5C] mt-1">
            Import official CSV, XLSX, or JSON files from des.bihar.gov.in or data.gov.in, audit data quality, and inspect computed district &amp; yield statistics.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadSampleCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#DFE6D5] text-xs font-medium hover:border-[#278A4D]"
          >
            <Download className="w-4 h-4 text-[#278A4D]" />
            <span>Export Active CSV Sample</span>
          </button>
          <button
            type="button"
            onClick={resetDatasetToDefault}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#DFE6D5] text-xs font-medium hover:border-[#174D32]"
          >
            <RotateCcw className="w-4 h-4 text-[#174D32]" />
            <span>Restore Bihar Benchmark</span>
          </button>
        </div>
      </div>

      {/* Import & Validation Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-[#DFE6D5] rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#1C3025] flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-[#278A4D]" />
            <span>Import Official Agricultural Dataset</span>
          </h2>

          <div>
            <label htmlFor="ds-src" className="block text-xs font-medium mb-1">
              Dataset Source Attribution
            </label>
            <input
              id="ds-src"
              type="text"
              value={sourceName}
              onChange={(e) => setSourceName(e.target.value)}
              className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="ds-yr" className="block text-xs font-medium mb-1">
              Default Agricultural Year (if column missing)
            </label>
            <input
              id="ds-yr"
              type="text"
              value={agriculturalYear}
              onChange={(e) => setAgriculturalYear(e.target.value)}
              className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm font-mono"
            />
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-[#CBD8BE] hover:border-[#278A4D] bg-[#F8FAF2] rounded-xl p-6 text-center cursor-pointer transition-colors"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls,.json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileUpload(f);
              }}
              className="hidden"
            />
            <Upload className="w-7 h-7 text-[#278A4D] mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#1C3025]">
              {uploading ? 'Parsing & Validating File...' : 'Upload CSV, XLSX, or JSON'}
            </p>
            <p className="text-xs text-[#546B5C] mt-1">
              Expected columns: District, Crop, Season, Year, Area, Production (Yield auto-verified)
            </p>
          </div>
        </div>

        {/* Validation Report */}
        <div className="lg:col-span-7 bg-white border border-[#DFE6D5] rounded-2xl p-6">
          <h2 className="font-display text-lg font-semibold text-[#1C3025] mb-3">
            10-Step Import Validation Report
          </h2>

          {!pendingReport ? (
            <div className="py-8 text-sm text-[#546B5C] space-y-2">
              <p>
                Active dataset currently passes integrity checks:
                <span className="font-mono tabular-nums font-semibold text-[#174D32] ml-1.5">
                  {overview.totalRecords.toLocaleString()} rows · {overview.missingFieldCount} missing · {overview.duplicateCount} duplicates
                </span>
              </p>
              <p className="text-xs">
                Upload a CSV, XLSX, or JSON file on the left to inspect column types, missing values, duplicates, and 38-district name matches before applying changes.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EBF0E4]">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-[#278A4D]" />
                  <span className="font-semibold text-sm">
                    {pendingReport.fileName} ({pendingReport.fileType})
                  </span>
                </div>
                <span className="font-mono tabular-nums text-xs font-semibold text-[#174D32]">
                  {pendingReport.validRows} / {pendingReport.totalRows} valid rows
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-[#F8FAF2] rounded-lg p-3">
                  <p className="text-[#546B5C]">Duplicates Removed</p>
                  <p className="font-mono tabular-nums font-bold text-base mt-0.5">
                    {pendingReport.duplicateCount}
                  </p>
                </div>
                <div className="bg-[#F8FAF2] rounded-lg p-3">
                  <p className="text-[#546B5C]">Invalid Numerics</p>
                  <p className="font-mono tabular-nums font-bold text-base mt-0.5">
                    {pendingReport.invalidNumericRows}
                  </p>
                </div>
                <div className="bg-[#F8FAF2] rounded-lg p-3">
                  <p className="text-[#546B5C]">Unmatched Districts</p>
                  <p className="font-mono tabular-nums font-bold text-base mt-0.5">
                    {pendingReport.invalidDistricts.length}
                  </p>
                </div>
                <div className="bg-[#F8FAF2] rounded-lg p-3">
                  <p className="text-[#546B5C]">Columns Detected</p>
                  <p className="font-mono tabular-nums font-bold text-base mt-0.5">
                    {pendingReport.detectedColumns.length}
                  </p>
                </div>
              </div>

              {pendingReport.warnings.length > 0 && (
                <div className="bg-[#FFF4C2]/70 border border-[#E8AC23] rounded-xl p-3 text-xs space-y-1">
                  {pendingReport.warnings.map((w, idx) => (
                    <p key={idx}>• {w}</p>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  disabled={pendingRecords.length === 0}
                  onClick={() => setConfirmReplaceOpen(true)}
                  className="px-4 py-2 rounded-lg bg-[#174D32] text-white text-xs font-semibold hover:bg-[#103B27] disabled:opacity-50"
                >
                  Replace Primary Dataset (Requires Admin Confirmation)
                </button>
                <button
                  type="button"
                  disabled={pendingRecords.length === 0}
                  onClick={handleAppend}
                  className="px-4 py-2 rounded-lg bg-[#EFF4E8] text-[#174D32] text-xs font-semibold hover:bg-[#DFE6D5] disabled:opacity-50"
                >
                  Merge Into Existing Dataset
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Admin Confirmation Modal */}
      {confirmReplaceOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DFE6D5] max-w-md w-full p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-[#E8AC23] shrink-0" />
              <div>
                <h3 className="font-display text-lg font-bold text-[#1C3025]">
                  Confirm Dataset Replacement
                </h3>
                <p className="text-xs text-[#546B5C] mt-1">
                  Replacing the active dataset will overwrite the current {dataset.length.toLocaleString()} records with {pendingRecords.length.toLocaleString()} validated rows from {pendingFileName}.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmReplaceOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#D4DEC8] text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmAndApplyReplace}
                className="px-4 py-2 rounded-lg bg-[#174D32] text-white text-xs font-semibold"
              >
                Confirm Replacement
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dataset Catalogue */}
      <div className="bg-white border border-[#DFE6D5] rounded-2xl p-6">
        <h2 className="font-display text-lg font-semibold text-[#1C3025] mb-3 flex items-center gap-2">
          <Database className="w-5 h-5 text-[#278A4D]" />
          <span>Active Dataset Catalogue</span>
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[#DFE6D5] text-[#546B5C]">
                <th className="py-2 font-medium">Dataset Name</th>
                <th className="py-2 font-medium">Source</th>
                <th className="py-2 font-medium">Coverage</th>
                <th className="py-2 font-medium">Year(s)</th>
                <th className="py-2 font-medium text-right">Records</th>
                <th className="py-2 font-medium">License</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF4E8]">
              {catalogue.map((c) => (
                <tr key={c.id}>
                  <td className="py-2.5 font-semibold text-[#174D32]">
                    {c.name}
                    {c.isPrimary && <span className="ml-2 text-[#278A4D]">· Primary</span>}
                  </td>
                  <td className="py-2.5 text-[#4B6354]">{c.source}</td>
                  <td className="py-2.5 text-[#4B6354]">{c.geographicCoverage}</td>
                  <td className="py-2.5 font-mono">{c.agriculturalYear}</td>
                  <td className="py-2.5 text-right font-mono tabular-nums">
                    {c.recordCount.toLocaleString()}
                  </td>
                  <td className="py-2.5 text-[#546B5C]">{c.license}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Computed Analytical Engine Findings & Outliers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <HorizontalBarChart
          title={`Top 10 Districts by Weighted Yield (${overview.latestYear})`}
          subtitle="Computed dynamically across all crops in the active dataset"
          data={topYieldDistricts.map((d) => ({
            label: d.district,
            value: d.weightedYieldKgPerHa,
            secondaryText: `Top: ${d.topCrop}`,
            highlight: d.district === selectedDistrict,
          }))}
          unit="kg / hectare"
          source={catalogue[0]?.source || 'Active Dataset'}
          year={overview.latestYear}
          coverage="Bihar Districts"
        />

        <HorizontalBarChart
          title={`Statewide Crop Area Distribution (${overview.latestYear})`}
          subtitle="Total cultivated hectares across active dataset"
          data={cropRankings.map((c) => ({
            label: c.crop,
            value: c.totalAreaHectares,
            secondaryText: `${c.totalProductionTonnes.toLocaleString()} t`,
          }))}
          unit="Hectares"
          source={catalogue[0]?.source || 'Active Dataset'}
          year={overview.latestYear}
          coverage="Statewide"
          barColor="#174D32"
        />
      </div>

      {/* Insights & IQR Yield Outliers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#DFE6D5] rounded-2xl p-6">
          <h2 className="font-display text-lg font-semibold text-[#1C3025] mb-3">
            Computed Statistical Findings ({selectedDistrict})
          </h2>
          <ul className="space-y-2.5 text-sm text-[#1C3025]">
            {insights.map((line, i) => (
              <li key={i} className="pb-2.5 border-b border-[#EFF4E8] last:border-0 last:pb-0">
                {line}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-[#DFE6D5] rounded-2xl p-6">
          <h2 className="font-display text-lg font-semibold text-[#1C3025] mb-1">
            IQR Yield Outlier Detection
          </h2>
          <p className="text-xs text-[#546B5C] mb-3">
            Records exceeding 1.5× Interquartile Range (IQR) fences for their crop group
          </p>
          {outliers.length === 0 ? (
            <p className="text-sm text-[#546B5C] py-4">
              No statistical yield outliers outside 1.5× IQR fences in the active dataset.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-[#DFE6D5] text-[#546B5C]">
                    <th className="py-2 font-medium">District</th>
                    <th className="py-2 font-medium">Crop / Year</th>
                    <th className="py-2 font-medium text-right">Yield (kg/ha)</th>
                    <th className="py-2 font-medium text-right">Crop Median</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF4E8]">
                  {outliers.map((o) => (
                    <tr key={o.id}>
                      <td className="py-2 font-medium">{o.district}</td>
                      <td className="py-2 text-[#4B6354]">
                        {o.crop} · {o.year}
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums font-semibold text-[#174D32]">
                        {o.yieldKgPerHa.toLocaleString()}
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums text-[#546B5C]">
                        {o.cropMedianYield.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
