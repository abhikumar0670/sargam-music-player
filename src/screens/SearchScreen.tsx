import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Image,
  ScrollView,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';
import {
  searchSongs,
  searchAlbums,
  searchArtists,
  getSearchSuggestions,
  SearchSuggestion,
} from '../api/saavn';
import { usePlayerStore } from '../store/playerStore';
import { loadAndPlay } from '../services/audioPlayer';
import { Song, Album, ArtistBrief } from '../types';
import SongCard from '../components/SongCard';
import AlbumCard from '../components/AlbumCard';
import ArtistCard from '../components/ArtistCard';
import SongOptionsSheet from '../components/SongOptionsSheet';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GENRE_CARD_WIDTH = (SCREEN_WIDTH - Spacing.md * 2 - Spacing.sm) / 2;

type FilterType = 'Songs' | 'Artists' | 'Albums';

// ─── Genre browse categories (colorful cards) ───
const BROWSE_GENRES = [
  { id: 'bollywood', name: 'Bollywood', color: '#E91E63', gradient: ['#E91E63', '#C2185B'], icon: 'film-outline', query: 'bollywood hits' },
  { id: 'pop', name: 'Pop', color: '#9C27B0', gradient: ['#9C27B0', '#7B1FA2'], icon: 'sparkles-outline', query: 'pop hits' },
  { id: 'romantic', name: 'Romantic', color: '#FF4081', gradient: ['#FF4081', '#F50057'], icon: 'heart-outline', query: 'romantic songs' },
  { id: 'punjabi', name: 'Punjabi', color: '#FF5722', gradient: ['#FF5722', '#E64A19'], icon: 'megaphone-outline', query: 'punjabi hits' },
  { id: 'devotional', name: 'Devotional', color: '#FF9800', gradient: ['#FF9800', '#F57C00'], icon: 'flower-outline', query: 'devotional songs' },
  { id: 'party', name: 'Party', color: '#F44336', gradient: ['#F44336', '#D32F2F'], icon: 'beer-outline', query: 'party songs' },
  { id: 'chill', name: 'Chill', color: '#00BCD4', gradient: ['#00BCD4', '#0097A7'], icon: 'cafe-outline', query: 'chill vibes' },
  { id: 'workout', name: 'Workout', color: '#4CAF50', gradient: ['#4CAF50', '#388E3C'], icon: 'barbell-outline', query: 'workout motivation songs' },
  { id: 'lofi', name: 'Lo-Fi', color: '#795548', gradient: ['#795548', '#5D4037'], icon: 'headset-outline', query: 'lofi hindi' },
  { id: 'classical', name: 'Classical', color: '#3F51B5', gradient: ['#3F51B5', '#303F9F'], icon: 'musical-note-outline', query: 'indian classical' },
  { id: 'hiphop', name: 'Hip-Hop', color: '#673AB7', gradient: ['#673AB7', '#512DA8'], icon: 'mic-outline', query: 'indian hip hop' },
  { id: 'sufi', name: 'Sufi', color: '#009688', gradient: ['#009688', '#00796B'], icon: 'leaf-outline', query: 'sufi songs' },
  { id: 'sad', name: 'Sad', color: '#607D8B', gradient: ['#607D8B', '#455A64'], icon: 'rainy-outline', query: 'sad songs hindi' },
  { id: 'retro', name: 'Retro', color: '#8BC34A', gradient: ['#8BC34A', '#689F38'], icon: 'radio-outline', query: 'old hindi songs' },
  { id: 'sleep', name: 'Sleep', color: '#1A237E', gradient: ['#3949AB', '#1A237E'], icon: 'moon-outline', query: 'sleep relaxation' },
  { id: 'travel', name: 'Travel', color: '#2196F3', gradient: ['#2196F3', '#1976D2'], icon: 'car-outline', query: 'travel songs hindi' },
];

// ─── Trending searches (quick-tap pills) ───
const TRENDING_SEARCHES = [
  'Arijit Singh', 'Kesariya', 'Tum Hi Ho', 'Diljit Dosanjh',
  'AP Dhillon', 'Raataan Lambiyan', 'Excuses', 'Sidhu Moose Wala',
  'Chaleya', 'Apna Bana Le', 'Teri Baaton Mein',
];

// ─── Discover hashtags ───
const DISCOVER_TAGS = [
  { tag: '#BollywoodVibes', query: 'bollywood vibes 2024', color: '#E91E63' },
  { tag: '#PunjabiBeats', query: 'punjabi beats 2024', color: '#FF5722' },
  { tag: '#LateNightLofi', query: 'late night lofi', color: '#795548' },
  { tag: '#WorkoutPump', query: 'workout pump hindi', color: '#4CAF50' },
  { tag: '#RomanticMood', query: 'romantic mood songs', color: '#FF4081' },
  { tag: '#IndieFinds', query: 'indie music india', color: '#673AB7' },
  { tag: '#RetroClassics', query: 'retro hindi classics', color: '#FF9800' },
  { tag: '#ChillHop', query: 'chill hop beats', color: '#00BCD4' },
];

export default function SearchScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterType>('Songs');
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [songResults, setSongResults] = useState<Song[]>([]);
  const [albumResults, setAlbumResults] = useState<Album[]>([]);
  const [artistResults, setArtistResults] = useState<ArtistBrief[]>([]);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const { recentSearches, addRecentSearch, removeRecentSearch, clearRecentSearches } =
    usePlayerStore();
  const inputRef = useRef<TextInput>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);
  const suggestRef = useRef<ReturnType<typeof setTimeout>>(null);
  const [optionsSong, setOptionsSong] = useState<Song | null>(null);
  const [optionsVisible, setOptionsVisible] = useState(false);

  const doSearch = useCallback(
    async (q: string) => {
      if (!q.trim()) return;
      setLoading(true);
      setSearched(true);
      setShowSuggestions(false);
      addRecentSearch(q.trim());
      try {
        const [songsRes, albumsRes, artistsRes] = await Promise.all([
          searchSongs(q),
          searchAlbums(q),
          searchArtists(q),
        ]);
        setSongResults(songsRes.songs || []);
        setAlbumResults(albumsRes.albums || []);
        setArtistResults(artistsRes.artists || []);
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    },
    [addRecentSearch]
  );

  const onChangeText = (text: string) => {
    setQuery(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (suggestRef.current) clearTimeout(suggestRef.current);
    if (text.trim().length >= 2) {
      suggestRef.current = setTimeout(async () => {
        const s = await getSearchSuggestions(text);
        setSuggestions(s);
        setShowSuggestions(s.length > 0 && !searched);
      }, 300);
      debounceRef.current = setTimeout(() => {
        setShowSuggestions(false);
        doSearch(text);
      }, 800);
    } else if (text.trim().length === 0) {
      setSearched(false);
      setShowSuggestions(false);
      setSuggestions([]);
      setSongResults([]);
      setAlbumResults([]);
      setArtistResults([]);
    }
  };

  const handleSuggestionTap = (suggestion: SearchSuggestion) => {
    setShowSuggestions(false);
    setSuggestions([]);
    setQuery(suggestion.title);
    doSearch(suggestion.title);
  };

  const handleSongPress = async (song: Song) => {
    const store = usePlayerStore.getState();
    if (songResults.length > 0) store.setQueue(songResults);
    store.setSong(song);
    if (song.downloadUrl) await loadAndPlay(song.downloadUrl);
    store.play();
  };

  const handleRecentPress = (q: string) => {
    setQuery(q);
    doSearch(q);
  };

  const handleGenrePress = (genre: typeof BROWSE_GENRES[0]) => {
    setQuery(genre.name);
    doSearch(genre.query);
  };

  const handleTrendingPress = (term: string) => {
    setQuery(term);
    doSearch(term);
  };

  const handleDiscoverPress = (tag: typeof DISCOVER_TAGS[0]) => {
    setQuery(tag.tag.replace('#', ''));
    doSearch(tag.query);
  };

  const filters: FilterType[] = ['Songs', 'Artists', 'Albums'];

  const currentResults =
    filter === 'Songs'
      ? songResults
      : filter === 'Albums'
      ? albumResults
      : artistResults;
  const noResults = searched && !loading && currentResults.length === 0;

  // ─── Browse content (shown when not searching) ───
  const renderBrowseContent = () => (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
      {/* Trending Searches */}
      <View style={styles.browseSection}>
        <View style={styles.browseSectionHeader}>
          <Ionicons name="trending-up" size={20} color={Colors.primary} />
          <Text style={[styles.browseSectionTitle, { color: colors.text }]}>Trending Now</Text>
        </View>
        <View style={styles.trendingPills}>
          {TRENDING_SEARCHES.map((term, i) => (
            <TouchableOpacity
              key={`trend-${i}`}
              style={[styles.trendingPill, { backgroundColor: isDark ? '#2A2A2A' : '#F3F4F6', borderColor: isDark ? '#333' : '#E5E7EB' }]}
              onPress={() => handleTrendingPress(term)}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-up-outline" size={12} color={Colors.primary} style={{ marginRight: 4 }} />
              <Text style={[styles.trendingPillText, { color: colors.text }]}>{term}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Recent searches (inline) */}
      {recentSearches.length > 0 && (
        <View style={styles.browseSection}>
          <View style={styles.browseSectionHeader}>
            <Ionicons name="time-outline" size={20} color={colors.textSecondary} />
            <Text style={[styles.browseSectionTitle, { color: colors.text }]}>Recent Searches</Text>
            <TouchableOpacity onPress={clearRecentSearches} style={{ marginLeft: 'auto' }}>
              <Text style={[styles.clearAll, { color: Colors.primary }]}>Clear</Text>
            </TouchableOpacity>
          </View>
          {recentSearches.slice(0, 5).map((q, i) => (
            <TouchableOpacity
              key={`recent-${q}-${i}`}
              style={styles.recentItem}
              onPress={() => handleRecentPress(q)}
            >
              <View style={[styles.recentIconBg, { backgroundColor: isDark ? '#2A2A2A' : '#F3F4F6' }]}>
                <Ionicons name="time-outline" size={16} color={colors.textSecondary} />
              </View>
              <Text style={[styles.recentText, { color: colors.text }]}>{q}</Text>
              <TouchableOpacity onPress={() => removeRecentSearch(q)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close" size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Browse All — Genre Grid */}
      <View style={styles.browseSection}>
        <View style={styles.browseSectionHeader}>
          <Ionicons name="compass-outline" size={20} color={Colors.primary} />
          <Text style={[styles.browseSectionTitle, { color: colors.text }]}>Browse All</Text>
        </View>
        <View style={styles.genreGrid}>
          {BROWSE_GENRES.map((genre) => (
            <TouchableOpacity
              key={genre.id}
              style={[styles.genreCard, { width: GENRE_CARD_WIDTH }]}
              onPress={() => handleGenrePress(genre)}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={genre.gradient as [string, string]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.genreGradient}
              >
                <Ionicons name={genre.icon as any} size={28} color="rgba(255,255,255,0.8)" style={styles.genreIcon} />
                <Text style={styles.genreName}>{genre.name}</Text>
              </LinearGradient>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Discover Something New */}
      <View style={styles.browseSection}>
        <View style={styles.browseSectionHeader}>
          <Ionicons name="flash-outline" size={20} color={Colors.primary} />
          <Text style={[styles.browseSectionTitle, { color: colors.text }]}>Discover Something New</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: Spacing.md }}>
          {DISCOVER_TAGS.map((dt, i) => (
            <TouchableOpacity
              key={`disc-${i}`}
              style={[styles.discoverChip, { borderColor: dt.color }]}
              onPress={() => handleDiscoverPress(dt)}
              activeOpacity={0.7}
            >
              <Text style={[styles.discoverChipText, { color: dt.color }]}>{dt.tag}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    </ScrollView>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* Search input */}
      <View style={[styles.searchRow, { backgroundColor: colors.searchBg }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginRight: 4 }}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Ionicons name="search" size={18} color={colors.textSecondary} />
        <TextInput
          ref={inputRef}
          style={[styles.input, { color: colors.text }]}
          placeholder="What do you want to listen to?"
          placeholderTextColor={colors.textSecondary}
          value={query}
          onChangeText={onChangeText}
          onSubmitEditing={() => doSearch(query)}
          returnKeyType="search"
          autoFocus
        />
        {query.length > 0 && (
          <TouchableOpacity
            onPress={() => {
              setQuery('');
              setSearched(false);
              setShowSuggestions(false);
              setSongResults([]);
              setAlbumResults([]);
              setArtistResults([]);
            }}
          >
            <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter chips — only show when searched */}
      {searched && (
        <View style={styles.chipRow}>
          {filters.map((f) => (
            <TouchableOpacity
              key={f}
              style={[
                styles.chip,
                filter === f
                  ? { backgroundColor: Colors.primary }
                  : { backgroundColor: colors.chipBg, borderWidth: 1, borderColor: colors.border },
              ]}
              onPress={() => setFilter(f)}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: filter === f ? '#FFF' : colors.textSecondary },
                ]}
              >
                {f}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Autocomplete suggestions */}
      {showSuggestions && suggestions.length > 0 && (
        <View style={[styles.suggestionsContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {suggestions.map((s, i) => (
            <TouchableOpacity
              key={`${s.id}-${i}`}
              style={styles.suggestionRow}
              onPress={() => handleSuggestionTap(s)}
              activeOpacity={0.6}
            >
              {s.image ? (
                <Image source={{ uri: s.image }} style={styles.suggestionImage} />
              ) : (
                <View style={[styles.suggestionImage, { backgroundColor: colors.border, justifyContent: 'center', alignItems: 'center' }]}>
                  <Ionicons
                    name={s.type === 'artist' ? 'person' : s.type === 'album' ? 'disc' : 'musical-note'}
                    size={16}
                    color={colors.textSecondary}
                  />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={[styles.suggestionTitle, { color: colors.text }]} numberOfLines={1}>
                  {s.title}
                </Text>
                {s.subtitle ? (
                  <Text style={[styles.suggestionSubtitle, { color: colors.textSecondary }]} numberOfLines={1}>
                    {s.type.charAt(0).toUpperCase() + s.type.slice(1)} · {s.subtitle}
                  </Text>
                ) : null}
              </View>
              <Ionicons name="arrow-forward" size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Browse content when not searching */}
      {!searched && !showSuggestions && renderBrowseContent()}

      {/* Loading */}
      {loading && (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      )}

      {/* No results */}
      {noResults && (
        <View style={styles.center}>
          <Ionicons name="search" size={64} color={colors.textSecondary} />
          <Text style={[styles.noResultText, { color: colors.textSecondary }]}>
            No results found for "{query}"
          </Text>
        </View>
      )}

      {/* Song results */}
      {searched && !loading && filter === 'Songs' && songResults.length > 0 && (
        <FlatList
          data={songResults}
          keyExtractor={(item, index) => `${item.id}-s-${index}`}
          renderItem={({ item }) => (
            <SongCard song={item} onPress={handleSongPress} onOptions={(s) => { setOptionsSong(s); setOptionsVisible(true); }} />
          )}
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      )}

      {/* Album results */}
      {searched && !loading && filter === 'Albums' && albumResults.length > 0 && (
        <FlatList
          data={albumResults}
          keyExtractor={(item, index) => `${item.id}-al-${index}`}
          numColumns={2}
          columnWrapperStyle={styles.albumGrid}
          renderItem={({ item }) => (
            <AlbumCard
              album={item}
              onPress={(a) =>
                navigation.navigate('AlbumDetail', {
                  albumId: a.id,
                  albumName: a.name,
                })
              }
            />
          )}
          contentContainerStyle={{ paddingBottom: 100, paddingTop: Spacing.sm }}
        />
      )}

      {/* Artist results */}
      {searched && !loading && filter === 'Artists' && artistResults.length > 0 && (
        <FlatList
          data={artistResults}
          keyExtractor={(item, index) => `${item.id}-ar-${index}`}
          numColumns={3}
          columnWrapperStyle={styles.artistGrid}
          renderItem={({ item }) => (
            <ArtistCard
              artist={item}
              onPress={(a) =>
                navigation.navigate('ArtistDetail', {
                  artistId: a.id,
                  artistName: a.name,
                })
              }
            />
          )}
          contentContainerStyle={{ paddingBottom: 100, paddingTop: Spacing.sm }}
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
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: FontSize.md,
    paddingVertical: 2,
  },
  chipRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
  },
  chipText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  // ─── Browse Sections ───
  browseSection: {
    marginBottom: Spacing.xl,
  },
  browseSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  browseSectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
  },
  // ─── Trending Pills ───
  trendingPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  trendingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  trendingPillText: {
    fontSize: FontSize.sm,
    fontWeight: '500',
  },
  // ─── Genre Grid ───
  genreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  genreCard: {
    height: 100,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
  },
  genreGradient: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: Spacing.md,
  },
  genreIcon: {
    position: 'absolute',
    top: 12,
    right: 12,
  },
  genreName: {
    color: '#FFF',
    fontSize: FontSize.lg,
    fontWeight: '800',
  },
  // ─── Discover Chips ───
  discoverChip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
    marginRight: Spacing.sm,
  },
  discoverChipText: {
    fontSize: FontSize.md,
    fontWeight: '700',
  },
  // ─── Recent Searches (in browse) ───
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  recentIconBg: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recentText: {
    flex: 1,
    fontSize: FontSize.md,
  },
  clearAll: {
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  noResultText: {
    fontSize: FontSize.md,
    marginTop: Spacing.md,
    textAlign: 'center',
    paddingHorizontal: Spacing.xl,
  },
  albumGrid: {
    paddingHorizontal: Spacing.md,
    justifyContent: 'space-between',
  },
  artistGrid: {
    paddingHorizontal: Spacing.md,
    justifyContent: 'space-around',
  },
  suggestionsContainer: {
    marginHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: Spacing.sm,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  suggestionImage: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    backgroundColor: '#333',
  },
  suggestionTitle: {
    fontSize: FontSize.md,
    fontWeight: '500',
  },
  suggestionSubtitle: {
    fontSize: FontSize.xs,
    marginTop: 1,
  },
});
