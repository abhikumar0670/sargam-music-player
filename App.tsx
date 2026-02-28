import React, { useEffect, useCallback, useRef, useState } from 'react';
import { View, StyleSheet, StatusBar, Platform, Image, Text, ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator, BottomTabBar } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { ClerkProvider, ClerkLoaded, useAuth } from '@clerk/clerk-expo';
import { tokenCache } from '@clerk/clerk-expo/token-cache';
import { ThemeProvider, useTheme } from './src/contexts/ThemeContext';
import { Colors } from './src/constants/theme';
import { usePlayerStore } from './src/store/playerStore';
import {
  onPlaybackStatusUpdate,
  loadAndPlay,
  playSound,
  pauseSound,
} from './src/services/audioPlayer';

// Screens
import HomeScreen from './src/screens/HomeScreen';
import SearchScreen from './src/screens/SearchScreen';
import PlayerScreen from './src/screens/PlayerScreen';
import ArtistDetailScreen from './src/screens/ArtistDetailScreen';
import AlbumDetailScreen from './src/screens/AlbumDetailScreen';
import QueueScreen from './src/screens/QueueScreen';
import FavoritesScreen from './src/screens/FavoritesScreen';
import LibraryScreen from './src/screens/LibraryScreen';
import PlaylistsScreen from './src/screens/PlaylistsScreen';
import PlaylistDetailScreen from './src/screens/PlaylistDetailScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import DownloadsScreen from './src/screens/DownloadsScreen';
import BrowseScreen from './src/screens/BrowseScreen';
import ArtistRadioScreen from './src/screens/ArtistRadioScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import SplashVideoScreen from './src/screens/SplashVideoScreen';
import SignInScreen from './src/screens/SignInScreen';
import SignUpScreen from './src/screens/SignUpScreen';
import MiniPlayer from './src/components/MiniPlayer';

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!;

if (!publishableKey) {
  throw new Error('Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in .env');
}

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// ─── Home Stack ───
function HomeStack() {
  const { colors } = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Stack.Screen
        name="HomeMain"
        component={HomeScreen}
        options={{
          headerTitle: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Image
                source={require('./assets/sargam-logo.png')}
                style={{ width: 36, height: 36, borderRadius: 18 }}
                resizeMode="contain"
              />
              <Text style={{ color: colors.text, fontSize: 22, fontWeight: '800' }}>Sargam</Text>
            </View>
          ),
        }}
      />
      <Stack.Screen name="Search" component={SearchScreen} options={{ title: 'Search', headerShown: false }} />
      <Stack.Screen name="Browse" component={BrowseScreen} options={{ title: 'Browse', headerShown: false }} />
      <Stack.Screen
        name="ArtistDetail"
        component={ArtistDetailScreen}
        options={({ route }: any) => ({ title: route.params?.artistName || 'Artist' })}
      />
      <Stack.Screen
        name="AlbumDetail"
        component={AlbumDetailScreen}
        options={({ route }: any) => ({ title: route.params?.albumName || 'Album' })}
      />
      <Stack.Screen
        name="ArtistRadio"
        component={ArtistRadioScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}

// ─── Library Stack ───
function LibraryStack() {
  const { colors } = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Stack.Screen name="LibraryMain" component={LibraryScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Search" component={SearchScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="PlaylistDetail"
        component={PlaylistDetailScreen}
        options={({ route }: any) => ({ title: route.params?.playlistName || 'Playlist' })}
      />
      <Stack.Screen
        name="AlbumDetail"
        component={AlbumDetailScreen}
        options={({ route }: any) => ({ title: route.params?.albumName || 'Album' })}
      />
    </Stack.Navigator>
  );
}

// ─── Playlists Stack ───
function PlaylistsStack() {
  const { colors } = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Stack.Screen name="PlaylistsMain" component={PlaylistsScreen} options={{ title: 'Playlists' }} />
      <Stack.Screen
        name="PlaylistDetail"
        component={PlaylistDetailScreen}
        options={({ route }: any) => ({ title: route.params?.playlistName || 'Playlist' })}
      />
    </Stack.Navigator>
  );
}

// ─── Settings Stack ───
function SettingsStack() {
  const { colors } = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Stack.Screen name="SettingsMain" component={SettingsScreen} options={{ title: 'Settings' }} />
      <Stack.Screen name="Downloads" component={DownloadsScreen} options={{ title: 'Downloads' }} />
    </Stack.Navigator>
  );
}

// ─── Profile Stack ───
function ProfileStack() {
  const { colors } = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Stack.Screen name="ProfileMain" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Stack.Navigator>
  );
}

// ─── Bottom Tabs with MiniPlayer above Tab Bar ───
function BottomTabs() {
  const { colors, isDark } = useTheme();
  const currentSong = usePlayerStore((s) => s.currentSong);

  return (
    <Tab.Navigator
      tabBar={(props) => (
        <View>
          {currentSong && (
            <MiniPlayer
              onPress={() => {
                (props.navigation as any).getParent()?.navigate('Player');
              }}
            />
          )}
          <BottomTabBar {...props} />
        </View>
      )}
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopColor: isDark ? '#333' : '#EEE',
          borderTopWidth: 1,
        },
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarIcon: ({ color, size }) => {
          let iconName: any;
          if (route.name === 'Home') iconName = 'home';
          else if (route.name === 'Library') iconName = 'library';
          else if (route.name === 'Playlists') iconName = 'albums';
          else if (route.name === 'Profile') iconName = 'person';
          else if (route.name === 'Settings') iconName = 'settings';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeStack} />
      <Tab.Screen name="Library" component={LibraryStack} />
      <Tab.Screen name="Playlists" component={PlaylistsStack} />
      <Tab.Screen name="Profile" component={ProfileStack} />
      <Tab.Screen name="Settings" component={SettingsStack} />
    </Tab.Navigator>
  );
}

// ─── Root Navigator (auth-aware, includes PlayerScreen as modal + QueueScreen) ───
const RootStack = createNativeStackNavigator();

function RootNavigator() {
  const { colors } = useTheme();
  const { isSignedIn, isLoaded } = useAuth();
  const [splashDone, setSplashDone] = useState(false);
  const onboardingDone = usePlayerStore((s) => s.onboardingDone);
  const completeOnboarding = usePlayerStore((s) => s.completeOnboarding);

  // ─── Splash screen phase ───
  if (!splashDone) {
    return (
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        <RootStack.Screen name="Splash" options={{ animation: 'none' }}>
          {() => <SplashVideoScreen onFinish={() => setSplashDone(true)} />}
        </RootStack.Screen>
      </RootStack.Navigator>
    );
  }

  // ─── Loading Clerk ───
  if (!isLoaded) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  // ─── Auth-conditional screens ───
  return (
    <View style={{ flex: 1 }}>
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        {isSignedIn ? (
          onboardingDone ? (
            <>
              <RootStack.Screen name="MainTabs" component={BottomTabs} />
              <RootStack.Screen
                name="Player"
                component={PlayerScreen}
                options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
              />
              <RootStack.Screen
                name="Queue"
                component={QueueScreen}
                options={{
                  presentation: 'modal',
                  animation: 'slide_from_bottom',
                  headerShown: true,
                  title: 'Queue',
                  headerStyle: { backgroundColor: colors.background },
                  headerTintColor: colors.text,
                }}
              />
            </>
          ) : (
            <RootStack.Screen name="Onboarding">
              {() => <OnboardingScreen onFinish={completeOnboarding} />}
            </RootStack.Screen>
          )
        ) : (
          <>
            <RootStack.Screen
              name="SignIn"
              component={SignInScreen}
              options={{ animationTypeForReplace: 'pop' }}
            />
            <RootStack.Screen name="SignUp" component={SignUpScreen} />
          </>
        )}
      </RootStack.Navigator>
    </View>
  );
}

// ─── App with MiniPlayer ───
function AppContent() {
  const { colors, isDark } = useTheme();
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const navigationRef = useRef<any>(null);

  // Set up playback status listener
  useEffect(() => {
    onPlaybackStatusUpdate((status) => {
      const store = usePlayerStore.getState();
      store.setPosition(status.positionSeconds);
      store.setDuration(status.durationSeconds);
      store.setIsBuffering(status.isBuffering);

      if (status.didJustFinish) {
        store.next();
        const next = usePlayerStore.getState().currentSong;
        if (next?.downloadUrl) {
          loadAndPlay(next.downloadUrl).then(() => {
            usePlayerStore.getState().play();
          });
        }
      }
    });
  }, []);

  // Sync play/pause with audio player (only for resume/pause of SAME song, not during transitions)
  const lastSongIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!currentSong) return;
    // If song changed, skip — loadAndPlay handles play for new songs
    if (lastSongIdRef.current !== currentSong.id) {
      lastSongIdRef.current = currentSong.id;
      return;
    }
    if (isPlaying) playSound();
    else pauseSound();
  }, [isPlaying, currentSong?.id]);

  const navTheme = isDark
    ? {
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          background: colors.background,
          card: colors.card,
          text: colors.text,
          primary: Colors.primary,
        },
      }
    : {
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          background: colors.background,
          card: colors.card,
          text: colors.text,
          primary: Colors.primary,
        },
      };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <NavigationContainer theme={navTheme} ref={navigationRef}>
        <RootNavigator />
      </NavigationContainer>
    </View>
  );
}

export default function App() {
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <ClerkLoaded>
        <SafeAreaProvider>
          <ThemeProvider>
            <AppContent />
          </ThemeProvider>
        </SafeAreaProvider>
      </ClerkLoaded>
    </ClerkProvider>
  );
}
