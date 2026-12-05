import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ScanLine,
  Calendar,
  FileText,
  Activity,
  Heart,
  ShieldAlert,
  ArrowRight,
  Clock,
  Sparkles,
  Stethoscope,
  Info,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { MedicalDisclaimer } from '@/components/ui/MedicalDisclaimer';
import { useMockAuth } from '@/hooks/useMockAuth';
import {
  fetchAppointments,
  fetchPatientAnalyses,
  fetchReports,
} from '@/services/api';
import { formatImageSrc } from '@/utils/image';
import type { Appointment, SkinAnalysisRecord, ClinicalReport } from '@/types';

export function PatientDashboard() {
  const { user } = useMockAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [analyses, setAnalyses] = useState<SkinAnalysisRecord[]>([]);
  const [reports, setReports] = useState<ClinicalReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      if (!user?.id) {
        setAppointments([]);
        setAnalyses([]);
        setReports([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const [apts, anls, reps] = await Promise.all([
          fetchAppointments({ patient_id: user.id }).catch(() => []),
          fetchPatientAnalyses(user.id).catch(() => []),
          fetchReports(user.id).catch(() => []),
        ]);
        setAppointments(apts);
        setAnalyses(anls);
        setReports(reps);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [user?.id]);

  const firstName = user?.name ? user.name.split(' ')[0] : 'Patient';

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hello, ${firstName}`}
        description="Welcome to your personal skin health and dermoscopy monitoring dashboard."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/appointments" className="btn-secondary text-sm">
              <Calendar className="h-4 w-4 text-primary-600" /> Book Consultation
            </Link>
            <Link to="/upload" className="btn-primary text-sm shadow-sm">
              <ScanLine className="h-4 w-4" /> Start Skin Scan
            </Link>
          </div>
        }
      />

      {/* Patient Profile Summary Card */}
      <div className="rounded-xl border border-primary-100 bg-gradient-to-r from-primary-50 via-white to-mint-50/40 p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-600 text-base font-bold text-white shadow-sm">
              {user?.avatarInitials || 'PT'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-navy-900">{user?.name}</h3>
                <Badge tone="primary">Patient</Badge>
              </div>
              <p className="text-xs text-cool-600">
                {user?.age ? `${user.age} yrs` : 'Adult'} · {user?.gender || 'Not specified'} · Contact: {user?.contact || 'Recorded'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-md border border-cool-200 bg-white px-2.5 py-1 text-cool-700 shadow-xs">
              Sensitivity: <strong>{user?.sun_sensitivity || 'Fitzpatrick II'}</strong>
            </span>
            <span className="rounded-md border border-cool-200 bg-white px-2.5 py-1 text-cool-700 shadow-xs">
              Allergies: <strong>{user?.allergies || 'None'}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Key Metric Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Scans"
          value={loading ? '—' : analyses.length}
          icon={Activity}
          tone="primary"
          hint="AI lesion assessments"
        />
        <StatCard
          label="Appointments"
          value={loading ? '—' : appointments.length}
          icon={Calendar}
          tone="mint"
          hint="Consultations"
        />
        <StatCard
          label="Medical Reports"
          value={loading ? '—' : reports.length}
          icon={FileText}
          tone="sky"
          hint="Verified summaries"
        />
        <StatCard
          label="Active Care Plan"
          value="Routine"
          icon={Heart}
          tone="amber"
          hint="Annual dermoscopy"
        />
      </div>

      {/* Quick Access Tiles */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          to="/upload"
          className="group flex items-center justify-between rounded-xl border border-cool-200 bg-white p-4 shadow-xs transition hover:border-primary-400 hover:shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 text-primary-700">
              <ScanLine className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-navy-900 group-hover:text-primary-700">AI Skin Analysis</p>
              <p className="text-xs text-cool-500">Analyze photo quality & lesion features</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-cool-400 group-hover:text-primary-600 group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link
          to="/appointments"
          className="group flex items-center justify-between rounded-xl border border-cool-200 bg-white p-4 shadow-xs transition hover:border-mint-400 hover:shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-mint-100 text-mint-700">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-navy-900 group-hover:text-mint-700">Book Doctor Visit</p>
              <p className="text-xs text-cool-500">Choose specialist date & time slot</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-cool-400 group-hover:text-mint-600 group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link
          to="/disease-info"
          className="group flex items-center justify-between rounded-xl border border-cool-200 bg-white p-4 shadow-xs transition hover:border-sky-400 hover:shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
              <Info className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-navy-900 group-hover:text-sky-700">Skin Disease Guide</p>
              <p className="text-xs text-cool-500">Symptoms, safe care & red flags</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-cool-400 group-hover:text-sky-600 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {/* Main Two Columns: Upcoming Appointments & Recent Analyses */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Appointments Column */}
        <Card>
          <CardHeader
            title="My Doctor Appointments"
            subtitle="Scheduled dermatological consultations"
            action={
              <Link to="/appointments" className="text-xs font-semibold text-primary-700 hover:underline">
                View all / Book
              </Link>
            }
          />

          <div className="space-y-3">
            {appointments.length === 0 ? (
              <div className="rounded-lg border border-dashed border-cool-200 p-6 text-center">
                <Calendar className="mx-auto h-8 w-8 text-cool-400" />
                <p className="mt-2 text-sm font-medium text-navy-900">No scheduled appointments</p>
                <p className="mt-1 text-xs text-cool-500">Book a tele-derm session with a certified specialist.</p>
                <Link to="/appointments" className="mt-3 inline-block btn-secondary text-xs">
                  Book with a Doctor
                </Link>
              </div>
            ) : (
              appointments.slice(0, 3).map((apt) => (
                <div
                  key={apt.id}
                  className="rounded-lg border border-cool-200 bg-white p-3.5 transition hover:bg-cool-50/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Stethoscope className="h-4 w-4 text-primary-600" />
                        <h4 className="text-sm font-semibold text-navy-900">{apt.doctor_name}</h4>
                      </div>
                      <p className="mt-1 text-xs text-cool-600">{apt.preferred_mode}</p>
                    </div>
                    <Badge tone={apt.status === 'completed' ? 'success' : apt.status === 'confirmed' ? 'primary' : 'warning'}>
                      {apt.status}
                    </Badge>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-cool-100 pt-2.5 text-xs text-cool-500">
                    <span className="flex items-center gap-1 font-medium text-navy-800">
                      <Clock className="h-3.5 w-3.5 text-cool-400" /> {apt.appointment_date} at {apt.appointment_time_slot}
                    </span>
                    <span className="truncate max-w-[180px] italic text-cool-400">
                      {apt.symptoms_description}
                    </span>
                  </div>

                  {apt.doctor_notes && (
                    <div className="mt-2.5 rounded-md bg-mint-50/80 p-2 text-xs text-mint-900 border border-mint-200">
                      <p className="font-semibold">Doctor Clinical Note:</p>
                      <p className="mt-0.5">{apt.doctor_notes}</p>
                      {apt.follow_up_recommended && (
                        <p className="mt-1 font-medium text-mint-800">Follow-up: {apt.follow_up_recommended}</p>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Analyses Column */}
        <Card>
          <CardHeader
            title="Recent AI Skin Analyses"
            subtitle="Computer vision & dermoscopy evaluations"
            action={
              <Link to="/history" className="text-xs font-semibold text-primary-700 hover:underline">
                Compare / Full history
              </Link>
            }
          />

          <div className="space-y-3">
            {analyses.length === 0 ? (
              <div className="rounded-lg border border-dashed border-cool-200 p-6 text-center">
                <ScanLine className="mx-auto h-8 w-8 text-cool-400" />
                <p className="mt-2 text-sm font-medium text-navy-900">No scans recorded yet</p>
                <p className="mt-1 text-xs text-cool-500">Upload a skin lesion photo to generate morphological ABCD scores.</p>
                <Link to="/upload" className="mt-3 inline-block btn-primary text-xs">
                  Upload First Scan
                </Link>
              </div>
            ) : (
              analyses.slice(0, 3).map((anl) => (
                <div
                  key={anl.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-cool-200 p-3 hover:bg-cool-50/60 transition"
                >
                  <div className="flex items-center gap-3">
                    {anl.image_preview_base64 ? (
                      <img
                        src={formatImageSrc(anl.image_preview_base64)}
                        alt="Lesion thumbnail"
                        className="h-12 w-12 rounded-lg object-cover border border-cool-200 shrink-0"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-cool-100 text-cool-400">
                        <Activity className="h-5 w-5" />
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-semibold text-navy-900">{anl.prediction.predicted_class}</p>
                      <p className="text-xs text-cool-500">
                        Confidence: <strong>{anl.prediction.confidence_percentage}</strong> · {anl.created_at.split(' ')[0]}
                      </p>
                    </div>
                  </div>
                  <Badge tone={anl.prediction.risk_level === 'low' ? 'success' : anl.prediction.risk_level === 'moderate' ? 'warning' : 'danger'}>
                    {anl.prediction.risk_level.toUpperCase()}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <MedicalDisclaimer />
    </div>
  );
}

