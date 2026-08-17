import { PageHeader } from '@/components/PageHeader';

export const dynamic = 'force-dynamic';

export default function TasksPage() {
  return (
    <div>
      <PageHeader eyebrow="scheduled" title="Tasks" />
      <div className="mt-6 px-5">
        <p className="text-sm text-os-muted">Loading tasks...</p>
      </div>
    </div>
  );
}