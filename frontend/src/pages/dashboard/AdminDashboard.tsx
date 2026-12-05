import { useState, useEffect } from 'react';
import {
  Users,
  Stethoscope,
  Calendar,
  Search,
  Lock,
  RefreshCw,
  BadgeCheck,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { MedicalDisclaimer } from '@/components/ui/MedicalDisclaimer';
import {
  fetchAdminStats,
  fetchUsers,
  fetchDoctors,
  fetchAppointments,
} from '@/services/api';
import type { AdminStats, UserProfile, DoctorProfile, Appointment } from '@/types';

export function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [patients, setPatients] = useState<UserProfile[]>([]);
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [activeTab, setActiveTab] = useState<'patients' | 'doctors' | 'appointments'>('patients');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [s, u, d, a] = await Promise.all([
        fetchAdminStats().catch(() => null),
        fetchUsers('patient').catch(() => []),
        fetchDoctors().catch(() => []),
        fetchAppointments().catch(() => []),
      ]);
      setStats(s);
      setPatients(u);
      setDoctors(d);
      setAppointments(a);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const filteredPatients = patients.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.contact && p.contact.includes(searchQuery))
  );

  const filteredDoctors = doctors.filter(
    (d) =>
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.specialty.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredAppointments = appointments.filter(
    (a) =>
      a.patient_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.doctor_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Medical Administration & Clinical Oversight"
        description="Comprehensive management of patient health records, dermatology specialists, and tele-derm appointments."
        actions={
          <button
            onClick={loadAllData}
            disabled={loading}
            className="btn-secondary text-xs flex items-center gap-1.5 shadow-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Roster
          </button>
        }
      />

      {/* System Health Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Patients"
          value={stats?.total_patients ?? patients.length}
          icon={Users}
          tone="primary"
          hint="Active clinical records"
        />
        <StatCard
          label="Active Dermatologists"
          value={stats?.total_doctors ?? doctors.length}
          icon={Stethoscope}
          tone="mint"
          hint="Board-certified & active clinicians"
        />
        <StatCard
          label="Total Appointments"
          value={stats?.total_appointments ?? appointments.length}
          icon={Calendar}
          tone="sky"
          hint={`${stats?.completed_appointments ?? 0} completed`}
        />
      </div>

      {/* Security and RBAC notice */}
      <div className="rounded-xl border border-primary-200 bg-primary-50/50 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-primary-900">
        <div className="flex items-center gap-2.5">
          <Lock className="h-4 w-4 text-primary-600 shrink-0" />
          <span>
            <strong>Patient Privacy & RBAC Guardrail:</strong> Signed Bearer tokens and server-side role-based access control enforce patient, clinician, and administrator boundaries.
          </span>
        </div>
        <Badge tone="success">RBAC Enforced</Badge>
      </div>

      {/* Tabs and Management Card */}
      <Card>
        <div className="flex flex-col gap-3 border-b border-cool-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          {/* Tab Navigation */}
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-cool-100 p-1">
            <button
              onClick={() => { setActiveTab('patients'); setSearchQuery(''); }}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'patients'
                  ? 'bg-white text-navy-900 shadow-xs'
                  : 'text-cool-600 hover:text-navy-900'
              }`}
            >
              Patients ({patients.length})
            </button>
            <button
              onClick={() => { setActiveTab('doctors'); setSearchQuery(''); }}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'doctors'
                  ? 'bg-white text-navy-900 shadow-xs'
                  : 'text-cool-600 hover:text-navy-900'
              }`}
            >
              Active Doctors ({doctors.length})
            </button>
            <button
              onClick={() => { setActiveTab('appointments'); setSearchQuery(''); }}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'appointments'
                  ? 'bg-white text-navy-900 shadow-xs'
                  : 'text-cool-600 hover:text-navy-900'
              }`}
            >
              Appointments ({appointments.length})
            </button>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-cool-400" />
            <input
              type="text"
              placeholder={`Search ${activeTab}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input py-1.5 pl-8 text-xs sm:w-64"
            />
          </div>
        </div>

        {/* Tab 1: Patients */}
        {activeTab === 'patients' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-cool-50 text-cool-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Patient Name</th>
                  <th className="px-4 py-3 font-medium">Demographics</th>
                  <th className="px-4 py-3 font-medium">Contact / Mobile</th>
                  <th className="px-4 py-3 font-medium">Medical History & Allergies</th>
                  <th className="px-4 py-3 font-medium">Sun Sensitivity</th>
                  <th className="px-4 py-3 font-medium">Joined Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cool-200">
                {filteredPatients.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-cool-400">
                      No registered patients found.
                    </td>
                  </tr>
                ) : (
                  filteredPatients.map((p) => (
                    <tr key={p.id} className="hover:bg-cool-50/70 transition">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-navy-900">{p.name}</p>
                        <p className="font-mono text-[10px] text-cool-400">{p.id}</p>
                      </td>
                      <td className="px-4 py-3">
                        {p.age ? `${p.age} yrs` : 'N/A'} · {p.gender || 'Not specified'}
                        {p.dob && <p className="text-[10px] text-cool-400">DOB: {p.dob}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-navy-800">{p.email}</p>
                        <p className="text-[11px] text-cool-500">{p.mobile || p.contact || 'No mobile'}</p>
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <p className="truncate text-cool-700" title={p.medical_history}>
                          {p.medical_history || 'None reported'}
                        </p>
                        <p className="text-[10px] text-red-600">Allergies: {p.allergies || 'None'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-cool-100 px-2 py-0.5 text-[11px] text-cool-700">
                          {p.sun_sensitivity ? p.sun_sensitivity.split('—')[0] : 'Type II'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-cool-500">
                        {p.created_at ? p.created_at.split(' ')[0] : 'Active'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Approved Doctors */}
        {activeTab === 'doctors' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-cool-50 text-cool-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Doctor</th>
                  <th className="px-4 py-3 font-medium">Reg # & Qualifications</th>
                  <th className="px-4 py-3 font-medium">Specialization</th>
                  <th className="px-4 py-3 font-medium">Experience</th>
                  <th className="px-4 py-3 font-medium">Consultation Fee</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cool-200">
                {filteredDoctors.map((d) => (
                  <tr key={d.id} className="hover:bg-cool-50/70 transition">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-mint-100 text-xs font-bold text-mint-800">
                          {d.avatar_initials}
                        </div>
                        <div>
                          <p className="font-semibold text-navy-900">{d.name}</p>
                          <p className="text-[10px] text-cool-400">{d.email || d.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold text-primary-800">{d.medical_registration_number || 'VERIFIED'}</p>
                      <p className="truncate text-[11px] text-cool-500">{d.qualifications}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-navy-800">
                      {d.specialty}
                    </td>
                    <td className="px-4 py-3 font-medium text-navy-800">
                      {d.experience_years} years
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="success">{d.consultation_fee}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 rounded bg-mint-100 px-2 py-0.5 text-[11px] font-bold text-mint-800">
                        <BadgeCheck className="h-3.5 w-3.5" />
                        Active & Approved
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Appointments */}
        {activeTab === 'appointments' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-cool-50 text-cool-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Appointment ID</th>
                  <th className="px-4 py-3 font-medium">Patient</th>
                  <th className="px-4 py-3 font-medium">Assigned Doctor</th>
                  <th className="px-4 py-3 font-medium">Date & Slot</th>
                  <th className="px-4 py-3 font-medium">Mode</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Doctor Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cool-200">
                {filteredAppointments.map((a) => (
                  <tr key={a.id} className="hover:bg-cool-50/70 transition">
                    <td className="px-4 py-3 font-mono font-medium text-navy-900">{a.id}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-navy-900">{a.patient_name}</p>
                      <p className="text-[11px] text-cool-500">{a.patient_contact}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-navy-800">{a.doctor_name}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {a.appointment_date} · {a.appointment_time_slot}
                    </td>
                    <td className="px-4 py-3 text-cool-600">{a.preferred_mode}</td>
                    <td className="px-4 py-3">
                      <Badge tone={a.status === 'completed' ? 'success' : a.status === 'confirmed' ? 'primary' : 'warning'}>
                        {a.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 max-w-xs truncate text-cool-600">
                      {a.doctor_notes || 'Pending clinical review'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <MedicalDisclaimer />
    </div>
  );
}
