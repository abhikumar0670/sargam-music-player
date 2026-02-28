export interface ImageQuality {
  quality: string;
  link?: string;
  url?: string;
}

export interface DownloadUrl {
  quality: string;
  link?: string;
  url?: string;
}

/** UI-ready Album (pre-processed from API) */
export interface Album {
  id: string;
  name: string;
  image: string;           // highest quality URL
  artists: string;         // comma-separated names
  url?: string;
  description?: string;
  year?: string | null;
  language?: string;
  songCount?: number | null;
}

/** UI-ready brief artist info */
export interface ArtistBrief {
  id: string;
  name: string;
  image: string;           // highest quality URL
  role?: string;
  url?: string;
}

/** UI-ready detailed artist info */
export interface ArtistDetail {
  id: string;
  name: string;
  image: string;           // highest quality URL
  url?: string;
  followerCount?: number;
  fanCount?: number;
  isVerified?: boolean;
  bio?: any[];
}

export interface Song {
  id: string;
  name: string;
  duration: number;
  language: string;
  album: { id: string; name: string; url?: string };
  artists: string;        // comma-separated names
  artistsList?: ArtistBrief[];
  allArtists?: { id: string; name: string; role: string; image?: string }[];
  image: string;           // highest quality image URL
  downloadUrl: string;     // 320kbps URL
  year?: string;
  playCount?: string;
  hasLyrics?: boolean;
  label?: string;
  copyright?: string;
  url?: string;
}

/** UI-ready Playlist */
export interface Playlist {
  id: string;
  name: string;
  image: string;           // highest quality URL
  description?: string | null;
  songCount?: number | null;
  url?: string;
  songs?: Song[];
}

export interface SearchResponse {
  success?: boolean;
  status?: string;
  data: {
    results: any[];
    total: number;
    start: number;
  };
}

export interface GlobalSearchResult {
  albums: { results: any[]; position: number };
  songs: { results: any[]; position: number };
  artists: { results: any[]; position: number };
  playlists: { results: any[]; position: number };
  topQuery: { results: any[]; position: number };
}

export type RepeatMode = 'off' | 'one' | 'all';

/** User-created playlist stored locally */
export interface CustomPlaylist {
  id: string;
  name: string;
  songs: Song[];
  createdAt: number;
  updatedAt?: number;
}

/** Downloaded song metadata */
export interface DownloadedSong {
  song: Song;
  filePath: string;
  downloadedAt: number;
  fileSize?: number;
}

/** Listening history entry */
export interface ListenHistoryEntry {
  song: Song;
  playedAt: number;
}

