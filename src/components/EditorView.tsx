'use client';

import { useRef, useState } from 'react';
import { AlertCircle, FileUp, Loader2 } from 'lucide-react';
import { extractTextFromUploadedFile } from '@/lib/file-import';
import { splitIntoUnits } from '@/lib/segmenter';
import type { SegmentationMode } from '@/types/translation';

interface EditorViewProps {
  sourceText: string;
  userTranslation: string;
  targetLanguageLabel: string;
  segmentationMode: SegmentationMode;
  onChangeSource: (value: string) => void;
  onChangeTranslation: (value: string) => void;
}

export function EditorView({
  sourceText,
  userTranslation,
  targetLanguageLabel,
  segmentationMode,
  onChangeSource,
  onChangeTranslation,
}: EditorViewProps) {
  const sourceFileRef = useRef<HTMLInputElement>(null);
  const translationFileRef = useRef<HTMLInputElement>(null);
  const [uploadingSide, setUploadingSide] = useState<'source' | 'translation' | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const sourceUnits = splitIntoUnits(sourceText, segmentationMode);
  const translationUnits = splitIntoUnits(userTranslation, segmentationMode);
  const countMismatch =
    sourceUnits.length > 0 &&
    translationUnits.length > 0 &&
    sourceUnits.length !== translationUnits.length;

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
    side: 'source' | 'translation'
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadError(null);
    setUploadingSide(side);
    try {
      const text = await extractTextFromUploadedFile(file);
      if (side === 'source') {
        onChangeSource(text);
      } else {
        onChangeTranslation(text);
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to import file.'
      );
    } finally {
      setUploadingSide(null);
    }
  };

  return (
    <div className="space-y-3">
      {uploadError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Original Gujarati */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/50">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Source Text
              </span>
              <span className="rounded-md bg-slate-200/70 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                Gujarati (ગુજરાતી)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-400">
                {sourceUnits.length}{' '}
                {segmentationMode === 'paragraph' ? 'para' : 'sent'}
              </span>
              <input
                ref={sourceFileRef}
                type="file"
                accept=".txt,.docx"
                className="hidden"
                onChange={(e) => handleFileChange(e, 'source')}
              />
              <button
                type="button"
                onClick={() => sourceFileRef.current?.click()}
                disabled={uploadingSide !== null}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-50 transition-colors"
                title="Import Gujarati .txt or .docx"
              >
                {uploadingSide === 'source' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileUp className="w-3.5 h-3.5" />
                )}
                Import .txt/.docx
              </button>
            </div>
          </div>

          <textarea
            lang="gu"
            value={sourceText}
            onChange={(e) => onChangeSource(e.target.value)}
            placeholder="અહીં મૂળ ગુજરાતી લખાણ પેસ્ટ કરો અથવા .txt / .docx ફાઇલ અપલોડ કરો..."
            rows={14}
            className="font-gujarati w-full flex-1 resize-y bg-white p-5 text-[16.5px] leading-[1.85] text-slate-900 placeholder:text-slate-400"
          />

          <div className="flex items-center justify-between px-4 py-2 border-t border-slate-100 text-[11px] text-slate-400 font-mono">
            <span>{sourceText.length} chars</span>
            <span>Separate paragraphs with a blank line for best alignment</span>
          </div>
        </section>

        {/* Right: User's Translation */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/50">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Your Translation
              </span>
              <span className="rounded-md bg-slate-900/5 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                {targetLanguageLabel}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-400">
                {translationUnits.length}{' '}
                {segmentationMode === 'paragraph' ? 'para' : 'sent'}
              </span>
              <input
                ref={translationFileRef}
                type="file"
                accept=".txt,.docx"
                className="hidden"
                onChange={(e) => handleFileChange(e, 'translation')}
              />
              <button
                type="button"
                onClick={() => translationFileRef.current?.click()}
                disabled={uploadingSide !== null}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-50 transition-colors"
                title="Import translation .txt or .docx"
              >
                {uploadingSide === 'translation' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileUp className="w-3.5 h-3.5" />
                )}
                Import .txt/.docx
              </button>
            </div>
          </div>

          <textarea
            value={userTranslation}
            onChange={(e) => onChangeTranslation(e.target.value)}
            placeholder={`Paste your ${targetLanguageLabel} translation here, matching paragraph breaks with the Gujarati source...`}
            rows={14}
            className="w-full flex-1 resize-y bg-white p-5 text-[15px] leading-[1.75] text-slate-900 placeholder:text-slate-400"
          />

          <div className="flex items-center justify-between px-4 py-2 border-t border-slate-100 text-[11px] text-slate-400 font-mono">
            <span>{userTranslation.length} chars</span>
            {countMismatch ? (
              <span className="text-amber-600 font-sans font-medium">
                Segment count differs ({sourceUnits.length} vs{' '}
                {translationUnits.length}) — align paragraphs for 1-to-1 review
              </span>
            ) : (
              <span>
                {Math.max(sourceUnits.length, translationUnits.length)} segment(s) ready
              </span>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
