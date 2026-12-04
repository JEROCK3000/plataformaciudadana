import React from 'react';
import { getFleetWorkspaceAction } from '@/lib/actions/fleet';
import FleetFuelManager from '@/components/admin/erp/FleetFuelManager';

export const dynamic = 'force-dynamic';

export default async function AdminFlotaPage() {
  const { vehicles, dispatches, mobilizations, directions, workOrders, summary } =
    await getFleetWorkspaceAction();

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <FleetFuelManager
          vehicles={vehicles}
          dispatches={dispatches}
          mobilizations={mobilizations}
          directions={directions}
          workOrders={workOrders}
          summary={summary}
        />
      </div>
    </main>
  );
}
