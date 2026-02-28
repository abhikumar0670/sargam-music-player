import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';
import { searchSongs } from '../api/saavn';
import { usePlayerStore } from '../store/playerStore';
import { loadAndPlay } from '../services/audioPlayer';
import { Song } from '../types';
import SongCard from '../components/SongCard';
import SongOptionsSheet from '../components/SongOptionsSheet';

export default function ArtistRadioScreen({ route, navigation }: any) {
  const { artistName, artistImage } = route.params || {};
  const { colors, isDark } = useTheme();
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [optionsSong, setOptionsSong] = useState<Song | null>(null);
  const [optionsVisible, setOptionsVisible] = useState(false);

  const fetchRadioSongs = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch songs by the artist and related queries
      const queries = [
        artistName,
        `${artistName} hits`,
        `${artistName} best songs`,
      ];
      const results = await Promise.all(queries.map((q) => searchSongs(q, 0, 15)));
      const all = results.flatMap((r) => r.songs || []);
      // Deduplicate
      const seen = new Set<string>();
      const unique = all.filter((s) => {
        if (seen.has(s.id)) return false;
        seen.add(s.id);
        return true;
      });
      // Shuffle
      const shuffled = unique.sort(() => Math.random() - 0.5);
      setSongs(shuffled);

      // Auto-play first song and set queue
      if (shuffled.length > 0) {
        const store = usePlayerStore.getState();
        store.setQueue(shuffled);
        store.setSong(shuffled[0]);
        if (shuffled[0].downloadUrl) {
          await loadAndPlay(shuffled[0].downloadUrl);
        }
        store.play();
      }
    } catch (e) {
      console.error('Radio fetch error:', e);
    }
    setLoading(false);
  }, [artistName]);

  useEffect(() => {
    fetchRadioSongs();
  }, [fetchRadioSongs]);

  const handleSongPress = async (song: Song) => {
    const store = usePlayerStore.getState();
    if (songs.length > 0) store.setQueue(songs);
    store.setSong(song);
    if (song.downloadUrl) await loadAndPlay(song.downloadUrl);
    store.play();
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerLabel, { color: colors.textSecondary }]}>RADIO</Text>
          <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
            {artistName} Radio
          </Text>
        </View>
      </View>

      {/* Radio Hero */}
      <View style={styles.hero}>
        <View style={[styles.heroImageContainer, { backgroundColor: isDark ? '#2A2A2A' : '#F3F4F6' }]}>
          {artistImage ? (
            <Image source={{ uri: artistImage }} style={styles.heroImage} />
          ) : (
            <Ionicons name="radio" size={48} color={Colors.primary} />
          )}
          <View style={[styles.radioWaves, { borderColor: Colors.primary + '40' }]} />
          <View style={[styles.radioWaves, styles.radioWaves2, { borderColor: Colors.primary + '20' }]} />
        </View>
        <Text style={[styles.heroTitle, { color: colors.text }]}>
          {artistName} Radio
        </Text>
        <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
          Continuous mix of {artistName} and similar artists
        </Text>
        <View style={styles.heroActions}>
          <TouchableOpacity
            style={[styles.shuffleBtn, { backgroundColor: Colors.primary }]}
            onPress={fetchRadioSongs}
            activeOpacity={0.7}
          >
            <Ionicons name="shuffle" size={18} color="#FFF" />
            <Text style={styles.shuffleBtnText}>Shuffle</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Songs */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Building your radio...
          </Text>
        </View>
      ) : (
        <FlatList
          data={songs}
          keyExtractor={(item, i) => `${item.id}-radio-${i}`}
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
          contentContainerStyle={{ paddingBottom: 120 }}
          ListEmptyComponent={
            <View style={styles.center}>
              <Ionicons name="radio-outline" size={48} color={colors.textSecondary} />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                No songs found for this radio
              </Text>
            </View>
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

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.xl },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  backBtn: {
    padding: Spacing.xs,
  },
  headerLabel: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  headerTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
  },
  // Hero
  hero: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
  },
  heroImageContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'visible',
    marginBottom: Spacing.md,
  },
  heroImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  radioWaves: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 2,
  },
  radioWaves2: {
    width: 180,
    height: 180,
    borderRadius: 90,
  },
  heroTitle: {
    fontSize: FontSize.xl,
    fontWeight: '800',
    textAlign: 'center',
  },
  heroSubtitle: {
    fontSize: FontSize.sm,
    textAlign: 'center',
    marginTop: Spacing.xs,
    lineHeight: 18,
  },
  heroActions: {
    flexDirection: 'row',
    marginTop: Spacing.md,
    gap: Spacing.md,
  },
  shuffleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm + 4,
    borderRadius: BorderRadius.full,
    gap: Spacing.sm,
  },
  shuffleBtnText: {
    color: '#FFF',
    fontSize: FontSize.md,
    fontWeight: '700',
  },
  loadingText: {
    marginTop: Spacing.md,
    fontSize: FontSize.md,
  },
  emptyText: {
    marginTop: Spacing.md,
    fontSize: FontSize.md,
    textAlign: 'center',
  },
});
