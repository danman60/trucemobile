import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  ScrollView,
} from 'react-native';
import { TranscriptSegment, SpeakerProfile } from '../types';
import { UI_CONFIG } from '../constants';

const { width } = Dimensions.get('window');

interface LiveTranscriptionViewProps {
  segments: TranscriptSegment[];
  speakers: SpeakerProfile[];
  showTranscription: boolean;
}

interface AnimatedSegment extends TranscriptSegment {
  opacity: Animated.Value;
  translateY: Animated.Value;
  isVisible: boolean;
}

export const LiveTranscriptionView: React.FC<LiveTranscriptionViewProps> = ({
  segments,
  speakers,
  showTranscription,
}) => {
  const [animatedSegments, setAnimatedSegments] = useState<AnimatedSegment[]>([]);
  const scrollViewRef = useRef<ScrollView>(null);
  const segmentRefs = useRef<{ [key: string]: AnimatedSegment }>({});

  useEffect(() => {
    segments.forEach(segment => {
      if (!segmentRefs.current[segment.id]) {
        const animatedSegment: AnimatedSegment = {
          ...segment,
          opacity: new Animated.Value(0),
          translateY: new Animated.Value(50),
          isVisible: true,
        };
        
        segmentRefs.current[segment.id] = animatedSegment;
        
        // Animate in
        Animated.parallel([
          Animated.timing(animatedSegment.opacity, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(animatedSegment.translateY, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ]).start();
        
        // Schedule fade out after 30 seconds for non-partial segments
        if (!segment.isPartial) {
          setTimeout(() => {
            Animated.parallel([
              Animated.timing(animatedSegment.opacity, {
                toValue: 0.3,
                duration: 2000,
                useNativeDriver: true,
              }),
              Animated.timing(animatedSegment.translateY, {
                toValue: -20,
                duration: 2000,
                useNativeDriver: true,
              }),
            ]).start(() => {
              animatedSegment.isVisible = false;
              // Clean up old segments
              setTimeout(() => {
                delete segmentRefs.current[segment.id];
              }, 1000);
            });
          }, 30000);
        }
      } else {
        // Update existing segment (for partial updates)
        const existing = segmentRefs.current[segment.id];
        existing.text = segment.text;
        existing.isPartial = segment.isPartial;
        existing.confidence = segment.confidence;
        
        // If it changed from partial to final, reset fade timer
        if (!segment.isPartial && existing.isPartial) {
          setTimeout(() => {
            Animated.parallel([
              Animated.timing(existing.opacity, {
                toValue: 0.3,
                duration: 2000,
                useNativeDriver: true,
              }),
              Animated.timing(existing.translateY, {
                toValue: -20,
                duration: 2000,
                useNativeDriver: true,
              }),
            ]).start(() => {
              existing.isVisible = false;
              setTimeout(() => {
                delete segmentRefs.current[segment.id];
              }, 1000);
            });
          }, 30000);
        }
      }
    });
    
    // Update component state
    const visibleSegments = Object.values(segmentRefs.current)
      .filter(seg => seg.isVisible)
      .sort((a, b) => a.timestamp - b.timestamp);
    
    setAnimatedSegments(visibleSegments);
    
    // Auto-scroll to bottom
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [segments]);

  const getSpeakerColor = (speakerId?: string): string => {
    if (!speakerId) return '#CCCCCC';
    const speaker = speakers.find(s => s.id === speakerId);
    return speaker?.color || '#CCCCCC';
  };

  const getSpeakerName = (segment: TranscriptSegment): string => {
    if (segment.detectedName) return segment.detectedName;
    if (segment.speaker) return segment.speaker;
    
    const speaker = speakers.find(s => s.id === segment.speakerId);
    return speaker?.name || speaker?.id || 'Unknown';
  };

  if (!showTranscription) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Live Transcription</Text>
        <View style={styles.speakerIndicators}>
          {speakers.map(speaker => (
            <View
              key={speaker.id}
              style={[
                styles.speakerDot,
                { backgroundColor: speaker.color },
                speaker.isActive && styles.activeSpeaker,
              ]}
            />
          ))}
        </View>
      </View>
      
      <ScrollView
        ref={scrollViewRef}
        style={styles.transcriptionScroll}
        showsVerticalScrollIndicator={false}
      >
        {animatedSegments.map((segment) => (
          <Animated.View
            key={segment.id}
            style={[
              styles.segmentContainer,
              {
                opacity: segment.opacity,
                transform: [{ translateY: segment.translateY }],
              },
            ]}
          >
            <View style={styles.segmentHeader}>
              <View
                style={[
                  styles.speakerIndicator,
                  { backgroundColor: getSpeakerColor(segment.speakerId) },
                ]}
              />
              <Text style={[
                styles.speakerName,
                { color: getSpeakerColor(segment.speakerId) },
              ]}>
                {getSpeakerName(segment)}
              </Text>
              {segment.isIntroduction && (
                <Text style={styles.introductionTag}>INTRO</Text>
              )}
              {segment.isPartial && (
                <Text style={styles.partialTag}>●</Text>
              )}
            </View>
            
            <Text style={[
              styles.segmentText,
              segment.isPartial && styles.partialText,
              segment.isIntroduction && styles.introductionText,
            ]}>
              {segment.text}
            </Text>
            
            {segment.confidence && (
              <Text style={styles.confidenceText}>
                {Math.round(segment.confidence * 100)}%
              </Text>
            )}
          </Animated.View>
        ))}
      </ScrollView>
      
      {segments.length === 0 && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>
            Speakers should introduce themselves by saying their names
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 80,
    left: 20,
    right: 20,
    height: 300,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: 12,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    paddingBottom: 8,
  },
  headerTitle: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    fontSize: 16,
    fontWeight: 'bold',
  },
  speakerIndicators: {
    flexDirection: 'row',
    gap: 6,
  },
  speakerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    opacity: 0.5,
  },
  activeSpeaker: {
    opacity: 1,
    shadowColor: '#fff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 3,
  },
  transcriptionScroll: {
    flex: 1,
  },
  segmentContainer: {
    marginBottom: 12,
    paddingLeft: 8,
    borderLeftWidth: 2,
    borderLeftColor: 'transparent',
  },
  segmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  speakerIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  speakerName: {
    fontSize: 12,
    fontWeight: 'bold',
    marginRight: 8,
  },
  introductionTag: {
    fontSize: 10,
    color: '#4ECDC4',
    backgroundColor: '#003330',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
    marginRight: 8,
  },
  partialTag: {
    color: '#FFB347',
    fontSize: 12,
    fontWeight: 'bold',
  },
  segmentText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    fontSize: 14,
    lineHeight: 20,
    marginLeft: 12,
  },
  partialText: {
    opacity: 0.7,
    fontStyle: 'italic',
  },
  introductionText: {
    color: '#4ECDC4',
    fontWeight: '500',
  },
  confidenceText: {
    fontSize: 10,
    color: '#888',
    textAlign: 'right',
    marginTop: 2,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: '#888',
    fontSize: 14,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});