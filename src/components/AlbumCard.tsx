import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Album } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import { Spacing, FontSize, BorderRadius } from '../constants/theme';

interface AlbumCardProps {
  album: Album;
  onPress: (album: Album) => void;
}

function AlbumCardInner({ album, onPress }: AlbumCardProps) {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      style={[styles.container]}
      onPress={() => onPress(album)}
      activeOpacity={0.7}
    >
      <Image
        source={{ uri: album.image }}
        style={styles.artwork}
      />
      <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
        {album.name}
      </Text>
      <Text style={[styles.artist, { color: colors.textSecondary }]} numberOfLines={1}>
        {album.artists}
      </Text>
      {album.year ? (
        <Text style={[styles.meta, { color: colors.textSecondary }]}>
          {album.year} · {album.songCount} songs
        </Text>
      ) : null}
    </TouchableOpacity>
  );
}

const AlbumCard = React.memo(AlbumCardInner);
export default AlbumCard;

const styles = StyleSheet.create({
  container: {
    width: 150,
    marginRight: Spacing.md,
    marginBottom: Spacing.md,
  },
  artwork: {
    width: 150,
    height: 150,
    borderRadius: BorderRadius.md,
    backgroundColor: '#333',
    marginBottom: Spacing.xs,
  },
  name: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    marginBottom: 2,
  },
  artist: {
    fontSize: FontSize.xs,
  },
  meta: {
    fontSize: FontSize.xs,
    marginTop: 2,
  },
});
