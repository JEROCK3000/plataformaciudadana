import React from 'react';
import { getInstitutionalEfficiencyAction } from '@/lib/actions/efficiency';
import EfficiencyDashboard from '@/components/admin/gad/EfficiencyDashboard';

export const dynamic = 'force-dynamic';

export default async function AdminEficienciaPage() {
  const data = await getInstitutionalEfficiencyAction();

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <EfficiencyDashboard
          summary={data.summary}
          directionMetrics={data.directionMetrics}
          officialMetrics={data.officialMetrics}
        />
      </div>
    </main>
  );
}
