import { create } from 'zustand';
import { Platform } from 'react-native';
import { Song, RepeatMode, CustomPlaylist, DownloadedSong, ListenHistoryEntry } from '../types';

// ─── Platform-aware persistence ───
const storage = {
  async write(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      try { localStorage.setItem(key, value); } catch (_) {}
    } else {
      const { File, Paths } = await import('expo-file-system');
      const file = new File(Paths.document, key);
      file.write(value);
    }
  },
  async read(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      try { return localStorage.getItem(key); } catch (_) { return null; }
    } else {
      const { File, Paths } = await import('expo-file-system');
      const file = new File(Paths.document, key);
      if (file.exists) return file.text();
      return null;
    }
  },
};

const QUEUE_KEY = 'mp_queue.json';
const CURRENT_SONG_KEY = 'mp_current.json';
const FAVORITES_KEY = 'mp_favorites.json';
const RECENT_SEARCHES_KEY = 'mp_recent_searches.json';
const CUSTOM_PLAYLISTS_KEY = 'mp_custom_playlists.json';
const RECENTLY_PLAYED_KEY = 'mp_recently_played.json';
const DOWNLOADS_KEY = 'mp_downloads.json';
const PLAYBACK_SPEED_KEY = 'mp_playback_speed.json';
const ONBOARDING_KEY = 'mp_onboarding_done.json';

// ─── Player Store ───

interface PlayerState {
  currentSong: Song | null;
  queue: Song[];
  isPlaying: boolean;
  shuffleMode: boolean;
  repeatMode: RepeatMode;
  position: number;
  duration: number;
  isBuffering: boolean;
  favorites: Song[];
  recentSearches: string[];
  customPlaylists: CustomPlaylist[];
  recentlyPlayed: ListenHistoryEntry[];
  downloads: DownloadedSong[];
  playbackSpeed: number;
  sleepTimerEnd: number | null;
  onboardingDone: boolean;

  // Player actions
  setSong: (song: Song) => void;
  play: () => void;
  pause: () => void;
  next: () => void;
  previous: () => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  addToQueue: (song: Song) => void;
  removeFromQueue: (songId: string) => void;
  reorderQueue: (from: number, to: number) => void;
  setQueue: (queue: Song[]) => void;
  setPosition: (position: number) => void;
  setDuration: (duration: number) => void;
  setIsBuffering: (buffering: boolean) => void;
  setIsPlaying: (playing: boolean) => void;
  playFromQueue: (index: number) => void;

  // Favorites
  toggleFavorite: (song: Song) => void;
  isFavorite: (songId: string) => boolean;

  // Custom playlists
  createPlaylist: (name: string) => string;
  deletePlaylist: (playlistId: string) => void;
  addSongToPlaylist: (playlistId: string, song: Song) => void;
  removeSongFromPlaylist: (playlistId: string, songId: string) => void;
  isSongInPlaylist: (playlistId: string, songId: string) => boolean;

  // Recent searches
  addRecentSearch: (query: string) => void;
  removeRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;

  // Recently played
  addToRecentlyPlayed: (song: Song) => void;
  clearRecentlyPlayed: () => void;

  // Downloads
  addDownload: (download: DownloadedSong) => void;
  removeDownload: (songId: string) => void;
  isDownloaded: (songId: string) => boolean;
  getDownloadPath: (songId: string) => string | null;

  // Playback speed
  setPlaybackSpeed: (speed: number) => void;

  // Sleep timer
  setSleepTimer: (minutes: number | null) => void;
  clearSleepTimer: () => void;

  // Onboarding
  completeOnboarding: () => void;

  // Persistence
  restoreState: () => Promise<void>;
  persistState: () => Promise<void>;
}

function getShuffledIndex(current: number, length: number): number {
  if (length <= 1) return 0;
  let idx: number;
  do { idx = Math.floor(Math.random() * length); } while (idx === current);
  return idx;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentSong: null,
  queue: [],
  isPlaying: false,
  shuffleMode: false,
  repeatMode: 'off',
  position: 0,
  duration: 0,
  isBuffering: false,
  favorites: [],
  recentSearches: [],
  customPlaylists: [],
  recentlyPlayed: [],
  downloads: [],
  playbackSpeed: 1.0,
  sleepTimerEnd: null,
  onboardingDone: false,

  setSong: (song) => {
    const { queue } = get();
    const exists = queue.find((s) => s.id === song.id);
    const newQueue = exists ? queue : [...queue, song];
    set({ currentSong: song, queue: newQueue, position: 0, duration: 0 });
    get().addToRecentlyPlayed(song);
    get().persistState();
  },

  play: () => set({ isPlaying: true }),
  pause: () => set({ isPlaying: false }),

  next: () => {
    const { queue, currentSong, shuffleMode, repeatMode } = get();
    if (queue.length === 0) return;
    const ci = queue.findIndex((s) => s.id === currentSong?.id);
    if (repeatMode === 'one') { set({ position: 0 }); return; }
    let ni: number;
    if (shuffleMode) {
      ni = getShuffledIndex(ci, queue.length);
    } else {
      ni = ci + 1;
      if (ni >= queue.length) {
        if (repeatMode === 'all') ni = 0;
        else { set({ isPlaying: false }); return; }
      }
    }
    const nextSong = queue[ni];
    set({ currentSong: nextSong, position: 0, duration: 0 });
    get().addToRecentlyPlayed(nextSong);
    get().persistState();
  },

  previous: () => {
    const { queue, currentSong, position, shuffleMode } = get();
    if (queue.length === 0) return;
    if (position > 3) { set({ position: 0 }); return; }
    const ci = queue.findIndex((s) => s.id === currentSong?.id);
    let pi: number;
    if (shuffleMode) pi = getShuffledIndex(ci, queue.length);
    else { pi = ci - 1; if (pi < 0) pi = queue.length - 1; }
    const prevSong = queue[pi];
    set({ currentSong: prevSong, position: 0, duration: 0 });
    get().addToRecentlyPlayed(prevSong);
    get().persistState();
  },

  toggleShuffle: () => set((s) => ({ shuffleMode: !s.shuffleMode })),
  toggleRepeat: () => set((s) => {
    const modes: RepeatMode[] = ['off', 'all', 'one'];
    return { repeatMode: modes[(modes.indexOf(s.repeatMode) + 1) % 3] };
  }),

  addToQueue: (song) => {
    set((s) => {
      if (s.queue.find((q) => q.id === song.id)) return s;
      return { queue: [...s.queue, song] };
    });
    get().persistState();
  },

  removeFromQueue: (songId) => {
    set((s) => ({ queue: s.queue.filter((q) => q.id !== songId) }));
    get().persistState();
  },

  reorderQueue: (from, to) => {
    set((s) => {
      const q = [...s.queue];
      const [removed] = q.splice(from, 1);
      q.splice(to, 0, removed);
      return { queue: q };
    });
    get().persistState();
  },

  setQueue: (queue) => { set({ queue }); get().persistState(); },
  setPosition: (position) => set({ position }),
  setDuration: (duration) => set({ duration }),
  setIsBuffering: (b) => set({ isBuffering: b }),
  setIsPlaying: (p) => set({ isPlaying: p }),

  playFromQueue: (index) => {
    const { queue } = get();
    if (index >= 0 && index < queue.length) {
      set({ currentSong: queue[index], position: 0, duration: 0, isPlaying: true });
      get().persistState();
    }
  },

  // ─── Favorites ───
  toggleFavorite: (song) => {
    set((s) => {
      const exists = s.favorites.find((f) => f.id === song.id);
      const favorites = exists
        ? s.favorites.filter((f) => f.id !== song.id)
        : [...s.favorites, song];
      return { favorites };
    });
    // Persist favorites
    const { favorites } = get();
    storage.write(FAVORITES_KEY, JSON.stringify(favorites));
  },

  isFavorite: (songId) => {
    return get().favorites.some((f) => f.id === songId);
  },

  // ─── Custom Playlists ───
  createPlaylist: (name) => {
    const id = `pl_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const now = Date.now();
    set((s) => ({ customPlaylists: [...s.customPlaylists, { id, name, songs: [], createdAt: now, updatedAt: now }] }));
    storage.write(CUSTOM_PLAYLISTS_KEY, JSON.stringify(get().customPlaylists));
    return id;
  },

  deletePlaylist: (playlistId) => {
    set((s) => ({ customPlaylists: s.customPlaylists.filter((pl) => pl.id !== playlistId) }));
    storage.write(CUSTOM_PLAYLISTS_KEY, JSON.stringify(get().customPlaylists));
  },

  addSongToPlaylist: (playlistId, song) => {
    set((s) => ({
      customPlaylists: s.customPlaylists.map((pl) =>
        pl.id === playlistId && !pl.songs.find((ss) => ss.id === song.id)
          ? { ...pl, songs: [...pl.songs, song], updatedAt: Date.now() }
          : pl
      ),
    }));
    storage.write(CUSTOM_PLAYLISTS_KEY, JSON.stringify(get().customPlaylists));
  },

  removeSongFromPlaylist: (playlistId, songId) => {
    set((s) => ({
      customPlaylists: s.customPlaylists.map((pl) =>
        pl.id === playlistId
          ? { ...pl, songs: pl.songs.filter((ss) => ss.id !== songId), updatedAt: Date.now() }
          : pl
      ),
    }));
    storage.write(CUSTOM_PLAYLISTS_KEY, JSON.stringify(get().customPlaylists));
  },

  isSongInPlaylist: (playlistId, songId) => {
    const pl = get().customPlaylists.find((p) => p.id === playlistId);
    return pl ? pl.songs.some((s) => s.id === songId) : false;
  },

  // ─── Recent Searches ───
  addRecentSearch: (query) => {
    set((s) => {
      const filtered = s.recentSearches.filter((q) => q !== query);
      const updated = [query, ...filtered].slice(0, 15);
      return { recentSearches: updated };
    });
    storage.write(RECENT_SEARCHES_KEY, JSON.stringify(get().recentSearches));
  },

  removeRecentSearch: (query) => {
    set((s) => ({ recentSearches: s.recentSearches.filter((q) => q !== query) }));
    storage.write(RECENT_SEARCHES_KEY, JSON.stringify(get().recentSearches));
  },

  clearRecentSearches: () => {
    set({ recentSearches: [] });
    storage.write(RECENT_SEARCHES_KEY, '[]');
  },

  // ─── Recently Played ───
  addToRecentlyPlayed: (song) => {
    set((s) => {
      const filtered = s.recentlyPlayed.filter((e) => e.song.id !== song.id);
      const entry: ListenHistoryEntry = { song, playedAt: Date.now() };
      const updated = [entry, ...filtered].slice(0, 50); // Keep last 50
      return { recentlyPlayed: updated };
    });
    storage.write(RECENTLY_PLAYED_KEY, JSON.stringify(get().recentlyPlayed));
  },

  clearRecentlyPlayed: () => {
    set({ recentlyPlayed: [] });
    storage.write(RECENTLY_PLAYED_KEY, '[]');
  },

  // ─── Downloads ───
  addDownload: (download) => {
    set((s) => {
      const filtered = s.downloads.filter((d) => d.song.id !== download.song.id);
      return { downloads: [download, ...filtered] };
    });
    storage.write(DOWNLOADS_KEY, JSON.stringify(get().downloads));
  },

  removeDownload: (songId) => {
    set((s) => ({ downloads: s.downloads.filter((d) => d.song.id !== songId) }));
    storage.write(DOWNLOADS_KEY, JSON.stringify(get().downloads));
  },

  isDownloaded: (songId) => {
    return get().downloads.some((d) => d.song.id === songId);
  },

  getDownloadPath: (songId) => {
    const dl = get().downloads.find((d) => d.song.id === songId);
    return dl?.filePath || null;
  },

  // ─── Playback Speed ───
  setPlaybackSpeed: (speed) => {
    set({ playbackSpeed: speed });
    storage.write(PLAYBACK_SPEED_KEY, JSON.stringify(speed));
  },

  // ─── Sleep Timer ───
  setSleepTimer: (minutes) => {
    if (minutes === null) {
      set({ sleepTimerEnd: null });
    } else {
      set({ sleepTimerEnd: Date.now() + minutes * 60 * 1000 });
    }
  },

  clearSleepTimer: () => {
    set({ sleepTimerEnd: null });
  },

  // ─── Onboarding ───
  completeOnboarding: () => {
    set({ onboardingDone: true });
    storage.write(ONBOARDING_KEY, JSON.stringify(true));
  },

  // ─── Persistence ───
  persistState: async () => {
    try {
      const { queue, currentSong } = get();
      await storage.write(QUEUE_KEY, JSON.stringify(queue));
      if (currentSong) await storage.write(CURRENT_SONG_KEY, JSON.stringify(currentSong));
    } catch (e) { console.error('Persist error:', e); }
  },

  restoreState: async () => {
    try {
      const updates: Partial<PlayerState> = {};
      const [queueJson, songJson, favsJson, searchesJson, playlistsJson, recentlyPlayedJson, downloadsJson, speedJson, onboardingJson] = await Promise.all([
        storage.read(QUEUE_KEY),
        storage.read(CURRENT_SONG_KEY),
        storage.read(FAVORITES_KEY),
        storage.read(RECENT_SEARCHES_KEY),
        storage.read(CUSTOM_PLAYLISTS_KEY),
        storage.read(RECENTLY_PLAYED_KEY),
        storage.read(DOWNLOADS_KEY),
        storage.read(PLAYBACK_SPEED_KEY),
        storage.read(ONBOARDING_KEY),
      ]);
      if (queueJson) updates.queue = JSON.parse(queueJson);
      if (songJson) updates.currentSong = JSON.parse(songJson);
      if (favsJson) updates.favorites = JSON.parse(favsJson);
      if (searchesJson) updates.recentSearches = JSON.parse(searchesJson);
      if (playlistsJson) updates.customPlaylists = JSON.parse(playlistsJson);
      if (recentlyPlayedJson) updates.recentlyPlayed = JSON.parse(recentlyPlayedJson);
      if (downloadsJson) updates.downloads = JSON.parse(downloadsJson);
      if (speedJson) updates.playbackSpeed = JSON.parse(speedJson);
      if (onboardingJson) updates.onboardingDone = JSON.parse(onboardingJson);
      if (Object.keys(updates).length > 0) set(updates as any);
    } catch (e) { console.error('Restore error:', e); }
  },
}));
