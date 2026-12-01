'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCheck,
  Edit3,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { WordDiff } from '@/components/WordDiff';
import type { ReviewSegment, SegmentDecision } from '@/types/translation';

interface ReviewWorkspaceProps {
  pageTitle: string;
  segments: ReviewSegment[];
  isStale: boolean;
  reviewModeUsed?: 'gemini' | 'demo';
  onUpdateDecision: (
    segmentId: string,
    decision: SegmentDecision,
    editedText?: string
  ) => void;
  onAcceptAll: () => void;
  onRejectAll: () => void;
  onRerunReview: () => void;
  onBackToInput: () => void;
}

export function ReviewWorkspace({
  pageTitle,
  segments,
  isStale,
  reviewModeUsed,
  onUpdateDecision,
  onAcceptAll,
  onRejectAll,
  onRerunReview,
  onBackToInput,
}: ReviewWorkspaceProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'flagged'>('all');
  const [editingSegmentId, setEditingSegmentId] = useState<string | null>(null);
  const [draftEdit, setDraftEdit] = useState('');

  if (segments.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
          <Sparkles className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-slate-900">
            No review run on &ldquo;{pageTitle}&rdquo; yet
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Enter or upload your Gujarati source text and translation, then click{' '}
            <strong className="text-slate-800">Review Translation</strong> to
            generate structured segment suggestions.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToInput}
          className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors"
        >
          Go to Input &amp; Pages
        </button>
      </div>
    );
  }

  const flaggedSegments = segments.filter((s) => s.needs_improvement);
  const reviewedFlaggedCount = flaggedSegments.filter(
    (s) => s.decision !== 'pending'
  ).length;
  const totalFlagged = flaggedSegments.length;
  const progressPercent =
    totalFlagged === 0
      ? 100
      : Math.round((reviewedFlaggedCount / totalFlagged) * 100);

  const visibleSegments =
    filterMode === 'flagged' ? flaggedSegments : segments;

  return (
    <div className="space-y-4">
      {isStale && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm text-amber-900">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
            <span>
              The source text, translation, or review settings changed after this
              review was generated.
            </span>
          </div>
          <button
            type="button"
            onClick={onRerunReview}
            className="rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 transition-colors"
          >
            Re-run Review
          </button>
        </div>
      )}

      {/* Summary & Bulk Actions Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  {totalFlagged === 0
                    ? 'All segments look accurate'
                    : `${reviewedFlaggedCount} of ${totalFlagged} suggestions reviewed`}
                </h2>
                {reviewModeUsed === 'demo' && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                    Demo Mode
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {segments.length} total segment(s) ·{' '}
                {segments.length - totalFlagged} unchanged · {totalFlagged}{' '}
                suggested enhancement(s)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                  filterMode === 'all'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({segments.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('flagged')}
                className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${
                  filterMode === 'flagged'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Needs Review ({totalFlagged})
              </button>
            </div>

            {totalFlagged > 0 && (
              <>
                <button
                  type="button"
                  onClick={onRejectAll}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Keep All Original
                </button>
                <button
                  type="button"
                  onClick={onAcceptAll}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 transition-colors"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Accept All Suggestions
                </button>
              </>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Segment Comparison Cards */}
      <div className="space-y-3">
        {visibleSegments.map((segment, index) => {
          const isEditing = editingSegmentId === segment.segment_id;
          const isAccepted = segment.decision === 'accepted';
          const isRejected = segment.decision === 'rejected';
          const isEdited = segment.decision === 'edited';

          return (
            <article
              key={segment.segment_id}
              className={`rounded-2xl border bg-white transition-all overflow-hidden ${
                !segment.needs_improvement
                  ? 'border-slate-200/80'
                  : isAccepted
                    ? 'border-emerald-300/80 shadow-2xs'
                    : isEdited
                      ? 'border-blue-300/80 shadow-2xs'
                      : isRejected
                        ? 'border-slate-300'
                        : 'border-slate-200 shadow-2xs'
              }`}
            >
              {/* Segment Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 border-b border-slate-100 bg-slate-50/60">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-medium text-slate-500">
                    #{index + 1}
                  </span>
                  {segment.needs_improvement ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100/80 px-2.5 py-0.5 text-xs font-medium text-amber-900">
                      <Sparkles className="w-3 h-3 text-amber-600" />
                      {segment.reason}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                      <Check className="w-3 h-3" />
                      {segment.reason}
                    </span>
                  )}
                </div>

                {/* Status Badge */}
                {segment.needs_improvement && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                      isAccepted
                        ? 'bg-emerald-100 text-emerald-800'
                        : isEdited
                          ? 'bg-blue-100 text-blue-800'
                          : isRejected
                            ? 'bg-slate-200 text-slate-700'
                            : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {isAccepted
                      ? 'Accepted'
                      : isEdited
                        ? 'Edited Manually'
                        : isRejected
                          ? 'Kept Original'
                          : 'Pending Review'}
                  </span>
                )}
              </div>

              {/* Three-Column Comparison */}
              <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
                {/* 1. Original Gujarati */}
                <div className="p-5 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Original Gujarati
                  </div>
                  <p
                    lang="gu"
                    className="font-gujarati text-[16px] leading-[1.8] text-slate-800 whitespace-pre-wrap"
                  >
                    {segment.original_gujarati || (
                      <span className="italic text-slate-400 font-sans text-sm">
                        (No paired Gujarati text)
                      </span>
                    )}
                  </p>
                </div>

                {/* 2. User's Translation (with word diff) */}
                <div className="p-5 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Your Translation
                  </div>
                  {segment.needs_improvement ? (
                    <WordDiff
                      original={segment.user_translation}
                      suggested={segment.suggested_translation}
                      variant="original"
                    />
                  ) : (
                    <p className="text-[15px] leading-relaxed text-slate-700 whitespace-pre-wrap">
                      {segment.user_translation}
                    </p>
                  )}
                </div>

                {/* 3. AI Suggestion or Manual Edit */}
                <div className="p-5 space-y-2 bg-slate-50/30">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {isEdited
                      ? 'Your Manual Edit'
                      : segment.needs_improvement
                        ? 'AI Suggestion'
                        : 'Approved Text'}
                  </div>

                  {isEditing ? (
                    <div className="space-y-2">
                      <textarea
                        value={draftEdit}
                        onChange={(e) => setDraftEdit(e.target.value)}
                        rows={4}
                        className="w-full rounded-xl border border-slate-300 bg-white p-3 text-[15px] leading-relaxed text-slate-900 focus:border-slate-900"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateDecision(
                              segment.segment_id,
                              'edited',
                              draftEdit
                            );
                            setEditingSegmentId(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Save Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingSegmentId(null)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200/70"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : isEdited && segment.edited_translation !== undefined ? (
                    <p className="text-[15px] leading-relaxed text-blue-950 font-medium whitespace-pre-wrap">
                      {segment.edited_translation}
                    </p>
                  ) : segment.needs_improvement ? (
                    <WordDiff
                      original={segment.user_translation}
                      suggested={segment.suggested_translation}
                      variant="suggestion"
                    />
                  ) : (
                    <p className="text-[15px] leading-relaxed text-slate-600 whitespace-pre-wrap">
                      {segment.suggested_translation}
                    </p>
                  )}
                </div>
              </div>

              {/* Action Controls Footer */}
              {!isEditing && (
                <div className="flex flex-wrap items-center justify-end gap-2 px-5 py-3 border-t border-slate-100 bg-white">
                  {segment.needs_improvement && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDecision(segment.segment_id, 'accepted')
                        }
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                          isAccepted
                            ? 'bg-emerald-600 text-white'
                            : 'border border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        Accept
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDecision(segment.segment_id, 'rejected')
                        }
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                          isRejected
                            ? 'bg-slate-800 text-white'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <X className="w-3.5 h-3.5" />
                        Keep Original
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setEditingSegmentId(segment.segment_id);
                      setDraftEdit(
                        segment.decision === 'edited' &&
                          segment.edited_translation !== undefined
                          ? segment.edited_translation
                          : segment.needs_improvement
                            ? segment.suggested_translation
                            : segment.user_translation
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit Manually
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
