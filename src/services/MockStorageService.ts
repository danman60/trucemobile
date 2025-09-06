import AsyncStorage from '@react-native-async-storage/async-storage';
import { SessionState, TranscriptSegment, RoleOutput, Bookmark } from '../types';

export class MockStorageService {
  private readonly SESSIONS_KEY = 'truce_sessions';

  async initialize() {
    console.log('MockStorageService initialized');
  }

  async saveSession(session: SessionState): Promise<void> {
    try {
      const existingSessions = await this.getAllSessions();
      const updatedSessions = existingSessions.filter(s => s.id !== session.id);
      updatedSessions.push(session);
      
      await AsyncStorage.setItem(this.SESSIONS_KEY, JSON.stringify(updatedSessions));
      console.log('Session saved:', session.id);
    } catch (error) {
      console.error('Failed to save session:', error);
      throw error;
    }
  }

  async getSession(sessionId: string): Promise<SessionState | null> {
    try {
      const sessions = await this.getAllSessions();
      return sessions.find(s => s.id === sessionId) || null;
    } catch (error) {
      console.error('Failed to get session:', error);
      throw error;
    }
  }

  async getAllSessions(): Promise<SessionState[]> {
    try {
      const stored = await AsyncStorage.getItem(this.SESSIONS_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Failed to get all sessions:', error);
      return [];
    }
  }

  async deleteSession(sessionId: string): Promise<void> {
    try {
      const sessions = await this.getAllSessions();
      const filteredSessions = sessions.filter(s => s.id !== sessionId);
      await AsyncStorage.setItem(this.SESSIONS_KEY, JSON.stringify(filteredSessions));
      console.log('Session deleted:', sessionId);
    } catch (error) {
      console.error('Failed to delete session:', error);
      throw error;
    }
  }

  async exportSessionToText(sessionId: string): Promise<string> {
    const session = await this.getSession(sessionId);
    if (!session) throw new Error('Session not found');

    let exportText = `TRUCE SESSION EXPORT\n`;
    exportText += `===================\n\n`;
    exportText += `Session ID: ${session.id}\n`;
    exportText += `Role: ${session.role}\n`;
    exportText += `Start Time: ${session.startTime?.toLocaleString() || 'Unknown'}\n`;
    exportText += `End Time: ${session.endTime?.toLocaleString() || 'Unknown'}\n`;
    exportText += `Duration: ${Math.round(session.metadata.duration / 1000)}s\n`;
    exportText += `Word Count: ${session.metadata.wordCount}\n`;
    exportText += `Alerts: ${session.metadata.alertCount}\n`;
    exportText += `Fallacies: ${session.metadata.fallacyCount}\n\n`;

    exportText += `TRANSCRIPT\n`;
    exportText += `----------\n\n`;

    const finalTranscript = session.transcript.filter(s => !s.isPartial);
    finalTranscript.forEach((segment) => {
      const time = new Date(segment.timestamp).toLocaleTimeString();
      exportText += `[${time}] ${segment.speaker || 'Unknown'}: ${segment.text}\n`;
    });

    if (session.outputs.length > 0) {
      exportText += `\n\nGUIDANCE & ALERTS\n`;
      exportText += `-----------------\n\n`;

      session.outputs.forEach(output => {
        const time = new Date(output.timestamp).toLocaleTimeString();
        const type = output.type.toUpperCase();
        exportText += `[${time}] ${type}: ${output.content}\n`;
        
        if (output.metadata?.quote) {
          exportText += `  Quote: "${output.metadata.quote}"\n`;
        }
        exportText += '\n';
      });
    }

    return exportText;
  }

  async exportSessionToFile(sessionId: string): Promise<string> {
    // For now, just return the text content - file system operations would need platform-specific handling
    return await this.exportSessionToText(sessionId);
  }
}