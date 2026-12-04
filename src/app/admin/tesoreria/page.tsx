import React from 'react';
import { getTreasuryWorkspaceAction } from '@/lib/actions/treasury';
import TreasuryManager from '@/components/admin/treasury/TreasuryManager';

export const dynamic = 'force-dynamic';

export default async function AdminTesoreriaPage() {
  const { obligations, transactions, tenantSlug, parishes, summary } =
    await getTreasuryWorkspaceAction();

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <TreasuryManager
          obligations={obligations}
          transactions={transactions}
          tenantSlug={tenantSlug}
          parishes={parishes}
          summary={summary}
        />
      </div>
    </main>
  );
}
