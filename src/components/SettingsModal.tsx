'use client';

import { useState } from 'react';
import { KeyRound, Sparkles, X, Eye, EyeOff } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiKey: string;
  useDemoMode: boolean;
  onSave: (apiKey: string, useDemoMode: boolean) => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  apiKey,
  useDemoMode,
  onSave,
}: SettingsModalProps) {
  const [draftKey, setDraftKey] = useState(apiKey);
  const [draftDemo, setDraftDemo] = useState(useDemoMode);
  const [showKey, setShowKey] = useState(false);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-settings-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-slate-700" />
            <h2
              id="ai-settings-title"
              className="text-base font-semibold text-slate-900"
            >
              AI Engine &amp; Demo Mode
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={draftDemo}
                onChange={(e) => setDraftDemo(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
              />
              <div>
                <div className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  Force Built-in Demo Mode
                </div>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Test the full review workflow offline without calling Gemini.
                  When no API key is configured on the server or below, Demo Mode
                  activates automatically.
                </p>
              </div>
            </label>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="gemini-api-key-input"
              className="block text-sm font-medium text-slate-800"
            >
              Gemini API Key{' '}
              <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <div className="relative">
              <input
                id="gemini-api-key-input"
                type={showKey ? 'text' : 'password'}
                value={draftKey}
                onChange={(e) => setDraftKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
              >
                {showKey ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Stored only in your browser&apos;s local storage and sent directly to
              this app&apos;s <code className="font-mono">/api/review</code> route.
              You can also set <code className="font-mono">GEMINI_API_KEY</code>{' '}
              in <code className="font-mono">.env.local</code>.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 px-6 py-4 bg-slate-50 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draftKey.trim(), draftDemo);
              onClose();
            }}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
          >
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
}
