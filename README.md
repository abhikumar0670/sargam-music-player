<div align="center">
  <h1>🎵 Sargam Music Player</h1>
  <p><strong>A Spotify-inspired music streaming app built with React Native (Expo) & TypeScript</strong></p>
  <p>Stream millions of songs with synced lyrics, offline downloads, and a beautiful UI</p>

  <br/>

  ![React Native](https://img.shields.io/badge/React_Native-0.81-61DAFB?style=for-the-badge&logo=react&logoColor=white)
  ![Expo](https://img.shields.io/badge/Expo_SDK_54-000020?style=for-the-badge&logo=expo&logoColor=white)
  ![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
  ![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)
</div>

---

## ✨ Features

### 🎶 Music & Playback
- **High-Quality Streaming** — 320kbps audio via JioSaavn API
- **Background Playback** — Music continues when the app is minimized
- **Pitch-Corrected Speed** — 0.5x to 2x playback without voice distortion
- **Gapless Queue** — Shuffle, repeat (off/all/one), and intelligent queue management
- **Sleep Timer** — Auto-stop after a set duration

### 📝 Synced Lyrics (Spotify-Style)
- **Karaoke-Style Lyrics** — Highlighted lyrics that follow the currently singing line
- **Tap-to-Seek** — Tap any lyric line to jump to that part of the song
- **Auto-Scroll** — Lyrics auto-scroll with a 4s pause on manual scroll
- **Dual Source** — lrclib.net for synced LRC lyrics, JioSaavn as fallback

### 📥 Offline & Downloads
- **Download Songs** — Save songs locally for offline listening
- **Offline Library** — Dedicated downloads screen with playback from local storage
- **Smart Fallback** — Plays local file when available, streams otherwise

### 🔍 Search & Discovery
- **Universal Search** — Songs, albums, artists, and playlists
- **Genre & Mood Browse** — Curated genre categories with gradient cards
- **Artist Radio** — Auto-generated radio stations from any artist
- **Artist Detail** — Full artist profiles with songs, albums, and explore cards
- **New Releases & Trending** — Home screen with curated sections

### 🎨 UI & Experience
- **Orange Theme** — Signature `#F97316` accent with dark/light/system modes
- **Mini Player** — Persistent bottom bar on all screens with playback controls
- **Full Player** — Album art, seekbar, controls, lyrics, credits, and share options
- **Onboarding** — Splash video + genre selection for personalized experience
- **Skeleton Loaders** — Smooth loading states across all screens
- **Connect Sheet** — Spotify-style device connection panel with Bluetooth discovery

### 🔐 Authentication
- **Clerk Auth** — Sign in/up with email + password
- **Google OAuth** — One-tap Google sign-in
- **Profile Screen** — User avatar, name, and listening stats

### 📤 Social
- **Share Songs** — Now Playing, Recommendation, Lyrics Snippet, or Quick Link styles
- **Playlist Management** — Create, edit, search, and sort custom playlists

---

## 🛠 Tech Stack

| Technology | Purpose |
|---|---|
| **React Native 0.81** + **Expo SDK 54** | Cross-platform mobile framework |
| **TypeScript 5.9** | Type safety |
| **React Navigation v7** | Tab + Stack navigation |
| **Zustand v5** | Global state management with file-based persistence |
| **expo-audio** | Audio playback with pitch correction |
| **expo-file-system** | Download management & local persistence |
| **expo-secure-store** | Secure token storage |
| **expo-linear-gradient** | Gradient UI elements |
| **@clerk/clerk-expo** | Authentication (email + Google OAuth) |
| **lrclib.net API** | Synced lyrics (LRC format) |
| **JioSaavn API** | Music search, streaming, metadata |

---

## 📁 Project Structure

```
sargam-music-player/
├── App.tsx                         # Root: Clerk provider, navigation, status listener
├── index.ts                        # Entry point
├── app.json                        # Expo configuration
├── .env.example                    # Environment variable template
├── assets/                         # Icons, splash, logo, video
└── src/
    ├── api/
    │   └── saavn.ts                # JioSaavn + lrclib.net API wrapper
    ├── components/
    │   ├── AlbumCard.tsx            # Album grid card
    │   ├── ArtistCard.tsx           # Artist grid card
    │   ├── BottomSheet.tsx          # Reusable swipe-to-dismiss bottom sheet
    │   ├── ConnectSheet.tsx         # Spotify-style device connection panel
    │   ├── MiniPlayer.tsx           # Persistent bottom mini player
    │   ├── SeekBar.tsx              # Drag-to-seek progress bar
    │   ├── SkeletonLoader.tsx       # Animated loading placeholders
    │   ├── SongCard.tsx             # Song list item
    │   ├── SongOptionsSheet.tsx     # Song context menu
    │   └── SyncedLyricsView.tsx     # Full-screen synced lyrics display
    ├── constants/
    │   └── theme.ts                # Colors, spacing, typography, border radius
    ├── contexts/
    │   └── ThemeContext.tsx         # Dark/Light/System theme provider
    ├── screens/
    │   ├── HomeScreen.tsx           # Trending, new releases, quick picks, for you
    │   ├── SearchScreen.tsx         # Universal search with tabs
    │   ├── PlayerScreen.tsx         # Full player with lyrics, credits, sharing
    │   ├── LibraryScreen.tsx        # Favorites, recent, playlists
    │   ├── BrowseScreen.tsx         # Genre & mood exploration
    │   ├── ProfileScreen.tsx        # User profile & stats
    │   ├── SettingsScreen.tsx       # Theme, playback, account settings
    │   ├── DownloadsScreen.tsx      # Offline downloads library
    │   ├── QueueScreen.tsx          # Current queue management
    │   ├── ArtistDetailScreen.tsx   # Artist profile page
    │   ├── ArtistRadioScreen.tsx    # Artist radio station
    │   ├── AlbumDetailScreen.tsx    # Album tracklist
    │   ├── PlaylistsScreen.tsx      # All playlists
    │   ├── PlaylistDetailScreen.tsx # Playlist tracklist
    │   ├── OnboardingScreen.tsx     # First-launch genre selection
    │   ├── SplashVideoScreen.tsx    # Animated splash screen
    │   ├── SignInScreen.tsx         # Email/Google sign in
    │   ├── SignUpScreen.tsx         # Registration
    │   └── FavoritesScreen.tsx      # Favorites list
    ├── services/
    │   ├── audioPlayer.ts           # expo-audio playback engine
    │   ├── downloadManager.ts       # Song download & storage
    │   └── shareService.ts          # Social sharing utilities
    ├── store/
    │   └── playerStore.ts           # Zustand store (queue, playback, favorites, playlists)
    ├── types/
    │   └── index.ts                 # TypeScript interfaces (Song, Artist, Album, etc.)
    └── utils/
        └── htmlDecode.ts            # HTML entity decoder for API responses
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** >= 18
- **npm** or **yarn**
- **Expo Go** app on your phone ([Android](https://play.google.com/store/apps/details?id=host.exp.exponent) / [iOS](https://apps.apple.com/app/expo-go/id982107779))
- A [Clerk](https://clerk.com) account (free tier works)

### Installation

```bash
# Clone the repository
git clone https://github.com/abhikumar0670/sargam-music-player.git
cd sargam-music-player

# Install dependencies
npm install
```

### Environment Setup

```bash
# Copy the example env file
cp .env.example .env

# Edit .env and add your Clerk publishable key
# Get it from https://dashboard.clerk.com → API Keys
```

Your `.env` file should look like:

```env
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_key_here
```

### Run the App

```bash
# Start the Expo development server
npx expo start
```

Scan the QR code with **Expo Go** (Android) or the **Camera** app (iOS).

### Build APK

```bash
# Install EAS CLI globally
npm install -g eas-cli

# Configure & build
eas build:configure
eas build -p android --profile preview
```

---

## 🏗 Architecture

### Data Flow

```
User Action → Zustand Store → Audio Service (expo-audio) → Playback Status → Store Update → UI
```

1. User taps a song → `setQueue()` + `setSong()` in store → `loadAndPlay()` in audio service
2. Audio service creates an `AudioPlayer`, sets up 500ms polling + `didJustFinish` listener
3. Status updates flow back to store (`setPosition`, `setDuration`, `setIsBuffering`)
4. MiniPlayer, PlayerScreen, and SyncedLyricsView all subscribe to the same store slices
5. UI stays in sync automatically via Zustand's reactive subscriptions

### State Persistence

Zustand store is persisted to the local file system using `expo-file-system`:
- Queue, favorites, playlists, recently played, and settings survive app restarts
- No AsyncStorage dependency — uses direct `File` read/write for better performance

### API Integration

| API | Purpose |
|---|---|
| **JioSaavn** (`saavn.sumit.co`) | Song search, metadata, streaming URLs, artist info, albums, playlists |
| **lrclib.net** | Synced lyrics (LRC timestamps) and plain-text lyrics |

---

## 📸 Screenshots

> Screenshots coming soon — Home, Player, Synced Lyrics, Search, Browse, and Profile screens.

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for details.

---

<div align="center">
  <p>Made with ❤️ by <a href="https://github.com/abhikumar0670">Abhishek Kumar</a></p>
</div>
