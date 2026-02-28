import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ScrollView,
  ActivityIndicator,
  TextInput,
  Modal,
  FlatList,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { usePlayerStore } from '../store/playerStore';
import { useTheme } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';
import SeekBar from '../components/SeekBar';
import BottomSheet from '../components/BottomSheet';
import {
  loadAndPlay,
  playSound,
  pauseSound,
  seekTo,
  setPlaybackRate,
} from '../services/audioPlayer';
import { shareSong, ShareStyle, shareListeningStats } from '../services/shareService';
import { downloadSong, deleteDownload } from '../services/downloadManager';
import {
  getArtistById,
  getArtistSongs,
  getArtistAlbums,
  getSongLyrics,
  LyricsResult,
} from '../api/saavn';
import SyncedLyricsView from '../components/SyncedLyricsView';
import ConnectSheet from '../components/ConnectSheet';
import type { ArtistDetail, Song, CustomPlaylist } from '../types';

const { width } = Dimensions.get('window');
const ARTWORK_SIZE = width - Spacing.xl * 2;

// ─── Credits helpers ───
interface CreditGroup {
  title: string;
  people: { name: string; role: string }[];
}

function buildCredits(song: Song): CreditGroup[] {
  const groups: CreditGroup[] = [];
  const all = song.allArtists || [];

  const singers = all.filter(
    (a) => a.role === 'singer' || a.role === 'primary_artists'
  );
  if (singers.length > 0) {
    groups.push({
      title: 'Artist',
      people: singers.map((a) => ({ name: a.name, role: 'Main Artist' })),
    });
  }

  const writers = all.filter(
    (a) => a.role === 'music' || a.role === 'lyricist' || a.role === 'composer'
  );
  if (writers.length > 0) {
    groups.push({
      title: 'Writing & Arrangement',
      people: writers.map((a) => ({
        name: a.name,
        role: a.role === 'lyricist' ? 'Lyricist' : 'Composer',
      })),
    });
  }

  if (song.label) {
    groups.push({
      title: 'Sources',
      people: [{ name: song.label, role: '' }],
    });
  }

  return groups;
}

// ─── Explore card data ───
interface ExploreCard {
  id: string;
  title: string;
  image: string;
}

// ─── Sleep Timer presets ───
const SLEEP_TIMER_OPTIONS = [
  { label: '5 minutes', minutes: 5 },
  { label: '10 minutes', minutes: 10 },
  { label: '15 minutes', minutes: 15 },
  { label: '30 minutes', minutes: 30 },
  { label: '45 minutes', minutes: 45 },
  { label: '1 hour', minutes: 60 },
  { label: '2 hours', minutes: 120 },
];

// ─── Playback Speed options ───
const SPEED_OPTIONS = [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];

export default function PlayerScreen({ navigation }: any) {
  const { colors } = useTheme();
  const {
    currentSong,
    isPlaying,
    position,
    duration,
    shuffleMode,
    repeatMode,
    isFavorite,
    toggleFavorite,
    playbackSpeed,
    sleepTimerEnd,
  } = usePlayerStore();

  // Bottom sheets
  const [menuVisible, setMenuVisible] = useState(false);
  const [creditsSheetVisible, setCreditsSheetVisible] = useState(false);
  const [playlistSheetVisible, setPlaylistSheetVisible] = useState(false);
  const [lyricsSheetVisible, setLyricsSheetVisible] = useState(false);
  const [sleepTimerSheetVisible, setSleepTimerSheetVisible] = useState(false);
  const [speedSheetVisible, setSpeedSheetVisible] = useState(false);
  const [shareSheetVisible, setShareSheetVisible] = useState(false);
  const [connectSheetVisible, setConnectSheetVisible] = useState(false);

  // Create new playlist modal
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');

  // Playlist search & sort
  const [playlistSearchQuery, setPlaylistSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<'recently_updated' | 'recently_added' | 'alphabetical'>('recently_added');
  const [sortSheetVisible, setSortSheetVisible] = useState(false);

  // Playlist data from store
  const customPlaylists = usePlayerStore((s) => s.customPlaylists);

  // About the Artist
  const [artistDetail, setArtistDetail] = useState<ArtistDetail | null>(null);
  const [exploreCards, setExploreCards] = useState<ExploreCard[]>([]);
  const [loadingArtist, setLoadingArtist] = useState(false);

  // Lyrics
  const [lyricsResult, setLyricsResult] = useState<LyricsResult | null>(null);
  const [loadingLyrics, setLoadingLyrics] = useState(false);
  const [lyricsFullscreen, setLyricsFullscreen] = useState(false);

  // Derived plain text for preview and share (strip LRC timestamps)
  const lyricsPlainText = lyricsResult
    ? (lyricsResult.plainLyrics || (lyricsResult.syncedLyrics || '').replace(/\[\d{2}:\d{2}\.\d{2,3}\]\s*/g, ''))
    : null;

  // Sleep timer countdown
  const [sleepTimeLeft, setSleepTimeLeft] = useState<string | null>(null);

  const credits = currentSong ? buildCredits(currentSong) : [];

  // Fetch primary artist details when song changes
  useEffect(() => {
    if (!currentSong?.artistsList || currentSong.artistsList.length === 0) {
      setArtistDetail(null);
      setExploreCards([]);
      return;
    }
    const primary = currentSong.artistsList[0];
    if (!primary?.id) return;

    let cancelled = false;
    setLoadingArtist(true);

    (async () => {
      try {
        const [artist, songsData, albumsData] = await Promise.all([
          getArtistById(primary.id),
          getArtistSongs(primary.id, 0, 3),
          getArtistAlbums(primary.id, 0, 3),
        ]);
        if (cancelled) return;
        setArtistDetail(artist);

        const cards: ExploreCard[] = [];
        if (songsData.songs.length > 0) {
          cards.push({
            id: `songs-${primary.id}`,
            title: `Songs by ${primary.name?.split(' ')[0] || 'Artist'}`,
            image: songsData.songs[0]?.image || '',
          });
        }
        for (const album of albumsData.albums.slice(0, 2)) {
          cards.push({
            id: album.id,
            title: album.name?.substring(0, 20) || 'Album',
            image: album.image,
          });
        }
        setExploreCards(cards);
      } catch (e) {
        console.log('Artist fetch error:', e);
      }
      if (!cancelled) setLoadingArtist(false);
    })();

    return () => { cancelled = true; };
  }, [currentSong?.id]);

  // Fetch lyrics when song changes
  useEffect(() => {
    if (!currentSong?.id) {
      setLyricsResult(null);
      return;
    }
    let cancelled = false;
    setLyricsResult(null);

    // Always try to fetch lyrics (hasLyrics flag is not always reliable)
    setLoadingLyrics(true);
    getSongLyrics(currentSong.id, currentSong.name, currentSong.artists).then((result) => {
      if (!cancelled) {
        setLyricsResult(result);
        setLoadingLyrics(false);
      }
    }).catch(() => {
      if (!cancelled) setLoadingLyrics(false);
    });

    return () => { cancelled = true; };
  }, [currentSong?.id]);

  // Sleep timer countdown
  useEffect(() => {
    if (!sleepTimerEnd) {
      setSleepTimeLeft(null);
      return;
    }
    const interval = setInterval(() => {
      const remaining = sleepTimerEnd - Date.now();
      if (remaining <= 0) {
        usePlayerStore.getState().clearSleepTimer();
        pauseSound();
        usePlayerStore.getState().pause();
        setSleepTimeLeft(null);
      } else {
        const mins = Math.floor(remaining / 60000);
        const secs = Math.floor((remaining % 60000) / 1000);
        setSleepTimeLeft(`${mins}:${secs.toString().padStart(2, '0')}`);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [sleepTimerEnd]);

  // ─── Handlers ───
  const handlePlayPause = () => {
    const store = usePlayerStore.getState();
    if (isPlaying) { pauseSound(); store.pause(); }
    else { playSound(); store.play(); }
  };

  const handleNext = () => {
    usePlayerStore.getState().next();
    const next = usePlayerStore.getState().currentSong;
    if (next?.downloadUrl) { loadAndPlay(next.downloadUrl).then(() => usePlayerStore.getState().play()); }
  };

  const handlePrev = () => {
    const store = usePlayerStore.getState();
    const songBefore = store.currentSong;
    store.previous();
    const songAfter = usePlayerStore.getState().currentSong;
    if (songAfter?.id === songBefore?.id) {
      // Same song — just seek to beginning (position > 3 case)
      seekTo(0);
      usePlayerStore.getState().setPosition(0);
    } else if (songAfter?.downloadUrl) {
      loadAndPlay(songAfter.downloadUrl).then(() => usePlayerStore.getState().play());
    }
  };

  const handleSeek = (secs: number) => {
    seekTo(secs);
    usePlayerStore.getState().setPosition(secs);
  };

  const handleShare = async (style?: ShareStyle) => {
    if (!currentSong) return;
    setMenuVisible(false);
    setShareSheetVisible(false);
    await shareSong(
      {
        name: currentSong.name,
        artists: currentSong.artists,
        album: currentSong.album?.name,
        url: currentSong.url,
        year: currentSong.year,
        duration: duration > 0 ? duration : undefined,
        lyricsSnippet: lyricsPlainText ?? undefined,
      },
      style || 'nowPlaying',
    );
  };

  const openShareSheet = () => {
    setMenuVisible(false);
    setShareSheetVisible(true);
  };

  const handleAddToQueue = () => {
    if (!currentSong) return;
    usePlayerStore.getState().addToQueue(currentSong);
    setMenuVisible(false);
  };

  const handleGoToAlbum = () => {
    setMenuVisible(false);
    if (currentSong?.album?.id) {
      navigation.goBack();
      setTimeout(() => {
        navigation.navigate('MainTabs', {
          screen: 'Home',
          params: { screen: 'AlbumDetail', params: { albumId: currentSong.album.id, albumName: currentSong.album.name } },
        });
      }, 300);
    }
  };

  const handleGoToArtist = () => {
    setMenuVisible(false);
    const primary = currentSong?.artistsList?.[0];
    if (primary?.id) {
      navigation.goBack();
      setTimeout(() => {
        navigation.navigate('MainTabs', {
          screen: 'Home',
          params: { screen: 'ArtistDetail', params: { artistId: primary.id, artistName: primary.name } },
        });
      }, 300);
    }
  };

  const handleAddToPlaylist = () => {
    setMenuVisible(false);
    setTimeout(() => setPlaylistSheetVisible(true), 350);
  };

  const handleToggleSongInPlaylist = (playlistId: string) => {
    if (!currentSong) return;
    const store = usePlayerStore.getState();
    if (store.isSongInPlaylist(playlistId, currentSong.id)) {
      store.removeSongFromPlaylist(playlistId, currentSong.id);
    } else {
      store.addSongToPlaylist(playlistId, currentSong);
    }
  };

  const handleCreatePlaylist = () => {
    const trimmed = newPlaylistName.trim();
    if (!trimmed) return;
    const store = usePlayerStore.getState();
    const plId = store.createPlaylist(trimmed);
    if (currentSong) store.addSongToPlaylist(plId, currentSong);
    setNewPlaylistName('');
    setCreateModalVisible(false);
  };

  const handleToggleLikedSong = () => {
    if (currentSong) toggleFavorite(currentSong);
  };

  const handleSetSleepTimer = (minutes: number) => {
    usePlayerStore.getState().setSleepTimer(minutes);
    setSleepTimerSheetVisible(false);
  };

  const handleCancelSleepTimer = () => {
    usePlayerStore.getState().clearSleepTimer();
    setSleepTimerSheetVisible(false);
  };

  const handleSetSpeed = (speed: number) => {
    usePlayerStore.getState().setPlaybackSpeed(speed);
    setPlaybackRate(speed);
    setSpeedSheetVisible(false);
  };

  // Download handler
  const [downloading, setDownloading] = useState(false);
  const isDownloaded = currentSong ? usePlayerStore.getState().isDownloaded(currentSong.id) : false;

  const handleDownload = async () => {
    if (!currentSong) return;
    setMenuVisible(false);
    const store = usePlayerStore.getState();
    if (store.isDownloaded(currentSong.id)) {
      deleteDownload(currentSong.id);
    } else {
      setDownloading(true);
      try {
        await downloadSong(currentSong);
      } finally {
        setDownloading(false);
      }
    }
  };

  // Filtered & sorted playlists for the sheet
  const filteredPlaylists = React.useMemo(() => {
    let list = [...customPlaylists];
    if (playlistSearchQuery.trim()) {
      const q = playlistSearchQuery.trim().toLowerCase();
      list = list.filter((pl) => pl.name.toLowerCase().includes(q));
    }
    switch (sortOption) {
      case 'recently_updated':
        list.sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
        break;
      case 'recently_added':
        list.sort((a, b) => b.createdAt - a.createdAt);
        break;
      case 'alphabetical':
        list.sort((a, b) => a.name.localeCompare(b.name));
        break;
    }
    return list;
  }, [customPlaylists, playlistSearchQuery, sortOption]);

  const savedInPlaylists = filteredPlaylists.filter(
    (pl) => currentSong && pl.songs.some((s) => s.id === currentSong.id)
  );
  const otherPlaylists = filteredPlaylists.filter(
    (pl) => !currentSong || !pl.songs.some((s) => s.id === currentSong.id)
  );

  const sortLabels: Record<string, string> = {
    recently_updated: 'Recently updated',
    recently_added: 'Recently added',
    alphabetical: 'Alphabetical',
  };

  const fmt = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const formatCount = (n?: number) => {
    if (!n) return '';
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
    return String(n);
  };

  if (!currentSong) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.textSecondary }}>No song selected</Text>
      </View>
    );
  }

  const liked = isFavorite(currentSong.id);
  const repeatColor = repeatMode === 'off' ? colors.textSecondary : Colors.primary;
  const primaryArtistName =
    currentSong.artistsList?.[0]?.name || currentSong.artists.split(',')[0]?.trim();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* ── Header ── */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
            <Ionicons name="chevron-down" size={28} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
              PLAYING FROM{currentSong.album?.name ? ' ALBUM' : ''}
            </Text>
            <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
              {currentSong.album?.name || 'Now Playing'}
            </Text>
          </View>
          <TouchableOpacity onPress={() => setMenuVisible(true)} style={styles.headerBtn}>
            <Ionicons name="ellipsis-vertical" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* ── Artwork ── */}
        <View style={styles.artworkContainer}>
          <Image
            source={{ uri: currentSong.image }}
            style={[styles.artwork, { width: ARTWORK_SIZE, height: ARTWORK_SIZE }]}
          />
        </View>

        {/* ── Song Info ── */}
        <View style={styles.infoRow}>
          <View style={styles.infoText}>
            <Text style={[styles.songName, { color: colors.text }]} numberOfLines={1}>
              {currentSong.name}
            </Text>
            <Text style={[styles.songArtist, { color: colors.textSecondary }]} numberOfLines={1}>
              {currentSong.artists}
            </Text>
          </View>
          <TouchableOpacity onPress={() => toggleFavorite(currentSong)}>
            <Ionicons
              name={liked ? 'heart' : 'heart-outline'}
              size={26}
              color={liked ? Colors.primary : colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        {/* ── Seek Bar ── */}
        <View style={styles.seekContainer}>
          <SeekBar position={position} duration={duration} onSeek={handleSeek} />
          <View style={styles.timeRow}>
            <Text style={[styles.time, { color: colors.textSecondary }]}>{fmt(position)}</Text>
            <Text style={[styles.time, { color: colors.textSecondary }]}>{fmt(duration)}</Text>
          </View>
        </View>

        {/* ── Controls ── */}
        <View style={styles.controls}>
          <TouchableOpacity onPress={() => usePlayerStore.getState().toggleShuffle()}>
            <Ionicons name="shuffle" size={24} color={shuffleMode ? Colors.primary : colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handlePrev}>
            <Ionicons name="play-skip-back" size={32} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.playBtn, { backgroundColor: Colors.primary }]} onPress={handlePlayPause}>
            <Ionicons name={isPlaying ? 'pause' : 'play'} size={32} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleNext}>
            <Ionicons name="play-skip-forward" size={32} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => usePlayerStore.getState().toggleRepeat()}>
            <Ionicons name="repeat" size={24} color={repeatColor} />
            {repeatMode === 'one' && <Text style={styles.repeatBadge}>1</Text>}
          </TouchableOpacity>
        </View>

        {/* ── Bottom action row ── */}
        <View style={styles.bottomActions}>
          <TouchableOpacity style={styles.deviceRow} onPress={() => setConnectSheetVisible(true)} activeOpacity={0.7}>
            <Ionicons name="phone-portrait-outline" size={16} color={Colors.primary} />
            <Text style={[styles.deviceText, { color: Colors.primary }]}>Phone Speaker</Text>
          </TouchableOpacity>
          <View style={styles.bottomRight}>
            {/* Playback speed */}
            <TouchableOpacity onPress={() => setSpeedSheetVisible(true)} style={styles.bottomBtn}>
              <Text style={[styles.speedLabel, { color: playbackSpeed !== 1.0 ? Colors.primary : colors.textSecondary }]}>
                {playbackSpeed}x
              </Text>
            </TouchableOpacity>
            {/* Sleep timer */}
            <TouchableOpacity onPress={() => setSleepTimerSheetVisible(true)} style={styles.bottomBtn}>
              <Ionicons
                name="timer-outline"
                size={22}
                color={sleepTimerEnd ? Colors.primary : colors.textSecondary}
              />
              {sleepTimeLeft && (
                <Text style={[styles.timerBadge, { color: Colors.primary }]}>{sleepTimeLeft}</Text>
              )}
            </TouchableOpacity>
            {/* Share */}
            <TouchableOpacity onPress={openShareSheet} style={styles.bottomBtn}>
              <Ionicons name="share-social-outline" size={22} color={colors.textSecondary} />
            </TouchableOpacity>
            {/* Download */}
            <TouchableOpacity onPress={handleDownload} style={styles.bottomBtn}>
              {downloading ? (
                <ActivityIndicator size={18} color={Colors.primary} />
              ) : (
                <Ionicons
                  name={isDownloaded ? 'checkmark-circle' : 'download-outline'}
                  size={22}
                  color={isDownloaded ? Colors.primary : colors.textSecondary}
                />
              )}
            </TouchableOpacity>
            {/* Queue */}
            <TouchableOpacity onPress={() => navigation.navigate('Queue')} style={styles.bottomBtn}>
              <Ionicons name="list-outline" size={22} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Divider ── */}
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* ── Lyrics Section ── */}
        {
          <TouchableOpacity
            style={[styles.card, { backgroundColor: colors.card }]}
            onPress={() => {
              if (lyricsResult) setLyricsFullscreen(true);
              else setLyricsSheetVisible(true);
            }}
            activeOpacity={0.7}
          >
            <View style={styles.lyricsHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>Lyrics</Text>
              <Ionicons name="expand-outline" size={20} color={colors.textSecondary} />
            </View>
            {loadingLyrics ? (
              <ActivityIndicator size="small" color={Colors.primary} style={{ marginVertical: Spacing.lg }} />
            ) : lyricsPlainText ? (
              <Text style={[styles.lyricsPreview, { color: colors.textSecondary }]} numberOfLines={4}>
                {lyricsPlainText}
              </Text>
            ) : (
              <Text style={[styles.lyricsPreview, { color: colors.textSecondary }]}>
                Tap to view lyrics
              </Text>
            )}
          </TouchableOpacity>
        }

        {/* ── About the Artist ── */}
        {primaryArtistName ? (
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>About the artist</Text>
            {loadingArtist ? (
              <ActivityIndicator size="small" color={Colors.primary} style={{ marginVertical: Spacing.lg }} />
            ) : (
              <>
                {artistDetail?.image ? (
                  <Image source={{ uri: artistDetail.image }} style={styles.artistHeroImage} />
                ) : null}
                <View style={styles.artistInfoRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.artistName, { color: colors.text }]}>
                      {artistDetail?.name || primaryArtistName}
                    </Text>
                    {(artistDetail?.fanCount || artistDetail?.followerCount) ? (
                      <Text style={[styles.artistStats, { color: colors.textSecondary }]}>
                        {formatCount(artistDetail?.fanCount || artistDetail?.followerCount)} monthly listeners
                      </Text>
                    ) : null}
                  </View>
                  <TouchableOpacity style={[styles.followBtn, { borderColor: colors.text }]}>
                    <Text style={[styles.followText, { color: colors.text }]}>Follow</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        ) : null}

        {/* ── Explore Artist ── */}
        {exploreCards.length > 0 && artistDetail ? (
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Explore {artistDetail.name?.split(' ')[0]}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm }}>
              {exploreCards.map((card) => (
                <View key={card.id} style={styles.exploreCard}>
                  <Image source={{ uri: card.image }} style={styles.exploreImage} />
                  <Text style={[styles.exploreLabel, { color: colors.text }]} numberOfLines={2}>
                    {card.title}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* ── Credits ── */}
        {credits.length > 0 ? (
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <View style={styles.creditHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>Credits</Text>
              <TouchableOpacity onPress={() => setCreditsSheetVisible(true)}>
                <Text style={[styles.showAll, { color: Colors.primary }]}>Show all</Text>
              </TouchableOpacity>
            </View>
            {credits
              .flatMap((g) => g.people)
              .slice(0, 3)
              .map((p, i) => (
                <View key={`${p.name}-${i}`} style={styles.creditRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.creditName, { color: colors.text }]}>{p.name}</Text>
                    {p.role ? (
                      <Text style={[styles.creditRole, { color: colors.textSecondary }]}>{p.role}</Text>
                    ) : null}
                  </View>
                </View>
              ))}
          </View>
        ) : null}
      </ScrollView>

      {/* ═══ 3-dot Menu Bottom Sheet ═══ */}
      <BottomSheet visible={menuVisible} onClose={() => setMenuVisible(false)}>
        <View style={styles.menuSongRow}>
          <Image source={{ uri: currentSong.image }} style={styles.menuSongImg} />
          <View style={{ flex: 1, marginLeft: Spacing.sm }}>
            <Text style={[styles.menuSongName, { color: colors.text }]} numberOfLines={1}>
              {currentSong.name}
            </Text>
            <Text style={[styles.menuSongArtist, { color: colors.textSecondary }]} numberOfLines={1}>
              {currentSong.artists}{currentSong.album?.name ? ` · ${currentSong.album.name}` : ''}
            </Text>
          </View>
        </View>
        <View style={[styles.menuDivider, { backgroundColor: colors.border }]} />
        <MenuItem icon="share-social-outline" label="Share" colors={colors} onPress={openShareSheet} />
        <MenuItem icon="add-circle-outline" label="Add to other playlist" colors={colors} onPress={handleAddToPlaylist} />
        <MenuItem icon="list-outline" label="Add to Queue" colors={colors} onPress={handleAddToQueue} />
        <MenuItem icon="disc-outline" label="Go to album" colors={colors} onPress={handleGoToAlbum} />
        <MenuItem icon="person-outline" label="Go to artist" colors={colors} onPress={handleGoToArtist} />
        <MenuItem icon="document-text-outline" label="View lyrics" colors={colors} onPress={() => {
          setMenuVisible(false);
          setTimeout(() => {
            if (lyricsResult) setLyricsFullscreen(true);
            else setLyricsSheetVisible(true);
          }, 350);
        }} />
        <MenuItem icon="timer-outline" label="Sleep timer" colors={colors} onPress={() => {
          setMenuVisible(false);
          setTimeout(() => setSleepTimerSheetVisible(true), 350);
        }} />
        <MenuItem icon="speedometer-outline" label={`Playback speed (${playbackSpeed}x)`} colors={colors} onPress={() => {
          setMenuVisible(false);
          setTimeout(() => setSpeedSheetVisible(true), 350);
        }} />
        <MenuItem
          icon={isDownloaded ? 'checkmark-circle' : 'download-outline'}
          label={downloading ? 'Downloading...' : isDownloaded ? 'Remove download' : 'Download'}
          colors={colors}
          onPress={handleDownload}
        />
        <MenuItem icon="musical-notes-outline" label="Start a Jam" colors={colors} onPress={() => setMenuVisible(false)} />
      </BottomSheet>

      {/* ═══ Lyrics Bottom Sheet (plain/fallback) ═══ */}
      <BottomSheet visible={lyricsSheetVisible} onClose={() => setLyricsSheetVisible(false)}>
        <View style={styles.lyricsSheetHeader}>
          <Image source={{ uri: currentSong.image }} style={styles.creditsArt} />
          <Text style={[styles.creditsSongName, { color: colors.text }]} numberOfLines={1}>
            {currentSong.name}
          </Text>
          <Text style={[styles.creditsSongArtist, { color: colors.textSecondary }]} numberOfLines={1}>
            {currentSong.artists}
          </Text>
        </View>
        <View style={[styles.menuDivider, { backgroundColor: colors.border }]} />
        {loadingLyrics ? (
          <ActivityIndicator size="large" color={Colors.primary} style={{ marginVertical: Spacing.xxl }} />
        ) : lyricsPlainText ? (
          <Text style={[styles.lyricsFullText, { color: colors.text }]}>{lyricsPlainText}</Text>
        ) : (
          <Text style={[styles.lyricsFullText, { color: colors.textSecondary, textAlign: 'center' }]}>
            Lyrics not available for this song
          </Text>
        )}
      </BottomSheet>

      {/* ═══ Full-screen Synced Lyrics ═══ */}
      <SyncedLyricsView
        visible={lyricsFullscreen}
        onClose={() => setLyricsFullscreen(false)}
        syncedLyrics={lyricsResult?.syncedLyrics ?? null}
        plainLyrics={lyricsResult?.plainLyrics ?? null}
        songName={currentSong.name}
        artistName={currentSong.artists}
        songImage={currentSong.image}
      />

      {/* ═══ Sleep Timer Bottom Sheet ═══ */}
      <BottomSheet visible={sleepTimerSheetVisible} onClose={() => setSleepTimerSheetVisible(false)} title="Sleep Timer">
        {sleepTimerEnd && (
          <View style={[styles.timerActiveRow, { backgroundColor: Colors.primary + '20' }]}>
            <Ionicons name="timer" size={22} color={Colors.primary} />
            <Text style={[styles.timerActiveText, { color: Colors.primary }]}>
              Timer active: {sleepTimeLeft} remaining
            </Text>
            <TouchableOpacity onPress={handleCancelSleepTimer}>
              <Text style={[styles.timerCancelText, { color: '#FF3B30' }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        )}
        {SLEEP_TIMER_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.minutes}
            style={styles.timerOption}
            onPress={() => handleSetSleepTimer(opt.minutes)}
            activeOpacity={0.6}
          >
            <Ionicons name="time-outline" size={22} color={colors.text} />
            <Text style={[styles.timerOptionLabel, { color: colors.text }]}>{opt.label}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity
          style={styles.timerOption}
          onPress={() => handleSetSleepTimer(0.083)} // ~5 seconds for "end of song" feel, or we handle it properly
          activeOpacity={0.6}
        >
          <Ionicons name="musical-note-outline" size={22} color={colors.text} />
          <Text style={[styles.timerOptionLabel, { color: colors.text }]}>End of current song</Text>
        </TouchableOpacity>
      </BottomSheet>

      {/* ═══ Playback Speed Bottom Sheet ═══ */}
      <BottomSheet visible={speedSheetVisible} onClose={() => setSpeedSheetVisible(false)} title="Playback Speed">
        {SPEED_OPTIONS.map((speed) => (
          <TouchableOpacity
            key={speed}
            style={styles.sortRow}
            onPress={() => handleSetSpeed(speed)}
            activeOpacity={0.6}
          >
            <Text style={[styles.sortLabel, { color: playbackSpeed === speed ? Colors.primary : colors.text }]}>
              {speed}x {speed === 1.0 ? '(Normal)' : ''}
            </Text>
            {playbackSpeed === speed && <Ionicons name="checkmark" size={22} color={Colors.primary} />}
          </TouchableOpacity>
        ))}
      </BottomSheet>

      {/* ═══ Share Style Bottom Sheet ═══ */}
      <BottomSheet visible={shareSheetVisible} onClose={() => setShareSheetVisible(false)} title="Share Song">
        <View style={styles.sharePreview}>
          <Image source={{ uri: currentSong.image }} style={styles.sharePreviewArt} />
          <View style={{ flex: 1, marginLeft: Spacing.md }}>
            <Text style={[styles.sharePreviewTitle, { color: colors.text }]} numberOfLines={1}>{currentSong.name}</Text>
            <Text style={[styles.sharePreviewArtist, { color: colors.textSecondary }]} numberOfLines={1}>{currentSong.artists}</Text>
          </View>
        </View>
        <View style={[styles.menuDivider, { backgroundColor: colors.border, marginVertical: Spacing.sm }]} />
        {(
          [
            { style: 'nowPlaying' as ShareStyle, icon: 'headset-outline' as const, label: 'Now Playing', desc: 'Share what you\'re listening to' },
            { style: 'recommendation' as ShareStyle, icon: 'flame-outline' as const, label: 'Recommend', desc: 'Suggest this song to friends' },
            { style: 'lyrics' as ShareStyle, icon: 'document-text-outline' as const, label: 'Share Lyrics', desc: 'Share a lyrics snippet' },
            { style: 'minimal' as ShareStyle, icon: 'link-outline' as const, label: 'Quick Share', desc: 'Just the song link' },
          ] as const
        ).map((opt) => (
          <TouchableOpacity
            key={opt.style}
            style={styles.shareOption}
            onPress={() => handleShare(opt.style)}
            activeOpacity={0.6}
          >
            <Ionicons name={opt.icon} size={24} color={Colors.primary} style={{ marginRight: Spacing.md }} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.shareOptLabel, { color: colors.text }]}>{opt.label}</Text>
              <Text style={[styles.shareOptDesc, { color: colors.textSecondary }]}>{opt.desc}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        ))}
      </BottomSheet>

      {/* ═══ Connect / Device Sheet ═══ */}
      <ConnectSheet visible={connectSheetVisible} onClose={() => setConnectSheetVisible(false)} />

      {/* ═══ Credits Bottom Sheet ═══ */}
      <BottomSheet visible={creditsSheetVisible} onClose={() => setCreditsSheetVisible(false)}>
        <View style={styles.creditsHeader}>
          <Image source={{ uri: currentSong.image }} style={styles.creditsArt} />
          <Text style={[styles.creditsSongName, { color: colors.text }]} numberOfLines={1}>
            {currentSong.name}
          </Text>
          <Text style={[styles.creditsSongArtist, { color: colors.textSecondary }]} numberOfLines={1}>
            {currentSong.artists}
          </Text>
        </View>
        <View style={[styles.menuDivider, { backgroundColor: colors.border }]} />
        {credits.map((group, gi) => (
          <View key={gi} style={{ marginBottom: Spacing.lg }}>
            <Text style={[styles.creditsGroupTitle, { color: colors.text }]}>{group.title}</Text>
            {group.people.map((p, pi) => (
              <View key={`${gi}-${pi}`} style={styles.creditsPersonRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.creditsPersonName, { color: colors.text }]}>{p.name}</Text>
                  {p.role ? (
                    <Text style={[styles.creditsPersonRole, { color: colors.textSecondary }]}>{p.role}</Text>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        ))}
        <TouchableOpacity
          style={[styles.reportBtn, { borderColor: colors.textSecondary }]}
          onPress={() => setCreditsSheetVisible(false)}
        >
          <Text style={[styles.reportText, { color: colors.text }]}>Report error</Text>
        </TouchableOpacity>
      </BottomSheet>

      {/* ═══ Add to Playlist Bottom Sheet ═══ */}
      <BottomSheet visible={playlistSheetVisible} onClose={() => { setPlaylistSheetVisible(false); setPlaylistSearchQuery(''); }}>
        <View style={styles.plHeaderRow}>
          <Text style={[styles.plHeaderTitle, { color: colors.text }]}>Saved in</Text>
          <TouchableOpacity
            onPress={() => {
              setPlaylistSheetVisible(false);
              setPlaylistSearchQuery('');
              setNewPlaylistName(currentSong?.name || '');
              setTimeout(() => setCreateModalVisible(true), 350);
            }}
          >
            <Text style={[styles.newPlaylistText, { color: Colors.primary }]}>New playlist</Text>
          </TouchableOpacity>
        </View>

        {savedInPlaylists.map((pl) => (
            <TouchableOpacity
              key={pl.id}
              style={styles.playlistRow}
              onPress={() => handleToggleSongInPlaylist(pl.id)}
              activeOpacity={0.6}
            >
              {pl.songs.length > 0 && pl.songs[0]?.image ? (
                <Image source={{ uri: pl.songs[0].image }} style={styles.plThumb} />
              ) : (
                <View style={[styles.plThumb, { backgroundColor: colors.border, justifyContent: 'center', alignItems: 'center' }]}>
                  <Ionicons name="musical-notes" size={18} color={colors.textSecondary} />
                </View>
              )}
              <View style={{ flex: 1, marginLeft: Spacing.sm }}>
                <Text style={[styles.plName, { color: colors.text }]} numberOfLines={1}>{pl.name}</Text>
                <Text style={[styles.plCount, { color: colors.textSecondary }]}>{pl.songs.length} songs</Text>
              </View>
              <Ionicons name="checkmark-circle" size={26} color="#1DB954" />
            </TouchableOpacity>
          ))}

        <View style={[styles.plSearchRow, { backgroundColor: colors.inputBg || colors.border }]}>
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            style={[styles.plSearchInput, { color: colors.text }]}
            placeholder="Find playlist"
            placeholderTextColor={colors.textSecondary}
            value={playlistSearchQuery}
            onChangeText={setPlaylistSearchQuery}
            returnKeyType="search"
          />
          <TouchableOpacity onPress={() => setSortSheetVisible(true)}>
            <Text style={[styles.plSortBtn, { color: colors.text }]}>Sort</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.playlistRow} activeOpacity={0.6} onPress={handleToggleLikedSong}>
          <View style={[styles.plThumb, { backgroundColor: '#6C3BF5', justifyContent: 'center', alignItems: 'center' }]}>
            <Ionicons name="heart" size={18} color="#FFF" />
          </View>
          <View style={{ flex: 1, marginLeft: Spacing.sm }}>
            <Text style={[styles.plName, { color: colors.text }]}>Liked Songs</Text>
          </View>
          {currentSong && isFavorite(currentSong.id) ? (
            <Ionicons name="checkmark-circle" size={26} color="#1DB954" />
          ) : (
            <Ionicons name="add-circle-outline" size={26} color={colors.textSecondary} />
          )}
        </TouchableOpacity>

        {otherPlaylists.map((pl) => (
            <TouchableOpacity
              key={pl.id}
              style={styles.playlistRow}
              onPress={() => handleToggleSongInPlaylist(pl.id)}
              activeOpacity={0.6}
            >
              {pl.songs.length > 0 && pl.songs[0]?.image ? (
                <Image source={{ uri: pl.songs[0].image }} style={styles.plThumb} />
              ) : (
                <View style={[styles.plThumb, { backgroundColor: colors.border, justifyContent: 'center', alignItems: 'center' }]}>
                  <Ionicons name="musical-notes" size={18} color={colors.textSecondary} />
                </View>
              )}
              <View style={{ flex: 1, marginLeft: Spacing.sm }}>
                <Text style={[styles.plName, { color: colors.text }]} numberOfLines={1}>{pl.name}</Text>
                <Text style={[styles.plCount, { color: colors.textSecondary }]}>{pl.songs.length} songs</Text>
              </View>
              <TouchableOpacity onPress={() => handleToggleSongInPlaylist(pl.id)}>
                <Ionicons name="add-circle-outline" size={26} color={colors.textSecondary} />
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
      </BottomSheet>

      {/* ═══ Sort Bottom Sheet ═══ */}
      <BottomSheet visible={sortSheetVisible} onClose={() => setSortSheetVisible(false)} title="Sort by">
        {(['recently_updated', 'recently_added', 'alphabetical'] as const).map((opt) => (
          <TouchableOpacity
            key={opt}
            style={styles.sortRow}
            activeOpacity={0.6}
            onPress={() => {
              setSortOption(opt);
              setSortSheetVisible(false);
            }}
          >
            <Text
              style={[
                styles.sortLabel,
                { color: sortOption === opt ? Colors.primary : colors.text },
              ]}
            >
              {sortLabels[opt]}
            </Text>
            {sortOption === opt && (
              <Ionicons name="checkmark" size={22} color={Colors.primary} />
            )}
          </TouchableOpacity>
        ))}
      </BottomSheet>

      {/* ═══ Create New Playlist Modal ═══ */}
      <Modal
        visible={createModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <View style={styles.createOverlay}>
          <View style={[styles.createCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.createTitle, { color: colors.text }]}>Give your playlist a name</Text>
            <TextInput
              style={[styles.createInput, { color: colors.text, borderBottomColor: colors.textSecondary }]}
              value={newPlaylistName}
              onChangeText={setNewPlaylistName}
              placeholder="Playlist name"
              placeholderTextColor={colors.textSecondary}
              autoFocus
              selectionColor={Colors.primary}
            />
            <View style={styles.createBtns}>
              <TouchableOpacity
                style={[styles.createBtn, { borderColor: colors.textSecondary, borderWidth: 1 }]}
                onPress={() => { setCreateModalVisible(false); setNewPlaylistName(''); }}
              >
                <Text style={[styles.createBtnText, { color: colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.createBtn, { backgroundColor: Colors.primary }]}
                onPress={handleCreatePlaylist}
              >
                <Text style={[styles.createBtnText, { color: '#FFF' }]}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ─── Menu Item component ───
function MenuItem({ icon, label, colors, onPress }: { icon: any; label: string; colors: any; onPress: () => void }) {
  return (
    <TouchableOpacity style={menuStyles.row} onPress={onPress} activeOpacity={0.6}>
      <Ionicons name={icon} size={22} color={colors.text} />
      <Text style={[menuStyles.label, { color: colors.text }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const menuStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: Spacing.md },
  label: { fontSize: FontSize.md, fontWeight: '500' },
});

// ─── Styles ───
const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: Spacing.lg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Spacing.sm },
  headerBtn: { padding: Spacing.xs },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerSubtitle: { fontSize: 10, fontWeight: '600', letterSpacing: 1 },
  headerTitle: { fontSize: FontSize.sm, fontWeight: '700', marginTop: 2 },

  artworkContainer: { alignItems: 'center', marginVertical: Spacing.md },
  artwork: { borderRadius: BorderRadius.lg, backgroundColor: '#333' },

  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.md },
  infoText: { flex: 1, marginRight: Spacing.md },
  songName: { fontSize: FontSize.xl, fontWeight: '700' },
  songArtist: { fontSize: FontSize.md, marginTop: 4 },

  seekContainer: { marginBottom: Spacing.sm },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  time: { fontSize: FontSize.xs },

  controls: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.md, marginBottom: Spacing.md },
  playBtn: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center' },
  repeatBadge: { position: 'absolute', top: -2, right: -6, fontSize: 10, fontWeight: '700', color: Colors.primary },

  bottomActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.xs, marginBottom: Spacing.md },
  deviceRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  deviceText: { fontSize: FontSize.xs, fontWeight: '600' },
  bottomRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  bottomBtn: { padding: 4, flexDirection: 'row', alignItems: 'center', gap: 2 },
  speedLabel: { fontSize: FontSize.sm, fontWeight: '700' },
  timerBadge: { fontSize: FontSize.xs, fontWeight: '600' },

  divider: { height: 1, marginVertical: Spacing.md },

  card: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    overflow: 'hidden',
  },
  section: { marginBottom: Spacing.lg },
  sectionTitle: { fontSize: FontSize.lg, fontWeight: '700', marginBottom: Spacing.md },

  // Lyrics
  lyricsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  lyricsPreview: { fontSize: FontSize.md, lineHeight: 22 },
  lyricsSheetHeader: { alignItems: 'center', paddingVertical: Spacing.sm },
  lyricsFullText: { fontSize: FontSize.md, lineHeight: 26, paddingVertical: Spacing.md },

  // Sleep timer
  timerActiveRow: { flexDirection: 'row', alignItems: 'center', padding: Spacing.md, borderRadius: BorderRadius.md, marginBottom: Spacing.md, gap: Spacing.sm },
  timerActiveText: { flex: 1, fontSize: FontSize.sm, fontWeight: '600' },
  timerCancelText: { fontSize: FontSize.sm, fontWeight: '700' },
  timerOption: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: Spacing.md },
  timerOptionLabel: { fontSize: FontSize.md, fontWeight: '500' },

  artistHeroImage: { width: '100%', height: 180, borderRadius: BorderRadius.md, backgroundColor: '#333', marginBottom: Spacing.md },
  artistInfoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  artistName: { fontSize: FontSize.xl, fontWeight: '700' },
  artistStats: { fontSize: FontSize.sm, marginTop: 2 },
  followBtn: { borderWidth: 1, borderRadius: BorderRadius.full, paddingHorizontal: Spacing.lg, paddingVertical: 6 },
  followText: { fontSize: FontSize.sm, fontWeight: '700' },

  exploreCard: { width: 120, marginRight: Spacing.xs },
  exploreImage: { width: 120, height: 120, borderRadius: BorderRadius.sm, backgroundColor: '#333', marginBottom: 4 },
  exploreLabel: { fontSize: FontSize.xs, fontWeight: '500' },

  creditHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md },
  showAll: { fontSize: FontSize.sm, fontWeight: '600' },
  creditRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm },
  creditName: { fontSize: FontSize.md, fontWeight: '600' },
  creditRole: { fontSize: FontSize.sm, marginTop: 2 },

  menuSongRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm },
  menuSongImg: { width: 48, height: 48, borderRadius: BorderRadius.sm, backgroundColor: '#333' },
  menuSongName: { fontSize: FontSize.md, fontWeight: '600' },
  menuSongArtist: { fontSize: FontSize.sm, marginTop: 2 },
  menuDivider: { height: 1, marginVertical: Spacing.sm },

  creditsHeader: { alignItems: 'center', paddingVertical: Spacing.sm },
  creditsArt: { width: 56, height: 56, borderRadius: BorderRadius.sm, backgroundColor: '#333', marginBottom: Spacing.sm },
  creditsSongName: { fontSize: FontSize.lg, fontWeight: '700' },
  creditsSongArtist: { fontSize: FontSize.sm, marginTop: 2 },
  creditsGroupTitle: { fontSize: FontSize.lg, fontWeight: '700', marginBottom: Spacing.sm },
  creditsPersonRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm },
  creditsPersonName: { fontSize: FontSize.md, fontWeight: '500' },
  creditsPersonRole: { fontSize: FontSize.sm, marginTop: 2 },

  reportBtn: { alignSelf: 'center', borderWidth: 1, borderRadius: BorderRadius.full, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm, marginTop: Spacing.md, marginBottom: Spacing.lg },
  reportText: { fontSize: FontSize.sm, fontWeight: '600' },

  // Playlist sheet
  playlistRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm },
  plThumb: { width: 44, height: 44, borderRadius: BorderRadius.sm, backgroundColor: '#333' },
  plName: { fontSize: FontSize.md, fontWeight: '600' },
  plCount: { fontSize: FontSize.xs, marginTop: 2 },
  plSearchRow: { flexDirection: 'row', alignItems: 'center', borderRadius: BorderRadius.sm, paddingHorizontal: Spacing.sm, paddingVertical: Spacing.sm, marginVertical: Spacing.sm, gap: Spacing.sm },
  plSearchInput: { flex: 1, fontSize: FontSize.sm, paddingVertical: 0 },
  plSortBtn: { fontSize: FontSize.sm, fontWeight: '600' },
  plHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  plHeaderTitle: { fontSize: FontSize.lg, fontWeight: '700' },
  newPlaylistText: { fontSize: FontSize.md, fontWeight: '700' },

  // Sort sheet
  sortRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14 },
  sortLabel: { fontSize: FontSize.md, fontWeight: '500' },

  // Create playlist modal
  createOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: Spacing.xl },
  createCard: { width: '100%', borderRadius: BorderRadius.lg, padding: Spacing.xl, alignItems: 'center' },
  createTitle: { fontSize: FontSize.xl, fontWeight: '700', marginBottom: Spacing.xl, textAlign: 'center' },
  createInput: { width: '100%', fontSize: FontSize.xxl, fontWeight: '600', borderBottomWidth: 2, paddingBottom: Spacing.sm, marginBottom: Spacing.xl, textAlign: 'center' },
  createBtns: { flexDirection: 'row', gap: Spacing.md },
  createBtn: { borderRadius: BorderRadius.full, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm },
  createBtnText: { fontSize: FontSize.md, fontWeight: '700' },

  // Share sheet
  sharePreview: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm },
  sharePreviewArt: { width: 52, height: 52, borderRadius: BorderRadius.sm, backgroundColor: '#333' },
  sharePreviewTitle: { fontSize: FontSize.md, fontWeight: '700' },
  sharePreviewArtist: { fontSize: FontSize.sm, marginTop: 2 },
  shareOption: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 4 },
  shareOptLabel: { fontSize: FontSize.md, fontWeight: '600' },
  shareOptDesc: { fontSize: FontSize.xs, marginTop: 2 },
});
