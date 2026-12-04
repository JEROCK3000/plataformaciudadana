import React from 'react';
import { getInventoryWorkspaceAction } from '@/lib/actions/inventory';
import InventoryKardexManager from '@/components/admin/erp/InventoryKardexManager';

export const dynamic = 'force-dynamic';

export default async function AdminBodegaPage() {
  const { items, movements, workOrders, vehicles, summary } = await getInventoryWorkspaceAction();

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <InventoryKardexManager
          items={items}
          movements={movements}
          workOrders={workOrders}
          vehicles={vehicles}
          summary={summary}
        />
      </div>
    </main>
  );
}
