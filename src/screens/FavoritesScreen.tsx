import React from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize } from '../constants/theme';
import { usePlayerStore } from '../store/playerStore';
import { loadAndPlay } from '../services/audioPlayer';
import { Song } from '../types';
import SongCard from '../components/SongCard';

export default function FavoritesScreen({ navigation }: any) {
  const { colors } = useTheme();
  const favorites = usePlayerStore((s) => s.favorites);

  const handleSongPress = async (song: Song) => {
    const store = usePlayerStore.getState();
    if (favorites.length > 0) store.setQueue(favorites);
    store.setSong(song);
    if (song.downloadUrl) await loadAndPlay(song.downloadUrl);
    store.play();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {favorites.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="heart-outline" size={64} color={colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No Favorites Yet</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Songs you love will appear here
          </Text>
        </View>
      ) : (
        <FlatList
          data={favorites}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          renderItem={({ item }) => (
            <SongCard song={item} onPress={handleSongPress} />
          )}
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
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
  },
});
