import { RoleOutput, TranscriptSegment, SessionState, FallacyDetection } from '../types';
import { MEDIATOR_CONFIG, FALLACY_TYPES, ROLE_PROMPTS } from '../constants';

export class MediatorEngine {
  private isRunning = false;
  private isPaused = false;
  private role: SessionState['role'] = 'mediator';
  private speakerStats: Map<string, { words: number; turns: number; lastTurn: number }> = new Map();
  private lastAlertTime = 0;
  private outputCounter = 0;

  public onOutput?: (output: RoleOutput) => void;

  private mediatorPrompts = [
    "Reflect what you heard, one sentence.",
    "Name the concern, then propose one next step.",
    "Pause five seconds, invite a reply.",
    "Ask a clarifying question about their main point.",
    "Suggest one specific action both can agree on.",
    "Identify one thing you both want to achieve.",
    "Restate their position to confirm you understand.",
    "Focus on the issue, not personal traits.",
  ];

  private fallacyPatterns = new Map([
    ['ad_hominem', /\b(you\s+always|you\s+never|typical|just\s+like\s+you)\b/i],
    ['straw_man', /\b(so\s+you\'re\s+saying|according\s+to\s+you|your\s+logic)\b/i],
    ['false_dichotomy', /\b(either\s+we|only\s+two\s+choices|it\'s\s+either)\b/i],
    ['appeal_to_authority', /\b(expert\s+says|studies\s+show|everyone\s+knows)\b/i],
    ['hasty_generalization', /\b(all\s+\w+\s+are|every\s+single|always\s+happens)\b/i],
  ]);

  start(role: SessionState['role']) {
    this.role = role;
    this.isRunning = true;
    this.isPaused = false;
    this.speakerStats.clear();
    this.lastAlertTime = 0;
    console.log(`MediatorEngine started in ${role} mode`);
  }

  pause() {
    this.isPaused = true;
    console.log('MediatorEngine paused');
  }

  resume() {
    this.isPaused = false;
    console.log('MediatorEngine resumed');
  }

  stop() {
    this.isRunning = false;
    this.isPaused = false;
    console.log('MediatorEngine stopped');
  }

  processTranscript(recentSegments: TranscriptSegment[]) {
    if (!this.isRunning || this.isPaused || !this.onOutput) return;
    
    this.updateSpeakerStats(recentSegments);
    
    if (this.role === 'mediator') {
      this.checkForMonopolizing();
      this.checkForFallacies(recentSegments);
      this.generateMediatorGuidance(recentSegments);
    }
  }

  private updateSpeakerStats(segments: TranscriptSegment[]) {
    segments.forEach(segment => {
      if (!segment.speaker) return;
      
      const stats = this.speakerStats.get(segment.speaker) || { words: 0, turns: 0, lastTurn: 0 };
      stats.words += segment.text.split(' ').length;
      stats.lastTurn = segment.timestamp;
      
      const prevSpeaker = Array.from(this.speakerStats.entries())
        .find(([speaker]) => speaker !== segment.speaker)?.[0];
      
      if (!prevSpeaker || stats.lastTurn > (this.speakerStats.get(prevSpeaker)?.lastTurn || 0)) {
        stats.turns++;
      }
      
      this.speakerStats.set(segment.speaker, stats);
    });
  }

  private checkForMonopolizing() {
    const now = Date.now();
    if (now - this.lastAlertTime < MEDIATOR_CONFIG.FALLACY_CONFIDENCE_THRESHOLD * 10000) return;

    const speakers = Array.from(this.speakerStats.entries());
    if (speakers.length < 2) return;

    const totalWords = speakers.reduce((sum, [, stats]) => sum + stats.words, 0);
    
    for (const [speaker, stats] of speakers) {
      const talkShare = stats.words / totalWords;
      
      if (talkShare > MEDIATOR_CONFIG.MONOPOLIZING_THRESHOLD) {
        this.generateOutput({
          type: 'alert',
          content: 'Pause for five seconds, invite the other person to respond.',
          metadata: { speaker }
        });
        this.lastAlertTime = now;
        break;
      }
    }
  }

  private checkForFallacies(segments: TranscriptSegment[]) {
    const recentText = segments
      .slice(-3)
      .map(s => s.text)
      .join(' ');

    for (const [fallacyType, pattern] of this.fallacyPatterns) {
      const match = recentText.match(pattern);
      
      if (match && match.index !== undefined) {
        const quote = this.extractQuote(recentText, match.index, match[0].length);
        const reframe = this.generateFallacyReframe(fallacyType, quote);
        
        this.generateOutput({
          type: 'fallacy',
          content: `${this.formatFallacyName(fallacyType)}: "${quote}" → ${reframe}`,
          metadata: {
            fallacyType,
            quote,
            confidence: 0.8,
          }
        });
        break;
      }
    }
  }

  private extractQuote(text: string, matchIndex: number, matchLength: number): string {
    const start = Math.max(0, matchIndex - 10);
    const end = Math.min(text.length, matchIndex + matchLength + 10);
    return text.substring(start, end).trim();
  }

  private generateFallacyReframe(fallacyType: string, quote: string): string {
    const reframes = {
      ad_hominem: "Try focusing on the specific issue instead",
      straw_man: "Let them clarify their actual position first",
      false_dichotomy: "Consider if there might be other options",
      appeal_to_authority: "What's your direct experience with this?",
      hasty_generalization: "Can you think of any exceptions?",
    };
    
    return reframes[fallacyType as keyof typeof reframes] || "Try rephrasing more specifically";
  }

  private formatFallacyName(fallacyType: string): string {
    return fallacyType.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  }

  private generateMediatorGuidance(segments: TranscriptSegment[]) {
    if (Math.random() < 0.15) { // 15% chance to offer guidance
      const prompt = this.mediatorPrompts[Math.floor(Math.random() * this.mediatorPrompts.length)];
      
      this.generateOutput({
        type: 'guidance',
        content: prompt
      });
    }
  }

  private generateOutput(params: {
    type: RoleOutput['type'];
    content: string;
    metadata?: RoleOutput['metadata'];
  }) {
    if (!this.onOutput) return;
    
    const output: RoleOutput = {
      id: `output_${this.outputCounter++}`,
      timestamp: Date.now(),
      type: params.type,
      content: params.content,
      metadata: params.metadata,
    };
    
    this.onOutput(output);
  }

  cleanup() {
    this.stop();
  }
}