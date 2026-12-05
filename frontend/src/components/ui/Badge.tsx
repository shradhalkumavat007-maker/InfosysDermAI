import type { ReactNode } from 'react';

type Tone =
  | 'neutral'
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'mint';

interface BadgeProps {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}

const toneClasses: Record<Tone, string> = {
  neutral: 'bg-cool-100 text-cool-700',
  primary: 'bg-primary-100 text-primary-800',
  success: 'bg-green-100 text-green-800',
  warning: 'bg-amber-100 text-amber-800',
  danger: 'bg-red-100 text-red-700',
  info: 'bg-sky-100 text-sky-800',
  mint: 'bg-mint-100 text-mint-800',
};

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span className={`badge ${toneClasses[tone]} ${className}`}>{children}</span>
  );
}
