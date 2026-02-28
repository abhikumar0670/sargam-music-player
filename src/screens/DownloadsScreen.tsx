import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';
import { usePlayerStore } from '../store/playerStore';
import { loadAndPlay } from '../services/audioPlayer';
import { deleteDownload, downloadSong } from '../services/downloadManager';
import type { DownloadedSong, Song } from '../types';

export default function DownloadsScreen({ navigation }: any) {
  const { colors } = useTheme();
  const downloads = usePlayerStore((s) => s.downloads);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const [refreshing, setRefreshing] = useState(false);

  const totalSize = downloads.reduce((acc, d) => acc + (d.fileSize || 0), 0);
  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handlePlay = async (song: Song) => {
    const store = usePlayerStore.getState();
    // Set queue to all downloaded songs for next/prev navigation
    const allSongs = downloads.map((d) => d.song);
    if (allSongs.length > 0) store.setQueue(allSongs);
    store.setSong(song);
    // Try playing from downloaded path first
    const dlPath = store.getDownloadPath(song.id);
    const url = dlPath || song.downloadUrl;
    if (url) {
      await loadAndPlay(url);
      store.play();
    }
  };

  const handlePlayAll = async () => {
    if (downloads.length === 0) return;
    const songs = downloads.map((d) => d.song);
    usePlayerStore.getState().setQueue(songs);
    usePlayerStore.getState().setSong(songs[0]);
    if (songs[0].downloadUrl) {
      await loadAndPlay(songs[0].downloadUrl);
      usePlayerStore.getState().play();
    }
  };

  const handleDelete = (songId: string, songName: string) => {
    Alert.alert('Remove Download', `Remove "${songName}" from downloads?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => deleteDownload(songId),
      },
    ]);
  };

  const handleClearAll = () => {
    Alert.alert('Clear All Downloads', 'Remove all downloaded songs?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear All',
        style: 'destructive',
        onPress: async () => {
          for (const dl of downloads) {
            await deleteDownload(dl.song.id);
          }
        },
      },
    ]);
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    // Could verify downloads here
    setTimeout(() => setRefreshing(false), 500);
  }, []);

  const renderItem = ({ item }: { item: DownloadedSong }) => {
    const isActive = currentSong?.id === item.song.id;
    return (
      <TouchableOpacity
        style={[styles.songRow, isActive && { backgroundColor: Colors.primary + '10' }]}
        onPress={() => handlePlay(item.song)}
        activeOpacity={0.6}
      >
        <Image source={{ uri: item.song.image }} style={styles.songImage} />
        <View style={{ flex: 1, marginLeft: Spacing.md }}>
          <Text
            style={[styles.songName, { color: isActive ? Colors.primary : colors.text }]}
            numberOfLines={1}
          >
            {item.song.name}
          </Text>
          <Text style={[styles.songArtist, { color: colors.textSecondary }]} numberOfLines={1}>
            {item.song.artists}
          </Text>
          {item.fileSize ? (
            <Text style={[styles.songSize, { color: colors.textSecondary }]}>
              {formatSize(item.fileSize)}
            </Text>
          ) : null}
        </View>
        <TouchableOpacity
          onPress={() => handleDelete(item.song.id, item.song.name)}
          style={styles.deleteBtn}
        >
          <Ionicons name="trash-outline" size={20} color="#FF3B30" />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: colors.text }]}>Downloads</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {downloads.length} songs · {formatSize(totalSize)}
          </Text>
        </View>
        {downloads.length > 0 && (
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={handlePlayAll} style={[styles.playAllBtn, { backgroundColor: Colors.primary }]}>
              <Ionicons name="play" size={18} color="#FFF" />
              <Text style={styles.playAllText}>Play All</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleClearAll} style={styles.clearBtn}>
              <Ionicons name="trash-outline" size={20} color="#FF3B30" />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {downloads.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="download-outline" size={64} color={colors.textSecondary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No Downloads Yet</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Download songs to listen offline
          </Text>
        </View>
      ) : (
        <FlatList
          data={downloads}
          keyExtractor={(item) => item.song.id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 100 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  title: { fontSize: FontSize.xxl, fontWeight: '800' },
  subtitle: { fontSize: FontSize.sm, marginTop: 2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  playAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    gap: 4,
  },
  playAllText: { color: '#FFF', fontSize: FontSize.sm, fontWeight: '700' },
  clearBtn: { padding: Spacing.sm },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  emptyTitle: { fontSize: FontSize.xl, fontWeight: '700' },
  emptySubtitle: { fontSize: FontSize.md },
  songRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  songImage: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.sm,
    backgroundColor: '#333',
  },
  songName: { fontSize: FontSize.md, fontWeight: '600' },
  songArtist: { fontSize: FontSize.sm, marginTop: 2 },
  songSize: { fontSize: FontSize.xs, marginTop: 2 },
  deleteBtn: { padding: Spacing.sm },
});
