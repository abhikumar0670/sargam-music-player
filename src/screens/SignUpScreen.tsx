import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { useSignUp, useOAuth } from '@clerk/clerk-expo';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { useTheme } from '../contexts/ThemeContext';
import { Colors, Spacing, FontSize, BorderRadius } from '../constants/theme';
import { Ionicons } from '@expo/vector-icons';

WebBrowser.maybeCompleteAuthSession();

export default function SignUpScreen({ navigation }: any) {
  const { signUp, setActive, isLoaded } = useSignUp();
  const { startOAuthFlow } = useOAuth({ strategy: 'oauth_google' });
  const { colors } = useTheme();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [emailAddress, setEmailAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pendingVerification, setPendingVerification] = useState(false);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);

  // ─── Google Sign-Up ───
  const onGooglePress = async () => {
    try {
      setGoogleLoading(true);
      const { createdSessionId, setActive: setActiveSession } = await startOAuthFlow({
        redirectUrl: Linking.createURL('/', { scheme: 'sargam' }),
      });
      if (createdSessionId && setActiveSession) {
        await setActiveSession({ session: createdSessionId });
      }
    } catch (err: any) {
      console.error('Google OAuth error:', err);
      Alert.alert('Error', 'Google sign-up failed. Please try again.');
    } finally {
      setGoogleLoading(false);
    }
  };

  // ─── Helper: try to finish sign-up after verification ───
  const tryComplete = async () => {
    if (!signUp) return;

    // If already complete
    if (signUp.status === 'complete' && signUp.createdSessionId) {
      await setActive({ session: signUp.createdSessionId });
      return;
    }

    // If there's a session even though status isn't 'complete'
    if (signUp.createdSessionId) {
      await setActive({ session: signUp.createdSessionId });
      return;
    }

    // If still missing requirements, try updating with username
    if (signUp.status === 'missing_requirements') {
      const missing = signUp.missingFields || [];
      console.log('Missing fields:', missing);

      // Supply username if missing
      if (missing.includes('username') && username.trim()) {
        const updated = await signUp.update({ username: username.trim() });
        if (updated.status === 'complete' && updated.createdSessionId) {
          await setActive({ session: updated.createdSessionId });
          return;
        }
        if (updated.createdSessionId) {
          await setActive({ session: updated.createdSessionId });
          return;
        }
      }

      // If phone_number is the blocker, inform user to change Clerk settings
      if (missing.includes('phone_number')) {
        Alert.alert(
          'Clerk Setup Required',
          'Your Clerk dashboard requires phone number but Indian numbers are not supported.\n\n' +
            'Go to Clerk Dashboard → User & Authentication → Contact information → ' +
            'Turn OFF Phone Number (or set it to optional).\n\n' +
            'Then try signing up again.',
          [{ text: 'OK', onPress: () => setPendingVerification(false) }],
        );
        return;
      }

      Alert.alert('Error', 'Sign-up incomplete. Please try again.');
      setPendingVerification(false);
    }
  };

  // ─── Step 1: Create sign-up ───
  const onSignUpPress = async () => {
    if (!isLoaded) return;

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters.');
      return;
    }
    if (!username.trim()) {
      Alert.alert('Error', 'Username is required.');
      return;
    }

    setLoading(true);
    try {
      await signUp.create({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        username: username.trim(),
        emailAddress: emailAddress.trim(),
        password,
      });

      // Check if email verification is needed
      if (signUp.status === 'missing_requirements' || signUp.status !== 'complete') {
        // Prepare email verification
        await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
        setPendingVerification(true);
      } else if (signUp.status === 'complete' && signUp.createdSessionId) {
        // No verification needed — directly activate
        await setActive({ session: signUp.createdSessionId });
      }
    } catch (err: any) {
      const msg =
        err?.errors?.[0]?.longMessage ||
        err?.errors?.[0]?.message ||
        'Sign-up failed. Please try again.';
      Alert.alert('Sign Up Error', msg);
    }
    setLoading(false);
  };

  // ─── Step 2: Verify email OTP ───
  const onVerifyPress = async () => {
    if (!isLoaded) return;
    setLoading(true);
    try {
      const result = await signUp.attemptEmailAddressVerification({ code });

      if (result.status === 'complete' && result.createdSessionId) {
        await setActive({ session: result.createdSessionId });
      } else if (result.createdSessionId) {
        await setActive({ session: result.createdSessionId });
      } else {
        // Try to complete (handles missing_requirements)
        await tryComplete();
      }
    } catch (err: any) {
      const msg =
        err?.errors?.[0]?.longMessage ||
        err?.errors?.[0]?.message ||
        'Verification failed. Please check the code and try again.';
      Alert.alert('Verification Error', msg);
    }
    setLoading(false);
  };

  const isFormValid =
    firstName.trim() && username.trim() && emailAddress.trim() && password && confirmPassword;

  // ═══════════════════════════════════════════
  //  Verification screen
  // ═══════════════════════════════════════════
  if (pendingVerification) {
    return (
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: colors.background }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.logoSection}>
            <View style={styles.verifyIcon}>
              <Ionicons name="mail-open-outline" size={48} color={Colors.primary} />
            </View>
          </View>

          <Text style={[styles.title, { color: colors.text }]}>Verify Email</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            We sent a 6-digit code to{'\n'}
            <Text style={{ fontWeight: '600', color: colors.text }}>{emailAddress}</Text>
          </Text>

          <View
            style={[
              styles.inputContainer,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Ionicons name="keypad-outline" size={20} color={colors.textSecondary} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="Enter 6-digit code"
              placeholderTextColor={colors.textSecondary}
              value={code}
              onChangeText={setCode}
              keyboardType="number-pad"
              maxLength={6}
              autoFocus
            />
          </View>

          <TouchableOpacity
            style={[styles.button, (!code || loading) && styles.buttonDisabled]}
            onPress={onVerifyPress}
            disabled={!code || loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.buttonText}>Verify & Continue</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.resendRow}
            onPress={async () => {
              try {
                await signUp?.prepareEmailAddressVerification({ strategy: 'email_code' });
                Alert.alert('Code Sent', 'A new verification code has been sent.');
              } catch {
                Alert.alert('Error', 'Could not resend code.');
              }
            }}
          >
            <Text style={[styles.linkText, { color: colors.textSecondary }]}>
              Didn't receive the code?{' '}
            </Text>
            <Text style={[styles.linkAction, { color: Colors.primary }]}>Resend</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // ═══════════════════════════════════════════
  //  Sign-up form
  // ═══════════════════════════════════════════
  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.logoSection}>
          <Image
            source={require('../../assets/sargam-logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={[styles.appName, { color: colors.text }]}>Sargam</Text>
          <Text style={[styles.tagline, { color: colors.textSecondary }]}>
            Suno Apni Pasand Ka Music
          </Text>
        </View>

        <Text style={[styles.title, { color: colors.text }]}>Create Account</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Sign up to get started
        </Text>

        {/* Google */}
        <TouchableOpacity
          style={[styles.googleButton, { borderColor: colors.border }]}
          onPress={onGooglePress}
          disabled={googleLoading}
          activeOpacity={0.7}
        >
          {googleLoading ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <>
              <Image
                source={{ uri: 'https://developers.google.com/identity/images/g-logo.png' }}
                style={styles.googleIcon}
              />
              <Text style={[styles.googleText, { color: colors.text }]}>Continue with Google</Text>
            </>
          )}
        </TouchableOpacity>

        <View style={styles.dividerRow}>
          <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          <Text style={[styles.dividerText, { color: colors.textSecondary }]}>or</Text>
          <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
        </View>

        {/* Name row */}
        <View style={styles.nameRow}>
          <View
            style={[
              styles.inputContainer,
              styles.nameInput,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Ionicons name="person-outline" size={20} color={colors.textSecondary} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="First name"
              placeholderTextColor={colors.textSecondary}
              value={firstName}
              onChangeText={setFirstName}
            />
          </View>
          <View
            style={[
              styles.inputContainer,
              styles.nameInput,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="Last name"
              placeholderTextColor={colors.textSecondary}
              value={lastName}
              onChangeText={setLastName}
            />
          </View>
        </View>

        {/* Username */}
        <View
          style={[styles.inputContainer, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <Ionicons name="at-outline" size={20} color={colors.textSecondary} />
          <TextInput
            style={[styles.input, { color: colors.text }]}
            placeholder="Username"
            placeholderTextColor={colors.textSecondary}
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
          />
        </View>

        {/* Email */}
        <View
          style={[styles.inputContainer, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <Ionicons name="mail-outline" size={20} color={colors.textSecondary} />
          <TextInput
            style={[styles.input, { color: colors.text }]}
            placeholder="Email address"
            placeholderTextColor={colors.textSecondary}
            value={emailAddress}
            onChangeText={setEmailAddress}
            autoCapitalize="none"
            keyboardType="email-address"
          />
        </View>

        {/* Password */}
        <View
          style={[styles.inputContainer, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <Ionicons name="lock-closed-outline" size={20} color={colors.textSecondary} />
          <TextInput
            style={[styles.input, { color: colors.text }]}
            placeholder="Password"
            placeholderTextColor={colors.textSecondary}
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
          />
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        {/* Confirm Password */}
        <View
          style={[styles.inputContainer, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <Ionicons name="shield-checkmark-outline" size={20} color={colors.textSecondary} />
          <TextInput
            style={[styles.input, { color: colors.text }]}
            placeholder="Confirm password"
            placeholderTextColor={colors.textSecondary}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={!showConfirmPassword}
          />
          <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
            <Ionicons
              name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.button, (!isFormValid || loading) && styles.buttonDisabled]}
          onPress={onSignUpPress}
          disabled={!isFormValid || loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.buttonText}>Sign Up</Text>
          )}
        </TouchableOpacity>

        <View style={styles.linkRow}>
          <Text style={[styles.linkText, { color: colors.textSecondary }]}>
            Already have an account?{' '}
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('SignIn')}>
            <Text style={[styles.linkAction, { color: Colors.primary }]}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingBottom: 40,
  },
  logoSection: { alignItems: 'center', marginBottom: Spacing.lg },
  logo: { width: 72, height: 72, borderRadius: 36, marginBottom: Spacing.xs },
  appName: { fontSize: 26, fontWeight: '800' },
  tagline: { fontSize: FontSize.sm, marginTop: 2 },
  verifyIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: { fontSize: FontSize.xxl, fontWeight: '700', marginBottom: 4 },
  subtitle: { fontSize: FontSize.md, marginBottom: Spacing.lg, lineHeight: 22 },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingVertical: 13,
    gap: 10,
  },
  googleIcon: { width: 20, height: 20 },
  googleText: { fontSize: FontSize.md, fontWeight: '600' },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing.lg,
    gap: Spacing.sm,
  },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth },
  dividerText: { fontSize: FontSize.sm },
  nameRow: { flexDirection: 'row', gap: Spacing.sm },
  nameInput: { flex: 1 },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Platform.OS === 'ios' ? 14 : 4,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: FontSize.md,
    paddingVertical: Platform.OS === 'ios' ? 0 : 10,
  },
  button: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#FFF', fontSize: FontSize.md, fontWeight: '700' },
  linkRow: { flexDirection: 'row', justifyContent: 'center', marginTop: Spacing.lg },
  resendRow: { flexDirection: 'row', justifyContent: 'center', marginTop: Spacing.xl },
  linkText: { fontSize: FontSize.md },
  linkAction: { fontSize: FontSize.md, fontWeight: '700' },
});
