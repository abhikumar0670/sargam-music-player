import React, { useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Dimensions,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePlayerStore } from '../store/playerStore';
import { useTheme } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize } from '../constants/theme';
import { seekTo } from '../services/audioPlayer';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// ─── LRC parser ───
interface LyricLine {
  time: number;   // seconds
  text: string;
}

function parseLRC(lrc: string): LyricLine[] {
  const lines: LyricLine[] = [];
  const regex = /\[(\d{2}):(\d{2})\.(\d{2,3})\]\s*(.*)/;
  for (const raw of lrc.split('\n')) {
    const m = raw.match(regex);
    if (m) {
      const mins = parseInt(m[1], 10);
      const secs = parseInt(m[2], 10);
      const ms = m[3].length === 2 ? parseInt(m[3], 10) * 10 : parseInt(m[3], 10);
      const time = mins * 60 + secs + ms / 1000;
      const text = m[4].trim();
      if (text.length > 0) lines.push({ time, text });
    }
  }
  return lines;
}

function parsePlainLyrics(plain: string): LyricLine[] {
  return plain
    .split('\n')
    .filter((l) => l.trim().length > 0)
    .map((text, i) => ({ time: -1, text: text.trim() }));
}

// ─── Props ───
interface SyncedLyricsViewProps {
  visible: boolean;
  onClose: () => void;
  syncedLyrics: string | null;
  plainLyrics: string | null;
  songName: string;
  artistName: string;
  songImage: string;
}

const LINE_HEIGHT = 48;
const VISIBLE_LINES_ABOVE = 3;

export default function SyncedLyricsView({
  visible,
  onClose,
  syncedLyrics,
  plainLyrics,
  songName,
  artistName,
  songImage,
}: SyncedLyricsViewProps) {
  const { colors, isDark } = useTheme();
  const { position, isPlaying, duration } = usePlayerStore();
  const listRef = useRef<FlatList>(null);
  const lastScrolledIndex = useRef(-1);
  const userScrolling = useRef(false);
  const scrollTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isSynced = !!syncedLyrics;
  const lines = useMemo(() => {
    if (syncedLyrics) return parseLRC(syncedLyrics);
    if (plainLyrics) return parsePlainLyrics(plainLyrics);
    return [];
  }, [syncedLyrics, plainLyrics]);

  // Find current active line index based on position
  const activeIndex = useMemo(() => {
    if (!isSynced || lines.length === 0) return -1;
    let idx = -1;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].time <= position) idx = i;
      else break;
    }
    return idx;
  }, [position, lines, isSynced]);

  // Auto-scroll to active line
  useEffect(() => {
    if (!isSynced || activeIndex < 0 || userScrolling.current) return;
    if (activeIndex === lastScrolledIndex.current) return;
    lastScrolledIndex.current = activeIndex;

    try {
      listRef.current?.scrollToIndex({
        index: Math.max(0, activeIndex - VISIBLE_LINES_ABOVE),
        animated: true,
        viewPosition: 0,
      });
    } catch {}
  }, [activeIndex, isSynced]);

  // Handle user manually scrolling
  const onScrollBeginDrag = useCallback(() => {
    userScrolling.current = true;
    if (scrollTimeout.current) clearTimeout(scrollTimeout.current);
  }, []);

  const onScrollEndDrag = useCallback(() => {
    scrollTimeout.current = setTimeout(() => {
      userScrolling.current = false;
    }, 4000); // Resume auto-scroll after 4s of no user scroll
  }, []);

  // Tap on a lyric line to seek
  const handleLineTap = useCallback(
    (line: LyricLine) => {
      if (line.time >= 0) {
        seekTo(line.time);
        userScrolling.current = false;
      }
    },
    [],
  );

  // Dominant color — using a teal/green gradient like Spotify
  const bgColor = isDark ? '#1A3A2A' : '#2D6A4F';

  const renderLine = useCallback(
    ({ item, index }: { item: LyricLine; index: number }) => {
      const isActive = isSynced && index === activeIndex;
      const isPast = isSynced && index < activeIndex;
      const isFuture = isSynced && index > activeIndex;

      return (
        <TouchableOpacity
          onPress={() => handleLineTap(item)}
          activeOpacity={0.7}
          style={styles.lineContainer}
        >
          <Text
            style={[
              styles.lyricLine,
              isActive && styles.activeLine,
              isPast && styles.pastLine,
              isFuture && styles.futureLine,
              !isSynced && styles.plainLine,
            ]}
          >
            {item.text}
          </Text>
        </TouchableOpacity>
      );
    },
    [activeIndex, isSynced, handleLineTap],
  );

  if (!visible) return null;

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>  
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.headerBtn}>
            <Ionicons name="chevron-down" size={28} color="#FFF" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerSong} numberOfLines={1}>{songName}</Text>
            <Text style={styles.headerArtist} numberOfLines={1}>{artistName}</Text>
          </View>
          <TouchableOpacity style={styles.headerBtn}>
            <Ionicons name="ellipsis-horizontal" size={22} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Lyrics list */}
        {lines.length > 0 ? (
          <FlatList
            ref={listRef}
            data={lines}
            renderItem={renderLine}
            keyExtractor={(_, i) => `line-${i}`}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            onScrollBeginDrag={onScrollBeginDrag}
            onScrollEndDrag={onScrollEndDrag}
            onScrollToIndexFailed={(info) => {
              // Fallback: scroll to approximate offset
              listRef.current?.scrollToOffset({
                offset: info.averageItemLength * info.index,
                animated: true,
              });
            }}
            ListHeaderComponent={<View style={{ height: SCREEN_HEIGHT * 0.15 }} />}
            ListFooterComponent={<View style={{ height: SCREEN_HEIGHT * 0.4 }} />}
            getItemLayout={(_, index) => ({
              length: LINE_HEIGHT,
              offset: LINE_HEIGHT * index + SCREEN_HEIGHT * 0.15,
              index,
            })}
          />
        ) : (
          <View style={styles.noLyrics}>
            <Ionicons name="musical-notes" size={48} color="rgba(255,255,255,0.3)" />
            <Text style={styles.noLyricsText}>No lyrics available</Text>
          </View>
        )}

        {/* Bottom controls */}
        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.shareBtn}>
            <Ionicons name="share-outline" size={22} color="rgba(255,255,255,0.8)" />
          </TouchableOpacity>
          {/* Mini seekbar */}
          <View style={styles.miniSeekContainer}>
            <View style={styles.miniSeekTrack}>
              <View
                style={[
                  styles.miniSeekFill,
                  { width: `${duration > 0 ? Math.min((position / duration) * 100, 100) : 0}%` },
                ]}
              />
            </View>
          </View>
          <TouchableOpacity style={styles.shareBtn}>
            <Ionicons name="ellipsis-vertical" size={20} color="rgba(255,255,255,0.8)" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  headerBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerSong: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: '#FFF',
  },
  headerArtist: {
    fontSize: FontSize.xs,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
  },
  lineContainer: {
    minHeight: LINE_HEIGHT,
    justifyContent: 'center',
    paddingVertical: 6,
  },
  lyricLine: {
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 34,
    color: 'rgba(255,255,255,0.35)',
  },
  activeLine: {
    color: '#FFFFFF',
    fontSize: 28,
    lineHeight: 38,
    transform: [{ scale: 1 }],
  },
  pastLine: {
    color: 'rgba(255,255,255,0.4)',
  },
  futureLine: {
    color: 'rgba(255,255,255,0.35)',
  },
  plainLine: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 22,
    lineHeight: 32,
  },
  noLyrics: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.md,
  },
  noLyricsText: {
    fontSize: FontSize.lg,
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '600',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  shareBtn: {
    padding: 4,
  },
  miniSeekContainer: {
    flex: 1,
    paddingVertical: 10,
  },
  miniSeekTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
  },
  miniSeekFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
});
