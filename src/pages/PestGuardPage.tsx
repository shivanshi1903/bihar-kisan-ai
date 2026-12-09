import React, { useRef, useState } from 'react';
import { AlertTriangle, BookmarkPlus, Bug, Loader2, ShieldAlert, Upload } from 'lucide-react';
import { useAgriData } from '../context/AgriDataContext';
import type { PestAnalysisResult } from '../types/agri';

export const PestGuardPage: React.FC = () => {
  const { selectedDistrict, saveReport, addToast } = useAgriData();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [cropHint, setCropHint] = useState('Maize');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PestAnalysisResult | null>(null);

  const handleFile = (file: File) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      addToast({
        title: 'Unsupported File',
        detail: 'Upload a JPEG, PNG, or WEBP photo.',
        tone: 'error',
      });
      return;
    }
    setMimeType(file.type);
    setResult(null);
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || '');
      setPreviewUrl(url);
      setImageBase64(url);
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    if (!imageBase64) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/pest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          cropHint,
          district: selectedDistrict,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Pest identification failed.');
      } else {
        setResult(data as PestAnalysisResult);
      }
    } catch {
      setError('Network error contacting PestGuard backend.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!result) return;
    saveReport({
      title: `PestGuard Report – ${result.pestName} (${cropHint})`,
      module: 'PestGuard',
      district: selectedDistrict,
      crop: cropHint,
      datasetSource: 'Gemini Vision IPM Advisory',
      agriculturalYear: new Date().getFullYear().toString(),
      inputs: { District: selectedDistrict, Crop: cropHint },
      findings: [
        `Suspected Pest: ${result.pestName}`,
        `Confidence Note: ${result.confidenceNote}`,
        ...result.visibleIndicators,
      ],
      recommendations: [...result.ipmPrevention, ...result.safeActions],
      limitations: [result.uncertaintyWarning],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C3025]">
            PestGuard – Integrated Pest Management
          </h1>
          <p className="text-sm text-[#546B5C] mt-1">
            Upload insect or crop damage photographs for visual screening and non-chemical IPM prevention steps.
          </p>
        </div>
        {result && (
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#174D32] text-white text-sm font-medium hover:bg-[#103B27]"
          >
            <BookmarkPlus className="w-4 h-4 text-[#F5C542]" />
            <span>Save Pest Report</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-[#DFE6D5] rounded-2xl p-6 space-y-4">
          <div
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-[#CBD8BE] hover:border-[#278A4D] bg-[#F8FAF2] rounded-xl p-6 text-center cursor-pointer transition-colors"
          >
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
              }}
              className="hidden"
            />
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Uploaded pest or crop damage image"
                className="max-h-60 mx-auto rounded-lg object-contain"
              />
            ) : (
              <div className="py-5 space-y-2">
                <Upload className="w-8 h-8 text-[#278A4D] mx-auto" />
                <p className="text-sm font-semibold text-[#1C3025]">
                  Upload pest or damaged plant photo
                </p>
                <p className="text-xs text-[#546B5C]">JPEG, PNG, WEBP · Clear close-up</p>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="pg-crop" className="block text-xs font-medium text-[#1C3025] mb-1">
              Affected Crop
            </label>
            <select
              id="pg-crop"
              value={cropHint}
              onChange={(e) => setCropHint(e.target.value)}
              className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm bg-white"
            >
              <option value="Maize">Maize (e.g., Fall Armyworm / Stem Borer)</option>
              <option value="Rice">Rice (e.g., BPH / Stem Borer / Leaf Folder)</option>
              <option value="Wheat">Wheat (e.g., Aphids / Termites)</option>
              <option value="Mustard">Mustard (e.g., Painted Bug / Aphids)</option>
              <option value="Sugarcane">Sugarcane (e.g., Top Borer)</option>
              <option value="Vegetables">Vegetables (e.g., Fruit Borer / Whitefly)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={loading || !imageBase64}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#174D32] text-white text-sm font-semibold hover:bg-[#103B27] disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Identifying Pest Indicators...</span>
              </>
            ) : (
              <>
                <Bug className="w-4 h-4 text-[#F5C542]" />
                <span>Analyze Pest Image</span>
              </>
            )}
          </button>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-900 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <p>{error}</p>
            </div>
          )}

          {!result && !loading && !error && (
            <div className="bg-white border border-[#DFE6D5] rounded-2xl p-8 text-center space-y-2">
              <Bug className="w-10 h-10 text-[#278A4D] mx-auto" />
              <h2 className="font-display text-lg font-semibold text-[#1C3025]">
                No Image Analyzed Yet
              </h2>
              <p className="text-sm text-[#546B5C] max-w-md mx-auto">
                PestGuard screens visible insect traits and feeding marks, prioritizing pheromone traps, neem-based sprays, and safe scouting thresholds.
              </p>
            </div>
          )}

          {result && (
            <div className="bg-white border border-[#DFE6D5] rounded-2xl p-6 space-y-5">
              <div className="border-b border-[#EBF0E4] pb-3">
                <p className="text-xs text-[#546B5C]">{result.cropContext}</p>
                <h2 className="font-display text-2xl font-bold text-[#174D32]">
                  {result.pestName}
                </h2>
              </div>

              <div className="bg-[#FFF4C2]/60 border border-[#E8AC23]/50 rounded-xl p-3.5 text-xs text-[#1C3025]">
                <span className="font-semibold">Confidence &amp; Uncertainty: </span>
                {result.confidenceNote}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-semibold mb-1.5">Visible Indicators</h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-[#4B6354]">
                    {result.visibleIndicators?.map((v, i) => (
                      <li key={i}>{v}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-sm font-semibold mb-1.5">Possible Symptoms</h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-[#4B6354]">
                    {result.possibleSymptoms?.map((v, i) => (
                      <li key={i}>{v}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#EBF0E4]">
                <div>
                  <h3 className="text-sm font-semibold text-[#174D32] mb-1.5">
                    IPM Prevention Suggestions
                  </h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-[#1C3025]">
                    {result.ipmPrevention?.map((v, i) => (
                      <li key={i}>{v}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#174D32] mb-1.5">Safe Field Actions</h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-[#1C3025]">
                    {result.safeActions?.map((v, i) => (
                      <li key={i}>{v}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="bg-[#F8FAF2] border border-[#DFE6D5] rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-[#546B5C]">
                <ShieldAlert className="w-4 h-4 text-[#174D32] shrink-0 mt-0.5" />
                <span>{result.uncertaintyWarning}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
