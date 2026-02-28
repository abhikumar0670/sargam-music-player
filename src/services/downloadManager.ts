import { Platform } from 'react-native';
import { usePlayerStore } from '../store/playerStore';
import type { Song } from '../types';

interface DownloadProgress {
  songId: string;
  progress: number; // 0-1
  status: 'downloading' | 'completed' | 'error';
}

// In-memory download progress tracking
const downloadProgressMap = new Map<string, DownloadProgress>();
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

export function subscribeToDownloads(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export function getDownloadProgress(songId: string): DownloadProgress | null {
  return downloadProgressMap.get(songId) || null;
}

export function getAllDownloadProgress(): DownloadProgress[] {
  return Array.from(downloadProgressMap.values());
}

/** Download a song to local storage */
export async function downloadSong(song: Song): Promise<boolean> {
  if (!song.downloadUrl) return false;
  if (Platform.OS === 'web') {
    console.log('Downloads not supported on web');
    return false;
  }

  const songId = song.id;
  downloadProgressMap.set(songId, { songId, progress: 0, status: 'downloading' });
  notifyListeners();

  try {
    const { Paths, Directory, File } = await import('expo-file-system');
    
    // Create downloads directory using proper Directory constructor
    const downloadsDir = new Directory(Paths.document, 'downloads');
    if (!downloadsDir.exists) {
      downloadsDir.create();
    }

    const fileName = `${songId}.mp3`;
    const filePath = `${downloadsDir.uri}${fileName}`;

    // Download using fetch + write approach
    const response = await fetch(song.downloadUrl);
    const arrayBuffer = await response.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    // Write the file
    const file = new File(downloadsDir, fileName);
    file.write(bytes);

    downloadProgressMap.set(songId, { songId, progress: 1, status: 'completed' });
    notifyListeners();

    // Save to store
    usePlayerStore.getState().addDownload({
      song,
      filePath: file.uri,
      downloadedAt: Date.now(),
      fileSize: bytes.length,
    });

    // Clean up progress after a bit
    setTimeout(() => {
      downloadProgressMap.delete(songId);
      notifyListeners();
    }, 2000);

    return true;
  } catch (error) {
    console.error('Download error:', error);
    downloadProgressMap.set(songId, { songId, progress: 0, status: 'error' });
    notifyListeners();

    setTimeout(() => {
      downloadProgressMap.delete(songId);
      notifyListeners();
    }, 3000);

    return false;
  }
}

/** Delete a downloaded song */
export async function deleteDownload(songId: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  try {
    const store = usePlayerStore.getState();
    const dlPath = store.getDownloadPath(songId);
    if (dlPath) {
      const { File } = await import('expo-file-system');
      const file = new File(dlPath);
      try { if (file.exists) file.delete(); } catch (_) {}
    }
    store.removeDownload(songId);
    return true;
  } catch (error) {
    console.error('Delete download error:', error);
    return false;
  }
}

/** Check if a downloaded file still exists */
export async function verifyDownload(songId: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  try {
    const store = usePlayerStore.getState();
    const dlPath = store.getDownloadPath(songId);
    if (!dlPath) return false;
    const { File } = await import('expo-file-system');
    const file = new File(dlPath);
    return file.exists;
  } catch {
    return false;
  }
}
