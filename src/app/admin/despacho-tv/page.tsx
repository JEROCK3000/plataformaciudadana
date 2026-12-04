import React from 'react';
import { requireTenantAdmin } from '@/lib/auth/session';
import MayorLiveWall from '@/components/admin/gad/MayorLiveWall';

export const dynamic = 'force-dynamic';

export default async function AdminDespachoTvPage() {
  await requireTenantAdmin();
  return <MayorLiveWall />;
}
