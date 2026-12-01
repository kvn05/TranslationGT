'use client';

import { useState } from 'react';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import type { TranslationPage } from '@/types/translation';

interface PageTabsBarProps {
  pages: TranslationPage[];
  activePageId: string;
  onSelectPage: (id: string) => void;
  onAddPage: () => void;
  onRenamePage: (id: string, title: string) => void;
  onDeletePage: (id: string) => void;
}

function getPageStatusDot(page: TranslationPage): {
  color: string;
  label: string;
} {
  if (page.segments.length === 0) {
    return { color: 'bg-slate-300', label: 'Not reviewed yet' };
  }
  const pending = page.segments.filter(
    (s) => s.needs_improvement && s.decision === 'pending'
  ).length;
  if (pending > 0) {
    return { color: 'bg-amber-500', label: `${pending} pending suggestion(s)` };
  }
  return { color: 'bg-emerald-500', label: 'All suggestions reviewed' };
}

export function PageTabsBar({
  pages,
  activePageId,
  onSelectPage,
  onAddPage,
  onRenamePage,
  onDeletePage,
}: PageTabsBarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');

  const commitRename = (id: string) => {
    const trimmed = draftTitle.trim();
    if (trimmed) {
      onRenamePage(id, trimmed);
    }
    setEditingId(null);
  };

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      {pages.map((page) => {
        const isActive = page.id === activePageId;
        const status = getPageStatusDot(page);
        const isEditing = editingId === page.id;

        return (
          <div
            key={page.id}
            className={`group flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm transition-all shrink-0 ${
              isActive
                ? 'border-slate-900 bg-white text-slate-900 shadow-xs'
                : 'border-slate-200/80 bg-white/60 text-slate-600 hover:bg-white hover:text-slate-900'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${status.color}`}
              title={status.label}
            />

            {isEditing ? (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={draftTitle}
                  autoFocus
                  onChange={(e) => setDraftTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitRename(page.id);
                    if (e.key === 'Escape') setEditingId(null);
                  }}
                  onBlur={() => commitRename(page.id)}
                  className="w-36 rounded border border-slate-300 px-1.5 py-0.5 text-xs text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => commitRename(page.id)}
                  className="text-emerald-600 hover:text-emerald-700"
                  aria-label="Save page name"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onSelectPage(page.id)}
                onDoubleClick={() => {
                  setEditingId(page.id);
                  setDraftTitle(page.title);
                }}
                className="font-medium truncate max-w-[180px] text-left"
              >
                {page.title}
              </button>
            )}

            {!isEditing && (
              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(page.id);
                    setDraftTitle(page.title);
                  }}
                  className="p-0.5 text-slate-400 hover:text-slate-700 rounded"
                  title="Rename page"
                  aria-label={`Rename ${page.title}`}
                >
                  <Pencil className="w-3 h-3" />
                </button>
                {pages.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeletePage(page.id)}
                    className="p-0.5 text-slate-400 hover:text-rose-600 rounded"
                    title="Delete page"
                    aria-label={`Delete ${page.title}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}

      <button
        type="button"
        onClick={onAddPage}
        className="flex items-center gap-1.5 rounded-xl border border-dashed border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 hover:border-slate-500 hover:text-slate-900 hover:bg-white transition-colors shrink-0"
      >
        <Plus className="w-3.5 h-3.5" />
        Add Page
      </button>
    </div>
  );
}
