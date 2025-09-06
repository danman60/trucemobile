export interface SessionState {
  id: string;
  status: 'idle' | 'warming' | 'live' | 'paused' | 'stopping' | 'saved';
  role: 'mediator' | 'referee' | 'note_taker' | 'summarizer';
  startTime?: Date;
  endTime?: Date;
  transcript: TranscriptSegment[];
  outputs: RoleOutput[];
  bookmarks: Bookmark[];
  metadata: SessionMetadata;
}

export interface TranscriptSegment {
  id: string;
  text: string;
  timestamp: number;
  speaker?: string;
  speakerId?: string;
  isPartial: boolean;
  confidence?: number;
  startTime?: number;
  endTime?: number;
  isIntroduction?: boolean;
  detectedName?: string;
}

export interface RoleOutput {
  id: string;
  timestamp: number;
  type: 'guidance' | 'alert' | 'fallacy' | 'fact_check' | 'summary';
  content: string;
  metadata?: {
    fallacyType?: string;
    quote?: string;
    confidence?: number;
    source?: string;
    speaker?: string;
  };
}

export interface Bookmark {
  id: string;
  timestamp: number;
  transcriptId: string;
  note?: string;
}

export interface SessionMetadata {
  duration: number;
  wordCount: number;
  speakerCount: number;
  alertCount: number;
  fallacyCount: number;
  factCheckCount: number;
}

export interface AudioConfig {
  sampleRate: number;
  channels: number;
  bitRate: number;
  format: 'pcm' | 'aac';
}

export interface MediatorConfig {
  monopolizingThreshold: number;
  monopolizingWindow: number;
  interruptionThreshold: number;
  alertCooldown: number;
}

export interface FallacyDetection {
  type: 'ad_hominem' | 'straw_man' | 'false_dichotomy' | 'appeal_to_authority' | 
        'appeal_to_popularity' | 'slippery_slope' | 'circular_reasoning' | 
        'hasty_generalization';
  quote: string;
  confidence: number;
  reframe: string;
}

export interface FactCheckResult {
  verdict: 'likely_true' | 'likely_false' | 'contested' | 'cannot_verify';
  source?: string;
  confidence?: number;
  responseTime: number;
}

export interface SpeakerProfile {
  id: string;
  name?: string;
  voiceSignature?: number[];
  totalWords: number;
  totalTime: number;
  color: string;
  isActive: boolean;
}

export interface GoogleSTTConfig {
  apiKey: string;
  languageCode: string;
  enableSpeakerDiarization: boolean;
  minSpeakerCount: number;
  maxSpeakerCount: number;
}

export interface LLMConfig {
  provider: 'openai' | 'anthropic' | 'grok' | 'local';
  apiKey: string;
  model: string;
  baseUrl?: string;
  isOAuthEnabled?: boolean;
  accessToken?: string;
  refreshToken?: string;
}