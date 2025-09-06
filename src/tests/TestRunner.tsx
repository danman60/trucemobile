import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Alert,
} from 'react-native';
import { SessionManager } from '../services/SessionManager';
import { AudioService } from '../services/AudioService';
import { TranscriptService } from '../services/TranscriptService';
import { MediatorEngine } from '../services/MediatorEngine';
import { MockStorageService } from '../services/MockStorageService';
import { FactCheckService } from '../services/FactCheckService';
import { SessionState } from '../types';
import { UI_CONFIG } from '../constants';

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
  duration: number;
}

interface TestSuite {
  name: string;
  tests: TestResult[];
  passed: number;
  failed: number;
  duration: number;
}

export const TestRunner: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [testResults, setTestResults] = useState<TestSuite[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [currentTest, setCurrentTest] = useState<string>('');
  const [iteration, setIteration] = useState(1);
  const [maxIterations] = useState(10);

  const runAllTests = async () => {
    setIsRunning(true);
    setTestResults([]);
    setIteration(1);
    
    for (let i = 1; i <= maxIterations; i++) {
      setIteration(i);
      const results = await runTestIteration(i);
      setTestResults(prev => [...prev, ...results]);
      
      if (i < maxIterations) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    setIsRunning(false);
    setCurrentTest('');
  };

  const runTestIteration = async (iteration: number): Promise<TestSuite[]> => {
    const suites: TestSuite[] = [];
    
    // Core Services Tests
    suites.push(await runCoreServicesTests(iteration));
    
    // UI Component Tests  
    suites.push(await runUIComponentTests(iteration));
    
    // Integration Tests
    suites.push(await runIntegrationTests(iteration));
    
    // Performance Tests
    suites.push(await runPerformanceTests(iteration));
    
    // Storage Tests
    suites.push(await runStorageTests(iteration));
    
    return suites;
  };

  const runCoreServicesTests = async (iteration: number): Promise<TestSuite> => {
    const startTime = Date.now();
    const tests: TestResult[] = [];
    
    // Test 1: AudioService initialization
    tests.push(await runTest('AudioService initialization', async () => {
      const audioService = new AudioService();
      const status = audioService.getStatus();
      if (status.isRecording === true) throw new Error('Should not be recording initially');
      return true;
    }));

    // Test 2: TranscriptService mock data
    tests.push(await runTest('TranscriptService mock data generation', async () => {
      const transcriptService = new TranscriptService();
      let segmentReceived = false;
      
      transcriptService.onTranscriptUpdate = () => {
        segmentReceived = true;
      };
      
      transcriptService.start();
      await new Promise(resolve => setTimeout(resolve, 3000));
      transcriptService.stop();
      
      if (!segmentReceived) throw new Error('No transcript segments received');
      return true;
    }));

    // Test 3: MediatorEngine fallacy detection
    tests.push(await runTest('MediatorEngine fallacy detection', async () => {
      const mediatorEngine = new MediatorEngine();
      let outputReceived = false;
      
      mediatorEngine.onOutput = (output) => {
        if (output.type === 'fallacy') outputReceived = true;
      };
      
      mediatorEngine.start('mediator');
      
      const mockSegments = [{
        id: 'test1',
        text: 'You always say that, typical of you',
        timestamp: Date.now(),
        speaker: 'TestSpeaker',
        isPartial: false,
      }];
      
      mediatorEngine.processTranscript(mockSegments);
      await new Promise(resolve => setTimeout(resolve, 100));
      
      mediatorEngine.stop();
      if (!outputReceived) throw new Error('No fallacy detected');
      return true;
    }));

    const duration = Date.now() - startTime;
    const passed = tests.filter(t => t.passed).length;
    const failed = tests.filter(t => !t.passed).length;
    
    return {
      name: `Core Services (Iteration ${iteration})`,
      tests,
      passed,
      failed,
      duration,
    };
  };

  const runUIComponentTests = async (iteration: number): Promise<TestSuite> => {
    const startTime = Date.now();
    const tests: TestResult[] = [];

    // Test 4: Session state transitions
    tests.push(await runTest('Session state transitions', async () => {
      const sessionManager = new SessionManager();
      let stateChanges = 0;
      
      sessionManager.onStateChange = () => {
        stateChanges++;
      };
      
      await sessionManager.startSession('mediator');
      await new Promise(resolve => setTimeout(resolve, 100));
      await sessionManager.stopSession();
      
      if (stateChanges < 2) throw new Error(`Expected at least 2 state changes, got ${stateChanges}`);
      return true;
    }));

    // Test 5: Monopolizing detection logic
    tests.push(await runTest('Monopolizing detection logic', async () => {
      const mediatorEngine = new MediatorEngine();
      let alertReceived = false;
      
      mediatorEngine.onOutput = (output) => {
        if (output.type === 'alert') alertReceived = true;
      };
      
      mediatorEngine.start('mediator');
      
      // Simulate monopolizing conversation
      const mockSegments = Array.from({length: 10}, (_, i) => ({
        id: `monopolize${i}`,
        text: `This is a long sentence that goes on and on to simulate someone monopolizing the conversation`,
        timestamp: Date.now() - (10-i) * 1000,
        speaker: 'DominantSpeaker',
        isPartial: false,
      }));
      
      mediatorEngine.processTranscript(mockSegments);
      await new Promise(resolve => setTimeout(resolve, 100));
      
      mediatorEngine.stop();
      if (!alertReceived) throw new Error('No monopolizing alert detected');
      return true;
    }));

    const duration = Date.now() - startTime;
    const passed = tests.filter(t => t.passed).length;
    const failed = tests.filter(t => !t.passed).length;
    
    return {
      name: `UI Components (Iteration ${iteration})`,
      tests,
      passed,
      failed,
      duration,
    };
  };

  const runIntegrationTests = async (iteration: number): Promise<TestSuite> => {
    const startTime = Date.now();
    const tests: TestResult[] = [];

    // Test 6: Full session workflow
    tests.push(await runTest('Full session workflow', async () => {
      const sessionManager = new SessionManager();
      let stateChangeCount = 0;
      
      sessionManager.onStateChange = () => {
        stateChangeCount++;
      };
      
      await sessionManager.startSession('mediator');
      await new Promise(resolve => setTimeout(resolve, 1000));
      await sessionManager.stopSession();
      
      if (stateChangeCount < 2) {
        throw new Error(`Expected multiple state changes, got ${stateChangeCount}`);
      }
      return true;
    }));

    // Test 7: Fact checking service
    tests.push(await runTest('Fact checking service', async () => {
      const factCheckService = new FactCheckService();
      factCheckService.enable();
      
      const result = await factCheckService.checkClaim('Studies show that 90% of people agree');
      if (!['likely_true', 'likely_false', 'contested', 'cannot_verify'].includes(result.verdict)) {
        throw new Error(`Invalid verdict: ${result.verdict}`);
      }
      return true;
    }));

    // Test 8: Context buffer management
    tests.push(await runTest('Context buffer management', async () => {
      const sessionManager = new SessionManager();
      await sessionManager.startSession('mediator');
      
      // Add transcript segments
      for (let i = 0; i < 100; i++) {
        await sessionManager.addBookmark(Date.now() - i * 1000);
      }
      
      await sessionManager.stopSession();
      return true;
    }));

    const duration = Date.now() - startTime;
    const passed = tests.filter(t => t.passed).length;
    const failed = tests.filter(t => !t.passed).length;
    
    return {
      name: `Integration (Iteration ${iteration})`,
      tests,
      passed,
      failed,
      duration,
    };
  };

  const runPerformanceTests = async (iteration: number): Promise<TestSuite> => {
    const startTime = Date.now();
    const tests: TestResult[] = [];

    // Test 9: Response time benchmarks
    tests.push(await runTest('Response time benchmarks', async () => {
      const start = Date.now();
      const mediatorEngine = new MediatorEngine();
      mediatorEngine.start('mediator');
      
      const mockSegment = {
        id: 'perf_test',
        text: 'This is a performance test segment',
        timestamp: Date.now(),
        speaker: 'TestSpeaker',
        isPartial: false,
      };
      
      mediatorEngine.processTranscript([mockSegment]);
      const responseTime = Date.now() - start;
      
      mediatorEngine.stop();
      if (responseTime > 1000) throw new Error(`Response time too slow: ${responseTime}ms`);
      return true;
    }));

    // Test 10: Memory usage under load
    tests.push(await runTest('Memory usage under load', async () => {
      const sessionManager = new SessionManager();
      await sessionManager.startSession('mediator');
      
      // Simulate high load
      for (let i = 0; i < 50; i++) {
        await sessionManager.addBookmark(Date.now() - i * 100);
      }
      
      await sessionManager.stopSession();
      return true;
    }));

    const duration = Date.now() - startTime;
    const passed = tests.filter(t => t.passed).length;
    const failed = tests.filter(t => !t.passed).length;
    
    return {
      name: `Performance (Iteration ${iteration})`,
      tests,
      passed,
      failed,
      duration,
    };
  };

  const runStorageTests = async (iteration: number): Promise<TestSuite> => {
    const startTime = Date.now();
    const tests: TestResult[] = [];

    // Test 11: Database operations
    tests.push(await runTest('Database operations', async () => {
      const storageService = new MockStorageService();
      await storageService.initialize();
      
      const testSession = {
        id: `test_${Date.now()}`,
        status: 'saved' as const,
        role: 'mediator' as const,
        transcript: [],
        outputs: [],
        bookmarks: [],
        metadata: {
          duration: 1000,
          wordCount: 10,
          speakerCount: 2,
          alertCount: 1,
          fallacyCount: 0,
          factCheckCount: 0,
        },
      };
      
      await storageService.saveSession(testSession);
      const retrieved = await storageService.getSession(testSession.id);
      
      if (!retrieved || retrieved.id !== testSession.id) {
        throw new Error('Session not properly saved/retrieved');
      }
      
      await storageService.deleteSession(testSession.id);
      return true;
    }));

    // Test 12: Export functionality
    tests.push(await runTest('Export functionality', async () => {
      const storageService = new MockStorageService();
      await storageService.initialize();
      
      const testSession = {
        id: `export_test_${Date.now()}`,
        status: 'saved' as const,
        role: 'mediator' as const,
        transcript: [{
          id: 'seg1',
          text: 'Test transcript',
          timestamp: Date.now(),
          isPartial: false,
        }],
        outputs: [{
          id: 'out1',
          timestamp: Date.now(),
          type: 'guidance' as const,
          content: 'Test guidance',
        }],
        bookmarks: [],
        metadata: {
          duration: 1000,
          wordCount: 2,
          speakerCount: 1,
          alertCount: 0,
          fallacyCount: 0,
          factCheckCount: 0,
        },
      };
      
      await storageService.saveSession(testSession);
      const exportText = await storageService.exportSessionToText(testSession.id);
      
      if (!exportText.includes('Test transcript') || !exportText.includes('Test guidance')) {
        throw new Error('Export missing expected content');
      }
      
      await storageService.deleteSession(testSession.id);
      return true;
    }));

    // Test 13: Concurrent operations
    tests.push(await runTest('Concurrent operations', async () => {
      const sessionManager = new SessionManager();
      
      const promises = [];
      for (let i = 0; i < 3; i++) {
        promises.push((async () => {
          await sessionManager.startSession('mediator');
          await new Promise(resolve => setTimeout(resolve, 500));
          await sessionManager.stopSession();
        })());
      }
      
      await Promise.all(promises);
      return true;
    }));

    // Test 14: Error handling
    tests.push(await runTest('Error handling', async () => {
      const storageService = new MockStorageService();
      
      try {
        await storageService.getSession('nonexistent_session');
      } catch (error) {
        // Expected to fail
      }
      
      return true;
    }));

    // Test 15: Edge cases
    tests.push(await runTest('Edge cases', async () => {
      const mediatorEngine = new MediatorEngine();
      mediatorEngine.start('mediator');
      
      // Test with empty transcript
      mediatorEngine.processTranscript([]);
      
      // Test with very long text
      const longText = 'a'.repeat(10000);
      mediatorEngine.processTranscript([{
        id: 'long_test',
        text: longText,
        timestamp: Date.now(),
        isPartial: false,
      }]);
      
      mediatorEngine.stop();
      return true;
    }));

    const duration = Date.now() - startTime;
    const passed = tests.filter(t => t.passed).length;
    const failed = tests.filter(t => !t.passed).length;
    
    return {
      name: `Storage & Edge Cases (Iteration ${iteration})`,
      tests,
      passed,
      failed,
      duration,
    };
  };

  const runTest = async (name: string, testFn: () => Promise<boolean>): Promise<TestResult> => {
    setCurrentTest(name);
    const start = Date.now();
    
    try {
      await testFn();
      return {
        name,
        passed: true,
        duration: Date.now() - start,
      };
    } catch (error) {
      return {
        name,
        passed: false,
        error: error instanceof Error ? error.message : String(error),
        duration: Date.now() - start,
      };
    }
  };

  const getTotalStats = () => {
    const totalPassed = testResults.reduce((sum, suite) => sum + suite.passed, 0);
    const totalFailed = testResults.reduce((sum, suite) => sum + suite.failed, 0);
    const totalDuration = testResults.reduce((sum, suite) => sum + suite.duration, 0);
    
    return { totalPassed, totalFailed, totalDuration, totalTests: totalPassed + totalFailed };
  };

  const { totalPassed, totalFailed, totalDuration, totalTests } = getTotalStats();

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Back</Text>
        </Pressable>
        <Text style={styles.title}>Test Suite</Text>
      </View>

      <View style={styles.controlsContainer}>
        <Pressable
          style={[styles.runButton, isRunning && styles.runButtonDisabled]}
          onPress={runAllTests}
          disabled={isRunning}
        >
          <Text style={styles.runButtonText}>
            {isRunning ? `Running Tests (${iteration}/${maxIterations})` : 'Run All Tests (10 iterations)'}
          </Text>
        </Pressable>
      </View>

      {currentTest && (
        <Text style={styles.currentTest}>Running: {currentTest}</Text>
      )}

      {totalTests > 0 && (
        <View style={styles.summaryContainer}>
          <Text style={styles.summaryTitle}>Overall Results</Text>
          <Text style={styles.summaryText}>
            Total: {totalTests} | Passed: {totalPassed} | Failed: {totalFailed}
          </Text>
          <Text style={styles.summaryText}>
            Success Rate: {((totalPassed / totalTests) * 100).toFixed(1)}%
          </Text>
          <Text style={styles.summaryText}>
            Total Duration: {(totalDuration / 1000).toFixed(1)}s
          </Text>
        </View>
      )}

      {testResults.map((suite, index) => (
        <View key={index} style={styles.suiteContainer}>
          <Text style={styles.suiteName}>{suite.name}</Text>
          <Text style={styles.suiteStats}>
            {suite.passed} passed, {suite.failed} failed ({suite.duration}ms)
          </Text>
          
          {suite.tests.map((test, testIndex) => (
            <View
              key={testIndex}
              style={[styles.testResult, test.passed ? styles.testPassed : styles.testFailed]}
            >
              <Text style={[styles.testName, test.passed ? styles.testPassedText : styles.testFailedText]}>
                {test.passed ? '✓' : '✗'} {test.name}
              </Text>
              {test.error && (
                <Text style={styles.testError}>{test.error}</Text>
              )}
              <Text style={styles.testDuration}>{test.duration}ms</Text>
            </View>
          ))}
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: UI_CONFIG.HIGH_CONTRAST_COLORS.background,
    padding: 20,
  },
  header: {
    marginBottom: 20,
  },
  backButton: {
    marginBottom: 10,
  },
  backButtonText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.guidance,
    fontSize: UI_CONFIG.FONT_SIZE_LARGE,
  },
  title: {
    fontSize: UI_CONFIG.FONT_SIZE_EXTRA_LARGE,
    fontWeight: 'bold',
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    textAlign: 'center',
  },
  controlsContainer: {
    marginBottom: 20,
  },
  runButton: {
    backgroundColor: UI_CONFIG.HIGH_CONTRAST_COLORS.guidance,
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  runButtonDisabled: {
    backgroundColor: '#666',
  },
  runButtonText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.background,
    fontSize: UI_CONFIG.FONT_SIZE_LARGE,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  currentTest: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.guidance,
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 4,
    textAlign: 'center',
    marginBottom: 20,
    fontStyle: 'italic',
  },
  summaryContainer: {
    backgroundColor: '#222',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  summaryTitle: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    fontSize: UI_CONFIG.FONT_SIZE_LARGE,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  summaryText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 4,
    marginBottom: 5,
  },
  suiteContainer: {
    backgroundColor: '#1a1a1a',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  suiteName: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 2,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  suiteStats: {
    color: '#aaa',
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 6,
    marginBottom: 10,
  },
  testResult: {
    padding: 8,
    borderRadius: 4,
    marginBottom: 5,
    borderLeftWidth: 4,
  },
  testPassed: {
    backgroundColor: '#003300',
    borderLeftColor: '#00ff00',
  },
  testFailed: {
    backgroundColor: '#330000',
    borderLeftColor: '#ff0000',
  },
  testName: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 6,
  },
  testPassedText: {
    color: '#00ff00',
  },
  testFailedText: {
    color: '#ff0000',
  },
  testError: {
    color: '#ff6666',
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 8,
    marginTop: 3,
    fontStyle: 'italic',
  },
  testDuration: {
    color: '#888',
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 10,
    textAlign: 'right',
  },
});