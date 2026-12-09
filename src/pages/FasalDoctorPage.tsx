import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Loader2,
  ShieldAlert,
  Stethoscope,
  Upload,
} from 'lucide-react';
import { useAgriData } from '../context/AgriDataContext';
import type { DiseaseAnalysisResult } from '../types/agri';

export const FasalDoctorPage: React.FC = () => {
  const { selectedDistrict, saveReport, addToast } = useAgriData();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [cropHint, setCropHint] = useState('Rice');
  const [notes, setNotes] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DiseaseAnalysisResult | null>(null);

  const handleFile = (file: File) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      addToast({
        title: 'Unsupported Image Format',
        detail: 'Please upload a JPEG, PNG, or WEBP leaf photo.',
        tone: 'error',
      });
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      addToast({
        title: 'Image Too Large',
        detail: 'Maximum upload size is 8 MB.',
        tone: 'error',
      });
      return;
    }

    setMimeType(file.type);
    setResult(null);
    setError(null);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setPreviewUrl(dataUrl);
      setImageBase64(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async () => {
    if (!imageBase64) {
      setError('Please upload a clear crop leaf photograph before starting diagnosis.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/ai/disease', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          cropHint,
          district: selectedDistrict,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Disease analysis failed.');
      } else {
        setResult(data as DiseaseAnalysisResult);
      }
    } catch {
      setError('Network error while uploading image to FasalDoctor AI backend.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    if (!result) return;
    saveReport({
      title: `FasalDoctor AI – ${result.diseaseName} (${result.cropDetected})`,
      module: 'FasalDoctor AI',
      district: selectedDistrict,
      crop: result.cropDetected || cropHint,
      datasetSource: 'Gemini Vision Clinical Inspection (Multi-Region Plant Pathology Reference)',
      agriculturalYear: new Date().getFullYear().toString(),
      inputs: {
        District: selectedDistrict,
        CropHint: cropHint,
        Notes: notes || 'None',
      },
      findings: [
        `Suspected Condition: ${result.diseaseName} (Severity: ${result.severity})`,
        `Confidence Assessment: ${result.confidenceNote}`,
        ...result.visibleSymptoms.map((s) => `Symptom: ${s}`),
      ],
      recommendations: [...result.preventionSteps, ...result.safeNextSteps],
      limitations: [result.expertVerificationWarning, result.datasetDisclosure],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C3025]">
            FasalDoctor AI – Crop Disease Detection
          </h1>
          <p className="text-sm text-[#546B5C] mt-1">
            Inspect crop leaves for visible disease symptoms, alternative causes, and safe field verification steps.
          </p>
        </div>
        {result && (
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#174D32] text-white text-sm font-medium hover:bg-[#103B27] transition-colors shrink-0"
          >
            <BookmarkPlus className="w-4 h-4 text-[#F5C542]" />
            <span>Save Diagnostic Report</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upload & Controls */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-[#DFE6D5] rounded-2xl p-6 space-y-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleFile(file);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                dragActive
                  ? 'border-[#278A4D] bg-[#EFF4E8]'
                  : 'border-[#CBD8BE] hover:border-[#278A4D] bg-[#F8FAF2]'
              }`}
            >
              <input
                ref={fileInputRef}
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
                  alt="Uploaded crop leaf preview for disease inspection"
                  className="max-h-60 mx-auto rounded-lg object-contain"
                />
              ) : (
                <div className="space-y-2 py-4">
                  <Upload className="w-8 h-8 text-[#278A4D] mx-auto" />
                  <p className="text-sm font-semibold text-[#1C3025]">
                    Drag &amp; drop a crop leaf photo or click to upload
                  </p>
                  <p className="text-xs text-[#546B5C]">
                    JPEG, PNG, or WEBP up to 8 MB · Capture in bright natural daylight
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="fd-crop" className="block text-xs font-medium text-[#1C3025] mb-1">
                  Crop Type
                </label>
                <select
                  id="fd-crop"
                  value={cropHint}
                  onChange={(e) => setCropHint(e.target.value)}
                  className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm bg-white"
                >
                  <option value="Rice">Rice (Paddy)</option>
                  <option value="Wheat">Wheat</option>
                  <option value="Maize">Maize</option>
                  <option value="Potato">Potato</option>
                  <option value="Mustard">Mustard</option>
                  <option value="Lentil">Lentil / Pulses</option>
                  <option value="Tomato / Vegetables">Vegetables</option>
                  <option value="Mango / Litchi">Mango / Litchi</option>
                </select>
              </div>
              <div>
                <label htmlFor="fd-notes" className="block text-xs font-medium text-[#1C3025] mb-1">
                  Field Notes (Optional)
                </label>
                <input
                  id="fd-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., yellowing after rain"
                  className="w-full rounded-lg border border-[#D4DEC8] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleAnalyze}
              disabled={loading || !imageBase64}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#174D32] text-white text-sm font-semibold hover:bg-[#103B27] disabled:opacity-50 transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Inspecting Leaf Image...</span>
                </>
              ) : (
                <>
                  <Stethoscope className="w-4 h-4 text-[#F5C542]" />
                  <span>Run FasalDoctor AI Inspection</span>
                </>
              )}
            </button>
          </div>

          <div className="bg-white border border-[#DFE6D5] rounded-2xl overflow-hidden">
            <img
              src="/src/assets/images/crop_leaf_inspection_1796453556122.jpg"
              alt="Macro leaf inspection example in bright daylight"
              referrerPolicy="no-referrer"
              className="w-full h-44 object-cover"
            />
            <div className="p-4">
              <p className="text-xs font-semibold text-[#174D32]">
                Field Capture &amp; Reference Scope
              </p>
              <p className="text-xs text-[#546B5C] mt-1 leading-relaxed">
                Diagnostic reasoning draws on multi-region botanical pathology patterns (such as PlantVillage-class foliar symptoms), not a Bihar-exclusive lab specimen archive. Always verify before spraying.
              </p>
            </div>
          </div>
        </div>

        {/* Diagnostic Report */}
        <div className="lg:col-span-7 space-y-5">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-900 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Inspection Error</p>
                <p className="mt-0.5">{error}</p>
              </div>
            </div>
          )}

          {!result && !loading && !error && (
            <div className="bg-white border border-[#DFE6D5] rounded-2xl p-8 text-center space-y-2">
              <Stethoscope className="w-10 h-10 text-[#278A4D] mx-auto" />
              <h2 className="font-display text-lg font-semibold text-[#1C3025]">
                Ready for Leaf &amp; Symptom Analysis
              </h2>
              <p className="text-sm text-[#546B5C] max-w-md mx-auto">
                Upload a sharp photograph of the affected leaf, stem, or panicle. FasalDoctor AI will detail visible symptoms, alternative causes, and safe next steps.
              </p>
            </div>
          )}

          {loading && (
            <div className="bg-white border border-[#DFE6D5] rounded-2xl p-6 space-y-4 animate-pulse">
              <div className="h-6 bg-[#EFF4E8] rounded w-2/3" />
              <div className="h-4 bg-[#EFF4E8] rounded w-1/2" />
              <div className="h-24 bg-[#EFF4E8] rounded w-full" />
              <div className="h-24 bg-[#EFF4E8] rounded w-full" />
            </div>
          )}

          {result && (
            <div className="bg-white border border-[#DFE6D5] rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#EBF0E4]">
                <div>
                  <p className="text-xs text-[#546B5C]">
                    {result.cropDetected} · Severity: {result.severity}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#174D32] mt-0.5">
                    {result.diseaseName}
                  </h2>
                </div>
              </div>

              <div className="bg-[#FFF4C2]/60 border border-[#E8AC23]/50 rounded-xl p-4 text-xs text-[#1C3025]">
                <span className="font-semibold">Confidence &amp; Uncertainty: </span>
                {result.confidenceNote}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-[#1C3025] mb-2">Visible Symptoms</h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-[#4B6354]">
                    {result.visibleSymptoms?.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#1C3025] mb-2">Possible Causes</h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-[#4B6354]">
                    {result.possibleCauses?.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#1C3025] mb-2">
                  Alternative Explanations to Rule Out
                </h3>
                <ul className="list-disc pl-5 space-y-1 text-sm text-[#4B6354]">
                  {result.alternativeExplanations?.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#EBF0E4]">
                <div>
                  <h3 className="text-sm font-semibold text-[#174D32] mb-2">
                    Prevention Recommendations
                  </h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-[#1C3025]">
                    {result.preventionSteps?.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#174D32] mb-2">Safe Next Steps</h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-[#1C3025]">
                    {result.safeNextSteps?.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="bg-[#F8FAF2] border border-[#DFE6D5] rounded-xl p-4 flex items-start gap-3 text-xs text-[#1C3025]">
                <ShieldAlert className="w-5 h-5 text-[#174D32] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">Expert Verification Advisory</p>
                  <p>{result.expertVerificationWarning}</p>
                  <p className="text-[#5C7464]">{result.datasetDisclosure}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
