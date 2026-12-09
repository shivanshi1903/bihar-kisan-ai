import React, { useMemo, useState } from 'react';
import { CheckSquare, ExternalLink, Landmark } from 'lucide-react';
import { BIHAR_GOVERNMENT_SCHEMES } from '../data/biharSchemes';

export const BiharSchemesPage: React.FC = () => {
  const [category, setCategory] = useState<string>('All');

  const categories = ['All', 'Crop Relief', 'Irrigation & Input', 'Income Support', 'Credit & Insurance', 'Horticulture'];

  const visibleSchemes = useMemo(() => {
    if (category === 'All') return BIHAR_GOVERNMENT_SCHEMES;
    return BIHAR_GOVERNMENT_SCHEMES.filter((s) => s.category === category);
  }, [category]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1C3025]">
          Bihar Farmer Government Schemes &amp; Portals
        </h1>
        <p className="text-sm text-[#546B5C] mt-1">
          Verified official scheme overview, eligibility notes, document checklists, and official government links. Verify current application windows directly on official portals.
        </p>
      </div>

      {/* Category Segmented Filter */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#EFF4E8] rounded-xl w-fit">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              category === cat
                ? 'bg-[#174D32] text-white'
                : 'text-[#4B6354] hover:text-[#174D32]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {visibleSchemes.map((scheme) => (
          <article
            key={scheme.id}
            className="bg-white border border-[#DFE6D5] rounded-2xl p-6 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-4">
              <div>
                <p className="text-xs text-[#278A4D] font-medium">
                  {scheme.category} · {scheme.department}
                </p>
                <h2 className="font-display text-lg font-bold text-[#174D32] mt-1 flex items-start gap-2">
                  <Landmark className="w-5 h-5 shrink-0 mt-0.5 text-[#E8AC23]" />
                  <span>{scheme.name}</span>
                </h2>
                <p className="text-sm text-[#1C3025] mt-2 leading-relaxed">{scheme.summary}</p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#1C3025] mb-1.5">
                  Eligibility Criteria
                </h3>
                <ul className="list-disc pl-5 space-y-1 text-xs text-[#4B6354]">
                  {scheme.eligibility.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#1C3025] mb-1.5">
                  Required Document Checklist
                </h3>
                <ul className="space-y-1.5 text-xs text-[#1C3025]">
                  {scheme.documents.map((doc, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckSquare className="w-3.5 h-3.5 text-[#278A4D] shrink-0 mt-0.5" />
                      <span>{doc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#1C3025] mb-1.5">
                  Application Guidance
                </h3>
                <ol className="list-decimal pl-5 space-y-1 text-xs text-[#4B6354]">
                  {scheme.applySteps.map((st, i) => (
                    <li key={i}>{st}</li>
                  ))}
                </ol>
              </div>
            </div>

            <div className="pt-4 border-t border-[#EBF0E4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-[11px] text-[#5C7464]">{scheme.sourceNote}</p>
              <a
                href={scheme.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#174D32] text-white text-xs font-medium hover:bg-[#103B27] whitespace-nowrap shrink-0"
              >
                <span>Official Portal</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#F5C542]" />
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
