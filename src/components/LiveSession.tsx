import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  Dimensions,
  ScrollView,
} from 'react-native';
import { SessionState, RoleOutput, SpeakerProfile } from '../types';
import { UI_CONFIG, SESSION_CONFIG } from '../constants';
import { LiveTranscriptionView } from './LiveTranscriptionView';

const { width, height } = Dimensions.get('window');

interface LiveSessionProps {
  sessionState: SessionState;
  speakers: SpeakerProfile[];
  onStop: () => void;
  onPause: () => void;
  onResume: () => void;
  onBookmark: (timestamp: number) => void;
}

export const LiveSession: React.FC<LiveSessionProps> = ({
  sessionState,
  speakers,
  onStop,
  onPause,
  onResume,
  onBookmark,
}) => {
  const [showControls, setShowControls] = useState(false);
  const [showTranscription, setShowTranscription] = useState(true);
  const [currentOutput, setCurrentOutput] = useState<RoleOutput | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (sessionState.outputs.length > 0) {
      const latestOutput = sessionState.outputs[sessionState.outputs.length - 1];
      setCurrentOutput(latestOutput);
      
      if (latestOutput.type === 'alert') {
        triggerPulse();
      }
      
      triggerFadeIn();
    }
  }, [sessionState.outputs]);

  const triggerPulse = () => {
    Animated.sequence([
      Animated.timing(pulseAnim, {
        toValue: 0,
        duration: UI_CONFIG.PULSE_DURATION / 2,
        useNativeDriver: false,
      }),
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: UI_CONFIG.PULSE_DURATION / 2,
        useNativeDriver: false,
      }),
    ]).start();
  };

  const triggerFadeIn = () => {
    fadeAnim.setValue(0);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const formatDuration = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const getOutputBackgroundColor = () => {
    if (!currentOutput) return UI_CONFIG.HIGH_CONTRAST_COLORS.background;
    
    return pulseAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [
        UI_CONFIG.HIGH_CONTRAST_COLORS.background,
        currentOutput.type === 'alert' 
          ? '#330000' 
          : UI_CONFIG.HIGH_CONTRAST_COLORS.background
      ],
    });
  };

  const renderWarmupScreen = () => (
    <View style={styles.warmupContainer}>
      <Text style={styles.warmupTitle}>Warming Up...</Text>
      <Text style={styles.warmupSubtitle}>
        Listening and building context
      </Text>
      <Text style={styles.warmupTimer}>
        {Math.ceil((SESSION_CONFIG.WARMUP_DURATION - 
          (Date.now() - (sessionState.startTime?.getTime() || 0))) / 1000)}s
      </Text>
    </View>
  );

  const renderLiveOutput = () => {
    if (!currentOutput) {
      return (
        <View style={styles.waitingContainer}>
          <Text style={styles.waitingText}>
            Listening...
          </Text>
        </View>
      );
    }

    const isAlert = currentOutput.type === 'alert';
    const isFallacy = currentOutput.type === 'fallacy';
    
    return (
      <Animated.View style={[styles.outputContainer, { opacity: fadeAnim }]}>
        {isAlert && (
          <Text style={styles.alertLabel}>[Alert]</Text>
        )}
        {isFallacy && (
          <Text style={styles.fallacyLabel}>
            [{currentOutput.metadata?.fallacyType || 'Fallacy'}]
          </Text>
        )}
        
        <Text style={[
          styles.outputText,
          isAlert && styles.alertText,
          isFallacy && styles.fallacyText,
        ]}>
          {currentOutput.content}
        </Text>
        
        {currentOutput.metadata?.quote && (
          <Text style={styles.quoteText}>
            "{currentOutput.metadata.quote}"
          </Text>
        )}
      </Animated.View>
    );
  };

  const renderControls = () => {
    if (!showControls) return null;
    
    return (
      <View style={styles.controlsContainer}>
        <View style={styles.controlsRow}>
          <Pressable 
            style={styles.controlButton}
            onPress={sessionState.status === 'paused' ? onResume : onPause}
          >
            <Text style={styles.controlButtonText}>
              {sessionState.status === 'paused' ? 'Resume' : 'Pause'}
            </Text>
          </Pressable>
          
          <Pressable 
            style={styles.controlButton}
            onPress={() => onBookmark(Date.now())}
          >
            <Text style={styles.controlButtonText}>Bookmark</Text>
          </Pressable>
          
          <Pressable 
            style={styles.controlButton}
            onPress={() => setShowTranscription(!showTranscription)}
          >
            <Text style={styles.controlButtonText}>
              {showTranscription ? 'Hide Text' : 'Show Text'}
            </Text>
          </Pressable>
          
          <Pressable 
            style={[styles.controlButton, styles.stopButton]}
            onPress={onStop}
          >
            <Text style={[styles.controlButtonText, styles.stopButtonText]}>
              Stop
            </Text>
          </Pressable>
        </View>
        
        <View style={styles.statusRow}>
          <Text style={styles.statusText}>
            {formatDuration(sessionState.metadata.duration)}
          </Text>
          <Text style={styles.statusText}>
            {sessionState.metadata.wordCount} words
          </Text>
          <Text style={styles.statusText}>
            {sessionState.metadata.alertCount} alerts
          </Text>
        </View>
      </View>
    );
  };

  return (
    <Animated.View style={[
      styles.container,
      { backgroundColor: getOutputBackgroundColor() }
    ]}>
      <Pressable 
        style={styles.mainTouchArea}
        onPress={() => setShowControls(!showControls)}
        onLongPress={() => onBookmark(Date.now())}
      >
        {sessionState.status === 'warming' && renderWarmupScreen()}
        {sessionState.status !== 'warming' && renderLiveOutput()}
      </Pressable>
      
      <LiveTranscriptionView
        segments={sessionState.transcript}
        speakers={speakers}
        showTranscription={showTranscription && sessionState.status !== 'warming'}
      />
      
      {renderControls()}
      
      {sessionState.status === 'paused' && (
        <View style={styles.pausedOverlay}>
          <Text style={styles.pausedText}>PAUSED</Text>
        </View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainTouchArea: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  warmupContainer: {
    alignItems: 'center',
  },
  warmupTitle: {
    fontSize: UI_CONFIG.FONT_SIZE_EXTRA_LARGE,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  warmupSubtitle: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    opacity: 0.8,
    marginBottom: 20,
  },
  warmupTimer: {
    fontSize: UI_CONFIG.FONT_SIZE_EXTRA_LARGE + 8,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.guidance,
    fontWeight: 'bold',
  },
  waitingContainer: {
    alignItems: 'center',
  },
  waitingText: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    opacity: 0.7,
    fontStyle: 'italic',
  },
  outputContainer: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  alertLabel: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 4,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.alert,
    fontWeight: 'bold',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  fallacyLabel: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 4,
    color: '#FFB347',
    fontWeight: 'bold',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  outputText: {
    fontSize: UI_CONFIG.FONT_SIZE_EXTRA_LARGE,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    textAlign: 'center',
    lineHeight: UI_CONFIG.FONT_SIZE_EXTRA_LARGE * UI_CONFIG.LINE_HEIGHT,
    fontWeight: '500',
  },
  alertText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.alert,
  },
  fallacyText: {
    color: '#FFB347',
  },
  quoteText: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 2,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    opacity: 0.7,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 15,
  },
  controlsContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.9)',
    padding: 20,
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 15,
  },
  controlButton: {
    backgroundColor: '#333',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 6,
    minWidth: 80,
  },
  stopButton: {
    backgroundColor: UI_CONFIG.HIGH_CONTRAST_COLORS.alert,
  },
  controlButtonText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 6,
    textAlign: 'center',
    fontWeight: '500',
  },
  stopButtonText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    fontWeight: 'bold',
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statusText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 8,
    opacity: 0.7,
  },
  pausedOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pausedText: {
    fontSize: UI_CONFIG.FONT_SIZE_EXTRA_LARGE + 12,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.alert,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
});