import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';
import { getAlbumById } from '../api/saavn';
import { Song } from '../types';
import { usePlayerStore } from '../store/playerStore';
import { loadAndPlay } from '../services/audioPlayer';
import SongCard from '../components/SongCard';
import SongOptionsSheet from '../components/SongOptionsSheet';

export default function AlbumDetailScreen({ route, navigation }: any) {
  const { albumId, albumName } = route.params;
  const { colors } = useTheme();
  const [album, setAlbum] = useState<any>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [optionsSong, setOptionsSong] = useState<Song | null>(null);
  const [optionsVisible, setOptionsVisible] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const data = await getAlbumById(albumId);
        if (data.album) {
          setAlbum(data.album);
          setSongs(data.songs);
        }
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    })();
  }, [albumId]);

  const handleSongPress = async (song: Song) => {
    const store = usePlayerStore.getState();
    store.setQueue(songs);
    store.setSong(song);
    if (song.downloadUrl) await loadAndPlay(song.downloadUrl);
    store.play();
  };

  const handlePlayAll = async () => {
    if (songs.length === 0) return;
    const store = usePlayerStore.getState();
    store.setQueue(songs);
    store.setSong(songs[0]);
    if (songs[0].downloadUrl) await loadAndPlay(songs[0].downloadUrl);
    store.play();
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const albumImage = album?.image || '';
  const albumArtist = album?.artists || '';
  const songCountText = `${songs.length} songs${album?.year ? ` · ${album.year}` : ''}`;

  const renderHeader = () => (
    <View>
      <View style={styles.hero}>
        <Image source={{ uri: albumImage }} style={styles.artwork} />
        <Text style={[styles.albumName, { color: colors.text }]}>{album?.name}</Text>
        <Text style={[styles.albumArtist, { color: colors.textSecondary }]}>
          {albumArtist}
        </Text>
        <Text style={[styles.meta, { color: colors.textSecondary }]}>{songCountText}</Text>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.playAllBtn, { backgroundColor: Colors.primary }]}
          onPress={handlePlayAll}
        >
          <Ionicons name="play" size={20} color="#FFF" />
          <Text style={styles.playAllText}>Play All</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={songs}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        ListHeaderComponent={renderHeader}
        renderItem={({ item, index }) => (
          <SongCard song={item} index={index} showIndex onPress={handleSongPress} onOptions={(s) => { setOptionsSong(s); setOptionsVisible(true); }} />
        )}
        contentContainerStyle={{ paddingBottom: 100 }}
      />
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
  hero: {
    alignItems: 'center',
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  artwork: {
    width: 200,
    height: 200,
    borderRadius: BorderRadius.lg,
    backgroundColor: '#333',
    marginBottom: Spacing.md,
  },
  albumName: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    textAlign: 'center',
  },
  albumArtist: {
    fontSize: FontSize.md,
    marginTop: 4,
    textAlign: 'center',
  },
  meta: {
    fontSize: FontSize.sm,
    marginTop: 4,
  },
  actions: {
    alignItems: 'center',
    paddingBottom: Spacing.md,
  },
  playAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm + 2,
    borderRadius: BorderRadius.full,
    gap: Spacing.xs,
  },
  playAllText: {
    color: '#FFF',
    fontSize: FontSize.md,
    fontWeight: '600',
  },
});
