import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { BorderRadius, Spacing } from '../constants/theme';

interface SkeletonProps {
  width: number | string;
  height: number;
  borderRadius?: number;
  style?: ViewStyle;
}

function SkeletonBox({ width, height, borderRadius = BorderRadius.sm, style }: SkeletonProps) {
  const { colors } = useTheme();
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, []);

  return (
    <Animated.View
      style={[
        {
          width: width as any,
          height,
          borderRadius,
          backgroundColor: colors.skeleton,
          opacity,
        },
        style,
      ]}
    />
  );
}

/** Skeleton for a song card row */
export function SongCardSkeleton() {
  return (
    <View style={styles.songRow}>
      <SkeletonBox width={48} height={48} borderRadius={BorderRadius.sm} />
      <View style={styles.songInfo}>
        <SkeletonBox width="70%" height={14} />
        <SkeletonBox width="50%" height={12} style={{ marginTop: 6 }} />
      </View>
      <SkeletonBox width={32} height={12} />
    </View>
  );
}

/** Skeleton for album card */
export function AlbumCardSkeleton() {
  return (
    <View style={styles.albumCard}>
      <SkeletonBox width={150} height={150} borderRadius={BorderRadius.md} />
      <SkeletonBox width={120} height={12} style={{ marginTop: 8 }} />
      <SkeletonBox width={80} height={10} style={{ marginTop: 4 }} />
    </View>
  );
}

/** Skeleton for artist card */
export function ArtistCardSkeleton() {
  return (
    <View style={styles.artistCard}>
      <SkeletonBox width={80} height={80} borderRadius={40} />
      <SkeletonBox width={60} height={12} style={{ marginTop: 6 }} />
    </View>
  );
}

/** Skeleton for a horizontal section with title */
export function SectionSkeleton({ count = 3 }: { count?: number }) {
  return (
    <View style={styles.section}>
      <SkeletonBox width={140} height={18} style={{ marginBottom: 12, marginLeft: Spacing.md }} />
      <View style={styles.horizontalRow}>
        {Array.from({ length: count }).map((_, i) => (
          <View key={i} style={{ marginRight: Spacing.md, marginLeft: i === 0 ? Spacing.md : 0 }}>
            <SkeletonBox width={140} height={140} borderRadius={BorderRadius.md} />
            <SkeletonBox width={100} height={12} style={{ marginTop: 8 }} />
            <SkeletonBox width={70} height={10} style={{ marginTop: 4 }} />
          </View>
        ))}
      </View>
    </View>
  );
}

/** Full home screen skeleton */
export function HomeScreenSkeleton() {
  return (
    <View style={styles.homeContainer}>
      {/* Search bar skeleton */}
      <SkeletonBox width="92%" height={42} borderRadius={9999} style={{ alignSelf: 'center', marginVertical: 12 }} />
      
      {/* Tab chips */}
      <View style={styles.chipRow}>
        <SkeletonBox width={70} height={30} borderRadius={9999} />
        <SkeletonBox width={70} height={30} borderRadius={9999} />
        <SkeletonBox width={70} height={30} borderRadius={9999} />
      </View>

      {/* Recently Played section */}
      <SectionSkeleton count={3} />

      {/* Song list */}
      {Array.from({ length: 6 }).map((_, i) => (
        <SongCardSkeleton key={i} />
      ))}
    </View>
  );
}

/** Skeleton for player screen */
export function PlayerScreenSkeleton() {
  return (
    <View style={styles.playerContainer}>
      <SkeletonBox width="85%" height={300} borderRadius={BorderRadius.lg} style={{ alignSelf: 'center', marginTop: 40 }} />
      <View style={{ padding: 20, gap: 8 }}>
        <SkeletonBox width="60%" height={22} />
        <SkeletonBox width="40%" height={16} />
      </View>
      <SkeletonBox width="90%" height={4} borderRadius={2} style={{ alignSelf: 'center', marginTop: 20 }} />
      <View style={styles.controlRow}>
        <SkeletonBox width={28} height={28} borderRadius={14} />
        <SkeletonBox width={36} height={36} borderRadius={18} />
        <SkeletonBox width={56} height={56} borderRadius={28} />
        <SkeletonBox width={36} height={36} borderRadius={18} />
        <SkeletonBox width={28} height={28} borderRadius={14} />
      </View>
    </View>
  );
}

export default SkeletonBox;

const styles = StyleSheet.create({
  songRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  songInfo: {
    flex: 1,
    gap: 2,
  },
  albumCard: {
    width: 150,
    marginRight: Spacing.md,
    marginBottom: Spacing.md,
  },
  artistCard: {
    alignItems: 'center',
    width: 100,
    marginRight: Spacing.md,
    marginBottom: Spacing.md,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  horizontalRow: {
    flexDirection: 'row',
  },
  homeContainer: {
    flex: 1,
    paddingTop: Spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  playerContainer: {
    flex: 1,
    paddingTop: Spacing.md,
  },
  controlRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 24,
    marginTop: 30,
  },
});
