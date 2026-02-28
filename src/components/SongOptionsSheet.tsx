import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  TextInput,
  Modal,
  Share,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';
import { usePlayerStore } from '../store/playerStore';
import { downloadSong, deleteDownload } from '../services/downloadManager';
import BottomSheet from './BottomSheet';
import type { Song, CustomPlaylist } from '../types';

interface SongOptionsSheetProps {
  visible: boolean;
  song: Song | null;
  onClose: () => void;
  navigation: any;
}

export default function SongOptionsSheet({
  visible,
  song,
  onClose,
  navigation,
}: SongOptionsSheetProps) {
  const { colors } = useTheme();

  // Playlist sub-sheets
  const [playlistSheetVisible, setPlaylistSheetVisible] = useState(false);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [playlistSearchQuery, setPlaylistSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<'recently_updated' | 'recently_added' | 'alphabetical'>('recently_added');
  const [sortSheetVisible, setSortSheetVisible] = useState(false);

  // Credits sub-sheet
  const [creditsSheetVisible, setCreditsSheetVisible] = useState(false);

  const customPlaylists = usePlayerStore((s) => s.customPlaylists);
  const favorites = usePlayerStore((s) => s.favorites);
  const isFavorite = usePlayerStore((s) => s.isFavorite);

  const isLiked = song ? isFavorite(song.id) : false;

  // ─── Filtered & sorted playlists ───
  const filteredPlaylists = React.useMemo(() => {
    let list = [...customPlaylists];
    if (playlistSearchQuery.trim()) {
      const q = playlistSearchQuery.trim().toLowerCase();
      list = list.filter((pl) => pl.name.toLowerCase().includes(q));
    }
    switch (sortOption) {
      case 'recently_updated':
        list.sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
        break;
      case 'recently_added':
        list.sort((a, b) => b.createdAt - a.createdAt);
        break;
      case 'alphabetical':
        list.sort((a, b) => a.name.localeCompare(b.name));
        break;
    }
    return list;
  }, [customPlaylists, playlistSearchQuery, sortOption]);

  if (!song) return null;

  // ─── Handlers ───
  const handleShare = async () => {
    onClose();
    try {
      await Share.share({
        message: `🎵 ${song.name} – ${song.artists}\n${song.url || ''}`,
        title: song.name,
      });
    } catch (_) {}
  };

  const handleAddToQueue = () => {
    usePlayerStore.getState().addToQueue(song);
    onClose();
  };

  const handleGoToAlbum = () => {
    onClose();
    if (song.album?.id) {
      navigation.navigate('AlbumDetail', {
        albumId: song.album.id,
        albumName: song.album.name,
      });
    }
  };

  const handleGoToArtist = () => {
    onClose();
    const primary = song.artistsList?.[0];
    if (primary?.id) {
      navigation.navigate('ArtistDetail', {
        artistId: primary.id,
        artistName: primary.name,
      });
    }
  };

  const handleAddToPlaylist = () => {
    onClose();
    setPlaylistSearchQuery('');
    setTimeout(() => setPlaylistSheetVisible(true), 350);
  };

  const handleToggleSongInPlaylist = (playlistId: string) => {
    const store = usePlayerStore.getState();
    if (store.isSongInPlaylist(playlistId, song.id)) {
      store.removeSongFromPlaylist(playlistId, song.id);
    } else {
      store.addSongToPlaylist(playlistId, song);
    }
  };

  const handleToggleLikedSong = () => {
    usePlayerStore.getState().toggleFavorite(song);
  };

  const handleCreatePlaylist = () => {
    const trimmed = newPlaylistName.trim();
    if (!trimmed) return;
    const store = usePlayerStore.getState();
    const plId = store.createPlaylist(trimmed);
    store.addSongToPlaylist(plId, song);
    setNewPlaylistName('');
    setCreateModalVisible(false);
  };

  const handleViewCredits = () => {
    onClose();
    setTimeout(() => setCreditsSheetVisible(true), 350);
  };

  const handleDownload = async () => {
    onClose();
    const store = usePlayerStore.getState();
    if (store.isDownloaded(song.id)) {
      deleteDownload(song.id);
    } else {
      downloadSong(song);
    }
  };

  const isDownloaded = usePlayerStore.getState().isDownloaded(song.id);

  const savedInPlaylists = filteredPlaylists.filter(
    (pl) => pl.songs.some((s) => s.id === song.id)
  );
  const otherPlaylists = filteredPlaylists.filter(
    (pl) => !pl.songs.some((s) => s.id === song.id)
  );

  const sortLabels: Record<string, string> = {
    recently_updated: 'Recently updated',
    recently_added: 'Recently added',
    alphabetical: 'Alphabetical',
  };

  // ─── Credits data ───
  interface CreditGroup {
    title: string;
    people: { name: string; role: string }[];
  }

  const buildCredits = (): CreditGroup[] => {
    const groups: CreditGroup[] = [];
    const all = song.allArtists || [];

    const singers = all.filter(
      (a) => a.role === 'singer' || a.role === 'primary_artists'
    );
    if (singers.length > 0) {
      groups.push({
        title: 'Artist',
        people: singers.map((a) => ({ name: a.name, role: 'Main Artist' })),
      });
    }

    const writers = all.filter(
      (a) => a.role === 'music' || a.role === 'lyricist' || a.role === 'composer'
    );
    if (writers.length > 0) {
      groups.push({
        title: 'Writing & Arrangement',
        people: writers.map((a) => ({
          name: a.name,
          role: a.role === 'lyricist' ? 'Lyricist' : 'Composer',
        })),
      });
    }

    if (song.label) {
      groups.push({
        title: 'Sources',
        people: [{ name: song.label, role: '' }],
      });
    }

    return groups;
  };

  const credits = buildCredits();

  return (
    <>
      {/* ═══ Main Options Sheet ═══ */}
      <BottomSheet visible={visible} onClose={onClose}>
        {/* Song info header */}
        <View style={styles.songRow}>
          <Image source={{ uri: song.image }} style={styles.songImg} />
          <View style={{ flex: 1, marginLeft: Spacing.sm }}>
            <Text style={[styles.songName, { color: colors.text }]} numberOfLines={1}>
              {song.name}
            </Text>
            <Text style={[styles.songArtist, { color: colors.textSecondary }]} numberOfLines={1}>
              {song.artists}{song.album?.name ? ` · ${song.album.name}` : ''}
            </Text>
          </View>
          {isLiked && (
            <Ionicons name="checkmark-circle" size={24} color="#1DB954" style={{ marginLeft: Spacing.sm }} />
          )}
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <MenuItem icon="share-social-outline" label="Share" colors={colors} onPress={handleShare} />
        <MenuItem
          icon={isDownloaded ? 'checkmark-circle' : 'download-outline'}
          label={isDownloaded ? 'Remove download' : 'Download'}
          colors={colors}
          onPress={handleDownload}
        />
        <MenuItem icon="add-circle-outline" label="Add to other playlist" colors={colors} onPress={handleAddToPlaylist} />
        <MenuItem icon="list-outline" label="Add to Queue" colors={colors} onPress={handleAddToQueue} />
        <MenuItem icon="disc-outline" label="Go to album" colors={colors} onPress={handleGoToAlbum} />
        <MenuItem icon="person-outline" label="Go to artist" colors={colors} onPress={handleGoToArtist} />
        <MenuItem icon="musical-notes-outline" label="Start a Jam" colors={colors} onPress={onClose} />
        <MenuItem icon="close-circle-outline" label="Exclude track from your taste profile" colors={colors} onPress={onClose} />
        <MenuItem icon="radio-outline" label="Go to song radio" colors={colors} onPress={onClose} />
        <MenuItem icon="document-text-outline" label="View song credits" colors={colors} onPress={handleViewCredits} />
      </BottomSheet>

      {/* ═══ Add to Playlist Sheet ═══ */}
      <BottomSheet visible={playlistSheetVisible} onClose={() => { setPlaylistSheetVisible(false); setPlaylistSearchQuery(''); }}>
        <View style={styles.plHeaderRow}>
          <Text style={[styles.plHeaderTitle, { color: colors.text }]}>Saved in</Text>
          <TouchableOpacity
            onPress={() => {
              setPlaylistSheetVisible(false);
              setPlaylistSearchQuery('');
              setNewPlaylistName(song.name || '');
              setTimeout(() => setCreateModalVisible(true), 350);
            }}
          >
            <Text style={[styles.newPlaylistText, { color: Colors.primary }]}>New playlist</Text>
          </TouchableOpacity>
        </View>

        {savedInPlaylists.map((pl) => (
          <TouchableOpacity
            key={pl.id}
            style={styles.playlistRow}
            onPress={() => handleToggleSongInPlaylist(pl.id)}
            activeOpacity={0.6}
          >
            {pl.songs.length > 0 && pl.songs[0]?.image ? (
              <Image source={{ uri: pl.songs[0].image }} style={styles.plThumb} />
            ) : (
              <View style={[styles.plThumb, { backgroundColor: colors.border, justifyContent: 'center', alignItems: 'center' }]}>
                <Ionicons name="musical-notes" size={18} color={colors.textSecondary} />
              </View>
            )}
            <View style={{ flex: 1, marginLeft: Spacing.sm }}>
              <Text style={[styles.plName, { color: colors.text }]} numberOfLines={1}>{pl.name}</Text>
              <Text style={[styles.plCount, { color: colors.textSecondary }]}>{pl.songs.length} songs</Text>
            </View>
            <Ionicons name="checkmark-circle" size={26} color="#1DB954" />
          </TouchableOpacity>
        ))}

        <View style={[styles.plSearchRow, { backgroundColor: colors.inputBg || colors.border }]}>
          <Ionicons name="search" size={18} color={colors.textSecondary} />
          <TextInput
            style={[styles.plSearchInput, { color: colors.text }]}
            placeholder="Find playlist"
            placeholderTextColor={colors.textSecondary}
            value={playlistSearchQuery}
            onChangeText={setPlaylistSearchQuery}
            returnKeyType="search"
          />
          <TouchableOpacity onPress={() => setSortSheetVisible(true)}>
            <Text style={[styles.plSortBtn, { color: colors.text }]}>Sort</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.playlistRow} activeOpacity={0.6} onPress={handleToggleLikedSong}>
          <View style={[styles.plThumb, { backgroundColor: '#6C3BF5', justifyContent: 'center', alignItems: 'center' }]}>
            <Ionicons name="heart" size={18} color="#FFF" />
          </View>
          <View style={{ flex: 1, marginLeft: Spacing.sm }}>
            <Text style={[styles.plName, { color: colors.text }]}>Liked Songs</Text>
          </View>
          {isLiked ? (
            <Ionicons name="checkmark-circle" size={26} color="#1DB954" />
          ) : (
            <Ionicons name="add-circle-outline" size={26} color={colors.textSecondary} />
          )}
        </TouchableOpacity>

        {otherPlaylists.map((pl) => (
          <TouchableOpacity
            key={pl.id}
            style={styles.playlistRow}
            onPress={() => handleToggleSongInPlaylist(pl.id)}
            activeOpacity={0.6}
          >
            {pl.songs.length > 0 && pl.songs[0]?.image ? (
              <Image source={{ uri: pl.songs[0].image }} style={styles.plThumb} />
            ) : (
              <View style={[styles.plThumb, { backgroundColor: colors.border, justifyContent: 'center', alignItems: 'center' }]}>
                <Ionicons name="musical-notes" size={18} color={colors.textSecondary} />
              </View>
            )}
            <View style={{ flex: 1, marginLeft: Spacing.sm }}>
              <Text style={[styles.plName, { color: colors.text }]} numberOfLines={1}>{pl.name}</Text>
              <Text style={[styles.plCount, { color: colors.textSecondary }]}>{pl.songs.length} songs</Text>
            </View>
            <TouchableOpacity onPress={() => handleToggleSongInPlaylist(pl.id)}>
              <Ionicons name="add-circle-outline" size={26} color={colors.textSecondary} />
            </TouchableOpacity>
          </TouchableOpacity>
        ))}
      </BottomSheet>

      {/* ═══ Sort Sheet ═══ */}
      <BottomSheet visible={sortSheetVisible} onClose={() => setSortSheetVisible(false)} title="Sort by">
        {(['recently_updated', 'recently_added', 'alphabetical'] as const).map((opt) => (
          <TouchableOpacity
            key={opt}
            style={styles.sortRow}
            activeOpacity={0.6}
            onPress={() => { setSortOption(opt); setSortSheetVisible(false); }}
          >
            <Text style={[styles.sortLabel, { color: sortOption === opt ? Colors.primary : colors.text }]}>
              {sortLabels[opt]}
            </Text>
            {sortOption === opt && <Ionicons name="checkmark" size={22} color={Colors.primary} />}
          </TouchableOpacity>
        ))}
      </BottomSheet>

      {/* ═══ Credits Sheet ═══ */}
      <BottomSheet visible={creditsSheetVisible} onClose={() => setCreditsSheetVisible(false)}>
        <View style={styles.creditsHeader}>
          <Image source={{ uri: song.image }} style={styles.creditsArt} />
          <Text style={[styles.creditsSongName, { color: colors.text }]} numberOfLines={1}>
            {song.name}
          </Text>
          <Text style={[styles.creditsSongArtist, { color: colors.textSecondary }]} numberOfLines={1}>
            {song.artists}
          </Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        {credits.length === 0 ? (
          <Text style={[styles.noCredits, { color: colors.textSecondary }]}>
            No credit information available
          </Text>
        ) : (
          credits.map((group, gi) => (
            <View key={gi} style={{ marginBottom: Spacing.lg }}>
              <Text style={[styles.creditsGroupTitle, { color: colors.text }]}>{group.title}</Text>
              {group.people.map((p, pi) => (
                <View key={`${gi}-${pi}`} style={styles.creditsPersonRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.creditsPersonName, { color: colors.text }]}>{p.name}</Text>
                    {p.role ? (
                      <Text style={[styles.creditsPersonRole, { color: colors.textSecondary }]}>{p.role}</Text>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          ))
        )}
      </BottomSheet>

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
    </>
  );
}

// ─── Menu Item ───
function MenuItem({ icon, label, colors, onPress }: { icon: any; label: string; colors: any; onPress: () => void }) {
  return (
    <TouchableOpacity style={menuStyles.row} onPress={onPress} activeOpacity={0.6}>
      <Ionicons name={icon} size={22} color={colors.text} />
      <Text style={[menuStyles.label, { color: colors.text }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const menuStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: Spacing.md },
  label: { fontSize: FontSize.md, fontWeight: '500' },
});

const styles = StyleSheet.create({
  songRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm },
  songImg: { width: 48, height: 48, borderRadius: BorderRadius.sm, backgroundColor: '#333' },
  songName: { fontSize: FontSize.md, fontWeight: '600' },
  songArtist: { fontSize: FontSize.sm, marginTop: 2 },
  divider: { height: 1, marginVertical: Spacing.sm },

  // Playlist sheet
  plHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  plHeaderTitle: { fontSize: FontSize.lg, fontWeight: '700' },
  newPlaylistText: { fontSize: FontSize.md, fontWeight: '700' },
  playlistRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm },
  plThumb: { width: 44, height: 44, borderRadius: BorderRadius.sm, backgroundColor: '#333' },
  plName: { fontSize: FontSize.md, fontWeight: '600' },
  plCount: { fontSize: FontSize.xs, marginTop: 2 },
  plSearchRow: { flexDirection: 'row', alignItems: 'center', borderRadius: BorderRadius.sm, paddingHorizontal: Spacing.sm, paddingVertical: Spacing.sm, marginVertical: Spacing.sm, gap: Spacing.sm },
  plSearchInput: { flex: 1, fontSize: FontSize.sm, paddingVertical: 0 },
  plSortBtn: { fontSize: FontSize.sm, fontWeight: '600' },

  // Sort sheet
  sortRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14 },
  sortLabel: { fontSize: FontSize.md, fontWeight: '500' },

  // Credits sheet
  creditsHeader: { alignItems: 'center', paddingVertical: Spacing.sm },
  creditsArt: { width: 56, height: 56, borderRadius: BorderRadius.sm, backgroundColor: '#333', marginBottom: Spacing.sm },
  creditsSongName: { fontSize: FontSize.lg, fontWeight: '700' },
  creditsSongArtist: { fontSize: FontSize.sm, marginTop: 2 },
  creditsGroupTitle: { fontSize: FontSize.lg, fontWeight: '700', marginBottom: Spacing.sm },
  creditsPersonRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm },
  creditsPersonName: { fontSize: FontSize.md, fontWeight: '500' },
  creditsPersonRole: { fontSize: FontSize.sm, marginTop: 2 },
  noCredits: { textAlign: 'center', paddingVertical: Spacing.xl, fontSize: FontSize.md },

  // Create playlist modal
  createOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: Spacing.xl },
  createCard: { width: '100%', borderRadius: BorderRadius.lg, padding: Spacing.xl, alignItems: 'center' },
  createTitle: { fontSize: FontSize.xl, fontWeight: '700', marginBottom: Spacing.xl, textAlign: 'center' },
  createInput: { width: '100%', fontSize: 24, fontWeight: '600', borderBottomWidth: 2, paddingBottom: Spacing.sm, marginBottom: Spacing.xl, textAlign: 'center' },
  createBtns: { flexDirection: 'row', gap: Spacing.md },
  createBtn: { borderRadius: BorderRadius.full, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm },
  createBtnText: { fontSize: FontSize.md, fontWeight: '700' },
});
