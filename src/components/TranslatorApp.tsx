'use client';

import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  FilePlus2,
  Layers,
  Loader2,
  Settings2,
  Sparkles,
} from 'lucide-react';
import { EditorView } from '@/components/EditorView';
import { FinalOutputPanel } from '@/components/FinalOutputPanel';
import { PageTabsBar } from '@/components/PageTabsBar';
import { ReviewWorkspace } from '@/components/ReviewWorkspace';
import { SettingsModal } from '@/components/SettingsModal';
import {
  computeReviewFingerprint,
  getEffectiveLanguage,
  segmentPairedText,
} from '@/lib/segmenter';
import {
  createBlankWorkspace,
  createInitialWorkspace,
  getApiKeyServerSnapshot,
  getApiKeySnapshot,
  getWorkspaceServerSnapshot,
  getWorkspaceSnapshot,
  setStoredApiKey,
  subscribeWorkspace,
  updateWorkspace,
} from '@/lib/storage';
import type {
  ReviewApiResponse,
  ReviewDepth,
  ReviewSegment,
  ReviewSettings,
  SegmentDecision,
  SegmentationMode,
  TargetLanguageOption,
  ToneOption,
  TranslationPage,
} from '@/types/translation';

type WorkspaceTab = 'input' | 'review' | 'output';

const TONE_OPTIONS: ToneOption[] = [
  'Natural/Conversational',
  'Formal/Professional',
  'Literary',
  'Simple',
];

export function TranslatorApp() {
  const workspace = useSyncExternalStore(
    subscribeWorkspace,
    getWorkspaceSnapshot,
    getWorkspaceServerSnapshot
  );
  const apiKey = useSyncExternalStore(
    subscribeWorkspace,
    getApiKeySnapshot,
    getApiKeyServerSnapshot
  );

  const { pages, activePageId, settings } = workspace;

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('input');
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const activePage = useMemo(
    () => pages.find((p) => p.id === activePageId) ?? pages[0],
    [pages, activePageId]
  );

  const effectiveLanguage = getEffectiveLanguage(settings);

  const activePageIsStale = useMemo(() => {
    if (!activePage || activePage.segments.length === 0) return false;
    const currentFp = computeReviewFingerprint(
      activePage.sourceText,
      activePage.userTranslation,
      settings
    );
    return activePage.reviewFingerprint !== currentFp;
  }, [activePage, settings]);

  const updateSettings = useCallback(
    (updater: (prev: ReviewSettings) => ReviewSettings) => {
      updateWorkspace((curr) => ({
        ...curr,
        settings: updater(curr.settings),
      }));
    },
    []
  );

  const updateActivePage = useCallback(
    (updater: (page: TranslationPage) => TranslationPage) => {
      updateWorkspace((curr) => ({
        ...curr,
        pages: curr.pages.map((page) =>
          page.id === activePage.id ? updater(page) : page
        ),
      }));
    },
    [activePage.id]
  );

  const handleSelectPage = (id: string) => {
    updateWorkspace((curr) => ({ ...curr, activePageId: id }));
  };

  const handleAddPage = () => {
    updateWorkspace((curr) => {
      const newPage: TranslationPage = {
        id: `page-${Date.now()}`,
        title: `Page ${curr.pages.length + 1}`,
        sourceText: '',
        userTranslation: '',
        segments: [],
      };
      return {
        ...curr,
        pages: [...curr.pages, newPage],
        activePageId: newPage.id,
      };
    });
    setActiveTab('input');
  };

  const handleRenamePage = (id: string, title: string) => {
    updateWorkspace((curr) => ({
      ...curr,
      pages: curr.pages.map((page) =>
        page.id === id ? { ...page, title } : page
      ),
    }));
  };

  const handleDeletePage = (id: string) => {
    updateWorkspace((curr) => {
      if (curr.pages.length <= 1) return curr;
      const remaining = curr.pages.filter((p) => p.id !== id);
      return {
        ...curr,
        pages: remaining,
        activePageId:
          curr.activePageId === id ? remaining[0].id : curr.activePageId,
      };
    });
  };

  const reviewSinglePage = async (
    targetPage: TranslationPage
  ): Promise<TranslationPage | null> => {
    const segments = segmentPairedText(
      targetPage.sourceText,
      targetPage.userTranslation,
      settings.segmentationMode,
      targetPage.id
    );

    if (segments.length === 0) {
      return null;
    }

    const response = await fetch('/api/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        segments,
        targetLanguage: effectiveLanguage,
        tone: settings.tone,
        reviewDepth: settings.reviewDepth,
        apiKey: apiKey || undefined,
        forceDemo: settings.useDemoMode,
      }),
    });

    const data = (await response.json()) as ReviewApiResponse & {
      error?: string;
    };

    if (!response.ok) {
      throw new Error(data.error || 'Failed to analyze translation.');
    }

    if (data.notice) {
      setReviewNotice(data.notice);
    }

    const reviewedSegments: ReviewSegment[] = data.segments.map((item) => ({
      ...item,
      decision: item.needs_improvement ? 'pending' : 'accepted',
    }));

    return {
      ...targetPage,
      segments: reviewedSegments,
      lastReviewedAt: new Date().toISOString(),
      reviewModeUsed: data.mode,
      reviewFingerprint: computeReviewFingerprint(
        targetPage.sourceText,
        targetPage.userTranslation,
        settings
      ),
    };
  };

  const handleRunReview = async (scope: 'current' | 'all') => {
    setReviewError(null);
    setReviewNotice(null);

    const targetPages =
      scope === 'all'
        ? pages.filter(
            (p) =>
              p.sourceText.trim().length > 0 ||
              p.userTranslation.trim().length > 0
          )
        : [activePage];

    if (
      targetPages.length === 0 ||
      (scope === 'current' &&
        !activePage.sourceText.trim() &&
        !activePage.userTranslation.trim())
    ) {
      setReviewError(
        'Please enter Gujarati source text and your translation before running the review.'
      );
      return;
    }

    setIsReviewing(true);
    try {
      const updatedMap = new Map<string, TranslationPage>();
      for (const page of targetPages) {
        const reviewed = await reviewSinglePage(page);
        if (reviewed) {
          updatedMap.set(page.id, reviewed);
        }
      }

      updateWorkspace((curr) => ({
        ...curr,
        pages: curr.pages.map((p) => updatedMap.get(p.id) ?? p),
      }));
      setActiveTab('review');
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : 'Unable to review translation.'
      );
    } finally {
      setIsReviewing(false);
    }
  };

  const handleUpdateDecision = (
    segmentId: string,
    decision: SegmentDecision,
    editedText?: string
  ) => {
    updateActivePage((page) => ({
      ...page,
      segments: page.segments.map((seg) =>
        seg.segment_id === segmentId
          ? {
              ...seg,
              decision,
              edited_translation:
                decision === 'edited' ? editedText : seg.edited_translation,
            }
          : seg
      ),
    }));
  };

  const handleBulkDecision = (decision: 'accepted' | 'rejected') => {
    updateActivePage((page) => ({
      ...page,
      segments: page.segments.map((seg) =>
        seg.needs_improvement ? { ...seg, decision } : seg
      ),
    }));
  };

  const handleLoadSample = () => {
    updateWorkspace(() => createInitialWorkspace());
    setReviewError(null);
    setReviewNotice(null);
    setActiveTab('input');
  };

  const handleNewBlankProject = () => {
    updateWorkspace(() => createBlankWorkspace());
    setReviewError(null);
    setReviewNotice(null);
    setActiveTab('input');
  };

  const totalPendingAllPages = useMemo(
    () =>
      pages.reduce(
        (sum, page) =>
          sum +
          page.segments.filter(
            (s) => s.needs_improvement && s.decision === 'pending'
          ).length,
        0
      ),
    [pages]
  );

  return (
    <div className="min-h-screen flex flex-col">
      {/* Minimal Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white font-gujarati text-lg font-semibold">
              અ
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-semibold tracking-tight text-slate-900">
                  Anuvad Review
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  Saved locally
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Gujarati Translation Reviewer &amp; Enhancer
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Load Sample
            </button>
            <button
              type="button"
              onClick={handleNewBlankProject}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              New Blank
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>
                {settings.useDemoMode || !apiKey
                  ? 'AI: Demo / Key'
                  : 'AI: Gemini Key Set'}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        {/* Workflow Step Switcher + Review Settings Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
            {/* Step Tabs */}
            <nav
              aria-label="Workflow steps"
              className="inline-flex rounded-xl bg-slate-100/90 p-1 text-xs font-medium"
            >
              <button
                type="button"
                onClick={() => setActiveTab('input')}
                className={`rounded-lg px-3.5 py-1.5 transition-all ${
                  activeTab === 'input'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                1. Input &amp; Pages
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('review')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 transition-all ${
                  activeTab === 'review'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>2. Review Workspace</span>
                {totalPendingAllPages > 0 && (
                  <span className="rounded-full bg-amber-500/15 px-1.5 py-0.2 text-[10px] font-semibold text-amber-800">
                    {totalPendingAllPages}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('output')}
                className={`rounded-lg px-3.5 py-1.5 transition-all ${
                  activeTab === 'output'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                3. Final Output &amp; Export
              </button>
            </nav>

            {/* Primary Review Trigger */}
            <div className="flex flex-wrap items-center gap-2">
              {pages.length > 1 && (
                <button
                  type="button"
                  disabled={isReviewing}
                  onClick={() => handleRunReview('all')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition-colors"
                >
                  <Layers className="w-3.5 h-3.5" />
                  Review All Pages
                </button>
              )}
              <button
                type="button"
                disabled={isReviewing}
                onClick={() => handleRunReview('current')}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors shadow-2xs"
              >
                {isReviewing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Analyzing Translation...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Review Translation
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Translation Review Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {/* Target Language */}
            <div className="space-y-1">
              <label
                htmlFor="target-lang-select"
                className="block font-medium text-slate-500"
              >
                Target Language
              </label>
              <div className="flex gap-1.5">
                <select
                  id="target-lang-select"
                  value={settings.targetLanguage}
                  onChange={(e) =>
                    updateSettings((prev) => ({
                      ...prev,
                      targetLanguage: e.target.value as TargetLanguageOption,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs font-medium text-slate-900 focus:border-slate-900"
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Custom">Custom Language...</option>
                </select>
                {settings.targetLanguage === 'Custom' && (
                  <input
                    type="text"
                    value={settings.customLanguage}
                    onChange={(e) =>
                      updateSettings((prev) => ({
                        ...prev,
                        customLanguage: e.target.value,
                      }))
                    }
                    placeholder="e.g. Marathi"
                    className="w-32 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-slate-900"
                  />
                )}
              </div>
            </div>

            {/* Tone */}
            <div className="space-y-1">
              <label
                htmlFor="tone-select"
                className="block font-medium text-slate-500"
              >
                Tone
              </label>
              <select
                id="tone-select"
                value={settings.tone}
                onChange={(e) =>
                  updateSettings((prev) => ({
                    ...prev,
                    tone: e.target.value as ToneOption,
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs font-medium text-slate-900 focus:border-slate-900"
              >
                {TONE_OPTIONS.map((tone) => (
                  <option key={tone} value={tone}>
                    {tone}
                  </option>
                ))}
              </select>
            </div>

            {/* Review Depth */}
            <div className="space-y-1">
              <span className="block font-medium text-slate-500">
                Review Depth
              </span>
              <div className="grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-50/70 p-0.5">
                {(['light', 'deep'] as ReviewDepth[]).map((depth) => (
                  <button
                    key={depth}
                    type="button"
                    onClick={() =>
                      updateSettings((prev) => ({ ...prev, reviewDepth: depth }))
                    }
                    className={`rounded-lg py-1.5 font-medium transition-colors ${
                      settings.reviewDepth === depth
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {depth === 'light' ? 'Light Fix' : 'Deep Polish'}
                  </button>
                ))}
              </div>
            </div>

            {/* Segmentation Mode */}
            <div className="space-y-1">
              <span className="block font-medium text-slate-500">
                Segment By
              </span>
              <div className="grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-50/70 p-0.5">
                {(['paragraph', 'sentence'] as SegmentationMode[]).map(
                  (mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() =>
                        updateSettings((prev) => ({
                          ...prev,
                          segmentationMode: mode,
                        }))
                      }
                      className={`rounded-lg py-1.5 font-medium capitalize transition-colors ${
                        settings.segmentationMode === mode
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {mode}
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Status / Notice Banners */}
        {reviewError && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{reviewError}</span>
            </div>
            <button
              type="button"
              onClick={() => setReviewError(null)}
              className="text-xs font-medium underline hover:no-underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {reviewNotice && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>{reviewNotice}</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="font-medium text-slate-900 underline hover:no-underline"
              >
                Configure API Key
              </button>
              <button
                type="button"
                onClick={() => setReviewNotice(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Multi-page Tabs (shown in Input & Review views) */}
        {activeTab !== 'output' && (
          <PageTabsBar
            pages={pages}
            activePageId={activePage.id}
            onSelectPage={handleSelectPage}
            onAddPage={handleAddPage}
            onRenamePage={handleRenamePage}
            onDeletePage={handleDeletePage}
          />
        )}

        {/* Main Active View */}
        {activeTab === 'input' && (
          <EditorView
            sourceText={activePage.sourceText}
            userTranslation={activePage.userTranslation}
            targetLanguageLabel={effectiveLanguage}
            segmentationMode={settings.segmentationMode}
            onChangeSource={(value) =>
              updateActivePage((page) => ({ ...page, sourceText: value }))
            }
            onChangeTranslation={(value) =>
              updateActivePage((page) => ({ ...page, userTranslation: value }))
            }
          />
        )}

        {activeTab === 'review' && (
          <ReviewWorkspace
            pageTitle={activePage.title}
            segments={activePage.segments}
            isStale={activePageIsStale}
            reviewModeUsed={activePage.reviewModeUsed}
            onUpdateDecision={handleUpdateDecision}
            onAcceptAll={() => handleBulkDecision('accepted')}
            onRejectAll={() => handleBulkDecision('rejected')}
            onRerunReview={() => handleRunReview('current')}
            onBackToInput={() => setActiveTab('input')}
          />
        )}

        {activeTab === 'output' && (
          <FinalOutputPanel
            pages={pages}
            onSelectPageForReview={(pageId) => {
              handleSelectPage(pageId);
              setActiveTab('review');
            }}
          />
        )}
      </main>

      <SettingsModal
        key={`${settingsOpen}-${apiKey}-${settings.useDemoMode}`}
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        apiKey={apiKey}
        useDemoMode={settings.useDemoMode}
        onSave={(nextKey, nextDemo) => {
          setStoredApiKey(nextKey);
          updateSettings((prev) => ({ ...prev, useDemoMode: nextDemo }));
        }}
      />
    </div>
  );
}
