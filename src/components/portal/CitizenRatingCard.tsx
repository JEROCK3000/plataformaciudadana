'use client';

import React, { useState, useTransition } from 'react';
import { Star, CheckCircle2 } from 'lucide-react';
import { submitCitizenRatingAction } from '@/lib/actions/citizen-feedback';

export default function CitizenRatingCard({
  reportId,
  initialRating,
  initialFeedback,
}: {
  reportId: string;
  initialRating: number | null;
  initialFeedback: string | null;
}) {
  const [rating, setRating] = useState<number>(initialRating || 0);
  const [hover, setHover] = useState<number>(0);
  const [feedback, setFeedback] = useState<string>(initialFeedback || '');
  const [saved, setSaved] = useState<boolean>(Boolean(initialRating));
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1) {
      setError('Por favor selecciona una calificación de 1 a 5 estrellas.');
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await submitCitizenRatingAction({ reportId, rating, feedback });
      if (!res.success) {
        setError(res.error || 'Error al enviar calificación');
        return;
      }
      setSaved(true);
    });
  };

  return (
    <div className="bg-white dark:bg-gray-800 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-6 shadow-sm space-y-4">
      <div>
        <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
          Encuesta de Satisfacción Ciudadana
        </h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          Tu calificación mide directamente la eficiencia de la dirección municipal y del funcionario responsable.
        </p>
      </div>

      {saved ? (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-3 text-sm text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <div>
            <strong>¡Gracias por evaluar la gestión municipal!</strong> Calificación registrada:{' '}
            <strong>{rating}/5 estrellas</strong>.
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          {error && <div className="text-xs text-red-600 dark:text-red-400">{error}</div>}
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onMouseEnter={() => setHover(star)}
                onMouseLeave={() => setHover(0)}
                onClick={() => setRating(star)}
                className="p-1 cursor-pointer transition-transform hover:scale-110"
                aria-label={`${star} estrellas`}
              >
                <Star
                  className={`w-8 h-8 ${
                    (hover || rating) >= star
                      ? 'text-amber-400 fill-amber-400'
                      : 'text-gray-300 dark:text-gray-600'
                  }`}
                />
              </button>
            ))}
            {rating > 0 && (
              <span className="text-xs font-bold text-amber-600 dark:text-amber-400 ml-2">
                {rating}/5
              </span>
            )}
          </div>

          <textarea
            rows={2}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Cuéntanos brevemente si la solución fue oportuna y satisfactoria (opcional)..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-sm text-gray-900 dark:text-white"
          />

          <button
            type="submit"
            disabled={isPending}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
          >
            {isPending ? 'Enviando...' : 'Enviar Calificación'}
          </button>
        </form>
      )}
    </div>
  );
}
