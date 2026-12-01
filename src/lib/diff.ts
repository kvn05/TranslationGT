import { diffWordsWithSpace, type Change } from 'diff';

export interface WordDiffPart {
  value: string;
  added?: boolean;
  removed?: boolean;
}

/**
 * Computes word-level diff tokens preserving whitespace for side-by-side rendering.
 */
export function computeWordDiff(
  originalText: string,
  suggestedText: string
): WordDiffPart[] {
  if (originalText === suggestedText) {
    return [{ value: originalText }];
  }

  const changes: Change[] = diffWordsWithSpace(originalText, suggestedText);
  return changes.map((change) => ({
    value: change.value,
    added: change.added,
    removed: change.removed,
  }));
}
