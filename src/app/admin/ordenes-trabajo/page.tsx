import React from 'react';
import { getWorkOrdersWorkspaceAction } from '@/lib/actions/work-orders';
import WorkOrdersManager from '@/components/admin/erp/WorkOrdersManager';

export const dynamic = 'force-dynamic';

export default async function AdminOrdenesTrabajoPage() {
  const { workOrders, directions, staff, openReports, parishes } =
    await getWorkOrdersWorkspaceAction();

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <WorkOrdersManager
          initialOrders={workOrders}
          directions={directions}
          staff={staff}
          openReports={openReports}
          parishes={parishes}
        />
      </div>
    </main>
  );
}
