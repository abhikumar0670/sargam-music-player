import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, StatusBar } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';

interface Props {
  onFinish: () => void;
}

// eslint-disable-next-line @typescript-eslint/no-var-requires
const splashSource = require('../../assets/splash-video.mp4');

export default function SplashVideoScreen({ onFinish }: Props) {
  const navigatedRef = useRef(false);

  const player = useVideoPlayer(splashSource, (p) => {
    p.loop = false;
    p.volume = 0;          // muted – no audio needed
    p.play();
  });

  // Listen for playback end → finish
  useEffect(() => {
    const sub = player.addListener('playToEnd', () => {
      if (navigatedRef.current) return;
      navigatedRef.current = true;
      onFinish();
    });
    return () => sub.remove();
  }, [player, onFinish]);

  // Fallback: if video fails to load or is too short, finish after 4s
  useEffect(() => {
    const timer = setTimeout(() => {
      if (navigatedRef.current) return;
      navigatedRef.current = true;
      onFinish();
    }, 4000);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <View style={styles.container}>
      <StatusBar hidden />
      <VideoView
        player={player}
        style={styles.video}
        contentFit="cover"
        nativeControls={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  video: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
});
