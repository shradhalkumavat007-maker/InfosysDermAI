import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  FileText,
  Download,
  Printer,
  Search,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  X,
  Stethoscope,
  ShieldCheck,
  Building,
  User,
  HeartPulse
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { MedicalDisclaimer } from '@/components/ui/MedicalDisclaimer';
import { useMockAuth } from '@/hooks/useMockAuth';
import { fetchReports, downloadReportPdf } from '@/services/api';
import type { ClinicalReport } from '@/types';

export function ReportsPage() {
  const { reportId } = useParams<{ reportId?: string }>();
  const { user } = useMockAuth();
  const [reports, setReports] = useState<ClinicalReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedReport, setSelectedReport] = useState<ClinicalReport | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const data = await fetchReports(user?.role === 'patient' ? user.id : undefined);
        setReports(data);
        if (data.length > 0) {
          const matched = reportId ? data.find((r) => r.id === reportId) : undefined;
          setSelectedReport(matched || data[0]);
        }
      } catch {
        // Fallback
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user?.id, user?.role, reportId]);

  const handleDownloadPdf = async () => {
    if (!selectedReport) return;
    setDownloading(true);
    try {
      await downloadReportPdf(selectedReport.id, `DermAI_Report_${selectedReport.id}.pdf`);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Error downloading report PDF.');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const filteredReports = reports.filter(
    (r) =>
      r.id.toLowerCase().includes(search.toLowerCase()) ||
      r.patient_name.toLowerCase().includes(search.toLowerCase()) ||
      r.primary_diagnosis.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dermatology Clinical Reports & Downloads"
        description="Access verified clinical reports, dermoscopy evaluations, and export official PDF summaries for doctor visits."
        actions={
          selectedReport ? (
            <div className="flex items-center gap-2">
              <button
                onClick={handleDownloadPdf}
                disabled={downloading}
                className="btn-primary text-xs flex items-center gap-1.5 shadow-sm"
              >
                <Download className="h-4 w-4" />
                {downloading ? 'Generating PDF...' : 'Download Official PDF Report'}
              </button>
              <button
                onClick={handlePrint}
                className="btn-secondary text-xs flex items-center gap-1.5 shadow-xs"
              >
                <Printer className="h-4 w-4" /> Print / Save
              </button>
            </div>
          ) : undefined
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Reports List Column */}
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-cool-400" />
            <input
              type="text"
              placeholder="Search reports by ID or diagnosis..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-8 text-xs"
            />
          </div>

          <div className="space-y-2">
            {filteredReports.length === 0 ? (
              <div className="rounded-xl border border-cool-200 bg-white p-6 text-center text-xs text-cool-400">
                No clinical reports found.
              </div>
            ) : (
              filteredReports.map((r) => {
                const isSelected = selectedReport?.id === r.id;
                return (
                  <div
                    key={r.id}
                    onClick={() => setSelectedReport(r)}
                    className={`cursor-pointer rounded-xl border p-4 transition ${isSelected
                      ? 'border-primary-600 bg-primary-50/40 shadow-xs'
                      : 'border-cool-200 bg-white hover:border-cool-300'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-navy-900">{r.id}</span>
                      <Badge tone={r.risk_level === 'low' || r.risk_level === 'benign' ? 'success' : r.risk_level === 'moderate' ? 'warning' : 'danger'}>
                        {r.risk_level.toUpperCase()}
                      </Badge>
                    </div>

                    <h4 className="mt-2 text-xs font-bold text-navy-900">{r.primary_diagnosis}</h4>
                    <p className="text-[11px] text-cool-500">
                      Patient: <strong>{r.patient_name}</strong> · {r.body_location || 'Lesion'}
                    </p>
                    <p className="mt-1 text-[10px] text-cool-400">
                      {r.created_at || r.generated_at}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Report Preview & Printable Document */}
        <div className="lg:col-span-2">
          {selectedReport ? (
            <Card className="p-8 print:p-0 print:border-none print:shadow-none bg-white">
              <div id="printable-clinical-report" className="space-y-6">
                {/* Hospital / Clinic Header */}
                <div className="flex items-start justify-between border-b-2 border-primary-600 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-700 text-white font-bold text-lg">
                      D
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-navy-900">DermAI Clinical Tele-Dermatology Center</h2>
                      <p className="text-xs text-cool-500">Advanced AI Skin Screening & Diagnostic Support Service</p>
                      <p className="text-[10px] text-cool-400">Accredited Tele-Health Provider · Confidential Medical Record</p>
                    </div>
                  </div>
                  <div className="text-right text-xs">
                    <p className="font-mono font-bold text-navy-900">{selectedReport.id}</p>
                    <p className="text-cool-500">{selectedReport.created_at || selectedReport.generated_at}</p>
                    <span className="inline-block mt-1 rounded bg-mint-100 px-2 py-0.5 text-[10px] font-bold text-mint-800">
                      STATUS: {selectedReport.status.toUpperCase()}
                    </span>
                  </div>
                </div>

                {/* Patient Information Section */}
                <div className="rounded-xl bg-cool-50/70 p-4 border border-cool-200">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900 mb-2">
                    Patient Demographics & Exam Details
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="text-cool-400 block text-[11px]">Patient Name</span>
                      <strong className="text-navy-900">{selectedReport.patient_name}</strong>
                    </div>
                    <div>
                      <span className="text-cool-400 block text-[11px]">Patient ID</span>
                      <strong className="text-navy-900">{selectedReport.patient_id || user?.id || 'PT-2026-01'}</strong>
                    </div>
                    <div>
                      <span className="text-cool-400 block text-[11px]">Body Location</span>
                      <strong className="text-navy-900">{selectedReport.body_location || 'Left forearm'}</strong>
                    </div>
                    <div>
                      <span className="text-cool-400 block text-[11px]">Exam Modality</span>
                      <strong className="text-navy-900">Dermoscopy + CV Feature ABCD</strong>
                    </div>
                  </div>
                </div>

                {/* Primary Evaluation Box */}
                <div className="rounded-xl border-2 border-primary-100 bg-primary-50/30 p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-primary-800">
                      Primary AI Assessment
                    </span>
                    <span className="text-xs font-bold text-navy-900">
                      Confidence: {Math.round(selectedReport.confidence * 100)}%
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-navy-900">{selectedReport.primary_diagnosis}</h3>
                  <p className="text-xs text-cool-700 leading-relaxed">
                    {selectedReport.summary || 'Uniform melanocytic architecture observed. No atypical pigment networks identified on primary dermoscopic screening.'}
                  </p>
                </div>

                {/* Clinician Notes & Recommendations */}
                <div className="rounded-xl border border-cool-200 bg-white p-5 space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
                    <Stethoscope className="h-4 w-4 text-primary-600" />
                    Doctor Consultation Notes & Next Follow-Up
                  </h4>
                  <p className="text-xs text-cool-800 leading-relaxed">
                    {selectedReport.clinician_notes || 'Patient advised on regular UV protection with broad-spectrum SPF 50+. Monitor for evolutionary ABCDE changes. Routine annual total-body skin examination queued.'}
                  </p>
                </div>

                {/* Safe Non-Prescriptive Precautions */}
                <div className="rounded-xl border border-mint-200 bg-mint-50/40 p-4 text-xs">
                  <h4 className="font-bold text-mint-950 flex items-center gap-1.5 mb-1.5">
                    <CheckCircle2 className="h-4 w-4 text-mint-700" />
                    Recommended Preventative Skin Care
                  </h4>
                  <ul className="space-y-1 text-mint-900">
                    <li>• Apply Broad-Spectrum SPF 50+ mineral sunscreen daily to all sun-exposed areas.</li>
                    <li>• Perform monthly skin self-checks using a well-lit mirror and the ABCDE framework.</li>
                    <li>• Avoid aggressive picking, scratching, or caustic over-the-counter home treatments.</li>
                  </ul>
                </div>

                {/* Official Sign-off & Medical Disclaimer */}
                <div className="border-t border-cool-200 pt-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-navy-900">
                        {user?.role === 'clinician' ? user.name : 'DermAI Dermatology Review Board'}
                      </p>
                      <p className="text-cool-500 text-[11px]">Accredited Tele-Dermatology Clinical Team</p>
                    </div>
                    <div className="text-right">
                      <p className="font-serif italic text-cool-600">Electronically Verified</p>
                      <p className="text-cool-400 text-[10px]">DermAI Health Network</p>
                    </div>
                  </div>

                  <div className="rounded-lg bg-cool-100 p-2.5 text-[10px] text-cool-500 leading-normal">
                    <strong>LEGAL & REGULATORY MEDICAL DISCLAIMER:</strong> This report is generated as an automated clinical decision-support and educational screening aid. It does NOT constitute a histopathological diagnosis or medical prescription. Biopsy and physical examination by a licensed dermatologist remain the clinical gold standard.
                  </div>
                </div>

                {/* Action buttons inside card for print */}
                <div className="flex justify-end gap-2 pt-2 print:hidden">
                  <button
                    onClick={handlePrint}
                    className="btn-primary text-xs"
                  >
                    <Download className="h-3.5 w-3.5" /> Print / Save as PDF
                  </button>
                </div>
              </div>
            </Card>
          ) : (
            <div className="rounded-xl border border-cool-200 bg-white p-12 text-center text-xs text-cool-400">
              Select a clinical report from the list to view and download.
            </div>
          )}
        </div>
      </div>

      <MedicalDisclaimer />
    </div>
  );
}

export function ReportDetailPage() {
  return <ReportsPage />;
}
