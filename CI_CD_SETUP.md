# Truce Mobile CI/CD Setup Guide

## 🚀 Automated Build Pipeline Configuration

Your repository now includes **three different CI/CD options** for automated builds. Choose the one that best fits your workflow:

## Option A: GitHub Actions (Recommended)

### ✅ **Already Configured Files:**
- `.github/workflows/eas-build.yml` - Complete GitHub Actions workflow
- `eas.json` - Enhanced with latest images and proper profiles

### 🔧 **Setup Steps:**

1. **Get Expo Token:**
   ```bash
   npx expo login
   npx expo whoami --token
   ```

2. **Add GitHub Secret:**
   - Go to: https://github.com/danman60/trucemobile/settings/secrets/actions
   - Click "New repository secret"
   - Name: `EXPO_TOKEN`
   - Value: [your expo token from step 1]

3. **Test the Workflow:**
   - Push to main branch or create a PR
   - Builds will trigger automatically
   - Manual builds: Go to Actions tab → "EAS Build and Deploy" → "Run workflow"

### 🎯 **Build Triggers:**
- **Auto builds**: Every push to `main` (preview profile)
- **Manual builds**: Workflow dispatch with platform/profile selection
- **Production builds**: Git tags starting with `v` (e.g., `v1.0.0`)

## Option B: EAS Workflows (Expo Native)

### ✅ **Already Configured Files:**
- `.eas/workflows/create-builds.yml` - EAS native workflows

### 🔧 **Setup Steps:**

1. **Link GitHub in EAS Dashboard:**
   - Go to: https://expo.dev/accounts/danman60/projects/trucemobile/settings
   - Connect GitHub repository
   - Enable EAS Workflows

2. **Activate Workflows:**
   ```bash
   eas workflow:configure
   ```

### 🎯 **Build Triggers:**
- **Preview builds**: Push to `main` branch
- **Production builds**: Git tags starting with `v`
- **Auto submit**: Production builds auto-submit to stores

## Option C: Direct EAS Dashboard (Manual)

1. **Link Repository:**
   - EAS Dashboard → Project Settings → GitHub
   - Add build triggers for push/tag/PR events

2. **Configure Build Triggers:**
   - Push to main → Preview builds
   - Tags v* → Production builds
   - Enable "Submit to store after build"

## 📱 **Build Profiles Explained**

### **Development Profile:**
- Development client builds
- Internal distribution only
- Fast iteration for debugging

### **Preview Profile** (Default for CI):
- APK builds (Android) + IPA (iOS)
- Internal distribution
- QR code sharing for testing
- **Triggered by**: Push to main

### **Production Profile:**
- AAB builds (Android) + IPA (iOS)
- Store-ready builds
- **Triggered by**: Version tags (`v1.0.0`)

## 🔐 **Credentials Setup**

### **Android (Google Play):**
1. **Generate Upload Key:**
   ```bash
   eas credentials
   ```

2. **Google Play Service Account:**
   - Create service account in Google Play Console
   - Download JSON key
   - Store as GitHub secret: `GOOGLE_PLAY_SERVICE_ACCOUNT`

### **iOS (App Store):**
1. **App Store Connect API Key:**
   - Generate API key in App Store Connect
   - Add to EAS: `eas credentials`

2. **Update eas.json submit section:**
   ```json
   "ios": {
     "appleId": "your-apple-id@example.com",
     "ascAppId": "your-app-store-app-id",
     "appleTeamId": "YOUR_TEAM_ID"
   }
   ```

## 🎛 **Environment Variables**

Add these to GitHub Secrets:
- `EXPO_TOKEN` - Expo authentication token (required)
- `GOOGLE_PLAY_SERVICE_ACCOUNT` - JSON key for Play Store
- `APPLE_ID` - Apple ID for App Store submissions
- `ASC_API_KEY_ID` - App Store Connect API key ID
- `ASC_ISSUER_ID` - App Store Connect issuer ID
- `ASC_API_KEY_CONTENT` - App Store Connect private key

## 🚀 **Usage Examples**

### **Manual Build via GitHub Actions:**
1. Go to Actions tab in your repository
2. Select "EAS Build and Deploy"
3. Click "Run workflow"
4. Choose platform (android/ios/all) and profile
5. Monitor progress in Actions tab

### **Automatic Builds:**
```bash
# Triggers preview builds
git push origin main

# Triggers production builds
git tag v1.0.0
git push origin v1.0.0
```

### **Local Development Build:**
```bash
eas build --platform android --profile development --local
```

## 📊 **Monitoring Builds**

### **GitHub Actions:**
- Repository → Actions tab
- Real-time logs and status
- Build artifacts in workflow summary

### **EAS Dashboard:**
- https://expo.dev/accounts/danman60/projects/trucemobile/builds
- Build logs, artifacts, and distribution
- QR codes for internal testing

### **Build Notifications:**
- GitHub notifications on build completion
- Slack/Discord integration possible via webhooks

## 🔄 **Versioning Strategy**

### **Automatic Version Bumping:**
```bash
# Bump patch version (1.0.0 → 1.0.1)
npm version patch
git push origin main --follow-tags

# Bump minor version (1.0.1 → 1.1.0)
npm version minor
git push origin main --follow-tags

# Bump major version (1.1.0 → 2.0.0)
npm version major
git push origin main --follow-tags
```

### **Manual Version Control:**
Update `version` in `app.json` and `package.json` manually, then:
```bash
git tag v1.0.0
git push origin v1.0.0
```

## 🛠 **Troubleshooting**

### **Common Issues:**

1. **"Invalid Expo Token":**
   - Regenerate token: `npx expo whoami --token`
   - Update GitHub secret

2. **"Build Failed - Credentials":**
   - Run: `eas credentials` locally first
   - Ensure credentials are uploaded to EAS

3. **"Platform Build Timeout":**
   - Check EAS status page
   - Retry build after a few minutes

4. **"Submit Failed":**
   - Verify store credentials
   - Check app store configuration

### **Debug Commands:**
```bash
# Check credentials status
eas credentials

# View build logs
eas build:view [build-id]

# Test configuration
eas build --platform android --profile preview --dry-run
```

## ✨ **Next Steps**

1. **Push your CI/CD setup to GitHub:**
   ```bash
   git add .
   git commit -m "Add CI/CD configuration"
   git push origin main
   ```

2. **Set up Expo token secret** (see setup steps above)

3. **Test your first automated build:**
   - Make a small change
   - Push to main
   - Watch the magic happen! 🎉

Your Truce Mobile app now has **enterprise-grade CI/CD** with automated builds, testing, and deployment! 🚀