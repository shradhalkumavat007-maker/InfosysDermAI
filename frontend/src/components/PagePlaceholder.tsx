import type { LucideIcon } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { MedicalDisclaimer } from '@/components/ui/MedicalDisclaimer';

interface PagePlaceholderProps {
  title: string;
  description: string;
  icon: LucideIcon;
  bulletPoints?: string[];
}

/**
 * Placeholder for pages that are scaffolded in Step 1 (layout & navigation)
 * but will be fully implemented in later steps. Keeps routing working end-to-end.
 */
export function PagePlaceholder({ title, description, icon: Icon, bulletPoints }: PagePlaceholderProps) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <Card>
        <div className="flex flex-col items-center py-10 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-700">
            <Icon className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-navy-900">{title}</h2>
          <p className="mt-1.5 max-w-md text-sm text-cool-500">{description}</p>
          {bulletPoints && bulletPoints.length > 0 && (
            <ul className="mt-6 space-y-2 text-left text-sm text-cool-600">
              {bulletPoints.map((p) => (
                <li key={p} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary-400" />
                  {p}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-6 rounded-lg bg-cool-100 px-3 py-1.5 text-xs font-medium text-cool-500">
            Scaffolded in Step 1 · fully implemented in a later step
          </p>
        </div>
      </Card>
      <div className="mt-6">
        <MedicalDisclaimer />
      </div>
    </>
  );
}
