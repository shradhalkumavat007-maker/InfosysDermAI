import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: 'primary' | 'mint' | 'amber' | 'sky' | 'rose';
  hint?: string;
}

const toneStyles: Record<
  NonNullable<StatCardProps['tone']>,
  { bg: string; text: string }
> = {
  primary: { bg: 'bg-primary-50', text: 'text-primary-700' },
  mint: { bg: 'bg-mint-50', text: 'text-mint-700' },
  amber: { bg: 'bg-amber-50', text: 'text-amber-700' },
  sky: { bg: 'bg-sky-50', text: 'text-sky-700' },
  rose: { bg: 'bg-rose-50', text: 'text-rose-700' },
};

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'primary',
  hint,
}: StatCardProps) {
  const styles = toneStyles[tone];
  return (
    <div className="card p-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-cool-500">{label}</p>
          <p className="mt-1 text-2xl font-bold text-navy-900">{value}</p>
          {hint && <p className="mt-1 text-xs text-cool-400">{hint}</p>}
        </div>
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${styles.bg} ${styles.text}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
