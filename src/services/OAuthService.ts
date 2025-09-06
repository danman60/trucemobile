import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface OAuthConfig {
  provider: 'google' | 'github' | 'microsoft';
  clientId: string;
  redirectUri: string;
  scopes: string[];
}

export interface OAuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  tokenType: string;
}

export class OAuthService {
  private config: OAuthConfig;
  private tokens: OAuthTokens | null = null;

  constructor(config: OAuthConfig) {
    this.config = config;
  }

  async initializeWithStoredTokens(): Promise<boolean> {
    try {
      const stored = await AsyncStorage.getItem(`oauth_tokens_${this.config.provider}`);
      if (stored) {
        this.tokens = JSON.parse(stored);
        
        // Check if tokens are still valid
        if (this.tokens && this.tokens.expiresAt > Date.now()) {
          return true;
        }
        
        // Try to refresh if expired
        if (this.tokens?.refreshToken) {
          return await this.refreshTokens();
        }
      }
    } catch (error) {
      console.error('Failed to load stored OAuth tokens:', error);
    }
    
    return false;
  }

  async authenticateWithOAuth(): Promise<boolean> {
    try {
      const authUrl = this.buildAuthUrl();
      
      // For now, show instructions to manually authenticate
      // In a real app, you'd use a proper OAuth library like expo-auth-session
      Alert.alert(
        'OAuth Authentication Required',
        `Please visit the following URL to authenticate:\n\n${authUrl}\n\nAfter authentication, you'll receive an access token. Please enter it in the API key field.`,
        [
          { text: 'Copy URL', onPress: () => this.copyToClipboard(authUrl) },
          { text: 'OK' }
        ]
      );
      
      return false; // Manual flow for now
      
    } catch (error) {
      console.error('OAuth authentication failed:', error);
      return false;
    }
  }

  private buildAuthUrl(): string {
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      scope: this.config.scopes.join(' '),
      response_type: 'code',
      access_type: 'offline',
      prompt: 'consent',
    });

    const baseUrls = {
      google: 'https://accounts.google.com/o/oauth2/v2/auth',
      github: 'https://github.com/login/oauth/authorize',
      microsoft: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    };

    return `${baseUrls[this.config.provider]}?${params.toString()}`;
  }

  private async copyToClipboard(text: string): Promise<void> {
    // In a real app, you'd use expo-clipboard
    console.log('OAuth URL to copy:', text);
  }

  async exchangeCodeForTokens(code: string): Promise<boolean> {
    try {
      const tokenUrls = {
        google: 'https://oauth2.googleapis.com/token',
        github: 'https://github.com/login/oauth/access_token',
        microsoft: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
      };

      const response = await fetch(tokenUrls[this.config.provider], {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: this.config.clientId,
          client_secret: '', // Should be handled server-side in production
          code,
          grant_type: 'authorization_code',
          redirect_uri: this.config.redirectUri,
        }),
      });

      if (!response.ok) {
        throw new Error(`Token exchange failed: ${response.status}`);
      }

      const data = await response.json();
      
      this.tokens = {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresAt: Date.now() + (data.expires_in * 1000),
        tokenType: data.token_type || 'Bearer',
      };

      await this.storeTokens();
      return true;

    } catch (error) {
      console.error('Failed to exchange code for tokens:', error);
      return false;
    }
  }

  private async refreshTokens(): Promise<boolean> {
    if (!this.tokens?.refreshToken) return false;

    try {
      const tokenUrls = {
        google: 'https://oauth2.googleapis.com/token',
        github: 'https://github.com/login/oauth/access_token',
        microsoft: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
      };

      const response = await fetch(tokenUrls[this.config.provider], {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: this.config.clientId,
          refresh_token: this.tokens.refreshToken,
          grant_type: 'refresh_token',
        }),
      });

      if (!response.ok) {
        throw new Error(`Token refresh failed: ${response.status}`);
      }

      const data = await response.json();
      
      this.tokens = {
        ...this.tokens,
        accessToken: data.access_token,
        expiresAt: Date.now() + (data.expires_in * 1000),
        refreshToken: data.refresh_token || this.tokens.refreshToken,
      };

      await this.storeTokens();
      return true;

    } catch (error) {
      console.error('Failed to refresh tokens:', error);
      return false;
    }
  }

  private async storeTokens(): Promise<void> {
    if (!this.tokens) return;
    
    try {
      await AsyncStorage.setItem(
        `oauth_tokens_${this.config.provider}`,
        JSON.stringify(this.tokens)
      );
    } catch (error) {
      console.error('Failed to store OAuth tokens:', error);
    }
  }

  getAccessToken(): string | null {
    if (!this.tokens) return null;
    
    if (this.tokens.expiresAt <= Date.now()) {
      // Token expired, should refresh
      return null;
    }
    
    return this.tokens.accessToken;
  }

  async logout(): Promise<void> {
    this.tokens = null;
    try {
      await AsyncStorage.removeItem(`oauth_tokens_${this.config.provider}`);
    } catch (error) {
      console.error('Failed to clear OAuth tokens:', error);
    }
  }

  isAuthenticated(): boolean {
    return !!(this.tokens && this.tokens.expiresAt > Date.now());
  }

  static getProviderInfo(provider: string) {
    const providerInfo = {
      google: {
        name: 'Google',
        description: 'Sign in with Google for Speech-to-Text API',
        authUrl: 'https://console.cloud.google.com/apis/credentials',
        scopes: ['https://www.googleapis.com/auth/cloud-platform'],
      },
      github: {
        name: 'GitHub',
        description: 'Sign in with GitHub (for future integrations)',
        authUrl: 'https://github.com/settings/developers',
        scopes: ['user', 'repo'],
      },
      microsoft: {
        name: 'Microsoft',
        description: 'Sign in with Microsoft (for future integrations)',
        authUrl: 'https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps',
        scopes: ['User.Read'],
      },
    };

    return providerInfo[provider as keyof typeof providerInfo];
  }
}