import { SAMPLE_PAGES } from '@/lib/demo-reviewer';
import type { ReviewSettings, TranslationPage } from '@/types/translation';

const STORAGE_KEY = 'gujarati-translation-reviewer:v1';
const API_KEY_STORAGE_KEY = 'gujarati-translation-reviewer:gemini-key';

export interface PersistedWorkspace {
  pages: TranslationPage[];
  activePageId: string;
  settings: ReviewSettings;
  savedAt?: string;
}

export const DEFAULT_SETTINGS: ReviewSettings = {
  targetLanguage: 'English',
  customLanguage: '',
  tone: 'Natural/Conversational',
  reviewDepth: 'light',
  segmentationMode: 'paragraph',
  useDemoMode: false,
};

export const INITIAL_WORKSPACE: PersistedWorkspace = {
  pages: SAMPLE_PAGES.map((p) => ({ ...p, segments: [] })),
  activePageId: SAMPLE_PAGES[0].id,
  settings: { ...DEFAULT_SETTINGS },
};

export function createInitialWorkspace(): PersistedWorkspace {
  return {
    pages: SAMPLE_PAGES.map((p) => ({ ...p, segments: [] })),
    activePageId: SAMPLE_PAGES[0].id,
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function createBlankWorkspace(): PersistedWorkspace {
  const firstPage: TranslationPage = {
    id: `page-${Date.now()}`,
    title: 'Page 1',
    sourceText: '',
    userTranslation: '',
    segments: [],
  };
  return {
    pages: [firstPage],
    activePageId: firstPage.id,
    settings: { ...DEFAULT_SETTINGS },
  };
}

let cachedWorkspace: PersistedWorkspace | null = null;
let cachedApiKey: string | null = null;
const listeners = new Set<() => void>();

function notifyListeners(): void {
  listeners.forEach((listener) => listener());
}

export function subscribeWorkspace(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getWorkspaceServerSnapshot(): PersistedWorkspace {
  return INITIAL_WORKSPACE;
}

export function getWorkspaceSnapshot(): PersistedWorkspace {
  if (typeof window === 'undefined') return INITIAL_WORKSPACE;
  if (cachedWorkspace) return cachedWorkspace;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedWorkspace = INITIAL_WORKSPACE;
      return cachedWorkspace;
    }

    const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
    if (!Array.isArray(parsed.pages) || parsed.pages.length === 0) {
      cachedWorkspace = INITIAL_WORKSPACE;
      return cachedWorkspace;
    }

    const activePageExists = parsed.pages.some(
      (p) => p.id === parsed.activePageId
    );

    cachedWorkspace = {
      pages: parsed.pages,
      activePageId: activePageExists
        ? (parsed.activePageId as string)
        : parsed.pages[0].id,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
      savedAt: parsed.savedAt,
    };
    return cachedWorkspace;
  } catch {
    cachedWorkspace = INITIAL_WORKSPACE;
    return cachedWorkspace;
  }
}

export function updateWorkspace(
  updater: (current: PersistedWorkspace) => PersistedWorkspace
): void {
  const current = getWorkspaceSnapshot();
  const next = {
    ...updater(current),
    savedAt: new Date().toISOString(),
  };
  cachedWorkspace = next;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors gracefully
    }
  }
  notifyListeners();
}

export function getApiKeyServerSnapshot(): string {
  return '';
}

export function getApiKeySnapshot(): string {
  if (typeof window === 'undefined') return '';
  if (cachedApiKey !== null) return cachedApiKey;
  try {
    cachedApiKey = window.localStorage.getItem(API_KEY_STORAGE_KEY) ?? '';
  } catch {
    cachedApiKey = '';
  }
  return cachedApiKey;
}

export function setStoredApiKey(key: string): void {
  const trimmed = key.trim();
  cachedApiKey = trimmed;
  if (typeof window !== 'undefined') {
    try {
      if (trimmed) {
        window.localStorage.setItem(API_KEY_STORAGE_KEY, trimmed);
      } else {
        window.localStorage.removeItem(API_KEY_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }
  notifyListeners();
}
