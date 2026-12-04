'use server';

import { prisma } from '@/lib/db/prisma';
import { revalidatePath } from 'next/cache';
import { writeLog } from '@/lib/logs';
import { z } from 'zod';

const ratingSchema = z.object({
  reportId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  feedback: z.string().max(1000).optional().nullable(),
});

export async function submitCitizenRatingAction(raw: z.input<typeof ratingSchema>) {
  try {
    const data = ratingSchema.parse(raw);

    const report = await prisma.report.findUnique({
      where: { id: data.reportId },
      select: { id: true, tenantId: true, ticketCode: true, status: true },
    });

    if (!report) return { success: false, error: 'Reporte no encontrado.' };

    await prisma.report.update({
      where: { id: report.id },
      data: {
        citizenRating: data.rating,
        citizenFeedback: data.feedback || null,
      },
    });

    writeLog(
      'INFO',
      report.tenantId,
      'citizen',
      `Encuesta de satisfacción registrada en ${report.ticketCode || report.id}: ${data.rating}/5 estrellas`
    );

    revalidatePath(`/report/${report.id}`);
    revalidatePath('/admin/eficiencia');
    return { success: true };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al registrar calificación',
    };
  }
}
