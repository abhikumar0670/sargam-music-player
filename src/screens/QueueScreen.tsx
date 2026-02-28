import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';
import { usePlayerStore } from '../store/playerStore';
import SongCard from '../components/SongCard';

export default function QueueScreen({ navigation }: any) {
  const { colors } = useTheme();
  const { queue, currentSong, removeFromQueue } = usePlayerStore();
  const { loadAndPlay } = require('../services/audioPlayer');

  const handleSongPress = async (song: any) => {
    const index = queue.findIndex((s) => s.id === song.id);
    if (index !== -1) {
      if (song.downloadUrl) await loadAndPlay(song.downloadUrl);
      usePlayerStore.getState().playFromQueue(index);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Queue</Text>
        <View style={{ width: 36 }} />
      </View>

      {queue.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="musical-notes-outline" size={64} color={colors.textSecondary} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            Your queue is empty
          </Text>
        </View>
      ) : (
        <FlatList
          data={queue}
          keyExtractor={(item, i) => `${item.id}-${i}`}
          renderItem={({ item, index }) => (
            <View style={styles.songRow}>
              <View style={{ flex: 1 }}>
                <SongCard
                  song={item}
                  index={index}
                  showIndex
                  onPress={handleSongPress}
                />
              </View>
              <TouchableOpacity
                onPress={() => removeFromQueue(item.id)}
                style={styles.removeBtn}
              >
                <Ionicons name="close" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
          )}
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  backBtn: { padding: Spacing.xs },
  title: {
    fontSize: FontSize.lg,
    fontWeight: '700',
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: FontSize.md,
    marginTop: Spacing.md,
  },
  songRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  removeBtn: {
    padding: Spacing.sm,
    marginRight: Spacing.sm,
  },
});
