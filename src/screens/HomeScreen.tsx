import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
  Image,
  ScrollView,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '@clerk/clerk-expo';
import { useTheme } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';
import { searchSongs, searchAlbums, searchArtists } from '../api/saavn';
import { usePlayerStore } from '../store/playerStore';
import { Song, Album, ArtistBrief } from '../types';
import { loadAndPlay, configureAudio } from '../services/audioPlayer';
import SongCard from '../components/SongCard';
import AlbumCard from '../components/AlbumCard';
import ArtistCard from '../components/ArtistCard';
import SongOptionsSheet from '../components/SongOptionsSheet';
import { HomeScreenSkeleton } from '../components/SkeletonLoader';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const MIX_CARD_WIDTH = SCREEN_WIDTH * 0.42;

type Tab = 'For You' | 'Songs' | 'Artists' | 'Albums';

// ─── "Made for You" mix card data ───
const MADE_FOR_YOU_MIXES = [
  { id: 'mix1', name: 'Daily Mix 1', subtitle: 'Arijit Singh, Shreya Ghoshal and more', query: 'Arijit Singh romantic', color: '#4A148C' },
  { id: 'mix2', name: 'Daily Mix 2', subtitle: 'Diljit Dosanjh, AP Dhillon and more', query: 'Diljit Dosanjh hits', color: '#1B5E20' },
  { id: 'mix3', name: 'Chill Mix', subtitle: 'Relaxing Hindi tracks', query: 'chill hindi lofi', color: '#00838F' },
  { id: 'mix4', name: 'Workout Mix', subtitle: 'High energy Bollywood', query: 'workout bollywood pump', color: '#BF360C' },
  { id: 'mix5', name: 'Bollywood Hits', subtitle: 'Today\'s biggest tracks', query: 'bollywood hits 2024', color: '#AD1457' },
  { id: 'mix6', name: 'Punjabi Fire', subtitle: 'Latest Punjabi bangers', query: 'punjabi latest hits', color: '#E65100' },
];

// ─── New Releases queries ───
const NEW_RELEASE_QUERIES = ['new bollywood 2024', 'latest hindi songs', 'new releases hindi'];

export default function HomeScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { user } = useUser();
  const [activeTab, setActiveTab] = useState<Tab>('For You');
  const [songs, setSongs] = useState<Song[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [artists, setArtists] = useState<ArtistBrief[]>([]);
  const [newReleases, setNewReleases] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [optionsSong, setOptionsSong] = useState<Song | null>(null);
  const [optionsVisible, setOptionsVisible] = useState(false);

  const recentlyPlayed = usePlayerStore((s) => s.recentlyPlayed);

  const fetchSongs = useCallback(async (p: number, reset = false) => {
    try {
      const res = await searchSongs('trending', p);
      const mapped = res.songs || [];
      if (reset) setSongs(mapped);
      else setSongs((prev) => [...prev, ...mapped]);
      setHasMore(mapped.length >= 10);
    } catch (e) { console.error(e); }
  }, []);

  const fetchAlbums = useCallback(async () => {
    try {
      const res = await searchAlbums('bollywood');
      setAlbums(res.albums || []);
    } catch (e) { console.error(e); }
  }, []);

  const fetchArtists = useCallback(async () => {
    try {
      const queries = ['Arijit Singh', 'bollywood', 'Atif Aslam', 'Shreya Ghoshal', 'pop', 'Jubin Nautiyal'];
      const results = await Promise.all(queries.map((q) => searchArtists(q, 0, 10)));
      const allArtists = results.flatMap((r) => r.artists || []);
      const seen = new Set<string>();
      const unique = allArtists.filter((a) => {
        if (seen.has(a.id) || !a.image) return false;
        seen.add(a.id);
        return true;
      });
      setArtists(unique);
    } catch (e) { console.error(e); }
  }, []);

  const fetchNewReleases = useCallback(async () => {
    try {
      const results = await Promise.all(NEW_RELEASE_QUERIES.map((q) => searchSongs(q, 0, 10)));
      const all = results.flatMap((r) => r.songs || []);
      const seen = new Set<string>();
      const unique = all.filter((s) => {
        if (seen.has(s.id)) return false;
        seen.add(s.id);
        return true;
      });
      setNewReleases(unique.slice(0, 15));
    } catch (e) { console.error(e); }
  }, []);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await configureAudio();
      await usePlayerStore.getState().restoreState();
      await Promise.all([fetchSongs(1, true), fetchAlbums(), fetchArtists(), fetchNewReleases()]);
      setLoading(false);
    };
    init();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    setPage(1);
    await Promise.all([fetchSongs(1, true), fetchAlbums(), fetchArtists()]);
    setRefreshing(false);
  };

  const loadMore = async () => {
    if (loadingMore || !hasMore || (activeTab !== 'Songs' && activeTab !== 'For You')) return;
    setLoadingMore(true);
    const nextPage = page + 1;
    setPage(nextPage);
    await fetchSongs(nextPage);
    setLoadingMore(false);
  };

  const handleSongPress = async (song: Song, contextSongs?: Song[]) => {
    const store = usePlayerStore.getState();
    // Set queue to the context list so next/prev work within it
    const queueSongs = contextSongs || songs;
    if (queueSongs.length > 0) store.setQueue(queueSongs);
    store.setSong(song);
    if (song.downloadUrl) {
      await loadAndPlay(song.downloadUrl);
    }
    store.play();
  };

  const handleAlbumPress = (album: Album) => {
    navigation.navigate('AlbumDetail', { albumId: album.id, albumName: album.name });
  };

  const handleArtistPress = (artist: ArtistBrief) => {
    navigation.navigate('ArtistDetail', { artistId: artist.id, artistName: artist.name });
  };

  const tabs: Tab[] = ['For You', 'Songs', 'Artists', 'Albums'];

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  // ─── Recently Played horizontal row ───
  const renderRecentlyPlayed = () => {
    if (recentlyPlayed.length === 0) return null;
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Recently Played</Text>
          {recentlyPlayed.length > 6 && (
            <TouchableOpacity>
              <Text style={[styles.seeAll, { color: Colors.primary }]}>See All</Text>
            </TouchableOpacity>
          )}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: Spacing.md }}>
          {recentlyPlayed.slice(0, 10).map((entry, i) => (
            <TouchableOpacity
              key={`${entry.song.id}-rp-${i}`}
              style={styles.recentItem}
              onPress={() => handleSongPress(entry.song, recentlyPlayed.slice(0, 10).map(e => e.song))}
              activeOpacity={0.7}
            >
              <Image source={{ uri: entry.song.image }} style={styles.recentImage} />
              <Text style={[styles.recentName, { color: colors.text }]} numberOfLines={1}>
                {entry.song.name}
              </Text>
              <Text style={[styles.recentArtist, { color: colors.textSecondary }]} numberOfLines={1}>
                {entry.song.artists}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  // ─── Quick Pick grid (2x3 recent for quick access) ───
  const renderQuickPicks = () => {
    if (recentlyPlayed.length < 4) return null;
    const picks = recentlyPlayed.slice(0, 6);
    return (
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text, marginLeft: Spacing.md }]}>
          Jump Back In
        </Text>
        <View style={styles.quickGrid}>
          {picks.map((entry, i) => (
            <TouchableOpacity
              key={`qp-${entry.song.id}-${i}`}
              style={[styles.quickItem, { backgroundColor: colors.card }]}
              onPress={() => handleSongPress(entry.song, picks.map(e => e.song))}
              activeOpacity={0.7}
            >
              <Image source={{ uri: entry.song.image }} style={styles.quickImage} />
              <Text style={[styles.quickName, { color: colors.text }]} numberOfLines={1}>
                {entry.song.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  // ─── Trending Albums horizontal row ───
  const renderTrendingAlbums = () => {
    if (albums.length === 0) return null;
    return (
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text, marginLeft: Spacing.md }]}>
          Trending Albums
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: Spacing.md }}>
          {albums.slice(0, 10).map((album, i) => (
            <AlbumCard key={`${album.id}-${i}`} album={album} onPress={handleAlbumPress} />
          ))}
        </ScrollView>
      </View>
    );
  };

  // ─── Popular Artists horizontal row ───
  const renderPopularArtists = () => {
    if (artists.length === 0) return null;
    return (
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text, marginLeft: Spacing.md }]}>
          Popular Artists
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: Spacing.md }}>
          {artists.slice(0, 10).map((artist, i) => (
            <ArtistCard key={`${artist.id}-${i}`} artist={artist} onPress={handleArtistPress} />
          ))}
        </ScrollView>
      </View>
    );
  };

  // ─── Made for You horizontal mixes ───
  const renderMadeForYou = () => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Made for You</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: Spacing.md }}>
        {MADE_FOR_YOU_MIXES.map((mix) => (
          <TouchableOpacity
            key={mix.id}
            style={[styles.mixCard, { width: MIX_CARD_WIDTH }]}
            onPress={() => {
              navigation.navigate('Search');
              // The Search screen will be opened — user can search from there
            }}
            activeOpacity={0.8}
          >
            <View style={[styles.mixCardImage, { backgroundColor: mix.color }]}>
              <Ionicons name="musical-notes" size={36} color="rgba(255,255,255,0.5)" />
              <View style={styles.mixCardOverlay}>
                <Text style={styles.mixCardTitle} numberOfLines={1}>{mix.name}</Text>
              </View>
            </View>
            <Text style={[styles.mixCardSubtitle, { color: colors.textSecondary }]} numberOfLines={2}>
              {mix.subtitle}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  // ─── New Releases horizontal row ───
  const renderNewReleases = () => {
    if (newReleases.length === 0) return null;
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>New Releases</Text>
          <Ionicons name="sparkles" size={18} color={Colors.primary} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: Spacing.md }}>
          {newReleases.map((song, i) => (
            <TouchableOpacity
              key={`${song.id}-nr-${i}`}
              style={styles.newReleaseItem}
              onPress={() => handleSongPress(song, newReleases)}
              activeOpacity={0.7}
            >
              <Image source={{ uri: song.image }} style={styles.newReleaseImage} />
              <Text style={[styles.newReleaseName, { color: colors.text }]} numberOfLines={1}>
                {song.name}
              </Text>
              <Text style={[styles.newReleaseArtist, { color: colors.textSecondary }]} numberOfLines={1}>
                {song.artists}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  // ─── "For You" tab header ───
  const renderForYouHeader = () => (
    <View>
      {/* User avatar + greeting + notification */}
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.getParent()?.navigate('Profile')} activeOpacity={0.7}>
          {user?.imageUrl ? (
            <Image source={{ uri: user.imageUrl }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, { backgroundColor: Colors.primary }]}>
              <Ionicons name="person" size={18} color="#FFF" />
            </View>
          )}
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: Spacing.sm }}>
          <Text style={[styles.greeting, { color: colors.text }]}>{getGreeting()}</Text>
          <Text style={[styles.userName, { color: colors.textSecondary }]}>
            {user?.firstName || 'Music Lover'}
          </Text>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('Search')} style={styles.headerIconBtn}>
          <Ionicons name="search-outline" size={22} color={colors.text} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.headerIconBtn}>
          <Ionicons name="notifications-outline" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      {/* Category Tabs */}
      <View style={styles.tabsRow}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[
              styles.tab,
              activeTab === tab
                ? { backgroundColor: Colors.primary }
                : { backgroundColor: colors.chipBg, borderWidth: 1, borderColor: colors.border },
            ]}
            onPress={() => setActiveTab(tab)}
          >
            <Text
              style={[
                styles.tabText,
                { color: activeTab === tab ? '#FFF' : colors.textSecondary },
              ]}
            >
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Quick Picks Grid */}
      {renderQuickPicks()}

      {/* Made for You */}
      {renderMadeForYou()}

      {/* Recently Played */}
      {renderRecentlyPlayed()}

      {/* New Releases */}
      {renderNewReleases()}

      {/* Trending Albums */}
      {renderTrendingAlbums()}

      {/* Popular Artists */}
      {renderPopularArtists()}

      {/* Browse Genres & Moods */}
      <TouchableOpacity
        style={[styles.browseBtn, { backgroundColor: colors.card }]}
        onPress={() => navigation.navigate('Browse')}
        activeOpacity={0.7}
      >
        <View style={[styles.browseBtnIcon, { backgroundColor: Colors.primary + '20' }]}>
          <Ionicons name="compass-outline" size={22} color={Colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.browseBtnTitle, { color: colors.text }]}>Browse Genres & Moods</Text>
          <Text style={[styles.browseBtnSub, { color: colors.textSecondary }]}>Discover music by mood and genre</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
      </TouchableOpacity>

      {/* Trending Songs title */}
      <Text style={[styles.sectionTitle, { color: colors.text, marginLeft: Spacing.md, marginTop: Spacing.sm }]}>
        Trending Songs
      </Text>
    </View>
  );

  // ─── Standard header for Songs/Albums/Artists tabs ───
  const renderTabHeader = () => (
    <View>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.getParent()?.navigate('Profile')} activeOpacity={0.7}>
          {user?.imageUrl ? (
            <Image source={{ uri: user.imageUrl }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, { backgroundColor: Colors.primary }]}>
              <Ionicons name="person" size={18} color="#FFF" />
            </View>
          )}
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: Spacing.sm }}>
          <Text style={[styles.greeting, { color: colors.text }]}>{getGreeting()}</Text>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('Search')} style={styles.headerIconBtn}>
          <Ionicons name="search-outline" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.tabsRow}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[
              styles.tab,
              activeTab === tab
                ? { backgroundColor: Colors.primary }
                : { backgroundColor: colors.chipBg, borderWidth: 1, borderColor: colors.border },
            ]}
            onPress={() => setActiveTab(tab)}
          >
            <Text
              style={[
                styles.tabText,
                { color: activeTab === tab ? '#FFF' : colors.textSecondary },
              ]}
            >
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <HomeScreenSkeleton />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* For You Tab — rich layout */}
      {activeTab === 'For You' && (
        <FlatList
          data={songs}
          keyExtractor={(item, index) => `${item.id}-fy-${index}`}
          ListHeaderComponent={renderForYouHeader}
          renderItem={({ item, index }) => (
            <SongCard
              song={item}
              index={index}
              onPress={handleSongPress}
              onOptions={(s) => {
                setOptionsSong(s);
                setOptionsVisible(true);
              }}
            />
          )}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator style={{ padding: Spacing.md }} color={Colors.primary} />
            ) : null
          }
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      )}

      {activeTab === 'Songs' && (
        <FlatList
          data={songs}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          ListHeaderComponent={renderTabHeader}
          renderItem={({ item, index }) => (
            <SongCard
              song={item}
              index={index}
              onPress={handleSongPress}
              onOptions={(s) => {
                setOptionsSong(s);
                setOptionsVisible(true);
              }}
            />
          )}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator style={{ padding: Spacing.md }} color={Colors.primary} />
            ) : null
          }
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      )}

      {activeTab === 'Albums' && (
        <FlatList
          data={albums}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          numColumns={2}
          ListHeaderComponent={renderTabHeader}
          columnWrapperStyle={styles.albumGrid}
          renderItem={({ item }) => (
            <AlbumCard album={item} onPress={handleAlbumPress} />
          )}
          contentContainerStyle={{ paddingBottom: 100 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }
        />
      )}

      {activeTab === 'Artists' && (
        <FlatList
          data={artists}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          numColumns={3}
          ListHeaderComponent={renderTabHeader}
          columnWrapperStyle={styles.artistGrid}
          renderItem={({ item }) => (
            <ArtistCard artist={item} onPress={handleArtistPress} />
          )}
          contentContainerStyle={{ paddingBottom: 100 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }
        />
      )}

      <SongOptionsSheet
        visible={optionsVisible}
        song={optionsSong}
        onClose={() => setOptionsVisible(false)}
        navigation={navigation}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  // Header row
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerIconBtn: {
    padding: Spacing.xs + 2,
  },
  userName: {
    fontSize: FontSize.xs,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderRadius: BorderRadius.full,
    gap: Spacing.sm,
  },
  searchPlaceholder: {
    fontSize: FontSize.md,
  },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  tab: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
  },
  tabText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  greeting: {
    fontSize: FontSize.lg,
    fontWeight: '800',
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    marginBottom: Spacing.sm,
  },
  seeAll: {
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  // Recently Played
  recentItem: {
    width: 130,
    marginRight: Spacing.md,
  },
  recentImage: {
    width: 130,
    height: 130,
    borderRadius: BorderRadius.md,
    backgroundColor: '#333',
    marginBottom: Spacing.xs,
  },
  recentName: {
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  recentArtist: {
    fontSize: FontSize.xs,
    marginTop: 2,
  },
  // Quick Picks Grid
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  quickItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.sm,
    overflow: 'hidden',
    width: '48%',
    flexGrow: 1,
  },
  quickImage: {
    width: 48,
    height: 48,
    backgroundColor: '#333',
  },
  quickName: {
    flex: 1,
    fontSize: FontSize.xs,
    fontWeight: '600',
    paddingHorizontal: Spacing.sm,
  },
  // Made for You Mixes
  mixCard: {
    marginRight: Spacing.md,
  },
  mixCardImage: {
    width: '100%',
    height: MIX_CARD_WIDTH,
    borderRadius: BorderRadius.lg,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  mixCardOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  mixCardTitle: {
    color: '#FFF',
    fontSize: FontSize.md,
    fontWeight: '700',
  },
  mixCardSubtitle: {
    fontSize: FontSize.xs,
    marginTop: Spacing.xs,
    lineHeight: 16,
  },
  // New Releases
  newReleaseItem: {
    width: 140,
    marginRight: Spacing.md,
  },
  newReleaseImage: {
    width: 140,
    height: 140,
    borderRadius: BorderRadius.md,
    backgroundColor: '#333',
    marginBottom: Spacing.xs,
  },
  newReleaseName: {
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  newReleaseArtist: {
    fontSize: FontSize.xs,
    marginTop: 2,
  },
  albumGrid: {
    paddingHorizontal: Spacing.md,
    justifyContent: 'space-between',
  },
  artistGrid: {
    paddingHorizontal: Spacing.md,
    justifyContent: 'space-around',
  },
  browseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    gap: Spacing.md,
  },
  browseBtnIcon: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  browseBtnTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
  },
  browseBtnSub: {
    fontSize: FontSize.xs,
    marginTop: 2,
  },
});
