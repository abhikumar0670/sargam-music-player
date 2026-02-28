import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';
import { usePlayerStore } from '../store/playerStore';
import { loadAndPlay } from '../services/audioPlayer';
import type { Song } from '../types';

export default function PlaylistDetailScreen({ route, navigation }: any) {
  const { playlistId, playlistName } = route.params;
  const { colors } = useTheme();

  const playlist = usePlayerStore((s) =>
    s.customPlaylists.find((pl) => pl.id === playlistId)
  );
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const songs = playlist?.songs || [];

  const handleSongPress = async (song: Song, index: number) => {
    const store = usePlayerStore.getState();
    // Set queue to all songs in the playlist, start from tapped song
    store.setQueue(songs);
    store.setSong(song);
    if (song.downloadUrl) {
      await loadAndPlay(song.downloadUrl);
    }
    store.play();
  };

  const handlePlayAll = async () => {
    if (songs.length === 0) return;
    const store = usePlayerStore.getState();
    store.setQueue(songs);
    store.setSong(songs[0]);
    if (songs[0].downloadUrl) {
      await loadAndPlay(songs[0].downloadUrl);
    }
    store.play();
  };

  const handleRemoveSong = (songId: string) => {
    Alert.alert('Remove Song', 'Remove this song from the playlist?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          usePlayerStore.getState().removeSongFromPlaylist(playlistId, songId);
        },
      },
    ]);
  };

  const renderSong = ({ item, index }: { item: Song; index: number }) => {
    const isActive = currentSong?.id === item.id;
    return (
      <TouchableOpacity
        style={styles.songRow}
        onPress={() => handleSongPress(item, index)}
        activeOpacity={0.7}
        onLongPress={() => handleRemoveSong(item.id)}
      >
        <Image source={{ uri: item.image }} style={styles.songImage} />
        <View style={styles.songInfo}>
          <Text
            style={[
              styles.songName,
              { color: isActive ? Colors.primary : colors.text },
            ]}
            numberOfLines={1}
          >
            {item.name}
          </Text>
          <Text style={[styles.songArtist, { color: colors.textSecondary }]} numberOfLines={1}>
            {item.artists}
          </Text>
        </View>
        {isActive && isPlaying ? (
          <Ionicons name="volume-high" size={20} color={Colors.primary} />
        ) : null}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header info */}
      <View style={styles.headerSection}>
        {songs.length > 0 && songs[0]?.image ? (
          <Image source={{ uri: songs[0].image }} style={styles.headerImage} />
        ) : (
          <View style={[styles.headerImage, { backgroundColor: colors.card, justifyContent: 'center', alignItems: 'center' }]}>
            <Ionicons name="musical-notes" size={48} color={colors.textSecondary} />
          </View>
        )}
        <Text style={[styles.headerTitle, { color: colors.text }]}>{playlistName}</Text>
        <Text style={[styles.headerCount, { color: colors.textSecondary }]}>
          {songs.length} {songs.length === 1 ? 'song' : 'songs'}
        </Text>

        {songs.length > 0 && (
          <TouchableOpacity
            style={[styles.playAllBtn, { backgroundColor: Colors.primary }]}
            onPress={handlePlayAll}
          >
            <Ionicons name="play" size={22} color="#FFF" />
            <Text style={styles.playAllText}>Play All</Text>
          </TouchableOpacity>
        )}
      </View>

      {songs.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="musical-notes-outline" size={48} color={colors.textSecondary} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            No songs yet. Add songs from the player.
          </Text>
        </View>
      ) : (
        <FlatList
          data={songs}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          renderItem={renderSong}
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerSection: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
  },
  headerImage: {
    width: 160,
    height: 160,
    borderRadius: BorderRadius.md,
    backgroundColor: '#333',
    marginBottom: Spacing.md,
  },
  headerTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    textAlign: 'center',
  },
  headerCount: {
    fontSize: FontSize.sm,
    marginTop: 4,
  },
  playAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    marginTop: Spacing.md,
    gap: 6,
  },
  playAllText: {
    color: '#FFF',
    fontSize: FontSize.md,
    fontWeight: '700',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  emptyText: {
    fontSize: FontSize.md,
    marginTop: Spacing.md,
    textAlign: 'center',
  },
  songRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  songImage: {
    width: 50,
    height: 50,
    borderRadius: BorderRadius.sm,
    backgroundColor: '#333',
  },
  songInfo: {
    flex: 1,
    marginLeft: Spacing.sm,
    marginRight: Spacing.sm,
  },
  songName: {
    fontSize: FontSize.md,
    fontWeight: '600',
  },
  songArtist: {
    fontSize: FontSize.sm,
    marginTop: 2,
  },
});
