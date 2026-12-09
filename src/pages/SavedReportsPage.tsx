import React, { useState } from 'react';
import { Download, FileSpreadsheet, FileText, Trash2 } from 'lucide-react';
import { useAgriData } from '../context/AgriDataContext';
import type { SavedReport } from '../types/agri';
import { downloadReportAsCsv, downloadReportAsPdf } from '../utils/exportReports';

export const SavedReportsPage: React.FC = () => {
  const { savedReports, deleteReport, navigate } = useAgriData();
  const [activeReport, setActiveReport] = useState<SavedReport | null>(
    savedReports[0] || null
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C3025]">
          Saved Analytical &amp; Diagnostic Reports
        </h1>
        <p className="text-sm text-[#546B5C] mt-1">
          Reopen saved reports from Crop Planner, FasalDoctor AI, PestGuard, Profit Calculator, and District Analytics, or export them as PDF and CSV.
        </p>
      </div>

      {savedReports.length === 0 ? (
        <div className="bg-white border border-[#DFE6D5] rounded-2xl p-10 text-center space-y-3">
          <FileText className="w-10 h-10 text-[#278A4D] mx-auto" />
          <h2 className="font-display text-lg font-semibold text-[#1C3025]">
            No Saved Reports Yet
          </h2>
          <p className="text-sm text-[#546B5C] max-w-md mx-auto">
            Click &ldquo;Save Snapshot&rdquo; on the Farm Dashboard or &ldquo;Save Report&rdquo; inside Crop Planner, FasalDoctor AI, or Profit Calculator to store reports here.
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-4 py-2 rounded-lg bg-[#174D32] text-white text-sm font-medium hover:bg-[#103B27]"
          >
            Return to Farm Dashboard
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* List */}
          <div className="lg:col-span-5 space-y-2.5">
            {savedReports.map((rep) => {
              const isSelected = activeReport?.id === rep.id;
              return (
                <div
                  key={rep.id}
                  onClick={() => setActiveReport(rep)}
                  className={`rounded-xl border p-4 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#174D32] text-white border-[#174D32]'
                      : 'bg-white border-[#DFE6D5] hover:border-[#278A4D]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p
                        className={`text-[11px] font-medium ${
                          isSelected ? 'text-[#F5C542]' : 'text-[#278A4D]'
                        }`}
                      >
                        {rep.module} · {rep.district}
                      </p>
                      <h3 className="font-semibold text-sm mt-0.5">{rep.title}</h3>
                      <p
                        className={`text-[11px] mt-1 ${
                          isSelected ? 'text-white/75' : 'text-[#546B5C]'
                        }`}
                      >
                        {new Date(rep.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteReport(rep.id);
                        if (activeReport?.id === rep.id) {
                          setActiveReport(savedReports.find((r) => r.id !== rep.id) || null);
                        }
                      }}
                      className={`p-1.5 rounded-lg ${
                        isSelected ? 'hover:bg-white/10 text-white' : 'hover:bg-red-50 text-[#5C7464] hover:text-red-700'
                      }`}
                      aria-label={`Delete ${rep.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Detail Viewer */}
          <div className="lg:col-span-7">
            {activeReport && (
              <div className="bg-white border border-[#DFE6D5] rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#EBF0E4]">
                  <div>
                    <p className="text-xs text-[#278A4D] font-medium">
                      {activeReport.module} · {activeReport.district} · {activeReport.crop}
                    </p>
                    <h2 className="font-display text-xl font-bold text-[#1C3025] mt-0.5">
                      {activeReport.title}
                    </h2>
                    <p className="text-xs text-[#546B5C] mt-1">
                      Source: {activeReport.datasetSource} · Year: {activeReport.agriculturalYear}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => downloadReportAsPdf(activeReport)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#174D32] text-white text-xs font-medium hover:bg-[#103B27]"
                    >
                      <Download className="w-3.5 h-3.5 text-[#F5C542]" />
                      <span>Download PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadReportAsCsv(activeReport)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EFF4E8] text-[#174D32] text-xs font-medium hover:bg-[#DFE6D5]"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>CSV</span>
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#546B5C] mb-2">Input Parameters</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    {Object.entries(activeReport.inputs).map(([k, v]) => (
                      <div key={k} className="bg-[#F8FAF2] rounded-lg p-2.5">
                        <span className="text-[#546B5C] block">{k}</span>
                        <span className="font-mono font-semibold text-[#1C3025]">{String(v)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#1C3025] mb-1.5">
                    Statistical &amp; Analytical Findings
                  </h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-[#4B6354]">
                    {activeReport.findings.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>

                {activeReport.aiSummary && (
                  <div className="bg-[#F8FAF2] border border-[#E2E8DC] rounded-xl p-4 text-sm text-[#1C3025]">
                    <span className="font-semibold block mb-1">AI Interpretation</span>
                    {activeReport.aiSummary}
                  </div>
                )}

                <div>
                  <h3 className="text-sm font-semibold text-[#174D32] mb-1.5">
                    Recommendations
                  </h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-[#1C3025]">
                    {activeReport.recommendations.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>

                <div className="pt-3 border-t border-[#EBF0E4]">
                  <h3 className="text-xs font-semibold text-[#546B5C] mb-1">
                    Uncertainty &amp; Limitations
                  </h3>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-[#5C7464]">
                    {activeReport.limitations.map((l, i) => (
                      <li key={i}>{l}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
