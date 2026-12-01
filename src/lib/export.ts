import { getResolvedSegmentText } from '@/lib/segmenter';
import type { TranslationPage } from '@/types/translation';

export interface CompiledPageOutput {
  id: string;
  title: string;
  content: string;
  hasReview: boolean;
  pendingSuggestionsCount: number;
}

export function compilePageText(page: TranslationPage): string {
  if (page.segments.length > 0) {
    return page.segments
      .map((seg) => getResolvedSegmentText(seg).trim())
      .filter(Boolean)
      .join('\n\n');
  }
  return page.userTranslation.trim();
}

export function compileAllPages(pages: TranslationPage[]): CompiledPageOutput[] {
  return pages.map((page) => {
    const pendingSuggestionsCount = page.segments.filter(
      (s) => s.needs_improvement && s.decision === 'pending'
    ).length;

    return {
      id: page.id,
      title: page.title,
      content: compilePageText(page),
      hasReview: page.segments.length > 0,
      pendingSuggestionsCount,
    };
  });
}

export function formatCompiledText(
  compiledPages: CompiledPageOutput[],
  includePageHeaders: boolean
): string {
  const nonEmpty = compiledPages.filter((p) => p.content.trim().length > 0);
  if (nonEmpty.length === 0) return '';

  if (!includePageHeaders || nonEmpty.length === 1) {
    return nonEmpty.map((p) => p.content).join('\n\n');
  }

  return nonEmpty
    .map((p) => `--- ${p.title} ---\n\n${p.content}`)
    .join('\n\n\n');
}

export function downloadTextFile(text: string, filename: string): void {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  triggerBlobDownload(blob, filename);
}

export async function downloadDocxFile(
  compiledPages: CompiledPageOutput[],
  includePageHeaders: boolean,
  filename: string
): Promise<void> {
  const response = await fetch('/api/export-docx', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Reviewed Translation',
      includePageHeaders,
      pages: compiledPages.map((p) => ({
        title: p.title,
        content: p.content,
      })),
    }),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to generate .docx file.');
  }

  const blob = await response.blob();
  triggerBlobDownload(blob, filename);
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
