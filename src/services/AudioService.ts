import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { AudioConfig } from '../types';

export class AudioService {
  private recording?: Audio.Recording;
  private audioConfig: AudioConfig;
  private isRecording = false;
  private isPaused = false;

  constructor() {
    this.audioConfig = {
      sampleRate: 16000,
      channels: 1,
      bitRate: 32000,
      format: 'pcm',
    };
  }

  async startRecording(): Promise<void> {
    try {
      if (this.isRecording) {
        await this.stopRecording();
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
        staysActiveInBackground: true,
      });

      this.recording = new Audio.Recording();
      
      const recordingOptions = {
        android: {
          extension: '.m4a',
          outputFormat: Audio.AndroidOutputFormat.MPEG_4,
          audioEncoder: Audio.AndroidAudioEncoder.AAC,
          sampleRate: this.audioConfig.sampleRate,
          numberOfChannels: this.audioConfig.channels,
          bitRate: this.audioConfig.bitRate,
        },
        ios: {
          extension: '.m4a',
          outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
          audioQuality: Audio.IOSAudioQuality.HIGH,
          sampleRate: this.audioConfig.sampleRate,
          numberOfChannels: this.audioConfig.channels,
          bitRate: this.audioConfig.bitRate,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
        web: {
          mimeType: 'audio/webm;codecs=opus',
          bitsPerSecond: this.audioConfig.bitRate,
        },
      };

      await this.recording.prepareToRecordAsync(recordingOptions);
      await this.recording.startAsync();
      
      this.isRecording = true;
      this.isPaused = false;
      
      console.log('Audio recording started');
    } catch (error) {
      console.error('Failed to start audio recording:', error);
      throw error;
    }
  }

  async pauseRecording(): Promise<void> {
    try {
      if (this.recording && this.isRecording && !this.isPaused) {
        await this.recording.pauseAsync();
        this.isPaused = true;
        console.log('Audio recording paused');
      }
    } catch (error) {
      console.error('Failed to pause audio recording:', error);
      throw error;
    }
  }

  async resumeRecording(): Promise<void> {
    try {
      if (this.recording && this.isRecording && this.isPaused) {
        await this.recording.startAsync();
        this.isPaused = false;
        console.log('Audio recording resumed');
      }
    } catch (error) {
      console.error('Failed to resume audio recording:', error);
      throw error;
    }
  }

  async stopRecording(): Promise<string | null> {
    try {
      if (!this.recording || !this.isRecording) {
        return null;
      }

      await this.recording.stopAndUnloadAsync();
      const uri = this.recording.getURI();
      
      this.isRecording = false;
      this.isPaused = false;
      this.recording = undefined;
      
      console.log('Audio recording stopped, URI:', uri);
      return uri;
    } catch (error) {
      console.error('Failed to stop audio recording:', error);
      throw error;
    }
  }

  async getAudioData(): Promise<ArrayBuffer | null> {
    try {
      if (!this.recording || !this.isRecording) {
        return null;
      }

      const uri = this.recording.getURI();
      if (!uri) return null;

      const fileInfo = await FileSystem.getInfoAsync(uri);
      if (!fileInfo.exists) return null;

      const base64Data = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const binaryString = atob(base64Data);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      return bytes.buffer;
    } catch (error) {
      console.error('Failed to get audio data:', error);
      return null;
    }
  }

  getStatus() {
    return {
      isRecording: this.isRecording,
      isPaused: this.isPaused,
      config: this.audioConfig,
    };
  }

  cleanup() {
    if (this.isRecording) {
      this.stopRecording().catch(console.error);
    }
  }
}