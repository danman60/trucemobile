import { FactCheckResult } from '../types';
import { SESSION_CONFIG } from '../constants';

export class FactCheckService {
  private isEnabled = false;
  private requestCounter = 0;

  enable() {
    this.isEnabled = true;
    console.log('FactCheckService enabled');
  }

  disable() {
    this.isEnabled = false;
    console.log('FactCheckService disabled');
  }

  async checkClaim(claim: string): Promise<FactCheckResult> {
    if (!this.isEnabled) {
      return {
        verdict: 'cannot_verify',
        responseTime: 0,
      };
    }

    const startTime = Date.now();
    
    try {
      // Simulate fact-checking delay
      await new Promise(resolve => 
        setTimeout(resolve, Math.random() * 2000 + 1000)
      );

      const responseTime = Date.now() - startTime;
      
      // Return early if over budget
      if (responseTime > SESSION_CONFIG.FACT_CHECK_TIMEOUT) {
        return {
          verdict: 'cannot_verify',
          responseTime,
        };
      }

      // Mock fact-checking logic
      const result = this.mockFactCheck(claim);
      
      console.log(`Fact check completed in ${responseTime}ms:`, result);
      return { ...result, responseTime };
      
    } catch (error) {
      console.error('Fact check error:', error);
      return {
        verdict: 'cannot_verify',
        responseTime: Date.now() - startTime,
      };
    }
  }

  private mockFactCheck(claim: string): Omit<FactCheckResult, 'responseTime'> {
    const lowerClaim = claim.toLowerCase();
    
    // Mock patterns for demonstration
    const factPatterns = [
      {
        pattern: /studies show|research indicates|according to experts/i,
        verdict: 'contested' as const,
        source: 'Multiple conflicting studies available',
      },
      {
        pattern: /always|never|everyone|no one/i,
        verdict: 'likely_false' as const,
        source: 'Absolute statements rarely accurate',
      },
      {
        pattern: /\d+%|\d+ percent|majority|most people/i,
        verdict: 'contested' as const,
        source: 'Statistics require verification',
      },
      {
        pattern: /sky is blue|water is wet|sun rises/i,
        verdict: 'likely_true' as const,
        source: 'Generally accepted facts',
      },
    ];

    for (const { pattern, verdict, source } of factPatterns) {
      if (pattern.test(claim)) {
        return {
          verdict,
          source,
          confidence: 0.7 + Math.random() * 0.3,
        };
      }
    }

    // Default response for unmatched claims
    const verdicts: FactCheckResult['verdict'][] = [
      'cannot_verify',
      'contested',
      'cannot_verify',
    ];
    
    const randomVerdict = verdicts[Math.floor(Math.random() * verdicts.length)];
    
    return {
      verdict: randomVerdict,
      source: randomVerdict !== 'cannot_verify' ? 'Mock fact-check source' : undefined,
      confidence: randomVerdict !== 'cannot_verify' ? Math.random() * 0.4 + 0.6 : undefined,
    };
  }

  extractClaims(text: string): string[] {
    // Simple claim extraction - looks for statement patterns
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
    
    const claimPatterns = [
      /studies show|research indicates/i,
      /according to|experts say/i,
      /\d+%|\d+ percent/i,
      /always|never|everyone|no one/i,
      /fact is|truth is|reality is/i,
    ];
    
    return sentences.filter(sentence => 
      claimPatterns.some(pattern => pattern.test(sentence))
    ).map(s => s.trim());
  }

  formatVerdict(result: FactCheckResult): string {
    const verdictTexts = {
      likely_true: '✓ Likely accurate',
      likely_false: '✗ Likely inaccurate', 
      contested: '⚠ Disputed/unclear',
      cannot_verify: '? Unable to verify quickly',
    };

    let output = verdictTexts[result.verdict];
    
    if (result.source && result.verdict !== 'cannot_verify') {
      output += ` (${result.source})`;
    }
    
    return output;
  }

  getStats() {
    return {
      isEnabled: this.isEnabled,
      requestCount: this.requestCounter,
    };
  }
}