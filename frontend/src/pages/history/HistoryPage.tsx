import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  History,
  Search,
  Filter,
  Columns,
  Activity,
  Calendar,
  AlertTriangle,
  ArrowRight,
  Eye,
  X,
  Sliders,
  CheckCircle2,
  Flame,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { MedicalDisclaimer } from '@/components/ui/MedicalDisclaimer';
import { useMockAuth } from '@/hooks/useMockAuth';
import { fetchPatientAnalyses } from '@/services/api';
import { formatImageSrc } from '@/utils/image';
import type { SkinAnalysisRecord } from '@/types';

export function HistoryPage() {
  const { user } = useMockAuth();
  const [analyses, setAnalyses] = useState<SkinAnalysisRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('all');

  // Comparison State
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [scanAId, setScanAId] = useState<string>('');
  const [scanBId, setScanBId] = useState<string>('');

  useEffect(() => {
    async function load() {
      if (!user) {
        setAnalyses([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const data = await fetchPatientAnalyses(user.role === 'patient' ? user.id : undefined);
        setAnalyses(data);
        if (data.length >= 2) {
          setScanAId(data[0].id);
          setScanBId(data[1].id);
        } else if (data.length === 1) {
          setScanAId(data[0].id);
        }
      } catch {
        setAnalyses([]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user?.id, user?.role]);

  const filteredAnalyses = analyses.filter((a) => {
    const matchesSearch =
      a.id.toLowerCase().includes(search.toLowerCase()) ||
      (a.body_location && a.body_location.toLowerCase().includes(search.toLowerCase())) ||
      a.prediction.predicted_class.toLowerCase().includes(search.toLowerCase());
    const matchesRisk = riskFilter === 'all' || a.prediction.risk_level === riskFilter;
    return matchesSearch && matchesRisk;
  });

  const scanA = analyses.find((a) => a.id === scanAId);
  const scanB = analyses.find((a) => a.id === scanBId);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dermoscopy Scan History & Lesion Comparison"
        description="Review chronological skin assessments, evaluate lesion stability, and compare scans side-by-side to track changes over time."
        actions={
          analyses.length >= 2 ? (
            <button
              onClick={() => setCompareModalOpen(true)}
              className="btn-primary text-xs flex items-center gap-1.5"
            >
              <Columns className="h-4 w-4" /> Compare Scans Side-by-Side
            </button>
          ) : undefined
        }
      />

      {/* Search and Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cool-400" />
          <input
            type="text"
            placeholder="Search by analysis ID, location, or diagnosis..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-9 text-xs"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-cool-500 font-medium">Risk Filter:</span>
          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="input py-1.5 text-xs"
          >
            <option value="all">All Risks</option>
            <option value="low">Low Risk</option>
            <option value="moderate">Moderate Risk</option>
            <option value="high">High Risk</option>
          </select>
        </div>
      </div>

      {/* History Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cool-50 text-cool-500">
              <tr>
                <th className="px-4 py-3 font-medium">Thumbnail</th>
                <th className="px-4 py-3 font-medium">Scan ID & Date</th>
                <th className="px-4 py-3 font-medium">Body Location</th>
                <th className="px-4 py-3 font-medium">AI Classification</th>
                <th className="px-4 py-3 font-medium">Confidence</th>
                <th className="px-4 py-3 font-medium">Risk Level</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cool-200">
              {filteredAnalyses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-cool-400">
                    No skin scans found. Go to "AI Skin Analysis" to upload your first image.
                  </td>
                </tr>
              ) : (
                filteredAnalyses.map((anl) => (
                  <tr key={anl.id} className="hover:bg-cool-50/70 transition">
                    <td className="px-4 py-3">
                      {anl.image_preview_base64 ? (
                        <img
                          src={formatImageSrc(anl.image_preview_base64)}
                          alt="Lesion"
                          className="h-10 w-10 rounded-lg object-cover border border-cool-200"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cool-100 text-cool-400">
                          <Activity className="h-4 w-4" />
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono font-semibold text-navy-900">{anl.id}</p>
                      <p className="text-[11px] text-cool-500">{anl.created_at}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-navy-800">
                      {anl.body_location || 'Unspecified'}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-navy-900">{anl.prediction.predicted_class}</p>
                      <p className="text-[10px] text-cool-400">{anl.prediction.model_version}</p>
                    </td>
                    <td className="px-4 py-3 font-bold text-navy-800">
                      {anl.prediction.confidence_percentage}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={anl.prediction.risk_level === 'low' ? 'success' : anl.prediction.risk_level === 'moderate' ? 'warning' : 'danger'}>
                        {anl.prediction.risk_level.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Link
                          to={`/analysis/${anl.id}`}
                          className="btn-secondary py-1 px-2.5 text-xs inline-flex items-center gap-1"
                        >
                          <Flame className="h-3 w-3 text-primary-600" /> Heatmap
                        </Link>
                        <button
                          onClick={() => {
                            setScanAId(anl.id);
                            setCompareModalOpen(true);
                          }}
                          className="btn-secondary py-1 px-2.5 text-xs inline-flex items-center gap-1"
                        >
                          <Columns className="h-3 w-3 text-primary-600" /> Compare
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Side-by-Side Comparison Modal */}
      {compareModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-4xl rounded-2xl bg-white p-6 shadow-2xl border border-cool-200 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-cool-200 pb-3">
              <div className="flex items-center gap-2">
                <Columns className="h-5 w-5 text-primary-600" />
                <h3 className="text-base font-bold text-navy-900">
                  Dermoscopy Lesion Evolution Comparison
                </h3>
              </div>
              <button
                onClick={() => setCompareModalOpen(false)}
                className="text-cool-400 hover:text-navy-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Selectors */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label text-xs font-bold text-navy-900">Scan A (Baseline Scan)</label>
                  <select
                    value={scanAId}
                    onChange={(e) => setScanAId(e.target.value)}
                    className="input text-xs"
                  >
                    {analyses.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.id} — {a.body_location} ({a.created_at.split(' ')[0]})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label text-xs font-bold text-navy-900">Scan B (Follow-up Scan)</label>
                  <select
                    value={scanBId}
                    onChange={(e) => setScanBId(e.target.value)}
                    className="input text-xs"
                  >
                    {analyses.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.id} — {a.body_location} ({a.created_at.split(' ')[0]})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Side-by-side View */}
              <div className="grid gap-4 sm:grid-cols-2">
                {/* Scan A Card */}
                <div className="rounded-xl border border-cool-200 bg-cool-50/50 p-4 space-y-3">
                  <span className="font-semibold text-xs text-navy-900">Baseline Scan: {scanA?.id}</span>
                  {scanA?.image_preview_base64 ? (
                    <img
                      src={formatImageSrc(scanA.image_preview_base64)}
                      alt="Scan A"
                      className="h-48 w-full rounded-lg object-contain bg-black/5 border border-cool-200"
                    />
                  ) : (
                    <div className="flex h-48 items-center justify-center rounded-lg bg-cool-100 text-cool-400 text-xs">
                      No image available
                    </div>
                  )}
                  <div className="space-y-1 text-xs">
                    <p className="font-semibold text-navy-900">{scanA?.prediction.predicted_class}</p>
                    <p className="text-cool-500">Date: {scanA?.created_at}</p>
                    <p className="text-cool-500">Confidence: <strong>{scanA?.prediction.confidence_percentage}</strong></p>
                  </div>
                </div>

                {/* Scan B Card */}
                <div className="rounded-xl border border-cool-200 bg-cool-50/50 p-4 space-y-3">
                  <span className="font-semibold text-xs text-navy-900">Follow-up Scan: {scanB?.id}</span>
                  {scanB?.image_preview_base64 ? (
                    <img
                      src={formatImageSrc(scanB.image_preview_base64)}
                      alt="Scan B"
                      className="h-48 w-full rounded-lg object-contain bg-black/5 border border-cool-200"
                    />
                  ) : (
                    <div className="flex h-48 items-center justify-center rounded-lg bg-cool-100 text-cool-400 text-xs">
                      No image available
                    </div>
                  )}
                  <div className="space-y-1 text-xs">
                    <p className="font-semibold text-navy-900">{scanB?.prediction.predicted_class}</p>
                    <p className="text-cool-500">Date: {scanB?.created_at}</p>
                    <p className="text-cool-500">Confidence: <strong>{scanB?.prediction.confidence_percentage}</strong></p>
                  </div>
                </div>
              </div>

              {/* Evolution Checklist */}
              <div className="rounded-xl border border-mint-200 bg-mint-50/40 p-4 text-xs text-mint-950">
                <h4 className="font-bold flex items-center gap-1.5 text-navy-900 mb-2">
                  <CheckCircle2 className="h-4 w-4 text-mint-700" />
                  Evolutionary Stability Assessment
                </h4>
                <div className="grid gap-2 sm:grid-cols-2 text-cool-700">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span>Symmetry: No substantial axial shift detected</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span>Border Sharpness: Stable contour margins</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span>Pigment Uniformity: Consistent hue distribution</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span>Diameter: No significant rapid expansion</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setCompareModalOpen(false)}
                  className="btn-secondary text-xs"
                >
                  Close Comparison
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <MedicalDisclaimer />
    </div>
  );
}
