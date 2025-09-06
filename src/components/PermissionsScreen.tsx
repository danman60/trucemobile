import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
} from 'react-native';
import { Audio } from 'expo-av';
import { UI_CONFIG } from '../constants';

interface PermissionsScreenProps {
  onPermissionsGranted: () => void;
}

export const PermissionsScreen: React.FC<PermissionsScreenProps> = ({
  onPermissionsGranted,
}) => {
  const requestPermissions = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      
      if (status === 'granted') {
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
          shouldDuckAndroid: true,
          playThroughEarpieceAndroid: false,
        });
        onPermissionsGranted();
      } else {
        Alert.alert(
          'Permission Required',
          'Truce needs microphone access to provide live conversation guidance.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Try Again', onPress: requestPermissions },
          ]
        );
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to request permissions. Please try again.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome to Truce</Text>
      
      <Text style={styles.description}>
        Truce listens to live conversations and provides neutral guidance to help reduce conflict and increase clarity.
      </Text>
      
      <Text style={styles.consentText}>
        By continuing, you consent to audio recording for the duration of your session. All data is stored locally on your device by default.
      </Text>
      
      <Pressable style={styles.button} onPress={requestPermissions}>
        <Text style={styles.buttonText}>Grant Microphone Access</Text>
      </Pressable>
      
      <Text style={styles.privacyNote}>
        Your conversations remain private. Audio is processed in real-time and transcripts are stored locally only.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: UI_CONFIG.FONT_SIZE_EXTRA_LARGE + 8,
    fontWeight: 'bold',
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    textAlign: 'center',
    marginBottom: 30,
  },
  description: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    textAlign: 'center',
    lineHeight: UI_CONFIG.FONT_SIZE_LARGE * UI_CONFIG.LINE_HEIGHT,
    marginBottom: 30,
  },
  consentText: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 4,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    textAlign: 'center',
    lineHeight: (UI_CONFIG.FONT_SIZE_LARGE - 4) * UI_CONFIG.LINE_HEIGHT,
    marginBottom: 40,
    opacity: 0.9,
  },
  button: {
    backgroundColor: UI_CONFIG.HIGH_CONTRAST_COLORS.guidance,
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 8,
    marginBottom: 30,
  },
  buttonText: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.background,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  privacyNote: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 6,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    textAlign: 'center',
    opacity: 0.7,
    fontStyle: 'italic',
  },
});