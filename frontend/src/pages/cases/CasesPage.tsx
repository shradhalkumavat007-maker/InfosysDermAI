import { useState, useEffect, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  FolderOpen,
  Search,
  CheckCircle2,
  Plus,
  ArrowLeft,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { MedicalDisclaimer } from '@/components/ui/MedicalDisclaimer';
import { useMockAuth } from '@/hooks/useMockAuth';
import { fetchPatientAnalyses } from '@/services/api';
import type { SkinAnalysisRecord } from '@/types';

export function CasesPage() {
  const { user } = useMockAuth();
  const [analyses, setAnalyses] = useState<SkinAnalysisRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('all');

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
      } catch {
        setAnalyses([]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user?.id, user?.role]);

  const filtered = analyses.filter((a) => {
    const matchesSearch =
      a.id.toLowerCase().includes(search.toLowerCase()) ||
      a.patient_name.toLowerCase().includes(search.toLowerCase()) ||
      (a.body_location || '').toLowerCase().includes(search.toLowerCase()) ||
      a.prediction.predicted_class.toLowerCase().includes(search.toLowerCase());
    const matchesRisk = riskFilter === 'all' || a.prediction.risk_level === riskFilter;
    return matchesSearch && matchesRisk;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dermatology Clinical Cases"
        description="Comprehensive case tracking, dermoscopic findings, and longitudinal patient records."
        actions={
          <Link to="/upload" className="btn-primary text-xs flex items-center gap-1.5">
            <Plus className="h-4 w-4" /> New Skin Scan Case
          </Link>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-cool-400" />
          <input
            type="text"
            placeholder="Search by case ID, patient, body location, or finding..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-9 text-xs"
          />
        </div>

        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="input py-1.5 text-xs sm:w-44"
        >
          <option value="all">All Risk Levels</option>
          <option value="low">Low Risk</option>
          <option value="moderate">Moderate Risk</option>
          <option value="high">High Risk</option>
        </select>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cool-50 text-cool-500">
              <tr>
                <th className="px-4 py-3 font-medium">Case / Scan ID</th>
                <th className="px-4 py-3 font-medium">Patient</th>
                <th className="px-4 py-3 font-medium">Body Location</th>
                <th className="px-4 py-3 font-medium">Evaluation & Risk</th>
                <th className="px-4 py-3 font-medium">Recorded Date</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cool-200">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-cool-400">
                    Loading clinical cases...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-cool-500">
                    <FolderOpen className="mx-auto h-8 w-8 text-cool-300 mb-2" />
                    <p className="font-semibold text-navy-900">No skin cases recorded yet</p>
                    <p className="mt-1 text-xs text-cool-400">
                      Upload a lesion image under AI Skin Analysis to create your first case record.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-cool-50/70 transition">
                    <td className="px-4 py-3 font-mono font-semibold text-navy-900">{c.id}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-navy-900">{c.patient_name}</p>
                      <p className="text-[11px] text-cool-400">{c.patient_id}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-navy-800">{c.body_location || 'Skin Lesion'}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-navy-900">{c.prediction.predicted_class}</p>
                      <Badge tone={c.prediction.risk_level === 'low' ? 'success' : c.prediction.risk_level === 'high' ? 'danger' : 'warning'}>
                        {c.prediction.risk_level.toUpperCase()} RISK · {c.prediction.confidence_percentage}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-cool-500">{c.created_at}</td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/cases/${c.id}`} className="btn-secondary py-1 px-2.5 text-xs">
                        View Detail
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <MedicalDisclaimer />
    </div>
  );
}

export function NewCasePage() {
  const { user } = useMockAuth();
  const [patientName, setPatientName] = useState(user?.name || '');
  const [bodyLocation, setBodyLocation] = useState('Left forearm');
  const [symptoms, setSymptoms] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <Link to="/cases" className="inline-flex items-center gap-1.5 text-xs text-cool-500 hover:text-navy-900">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Cases
      </Link>

      <PageHeader
        title="Open New Clinical Case"
        description="Initiate a longitudinal skin lesion tracking case file for photographic monitoring."
      />

      <Card className="p-6">
        {submitted ? (
          <div className="text-center py-6 space-y-3">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
            <h3 className="text-base font-bold text-navy-900">Case Initialized</h3>
            <p className="text-xs text-cool-500 max-w-md mx-auto">
              Please upload a skin lesion image now to save dermoscopic evaluation metrics to your record.
            </p>
            <div className="pt-2 flex justify-center gap-2">
              <Link to="/upload" className="btn-primary text-xs">Upload Photo to Case</Link>
              <Link to="/cases" className="btn-secondary text-xs">Return to Case Directory</Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="label text-xs">Patient Name *</label>
              <input
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                className="input text-xs"
                required
              />
            </div>

            <div>
              <label className="label text-xs">Lesion Body Location *</label>
              <select
                value={bodyLocation}
                onChange={(e) => setBodyLocation(e.target.value)}
                className="input text-xs"
              >
                <option value="Left forearm">Left forearm</option>
                <option value="Right forearm">Right forearm</option>
                <option value="Back — upper">Back — upper</option>
                <option value="Back — lower">Back — lower</option>
                <option value="Face / Cheek">Face / Cheek</option>
                <option value="Shoulder">Shoulder</option>
                <option value="Torso / Chest">Torso / Chest</option>
                <option value="Lower Extremity / Leg">Lower Extremity / Leg</option>
              </select>
            </div>

            <div>
              <label className="label text-xs">Observed Symptoms & Evolution History *</label>
              <textarea
                rows={3}
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="Note onset duration, bleeding, itching, diameter enlargement, or colour variegation..."
                className="input text-xs"
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-cool-200">
              <Link to="/cases" className="btn-secondary text-xs">Cancel</Link>
              <button type="submit" className="btn-primary text-xs">
                Continue to Image Upload
              </button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}

export function CaseDetailPage() {
  const { caseId } = useParams();
  const { user } = useMockAuth();
  const [caseItem, setCaseItem] = useState<SkinAnalysisRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!user) return;
      try {
        const list = await fetchPatientAnalyses(user.role === 'patient' ? user.id : undefined);
        const match = list.find((a) => a.id === caseId) || list[0] || null;
        setCaseItem(match);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [caseId, user]);

  if (loading) {
    return <div className="p-8 text-center text-xs text-cool-400">Loading case detail...</div>;
  }

  if (!caseItem) {
    return (
      <div className="space-y-4">
        <Link to="/cases" className="inline-flex items-center gap-1.5 text-xs text-cool-500 hover:text-navy-900">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Cases
        </Link>
        <Card className="p-8 text-center text-xs text-cool-500">
          Case record not found. Please select an existing skin analysis record.
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/cases" className="inline-flex items-center gap-1.5 text-xs text-cool-500 hover:text-navy-900">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Cases
      </Link>

      <PageHeader
        title={`Case Record — ${caseItem.id}`}
        description={`Clinical screening record for ${caseItem.patient_name}.`}
        actions={
          <Badge tone={caseItem.prediction.risk_level === 'low' ? 'success' : 'warning'}>
            {caseItem.prediction.risk_level.toUpperCase()} RISK
          </Badge>
        }
      />

      <div className="grid gap-6 sm:grid-cols-3">
        <Card className="p-4 sm:col-span-2 space-y-4">
          <h3 className="font-bold text-navy-900 text-sm">Lesion Details & AI Screening Summary</h3>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-cool-400 block text-[11px]">Body Location</span>
              <strong className="text-navy-900">{caseItem.body_location || 'Skin Lesion'}</strong>
            </div>
            <div>
              <span className="text-cool-400 block text-[11px]">Recorded Date</span>
              <strong className="text-navy-900">{caseItem.created_at}</strong>
            </div>
            <div>
              <span className="text-cool-400 block text-[11px]">Primary Impression</span>
              <strong className="text-navy-900">{caseItem.prediction.predicted_class}</strong>
            </div>
            <div>
              <span className="text-cool-400 block text-[11px]">Confidence</span>
              <strong className="text-primary-700">{caseItem.prediction.confidence_percentage}</strong>
            </div>
          </div>

          <div className="rounded-lg bg-cool-50 p-3 text-xs text-cool-700 border border-cool-200">
            <p className="font-semibold text-navy-900">Recommendation:</p>
            <p className="mt-1">{caseItem.prediction.recommendation}</p>
          </div>
        </Card>

        <Card className="p-4 space-y-3">
          <h3 className="font-bold text-navy-900 text-sm">Associated Actions</h3>
          <Link to="/upload" className="btn-primary w-full justify-center text-xs py-2">
            Upload Follow-up Scan
          </Link>
          <Link to="/appointments" className="btn-secondary w-full justify-center text-xs py-2">
            Schedule Doctor Review
          </Link>
          <Link to="/reports" className="btn-secondary w-full justify-center text-xs py-2">
            Download PDF Report
          </Link>
        </Card>
      </div>

      <MedicalDisclaimer />
    </div>
  );
}
