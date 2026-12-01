import type {
  ReviewSegment,
  ReviewSettings,
  SegmentInput,
  SegmentationMode,
} from '@/types/translation';

/**
 * Splits text into non-empty paragraphs or sentences for aligned comparison.
 */
export function splitIntoUnits(text: string, mode: SegmentationMode): string[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  if (mode === 'paragraph') {
    const doubleNewlineParts = normalized
      .split(/\n\s*\n+/)
      .map((part) => part.trim())
      .filter(Boolean);

    if (doubleNewlineParts.length > 1) {
      return doubleNewlineParts;
    }

    // Fall back to single newline separation if user placed each block on its own line
    return normalized
      .split(/\n+/)
      .map((part) => part.trim())
      .filter(Boolean);
  }

  // Sentence segmentation: handles Gujarati danda (।), period, question mark, exclamation
  const sentences = normalized
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((part) => part.trim())
    .filter(Boolean);

  return sentences.length > 0 ? sentences : [normalized];
}

/**
 * Pairs Gujarati source segments with the user's translated segments in order.
 */
export function segmentPairedText(
  sourceText: string,
  userTranslation: string,
  mode: SegmentationMode,
  pageId = 'page'
): SegmentInput[] {
  const sourceUnits = splitIntoUnits(sourceText, mode);
  const translationUnits = splitIntoUnits(userTranslation, mode);
  const count = Math.max(sourceUnits.length, translationUnits.length);

  const paired: SegmentInput[] = [];
  for (let index = 0; index < count; index++) {
    const src = sourceUnits[index] ?? '';
    const tgt = translationUnits[index] ?? '';
    if (!src && !tgt) continue;
    paired.push({
      segment_id: `${pageId}-seg-${index + 1}`,
      original_gujarati: src,
      user_translation: tgt,
    });
  }

  return paired;
}

export function getEffectiveLanguage(settings: ReviewSettings): string {
  if (settings.targetLanguage === 'Custom') {
    return settings.customLanguage.trim() || 'English';
  }
  return settings.targetLanguage;
}

export function computeReviewFingerprint(
  sourceText: string,
  userTranslation: string,
  settings: ReviewSettings
): string {
  return JSON.stringify({
    s: sourceText.trim(),
    t: userTranslation.trim(),
    lang: getEffectiveLanguage(settings),
    tone: settings.tone,
    depth: settings.reviewDepth,
    seg: settings.segmentationMode,
  });
}

/**
 * Resolves the final approved text for an individual segment.
 */
export function getResolvedSegmentText(segment: ReviewSegment): string {
  if (segment.decision === 'edited' && segment.edited_translation !== undefined) {
    return segment.edited_translation;
  }
  if (segment.decision === 'accepted') {
    return segment.suggested_translation;
  }
  return segment.user_translation;
}
