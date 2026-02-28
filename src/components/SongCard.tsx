import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Song } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import { Spacing, FontSize, BorderRadius } from '../constants/theme';

interface SongCardProps {
  song: Song;
  index?: number;
  onPress: (song: Song) => void;
  onOptions?: (song: Song) => void;
  showIndex?: boolean;
}

function SongCardInner({ song, index, onPress, onOptions, showIndex }: SongCardProps) {
  const { colors } = useTheme();

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: colors.card }]}
      onPress={() => onPress(song)}
      activeOpacity={0.7}
    >
      {showIndex && index !== undefined && (
        <Text style={[styles.index, { color: colors.textSecondary }]}>{index + 1}</Text>
      )}
      <Image
        source={{ uri: song.image }}
        style={styles.artwork}
      />
      <View style={styles.info}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {song.name}
        </Text>
        <Text style={[styles.artist, { color: colors.textSecondary }]} numberOfLines={1}>
          {song.artists}
        </Text>
      </View>
      <Text style={[styles.duration, { color: colors.textSecondary }]}>
        {formatDuration(song.duration)}
      </Text>
      {onOptions && (
        <TouchableOpacity onPress={() => onOptions(song)} style={styles.optionsBtn}>
          <Ionicons name="ellipsis-vertical" size={18} color={colors.textSecondary} />
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
}

const SongCard = React.memo(SongCardInner);
export default SongCard;

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    marginBottom: 2,
  },
  index: {
    width: 24,
    fontSize: FontSize.sm,
    textAlign: 'center',
  },
  artwork: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.sm,
    backgroundColor: '#333',
  },
  info: {
    flex: 1,
    marginLeft: Spacing.sm,
    marginRight: Spacing.sm,
  },
  title: {
    fontSize: FontSize.md,
    fontWeight: '600',
    marginBottom: 2,
  },
  artist: {
    fontSize: FontSize.sm,
  },
  duration: {
    fontSize: FontSize.xs,
    marginRight: Spacing.xs,
  },
  optionsBtn: {
    padding: Spacing.xs,
  },
});
