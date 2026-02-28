import React, { useRef, useMemo, useCallback } from 'react';
import { View, PanResponder, StyleSheet, LayoutChangeEvent, Platform } from 'react-native';
import { Colors, BorderRadius } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';

interface SeekBarProps {
  position: number;
  duration: number;
  onSeek: (seconds: number) => void;
}

export default function SeekBar({ position, duration, onSeek }: SeekBarProps) {
  const { colors, isDark } = useTheme();
  const progress = duration > 0 ? position / duration : 0;

  // Keep mutable refs so PanResponder always has latest values
  const durationRef = useRef(duration);
  durationRef.current = duration;
  const onSeekRef = useRef(onSeek);
  onSeekRef.current = onSeek;

  // Cache the bar's layout position to avoid async measureInWindow during drag
  const layoutRef = useRef({ x: 0, width: 0 });

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    // onLayout gives us position relative to parent, but we need page coords
    // So we also measure in window after layout
    (e.target as any)?.measureInWindow?.((x: number, _y: number, width: number) => {
      if (width > 0) layoutRef.current = { x, width };
    });
  }, []);

  const calcSeconds = useCallback((pageX: number): number => {
    const { x, width } = layoutRef.current;
    if (width <= 0) return 0;
    const ratio = Math.max(0, Math.min(1, (pageX - x) / width));
    return ratio * durationRef.current;
  }, []);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const secs = calcSeconds(evt.nativeEvent.pageX);
          onSeekRef.current(secs);
        },
        onPanResponderMove: (evt) => {
          const secs = calcSeconds(evt.nativeEvent.pageX);
          onSeekRef.current(secs);
        },
      }),
    [calcSeconds],
  );

  return (
    <View
      onLayout={handleLayout}
      style={styles.container}
      {...panResponder.panHandlers}
    >
      <View style={[styles.track, { backgroundColor: isDark ? '#333' : '#DDD' }]}>
        <View
          style={[
            styles.filled,
            { width: `${progress * 100}%`, backgroundColor: Colors.primary },
          ]}
        />
        <View
          style={[
            styles.thumb,
            {
              left: `${progress * 100}%`,
              backgroundColor: Colors.primary,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 30,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  track: {
    height: 4,
    borderRadius: 2,
    position: 'relative',
  },
  filled: {
    height: '100%',
    borderRadius: 2,
  },
  thumb: {
    position: 'absolute',
    top: -5,
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: -7,
  },
});
