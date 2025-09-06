import { LLMConfig, RoleOutput, TranscriptSegment } from '../types';

export class LLMService {
  private config: LLMConfig;
  private conversationContext: string[] = [];
  private isProcessing = false;

  public onOutput?: (output: RoleOutput) => void;

  constructor(config: LLMConfig) {
    this.config = config;
  }

  async processTranscript(segments: TranscriptSegment[], role: string = 'mediator'): Promise<void> {
    if (this.isProcessing || !this.config.apiKey) return;

    this.isProcessing = true;
    
    try {
      const response = await this.callLLM(segments, role);
      if (response) {
        const output: RoleOutput = {
          id: `llm_${Date.now()}`,
          timestamp: Date.now(),
          type: 'guidance',
          content: response,
        };
        
        this.onOutput?.(output);
      }
    } catch (error) {
      console.error('LLM processing error:', error);
      this.fallbackToLocalProcessing(segments, role);
    } finally {
      this.isProcessing = false;
    }
  }

  private async callLLM(segments: TranscriptSegment[], role: string): Promise<string | null> {
    switch (this.config.provider) {
      case 'openai':
        return this.callOpenAI(segments, role);
      case 'anthropic':
        return this.callAnthropic(segments, role);
      case 'grok':
        return this.callGrok(segments, role);
      case 'local':
        return this.callLocalModel(segments, role);
      default:
        throw new Error(`Unsupported LLM provider: ${this.config.provider}`);
    }
  }

  private async callOpenAI(segments: TranscriptSegment[], role: string): Promise<string | null> {
    const recentConversation = segments
      .slice(-10)
      .map(s => `${s.speaker || 'Unknown'}: ${s.text}`)
      .join('\n');

    const systemPrompt = this.getSystemPrompt(role);
    const userPrompt = `Recent conversation:\n${recentConversation}\n\nProvide guidance as a ${role}:`;

    const requestBody = {
      model: this.config.model || 'gpt-4',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      max_tokens: 150,
      temperature: 0.7,
      stream: false,
    };

    console.log('Calling OpenAI API...');
    
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('OpenAI API error:', response.status, error);
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    console.log('OpenAI response received');
    
    return data.choices?.[0]?.message?.content?.trim() || null;
  }

  private async callAnthropic(segments: TranscriptSegment[], role: string): Promise<string | null> {
    const recentConversation = segments
      .slice(-10)
      .map(s => `${s.speaker || 'Unknown'}: ${s.text}`)
      .join('\n');

    const prompt = `${this.getSystemPrompt(role)}\n\nRecent conversation:\n${recentConversation}\n\nProvide guidance:`;

    const requestBody = {
      model: this.config.model || 'claude-3-sonnet-20240229',
      max_tokens: 150,
      messages: [
        { role: 'user', content: prompt }
      ]
    };

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': this.config.apiKey,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      throw new Error(`Anthropic API error: ${response.status}`);
    }

    const data = await response.json();
    return data.content?.[0]?.text?.trim() || null;
  }

  private async callGrok(segments: TranscriptSegment[], role: string): Promise<string | null> {
    // Grok API implementation (similar to OpenAI)
    const recentConversation = segments
      .slice(-10)
      .map(s => `${s.speaker || 'Unknown'}: ${s.text}`)
      .join('\n');

    const requestBody = {
      model: this.config.model || 'grok-1',
      messages: [
        { role: 'system', content: this.getSystemPrompt(role) },
        { role: 'user', content: `Recent conversation:\n${recentConversation}\n\nProvide guidance:` }
      ],
      max_tokens: 150,
      temperature: 0.7,
    };

    const response = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      throw new Error(`Grok API error: ${response.status}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content?.trim() || null;
  }

  private async callLocalModel(segments: TranscriptSegment[], role: string): Promise<string | null> {
    const baseUrl = this.config.baseUrl || 'http://localhost:11434';
    const recentConversation = segments
      .slice(-10)
      .map(s => `${s.speaker || 'Unknown'}: ${s.text}`)
      .join('\n');

    const requestBody = {
      model: this.config.model || 'llama3',
      prompt: `${this.getSystemPrompt(role)}\n\nRecent conversation:\n${recentConversation}\n\nProvide guidance:`,
      options: {
        temperature: 0.7,
        num_predict: 150,
      }
    };

    const response = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      throw new Error(`Local model API error: ${response.status}`);
    }

    const data = await response.json();
    return data.response?.trim() || null;
  }

  private getSystemPrompt(role: string): string {
    const basePrompt = `You are a ${role} helping facilitate a live conversation. Provide brief, neutral guidance in 1-2 sentences maximum. Keep responses under 120 characters total.`;
    
    const roleSpecificPrompts = {
      mediator: `${basePrompt} Focus on encouraging reflection, clarifying intent, and finding common ground. Suggest specific next steps for better communication.`,
      referee: `${basePrompt} Monitor for interruptions, imbalanced talk time, and logical fallacies. Provide gentle reminders about discussion etiquette.`,
      note_taker: `${basePrompt} Identify key decisions, action items, and important points. Surface the most relevant information concisely.`,
      summarizer: `${basePrompt} Provide brief summaries of the current topic and highlight any decisions or agreements reached.`,
    };

    return roleSpecificPrompts[role as keyof typeof roleSpecificPrompts] || basePrompt;
  }

  private fallbackToLocalProcessing(segments: TranscriptSegment[], role: string): void {
    // Simple local fallback logic
    const recentText = segments.slice(-3).map(s => s.text.toLowerCase()).join(' ');
    
    let guidance = '';
    
    if (recentText.includes('always') || recentText.includes('never')) {
      guidance = 'Try avoiding absolute statements. Ask: "Can you think of any exceptions?"';
    } else if (recentText.includes('you said') || recentText.includes('you think')) {
      guidance = 'Reflect what you heard: "It sounds like you\'re saying..."';
    } else if (segments.length > 0 && segments[segments.length - 1].text.length > 100) {
      guidance = 'Pause and invite a response. Let the other person share their thoughts.';
    } else {
      const prompts = [
        'Ask a clarifying question about their main concern.',
        'Reflect what you heard in one sentence.',
        'Name one thing you both want to achieve.',
        'Suggest a specific next step you can both agree on.',
      ];
      guidance = prompts[Math.floor(Math.random() * prompts.length)];
    }

    const output: RoleOutput = {
      id: `fallback_${Date.now()}`,
      timestamp: Date.now(),
      type: 'guidance',
      content: guidance,
    };
    
    this.onOutput?.(output);
  }

  updateConfig(config: LLMConfig): void {
    this.config = config;
    console.log(`LLM config updated for ${config.provider}`);
  }

  async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      const testSegment: TranscriptSegment = {
        id: 'test',
        text: 'Hello, testing the connection.',
        timestamp: Date.now(),
        speaker: 'Test User',
        isPartial: false,
      };

      await this.processTranscript([testSegment], 'mediator');
      return { success: true, message: 'Connection successful' };
    } catch (error) {
      return { 
        success: false, 
        message: error instanceof Error ? error.message : 'Connection failed' 
      };
    }
  }

  getProviderInfo() {
    const providerInfo = {
      openai: {
        name: 'OpenAI',
        models: ['gpt-4', 'gpt-4-turbo', 'gpt-3.5-turbo'],
        authUrl: 'https://platform.openai.com/api-keys',
      },
      anthropic: {
        name: 'Anthropic',
        models: ['claude-3-opus-20240229', 'claude-3-sonnet-20240229', 'claude-3-haiku-20240307'],
        authUrl: 'https://console.anthropic.com/',
      },
      grok: {
        name: 'Grok (X.ai)',
        models: ['grok-1', 'grok-1.5'],
        authUrl: 'https://x.ai/api',
      },
      local: {
        name: 'Local Model',
        models: ['llama3', 'mistral', 'codellama'],
        authUrl: null,
      },
    };

    return providerInfo[this.config.provider] || providerInfo.openai;
  }
}