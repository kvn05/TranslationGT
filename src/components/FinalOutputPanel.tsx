'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
} from 'lucide-react';
import {
  compileAllPages,
  downloadDocxFile,
  downloadTextFile,
  formatCompiledText,
} from '@/lib/export';
import type { TranslationPage } from '@/types/translation';

interface FinalOutputPanelProps {
  pages: TranslationPage[];
  onSelectPageForReview: (pageId: string) => void;
}

export function FinalOutputPanel({
  pages,
  onSelectPageForReview,
}: FinalOutputPanelProps) {
  const [includePageHeaders, setIncludePageHeaders] = useState(pages.length > 1);
  const [copied, setCopied] = useState(false);
  const [downloadingDocx, setDownloadingDocx] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const compiledPages = useMemo(() => compileAllPages(pages), [pages]);
  const fullText = useMemo(
    () => formatCompiledText(compiledPages, includePageHeaders),
    [compiledPages, includePageHeaders]
  );

  const totalPending = compiledPages.reduce(
    (sum, p) => sum + p.pendingSuggestionsCount,
    0
  );
  const wordCount = fullText.trim()
    ? fullText.trim().split(/\s+/).length
    : 0;

  const handleCopy = async () => {
    if (!fullText) return;
    await navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    if (!fullText) return;
    downloadTextFile(fullText, 'gujarati-reviewed-translation.txt');
  };

  const handleDownloadDocx = async () => {
    if (!fullText) return;
    setExportError(null);
    setDownloadingDocx(true);
    try {
      await downloadDocxFile(
        compiledPages,
        includePageHeaders,
        'gujarati-reviewed-translation.docx'
      );
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Failed to download .docx'
      );
    } finally {
      setDownloadingDocx(false);
    }
  };

  return (
    <div className="space-y-4">
      {totalPending > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm text-amber-900">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
            <span>
              <strong>{totalPending}</strong> suggestion(s) are still pending
              review (currently showing your original phrasing for those
              segments).
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {compiledPages
              .filter((p) => p.pendingSuggestionsCount > 0)
              .map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPageForReview(p.id)}
                  className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100/70 transition-colors"
                >
                  Review {p.title} ({p.pendingSuggestionsCount})
                </button>
              ))}
          </div>
        </div>
      )}

      {exportError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{exportError}</span>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 bg-slate-50/60">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Compiled Final Translation
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {compiledPages.filter((p) => p.content).length} page(s) ·{' '}
              {wordCount} words
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {pages.length > 1 && (
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer mr-2">
                <input
                  type="checkbox"
                  checked={includePageHeaders}
                  onChange={(e) => setIncludePageHeaders(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-slate-900"
                />
                Include page headers
              </label>
            )}

            <button
              type="button"
              onClick={handleCopy}
              disabled={!fullText}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy All
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadTxt}
              disabled={!fullText}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40 transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              Download .txt
            </button>

            <button
              type="button"
              onClick={handleDownloadDocx}
              disabled={!fullText || downloadingDocx}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-40 transition-colors"
            >
              {downloadingDocx ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              Download .docx
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          {fullText ? (
            <div className="max-w-3xl mx-auto space-y-6">
              {compiledPages
                .filter((p) => p.content.trim().length > 0)
                .map((page) => (
                  <div key={page.id} className="space-y-2">
                    {includePageHeaders && compiledPages.length > 1 && (
                      <div className="text-xs font-mono uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-1">
                        {page.title}
                      </div>
                    )}
                    <p className="text-[15.5px] leading-[1.85] text-slate-900 whitespace-pre-wrap">
                      {page.content}
                    </p>
                  </div>
                ))}
            </div>
          ) : (
            <p className="text-center text-sm text-slate-400 py-8">
              Nothing to compile yet. Add translated text in the Input tab to
              see your compiled output here.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
