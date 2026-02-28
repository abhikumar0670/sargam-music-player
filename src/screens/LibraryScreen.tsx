import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';
import { usePlayerStore } from '../store/playerStore';
import { loadAndPlay } from '../services/audioPlayer';
import { Song, ArtistBrief } from '../types';
import SongCard from '../components/SongCard';
import SongOptionsSheet from '../components/SongOptionsSheet';

type LibraryFilter = 'All' | 'Playlists' | 'Artists' | 'Albums' | 'Downloaded';
type SortMode = 'recent' | 'az' | 'creator';

export default function LibraryScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const [filter, setFilter] = useState<LibraryFilter>('All');
  const [sortMode, setSortMode] = useState<SortMode>('recent');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [optionsSong, setOptionsSong] = useState<Song | null>(null);
  const [optionsVisible, setOptionsVisible] = useState(false);

  const favorites = usePlayerStore((s) => s.favorites);
  const customPlaylists = usePlayerStore((s) => s.customPlaylists);
  const downloads = usePlayerStore((s) => s.downloads);
  const recentlyPlayed = usePlayerStore((s) => s.recentlyPlayed);

  // Derive unique artists from favorites + recently played
  const uniqueArtists = useMemo(() => {
    const artistMap = new Map<string, { name: string; image: string; songCount: number }>();
    [...favorites, ...recentlyPlayed.map((r) => r.song)].forEach((song) => {
      const name = song.artists.split(',')[0]?.trim() || 'Unknown';
      const existing = artistMap.get(name);
      if (existing) {
        existing.songCount++;
      } else {
        artistMap.set(name, { name, image: song.image, songCount: 1 });
      }
    });
    return Array.from(artistMap.values()).sort((a, b) => b.songCount - a.songCount);
  }, [favorites, recentlyPlayed]);

  // Derive unique albums from favorites
  const uniqueAlbums = useMemo(() => {
    const albumMap = new Map<string, { id: string; name: string; image: string; artist: string; songCount: number }>();
    favorites.forEach((song) => {
      if (song.album?.id && song.album?.name) {
        const existing = albumMap.get(song.album.id);
        if (existing) {
          existing.songCount++;
        } else {
          albumMap.set(song.album.id, {
            id: song.album.id,
            name: song.album.name,
            image: song.image,
            artist: song.artists.split(',')[0]?.trim() || '',
            songCount: 1,
          });
        }
      }
    });
    return Array.from(albumMap.values());
  }, [favorites]);

  const handleSongPress = async (song: Song) => {
    const store = usePlayerStore.getState();
    if (favorites.length > 0) store.setQueue(favorites);
    store.setSong(song);
    if (song.downloadUrl) await loadAndPlay(song.downloadUrl);
    store.play();
  };

  const filters: LibraryFilter[] = ['All', 'Playlists', 'Artists', 'Albums', 'Downloaded'];

  const renderFilterChips = () => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
      {filters.map((f) => (
        <TouchableOpacity
          key={f}
          style={[
            styles.chip,
            filter === f
              ? { backgroundColor: Colors.primary }
              : { backgroundColor: isDark ? '#2A2A2A' : '#F3F4F6', borderWidth: 1, borderColor: isDark ? '#333' : '#E5E7EB' },
          ]}
          onPress={() => setFilter(f)}
        >
          <Text style={[styles.chipText, { color: filter === f ? '#FFF' : colors.textSecondary }]}>
            {f}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderSortBar = () => (
    <View style={styles.sortBar}>
      <TouchableOpacity
        style={styles.sortBtn}
        onPress={() => {
          const modes: SortMode[] = ['recent', 'az', 'creator'];
          const next = modes[(modes.indexOf(sortMode) + 1) % modes.length];
          setSortMode(next);
        }}
      >
        <Ionicons name="swap-vertical" size={16} color={colors.textSecondary} />
        <Text style={[styles.sortLabel, { color: colors.textSecondary }]}>
          {sortMode === 'recent' ? 'Recently Added' : sortMode === 'az' ? 'A to Z' : 'Creator'}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => setViewMode(viewMode === 'list' ? 'grid' : 'list')}>
        <Ionicons
          name={viewMode === 'list' ? 'grid-outline' : 'list-outline'}
          size={20}
          color={colors.textSecondary}
        />
      </TouchableOpacity>
    </View>
  );

  // ─── Liked Songs card (pinned) ───
  const renderLikedSongsCard = () => (
    <TouchableOpacity
      style={[styles.likedCard, { backgroundColor: isDark ? '#1E1E1E' : '#FFF' }]}
      onPress={() => setFilter('All')}
      activeOpacity={0.7}
    >
      <View style={styles.likedGradient}>
        <Ionicons name="heart" size={28} color="#FFF" />
      </View>
      <View style={{ flex: 1, marginLeft: Spacing.md }}>
        <Text style={[styles.likedTitle, { color: colors.text }]}>Liked Songs</Text>
        <Text style={[styles.likedCount, { color: colors.textSecondary }]}>
          {favorites.length} song{favorites.length !== 1 ? 's' : ''}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
    </TouchableOpacity>
  );

  // ─── Playlist Items ───
  const renderPlaylistItem = (playlist: typeof customPlaylists[0]) => (
    <TouchableOpacity
      key={playlist.id}
      style={[styles.libraryItem, { backgroundColor: isDark ? '#1E1E1E' : '#FFF' }]}
      onPress={() => navigation.navigate('PlaylistDetail', { playlistId: playlist.id, playlistName: playlist.name })}
      activeOpacity={0.7}
    >
      <View style={[styles.playlistIcon, { backgroundColor: isDark ? '#333' : '#E5E7EB' }]}>
        <Ionicons name="musical-notes" size={24} color={Colors.primary} />
      </View>
      <View style={{ flex: 1, marginLeft: Spacing.md }}>
        <Text style={[styles.itemTitle, { color: colors.text }]} numberOfLines={1}>{playlist.name}</Text>
        <Text style={[styles.itemSubtitle, { color: colors.textSecondary }]}>
          Playlist · {playlist.songs.length} song{playlist.songs.length !== 1 ? 's' : ''}
        </Text>
      </View>
    </TouchableOpacity>
  );

  // ─── Artist Items ───
  const renderArtistItem = (artist: { name: string; image: string; songCount: number }, index: number) => (
    <TouchableOpacity
      key={`artist-${index}`}
      style={[styles.libraryItem, { backgroundColor: isDark ? '#1E1E1E' : '#FFF' }]}
      activeOpacity={0.7}
    >
      <Image source={{ uri: artist.image }} style={styles.artistImage} />
      <View style={{ flex: 1, marginLeft: Spacing.md }}>
        <Text style={[styles.itemTitle, { color: colors.text }]} numberOfLines={1}>{artist.name}</Text>
        <Text style={[styles.itemSubtitle, { color: colors.textSecondary }]}>Artist</Text>
      </View>
    </TouchableOpacity>
  );

  // ─── Album Items ───
  const renderAlbumItem = (album: typeof uniqueAlbums[0]) => (
    <TouchableOpacity
      key={album.id}
      style={[styles.libraryItem, { backgroundColor: isDark ? '#1E1E1E' : '#FFF' }]}
      onPress={() => navigation.navigate('AlbumDetail', { albumId: album.id, albumName: album.name })}
      activeOpacity={0.7}
    >
      <Image source={{ uri: album.image }} style={styles.albumImage} />
      <View style={{ flex: 1, marginLeft: Spacing.md }}>
        <Text style={[styles.itemTitle, { color: colors.text }]} numberOfLines={1}>{album.name}</Text>
        <Text style={[styles.itemSubtitle, { color: colors.textSecondary }]}>
          Album · {album.artist}
        </Text>
      </View>
    </TouchableOpacity>
  );

  // ─── Downloaded Songs ───
  const renderDownloadedItem = (dl: typeof downloads[0]) => (
    <TouchableOpacity
      key={dl.song.id}
      style={[styles.libraryItem, { backgroundColor: isDark ? '#1E1E1E' : '#FFF' }]}
      onPress={() => handleSongPress(dl.song)}
      activeOpacity={0.7}
    >
      <Image source={{ uri: dl.song.image }} style={styles.albumImage} />
      <View style={{ flex: 1, marginLeft: Spacing.md }}>
        <Text style={[styles.itemTitle, { color: colors.text }]} numberOfLines={1}>{dl.song.name}</Text>
        <Text style={[styles.itemSubtitle, { color: colors.textSecondary }]}>
          {dl.song.artists}
        </Text>
      </View>
      <Ionicons name="cloud-done" size={18} color={Colors.primary} />
    </TouchableOpacity>
  );

  // Sort helpers
  const sortedFavorites = useMemo(() => {
    const sorted = [...favorites];
    if (sortMode === 'az') sorted.sort((a, b) => a.name.localeCompare(b.name));
    if (sortMode === 'creator') sorted.sort((a, b) => a.artists.localeCompare(b.artists));
    return sorted;
  }, [favorites, sortMode]);

  // ─── All filter content ───
  const renderAllContent = () => (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
      {renderLikedSongsCard()}

      {/* Playlists (short preview) */}
      {customPlaylists.length > 0 && (
        <View style={styles.sectionInline}>
          {customPlaylists.slice(0, 4).map(renderPlaylistItem)}
        </View>
      )}

      {/* Artists (short preview) */}
      {uniqueArtists.length > 0 && (
        <View style={styles.sectionInline}>
          {uniqueArtists.slice(0, 3).map((a, i) => renderArtistItem(a, i))}
        </View>
      )}

      {/* Albums (short preview) */}
      {uniqueAlbums.length > 0 && (
        <View style={styles.sectionInline}>
          {uniqueAlbums.slice(0, 3).map(renderAlbumItem)}
        </View>
      )}

      {/* Downloaded */}
      {downloads.length > 0 && (
        <View style={styles.sectionInline}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="cloud-download-outline" size={18} color={Colors.primary} />
            <Text style={[styles.sectionHeaderText, { color: colors.text }]}>Downloaded</Text>
          </View>
          {downloads.slice(0, 3).map(renderDownloadedItem)}
        </View>
      )}

      {/* Empty state */}
      {favorites.length === 0 && customPlaylists.length === 0 && downloads.length === 0 && (
        <View style={styles.empty}>
          <Ionicons name="library-outline" size={64} color={colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Your Library Is Empty</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Start adding songs, playlists, and albums to build your collection.
          </Text>
        </View>
      )}
    </ScrollView>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Your Library</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={() => navigation.navigate('Search')} style={styles.headerBtn}>
            <Ionicons name="search" size={22} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              const name = `My Playlist #${customPlaylists.length + 1}`;
              usePlayerStore.getState().createPlaylist(name);
            }}
            style={styles.headerBtn}
          >
            <Ionicons name="add" size={26} color={colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter chips */}
      {renderFilterChips()}

      {/* Sort bar */}
      {renderSortBar()}

      {/* Content based on filter */}
      {filter === 'All' && renderAllContent()}

      {filter === 'Playlists' && (
        <FlatList
          data={customPlaylists}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => renderPlaylistItem(item)}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="musical-notes-outline" size={48} color={colors.textSecondary} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No Playlists</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                Tap + to create your first playlist
              </Text>
            </View>
          }
          contentContainerStyle={{ paddingBottom: 120, flexGrow: 1 }}
        />
      )}

      {filter === 'Artists' && (
        <FlatList
          data={uniqueArtists}
          keyExtractor={(item, i) => `artist-${i}`}
          renderItem={({ item, index }) => renderArtistItem(item, index)}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="people-outline" size={48} color={colors.textSecondary} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No Artists</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                Like songs to see artists here
              </Text>
            </View>
          }
          contentContainerStyle={{ paddingBottom: 120, flexGrow: 1 }}
        />
      )}

      {filter === 'Albums' && (
        <FlatList
          data={uniqueAlbums}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => renderAlbumItem(item)}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="disc-outline" size={48} color={colors.textSecondary} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No Albums</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                Like songs to see albums here
              </Text>
            </View>
          }
          contentContainerStyle={{ paddingBottom: 120, flexGrow: 1 }}
        />
      )}

      {filter === 'Downloaded' && (
        <FlatList
          data={downloads}
          keyExtractor={(item) => item.song.id}
          renderItem={({ item }) => renderDownloadedItem(item)}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="cloud-download-outline" size={48} color={colors.textSecondary} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No Downloads</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                Download songs for offline listening
              </Text>
            </View>
          }
          contentContainerStyle={{ paddingBottom: 120, flexGrow: 1 }}
        />
      )}

      <SongOptionsSheet
        visible={optionsVisible}
        song={optionsSong}
        onClose={() => setOptionsVisible(false)}
        navigation={navigation}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  headerTitle: {
    fontSize: FontSize.xxl,
    fontWeight: '800',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  headerBtn: {
    padding: Spacing.xs,
  },
  // Filter Chips
  chipRow: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    marginRight: Spacing.sm,
  },
  chipText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  // Sort Bar
  sortBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  sortLabel: {
    fontSize: FontSize.sm,
    fontWeight: '500',
  },
  // Liked Songs Card
  likedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.md,
    marginVertical: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  likedGradient: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  likedTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
  },
  likedCount: {
    fontSize: FontSize.sm,
    marginTop: 2,
  },
  // Library Items
  libraryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
  },
  playlistIcon: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  artistImage: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#333',
  },
  albumImage: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.sm,
    backgroundColor: '#333',
  },
  itemTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
  },
  itemSubtitle: {
    fontSize: FontSize.sm,
    marginTop: 2,
  },
  // Section inline
  sectionInline: {
    marginTop: Spacing.sm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  sectionHeaderText: {
    fontSize: FontSize.md,
    fontWeight: '700',
  },
  // Empty
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    marginTop: 60,
  },
  emptyTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    marginTop: Spacing.md,
  },
  emptySubtitle: {
    fontSize: FontSize.md,
    marginTop: Spacing.xs,
    textAlign: 'center',
    lineHeight: 20,
  },
});
