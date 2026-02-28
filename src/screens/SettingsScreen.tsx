import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useClerk } from '@clerk/clerk-expo';
import { useTheme, ThemeMode } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';
import { usePlayerStore } from '../store/playerStore';

export default function SettingsScreen({ navigation }: any) {
  const { mode, isDark, colors, setMode } = useTheme();
  const { signOut } = useClerk();
  const [signingOut, setSigningOut] = React.useState(false);
  const downloads = usePlayerStore.getState().downloads;

  const themeOptions: { label: string; value: ThemeMode; icon: string }[] = [
    { label: 'Light', value: 'light', icon: 'sunny-outline' },
    { label: 'Dark', value: 'dark', icon: 'moon-outline' },
    { label: 'System', value: 'system', icon: 'phone-portrait-outline' },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Theme Section */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Appearance</Text>
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        {themeOptions.map((opt) => (
          <TouchableOpacity
            key={opt.value}
            style={[
              styles.themeOption,
              mode === opt.value && { backgroundColor: Colors.primary + '20' },
            ]}
            onPress={() => setMode(opt.value)}
          >
            <Ionicons
              name={opt.icon as any}
              size={22}
              color={mode === opt.value ? Colors.primary : colors.textSecondary}
            />
            <Text
              style={[
                styles.themeLabel,
                { color: mode === opt.value ? Colors.primary : colors.text },
              ]}
            >
              {opt.label}
            </Text>
            {mode === opt.value && (
              <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* Storage & Downloads */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Storage & Downloads</Text>
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <TouchableOpacity
          style={styles.linkRow}
          onPress={() => navigation.navigate('Downloads')}
          activeOpacity={0.6}
        >
          <Ionicons name="download-outline" size={22} color={Colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.linkLabel, { color: colors.text }]}>Downloads</Text>
            <Text style={[styles.linkSubtitle, { color: colors.textSecondary }]}>
              {downloads.length} songs downloaded
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* About Section */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>About</Text>
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <View style={styles.aboutRow}>
          <Text style={[styles.aboutLabel, { color: colors.text }]}>App Name</Text>
          <Text style={[styles.aboutValue, { color: colors.textSecondary }]}>
            Sargam
          </Text>
        </View>
        <View style={styles.aboutRow}>
          <Text style={[styles.aboutLabel, { color: colors.text }]}>Version</Text>
          <Text style={[styles.aboutValue, { color: colors.textSecondary }]}>1.0.0</Text>
        </View>
        <View style={styles.aboutRow}>
          <Text style={[styles.aboutLabel, { color: colors.text }]}>API</Text>
          <Text style={[styles.aboutValue, { color: colors.textSecondary }]}>
            JioSaavn
          </Text>
        </View>
        <View style={styles.aboutRow}>
          <Text style={[styles.aboutLabel, { color: colors.text }]}>Framework</Text>
          <Text style={[styles.aboutValue, { color: colors.textSecondary }]}>
            React Native (Expo)
          </Text>
        </View>
      </View>

      {/* Sign Out */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Account</Text>
      <TouchableOpacity
        style={[styles.signOutButton, { backgroundColor: colors.card }]}
        onPress={() => {
          Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Sign Out',
              style: 'destructive',
              onPress: async () => {
                setSigningOut(true);
                try {
                  await signOut();
                } catch (e) {
                  Alert.alert('Error', 'Failed to sign out.');
                } finally {
                  setSigningOut(false);
                }
              },
            },
          ]);
        }}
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
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: Spacing.md,
    paddingBottom: 100,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    marginBottom: Spacing.sm,
    marginTop: Spacing.md,
  },
  card: {
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
  },
  themeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  themeLabel: {
    flex: 1,
    fontSize: FontSize.md,
    fontWeight: '500',
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#33333320',
  },
  aboutLabel: {
    fontSize: FontSize.md,
    fontWeight: '500',
  },
  aboutValue: {
    fontSize: FontSize.md,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.sm,
  },
  signOutText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: '#FF3B30',
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  linkLabel: {
    fontSize: FontSize.md,
    fontWeight: '500',
  },
  linkSubtitle: {
    fontSize: FontSize.xs,
    marginTop: 2,
  },
});
