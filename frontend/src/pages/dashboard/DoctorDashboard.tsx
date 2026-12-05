import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Stethoscope,
  Users,
  Calendar,
  CheckCircle2,
  Clock,
  FileEdit,
  ScanLine,
  Phone,
  Mail,
  AlertTriangle,
  Send,
  X,
  Search,
  Filter,
  Flame,
  Eye,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { MedicalDisclaimer } from '@/components/ui/MedicalDisclaimer';
import { useMockAuth } from '@/hooks/useMockAuth';
import {
  fetchAppointments,
  updateAppointmentNotes,
  fetchPatientAnalyses,
  fetchDoctors,
} from '@/services/api';
import type { Appointment, SkinAnalysisRecord } from '@/types';

export function DoctorDashboard() {
  const { user } = useMockAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [analyses, setAnalyses] = useState<SkinAnalysisRecord[]>([]);
  const [linkedDoctorIds, setLinkedDoctorIds] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [scheduleScope, setScheduleScope] = useState<'all' | 'mine'>('all');
  const [selectedApt, setSelectedApt] = useState<Appointment | null>(null);
  const [notesText, setNotesText] = useState('');
  const [followUpInterval, setFollowUpInterval] = useState('2 weeks');
  const [savingNotes, setSavingNotes] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const loadData = async () => {
    try {
      const [apts, anls, docs] = await Promise.all([
        fetchAppointments(),
        fetchPatientAnalyses(),
        fetchDoctors().catch(() => []),
      ]);
      setAppointments(apts);
      setAnalyses(anls);
      if (user?.id) {
        const ids = new Set<string>([user.id]);
        const userEmail = (user.email || '').toLowerCase();
        docs.forEach((d) => {
          if (d.id === user.id || (userEmail && d.email?.toLowerCase() === userEmail)) {
            ids.add(d.id);
          }
        });
        setLinkedDoctorIds(Array.from(ids));
      }
    } catch {
      // Fallback
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openNotesModal = (apt: Appointment) => {
    setSelectedApt(apt);
    setNotesText(apt.doctor_notes || '');
    setFollowUpInterval(apt.follow_up_recommended || '2 weeks');
    setSuccessMsg('');
  };

  const handleSaveNotes = async () => {
    if (!selectedApt) return;
    setSavingNotes(true);
    try {
      await updateAppointmentNotes(
        selectedApt.id,
        notesText,
        followUpInterval,
        'completed'
      );
      setSuccessMsg('Consultation notes saved & follow-up scheduled.');
      await loadData();
      setTimeout(() => {
        setSelectedApt(null);
      }, 1200);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Error updating notes.');
    } finally {
      setSavingNotes(false);
    }
  };

  const filteredAppointments = appointments.filter((a) => {
    const matchesSearch =
      a.patient_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.symptoms_description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
    const matchesScope =
      scheduleScope === 'all' ||
      !user?.id ||
      linkedDoctorIds.includes(a.doctor_id) ||
      a.doctor_id === user.id;
    return matchesSearch && matchesStatus && matchesScope;
  });

  const pendingCount = appointments.filter((a) => a.status !== 'completed').length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Doctor Clinical Portal — ${user?.name || 'Clinician'}`}
        description="Review scheduled consultations, document clinical findings, and monitor patient dermoscopy queue."
        actions={
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-mint-100 px-3 py-1.5 text-xs font-semibold text-mint-800">
              {user?.specialty || 'Board Certified Dermatologist'}
            </span>
          </div>
        }
      />

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Consultations"
          value={appointments.length}
          icon={Users}
          tone="primary"
          hint="Scheduled clinical queue"
        />
        <StatCard
          label="Pending Consultations"
          value={pendingCount}
          icon={Clock}
          tone="amber"
          hint="Awaiting clinical review"
        />
        <StatCard
          label="Completed Consultations"
          value={completedCount}
          icon={CheckCircle2}
          tone="mint"
          hint="Notes & follow-up documented"
        />
        <StatCard
          label="Dermoscopy Scans"
          value={analyses.length}
          icon={ScanLine}
          tone="sky"
          hint="Available for review"
        />
      </div>

      {/* Appointments Management */}
      <Card>
        <div className="flex flex-col gap-4 border-b border-cool-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-navy-900">Patient Consultation Queue</h3>
            <p className="text-xs text-cool-500">Document clinical notes and assign safe follow-up timelines</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-cool-400" />
              <input
                type="text"
                placeholder="Search patient, symptoms..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input py-1.5 pl-8 text-xs"
              />
            </div>

            <select
              value={scheduleScope}
              onChange={(e) => setScheduleScope(e.target.value as 'all' | 'mine')}
              className="input py-1.5 text-xs"
            >
              <option value="all">All Clinic Queue</option>
              <option value="mine">Assigned to Me</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input py-1.5 text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="confirmed">Confirmed</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cool-50 text-cool-500">
              <tr>
                <th className="px-4 py-3 font-medium">Appointment ID</th>
                <th className="px-4 py-3 font-medium">Patient Details</th>
                <th className="px-4 py-3 font-medium">Date & Time</th>
                <th className="px-4 py-3 font-medium">Reported Symptoms</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Clinical Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cool-200">
              {filteredAppointments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-cool-400">
                    No matching appointments found.
                  </td>
                </tr>
              ) : (
                filteredAppointments.map((apt) => (
                  <tr key={apt.id} className="hover:bg-cool-50/70 transition">
                    <td className="px-4 py-3 font-mono font-medium text-navy-900">
                      {apt.id}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-navy-900">{apt.patient_name}</p>
                      <p className="text-[11px] text-cool-500">
                        {apt.patient_age}y · {apt.patient_gender} · {apt.patient_contact}
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-medium text-navy-800">{apt.appointment_date}</p>
                      <p className="text-[11px] text-cool-500">{apt.appointment_time_slot}</p>
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <p className="line-clamp-2 text-cool-700">{apt.symptoms_description}</p>
                      <span className="text-[10px] text-primary-700">{apt.preferred_mode}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={apt.status === 'completed' ? 'success' : apt.status === 'confirmed' ? 'primary' : 'warning'}>
                        {apt.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => openNotesModal(apt)}
                        className="btn-secondary py-1 px-2.5 text-xs inline-flex items-center gap-1.5"
                      >
                        <FileEdit className="h-3.5 w-3.5 text-primary-600" />
                        {apt.doctor_notes ? 'Edit Notes' : 'Add Notes'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Clinical Notes Modal */}
      {selectedApt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl border border-cool-200 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-cool-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-navy-900">
                  Clinical Consultation Notes
                </h3>
                <p className="text-xs text-cool-500">
                  Patient: <strong>{selectedApt.patient_name}</strong> ({selectedApt.patient_age}y {selectedApt.patient_gender}) · {selectedApt.id}
                </p>
              </div>
              <button
                onClick={() => setSelectedApt(null)}
                className="text-cool-400 hover:text-navy-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="rounded-lg bg-cool-50 p-3 text-xs text-cool-700 border border-cool-200">
                <p className="font-semibold text-navy-900">Chief Complaint & Symptoms:</p>
                <p className="mt-0.5 italic">{selectedApt.symptoms_description}</p>
              </div>

              <div>
                <label className="label text-xs">
                  Dermatologist Clinical Findings & Non-Prescriptive Guidance *
                </label>
                <textarea
                  rows={4}
                  value={notesText}
                  onChange={(e) => setNotesText(e.target.value)}
                  className="input text-xs"
                  placeholder="Record dermoscopic examination observations, lesion margins, erythema degree, reassurance, and non-prescriptive skin care care advice (e.g. daily SPF 50+, fragrance-free moisturizers, avoid picking)..."
                  required
                />
                <p className="mt-1 text-[11px] text-cool-400">
                  Ethical note: In accordance with tele-dermatology regulations, prescription drugs require in-clinic evaluation.
                </p>
              </div>

              <div>
                <label className="label text-xs">Recommended Follow-up Timeline</label>
                <select
                  value={followUpInterval}
                  onChange={(e) => setFollowUpInterval(e.target.value)}
                  className="input text-xs"
                >
                  <option value="1 week (Urgent in-clinic biopsy)">1 week (Urgent in-clinic biopsy)</option>
                  <option value="2 weeks (Post-irritation re-check)">2 weeks (Post-irritation re-check)</option>
                  <option value="1 month (Monitoring lesion evolution)">1 month (Monitoring lesion evolution)</option>
                  <option value="3 months (Short-term dermoscopic surveillance)">3 months (Short-term dermoscopic surveillance)</option>
                  <option value="6 months (Semi-annual mole check)">6 months (Semi-annual mole check)</option>
                  <option value="12 months (Routine annual skin check)">12 months (Routine annual skin check)</option>
                </select>
              </div>

              {successMsg && (
                <div className="rounded-lg bg-mint-50 p-2.5 text-xs text-mint-800 border border-mint-200 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-mint-600" />
                  <span>{successMsg}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-cool-200">
                <button
                  type="button"
                  onClick={() => setSelectedApt(null)}
                  className="btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingNotes || !notesText.trim()}
                  onClick={handleSaveNotes}
                  className="btn-primary text-xs"
                >
                  <Send className="h-3.5 w-3.5" />
                  {savingNotes ? 'Saving Notes...' : 'Save & Complete Consultation'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Patient Dermoscopy Scans & Grad-CAM Review */}
      <Card>
        <div className="flex items-center justify-between border-b border-cool-200 p-4">
          <div>
            <h3 className="text-base font-semibold text-navy-900">
              Recent Patient Dermoscopy Scans & Explainability
            </h3>
            <p className="text-xs text-cool-500">
              Inspect AI classification, ABCD metrics, and Grad-CAM heatmaps for uploaded skin lesions
            </p>
          </div>
          <Badge tone="primary">{analyses.length} Records</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cool-50 text-cool-500">
              <tr>
                <th className="px-4 py-3 font-medium">Analysis ID</th>
                <th className="px-4 py-3 font-medium">Patient & Site</th>
                <th className="px-4 py-3 font-medium">Predicted Class</th>
                <th className="px-4 py-3 font-medium">Risk</th>
                <th className="px-4 py-3 font-medium">Heatmap Status</th>
                <th className="px-4 py-3 text-right font-medium">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cool-200">
              {analyses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-cool-400">
                    No patient skin lesion scans uploaded yet.
                  </td>
                </tr>
              ) : (
                analyses.slice(0, 8).map((anl) => (
                  <tr key={anl.id} className="hover:bg-cool-50/70 transition">
                    <td className="px-4 py-3 font-mono font-medium text-navy-900">{anl.id}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-navy-900">{anl.patient_name}</p>
                      <p className="text-[11px] text-cool-500">{anl.body_location || 'Skin Lesion'} · {anl.created_at}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-navy-800">{anl.prediction.predicted_class}</p>
                      <p className="text-[11px] text-cool-500">{anl.prediction.confidence_percentage}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={anl.prediction.risk_level === 'low' ? 'success' : anl.prediction.risk_level === 'moderate' ? 'warning' : 'danger'}>
                        {anl.prediction.risk_level.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {anl.heatmap?.available ? (
                        <Badge tone="success">Grad-CAM Ready</Badge>
                      ) : (
                        <Badge tone="warning">Baseline / No CNN</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/analysis/${anl.id}`}
                        className="btn-secondary py-1 px-2.5 text-xs inline-flex items-center gap-1"
                      >
                        <Flame className="h-3.5 w-3.5 text-primary-600" /> View Scan & Heatmap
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

