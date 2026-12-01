'use client';

import { useMemo } from 'react';
import { computeWordDiff } from '@/lib/diff';

interface WordDiffProps {
  original: string;
  suggested: string;
  variant: 'original' | 'suggestion';
}

export function WordDiff({ original, suggested, variant }: WordDiffProps) {
  const parts = useMemo(
    () => computeWordDiff(original, suggested),
    [original, suggested]
  );

  if (variant === 'original') {
    return (
      <p className="text-[15px] leading-relaxed text-slate-800 whitespace-pre-wrap">
        {parts.map((part, idx) => {
          if (part.added) return null;
          if (part.removed) {
            return (
              <span
                key={idx}
                className="bg-rose-100/90 text-rose-900 line-through decoration-rose-400/80 rounded px-0.5"
              >
                {part.value}
              </span>
            );
          }
          return <span key={idx}>{part.value}</span>;
        })}
      </p>
    );
  }

  return (
    <p className="text-[15px] leading-relaxed text-slate-900 whitespace-pre-wrap">
      {parts.map((part, idx) => {
        if (part.removed) return null;
        if (part.added) {
          return (
            <span
              key={idx}
              className="bg-emerald-100/95 text-emerald-950 font-medium rounded px-0.5 underline decoration-emerald-400/70 decoration-2 underline-offset-2"
            >
              {part.value}
            </span>
          );
        }
        return <span key={idx}>{part.value}</span>;
      })}
    </p>
  );
}
