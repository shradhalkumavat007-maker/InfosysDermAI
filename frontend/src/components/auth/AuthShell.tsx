import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ShieldCheck } from 'lucide-react';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="flex min-h-screen">
      {/* Left brand panel */}
      <div className="relative hidden w-1/2 flex-col justify-between bg-primary-800 p-10 text-white lg:flex">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
            <Activity className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold">DermAI</span>
        </Link>
        <div>
          <h2 className="text-3xl font-bold leading-tight">
            Smarter Skin Insights.
            <br /> Responsible AI.
          </h2>
          <p className="mt-4 max-w-sm text-primary-100">
            An AI-assisted research platform for capturing, validating and analyzing
            skin images — with explainability and professional oversight.
          </p>
          <div className="mt-8 flex items-center gap-2 text-sm text-primary-100">
            <ShieldCheck className="h-4 w-4" /> Privacy-first & consent-driven
          </div>
        </div>
        <p className="text-xs text-primary-200">
          For research and educational use. Not a medical device.
        </p>
      </div>

      {/* Right form panel */}
      <div className="flex w-full flex-col items-center justify-center bg-cool-100 px-4 py-10 lg:w-1/2">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-6 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-700 text-white">
              <Activity className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold text-navy-900">DermAI</span>
          </Link>
          <div className="card p-7 animate-fade-in">
            <h1 className="text-xl font-bold text-navy-900">{title}</h1>
            <p className="mt-1 text-sm text-cool-500">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>
          {footer && <div className="mt-5 text-center text-sm text-cool-500">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
