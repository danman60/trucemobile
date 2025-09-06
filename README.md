# Truce Mobile MVP

A React Native mobile app that listens to live conversations, transcribes in real-time, and displays neutral mediation guidance to help reduce conflict and increase clarity during dialogue.

## Overview

Truce provides real-time conversation coaching through a single-screen interface showing large, readable text guidance. The MVP focuses on the Mediator role, offering neutral prompts, fallacy detection, and monopolizing alerts to help facilitate healthier discussions.

## Features

### Core Functionality
- **Real-time Audio Processing**: Captures and processes live conversation audio
- **Live Transcription**: Mock transcription service for development (integrates with external STT APIs)
- **Mediator Role**: Neutral coaching prompts and guidance during conversations
- **Large Text Display**: High-contrast, accessible interface optimized for arm's length viewing
- **Single-Screen Focus**: Clean, distraction-free experience during live sessions

### Mediation Capabilities
- **Monopolizing Detection**: Alerts when one speaker dominates conversation (>65% talk time)
- **Fallacy Detection**: Identifies and suggests reframes for common logical fallacies:
  - Ad Hominem attacks
  - Straw Man arguments  
  - False Dichotomies
  - Appeals to Authority
  - Hasty Generalizations
- **Guidance Prompts**: Contextual suggestions like "Reflect what you heard" or "Ask a clarifying question"
- **Alert System**: Visual pulse effects for important notifications with configurable cooldowns

### Data Management
- **Local Storage**: SQLite database stores all transcripts and session data locally
- **Export Functionality**: Export sessions to text format
- **Session Management**: Complete session lifecycle from warmup to save
- **Bookmarking**: Mark important moments during conversations

## Technology Stack

- **React Native**: Cross-platform mobile development with Expo
- **Expo AV**: Audio recording and playback capabilities
- **SQLite**: Local data persistence
- **TypeScript**: Type-safe development
- **Real-time Processing**: Streaming transcript analysis with rolling buffers

## Project Structure

```
src/
├── components/           # React Native components
│   ├── TruceApp.tsx     # Main application container
│   ├── PermissionsScreen.tsx  # Audio permission handling
│   ├── RoleSelector.tsx # Role selection interface
│   └── LiveSession.tsx  # Live session interface
├── services/            # Core business logic
│   ├── SessionManager.ts     # Session orchestration
│   ├── AudioService.ts      # Audio capture
│   ├── TranscriptService.ts # Mock STT service
│   ├── MediatorEngine.ts    # Mediation logic
│   └── StorageService.ts    # Database operations
├── types/              # TypeScript definitions
│   └── index.ts        # Core type definitions
├── constants/          # Configuration constants
│   └── index.ts        # App configuration
└── utils/             # Utility functions
```

## Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Expo CLI (`npm install -g @expo/cli`)
- iOS Simulator (macOS) or Android Emulator

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd truce-mobile
```

2. Install dependencies:
```bash
npm install --legacy-peer-deps
```

3. Start the development server:
```bash
npm start
```

4. Run on your target platform:
```bash
npm run ios      # iOS Simulator
npm run android  # Android Emulator  
npm run web      # Web browser
```

### First Run

1. **Grant Permissions**: Allow microphone access when prompted
2. **Select Role**: Choose "Mediator" (only role available in MVP)
3. **Start Session**: Tap "Start Session as Mediator"
4. **Warmup Phase**: App listens for 30 seconds to build context
5. **Live Guidance**: Receive real-time coaching prompts and alerts
6. **Session Controls**: Tap screen to show/hide controls (Pause, Bookmark, Stop)

## Usage Guide

### Session Flow
- **Idle → Role Selection → Permissions → Warming (30s) → Live → Saved**

### Live Session Controls
- **Tap Screen**: Show/hide session controls
- **Long Press**: Quick bookmark current moment
- **Pause/Resume**: Pause session temporarily
- **Stop**: End and save session with summary

### Mediator Features

#### Monopolizing Alerts
- Triggers when one speaker exceeds 65% talk time in 2-minute window
- 10-second cooldown between alerts
- Suggests "Pause for five seconds, invite the other person to respond"

#### Fallacy Detection
- Pattern-based detection with confidence thresholds
- Shows fallacy type, quote, and neutral reframe
- Example: "Straw Man: 'your logic means...' → Let them clarify their actual position first"

#### Guidance Prompts
- Contextual coaching suggestions
- Examples:
  - "Reflect what you heard, one sentence"
  - "Name the concern, then propose one next step"
  - "Ask a clarifying question about their main point"

## Configuration

### Key Settings (constants/index.ts)
```typescript
SESSION_CONFIG = {
  WARMUP_DURATION: 30000,        // 30s context building
  ROLLING_BUFFER_SECONDS: 60,     // 60s transcript window
  ALERT_COOLDOWN: 10000,         // 10s between alerts
}

MEDIATOR_CONFIG = {
  MONOPOLIZING_THRESHOLD: 0.65,   // 65% talk share trigger
  MONOPOLIZING_WINDOW: 120000,    // 2-minute analysis window
  FALLACY_CONFIDENCE_THRESHOLD: 0.7, // 70% confidence required
}
```

### UI Customization
- High contrast color scheme optimized for readability
- Dynamic font sizing with accessibility support
- Configurable pulse effects for alerts

## Development Notes

### Mock Services
- **TranscriptService**: Simulates real-time STT with predefined conversation data
- **Real Integration**: Replace with actual STT provider (e.g., Google Speech-to-Text, Azure Speech)
- **WebRTC Support**: Architecture ready for streaming audio integration

### Database Schema
- `sessions`: Session metadata and duration info
- `transcript_segments`: Individual speech segments with timestamps
- `role_outputs`: Generated guidance and alerts
- `bookmarks`: User-marked important moments

### Future Enhancements (v1.1+)
- Additional roles: Referee, Note Taker, Summarizer
- Real-time fact-checking integration
- Multi-speaker diarization
- Cloud sync with encryption
- PDF export capabilities
- Multilingual support

## Testing

Run the test suite:
```bash
npm test
```

### Manual Testing Scenarios
1. **Permission Flow**: Deny/grant microphone access
2. **Session Lifecycle**: Complete full session from start to save
3. **Monopolizing Detection**: Simulate unbalanced conversation
4. **Fallacy Triggers**: Test with phrases containing fallacy patterns
5. **Export Functionality**: Generate and verify text exports

## Performance Targets

- **STT Latency**: <300ms for partial transcripts
- **LLM Response**: <500ms first token after speech endpoint
- **UI Updates**: 1-2 second batched updates
- **Memory Usage**: Efficient rolling buffer management
- **Battery**: Optimized for extended session use

## Privacy & Security

- **Local-First**: All data stored locally by default
- **No Cloud Dependencies**: MVP operates offline after initial app download
- **User Consent**: Clear permission requests and data handling policies
- **Transcript Retention**: User-controlled session deletion

## Troubleshooting

### Common Issues

**"Permission denied" errors**
- Ensure microphone permissions are granted
- Check device privacy settings

**"Database not initialized" errors**  
- App should auto-initialize SQLite on first run
- Clear app data and restart if persistent

**Expo CLI issues**
- Update to latest Expo CLI version
- Clear Metro bundler cache: `npx expo start -c`

### Debug Mode
Enable additional logging by setting `__DEV__` environment variable.

## Contributing

### Development Setup
1. Follow installation steps above
2. Create feature branch from main
3. Implement changes with tests
4. Submit pull request with description

### Code Style
- TypeScript strict mode enabled
- ESLint configuration for consistency
- Component-based architecture
- Service layer separation

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Roadmap

### MVP (Current)
- ✅ Mediator role implementation
- ✅ Basic fallacy detection
- ✅ Monopolizing alerts
- ✅ Local storage and export
- ✅ Single-screen interface

### v1.1 (Next)
- [ ] Referee and Note Taker roles
- [ ] Real STT integration
- [ ] Enhanced fact-checking
- [ ] Cloud sync option
- [ ] PDF export

### v2.0 (Future)
- [ ] Multi-language support
- [ ] Advanced analytics
- [ ] Team collaboration features
- [ ] API integrations

## Support

For questions, issues, or feature requests, please open an issue in the repository or contact the development team.

---

*Truce MVP - Bringing clarity and calm to conversations through neutral, real-time guidance.*