import type {
  ReviewDepth,
  ReviewSegmentResult,
  SegmentInput,
  ToneOption,
  TranslationPage,
} from '@/types/translation';

export const SAMPLE_PAGES: TranslationPage[] = [
  {
    id: 'page-1',
    title: 'Page 1 — Morning Reflection',
    sourceText: `સવારના કુમળા તડકામાં ગામની શેરીઓ ધીમે ધીમે જાગતી હતી.

દાદા રોજની જેમ ઓટલા પર બેસીને ગરમ ચા પીતા હતા અને આવતા-જતા લોકો સાથે ખબરઅંતર પૂછતા હતા.

ખરેખર, આજના ઝડપી જીવનમાં આવી નિરાંત અને શાંતિ ખૂબ જ ઓછી જોવા મળે છે.

બાળકો નિશાળે જવા માટે તૈયાર થઈ રહ્યા હતા.`,
    userTranslation: `In the soft morning sunlight, the village streets were slowly waking up.

Like every day, grandfather was sitting on the porch drinking hot tea and asking passing people about their news.

In today's fast life, this kind of peace is seen very less.

The children were getting ready to go to school.`,
    segments: [],
  },
  {
    id: 'page-2',
    title: 'Page 2 — Community Notice',
    sourceText: `આપ સૌને જણાવવાનું કે આગામી રવિવારે સવારે ૯ વાગ્યે સમાજ વાડી ખાતે વાર્ષિક સભાનું આયોજન કરવામાં આવ્યું છે.

તમામ સભ્યોએ સમયસર હાજર રહેવા વિનંતી છે જેથી જરૂરી નિર્ણયો સાથે મળીને લઈ શકાય.

સભા પૂર્ણ થયા બાદ સૌ માટે અલ્પાહારની વ્યવસ્થા રાખવામાં આવી છે.`,
    userTranslation: `To inform you all that next Sunday morning at 9 o'clock an annual meeting has been organized at the community hall.

All members are requested to stay present on time so important decisions can be taken together.

Refreshments have been arranged for everyone after the meeting concludes.`,
    segments: [],
  },
];

interface SampleMatchRule {
  gujaratiContains: string;
  userContains: string;
  light: {
    needs_improvement: boolean;
    suggested_translation: string;
    reason: string;
  };
  deep: {
    needs_improvement: boolean;
    suggested_translation: string;
    reason: string;
  };
}

const SAMPLE_RULES: SampleMatchRule[] = [
  {
    gujaratiContains: 'ગામની શેરીઓ ધીમે ધીમે જાગતી હતી',
    userContains: 'village streets were slowly waking up',
    light: {
      needs_improvement: false,
      suggested_translation:
        'In the soft morning sunlight, the village streets were slowly waking up.',
      reason: 'Accurate — no changes needed',
    },
    deep: {
      needs_improvement: true,
      suggested_translation:
        'Bathed in the gentle morning sun, the village lanes were slowly stirring awake.',
      reason: 'Richer literary flow for "કુમળા તડકામાં" (tender/gentle sunlight)',
    },
  },
  {
    gujaratiContains: 'ઓટલા પર બેસીને ગરમ ચા પીતા હતા',
    userContains: 'asking passing people about their news',
    light: {
      needs_improvement: true,
      suggested_translation:
        'As usual, grandfather sat on the front porch sipping hot tea and exchanging pleasantries with passersby.',
      reason: 'More natural phrasing for "ખબરઅંતર પૂછતા હતા"',
    },
    deep: {
      needs_improvement: true,
      suggested_translation:
        'True to his daily routine, grandfather sat on the veranda sipping hot tea and warmly checking in with passersby.',
      reason: 'Captures cultural warmth of "ઓટલા" and "ખબરઅંતર"',
    },
  },
  {
    gujaratiContains: 'ખરેખર, આજના ઝડપી જીવનમાં',
    userContains: 'peace is seen very less',
    light: {
      needs_improvement: true,
      suggested_translation:
        "Indeed, in today's fast-paced life, such quiet serenity is rarely found.",
      reason: 'Grammar fix & missed emphasis ("ખરેખર" / "નિરાંત")',
    },
    deep: {
      needs_improvement: true,
      suggested_translation:
        "Truly, in today's hurried world, such unhurried calm and peace are hard to come by.",
      reason: 'Missed emphasis ("ખરેખર") & natural rendering of "નિરાંત"',
    },
  },
  {
    gujaratiContains: 'બાળકો નિશાળે જવા માટે તૈયાર થઈ રહ્યા હતા',
    userContains: 'The children were getting ready to go to school.',
    light: {
      needs_improvement: false,
      suggested_translation: 'The children were getting ready to go to school.',
      reason: 'Accurate — no changes needed',
    },
    deep: {
      needs_improvement: false,
      suggested_translation: 'The children were getting ready to go to school.',
      reason: 'Accurate — no changes needed',
    },
  },
  {
    gujaratiContains: 'આગામી રવિવારે સવારે ૯ વાગ્યે',
    userContains: 'To inform you all that next Sunday',
    light: {
      needs_improvement: true,
      suggested_translation:
        'This is to inform you all that the annual meeting has been scheduled for next Sunday at 9:00 AM at the community hall.',
      reason: 'Grammar fix (complete sentence structure)',
    },
    deep: {
      needs_improvement: true,
      suggested_translation:
        'Please be informed that our annual meeting will be held next Sunday at 9:00 AM at the Samaj Wadi (community hall).',
      reason: 'Formal tone alignment & clearer notice opening',
    },
  },
  {
    gujaratiContains: 'તમામ સભ્યોએ સમયસર હાજર રહેવા વિનંતી',
    userContains: 'requested to stay present on time',
    light: {
      needs_improvement: true,
      suggested_translation:
        'All members are requested to attend on time so that essential decisions can be made together.',
      reason: 'More natural phrasing ("attend" instead of "stay present")',
    },
    deep: {
      needs_improvement: true,
      suggested_translation:
        'All members are kindly requested to arrive promptly so we can make key decisions together.',
      reason: 'Formal/courteous register matching Gujarati "વિનંતી"',
    },
  },
  {
    gujaratiContains: 'અલ્પાહારની વ્યવસ્થા રાખવામાં આવી છે',
    userContains: 'Refreshments have been arranged for everyone',
    light: {
      needs_improvement: false,
      suggested_translation:
        'Refreshments have been arranged for everyone after the meeting concludes.',
      reason: 'Accurate — no changes needed',
    },
    deep: {
      needs_improvement: false,
      suggested_translation:
        'Refreshments have been arranged for everyone after the meeting concludes.',
      reason: 'Accurate — no changes needed',
    },
  },
];

function applyToneToSample(
  suggestion: string,
  tone: ToneOption,
  isAccurate: boolean
): string {
  if (isAccurate) return suggestion;
  if (tone === 'Simple') {
    return suggestion
      .replace(/\bquiet serenity\b/gi, 'calm and peace')
      .replace(/\bexchanging pleasantries with passersby\b/gi, 'chatting with people walking by')
      .replace(/\bpromptly\b/gi, 'on time');
  }
  return suggestion;
}

function analyzeArbitrarySegment(
  seg: SegmentInput,
  targetLanguage: string,
  tone: ToneOption,
  reviewDepth: ReviewDepth
): ReviewSegmentResult {
  const src = seg.original_gujarati.trim();
  const usr = seg.user_translation.trim();

  if (!usr && src) {
    return {
      segment_id: seg.segment_id,
      original_gujarati: seg.original_gujarati,
      user_translation: seg.user_translation,
      needs_improvement: true,
      suggested_translation: `[Translation needed in ${targetLanguage} for: "${src.slice(0, 60)}${src.length > 60 ? '...' : ''}"]`,
      reason: 'Missing translation for Gujarati source segment (Demo Mode)',
    };
  }

  if (!src && usr) {
    return {
      segment_id: seg.segment_id,
      original_gujarati: seg.original_gujarati,
      user_translation: seg.user_translation,
      needs_improvement: false,
      suggested_translation: usr,
      reason: 'No paired Gujarati source text found — kept as written',
    };
  }

  // Deterministic heuristic polish for arbitrary English translations in Demo Mode
  if (targetLanguage.toLowerCase() === 'english') {
    let updated = usr;
    const reasons: string[] = [];

    const replacements: Array<[RegExp, string, string]> = [
      [/\bvery less\b/gi, 'very rare', 'More natural English phrasing'],
      [/\bstay present\b/gi, 'attend', 'More natural phrasing'],
      [/\btake decision(s?)\b/gi, 'make decision$1', 'Collocation fix'],
      [/\bdo work\b/gi, 'work', 'Simplified phrasing'],
      [/\bsaid me\b/gi, 'told me', 'Grammar fix'],
      [/\bask(ing)? news\b/gi, 'check$1 in on', 'Idiom adjustment'],
      [/\bTo inform you all that\b/i, 'Please note that', 'Complete sentence grammar'],
    ];

    for (const [pattern, replacement, label] of replacements) {
      if (pattern.test(updated)) {
        updated = updated.replace(pattern, replacement);
        if (!reasons.includes(label)) reasons.push(label);
      }
    }

    // Check Gujarati emphasis words missed in translation
    if (
      (src.includes('ખરેખર') || src.includes('હકીકતમાં')) &&
      !/\b(indeed|truly|actually|really)\b/i.test(updated)
    ) {
      updated = `Indeed, ${updated.charAt(0).toLowerCase()}${updated.slice(1)}`;
      reasons.push('Missed emphasis from original Gujarati ("ખરેખર")');
    }

    // Check Gujarati question mark missed
    if (src.includes('?') && !updated.endsWith('?')) {
      updated = updated.replace(/[.!]?$/, '?');
      reasons.push('Punctuation aligned with Gujarati question');
    }

    // Check capitalization & ending punctuation
    if (updated.length > 0 && /^[a-z]/.test(updated)) {
      updated = updated.charAt(0).toUpperCase() + updated.slice(1);
      if (!reasons.length) reasons.push('Capitalization fix');
    }
    if (updated.length > 0 && !/[.!?…"']$/.test(updated)) {
      updated = `${updated}.`;
      if (!reasons.length) reasons.push('Punctuation fix');
    }

    // Deep polish tone refinements
    if (reviewDepth === 'deep' && updated === usr) {
      if (tone === 'Formal/Professional' && /\bcan't\b|\bwon't\b|\bdon't\b/i.test(updated)) {
        updated = updated
          .replace(/\bcan't\b/gi, 'cannot')
          .replace(/\bwon't\b/gi, 'will not')
          .replace(/\bdon't\b/gi, 'do not');
        reasons.push('Formal register adjustment');
      } else if (tone === 'Natural/Conversational' && /\bcannot\b/i.test(updated)) {
        updated = updated.replace(/\bcannot\b/gi, "can't");
        reasons.push('Conversational flow adjustment');
      }
    }

    if (updated !== usr) {
      return {
        segment_id: seg.segment_id,
        original_gujarati: seg.original_gujarati,
        user_translation: seg.user_translation,
        needs_improvement: true,
        suggested_translation: updated,
        reason: reasons.slice(0, 2).join(' · ') || 'Clarity and flow polish',
      };
    }
  }

  return {
    segment_id: seg.segment_id,
    original_gujarati: seg.original_gujarati,
    user_translation: seg.user_translation,
    needs_improvement: false,
    suggested_translation: usr,
    reason: 'Accurate — no changes needed',
  };
}

export function runDemoReview(
  segments: SegmentInput[],
  targetLanguage: string,
  tone: ToneOption,
  reviewDepth: ReviewDepth
): ReviewSegmentResult[] {
  return segments.map((seg) => {
    // Match curated demo rules when target language is English
    if (targetLanguage.toLowerCase() === 'english') {
      const rule = SAMPLE_RULES.find(
        (r) =>
          seg.original_gujarati.includes(r.gujaratiContains) &&
          seg.user_translation.includes(r.userContains)
      );

      if (rule) {
        const chosen = reviewDepth === 'deep' ? rule.deep : rule.light;
        return {
          segment_id: seg.segment_id,
          original_gujarati: seg.original_gujarati,
          user_translation: seg.user_translation,
          needs_improvement: chosen.needs_improvement,
          suggested_translation: applyToneToSample(
            chosen.suggested_translation,
            tone,
            !chosen.needs_improvement
          ),
          reason: chosen.reason,
        };
      }
    }

    return analyzeArbitrarySegment(seg, targetLanguage, tone, reviewDepth);
  });
}
