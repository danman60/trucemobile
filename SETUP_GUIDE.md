# Truce Mobile Setup Guide

## Overview
This guide will walk you through setting up the external services required for Truce Mobile to function with real-time speech-to-text and AI-powered mediation capabilities.

## Required External Services

### 1. Google Speech-to-Text API (for live transcription)
Google's Speech-to-Text API provides real-time transcription with speaker diarization.

#### Setup Steps:
1. **Create a Google Cloud Project**
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select an existing one
   - Note your Project ID

2. **Enable the Speech-to-Text API**
   - In the Cloud Console, go to "APIs & Services" → "Library"
   - Search for "Cloud Speech-to-Text API"
   - Click "Enable"

3. **Create API Credentials**
   - Go to "APIs & Services" → "Credentials"
   - Click "Create Credentials" → "API Key"
   - Copy the API key (you'll need this in the app)
   - **Important**: Restrict the API key to only the Speech-to-Text API for security

4. **Configure Billing**
   - Google Speech-to-Text requires a billing account
   - Go to "Billing" in Cloud Console and set up payment
   - Current pricing: ~$0.024 per minute of audio

#### Configuration in App:
- Open Truce Mobile → Settings → Speech-to-Text Configuration
- Enter your Google API Key
- Select language (default: en-US)
- Enable speaker diarization
- Set max speaker count (2-6 speakers recommended)

### 2. OpenAI API (for GPT-powered mediation)
OpenAI's GPT models provide intelligent conversation analysis and mediation guidance.

#### Setup Steps:
1. **Create OpenAI Account**
   - Go to [OpenAI Platform](https://platform.openai.com/)
   - Sign up or log in to your account

2. **Generate API Key**
   - Go to "API Keys" section
   - Click "Create new secret key"
   - Copy the key (starts with `sk-`)
   - **Important**: Store this key securely, it won't be shown again

3. **Add Credit/Billing**
   - Go to "Billing" → "Payment methods"
   - Add a payment method
   - Current pricing: ~$0.002 per 1K tokens for GPT-4

#### Configuration in App:
- Open Truce Mobile → Settings → LLM Configuration
- Select "OpenAI" as provider
- Choose model (GPT-4 recommended for best results)
- Enter your API key
- Click "Test Connection" to verify

### 3. Anthropic Claude API (Alternative LLM)
Anthropic's Claude models offer an alternative to OpenAI with strong reasoning capabilities.

#### Setup Steps:
1. **Create Anthropic Account**
   - Go to [Anthropic Console](https://console.anthropic.com/)
   - Sign up for access (may require waitlist)

2. **Generate API Key**
   - Go to "API Keys" section
   - Create a new key
   - Copy the key

3. **Add Credits**
   - Add billing information
   - Purchase credits for API usage

#### Configuration in App:
- Open Truce Mobile → Settings → LLM Configuration
- Select "Anthropic" as provider
- Choose Claude model (Claude-3-Sonnet recommended)
- Enter your API key
- Test the connection

### 4. Grok API (X.ai) - Alternative LLM
Grok from X.ai provides another LLM option with real-time knowledge.

#### Setup Steps:
1. **Access Grok API**
   - Go to [X.ai API](https://x.ai/api)
   - Request access (currently limited availability)

2. **Get API Key**
   - Once approved, generate an API key
   - Copy the key for use in the app

#### Configuration in App:
- Select "Grok" as provider
- Choose Grok model version
- Enter API key and test

### 5. Local LLM (Ollama) - Self-hosted Option
Run AI models locally using Ollama for privacy and cost control.

#### Setup Steps:
1. **Install Ollama**
   - Go to [Ollama.ai](https://ollama.ai/)
   - Download and install for your platform
   - Start the Ollama service

2. **Download a Model**
   ```bash
   ollama pull llama3
   ollama pull mistral
   ```

3. **Verify Service**
   - Ollama runs on `http://localhost:11434` by default
   - Test with: `curl http://localhost:11434/api/version`

#### Configuration in App:
- Select "Local/Custom" as provider
- Enter base URL (default: `http://localhost:11434`)
- Choose model name (e.g., `llama3`)
- Test connection

## OAuth Authentication (Optional)

### Google OAuth (for Speech-to-Text)
Instead of API keys, you can use OAuth for more secure authentication.

#### Setup Steps:
1. **Create OAuth Credentials**
   - In Google Cloud Console → "Credentials"
   - Click "Create Credentials" → "OAuth client ID"
   - Choose "Android" application type
   - Enter your package name: `com.truceapp.mobile`
   - Download the configuration

2. **Configure in App**
   - Go to Settings → Authentication Method
   - Select "OAuth Sign In"
   - Follow the authentication flow

## Testing Your Setup

### Speech-to-Text Test
1. Configure Google STT API key
2. Start a test session
3. Speak clearly: "Hello, my name is [Your Name]"
4. Verify transcription appears with speaker detection

### LLM Test
1. Configure your chosen LLM provider
2. Click "Test Connection" in settings
3. Verify successful connection message
4. Start a session and have a brief conversation
5. Check for AI guidance appearing on screen

## Troubleshooting

### Common Issues

#### "API Key Invalid" Error
- Double-check the API key is copied correctly
- Verify the key hasn't expired
- Ensure billing is set up for the service

#### "Network Error" 
- Check internet connection
- Verify API endpoints are accessible
- Try switching between WiFi and mobile data

#### "Quota Exceeded"
- Check your usage limits in the provider console
- Add more credits or upgrade your plan
- Monitor usage to avoid unexpected charges

#### "Authentication Failed"
- Re-generate API keys
- Clear app storage and re-enter credentials
- Try OAuth authentication instead

### Performance Tips

#### For Best Speech Recognition:
- Use a quiet environment
- Speak clearly and at moderate pace
- Keep device 1-2 feet from speakers
- Ensure good internet connectivity

#### For Optimal AI Response:
- Choose GPT-4 or Claude-3 for best quality
- Allow 30-second warmup period
- Speak in complete sentences
- Avoid overlapping speech

## Cost Management

### Expected Usage Costs (per hour):
- **Google Speech-to-Text**: ~$1.50/hour
- **OpenAI GPT-4**: ~$0.50-2.00/hour (varies by conversation complexity)
- **Anthropic Claude**: ~$0.40-1.50/hour
- **Local LLM**: Free (after initial setup)

### Cost Optimization:
1. Use local LLM for development/testing
2. Set usage alerts in provider consoles
3. Monitor API usage regularly
4. Consider shorter session lengths
5. Use lower-cost models for less critical use cases

## Security Best Practices

1. **Never share API keys publicly**
2. **Use environment variables for keys**
3. **Enable API key restrictions**
4. **Regular key rotation**
5. **Monitor usage for anomalies**
6. **Use OAuth when available**
7. **Store keys securely on device**

## Getting Support

### Provider Support:
- **Google Cloud**: [Support Center](https://cloud.google.com/support)
- **OpenAI**: [Help Center](https://help.openai.com/)
- **Anthropic**: [Support](https://support.anthropic.com/)

### App-specific Issues:
- Check the GitHub repository for known issues
- Review app logs for error details
- Test with mock services first
- Verify all prerequisites are met

## Development Mode

For development and testing, you can use the app without external services:
1. The app includes mock services that simulate real APIs
2. Mock transcription provides sample conversations
3. Local fallback LLM provides basic guidance
4. All features work offline for testing UI/UX

To switch between mock and real services:
- Configure API keys to enable real services
- Leave API keys empty to use mock services
- Check "Real Services Status" in app settings

---

## Quick Start Checklist

- [ ] Create Google Cloud project and enable Speech-to-Text API
- [ ] Generate Google API key and add billing
- [ ] Create OpenAI account and generate API key
- [ ] Add payment method to OpenAI account
- [ ] Enter API keys in Truce Mobile settings
- [ ] Test Speech-to-Text with name introduction
- [ ] Test LLM connection and response
- [ ] Verify live transcription displays properly
- [ ] Test mediation guidance during conversation
- [ ] Set up usage monitoring and alerts

Once all steps are complete, you'll have a fully functional Truce Mobile installation with real-time AI-powered conversation mediation!