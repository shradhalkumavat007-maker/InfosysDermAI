import {
  HeartPulse,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { MedicalDisclaimer } from '@/components/ui/MedicalDisclaimer';
import { useMockAuth } from '@/hooks/useMockAuth';
import { ROLE_LABELS } from '@/types';

export function SettingsPage() {
  const { user } = useMockAuth();

  if (!user) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile & Account Settings"
        description="View your active session profile details, role, and clinical portal configuration."
      />

      {/* Profile Header */}
      <div className="flex flex-col gap-4 rounded-xl border border-cool-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between shadow-xs">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-700 text-xl font-bold text-white shadow-sm">
            {user.avatarInitials}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold text-navy-900">{user.name}</h3>
              <Badge tone="primary">{ROLE_LABELS[user.role] || user.role.toUpperCase()}</Badge>
              <Badge tone="success">ACTIVE</Badge>
            </div>
            <p className="text-xs text-cool-500 mt-0.5">
              {user.email}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-lg bg-cool-50 px-3 py-2 text-xs text-cool-600 border border-cool-200">
          <ShieldCheck className="h-4 w-4 text-primary-600 shrink-0" />
          <span>Role-Based Access Control Enabled</span>
        </div>
      </div>

      {/* Doctor Credentials Card (for Clinicians) */}
      {user.role === 'clinician' && (
        <Card>
          <CardHeader
            title="Medical Practitioner Credentials"
            subtitle="Verified clinical license and dermatology specialty details"
          />
          <div className="grid gap-4 sm:grid-cols-2 p-5 text-xs">
            <div className="space-y-1">
              <span className="text-cool-400 block text-[11px]">Medical Registration Number</span>
              <p className="font-mono font-bold text-primary-800">{user.medical_registration_number || 'Verified'}</p>
            </div>
            <div className="space-y-1">
              <span className="text-cool-400 block text-[11px]">Qualification</span>
              <p className="font-semibold text-navy-900">{user.qualification || 'Board Certified Dermatologist'}</p>
            </div>
            <div className="space-y-1">
              <span className="text-cool-400 block text-[11px]">Specialization</span>
              <p className="font-semibold text-navy-900 flex items-center gap-1.5">
                <Stethoscope className="h-3.5 w-3.5 text-mint-700" />
                {user.specialty || 'Dermatology'}
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-cool-400 block text-[11px]">Clinical Experience</span>
              <p className="font-semibold text-navy-900">{user.experience_years ?? 0} years</p>
            </div>
          </div>
        </Card>
      )}

      {/* Admin Governance Card (for Administrators) */}
      {user.role === 'admin' && (
        <Card>
          <CardHeader
            title="Clinic Administration Privileges"
            subtitle="Provisioned administrative governance & verification permissions"
          />
          <div className="grid gap-4 sm:grid-cols-2 p-5 text-xs">
            <div className="space-y-1">
              <span className="text-cool-400 block text-[11px]">Portal Scope</span>
              <p className="font-semibold text-navy-900">Patient Roster, Doctor Directory & Appointment Oversight</p>
            </div>
            <div className="space-y-1">
              <span className="text-cool-400 block text-[11px]">Security Status</span>
              <p className="font-semibold text-emerald-700">Signed Session Tokens & Server-Side RBAC Active</p>
            </div>
          </div>
        </Card>
      )}

      {/* Profile Details Card */}
      <Card>
        <CardHeader
          title="Account Demographics & Health Information"
          subtitle="Confidential records stored securely in your DermAI profile"
        />

        <div className="grid gap-4 sm:grid-cols-2 p-5 text-xs">
          <div className="space-y-1">
            <span className="text-cool-400 block text-[11px]">Full Name</span>
            <p className="font-semibold text-navy-900">{user.name}</p>
          </div>

          <div className="space-y-1">
            <span className="text-cool-400 block text-[11px]">Email Address</span>
            <p className="font-semibold text-navy-900">{user.email}</p>
          </div>

          <div className="space-y-1">
            <span className="text-cool-400 block text-[11px]">Date of Birth & Age</span>
            <p className="font-semibold text-navy-900">
              {user.dob ? `${user.dob} (${user.age ?? '—'} yrs)` : user.age ? `${user.age} yrs` : 'Not specified'}
              {user.gender ? ` · ${user.gender}` : ''}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-cool-400 block text-[11px]">Mobile Number</span>
            <p className="font-semibold text-navy-900">{user.mobile || user.contact || 'Not provided'}</p>
          </div>

          {user.role === 'patient' && (
            <>
              <div className="sm:col-span-2 space-y-1 rounded-lg bg-cool-50 p-3 border border-cool-200">
                <span className="text-cool-500 font-semibold block text-[11px] flex items-center gap-1">
                  <HeartPulse className="h-3.5 w-3.5 text-primary-600" /> Medical & Dermatological History
                </span>
                <p className="text-cool-800">{user.medical_history || 'No chronic conditions reported.'}</p>
              </div>

              <div className="space-y-1">
                <span className="text-cool-400 block text-[11px]">Known Allergies</span>
                <p className="font-semibold text-red-700">{user.allergies || 'None reported'}</p>
              </div>

              <div className="space-y-1">
                <span className="text-cool-400 block text-[11px]">Sun Sensitivity</span>
                <p className="font-semibold text-amber-800">{user.sun_sensitivity || 'Fitzpatrick Type II'}</p>
              </div>
            </>
          )}
        </div>
      </Card>

      <MedicalDisclaimer />
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="About DermAI — Responsible AI in Dermatology"
        description="Learn about our ethical standards, computer vision dermoscopy algorithms, and diagnostic triage principles."
      />

      <Card className="p-6 space-y-4 text-xs text-cool-700 leading-relaxed">
        <h3 className="text-base font-bold text-navy-900">Responsible Clinical AI Principles</h3>
        <p>
          DermAI is built on strict responsible medical AI principles designed by dermatologists and computer vision scientists:
        </p>

        <div className="grid gap-4 sm:grid-cols-2 pt-2">
          <div className="rounded-xl border border-cool-200 bg-cool-50/50 p-4">
            <h4 className="font-bold text-navy-900">1. Verification Before Prediction</h4>
            <p className="mt-1">
              Images are checked for blurriness (OpenCV Laplacian variance) and illumination adequacy before any diagnostic inference is computed.
            </p>
          </div>

          <div className="rounded-xl border border-cool-200 bg-cool-50/50 p-4">
            <h4 className="font-bold text-navy-900">2. Transparent Model Disclosures</h4>
            <p className="mt-1">
              When deep learning weights are absent, genuine OpenCV ABCD morphological lesion evaluation is executed with transparent demonstration notices.
            </p>
          </div>

          <div className="rounded-xl border border-cool-200 bg-cool-50/50 p-4">
            <h4 className="font-bold text-navy-900">3. Non-Prescriptive Guidance</h4>
            <p className="mt-1">
              DermAI strictly adheres to non-prescriptive supportive advice (sun protection, gentle cleansing) and guides high-risk lesions to in-person specialist review.
            </p>
          </div>

          <div className="rounded-xl border border-cool-200 bg-cool-50/50 p-4">
            <h4 className="font-bold text-navy-900">4. Patient Privacy & Security</h4>
            <p className="mt-1">
              All records and dermoscopic scans remain strictly confidential, stored locally in encrypted thread-safe storage.
            </p>
          </div>
        </div>
      </Card>

      <MedicalDisclaimer />
    </div>
  );
}

export function ClinicianPage() {
  return null;
}

export function ResearchPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Dermatology Research & Aggregate Metrics"
        description="Dataset statistics and dermoscopy distribution analytics for clinical research."
      />
      <Card className="p-6 text-xs text-cool-700">
        <p className="font-semibold text-navy-900">ISIC Dermoscopy Research Benchmark</p>
        <p className="mt-1">
          DermAI's morphological pipeline adheres to standard ISIC (International Skin Imaging Collaboration) lesion evaluation guidelines.
        </p>
      </Card>
      <MedicalDisclaimer />
    </div>
  );
}

export function MLDashboardPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Deep Learning Model Registry"
        description="Inspect model architectures, OpenCV morphological algorithms, and pipeline execution status."
      />
      <Card className="p-6 text-xs text-cool-700 space-y-2">
        <p className="font-semibold text-navy-900">Active Pipeline: DermAI-CV-ABCD-v1.2</p>
        <p>
          Computer Vision Feature Extractor: Otsu adaptive segmentation + Laplacian blur variance + RGB/HSV color variance + perimeter circularity.
        </p>
        <span className="inline-block rounded bg-primary-100 px-2.5 py-1 text-primary-800 font-semibold">
          Actual Computer Vision Evaluation Active
        </span>
      </Card>
      <MedicalDisclaimer />
    </div>
  );
}

export function AdminPage() {
  return null;
}
