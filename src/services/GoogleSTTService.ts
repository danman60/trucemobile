import { TranscriptSegment, GoogleSTTConfig, SpeakerProfile } from '../types';

export class GoogleSTTService {
  private config: GoogleSTTConfig;
  private websocket?: WebSocket;
  private isConnected = false;
  private speakers: Map<string, SpeakerProfile> = new Map();
  private speakerColors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FECA57', '#FF9FF3'];
  private introductionMode = true;
  private introductionTimeout?: NodeJS.Timeout;

  public onTranscriptUpdate?: (segment: TranscriptSegment) => void;
  public onSpeakerUpdate?: (speakers: SpeakerProfile[]) => void;

  constructor(config: GoogleSTTConfig) {
    this.config = config;
  }

  async start(): Promise<void> {
    if (this.isConnected) return;

    try {
      // Google Speech-to-Text Streaming API endpoint
      const wsUrl = `wss://speech.googleapis.com/v1p1beta1/speech:streamingrecognize?key=${this.config.apiKey}`;
      
      this.websocket = new WebSocket(wsUrl);
      
      this.websocket.onopen = () => {
        this.isConnected = true;
        this.sendInitialConfig();
        this.startIntroductionMode();
        console.log('Connected to Google Speech-to-Text');
      };

      this.websocket.onmessage = (event) => {
        this.handleSTTResponse(JSON.parse(event.data));
      };

      this.websocket.onerror = (error) => {
        console.error('Google STT WebSocket error:', error);
        this.fallbackToMockService();
      };

      this.websocket.onclose = () => {
        this.isConnected = false;
        console.log('Disconnected from Google Speech-to-Text');
      };

    } catch (error) {
      console.error('Failed to connect to Google STT:', error);
      this.fallbackToMockService();
    }
  }

  private sendInitialConfig() {
    if (!this.websocket) return;

    const config = {
      config: {
        encoding: 'WEBM_OPUS',
        sampleRateHertz: 48000,
        languageCode: this.config.languageCode || 'en-US',
        enableSpeakerDiarization: this.config.enableSpeakerDiarization,
        diarizationSpeakerCount: this.config.maxSpeakerCount || 4,
        enableAutomaticPunctuation: true,
        enableWordTimeOffsets: true,
        model: 'latest_long',
        useEnhanced: true,
      },
      interimResults: true,
      singleUtterance: false,
    };

    this.websocket.send(JSON.stringify(config));
  }

  private startIntroductionMode() {
    this.introductionMode = true;
    console.log('Introduction mode active - speakers should say their names');
    
    // Exit introduction mode after 30 seconds
    this.introductionTimeout = setTimeout(() => {
      this.introductionMode = false;
      console.log('Introduction mode ended');
    }, 30000);
  }

  private handleSTTResponse(response: any) {
    if (!response.results) return;

    for (const result of response.results) {
      if (result.alternatives && result.alternatives.length > 0) {
        const alternative = result.alternatives[0];
        const transcript = alternative.transcript;
        
        if (!transcript.trim()) continue;

        const speakerTag = result.speakerTag || 'speaker_unknown';
        const speaker = this.getOrCreateSpeaker(speakerTag);
        
        // Check for name introduction
        const detectedName = this.introductionMode ? this.detectNameIntroduction(transcript) : undefined;
        if (detectedName && speaker) {
          speaker.name = detectedName;
          this.speakers.set(speakerTag, speaker);
          this.notifySpeakerUpdate();
        }

        const segment: TranscriptSegment = {
          id: `stt_${Date.now()}_${Math.random()}`,
          text: transcript,
          timestamp: Date.now(),
          speaker: speaker?.name || `Speaker ${speakerTag}`,
          speakerId: speakerTag,
          isPartial: !result.isFinal,
          confidence: alternative.confidence || 0.9,
          startTime: result.resultEndTime ? Date.now() - (result.resultEndTime * 1000) : undefined,
          endTime: Date.now(),
          isIntroduction: this.introductionMode && !!detectedName,
          detectedName,
        };

        // Update speaker stats
        if (speaker && !segment.isPartial) {
          speaker.totalWords += transcript.split(' ').length;
          speaker.isActive = true;
          this.speakers.set(speakerTag, speaker);
        }

        this.onTranscriptUpdate?.(segment);
      }
    }
  }

  private getOrCreateSpeaker(speakerTag: string): SpeakerProfile {
    let speaker = this.speakers.get(speakerTag);
    
    if (!speaker) {
      const speakerIndex = this.speakers.size;
      speaker = {
        id: speakerTag,
        name: undefined,
        totalWords: 0,
        totalTime: 0,
        color: this.speakerColors[speakerIndex % this.speakerColors.length],
        isActive: false,
      };
      this.speakers.set(speakerTag, speaker);
      this.notifySpeakerUpdate();
    }
    
    return speaker;
  }

  private detectNameIntroduction(transcript: string): string | undefined {
    // Patterns for name introductions
    const patterns = [
      /(?:my name is|i'm|i am|this is|call me)\s+([a-zA-Z]+)/i,
      /^([a-zA-Z]+)(?:\s+here|,|\s+speaking)/i,
      /^hello,?\s+([a-zA-Z]+)/i,
    ];

    for (const pattern of patterns) {
      const match = transcript.match(pattern);
      if (match && match[1]) {
        const name = match[1].trim();
        if (name.length >= 2 && name.length <= 20) {
          console.log(`Detected name introduction: ${name}`);
          return name;
        }
      }
    }
    
    return undefined;
  }

  private notifySpeakerUpdate() {
    const speakerArray = Array.from(this.speakers.values());
    this.onSpeakerUpdate?.(speakerArray);
  }

  private fallbackToMockService() {
    console.log('Falling back to mock transcription service');
    
    // Use existing mock service as fallback
    const mockTranscripts = [
      { text: "Hi, I'm Sarah.", speaker: "Sarah", isIntro: true },
      { text: "Hello, this is Mike speaking.", speaker: "Mike", isIntro: true },
      { text: "I think we should discuss the project timeline.", speaker: "Sarah", isIntro: false },
      { text: "You always say that, but we never actually make progress.", speaker: "Mike", isIntro: false },
      { text: "That's not fair - I've been working on this for weeks.", speaker: "Sarah", isIntro: false },
    ];

    let index = 0;
    const interval = setInterval(() => {
      if (index >= mockTranscripts.length) {
        clearInterval(interval);
        return;
      }

      const mock = mockTranscripts[index];
      const segment: TranscriptSegment = {
        id: `mock_${Date.now()}_${index}`,
        text: mock.text,
        timestamp: Date.now(),
        speaker: mock.speaker,
        speakerId: mock.speaker.toLowerCase(),
        isPartial: false,
        confidence: 0.9,
        isIntroduction: mock.isIntro,
        detectedName: mock.isIntro ? mock.speaker : undefined,
      };

      this.onTranscriptUpdate?.(segment);
      index++;
    }, 3000);
  }

  sendAudioData(audioData: ArrayBuffer) {
    if (this.websocket && this.isConnected) {
      this.websocket.send(audioData);
    }
  }

  stop() {
    if (this.introductionTimeout) {
      clearTimeout(this.introductionTimeout);
    }
    
    if (this.websocket) {
      this.websocket.close();
    }
    
    this.isConnected = false;
    this.speakers.clear();
  }

  getSpeakers(): SpeakerProfile[] {
    return Array.from(this.speakers.values());
  }

  updateConfig(config: Partial<GoogleSTTConfig>) {
    this.config = { ...this.config, ...config };
  }
}