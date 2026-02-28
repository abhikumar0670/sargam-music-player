import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';
import { usePlayerStore } from '../store/playerStore';
import { loadAndPlay } from '../services/audioPlayer';
import type { CustomPlaylist } from '../types';

export default function PlaylistsScreen({ navigation }: any) {
  const { colors } = useTheme();
  const customPlaylists = usePlayerStore((s) => s.customPlaylists);
  const favorites = usePlayerStore((s) => s.favorites);

  // Create playlist modal
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');

  const handleCreatePlaylist = () => {
    const trimmed = newPlaylistName.trim();
    if (!trimmed) return;
    usePlayerStore.getState().createPlaylist(trimmed);
    setNewPlaylistName('');
    setCreateModalVisible(false);
  };

  const handlePlaylistPress = (playlist: CustomPlaylist) => {
    navigation.navigate('PlaylistDetail', {
      playlistId: playlist.id,
      playlistName: playlist.name,
    });
  };

  const handlePlayPlaylist = async (playlist: CustomPlaylist) => {
    if (playlist.songs.length === 0) return;
    const store = usePlayerStore.getState();
    store.setQueue(playlist.songs);
    store.setSong(playlist.songs[0]);
    if (playlist.songs[0].downloadUrl) {
      await loadAndPlay(playlist.songs[0].downloadUrl);
    }
    store.play();
  };

  const handleDeletePlaylist = (playlist: CustomPlaylist) => {
    Alert.alert(
      'Delete Playlist',
      `Delete "${playlist.name}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            usePlayerStore.getState().deletePlaylist(playlist.id);
          },
        },
      ]
    );
  };

  const handleFavoritesPress = () => {
    // Navigate to Favorites tab
    navigation.getParent()?.navigate('Favorites');
  };

  const handlePlayFavorites = async () => {
    if (favorites.length === 0) return;
    const store = usePlayerStore.getState();
    store.setQueue(favorites);
    store.setSong(favorites[0]);
    if (favorites[0].downloadUrl) {
      await loadAndPlay(favorites[0].downloadUrl);
    }
    store.play();
  };

  // Sort playlists by most recently created
  const sortedPlaylists = [...customPlaylists].sort((a, b) => b.createdAt - a.createdAt);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={sortedPlaylists}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <>
            {/* Create new playlist button */}
            <TouchableOpacity
              style={[styles.createRow, { borderBottomColor: colors.border }]}
              onPress={() => { setNewPlaylistName(''); setCreateModalVisible(true); }}
              activeOpacity={0.7}
            >
              <View style={[styles.createIcon, { backgroundColor: colors.card }]}>
                <Ionicons name="add" size={28} color={Colors.primary} />
              </View>
              <Text style={[styles.createText, { color: colors.text }]}>Create Playlist</Text>
            </TouchableOpacity>

            {/* Liked Songs row */}
            <TouchableOpacity
              style={styles.playlistItem}
              onPress={handleFavoritesPress}
              activeOpacity={0.7}
            >
              <View style={[styles.likedThumb, { backgroundColor: '#6C3BF5' }]}>
                <Ionicons name="heart" size={24} color="#FFF" />
              </View>
              <View style={styles.playlistInfo}>
                <Text style={[styles.playlistName, { color: colors.text }]}>Liked Songs</Text>
                <Text style={[styles.playlistCount, { color: colors.textSecondary }]}>
                  {favorites.length} songs
                </Text>
              </View>
              {favorites.length > 0 && (
                <TouchableOpacity onPress={handlePlayFavorites} style={styles.playButton}>
                  <Ionicons name="play-circle" size={36} color={Colors.primary} />
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          </>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.playlistItem}
            onPress={() => handlePlaylistPress(item)}
            onLongPress={() => handleDeletePlaylist(item)}
            activeOpacity={0.7}
          >
            {item.songs.length > 0 && item.songs[0]?.image ? (
              <Image source={{ uri: item.songs[0].image }} style={styles.playlistImage} />
            ) : (
              <View style={[styles.playlistImage, { backgroundColor: colors.card, justifyContent: 'center', alignItems: 'center' }]}>
                <Ionicons name="musical-notes" size={24} color={colors.textSecondary} />
              </View>
            )}
            <View style={styles.playlistInfo}>
              <Text style={[styles.playlistName, { color: colors.text }]} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={[styles.playlistCount, { color: colors.textSecondary }]}>
                {item.songs.length} {item.songs.length === 1 ? 'song' : 'songs'}
              </Text>
            </View>
            {item.songs.length > 0 && (
              <TouchableOpacity onPress={() => handlePlayPlaylist(item)} style={styles.playButton}>
                <Ionicons name="play-circle" size={36} color={Colors.primary} />
              </TouchableOpacity>
            )}
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="albums-outline" size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No playlists yet. Create one to get started!
            </Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 100 }}
      />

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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  createRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    marginBottom: Spacing.xs,
  },
  createIcon: {
    width: 60,
    height: 60,
    borderRadius: BorderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  createText: {
    fontSize: FontSize.md,
    fontWeight: '700',
    marginLeft: Spacing.sm,
  },

  playlistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  playlistImage: {
    width: 60,
    height: 60,
    borderRadius: BorderRadius.sm,
    backgroundColor: '#333',
  },
  likedThumb: {
    width: 60,
    height: 60,
    borderRadius: BorderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playlistInfo: {
    flex: 1,
    marginLeft: Spacing.sm,
    marginRight: Spacing.sm,
  },
  playlistName: {
    fontSize: FontSize.md,
    fontWeight: '600',
    marginBottom: 2,
  },
  playlistCount: {
    fontSize: FontSize.xs,
  },
  playButton: {
    padding: 4,
  },

  emptyContainer: {
    alignItems: 'center',
    paddingTop: Spacing.xxl * 2,
    paddingHorizontal: Spacing.xl,
  },
  emptyText: {
    fontSize: FontSize.md,
    marginTop: Spacing.md,
    textAlign: 'center',
  },

  // Create playlist modal
  createOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: Spacing.xl },
  createCard: { width: '100%', borderRadius: BorderRadius.lg, padding: Spacing.xl, alignItems: 'center' },
  createTitle: { fontSize: FontSize.xl, fontWeight: '700', marginBottom: Spacing.xl, textAlign: 'center' },
  createInput: { width: '100%', fontSize: FontSize.xxl || 24, fontWeight: '600', borderBottomWidth: 2, paddingBottom: Spacing.sm, marginBottom: Spacing.xl, textAlign: 'center' },
  createBtns: { flexDirection: 'row', gap: Spacing.md },
  createBtn: { borderRadius: BorderRadius.full, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm },
  createBtnText: { fontSize: FontSize.md, fontWeight: '700' },
});
