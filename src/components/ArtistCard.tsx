import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ArtistBrief } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import { Spacing, FontSize } from '../constants/theme';

interface ArtistCardProps {
  artist: ArtistBrief;
  onPress: (artist: ArtistBrief) => void;
}

function ArtistCardInner({ artist, onPress }: ArtistCardProps) {
  const { colors } = useTheme();
  const [imgError, setImgError] = useState(false);
  const hasImage = !!artist.image && !imgError;

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => onPress(artist)}
      activeOpacity={0.7}
    >
      {hasImage ? (
        <Image
          source={{ uri: artist.image }}
          style={styles.avatar}
          onError={() => setImgError(true)}
        />
      ) : (
        <View style={[styles.avatar, styles.fallback, { backgroundColor: colors.card }]}>
          <Ionicons name="person" size={36} color={colors.textSecondary} />
        </View>
      )}
      <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
        {artist.name}
      </Text>
    </TouchableOpacity>
  );
}

const ArtistCard = React.memo(ArtistCardInner);
export default ArtistCard;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: 100,
    marginRight: Spacing.md,
    marginBottom: Spacing.md,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#333',
    marginBottom: Spacing.xs,
  },
  fallback: {
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  name: {
    fontSize: FontSize.sm,
    fontWeight: '500',
    textAlign: 'center',
  },
});
