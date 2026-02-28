import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';
import {
  getArtistById,
  getArtistSongs,
  getArtistAlbums,
} from '../api/saavn';
import { Song, Album, ArtistDetail } from '../types';
import { usePlayerStore } from '../store/playerStore';
import { loadAndPlay } from '../services/audioPlayer';
import SongCard from '../components/SongCard';
import AlbumCard from '../components/AlbumCard';
import SongOptionsSheet from '../components/SongOptionsSheet';

export default function ArtistDetailScreen({ route, navigation }: any) {
  const { artistId } = route.params;
  const { colors } = useTheme();
  const [artist, setArtist] = useState<ArtistDetail | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'Songs' | 'Albums'>('Songs');
  const [optionsSong, setOptionsSong] = useState<Song | null>(null);
  const [optionsVisible, setOptionsVisible] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [artistData, songsData, albumsData] = await Promise.all([
          getArtistById(artistId),
          getArtistSongs(artistId),
          getArtistAlbums(artistId),
        ]);
        if (artistData) setArtist(artistData);
        setSongs(songsData.songs || []);
        setAlbums(albumsData.albums || []);
      } catch (e) {
        console.error(e);
      }
      setLoading(false);
    })();
  }, [artistId]);

  const handleSongPress = async (song: Song) => {
    const store = usePlayerStore.getState();
    if (songs.length > 0) store.setQueue(songs);
    store.setSong(song);
    if (song.downloadUrl) await loadAndPlay(song.downloadUrl);
    store.play();
  };

  const handleShuffle = async () => {
    if (songs.length === 0) return;
    const store = usePlayerStore.getState();
    store.setQueue(songs);
    const rand = Math.floor(Math.random() * songs.length);
    store.setSong(songs[rand]);
    if (songs[rand].downloadUrl) await loadAndPlay(songs[rand].downloadUrl);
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

  const renderHeader = () => (
    <View>
      {/* Artist hero */}
      <View style={styles.hero}>
        <Image
          source={{ uri: artist?.image }}
          style={styles.avatar}
        />
        <Text style={[styles.artistName, { color: colors.text }]}>{artist?.name}</Text>
        <Text style={[styles.stats, { color: colors.textSecondary }]}>
          {songs.length} Songs · {albums.length} Albums
        </Text>
      </View>

      {/* Action buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: colors.chipBg }]}
          onPress={handleShuffle}
        >
          <Ionicons name="shuffle" size={18} color={Colors.primary} />
          <Text style={[styles.actionText, { color: colors.text }]}>Shuffle</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: Colors.primary }]}
          onPress={handlePlayAll}
        >
          <Ionicons name="play" size={18} color="#FFF" />
          <Text style={[styles.actionText, { color: '#FFF' }]}>Play</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: colors.chipBg }]}
          onPress={() => navigation.navigate('ArtistRadio', { artistName: artist?.name, artistImage: artist?.image })}
        >
          <Ionicons name="radio" size={18} color={Colors.primary} />
          <Text style={[styles.actionText, { color: colors.text }]}>Radio</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        {(['Songs', 'Albums'] as const).map((t) => (
          <TouchableOpacity
            key={t}
            style={[
              styles.tabBtn,
              tab === t && { borderBottomColor: Colors.primary, borderBottomWidth: 2 },
            ]}
            onPress={() => setTab(t)}
          >
            <Text
              style={[
                styles.tabText,
                { color: tab === t ? Colors.primary : colors.textSecondary },
              ]}
            >
              {t}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  if (tab === 'Albums') {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <FlatList
          data={albums}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          numColumns={2}
          columnWrapperStyle={styles.albumGrid}
          ListHeaderComponent={renderHeader}
          renderItem={({ item }) => (
            <AlbumCard
              album={item}
              onPress={(a) =>
                navigation.navigate('AlbumDetail', { albumId: a.id, albumName: a.name })
              }
            />
          )}
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={songs}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        ListHeaderComponent={renderHeader}
        renderItem={({ item, index }) => (
          <SongCard song={item} index={index} onPress={handleSongPress} showIndex onOptions={(s) => { setOptionsSong(s); setOptionsVisible(true); }} />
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
  },
  avatar: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#333',
    marginBottom: Spacing.md,
  },
  artistName: {
    fontSize: FontSize.xxl,
    fontWeight: '700',
  },
  stats: {
    fontSize: FontSize.sm,
    marginTop: Spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderRadius: BorderRadius.full,
    gap: Spacing.xs,
  },
  actionText: {
    fontSize: FontSize.md,
    fontWeight: '600',
  },
  tabRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  tabBtn: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  tabText: {
    fontSize: FontSize.md,
    fontWeight: '600',
  },
  albumGrid: {
    paddingHorizontal: Spacing.md,
    justifyContent: 'space-between',
  },
});
