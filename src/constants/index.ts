export const SESSION_CONFIG = {
  WARMUP_DURATION: 30000, // 30 seconds
  ROLLING_BUFFER_SECONDS: 60,
  MAX_TRANSCRIPT_LENGTH: 10000,
  UPDATE_INTERVAL: 1000, // 1 second
  STT_PARTIAL_TIMEOUT: 300, // 300ms
  LLM_RESPONSE_TIMEOUT: 500, // 500ms
  FACT_CHECK_TIMEOUT: 3000, // 3 seconds
  ALERT_COOLDOWN: 10000, // 10 seconds
};

export const MEDIATOR_CONFIG = {
  MONOPOLIZING_THRESHOLD: 0.65, // 65% talk share
  MONOPOLIZING_WINDOW: 120000, // 2 minutes
  LONG_TURN_THRESHOLD: 25000, // 25 seconds
  INTERRUPTION_THRESHOLD: 3, // per minute
  FALLACY_CONFIDENCE_THRESHOLD: 0.7,
  MIN_QUOTE_LENGTH: 3,
  MAX_QUOTE_LENGTH: 20,
};

export const FALLACY_TYPES = [
  'ad_hominem',
  'straw_man', 
  'false_dichotomy',
  'appeal_to_authority',
  'appeal_to_popularity',
  'slippery_slope',
  'circular_reasoning',
  'hasty_generalization'
] as const;

export const ROLE_PROMPTS = {
  mediator: `Be neutral, concise, and kind.
Encourage reflection, clarify intent, identify shared ground, propose one next step.
Avoid moral judgment. Use simple language.
Output one to three lines at a time.
Max 120 characters per line.`,

  referee: `Notice interruptions and imbalance.
Label the issue and suggest a brief pause.
Name a fallacy only when confidence is high.
Output one short line per event.`,

  note_taker: `Extract bullets with owner and due date.
Surface only the latest items on the live screen.
Keep a structured log in the background for export.`,

  summarizer: `Summarize the last topic in two lines.
At session end, produce decisions, owners, deadlines, and open questions.`
};

export const UI_CONFIG = {
  FONT_SIZE_LARGE: 28,
  FONT_SIZE_EXTRA_LARGE: 36,
  LINE_HEIGHT: 1.4,
  PULSE_DURATION: 400,
  HIGH_CONTRAST_COLORS: {
    background: '#000000',
    text: '#FFFFFF',
    alert: '#FF6B6B',
    guidance: '#4ECDC4',
  },
};