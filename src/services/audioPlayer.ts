import { Platform } from 'react-native';
import { createAudioPlayer, setAudioModeAsync, AudioPlayer, AudioEvents } from 'expo-audio';

let player: AudioPlayer | null = null;
let _isLoadingNewTrack = false;
let _lastSeekTime = 0;
let _seekTargetPos = 0;

type StatusCallback = (status: {
  isPlaying: boolean;
  positionSeconds: number;
  durationSeconds: number;
  didJustFinish: boolean;
  isBuffering: boolean;
}) => void;

let statusCallback: StatusCallback | null = null;
let statusInterval: ReturnType<typeof setInterval> | null = null;

export async function configureAudio(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldRouteThroughEarpiece: false,
    });
  } catch (e) {
    // Audio mode configuration is optional — playback still works without it
    console.log('configureAudio: skipped (not critical)');
  }
}

function clearPolling() {
  if (statusInterval) {
    clearInterval(statusInterval);
    statusInterval = null;
  }
}

function startPolling() {
  clearPolling();
  statusInterval = setInterval(() => {
    if (!player || !statusCallback) return;
    let positionSeconds = player.currentTime ?? 0;
    // After a seek, suppress stale position reports for 800ms
    // until the native player catches up to the target position
    const timeSinceSeek = Date.now() - _lastSeekTime;
    if (timeSinceSeek < 800) {
      positionSeconds = _seekTargetPos;
    }
    statusCallback({
      isPlaying: player.playing,
      positionSeconds,
      durationSeconds: player.duration ?? 0,
      didJustFinish: false,
      isBuffering: player.isBuffering ?? false,
    });
  }, 500);
}

export function onPlaybackStatusUpdate(cb: StatusCallback) {
  statusCallback = cb;
}

export async function loadAndPlay(uri: string): Promise<void> {
  try {
    _isLoadingNewTrack = true;
    // Stop any currently playing audio immediately
    if (player) {
      try { player.pause(); } catch (_) {}
      player.remove();
      clearPolling();
      player = null;
    }
    player = createAudioPlayer(uri);

    player.addListener('playbackStatusUpdate' as keyof AudioEvents, ((status: any) => {
      if (!statusCallback) return;
      if (status?.didJustFinish) {
        statusCallback({
          isPlaying: false,
          positionSeconds: 0,
          durationSeconds: player?.duration ?? 0,
          didJustFinish: true,
          isBuffering: false,
        });
      }
    }) as any);

    player.play();
    startPolling();
    // Apply current playback speed to new track
    try {
      const { playbackSpeed } = (await import('../store/playerStore')).usePlayerStore.getState();
      player.shouldCorrectPitch = true;
      if (playbackSpeed !== 1.0) {
        player.setPlaybackRate(playbackSpeed);
      }
    } catch (_) {}
    _isLoadingNewTrack = false;
  } catch (e) {
    _isLoadingNewTrack = false;
    console.error('loadAndPlay error:', e);
  }
}

export function playSound(): void {
  try {
    // Don't resume old player if a new track is loading
    if (_isLoadingNewTrack) return;
    player?.play();
    startPolling();
  } catch (_) {}
}

export function pauseSound(): void {
  try {
    player?.pause();
  } catch (_) {}
}

export function seekTo(seconds: number): void {
  try {
    if (player) {
      _lastSeekTime = Date.now();
      _seekTargetPos = seconds;
      player.seekTo(seconds);
    }
  } catch (_) {}
}

export function setPlaybackRate(rate: number): void {
  try {
    if (player) {
      player.shouldCorrectPitch = true;
      player.setPlaybackRate(rate);
    }
  } catch (_) {}
}

export function getPlayer(): AudioPlayer | null {
  return player;
}

export function unloadSound(): void {
  try {
    clearPolling();
    if (player) {
      player.remove();
      player = null;
    }
  } catch (_) {}
}
