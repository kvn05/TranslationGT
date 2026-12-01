import { NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';
import { runDemoReview } from '@/lib/demo-reviewer';
import type {
  ReviewApiRequest,
  ReviewApiResponse,
  ReviewSegmentResult,
  SegmentInput,
} from '@/types/translation';

const GEMINI_MODEL = 'gemini-2.5-flash';

const REVIEW_RESPONSE_SCHEMA = {
  type: Type.ARRAY,
  description: 'Ordered list of reviewed translation segments.',
  items: {
    type: Type.OBJECT,
    properties: {
      segment_id: {
        type: Type.STRING,
        description: 'Exact segment_id from the input segment.',
      },
      original_gujarati: {
        type: Type.STRING,
        description: 'Exact original Gujarati text from the input segment.',
      },
      user_translation: {
        type: Type.STRING,
        description: 'Exact user translation from the input segment.',
      },
      needs_improvement: {
        type: Type.BOOLEAN,
        description:
          'True only if the user translation has a meaning error, missed nuance, grammar issue, or unnatural phrasing given the tone/depth. False if accurate and well-written.',
      },
      suggested_translation: {
        type: Type.STRING,
        description:
          'Improved translation in the target language when needs_improvement is true; otherwise identical to user_translation.',
      },
      reason: {
        type: Type.STRING,
        description:
          'Brief, specific explanation (e.g. "More natural phrasing", "Missed emphasis from original Gujarati", "Grammar fix", or "Accurate — no changes needed").',
      },
    },
    required: [
      'segment_id',
      'original_gujarati',
      'user_translation',
      'needs_improvement',
      'suggested_translation',
      'reason',
    ],
  },
};

function buildPrompt(
  segments: SegmentInput[],
  targetLanguage: string,
  tone: string,
  reviewDepth: 'light' | 'deep'
): string {
  const depthInstruction =
    reviewDepth === 'light'
      ? 'Review Depth: LIGHT FIX — Only flag and fix genuine mistranslations, missed meaning, grammatical mistakes, or noticeably awkward phrasing. Keep accurate, acceptable translations unchanged.'
      : 'Review Depth: DEEP POLISH — Fix errors and also elevate flow, idiomatic naturalness, and cultural nuance from the Gujarati original while staying faithful to the meaning.';

  return [
    `You are an expert bilingual Gujarati-to-${targetLanguage} literary and editorial translation reviewer.`,
    `Target Language: ${targetLanguage}`,
    `Desired Tone: ${tone}`,
    depthInstruction,
    '',
    'Instructions:',
    '1. Compare each user_translation carefully against original_gujarati.',
    '2. Keep accurate, well-written translations unchanged: set needs_improvement=false, suggested_translation equal to user_translation, and reason="Accurate — no changes needed".',
    '3. If a segment has a mistranslation, missed Gujarati emphasis/nuance, grammar error, or tone mismatch, set needs_improvement=true, provide a clean suggested_translation, and write a concise reason (under 12 words).',
    '4. Preserve each segment_id, original_gujarati, and user_translation verbatim in your JSON output.',
    '5. Return a JSON array with one object per input segment in the exact same order.',
    '',
    'Input segments JSON:',
    JSON.stringify(segments, null, 2),
  ].join('\n');
}

function reconcileResults(
  inputs: SegmentInput[],
  raw: unknown
): ReviewSegmentResult[] {
  const parsedArray = Array.isArray(raw) ? raw : [];
  const byId = new Map<string, Partial<ReviewSegmentResult>>();

  for (const item of parsedArray) {
    if (item && typeof item === 'object' && 'segment_id' in item) {
      const record = item as Partial<ReviewSegmentResult>;
      if (typeof record.segment_id === 'string') {
        byId.set(record.segment_id, record);
      }
    }
  }

  return inputs.map((input, idx) => {
    const match =
      byId.get(input.segment_id) ??
      (parsedArray[idx] as Partial<ReviewSegmentResult> | undefined);

    const needsImprovement = Boolean(match?.needs_improvement);
    const suggested =
      typeof match?.suggested_translation === 'string' &&
      match.suggested_translation.trim().length > 0
        ? match.suggested_translation
        : input.user_translation;

    const cleanSuggested =
      !needsImprovement && input.user_translation.trim().length > 0
        ? input.user_translation
        : suggested;

    const reason =
      typeof match?.reason === 'string' && match.reason.trim().length > 0
        ? match.reason.trim()
        : needsImprovement
          ? 'Suggested refinement'
          : 'Accurate — no changes needed';

    return {
      segment_id: input.segment_id,
      original_gujarati: input.original_gujarati,
      user_translation: input.user_translation,
      needs_improvement: needsImprovement && cleanSuggested !== input.user_translation,
      suggested_translation: cleanSuggested,
      reason,
    };
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<ReviewApiRequest>;
    const segments = Array.isArray(body.segments) ? body.segments : [];
    const targetLanguage = body.targetLanguage?.trim() || 'English';
    const tone = body.tone || 'Natural/Conversational';
    const reviewDepth = body.reviewDepth === 'deep' ? 'deep' : 'light';

    if (segments.length === 0) {
      return NextResponse.json(
        { error: 'Please provide at least one segment of text to review.' },
        { status: 400 }
      );
    }

    const sanitizedSegments: SegmentInput[] = segments.map((seg, index) => ({
      segment_id: seg.segment_id || `seg-${index + 1}`,
      original_gujarati: String(seg.original_gujarati ?? ''),
      user_translation: String(seg.user_translation ?? ''),
    }));

    const resolvedApiKey =
      body.apiKey?.trim() || process.env.GEMINI_API_KEY?.trim() || '';

    if (body.forceDemo || !resolvedApiKey) {
      const demoSegments = runDemoReview(
        sanitizedSegments,
        targetLanguage,
        tone,
        reviewDepth
      );
      const response: ReviewApiResponse = {
        mode: 'demo',
        segments: demoSegments,
        notice: body.forceDemo
          ? 'Running in Demo Mode.'
          : 'No Gemini API key configured — running in built-in Demo Mode. Add a Gemini API key in Settings to use live AI review.',
      };
      return NextResponse.json(response);
    }

    const ai = new GoogleGenAI({ apiKey: resolvedApiKey });
    const prompt = buildPrompt(
      sanitizedSegments,
      targetLanguage,
      tone,
      reviewDepth
    );

    const result = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        temperature: reviewDepth === 'light' ? 0.2 : 0.45,
        responseMimeType: 'application/json',
        responseSchema: REVIEW_RESPONSE_SCHEMA,
      },
    });

    const rawText = result.text?.trim() ?? '[]';
    const parsed = JSON.parse(rawText);
    const reconciled = reconcileResults(sanitizedSegments, parsed);

    const response: ReviewApiResponse = {
      mode: 'gemini',
      model: GEMINI_MODEL,
      segments: reconciled,
    };

    return NextResponse.json(response);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unexpected error reviewing translation.';

    const isAuthError =
      /api key|unauthorized|permission|401|403/i.test(message);

    return NextResponse.json(
      {
        error: isAuthError
          ? 'Invalid or unauthorized Gemini API key. Check your key in Settings or switch to Demo Mode.'
          : `Review failed: ${message}`,
      },
      { status: isAuthError ? 401 : 500 }
    );
  }
}
