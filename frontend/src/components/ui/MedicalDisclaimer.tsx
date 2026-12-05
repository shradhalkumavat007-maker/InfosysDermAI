import { Info } from 'lucide-react';

interface MedicalDisclaimerProps {
  variant?: 'inline' | 'banner';
}

export function MedicalDisclaimer({ variant = 'inline' }: MedicalDisclaimerProps) {
  const text =
    'DermAI provides AI-assisted research information and is not a standalone medical diagnosis. Results require appropriate professional interpretation.';

  if (variant === 'banner') {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
        <Info className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
        <p className="text-sm text-amber-800">{text}</p>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2.5 rounded-lg bg-cool-100 px-3 py-2.5">
      <Info className="h-4 w-4 shrink-0 text-cool-500 mt-0.5" />
      <p className="text-xs leading-relaxed text-cool-600">{text}</p>
    </div>
  );
}
