import { Share, Platform } from 'react-native';

export type ShareStyle = 'minimal' | 'nowPlaying' | 'lyrics' | 'recommendation';

interface ShareSongOptions {
  name: string;
  artists: string;
  album?: string;
  url?: string;
  year?: string;
  duration?: number;
  lyricsSnippet?: string;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Generate a styled share message for a song
 */
export function buildShareMessage(song: ShareSongOptions, style: ShareStyle): string {
  const { name, artists, album, url, year, duration, lyricsSnippet } = song;

  switch (style) {
    case 'minimal':
      return `🎵 ${name} – ${artists}${url ? `\n${url}` : ''}\n\n— Shared via Sargam 🎶`;

    case 'nowPlaying': {
      const lines = [
        `🎧 Now Playing on Sargam`,
        ``,
        `♫ ${name}`,
        `🎤 ${artists}`,
      ];
      if (album) lines.push(`💿 ${album}`);
      if (year) lines.push(`📅 ${year}`);
      if (duration) lines.push(`⏱ ${formatDuration(duration)}`);
      lines.push('');
      if (url) lines.push(`🔗 ${url}`);
      lines.push('', '— Sargam Music Player 🎶');
      return lines.join('\n');
    }

    case 'lyrics': {
      const lines = [
        `📝 Lyrics from "${name}"`,
        `by ${artists}`,
        ``,
      ];
      if (lyricsSnippet) {
        const snippet = lyricsSnippet.split('\n').slice(0, 4).join('\n');
        lines.push(`"${snippet}"`, '');
      }
      if (url) lines.push(`🔗 ${url}`);
      lines.push('', '— Shared via Sargam 🎶');
      return lines.join('\n');
    }

    case 'recommendation': {
      const lines = [
        `🔥 Song Recommendation`,
        ``,
        `You should listen to "${name}" by ${artists}!`,
      ];
      if (album) lines.push(`From the album "${album}"`);
      lines.push('');
      if (url) lines.push(`▶ ${url}`);
      lines.push('', '— Discover more on Sargam 🎶');
      return lines.join('\n');
    }

    default:
      return `🎵 ${name} – ${artists}`;
  }
}

/**
 * Share a song using the system share sheet
 */
export async function shareSong(
  song: ShareSongOptions,
  style: ShareStyle = 'nowPlaying',
): Promise<boolean> {
  const message = buildShareMessage(song, style);
  try {
    const result = await Share.share(
      Platform.OS === 'ios'
        ? { message, url: song.url }
        : { message, title: `${song.name} – ${song.artists}` },
    );
    return result.action === Share.sharedAction;
  } catch {
    return false;
  }
}

/**
 * Share your listening stats as a card-like text
 */
export async function shareListeningStats(stats: {
  songsPlayed: number;
  topArtist?: string;
  topLanguages?: string[];
  favoritesCount: number;
}): Promise<boolean> {
  const lines = [
    `📊 My Sargam Listening Stats`,
    ``,
    `🎵 ${stats.songsPlayed} songs played`,
    `❤️ ${stats.favoritesCount} favorites`,
  ];
  if (stats.topArtist) lines.push(`🎤 Top Artist: ${stats.topArtist}`);
  if (stats.topLanguages?.length) lines.push(`🌐 Top Languages: ${stats.topLanguages.join(', ')}`);
  lines.push('', `— Sargam Music Player 🎶`);

  try {
    const result = await Share.share({
      message: lines.join('\n'),
      title: 'My Sargam Stats',
    });
    return result.action === Share.sharedAction;
  } catch {
    return false;
  }
}
