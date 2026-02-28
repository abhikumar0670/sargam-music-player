import { Song, Album, ArtistDetail, ArtistBrief, Playlist, ImageQuality, DownloadUrl } from '../types';
import { decodeHtml } from '../utils/htmlDecode';

const BASE_URL = 'https://saavn.sumit.co';

// ─── Helpers ───

export function getHighestQualityImage(images?: ImageQuality[]): string {
  if (!images || images.length === 0) return '';
  const best = images[images.length - 1];
  return best.url || best.link || '';
}

export function get320kbpsUrl(urls?: DownloadUrl[]): string {
  if (!urls || urls.length === 0) return '';
  const hq = urls.find((d) => d.quality === '320kbps');
  if (hq) return hq.url || hq.link || '';
  const best = urls[urls.length - 1];
  return best.url || best.link || '';
}

function artistsToString(artists?: any): string {
  if (!artists) return 'Unknown Artist';
  if (typeof artists === 'string') return artists;
  const primary = artists.primary?.map((a: any) => a.name).join(', ');
  if (primary) return primary;
  const all = artists.all?.map((a: any) => a.name).join(', ');
  return all || 'Unknown Artist';
}

/** Map any raw song object to our unified Song type */
export function mapToSong(raw: any): Song {
  const artistNames =
    raw.primaryArtists ||
    artistsToString(raw.artists) ||
    raw.singers ||
    'Unknown Artist';

  return {
    id: raw.id,
    name: decodeHtml(raw.name || raw.title || ''),
    duration: typeof raw.duration === 'string' ? parseInt(raw.duration, 10) || 0 : (raw.duration || 0),
    language: raw.language || '',
    album: raw.album
      ? { id: raw.album.id || '', name: decodeHtml(raw.album.name || ''), url: raw.album.url }
      : { id: '', name: '' },
    artists: decodeHtml(artistNames),
    artistsList: raw.artists?.primary || [],
    allArtists: (raw.artists?.all || []).map((a: any) => ({
      id: a.id || '',
      name: decodeHtml(a.name || ''),
      role: a.role || '',
      image: getHighestQualityImage(a.image) || '',
    })),
    image: getHighestQualityImage(raw.image),
    downloadUrl: get320kbpsUrl(raw.downloadUrl),
    year: raw.year ? String(raw.year) : undefined,
    playCount: raw.playCount ? String(raw.playCount) : undefined,
    hasLyrics: raw.hasLyrics === true || raw.hasLyrics === 'true',
    label: decodeHtml(raw.label || ''),
    copyright: raw.copyright,
    url: raw.url,
  };
}

// ─── Search APIs ───

/** Global search */
export async function globalSearch(query: string): Promise<{
  songs: any[];
  albums: any[];
  artists: any[];
  playlists: any[];
}> {
  try {
    const res = await fetch(`${BASE_URL}/api/search?query=${encodeURIComponent(query)}`);
    const data = await res.json();
    if (data.success && data.data) {
      return {
        songs: data.data.songs?.results || [],
        albums: data.data.albums?.results || [],
        artists: data.data.artists?.results || [],
        playlists: data.data.playlists?.results || [],
      };
    }
    return { songs: [], albums: [], artists: [], playlists: [] };
  } catch (error) {
    console.error('Global search error:', error);
    return { songs: [], albums: [], artists: [], playlists: [] };
  }
}

/** Search songs with pagination */
export async function searchSongs(
  query: string,
  page: number = 0,
  limit: number = 20
): Promise<{ songs: Song[]; total: number }> {
  try {
    const res = await fetch(
      `${BASE_URL}/api/search/songs?query=${encodeURIComponent(query)}&page=${page}&limit=${limit}`
    );
    const data = await res.json();
    const results = data.data?.results || [];
    return { songs: results.map(mapToSong), total: data.data?.total || 0 };
  } catch (error) {
    console.error('Search songs error:', error);
    return { songs: [], total: 0 };
  }
}

/** Search albums */
export async function searchAlbums(
  query: string,
  page: number = 0,
  limit: number = 20
): Promise<{ albums: Album[]; total: number }> {
  try {
    const res = await fetch(
      `${BASE_URL}/api/search/albums?query=${encodeURIComponent(query)}&page=${page}&limit=${limit}`
    );
    const data = await res.json();
    const results = data.data?.results || [];
    return {
      albums: results.map((r: any) => ({
        id: r.id,
        name: decodeHtml(r.name || r.title || ''),
        image: getHighestQualityImage(r.image),
        artists: decodeHtml(artistsToString(r.artists) || r.subtitle || ''),
        year: r.year ? String(r.year) : null,
        language: r.language || '',
        songCount: r.songCount || 0,
        url: r.url || '',
      })),
      total: data.data?.total || 0,
    };
  } catch (error) {
    console.error('Search albums error:', error);
    return { albums: [], total: 0 };
  }
}

/** Search artists */
export async function searchArtists(
  query: string,
  page: number = 0,
  limit: number = 20
): Promise<{ artists: ArtistBrief[]; total: number }> {
  try {
    const res = await fetch(
      `${BASE_URL}/api/search/artists?query=${encodeURIComponent(query)}&page=${page}&limit=${limit}`
    );
    const data = await res.json();
    const results = data.data?.results || [];
    return {
      artists: results.map((r: any) => ({
        id: r.id,
        name: decodeHtml(r.name || r.title || ''),
        image: getHighestQualityImage(r.image),
        role: r.role || '',
        url: r.url || '',
      })),
      total: data.data?.total || 0,
    };
  } catch (error) {
    console.error('Search artists error:', error);
    return { artists: [], total: 0 };
  }
}

/** Search playlists */
export async function searchPlaylists(
  query: string,
  page: number = 0,
  limit: number = 20
): Promise<{ playlists: Playlist[]; total: number }> {
  try {
    const res = await fetch(
      `${BASE_URL}/api/search/playlists?query=${encodeURIComponent(query)}&page=${page}&limit=${limit}`
    );
    const data = await res.json();
    const results = data.data?.results || [];
    return {
      playlists: results.map((r: any) => ({
        id: r.id,
        name: decodeHtml(r.name || r.title || ''),
        image: getHighestQualityImage(r.image),
        description: r.description || '',
        songCount: r.songCount || 0,
        url: r.url || '',
      })),
      total: data.data?.total || 0,
    };
  } catch (error) {
    console.error('Search playlists error:', error);
    return { playlists: [], total: 0 };
  }
}

// ─── Songs APIs ───

export async function getSongById(id: string): Promise<Song | null> {
  try {
    const res = await fetch(`${BASE_URL}/api/songs/${id}`);
    const data = await res.json();
    if (data.success && data.data?.length > 0) return mapToSong(data.data[0]);
    return null;
  } catch { return null; }
}

export async function getSongSuggestions(songId: string): Promise<Song[]> {
  try {
    const res = await fetch(`${BASE_URL}/api/songs/${songId}/suggestions`);
    const data = await res.json();
    if (data.success && data.data) return data.data.map(mapToSong);
    return [];
  } catch { return []; }
}

/** Lyrics result with optional synced (LRC) and plain text */
export interface LyricsResult {
  syncedLyrics: string | null;   // LRC format with [mm:ss.xx] timestamps
  plainLyrics: string | null;    // plain text fallback
}

/** Get song lyrics — tries lrclib.net first, falls back to JioSaavn */
export async function getSongLyrics(
  songId: string,
  songName?: string,
  artistName?: string,
): Promise<LyricsResult | null> {
  // 1) Try lrclib.net (free, great coverage for Hindi + English songs)
  if (songName) {
    try {
      const params = new URLSearchParams({ track_name: songName });
      if (artistName) {
        // Use first artist only for more accurate matching
        const primary = artistName.split(',')[0].trim();
        params.append('artist_name', primary);
      }
      const res = await fetch(`https://lrclib.net/api/search?${params.toString()}`);
      if (res.ok) {
        const results = await res.json();
        if (Array.isArray(results) && results.length > 0) {
          // Pick the first match that has any lyrics at all
          const best = results.find((r: any) => r.syncedLyrics || r.plainLyrics) || results[0];
          const synced = best.syncedLyrics?.trim() || null;
          const plain = best.plainLyrics?.trim() || null;
          if (synced || plain) return { syncedLyrics: synced, plainLyrics: plain };
        }
      }
    } catch { /* fallback below */ }
  }

  // 2) Fall back to JioSaavn lyrics endpoint
  try {
    const res = await fetch(`${BASE_URL}/api/songs/${songId}/lyrics`);
    const data = await res.json();
    if (data.success && data.data?.lyrics) {
      return { syncedLyrics: null, plainLyrics: data.data.lyrics };
    }
  } catch { /* no lyrics */ }

  return null;
}

/** Get homepage / trending data */
export async function getHomepageData(): Promise<{
  trending: Song[];
  albums: Album[];
  playlists: Playlist[];
  charts: Playlist[];
}> {
  try {
    const res = await fetch(`${BASE_URL}/api/search/songs?query=trending&limit=20`);
    const data = await res.json();
    const songs = (data.data?.results || []).map(mapToSong);
    return { trending: songs, albums: [], playlists: [], charts: [] };
  } catch {
    return { trending: [], albums: [], playlists: [], charts: [] };
  }
}

// ─── Album APIs ───

export async function getAlbumById(id: string): Promise<{ album: Album | null; songs: Song[] }> {
  try {
    const res = await fetch(`${BASE_URL}/api/albums?id=${id}`);
    const data = await res.json();
    if (data.success && data.data) {
      const d = data.data;
      const album: Album = {
        id: d.id,
        name: decodeHtml(d.name || d.title || ''),
        image: getHighestQualityImage(d.image),
        artists: decodeHtml(artistsToString(d.artists) || d.subtitle || ''),
        year: d.year ? String(d.year) : null,
        language: d.language || '',
        songCount: d.songCount || 0,
        url: d.url || '',
      };
      return { album, songs: (d.songs || []).map(mapToSong) };
    }
    return { album: null, songs: [] };
  } catch { return { album: null, songs: [] }; }
}

// ─── Artist APIs ───

export async function getArtistById(id: string): Promise<ArtistDetail | null> {
  try {
    const res = await fetch(`${BASE_URL}/api/artists/${id}`);
    const data = await res.json();
    if (data.success && data.data) {
      const d = data.data;
      return {
        id: d.id,
        name: decodeHtml(d.name || ''),
        image: getHighestQualityImage(d.image),
        url: d.url || '',
        followerCount: typeof d.followerCount === 'string' ? parseInt(d.followerCount, 10) || 0 : (d.followerCount || 0),
        fanCount: typeof d.fanCount === 'string' ? parseInt(d.fanCount, 10) || 0 : (d.fanCount || 0),
        isVerified: d.isVerified || false,
        bio: d.bio || [],
      };
    }
    return null;
  } catch { return null; }
}

export async function getArtistSongs(
  id: string, page: number = 0, limit: number = 20
): Promise<{ songs: Song[]; total: number }> {
  try {
    const res = await fetch(`${BASE_URL}/api/artists/${id}/songs?page=${page}&limit=${limit}`);
    const data = await res.json();
    if (data.success && data.data) {
      return {
        songs: (data.data.songs || data.data.results || []).map(mapToSong),
        total: data.data.total || 0,
      };
    }
    return { songs: [], total: 0 };
  } catch { return { songs: [], total: 0 }; }
}

export async function getArtistAlbums(
  id: string, page: number = 0, limit: number = 20
): Promise<{ albums: Album[]; total: number }> {
  try {
    const res = await fetch(`${BASE_URL}/api/artists/${id}/albums?page=${page}&limit=${limit}`);
    const data = await res.json();
    if (data.success && data.data) {
      const albums = (data.data.albums || data.data.results || []).map((r: any) => ({
        id: r.id,
        name: decodeHtml(r.name || r.title || ''),
        image: getHighestQualityImage(r.image),
        artists: decodeHtml(artistsToString(r.artists) || r.subtitle || ''),
        year: r.year ? String(r.year) : null,
        language: r.language || '',
        songCount: r.songCount || 0,
        url: r.url || '',
      }));
      return { albums, total: data.data.total || 0 };
    }
    return { albums: [], total: 0 };
  } catch { return { albums: [], total: 0 }; }
}

// ─── Playlist APIs ───

export async function getPlaylistById(
  id: string, page: number = 0, limit: number = 50
): Promise<Playlist | null> {
  try {
    const res = await fetch(`${BASE_URL}/api/playlists?id=${id}&page=${page}&limit=${limit}`);
    const data = await res.json();
    if (data.success && data.data) {
      const d = data.data;
      return {
        id: d.id,
        name: decodeHtml(d.name || d.title || ''),
        image: getHighestQualityImage(d.image),
        description: d.description || '',
        songCount: d.songCount || 0,
        url: d.url || '',
        songs: (d.songs || []).map(mapToSong),
      };
    }
    return null;
  } catch { return null; }
}

// ─── Autocomplete / Search Suggestions ───

export interface SearchSuggestion {
  id: string;
  title: string;
  subtitle?: string;
  type: 'song' | 'album' | 'artist' | 'playlist' | 'topquery';
  image?: string;
}

/** Get search autocomplete suggestions */
export async function getSearchSuggestions(query: string): Promise<SearchSuggestion[]> {
  if (!query.trim()) return [];
  try {
    const res = await fetch(`${BASE_URL}/api/search?query=${encodeURIComponent(query)}`);
    const data = await res.json();
    if (!data.success || !data.data) return [];

    const suggestions: SearchSuggestion[] = [];
    const d = data.data;

    // Top query results
    if (d.topQuery?.results) {
      for (const r of d.topQuery.results.slice(0, 3)) {
        suggestions.push({
          id: r.id || r.title,
          title: decodeHtml(r.title || r.name || ''),
          subtitle: r.description || r.subtitle || '',
          type: 'topquery',
          image: getHighestQualityImage(r.image),
        });
      }
    }

    // Song suggestions
    if (d.songs?.results) {
      for (const r of d.songs.results.slice(0, 3)) {
        suggestions.push({
          id: r.id,
          title: decodeHtml(r.title || r.name || ''),
          subtitle: r.description || r.singers || '',
          type: 'song',
          image: getHighestQualityImage(r.image),
        });
      }
    }

    // Album suggestions
    if (d.albums?.results) {
      for (const r of d.albums.results.slice(0, 2)) {
        suggestions.push({
          id: r.id,
          title: decodeHtml(r.title || r.name || ''),
          subtitle: r.description || '',
          type: 'album',
          image: getHighestQualityImage(r.image),
        });
      }
    }

    // Artist suggestions
    if (d.artists?.results) {
      for (const r of d.artists.results.slice(0, 2)) {
        suggestions.push({
          id: r.id,
          title: decodeHtml(r.title || r.name || ''),
          subtitle: r.description || 'Artist',
          type: 'artist',
          image: getHighestQualityImage(r.image),
        });
      }
    }

    return suggestions;
  } catch (error) {
    console.error('Search suggestions error:', error);
    return [];
  }
}
