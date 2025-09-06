import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  Alert,
  ScrollView,
  Switch,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UI_CONFIG } from '../constants';
import { OAuthService } from '../services/OAuthService';

export interface LLMConfig {
  provider: 'openai' | 'anthropic' | 'grok' | 'local';
  apiKey: string;
  model: string;
  baseUrl?: string;
  isOAuthEnabled?: boolean;
  accessToken?: string;
  refreshToken?: string;
}

interface SettingsScreenProps {
  onSave: (config: LLMConfig) => void;
  onBack: () => void;
  sessionManager?: any;
}

const LLM_PROVIDERS = {
  openai: {
    name: 'OpenAI',
    models: ['gpt-4', 'gpt-4-turbo', 'gpt-3.5-turbo'],
    defaultModel: 'gpt-4',
  },
  anthropic: {
    name: 'Anthropic',
    models: ['claude-3-opus', 'claude-3-sonnet', 'claude-3-haiku'],
    defaultModel: 'claude-3-sonnet',
  },
  grok: {
    name: 'Grok (X.ai)',
    models: ['grok-1', 'grok-1.5'],
    defaultModel: 'grok-1.5',
  },
  local: {
    name: 'Local/Custom',
    models: ['llama-3', 'mistral-7b', 'custom'],
    defaultModel: 'llama-3',
  },
};

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onSave, onBack, sessionManager }) => {
  const [config, setConfig] = useState<LLMConfig>({
    provider: 'openai',
    apiKey: '',
    model: 'gpt-4',
  });
  const [showApiKey, setShowApiKey] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [oauthService, setOAuthService] = useState<OAuthService | null>(null);
  const [isOAuthAuthenticated, setIsOAuthAuthenticated] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const stored = await AsyncStorage.getItem('llm_config');
      if (stored) {
        const parsedConfig = JSON.parse(stored);
        setConfig(parsedConfig);
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async () => {
    try {
      if (!config.apiKey.trim()) {
        Alert.alert('Error', 'API Key is required');
        return;
      }

      await AsyncStorage.setItem('llm_config', JSON.stringify(config));
      
      // Configure the session manager if provided
      if (sessionManager) {
        sessionManager.configureLLM(config);
      }
      
      onSave(config);
      Alert.alert('Success', 'Settings saved successfully');
    } catch (error) {
      console.error('Failed to save settings:', error);
      Alert.alert('Error', 'Failed to save settings');
    }
  };

  const testConnection = async () => {
    if (!config.isOAuthEnabled && !config.apiKey.trim()) {
      Alert.alert('Error', 'Please enter an API key or sign in with OAuth first');
      return;
    }
    
    if (config.isOAuthEnabled && !isOAuthAuthenticated) {
      Alert.alert('Error', 'Please sign in with OAuth first');
      return;
    }

    if (!sessionManager) {
      Alert.alert('Test Connection', 'Connection testing will be available when starting a session');
      return;
    }

    try {
      // Configure the LLM service
      sessionManager.configureLLM(config);
      
      // Test the connection
      const result = await sessionManager.testLLMConnection();
      
      if (result.success) {
        Alert.alert('Success', 'Connection successful! LLM is ready to use.');
      } else {
        Alert.alert('Connection Failed', result.message);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to test connection: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  };

  const updateProvider = (provider: keyof typeof LLM_PROVIDERS) => {
    setConfig({
      ...config,
      provider,
      model: LLM_PROVIDERS[provider].defaultModel,
    });
  };

  const maskApiKey = (key: string) => {
    if (key.length < 8) return key;
    return key.substring(0, 4) + '*'.repeat(key.length - 8) + key.substring(key.length - 4);
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading settings...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Back</Text>
        </Pressable>
        <Text style={styles.title}>LLM Configuration</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Provider</Text>
        {Object.entries(LLM_PROVIDERS).map(([key, provider]) => (
          <Pressable
            key={key}
            style={[
              styles.providerOption,
              config.provider === key && styles.providerSelected,
            ]}
            onPress={() => updateProvider(key as keyof typeof LLM_PROVIDERS)}
          >
            <Text style={[
              styles.providerText,
              config.provider === key && styles.providerSelectedText,
            ]}>
              {provider.name}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Model</Text>
        {LLM_PROVIDERS[config.provider].models.map(model => (
          <Pressable
            key={model}
            style={[
              styles.modelOption,
              config.model === model && styles.modelSelected,
            ]}
            onPress={() => setConfig({ ...config, model })}
          >
            <Text style={[
              styles.modelText,
              config.model === model && styles.modelSelectedText,
            ]}>
              {model}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.section}>
        <View style={styles.inputRow}>
          <Text style={styles.inputLabel}>API Key</Text>
          <Switch
            value={showApiKey}
            onValueChange={setShowApiKey}
            trackColor={{ false: '#333', true: UI_CONFIG.HIGH_CONTRAST_COLORS.guidance }}
            thumbColor={showApiKey ? '#fff' : '#ccc'}
          />
          <Text style={styles.toggleLabel}>Show</Text>
        </View>
        <TextInput
          style={styles.textInput}
          value={config.apiKey}
          onChangeText={(apiKey) => setConfig({ ...config, apiKey })}
          placeholder="Enter your API key"
          placeholderTextColor="#666"
          secureTextEntry={!showApiKey}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {config.apiKey && !showApiKey && (
          <Text style={styles.maskedKey}>{maskApiKey(config.apiKey)}</Text>
        )}
      </View>

      {config.provider === 'local' && (
        <View style={styles.section}>
          <Text style={styles.inputLabel}>Base URL (Optional)</Text>
          <TextInput
            style={styles.textInput}
            value={config.baseUrl || ''}
            onChangeText={(baseUrl) => setConfig({ ...config, baseUrl })}
            placeholder="http://localhost:11434"
            placeholderTextColor="#666"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Authentication Method</Text>
        <View style={styles.authMethodContainer}>
          <Pressable
            style={[
              styles.authMethodOption,
              !config.isOAuthEnabled && styles.authMethodSelected,
            ]}
            onPress={() => setConfig({ ...config, isOAuthEnabled: false })}
          >
            <Text style={[
              styles.authMethodText,
              !config.isOAuthEnabled && styles.authMethodSelectedText,
            ]}>
              API Key
            </Text>
          </Pressable>
          
          <Pressable
            style={[
              styles.authMethodOption,
              config.isOAuthEnabled && styles.authMethodSelected,
            ]}
            onPress={() => setConfig({ ...config, isOAuthEnabled: true })}
          >
            <Text style={[
              styles.authMethodText,
              config.isOAuthEnabled && styles.authMethodSelectedText,
            ]}>
              OAuth Sign In
            </Text>
          </Pressable>
        </View>
        
        {config.isOAuthEnabled && (
          <View style={styles.oauthContainer}>
            <Text style={styles.oauthInfo}>
              OAuth authentication provides secure sign-in without storing API keys locally.
            </Text>
            
            {isOAuthAuthenticated ? (
              <View style={styles.oauthStatusContainer}>
                <Text style={styles.oauthStatusText}>✓ Authenticated with {config.provider}</Text>
                <Pressable
                  style={styles.oauthLogoutButton}
                  onPress={() => {
                    oauthService?.logout();
                    setIsOAuthAuthenticated(false);
                    setConfig({ ...config, accessToken: '', refreshToken: '' });
                  }}
                >
                  <Text style={styles.oauthLogoutText}>Sign Out</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                style={styles.oauthSignInButton}
                onPress={async () => {
                  if (!oauthService) {
                    Alert.alert('Error', 'OAuth service not configured for this provider');
                    return;
                  }
                  
                  const success = await oauthService.authenticateWithOAuth();
                  if (success) {
                    const accessToken = oauthService.getAccessToken();
                    setConfig({ 
                      ...config, 
                      accessToken: accessToken || '',
                      apiKey: accessToken || config.apiKey
                    });
                    setIsOAuthAuthenticated(true);
                  }
                }}
              >
                <Text style={styles.oauthSignInText}>Sign In with {config.provider}</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.helpText}>
          {config.isOAuthEnabled
            ? 'OAuth tokens are stored securely and automatically refreshed as needed.'
            : 'Your API key is stored securely on this device and is only used to communicate with the selected LLM provider.'}
        </Text>
      </View>

      <View style={styles.buttonContainer}>
        <Pressable style={styles.testButton} onPress={testConnection}>
          <Text style={styles.testButtonText}>Test Connection</Text>
        </Pressable>
        
        <Pressable style={styles.saveButton} onPress={saveSettings}>
          <Text style={styles.saveButtonText}>Save Configuration</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: UI_CONFIG.HIGH_CONTRAST_COLORS.background,
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: UI_CONFIG.HIGH_CONTRAST_COLORS.background,
  },
  loadingText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    fontSize: UI_CONFIG.FONT_SIZE_LARGE,
  },
  header: {
    marginBottom: 30,
  },
  backButton: {
    marginBottom: 20,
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
  section: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE,
    fontWeight: 'bold',
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    marginBottom: 15,
  },
  providerOption: {
    backgroundColor: '#222',
    padding: 15,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  providerSelected: {
    backgroundColor: '#003330',
    borderColor: UI_CONFIG.HIGH_CONTRAST_COLORS.guidance,
  },
  providerText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 2,
  },
  providerSelectedText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.guidance,
    fontWeight: 'bold',
  },
  modelOption: {
    backgroundColor: '#1a1a1a',
    padding: 12,
    borderRadius: 6,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  modelSelected: {
    backgroundColor: '#002220',
    borderColor: UI_CONFIG.HIGH_CONTRAST_COLORS.guidance,
  },
  modelText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 4,
  },
  modelSelectedText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.guidance,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 2,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    flex: 1,
  },
  toggleLabel: {
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 4,
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    marginLeft: 5,
  },
  textInput: {
    backgroundColor: '#222',
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    padding: 15,
    borderRadius: 8,
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 2,
    borderWidth: 1,
    borderColor: '#444',
  },
  maskedKey: {
    color: '#888',
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 6,
    marginTop: 5,
    fontStyle: 'italic',
  },
  helpText: {
    color: '#aaa',
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 6,
    lineHeight: (UI_CONFIG.FONT_SIZE_LARGE - 6) * 1.4,
    fontStyle: 'italic',
  },
  buttonContainer: {
    marginTop: 20,
    gap: 15,
  },
  testButton: {
    backgroundColor: '#444',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  testButtonText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    fontSize: UI_CONFIG.FONT_SIZE_LARGE,
    textAlign: 'center',
    fontWeight: '500',
  },
  saveButton: {
    backgroundColor: UI_CONFIG.HIGH_CONTRAST_COLORS.guidance,
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  saveButtonText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.background,
    fontSize: UI_CONFIG.FONT_SIZE_LARGE,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  authMethodContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 15,
  },
  authMethodOption: {
    flex: 1,
    backgroundColor: '#222',
    padding: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  authMethodSelected: {
    backgroundColor: '#003330',
    borderColor: UI_CONFIG.HIGH_CONTRAST_COLORS.guidance,
  },
  authMethodText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 4,
    textAlign: 'center',
  },
  authMethodSelectedText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.guidance,
    fontWeight: 'bold',
  },
  oauthContainer: {
    marginTop: 10,
    padding: 15,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  oauthInfo: {
    color: '#aaa',
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 6,
    marginBottom: 15,
    lineHeight: (UI_CONFIG.FONT_SIZE_LARGE - 6) * 1.3,
  },
  oauthStatusContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  oauthStatusText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.guidance,
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 2,
    fontWeight: '500',
  },
  oauthLogoutButton: {
    backgroundColor: '#444',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  oauthLogoutText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.text,
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 6,
  },
  oauthSignInButton: {
    backgroundColor: UI_CONFIG.HIGH_CONTRAST_COLORS.guidance,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 6,
  },
  oauthSignInText: {
    color: UI_CONFIG.HIGH_CONTRAST_COLORS.background,
    fontSize: UI_CONFIG.FONT_SIZE_LARGE - 2,
    textAlign: 'center',
    fontWeight: 'bold',
  },
});