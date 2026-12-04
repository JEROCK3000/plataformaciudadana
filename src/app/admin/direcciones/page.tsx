import React from 'react';
import { getDirectionsWithMetricsAction } from '@/lib/actions/directions';
import DirectionsManager from '@/components/admin/gad/DirectionsManager';

export const dynamic = 'force-dynamic';

export default async function AdminDireccionesPage() {
  const { directions, staff } = await getDirectionsWithMetricsAction();

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <DirectionsManager initialDirections={directions} staff={staff} />
      </div>
    </main>
  );
}
