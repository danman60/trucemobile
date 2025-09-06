import { Audio } from 'expo-av';
import { SessionState, TranscriptSegment, RoleOutput, SpeakerProfile, LLMConfig, GoogleSTTConfig } from '../types';
import { SESSION_CONFIG, MEDIATOR_CONFIG } from '../constants';
import { AudioService } from './AudioService';
import { TranscriptService } from './TranscriptService';
import { GoogleSTTService } from './GoogleSTTService';
import { LLMService } from './LLMService';
import { MediatorEngine } from './MediatorEngine';
import { MockStorageService } from './MockStorageService';

export class SessionManager {
  private currentSession: SessionState;
  private audioService: AudioService;
  private transcriptService: TranscriptService;
  private googleSTTService?: GoogleSTTService;
  private llmService?: LLMService;
  private mediatorEngine: MediatorEngine;
  private storageService: MockStorageService;
  private warmupTimer?: NodeJS.Timeout;
  private updateTimer?: NodeJS.Timeout;
  private speakers: SpeakerProfile[] = [];
  private useRealSTT = false;
  private useRealLLM = false;
  
  public onStateChange?: (state: SessionState) => void;
  public onSpeakerUpdate?: (speakers: SpeakerProfile[]) => void;

  constructor() {
    this.audioService = new AudioService();
    this.transcriptService = new TranscriptService();
    this.mediatorEngine = new MediatorEngine();
    this.storageService = new MockStorageService();
    
    this.currentSession = this.createEmptySession();
    
    this.setupEventHandlers();
  }

  private createEmptySession(): SessionState {
    return {
      id: Date.now().toString(),
      status: 'idle',
      role: 'mediator',
      transcript: [],
      outputs: [],
      bookmarks: [],
      metadata: {
        duration: 0,
        wordCount: 0,
        speakerCount: 0,
        alertCount: 0,
        fallacyCount: 0,
        factCheckCount: 0,
      },
    };
  }

  private setupEventHandlers() {
    this.transcriptService.onTranscriptUpdate = (segment: TranscriptSegment) => {
      this.handleTranscriptUpdate(segment);
    };
    
    this.mediatorEngine.onOutput = (output: RoleOutput) => {
      this.handleRoleOutput(output);
    };
  }

  private handleTranscriptUpdate(segment: TranscriptSegment) {
    this.currentSession.transcript.push(segment);
    
    if (!segment.isPartial && this.currentSession.status === 'live') {
      const recentTranscript = this.getRecentTranscript();
      this.mediatorEngine.processTranscript(recentTranscript);
    }
    
    this.updateSessionState();
  }

  private handleRoleOutput(output: RoleOutput) {
    this.currentSession.outputs.push(output);
    
    if (output.type === 'alert') {
      this.currentSession.metadata.alertCount++;
    } else if (output.type === 'fallacy') {
      this.currentSession.metadata.fallacyCount++;
    } else if (output.type === 'fact_check') {
      this.currentSession.metadata.factCheckCount++;
    }
    
    this.updateSessionState();
  }

  private getRecentTranscript(): TranscriptSegment[] {
    const now = Date.now();
    const cutoff = now - (SESSION_CONFIG.ROLLING_BUFFER_SECONDS * 1000);
    
    return this.currentSession.transcript.filter(
      segment => segment.timestamp > cutoff && !segment.isPartial
    );
  }

  private updateSessionState() {
    if (this.onStateChange) {
      this.onStateChange({ ...this.currentSession });
    }
  }

  async startSession(role: SessionState['role']) {
    try {
      this.currentSession = {
        ...this.createEmptySession(),
        role,
        status: 'warming',
        startTime: new Date(),
      };
      
      await this.audioService.startRecording();
      
      // Start LLM context building immediately during warmup
      this.mediatorEngine.start(role);
      if (this.llmService) {
        console.log('LLM context building started during warmup');
      }
      
      // Start appropriate transcription service
      if (this.useRealSTT && this.googleSTTService) {
        await this.googleSTTService.start();
      } else {
        await this.transcriptService.start();
      }
      
      this.updateSessionState();
      
      // Only change UI state after warmup, but LLM is already active
      this.warmupTimer = setTimeout(() => {
        this.currentSession.status = 'live';
        console.log('Warmup period ended - now showing live output');
        this.updateSessionState();
      }, SESSION_CONFIG.WARMUP_DURATION);
      
      this.updateTimer = setInterval(() => {
        if (this.currentSession.startTime) {
          this.currentSession.metadata.duration = 
            Date.now() - this.currentSession.startTime.getTime();
          this.updateSessionState();
        }
      }, SESSION_CONFIG.UPDATE_INTERVAL);
      
    } catch (error) {
      this.currentSession.status = 'idle';
      this.updateSessionState();
      throw error;
    }
  }

  async pauseSession() {
    if (this.currentSession.status === 'live') {
      this.currentSession.status = 'paused';
      await this.audioService.pauseRecording();
      this.transcriptService.pause();
      this.mediatorEngine.pause();
      this.updateSessionState();
    }
  }

  async resumeSession() {
    if (this.currentSession.status === 'paused') {
      this.currentSession.status = 'live';
      await this.audioService.resumeRecording();
      this.transcriptService.resume();
      this.mediatorEngine.resume();
      this.updateSessionState();
    }
  }

  async stopSession() {
    this.currentSession.status = 'stopping';
    this.updateSessionState();
    
    if (this.warmupTimer) {
      clearTimeout(this.warmupTimer);
    }
    if (this.updateTimer) {
      clearInterval(this.updateTimer);
    }
    
    await this.audioService.stopRecording();
    this.transcriptService.stop();
    this.mediatorEngine.stop();
    
    this.currentSession.endTime = new Date();
    
    if (this.currentSession.startTime) {
      this.currentSession.metadata.duration = 
        this.currentSession.endTime.getTime() - this.currentSession.startTime.getTime();
    }
    
    this.currentSession.metadata.wordCount = this.countWords();
    
    await this.storageService.saveSession(this.currentSession);
    
    this.currentSession.status = 'saved';
    this.updateSessionState();
  }

  private countWords(): number {
    return this.currentSession.transcript
      .filter(segment => !segment.isPartial)
      .reduce((count, segment) => count + segment.text.split(' ').length, 0);
  }

  async addBookmark(timestamp?: number) {
    const bookmark = {
      id: Date.now().toString(),
      timestamp: timestamp || Date.now(),
      transcriptId: this.currentSession.transcript[this.currentSession.transcript.length - 1]?.id || '',
    };
    
    this.currentSession.bookmarks.push(bookmark);
    this.updateSessionState();
  }

  configureGoogleSTT(config: GoogleSTTConfig) {
    this.googleSTTService = new GoogleSTTService(config);
    this.googleSTTService.onTranscriptUpdate = (segment) => {
      this.handleTranscriptUpdate(segment);
    };
    this.googleSTTService.onSpeakerUpdate = (speakers) => {
      this.speakers = speakers;
      this.onSpeakerUpdate?.(speakers);
    };
    this.useRealSTT = true;
    console.log('Google STT configured');
  }

  configureLLM(config: LLMConfig) {
    this.llmService = new LLMService(config);
    this.llmService.onOutput = (output) => {
      this.handleRoleOutput(output);
    };
    this.useRealLLM = true;
    console.log(`LLM configured for ${config.provider}`);
  }

  async testLLMConnection(): Promise<{ success: boolean; message: string }> {
    if (!this.llmService) {
      return { success: false, message: 'LLM not configured' };
    }
    return await this.llmService.testConnection();
  }

  getSpeakers(): SpeakerProfile[] {
    return this.speakers;
  }

  isUsingRealServices(): { stt: boolean; llm: boolean } {
    return { stt: this.useRealSTT, llm: this.useRealLLM };
  }

  cleanup() {
    if (this.warmupTimer) clearTimeout(this.warmupTimer);
    if (this.updateTimer) clearInterval(this.updateTimer);
    
    this.audioService.cleanup();
    this.transcriptService.cleanup();
    this.googleSTTService?.stop();
    this.mediatorEngine.cleanup();
  }
}