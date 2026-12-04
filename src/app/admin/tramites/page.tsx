import React from 'react';
import { getProceduresWorkspaceAction } from '@/lib/actions/procedures';
import ProceduresManager from '@/components/admin/gad/ProceduresManager';

export const dynamic = 'force-dynamic';

export default async function AdminTramitesPage() {
  const { procedures, catalog, directions, staff, parishes } = await getProceduresWorkspaceAction();

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <ProceduresManager
          initialProcedures={procedures}
          catalog={catalog}
          directions={directions}
          staff={staff}
          parishes={parishes}
        />
      </div>
    </main>
  );
}
