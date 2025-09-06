import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Dimensions,
  StatusBar,
  Alert,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SessionState, SpeakerProfile } from '../types';
import { UI_CONFIG, SESSION_CONFIG } from '../constants';
import { SessionManager } from '../services/SessionManager';
import { RoleSelector } from './RoleSelector';
import { LiveSession } from './LiveSession';
import { PermissionsScreen } from './PermissionsScreen';
import { SettingsScreen, LLMConfig } from './SettingsScreen';
import { TestRunner } from '../tests/TestRunner';

const { width, height } = Dimensions.get('window');

interface TruceAppProps {}

export const TruceApp: React.FC<TruceAppProps> = () => {
  const [sessionState, setSessionState] = useState<SessionState>({
    id: '',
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
  });
  
  const [sessionManager] = useState(() => new SessionManager());
  const [speakers, setSpeakers] = useState<SpeakerProfile[]>([]);
  const [hasPermissions, setHasPermissions] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showTests, setShowTests] = useState(false);
  const [llmConfig, setLlmConfig] = useState<LLMConfig | null>(null);
  const [debugTapCount, setDebugTapCount] = useState(0);

  useEffect(() => {
    sessionManager.onStateChange = (newState: SessionState) => {
      setSessionState(newState);
    };
    
    sessionManager.onSpeakerUpdate = (speakerList: SpeakerProfile[]) => {
      setSpeakers(speakerList);
    };
    
    // Auto-load LLM configuration
    loadLLMConfig();
    
    return () => {
      sessionManager.cleanup();
    };
  }, [sessionManager]);

  const loadLLMConfig = async () => {
    try {
      const stored = await AsyncStorage.getItem('llm_config');
      if (stored) {
        const config: LLMConfig = JSON.parse(stored);
        setLlmConfig(config);
        sessionManager.configureLLM(config);
        console.log(`Auto-loaded LLM config: ${config.provider}`);
      }
    } catch (error) {
      console.error('Failed to auto-load LLM config:', error);
    }
  };

  const handleRoleSelect = (role: SessionState['role']) => {
    setSessionState(prev => ({ ...prev, role, status: 'idle' }));
  };

  const handlePermissionsGranted = () => {
    setHasPermissions(true);
  };

  const handleStartSession = async () => {
    try {
      await sessionManager.startSession(sessionState.role);
    } catch (error) {
      Alert.alert('Error', 'Failed to start session. Please try again.');
    }
  };

  const handleStopSession = async () => {
    try {
      await sessionManager.stopSession();
    } catch (error) {
      Alert.alert('Error', 'Failed to stop session properly.');
    }
  };

  const handleDebugTap = () => {
    const newCount = debugTapCount + 1;
    setDebugTapCount(newCount);
    
    if (newCount >= 7) {
      setShowTests(true);
      setDebugTapCount(0);
    }
    
    setTimeout(() => {
      if (debugTapCount === newCount) {
        setDebugTapCount(0);
      }
    }, 2000);
  };

  const renderScreen = () => {
    if (showTests) {
      return (
        <TestRunner onBack={() => setShowTests(false)} />
      );
    }

    if (showSettings) {
      return (
        <SettingsScreen 
          onSave={(config) => {
            setLlmConfig(config);
            sessionManager.configureLLM(config);
            setShowSettings(false);
          }}
          onBack={() => setShowSettings(false)}
          sessionManager={sessionManager}
        />
      );
    }

    if (!hasPermissions) {
      return (
        <PermissionsScreen onPermissionsGranted={handlePermissionsGranted} />
      );
    }

    switch (sessionState.status) {
      case 'idle':
        return (
          <RoleSelector 
            selectedRole={sessionState.role}
            onRoleSelect={handleRoleSelect}
            onStartSession={handleStartSession}
            onOpenSettings={() => setShowSettings(true)}
          />
        );
      
      case 'warming':
      case 'live':
      case 'paused':
        return (
          <LiveSession 
            sessionState={sessionState}
            speakers={speakers}
            onStop={handleStopSession}
            onPause={() => sessionManager.pauseSession()}
            onResume={() => sessionManager.resumeSession()}
            onBookmark={(timestamp) => sessionManager.addBookmark(timestamp)}
          />
        );
      
      case 'saved':
        return (
          <View style={styles.savedScreen}>
            <Pressable onPress={handleDebugTap}>
              <Text style={styles.savedText}>Session Saved</Text>
            </Pressable>
            <Text style={styles.savedSubText}>
              Duration: {Math.round(sessionState.metadata.duration / 1000)}s
            </Text>
            <Text style={styles.savedSubText}>
              Words: {sessionState.metadata.wordCount}
            </Text>
            <Pressable 
              style={styles.newSessionButton}
              onPress={() => setSessionState(prev => ({ 
                ...prev, 
                status: 'idle',
                transcript: [],
                outputs: [],
                bookmarks: []
              }))}
            >
              <Text style={styles.newSessionButtonText}>New Session</Text>
            </Pressable>
          </View>
        );
      
      default:
        return null;
    }
  };

  return (
    <SafeAreaProvider>
      <StatusBar 
        barStyle="light-content" 
        backgroundColor={UI_CONFIG.HIGH_CONTRAST_COLORS.background}
        translucent={false}
      />
      <SafeAreaView style={styles.container}>
        {renderScreen()}
      </SafeAreaView>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: UI_CONFIG.HIGH_CONTRAST_COLORS.background,
  },
  savedScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  savedText: {
    fontSize: UI_CONFIG.FONT_SIZE_EXTRA_LARGE,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    textAlign: 'center',
    marginBottom: 20,
  },
  savedSubText: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    textAlign: 'center',
    marginBottom: 10,
    opacity: 0.8,
  },
  newSessionButton: {
    backgroundColor: UI_CONFIG.HIGH_CONTRAST_COLORS.guidance,
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 8,
    marginTop: 30,
  },
  newSessionButtonText: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.background,
    fontWeight: 'bold',
  },
});