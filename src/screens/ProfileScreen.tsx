import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useUser, useClerk } from '@clerk/clerk-expo';
import { useTheme } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';
import { usePlayerStore } from '../store/playerStore';
import { shareListeningStats } from '../services/shareService';

export default function ProfileScreen({ navigation }: any) {
  const { colors } = useTheme();
  const { user } = useUser();
  const { signOut } = useClerk();
  const [signingOut, setSigningOut] = React.useState(false);

  const recentlyPlayed = usePlayerStore((s) => s.recentlyPlayed);
  const favorites = usePlayerStore((s) => s.favorites);
  const customPlaylists = usePlayerStore((s) => s.customPlaylists);
  const downloads = usePlayerStore((s) => s.downloads);

  // Listening stats
  const totalListened = recentlyPlayed.length;
  const favCount = favorites.length;
  const playlistCount = customPlaylists.length;
  const downloadCount = downloads.length;

  // Most played artist
  const artistCounts: Record<string, number> = {};
  recentlyPlayed.forEach((entry) => {
    const artist = entry.song.artists.split(',')[0]?.trim() || 'Unknown';
    artistCounts[artist] = (artistCounts[artist] || 0) + 1;
  });
  const topArtist = Object.entries(artistCounts).sort((a, b) => b[1] - a[1])[0];

  // Recent genres/languages
  const langCounts: Record<string, number> = {};
  recentlyPlayed.forEach((entry) => {
    const lang = entry.song.language || 'Unknown';
    langCounts[lang] = (langCounts[lang] || 0) + 1;
  });
  const topLangs = Object.entries(langCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([lang]) => lang.charAt(0).toUpperCase() + lang.slice(1));

  const handleShareStats = () => {
    shareListeningStats({
      songsPlayed: totalListened,
      topArtist: topArtist?.[0],
      topLanguages: topLangs.length > 0 ? topLangs : undefined,
      favoritesCount: favCount,
    });
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          setSigningOut(true);
          try { await signOut(); } catch (e) { Alert.alert('Error', 'Failed to sign out.'); } finally { setSigningOut(false); }
        },
      },
    ]);
  };

  const displayName =
    user?.fullName ||
    user?.firstName ||
    user?.emailAddresses?.[0]?.emailAddress?.split('@')[0] ||
    'Music Lover';

  const email = user?.emailAddresses?.[0]?.emailAddress || '';
  const avatarUrl = user?.imageUrl;
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : '';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => navigation.goBack && navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.topBarTitle, { color: colors.text }]}>Profile</Text>
          <TouchableOpacity onPress={() => navigation.navigate('MainTabs', { screen: 'Settings' })}>
            <Ionicons name="settings-outline" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* Profile Header */}
        <View style={styles.profileHeader}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder, { backgroundColor: Colors.primary }]}>
              <Text style={styles.avatarInitial}>
                {displayName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <Text style={[styles.displayName, { color: colors.text }]}>{displayName}</Text>
          {email ? (
            <Text style={[styles.email, { color: colors.textSecondary }]}>{email}</Text>
          ) : null}
          {memberSince ? (
            <Text style={[styles.memberSince, { color: colors.textSecondary }]}>
              Member since {memberSince}
            </Text>
          ) : null}
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <StatCard label="Listened" value={totalListened} icon="musical-notes" colors={colors} />
          <StatCard label="Favorites" value={favCount} icon="heart" colors={colors} />
          <StatCard label="Playlists" value={playlistCount} icon="albums" colors={colors} />
          <StatCard label="Downloads" value={downloadCount} icon="download" colors={colors} />
        </View>

        {/* Top Artist */}
        {topArtist && (
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <View style={styles.cardHeader}>
              <Ionicons name="star" size={20} color={Colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>Top Artist</Text>
            </View>
            <Text style={[styles.topArtistName, { color: colors.text }]}>{topArtist[0]}</Text>
            <Text style={[styles.topArtistPlays, { color: colors.textSecondary }]}>
              {topArtist[1]} plays
            </Text>
          </View>
        )}

        {/* Top Languages */}
        {topLangs.length > 0 && (
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <View style={styles.cardHeader}>
              <Ionicons name="globe-outline" size={20} color={Colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>Your Languages</Text>
            </View>
            <View style={styles.langRow}>
              {topLangs.map((lang) => (
                <View key={lang} style={[styles.langChip, { backgroundColor: Colors.primary + '20' }]}>
                  <Text style={[styles.langChipText, { color: Colors.primary }]}>{lang}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Quick Links */}
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick Links</Text>
          <QuickLink
            icon="heart-outline"
            label="Liked Songs"
            subtitle={`${favCount} songs`}
            colors={colors}
            onPress={() => navigation.navigate('MainTabs', { screen: 'Library' })}
          />
          <QuickLink
            icon="albums-outline"
            label="Your Playlists"
            subtitle={`${playlistCount} playlists`}
            colors={colors}
            onPress={() => navigation.navigate('MainTabs', { screen: 'Playlists' })}
          />
          <QuickLink
            icon="time-outline"
            label="Recently Played"
            subtitle={`${totalListened} tracks`}
            colors={colors}
            onPress={() => navigation.navigate('MainTabs', { screen: 'Home' })}
          />
          <QuickLink
            icon="settings-outline"
            label="Settings"
            subtitle="Theme, about"
            colors={colors}
            onPress={() => navigation.navigate('MainTabs', { screen: 'Settings' })}
          />
        </View>

        {/* Share My Stats */}
        <TouchableOpacity
          style={[styles.shareStatsBtn, { backgroundColor: Colors.primary }]}
          onPress={handleShareStats}
          activeOpacity={0.7}
        >
          <Ionicons name="share-social-outline" size={20} color="#FFF" />
          <Text style={styles.shareStatsText}>Share My Stats</Text>
        </TouchableOpacity>

        {/* Sign Out */}
        <TouchableOpacity
          style={[styles.signOutBtn, { backgroundColor: colors.card }]}
          onPress={handleSignOut}
          activeOpacity={0.7}
          disabled={signingOut}
        >
          {signingOut ? (
            <ActivityIndicator color="#FF3B30" />
          ) : (
            <>
              <Ionicons name="log-out-outline" size={22} color="#FF3B30" />
              <Text style={styles.signOutText}>Sign Out</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({
  label,
  value,
  icon,
  colors,
}: {
  label: string;
  value: number;
  icon: any;
  colors: any;
}) {
  return (
    <View style={[statStyles.card, { backgroundColor: colors.card }]}>
      <Ionicons name={icon} size={24} color={Colors.primary} />
      <Text style={[statStyles.value, { color: colors.text }]}>{value}</Text>
      <Text style={[statStyles.label, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

function QuickLink({
  icon,
  label,
  subtitle,
  colors,
  onPress,
}: {
  icon: any;
  label: string;
  subtitle: string;
  colors: any;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={qlStyles.row} onPress={onPress} activeOpacity={0.6}>
      <View style={[qlStyles.iconBg, { backgroundColor: Colors.primary + '15' }]}>
        <Ionicons name={icon} size={20} color={Colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[qlStyles.label, { color: colors.text }]}>{label}</Text>
        <Text style={[qlStyles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
    </TouchableOpacity>
  );
}

const statStyles = StyleSheet.create({
  card: {
    flex: 1,
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: 4,
  },
  value: { fontSize: FontSize.xxl, fontWeight: '800' },
  label: { fontSize: FontSize.xs, fontWeight: '500' },
});

const qlStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
  },
  iconBg: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: { fontSize: FontSize.md, fontWeight: '600' },
  subtitle: { fontSize: FontSize.xs, marginTop: 2 },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  topBarTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    marginBottom: Spacing.md,
  },
  avatarPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    fontSize: 36,
    fontWeight: '800',
    color: '#FFF',
  },
  displayName: {
    fontSize: FontSize.xxl,
    fontWeight: '800',
  },
  email: {
    fontSize: FontSize.sm,
    marginTop: 4,
  },
  memberSince: {
    fontSize: FontSize.xs,
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  card: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  cardTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
  },
  topArtistName: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    marginLeft: Spacing.xl + Spacing.sm,
  },
  topArtistPlays: {
    fontSize: FontSize.sm,
    marginLeft: Spacing.xl + Spacing.sm,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    marginBottom: Spacing.sm,
  },
  langRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  langChip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
  },
  langChipText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.sm,
  },
  signOutText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: '#FF3B30',
  },
  shareStatsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.sm,
  },
  shareStatsText: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: '#FFF',
  },
});
