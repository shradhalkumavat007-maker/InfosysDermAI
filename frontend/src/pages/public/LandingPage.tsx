import { Link } from 'react-router-dom';
import {
  Activity,
  ScanLine,
  ShieldCheck,
  FileText,
  ArrowRight,
  Camera,
  Sparkles,
  LogIn,
  Stethoscope,
  Shield,
  UserCheck,
  Calendar,
} from 'lucide-react';


const FEATURES = [
  {
    icon: ScanLine,
    title: 'OpenCV Quality Validation',
    desc: 'Instant checks for blurriness (Laplacian variance), illumination, contrast, and skin focus.',
  },
  {
    icon: Activity,
    title: 'ABCD Dermoscopy Analysis',
    desc: 'Authentic evaluation of lesion Asymmetry, Border irregularity, Color variegation, and Diameter.',
  },
  {
    icon: Calendar,
    title: 'Doctor Appointment Booking',
    desc: 'Book tele-dermatology video consultations or in-clinic visits with accredited dermatologists.',
  },
  {
    icon: Stethoscope,
    title: 'Doctor Consultation Notes',
    desc: 'Specialists document clinical observations, assign safe follow-up intervals, and review scans.',
  },
  {
    icon: FileText,
    title: 'Downloadable PDF Reports',
    desc: 'Export hospital-grade clinical reports complete with ABCD metrics, doctor notes, and disclaimers.',
  },
  {
    icon: ShieldCheck,
    title: 'Patient Privacy & Roles',
    desc: 'Role-based dashboards for Patients, Doctors, and Administrators with local encrypted persistence.',
  },
];

const WORKFLOW = [
  { icon: LogIn, label: '1. Quick Sign In', desc: 'Select Patient, Doctor, or Admin and enter Name, Age, Email & Password' },
  { icon: Camera, label: '2. Capture Lesion', desc: 'Upload skin lesion photo for OpenCV quality check' },
  { icon: Activity, label: '3. AI Analysis', desc: 'ResNet18 prediction, Grad-CAM & ABCD dermoscopy evaluation' },
  { icon: Stethoscope, label: '4. Doctor Review', desc: 'Book appointment & receive clinical consultation notes' },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-cool-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-700 text-white shadow-sm">
              <Activity className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-navy-900">DermAI</span>
            <span className="hidden sm:inline-block ml-1 text-xs px-2.5 py-0.5 rounded-full bg-primary-50 text-primary-700 border border-primary-200 font-semibold">
              Skin Analysis & Patient Portal
            </span>
          </div>

          <nav className="hidden items-center gap-6 md:flex">
            <Link to="/disease-info" className="text-sm font-medium text-cool-600 hover:text-navy-900">
              Disease Guide
            </Link>
            <Link to="/appointments" className="text-sm font-medium text-cool-600 hover:text-navy-900">
              Doctor Directory
            </Link>
            <a href="#features" className="text-sm font-medium text-cool-600 hover:text-navy-900">
              Features
            </a>
          </nav>

          {/* Sign In Button */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/login"
              className="btn-primary text-xs sm:text-sm px-4 py-2 flex items-center gap-1.5 shadow-sm font-semibold"
            >
              <LogIn className="h-4 w-4" /> Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary-50/70 via-white to-white">
        <div className="mx-auto max-w-7xl px-4 py-14 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-100 px-3.5 py-1 text-xs font-semibold text-mint-800 border border-mint-200">
              <Sparkles className="h-3.5 w-3.5" /> AI Skin Analysis & Patient Management System
            </span>

            <h1 className="mt-5 text-4xl font-extrabold leading-tight text-navy-900 sm:text-5xl">
              Complete AI Skin Screening &{' '}
              <span className="text-primary-700">Patient Care Platform</span>
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-base sm:text-lg text-cool-600 leading-relaxed">
              Sign in directly as a Patient, Doctor, or Admin using your Name, Age, Email, and Password to upload skin lesion photos, inspect Grad-CAM heatmaps, and schedule consultations.
            </p>

            {/* Primary Action Button */}
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/login"
                className="btn-primary px-6 py-3.5 text-base flex items-center gap-2 shadow-md hover:shadow-lg transition font-semibold"
              >
                <LogIn className="h-5 w-5" /> Sign In to Portal <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <p className="mt-4 text-xs text-cool-500">
              AI skin screening provides decision-support insights and never replaces clinical evaluation by a licensed physician.
            </p>
          </div>
        </div>
      </section>

      {/* Role-Based Portal Access Cards */}
      <section className="mx-auto max-w-6xl px-4 -mt-4 mb-16 relative z-10">
        <div className="grid gap-6 md:grid-cols-3">
          {/* 1. Patient Portal Card */}
          <div className="rounded-2xl border-2 border-primary-200 bg-white p-6 shadow-lg flex flex-col justify-between hover:border-primary-400 transition">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 text-primary-700">
                  <UserCheck className="h-6 w-6" />
                </div>
                <span className="rounded-md bg-primary-50 px-2.5 py-1 text-xs font-bold text-primary-800 border border-primary-200">
                  Patient Portal
                </span>
              </div>
              <h3 className="text-lg font-bold text-navy-900">Patient</h3>
              <p className="text-xs text-cool-600 leading-relaxed">
                Upload lesion images for OpenCV quality checks and ResNet18 analysis, inspect Grad-CAM heatmaps, download PDF reports, and book doctor visits.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-cool-100">
              <Link
                to="/login?portal=patient"
                className="btn-primary w-full justify-center text-xs py-2.5 font-semibold"
              >
                <LogIn className="h-3.5 w-3.5" /> Patient Sign In
              </Link>
            </div>
          </div>

          {/* 2. Doctor Portal Card */}
          <div className="rounded-2xl border-2 border-mint-200 bg-white p-6 shadow-lg flex flex-col justify-between hover:border-mint-400 transition">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-mint-100 text-mint-700">
                  <Stethoscope className="h-6 w-6" />
                </div>
                <span className="rounded-md bg-mint-50 px-2.5 py-1 text-xs font-bold text-mint-800 border border-mint-200">
                  Doctor Portal
                </span>
              </div>
              <h3 className="text-lg font-bold text-navy-900">Doctor</h3>
              <p className="text-xs text-cool-600 leading-relaxed">
                Review patient consultation queues, inspect dermoscopy images with Grad-CAM overlays, document clinical notes, and prescribe follow-up timelines.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-cool-100">
              <Link
                to="/login?portal=clinician"
                className="btn-primary w-full justify-center text-xs py-2.5 font-semibold bg-mint-700 hover:bg-mint-800 border-mint-700"
              >
                <LogIn className="h-3.5 w-3.5" /> Doctor Sign In
              </Link>
            </div>
          </div>

          {/* 3. Admin Portal Card */}
          <div className="rounded-2xl border-2 border-amber-200 bg-white p-6 shadow-lg flex flex-col justify-between hover:border-amber-400 transition">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <Shield className="h-6 w-6" />
                </div>
                <span className="rounded-md bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 border border-amber-200">
                  Admin Portal
                </span>
              </div>
              <h3 className="text-lg font-bold text-navy-900">Admin</h3>
              <p className="text-xs text-cool-600 leading-relaxed">
                Complete oversight over patient records, dermatologist rosters, scheduled appointments, and clinical system analytics.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-cool-100">
              <Link
                to="/login?portal=admin"
                className="btn-primary w-full justify-center text-xs py-2.5 font-semibold bg-amber-600 hover:bg-amber-700 border-amber-600 text-white"
              >
                <LogIn className="h-3.5 w-3.5" /> Admin Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="bg-cool-50/70 py-16 border-y border-cool-200">
        <div className="mx-auto max-w-7xl px-4 lg:px-8">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold text-navy-900">How the DermAI Patient Journey Works</h2>
            <p className="mt-2 text-cool-600">From profile registration and AI lesion analysis to doctor consultations.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW.map((step) => (
              <div key={step.label} className="card p-6 text-center hover:shadow-md transition">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-700 text-white shadow-sm">
                  <step.icon className="h-6 w-6" />
                </div>
                <h4 className="mt-4 font-bold text-navy-900">{step.label}</h4>
                <p className="mt-1 text-xs text-cool-500">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 lg:px-8">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-bold text-navy-900">Comprehensive Clinical Features</h2>
          <p className="mt-2 text-cool-600">Designed for patient empowerment, specialist precision, and clinical security.</p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="card p-6 transition hover:shadow-card-hover border border-cool-200">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-700 border border-primary-100">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-navy-900">{f.title}</h3>
              <p className="mt-1.5 text-sm text-cool-600 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-cool-200 py-8 text-center text-xs text-cool-500">
        <p>DermAI &copy; 2026 – AI Skin Analysis & Patient Management System.</p>
      </footer>
    </div>
  );
}
