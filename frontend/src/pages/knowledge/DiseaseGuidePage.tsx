import { useState, useEffect } from 'react';
import {
  BookOpen,
  Search,
  ShieldAlert,
  Sun,
  AlertTriangle,
  HeartPulse,
  Sparkles,
  CheckCircle2,
  ExternalLink,
  Info
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { MedicalDisclaimer } from '@/components/ui/MedicalDisclaimer';
import { fetchDiseaseCatalog } from '@/services/api';
import type { DiseaseInfo } from '@/types';

export function DiseaseGuidePage() {
  const [diseases, setDiseases] = useState<DiseaseInfo[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>('melanocytic-nevus');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const data = await fetchDiseaseCatalog(search, selectedCategory);
        setDiseases(data);
      } catch {
        // Fallback
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [search, selectedCategory]);

  const categories = [
    { id: 'all', label: 'All Conditions' },
    { id: 'Benign', label: 'Benign (Harmless)' },
    { id: 'Malignant', label: 'Malignant (Urgent)' },
    { id: 'Pre-cancerous', label: 'Pre-cancerous' },
    { id: 'Inflammatory / Chronic', label: 'Inflammatory & Barrier' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dermatological Disease Reference & Safe Care Guide"
        description="Comprehensive clinical guide detailing visual characteristics, symptoms, non-prescriptive daily precautions, and red flag indicators."
      />

      {/* Educational Notice Banner */}
      <div className="rounded-xl border border-primary-200 bg-primary-50/60 p-4 text-xs text-primary-900">
        <div className="flex items-start gap-2.5">
          <Info className="h-4 w-4 text-primary-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-primary-950">Ethical Healthcare Practice Notice</p>
            <p className="mt-0.5 text-primary-800">
              In accordance with medical safety standards, DermAI does not prescribe pharmaceuticals or suggest prescription medications. The guidelines below offer safe, non-medicinal barrier protection, sun safety, and red flag awareness.
            </p>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cool-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search condition, symptoms, or precautions..."
            className="input pl-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                selectedCategory === c.id
                  ? 'bg-primary-600 text-white shadow-xs'
                  : 'bg-white border border-cool-200 text-navy-800 hover:bg-cool-50'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Disease Cards Grid */}
      <div className="space-y-4">
        {diseases.length === 0 ? (
          <div className="rounded-xl border border-cool-200 bg-white p-8 text-center text-cool-400 text-xs">
            No skin conditions match your search query. Try searching for "mole", "sunscreen", or "melanoma".
          </div>
        ) : (
          diseases.map((d) => {
            const isExpanded = expandedId === d.id;
            return (
              <Card key={d.id} className="overflow-hidden transition hover:border-cool-300">
                <div
                  onClick={() => setExpandedId(isExpanded ? null : d.id)}
                  className="flex flex-col gap-2 p-5 cursor-pointer sm:flex-row sm:items-center sm:justify-between hover:bg-cool-50/50 transition"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-navy-900">{d.name}</h3>
                      <Badge tone={d.category.includes('Malignant') ? 'danger' : d.category.includes('Pre') ? 'warning' : 'success'}>
                        {d.category}
                      </Badge>
                    </div>
                    <p className="text-xs text-cool-600 line-clamp-1">{d.overview}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-cool-500">
                      Risk Level: <strong className={d.risk_level === 'High' ? 'text-red-700' : d.risk_level === 'Moderate' ? 'text-amber-700' : 'text-emerald-700'}>{d.risk_level}</strong>
                    </span>
                    <span className="text-xs font-semibold text-primary-700">
                      {isExpanded ? 'Hide Details ▲' : 'View Full Guide ▼'}
                    </span>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-cool-200 bg-cool-50/30 p-5 space-y-5 text-xs">
                    <div>
                      <h4 className="font-bold text-navy-900">Clinical Overview</h4>
                      <p className="mt-1 text-cool-700 leading-relaxed">{d.overview}</p>
                    </div>

                    <div className="grid gap-5 md:grid-cols-2">
                      {/* Symptoms */}
                      <div className="rounded-xl border border-cool-200 bg-white p-4">
                        <h4 className="font-bold text-navy-900 flex items-center gap-1.5">
                          <HeartPulse className="h-4 w-4 text-primary-600" />
                          Key Clinical Signs & Symptoms
                        </h4>
                        <ul className="mt-2.5 space-y-1.5 text-cool-700">
                          {d.symptoms.map((s, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary-600 shrink-0" />
                              <span>{s}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Safe Precautions */}
                      <div className="rounded-xl border border-mint-200 bg-mint-50/40 p-4">
                        <h4 className="font-bold text-mint-950 flex items-center gap-1.5">
                          <Sun className="h-4 w-4 text-mint-700" />
                          Safe Non-Prescriptive Daily Precautions
                        </h4>
                        <ul className="mt-2.5 space-y-1.5 text-mint-900">
                          {d.safe_precautions.map((p, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 text-mint-600 shrink-0" />
                              <span>{p}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Red Flags & When to see doctor */}
                    <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                      <h4 className="font-bold text-amber-950 flex items-center gap-1.5">
                        <AlertTriangle className="h-4 w-4 text-amber-700" />
                        When to See a Board-Certified Dermatologist Immediately
                      </h4>
                      <div className="mt-2 grid gap-2 sm:grid-cols-2 text-amber-900">
                        {d.when_to_see_doctor.map((w, i) => (
                          <div key={i} className="flex items-start gap-2">
                            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-amber-600 shrink-0" />
                            <span>{w}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <p className="text-[11px] text-cool-400 italic">
                      {d.medical_disclaimer}
                    </p>
                  </div>
                )}
              </Card>
            );
          })
        )}
      </div>

      <MedicalDisclaimer />
    </div>
  );
}

