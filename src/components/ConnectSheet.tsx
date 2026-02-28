import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Linking,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BottomSheet from './BottomSheet';
import { useTheme } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';

interface ConnectSheetProps {
  visible: boolean;
  onClose: () => void;
}

interface AudioDevice {
  id: string;
  name: string;
  type: 'phone' | 'bluetooth' | 'wired';
  icon: keyof typeof Ionicons.glyphMap;
  isActive: boolean;
}

export default function ConnectSheet({ visible, onClose }: ConnectSheetProps) {
  const { colors, isDark } = useTheme();
  const [scanning, setScanning] = useState(false);
  const [devices, setDevices] = useState<AudioDevice[]>([
    {
      id: 'this-phone',
      name: 'This phone',
      type: 'phone',
      icon: 'phone-portrait-outline',
      isActive: true,
    },
  ]);

  // Simulated scan for nearby devices when sheet opens
  useEffect(() => {
    if (visible) {
      setScanning(true);
      // In production this would use @react-native-community/bluetooth or similar
      // For now we show the scanning state briefly then show "no devices"
      const timer = setTimeout(() => setScanning(false), 2500);
      return () => clearTimeout(timer);
    }
  }, [visible]);

  const handleDevicePress = (device: AudioDevice) => {
    // Set all devices inactive, activate the tapped one
    setDevices((prev) =>
      prev.map((d) => ({ ...d, isActive: d.id === device.id })),
    );
  };

  const handleFindBluetooth = () => {
    if (Platform.OS === 'android') {
      Linking.sendIntent?.('android.settings.BLUETOOTH_SETTINGS').catch(() => {
        Linking.openSettings();
      });
    } else if (Platform.OS === 'ios') {
      // iOS doesn't allow direct BT settings, open general settings
      Linking.openURL('App-Prefs:Bluetooth').catch(() => {
        Linking.openSettings();
      });
    } else {
      Alert.alert('Bluetooth', 'Open your device Bluetooth settings to connect a device.');
    }
  };

  const activeDevice = devices.find((d) => d.isActive);

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Connect</Text>
      </View>

      {/* Current device */}
      <View style={[styles.currentCard, { backgroundColor: isDark ? '#1A1A1A' : '#F5F5F5' }]}>  
        <View style={styles.currentRow}>
          <View style={[styles.deviceIconBg, { backgroundColor: Colors.primary + '20' }]}>  
            <Ionicons
              name={activeDevice?.icon || 'phone-portrait-outline'}
              size={24}
              color={Colors.primary}
            />
          </View>
          <View style={styles.currentInfo}>
            <Text style={[styles.currentName, { color: Colors.primary }]}>
              {activeDevice?.name || 'This phone'}
            </Text>
            <Text style={[styles.currentSub, { color: colors.textSecondary }]}>
              {activeDevice?.type === 'bluetooth' ? 'Bluetooth audio' : 'Normal'}
            </Text>
          </View>
          {activeDevice?.isActive && (
            <View style={styles.activeDot}>
              <Ionicons name="volume-high" size={18} color={Colors.primary} />
            </View>
          )}
        </View>
      </View>

      {/* Nearby devices section */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          Select a device
        </Text>

        {/* Other devices */}
        {devices
          .filter((d) => !d.isActive)
          .map((device) => (
            <TouchableOpacity
              key={device.id}
              style={styles.deviceRow}
              onPress={() => handleDevicePress(device)}
              activeOpacity={0.7}
            >
              <View style={[styles.deviceIconSmall, { backgroundColor: isDark ? '#2A2A2A' : '#E5E5E5' }]}>  
                <Ionicons name={device.icon} size={20} color={colors.text} />
              </View>
              <View style={styles.deviceInfo}>
                <Text style={[styles.deviceName, { color: colors.text }]}>{device.name}</Text>
                <Text style={[styles.deviceType, { color: colors.textSecondary }]}>
                  {device.type === 'bluetooth' ? 'Bluetooth' : device.type === 'wired' ? 'Wired' : 'Speaker'}
                </Text>
              </View>
            </TouchableOpacity>
          ))}

        {scanning ? (
          <View style={styles.scanningRow}>
            <ActivityIndicator size="small" color={Colors.primary} />
            <Text style={[styles.scanningText, { color: colors.textSecondary }]}>
              Looking for devices on your network...
            </Text>
          </View>
        ) : (
          devices.filter((d) => !d.isActive).length === 0 && (
            <Text style={[styles.noDevices, { color: colors.textSecondary }]}>
              No devices found on this network
            </Text>
          )
        )}
      </View>

      {/* Bottom actions */}
      <View style={[styles.actionsRow, { borderTopColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: isDark ? '#1A1A1A' : '#F0F0F0' }]}
          onPress={() => {
            Alert.alert('Start a Jam', 'Invite friends nearby to listen together! This feature will be available soon.');
          }}
          activeOpacity={0.7}
        >
          <View style={[styles.actionIconBg, { backgroundColor: isDark ? '#2A2A2A' : '#E0E0E0' }]}>
            <Ionicons name="people-outline" size={22} color={colors.text} />
          </View>
          <Text style={[styles.actionLabel, { color: colors.text }]}>Start a Jam</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: isDark ? '#1A1A1A' : '#F0F0F0' }]}
          onPress={handleFindBluetooth}
          activeOpacity={0.7}
        >
          <View style={[styles.actionIconBg, { backgroundColor: isDark ? '#2A2A2A' : '#E0E0E0' }]}>
            <Ionicons name="bluetooth" size={22} color={colors.text} />
          </View>
          <Text style={[styles.actionLabel, { color: colors.text }]}>Find Bluetooth devices</Text>
        </TouchableOpacity>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    paddingBottom: Spacing.lg,
  },
  title: {
    fontSize: FontSize.xl,
    fontWeight: '700',
  },

  currentCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  currentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deviceIconBg: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  currentInfo: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  currentName: {
    fontSize: FontSize.md,
    fontWeight: '700',
  },
  currentSub: {
    fontSize: FontSize.sm,
    marginTop: 2,
  },
  activeDot: {
    marginLeft: Spacing.sm,
  },

  section: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.md,
  },

  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  deviceIconSmall: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deviceInfo: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  deviceName: {
    fontSize: FontSize.md,
    fontWeight: '600',
  },
  deviceType: {
    fontSize: FontSize.xs,
    marginTop: 2,
  },

  scanningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  scanningText: {
    fontSize: FontSize.sm,
  },
  noDevices: {
    fontSize: FontSize.sm,
    paddingVertical: Spacing.sm,
  },

  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    borderTopWidth: 1,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  actionBtn: {
    flex: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  actionIconBg: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionLabel: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    textAlign: 'center',
  },
});
