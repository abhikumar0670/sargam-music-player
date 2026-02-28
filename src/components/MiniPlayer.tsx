import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePlayerStore } from '../store/playerStore';
import { useTheme } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';
import { loadAndPlay } from '../services/audioPlayer';

interface MiniPlayerProps {
  onPress: () => void;
}

export default function MiniPlayer({ onPress }: MiniPlayerProps) {
  const { currentSong, isPlaying, position, duration, favorites } = usePlayerStore();
  const { colors, isDark } = useTheme();

  if (!currentSong) return null;

  const progress = duration > 0 ? position / duration : 0;
  const isFav = favorites.some((f) => f.id === currentSong.id);

  const handlePlayPause = () => {
    const store = usePlayerStore.getState();
    if (store.isPlaying) store.pause();
    else store.play();
  };

  const handleNext = () => {
    const store = usePlayerStore.getState();
    store.next();
    const next = store.currentSong;
    if (next?.downloadUrl) {
      loadAndPlay(next.downloadUrl).then(() => usePlayerStore.getState().play());
    }
  };

  const handleToggleFavorite = () => {
    if (currentSong) {
      usePlayerStore.getState().toggleFavorite(currentSong);
    }
  };

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: isDark ? '#1C1C1E' : '#FFF', borderColor: isDark ? '#333' : '#EEE' }]}
      onPress={onPress}
      activeOpacity={0.9}
    >
      {/* progress bar at top */}
      <View style={[styles.progressTrack, { backgroundColor: isDark ? '#333' : '#E5E5E5' }]}>
        <View style={[styles.progressFill, { width: `${Math.min(progress * 100, 100)}%` }]} />
      </View>

      <View style={styles.content}>
        <Image source={{ uri: currentSong.image }} style={styles.artwork} />
        <View style={styles.info}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            {currentSong.name}
          </Text>
          <Text style={[styles.artist, { color: colors.textSecondary }]} numberOfLines={1}>
            {currentSong.artists}
          </Text>
        </View>

        {/* Favorite button */}
        <TouchableOpacity onPress={handleToggleFavorite} style={styles.btn}>
          <Ionicons
            name={isFav ? 'heart' : 'heart-outline'}
            size={20}
            color={isFav ? Colors.primary : colors.textSecondary}
          />
        </TouchableOpacity>

        {/* Play/Pause */}
        <TouchableOpacity onPress={handlePlayPause} style={styles.playBtn}>
          <Ionicons
            name={isPlaying ? 'pause' : 'play'}
            size={22}
            color="#FFF"
          />
        </TouchableOpacity>

        {/* Next */}
        <TouchableOpacity onPress={handleNext} style={styles.btn}>
          <Ionicons name="play-skip-forward" size={18} color={colors.text} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  progressTrack: {
    height: 2.5,
    width: '100%',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 1,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  artwork: {
    width: 46,
    height: 46,
    borderRadius: BorderRadius.sm,
    backgroundColor: '#333',
  },
  info: {
    flex: 1,
    marginLeft: Spacing.sm,
    marginRight: Spacing.xs,
  },
  title: {
    fontSize: FontSize.md,
    fontWeight: '600',
  },
  artist: {
    fontSize: FontSize.xs,
    marginTop: 1,
  },
  btn: {
    padding: Spacing.xs + 2,
  },
  playBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 2,
  },
});
