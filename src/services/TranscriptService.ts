import { TranscriptSegment } from '../types';
import { SESSION_CONFIG } from '../constants';

export class TranscriptService {
  private isRunning = false;
  private isPaused = false;
  private intervalId?: NodeJS.Timeout;
  private segmentCounter = 0;
  
  public onTranscriptUpdate?: (segment: TranscriptSegment) => void;

  private mockTranscriptData = [
    "I think we should move forward with the new marketing campaign.",
    "But I'm concerned about the budget implications here.",
    "You never listen to my concerns about financial planning.",
    "That's not true, I always consider your input carefully.",
    "Really? Because last time you completely ignored my spreadsheet.",
    "I didn't ignore it, I just had different priorities to focus on.",
    "See, this is exactly what I'm talking about - you dismiss everything.",
    "I'm not dismissing anything, I'm trying to be practical about this.",
    "Practical? You mean like when you spent twice our budget last quarter?",
    "That was a necessary investment for long-term growth.",
    "Every expense is 'necessary' according to you, but someone has to be responsible.",
    "I am being responsible, I'm thinking about the big picture here.",
    "The big picture doesn't help if we run out of money next month.",
    "We're not going to run out of money, you're being too conservative.",
    "Conservative? I'm being realistic about our financial situation."
  ];
  
  private currentIndex = 0;

  start() {
    if (this.isRunning) return;
    
    this.isRunning = true;
    this.isPaused = false;
    this.currentIndex = 0;
    this.segmentCounter = 0;
    
    console.log('TranscriptService started');
    this.scheduleNextSegment();
  }

  pause() {
    this.isPaused = true;
    if (this.intervalId) {
      clearTimeout(this.intervalId);
    }
    console.log('TranscriptService paused');
  }

  resume() {
    this.isPaused = false;
    this.scheduleNextSegment();
    console.log('TranscriptService resumed');
  }

  stop() {
    this.isRunning = false;
    this.isPaused = false;
    if (this.intervalId) {
      clearTimeout(this.intervalId);
    }
    console.log('TranscriptService stopped');
  }

  private scheduleNextSegment() {
    if (!this.isRunning || this.isPaused) return;
    
    const delay = Math.random() * 4000 + 2000; // 2-6 second intervals
    
    this.intervalId = setTimeout(() => {
      this.generateSegment();
      this.scheduleNextSegment();
    }, delay);
  }

  private generateSegment() {
    if (!this.isRunning || this.isPaused || !this.onTranscriptUpdate) return;
    
    if (this.currentIndex >= this.mockTranscriptData.length) {
      this.currentIndex = 0;
    }
    
    const text = this.mockTranscriptData[this.currentIndex];
    this.currentIndex++;
    
    const segment: TranscriptSegment = {
      id: `segment_${this.segmentCounter++}`,
      text,
      timestamp: Date.now(),
      speaker: Math.random() > 0.5 ? 'Speaker A' : 'Speaker B',
      isPartial: false,
      confidence: 0.85 + Math.random() * 0.15,
    };
    
    this.simulatePartialSegment(segment);
  }

  private simulatePartialSegment(finalSegment: TranscriptSegment) {
    if (!this.onTranscriptUpdate) return;
    
    const words = finalSegment.text.split(' ');
    let currentText = '';
    
    const addWord = (index: number) => {
      if (index >= words.length || !this.isRunning || this.isPaused) {
        this.onTranscriptUpdate?.(finalSegment);
        return;
      }
      
      currentText += (index > 0 ? ' ' : '') + words[index];
      
      const partialSegment: TranscriptSegment = {
        ...finalSegment,
        text: currentText,
        isPartial: true,
      };
      
      this.onTranscriptUpdate?.(partialSegment);
      
      setTimeout(() => addWord(index + 1), 100 + Math.random() * 200);
    };
    
    addWord(0);
  }

  cleanup() {
    this.stop();
  }
}