import { PageHeader } from '@/components/PageHeader';

export const dynamic = 'force-dynamic';

export default function CronPage() {
  return (
    <div>
      <PageHeader eyebrow="scheduled jobs" title="Cron" />
      <div className="mt-6 px-5">
        <p className="text-sm text-os-muted">Loading cron jobs...</p>
      </div>
    </div>
  );
}