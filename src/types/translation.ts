export type TargetLanguageOption = 'English' | 'Hindi' | 'Custom';

export type ToneOption =
  | 'Natural/Conversational'
  | 'Formal/Professional'
  | 'Literary'
  | 'Simple';

export type ReviewDepth = 'light' | 'deep';

export type SegmentationMode = 'paragraph' | 'sentence';

export type SegmentDecision = 'pending' | 'accepted' | 'rejected' | 'edited';

export interface SegmentInput {
  segment_id: string;
  original_gujarati: string;
  user_translation: string;
}

export interface ReviewSegmentResult {
  segment_id: string;
  original_gujarati: string;
  user_translation: string;
  needs_improvement: boolean;
  suggested_translation: string;
  reason: string;
}

export interface ReviewSegment extends ReviewSegmentResult {
  decision: SegmentDecision;
  edited_translation?: string;
}

export interface TranslationPage {
  id: string;
  title: string;
  sourceText: string;
  userTranslation: string;
  segments: ReviewSegment[];
  lastReviewedAt?: string;
  reviewModeUsed?: 'gemini' | 'demo';
  reviewFingerprint?: string;
}

export interface ReviewSettings {
  targetLanguage: TargetLanguageOption;
  customLanguage: string;
  tone: ToneOption;
  reviewDepth: ReviewDepth;
  segmentationMode: SegmentationMode;
  useDemoMode: boolean;
}

export interface ReviewApiRequest {
  segments: SegmentInput[];
  targetLanguage: string;
  tone: ToneOption;
  reviewDepth: ReviewDepth;
  apiKey?: string;
  forceDemo?: boolean;
}

export interface ReviewApiResponse {
  mode: 'gemini' | 'demo';
  model?: string;
  segments: ReviewSegmentResult[];
  notice?: string;
}
