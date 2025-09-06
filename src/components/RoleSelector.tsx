import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
} from 'react-native';
import { SessionState } from '../types';
import { UI_CONFIG } from '../constants';

interface RoleSelectorProps {
  selectedRole: SessionState['role'];
  onRoleSelect: (role: SessionState['role']) => void;
  onStartSession: () => void;
  onOpenSettings?: () => void;
}

const ROLE_DESCRIPTIONS = {
  mediator: {
    title: 'Mediator',
    description: 'Offers neutral coaching prompts, flags loaded terms, suggests reframes, and monitors talk-time balance.',
    details: 'Best for: Heated discussions, relationship conflicts, negotiations'
  },
  referee: {
    title: 'Referee',
    description: 'Monitors interruptions, tracks speaking time, identifies logical fallacies, and enforces discussion rules.',
    details: 'Best for: Debates, formal discussions, team meetings'
  },
  note_taker: {
    title: 'Note Taker',
    description: 'Captures structured notes, extracts action items with owners and dates, surfaces key decisions.',
    details: 'Best for: Business meetings, planning sessions, project discussions'
  },
  summarizer: {
    title: 'Summarizer',
    description: 'Provides rolling topic summaries and creates executive summaries with decisions and next steps.',
    details: 'Best for: Long meetings, complex discussions, review sessions'
  },
};

export const RoleSelector: React.FC<RoleSelectorProps> = ({
  selectedRole,
  onRoleSelect,
  onStartSession,
  onOpenSettings,
}) => {
  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Select Your Role</Text>
        {onOpenSettings && (
          <Pressable style={styles.settingsButton} onPress={onOpenSettings}>
            <Text style={styles.settingsButtonText}>⚙️ Settings</Text>
          </Pressable>
        )}
      </View>
      <Text style={styles.subtitle}>Choose how Truce should assist in your conversation</Text>
      
      <View style={styles.rolesContainer}>
        {Object.entries(ROLE_DESCRIPTIONS).map(([role, info]) => {
          const isSelected = selectedRole === role;
          const isMediatorMVP = role === 'mediator';
          
          return (
            <Pressable
              key={role}
              style={[
                styles.roleCard,
                isSelected && styles.selectedRoleCard,
                !isMediatorMVP && styles.disabledRoleCard,
              ]}
              onPress={() => isMediatorMVP && onRoleSelect(role as SessionState['role'])}
              disabled={!isMediatorMVP}
            >
              <View style={styles.roleHeader}>
                <Text style={[
                  styles.roleTitle,
                  isSelected && styles.selectedRoleTitle,
                  !isMediatorMVP && styles.disabledText,
                ]}>
                  {info.title}
                </Text>
                {!isMediatorMVP && (
                  <Text style={styles.comingSoonTag}>v1.1</Text>
                )}
              </View>
              
              <Text style={[
                styles.roleDescription,
                isSelected && styles.selectedRoleDescription,
                !isMediatorMVP && styles.disabledText,
              ]}>
                {info.description}
              </Text>
              
              <Text style={[
                styles.roleDetails,
                isSelected && styles.selectedRoleDetails,
                !isMediatorMVP && styles.disabledText,
              ]}>
                {info.details}
              </Text>
            </Pressable>
          );
        })}
      </View>
      
      <Pressable
        style={[styles.startButton, selectedRole && styles.startButtonActive]}
        onPress={onStartSession}
        disabled={!selectedRole}
      >
        <Text style={styles.startButtonText}>
          Start Session as {ROLE_DESCRIPTIONS[selectedRole]?.title}
        </Text>
      </Pressable>
      
      <Text style={styles.footerNote}>
        MVP includes Mediator role only. Additional roles coming in v1.1.
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  title: {
    fontSize: UI_CONFIG.FONT_SIZE_EXTRA_LARGE,
    fontWeight: 'bold',
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    flex: 1,
    textAlign: 'center',
  },
  settingsButton: {
    backgroundColor: '#333',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  settingsButtonText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 8,
  },
  subtitle: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 4,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    textAlign: 'center',
    marginBottom: 30,
    opacity: 0.8,
  },
  rolesContainer: {
    marginBottom: 30,
  },
  roleCard: {
    borderWidth: 2,
    borderColor: '#333',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    backgroundColor: '#111',
  },
  selectedRoleCard: {
    borderColor: UI_CONFIG.HIGH_CONTRAST_COLORS.guidance,
    backgroundColor: '#002220',
  },
  disabledRoleCard: {
    opacity: 0.5,
    backgroundColor: '#0A0A0A',
  },
  roleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  roleTitle: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE,
    fontWeight: 'bold',
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
  },
  selectedRoleTitle: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.guidance,
  },
  disabledText: {
    opacity: 0.5,
  },
  comingSoonTag: {
    fontSize: 12,
    color: '#888',
    backgroundColor: '#222',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  roleDescription: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 6,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    lineHeight: (UI_CONFIG.FONT_SIZE_LARGE - 6) * UI_CONFIG.LINE_HEIGHT,
    marginBottom: 8,
  },
  selectedRoleDescription: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
  },
  roleDetails: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 8,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    fontStyle: 'italic',
    opacity: 0.7,
  },
  selectedRoleDetails: {
    opacity: 0.9,
  },
  startButton: {
    backgroundColor: '#333',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginBottom: 20,
  },
  startButtonActive: {
    backgroundColor: UI_CONFIG.HIGH_CONTRAST_COLORS.guidance,
  },
  startButtonText: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE,
    fontWeight: 'bold',
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    textAlign: 'center',
  },
  footerNote: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 8,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    textAlign: 'center',
    opacity: 0.6,
    fontStyle: 'italic',
  },
});