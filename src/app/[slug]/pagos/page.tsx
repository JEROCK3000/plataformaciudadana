import React from 'react';
import { prisma } from '@/lib/db/prisma';
import { notFound } from 'next/navigation';
import OnlinePaymentsPortal from '@/components/portal/OnlinePaymentsPortal';

export const dynamic = 'force-dynamic';

export default async function PublicPaymentsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const tenant = await prisma.tenant.findUnique({
    where: { slug },
    select: { slug: true, name: true, canton: true, isActive: true },
  });

  if (!tenant || !tenant.isActive) {
    notFound();
  }

  return (
    <OnlinePaymentsPortal
      tenantSlug={tenant.slug}
      tenantName={tenant.name}
      canton={tenant.canton}
    />
  );
}
