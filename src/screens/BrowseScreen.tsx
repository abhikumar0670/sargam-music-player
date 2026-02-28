import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';
import { searchSongs, searchAlbums } from '../api/saavn';
import { usePlayerStore } from '../store/playerStore';
import { loadAndPlay } from '../services/audioPlayer';
import SongCard from '../components/SongCard';
import SongOptionsSheet from '../components/SongOptionsSheet';
import type { Song, Album } from '../types';

// ─── Genre/Mood categories ───
interface GenreCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
  query: string; // search query for this genre
}

const GENRES: GenreCategory[] = [
  { id: 'bollywood', name: 'Bollywood', icon: 'film-outline', color: '#E91E63', query: 'bollywood hits' },
  { id: 'pop', name: 'Pop', icon: 'sparkles-outline', color: '#9C27B0', query: 'pop hits' },
  { id: 'romantic', name: 'Romantic', icon: 'heart-outline', color: '#FF4081', query: 'romantic songs' },
  { id: 'devotional', name: 'Devotional', icon: 'flower-outline', color: '#FF9800', query: 'devotional songs' },
  { id: 'sad', name: 'Sad', icon: 'rainy-outline', color: '#607D8B', query: 'sad songs hindi' },
  { id: 'party', name: 'Party', icon: 'beer-outline', color: '#F44336', query: 'party songs' },
  { id: 'chill', name: 'Chill', icon: 'cafe-outline', color: '#00BCD4', query: 'chill vibes' },
  { id: 'workout', name: 'Workout', icon: 'barbell-outline', color: '#4CAF50', query: 'workout motivation songs' },
  { id: 'lofi', name: 'Lo-Fi', icon: 'headset-outline', color: '#795548', query: 'lofi hindi' },
  { id: 'classical', name: 'Classical', icon: 'musical-note-outline', color: '#3F51B5', query: 'indian classical' },
  { id: 'punjabi', name: 'Punjabi', icon: 'megaphone-outline', color: '#FF5722', query: 'punjabi hits' },
  { id: 'old', name: 'Retro', icon: 'radio-outline', color: '#8BC34A', query: 'old hindi songs' },
  { id: 'hiphop', name: 'Hip Hop', icon: 'mic-outline', color: '#673AB7', query: 'indian hip hop' },
  { id: 'sufi', name: 'Sufi', icon: 'leaf-outline', color: '#009688', query: 'sufi songs' },
  { id: 'sleep', name: 'Sleep', icon: 'moon-outline', color: '#1A237E', query: 'sleep relaxation' },
  { id: 'travel', name: 'Travel', icon: 'car-outline', color: '#2196F3', query: 'travel songs hindi' },
];

const MOODS = [
  { id: 'happy', name: 'Happy', emoji: '😊', query: 'happy songs hindi' },
  { id: 'energetic', name: 'Energetic', emoji: '⚡', query: 'energetic songs' },
  { id: 'peaceful', name: 'Peaceful', emoji: '🕊️', query: 'peaceful songs' },
  { id: 'melancholy', name: 'Melancholy', emoji: '🥺', query: 'sad melancholy' },
  { id: 'focus', name: 'Focus', emoji: '🎯', query: 'focus study music' },
  { id: 'love', name: 'In Love', emoji: '💕', query: 'love songs hindi' },
];

export default function BrowseScreen({ navigation }: any) {
  const { colors } = useTheme();
  const [selectedGenre, setSelectedGenre] = useState<GenreCategory | null>(null);
  const [genreSongs, setGenreSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [optionsSong, setOptionsSong] = useState<Song | null>(null);
  const [optionsVisible, setOptionsVisible] = useState(false);

  const loadGenre = useCallback(async (genre: GenreCategory) => {
    setSelectedGenre(genre);
    setLoading(true);
    try {
      const result = await searchSongs(genre.query, 0, 30);
      setGenreSongs(result.songs);
    } catch (e) {
      console.error('Genre load error:', e);
    }
    setLoading(false);
  }, []);

  const loadMood = useCallback(async (mood: typeof MOODS[0]) => {
    setSelectedGenre({ id: mood.id, name: mood.name, icon: '', color: Colors.primary, query: mood.query });
    setLoading(true);
    try {
      const result = await searchSongs(mood.query, 0, 30);
      setGenreSongs(result.songs);
    } catch (e) {
      console.error('Mood load error:', e);
    }
    setLoading(false);
  }, []);

  const handleSongPress = async (song: Song) => {
    const store = usePlayerStore.getState();
    if (genreSongs.length > 0) store.setQueue(genreSongs);
    store.setSong(song);
    if (song.downloadUrl) await loadAndPlay(song.downloadUrl);
    store.play();
  };

  const handlePlayAll = async () => {
    if (genreSongs.length === 0) return;
    usePlayerStore.getState().setQueue(genreSongs);
    usePlayerStore.getState().setSong(genreSongs[0]);
    if (genreSongs[0].downloadUrl) {
      await loadAndPlay(genreSongs[0].downloadUrl);
      usePlayerStore.getState().play();
    }
  };

  const handleBack = () => {
    setSelectedGenre(null);
    setGenreSongs([]);
  };

  const onRefresh = useCallback(async () => {
    if (!selectedGenre) return;
    setRefreshing(true);
    try {
      const result = await searchSongs(selectedGenre.query, 0, 30);
      setGenreSongs(result.songs);
    } catch (_) {}
    setRefreshing(false);
  }, [selectedGenre]);

  // Genre detail view
  if (selectedGenre) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
        {/* Header */}
        <View style={[styles.genreHeader, { backgroundColor: selectedGenre.color + '20' }]}>
          <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={[styles.genreHeaderTitle, { color: colors.text }]}>{selectedGenre.name}</Text>
            <Text style={[styles.genreHeaderSubtitle, { color: colors.textSecondary }]}>
              {genreSongs.length} songs
            </Text>
          </View>
          {genreSongs.length > 0 && (
            <TouchableOpacity onPress={handlePlayAll} style={[styles.shuffleBtn, { backgroundColor: Colors.primary }]}>
              <Ionicons name="shuffle" size={18} color="#FFF" />
            </TouchableOpacity>
          )}
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : (
          <FlatList
            data={genreSongs}
            keyExtractor={(item, i) => `${item.id}-${i}`}
            renderItem={({ item }) => (
              <SongCard
                song={item}
                onPress={handleSongPress}
                onOptions={(s) => { setOptionsSong(s); setOptionsVisible(true); }}
              />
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
      </SafeAreaView>
    );
  }

  // Browse landing
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <FlatList
        data={[]}
        keyExtractor={() => 'header'}
        renderItem={() => null}
        ListHeaderComponent={
          <>
            <Text style={[styles.pageTitle, { color: colors.text }]}>Browse</Text>

            {/* Moods */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Moods</Text>
            <FlatList
              horizontal
              data={MOODS}
              keyExtractor={(item) => item.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.moodRow}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.moodChip, { backgroundColor: colors.card }]}
                  onPress={() => loadMood(item)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.moodEmoji}>{item.emoji}</Text>
                  <Text style={[styles.moodLabel, { color: colors.text }]}>{item.name}</Text>
                </TouchableOpacity>
              )}
            />

            {/* Genres */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Genres</Text>
          </>
        }
        ListFooterComponent={
          <View style={styles.genreGrid}>
            {GENRES.map((genre) => (
              <TouchableOpacity
                key={genre.id}
                style={[styles.genreTile, { backgroundColor: genre.color + '20' }]}
                onPress={() => loadGenre(genre)}
                activeOpacity={0.7}
              >
                <Ionicons name={genre.icon as any} size={28} color={genre.color} />
                <Text style={[styles.genreTileLabel, { color: colors.text }]}>{genre.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        }
        contentContainerStyle={{ paddingBottom: 100 }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  pageTitle: {
    fontSize: FontSize.xxxl,
    fontWeight: '800',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  sectionTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  moodRow: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  moodChip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  moodEmoji: { fontSize: 20 },
  moodLabel: { fontSize: FontSize.md, fontWeight: '600' },
  genreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  genreTile: {
    width: '47%',
    aspectRatio: 1.6,
    borderRadius: BorderRadius.lg,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  genreTileLabel: {
    fontSize: FontSize.md,
    fontWeight: '700',
  },
  genreHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.lg,
  },
  backBtn: { padding: Spacing.sm },
  genreHeaderTitle: { fontSize: FontSize.xxl, fontWeight: '800' },
  genreHeaderSubtitle: { fontSize: FontSize.sm, marginTop: 2 },
  shuffleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
