import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Image,
  Modal,
  Linking,
} from 'react-native';
import { router } from 'expo-router';
import { useDispatch, useSelector } from 'react-redux';
import { signIn, signUp } from '@/src/store/slices/authSlice';
import { AppDispatch, RootState } from '@/src/store';
import { supabase } from '@/src/services/supabase';
import { FormInput } from '@/src/components/FormInput';
import { Button } from '@/src/components/Button';
import { COLORS, SPACING, TYPOGRAPHY, STATES } from '@/src/constants/theme';
import Toast from 'react-native-toast-message';

export default function AuthScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const { loading } = useSelector((state: RootState) => state.auth);

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [accountType, setAccountType] = useState<'user' | 'staff'>('user');
  const [state, setState] = useState('Lagos');
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const handleAuth = async () => {
    try {
      if (isSignUp) {
        // Set role based on account type selection
        const role = accountType === 'staff' ? 'pending_staff' : 'public';
        // Only pass state for staff accounts
        const userState = accountType === 'staff' ? state : '';
        const result = await dispatch(signUp({ email, password, fullName, role, state: userState })).unwrap();
        if (!result) {
          setIsSignUp(false);
          Toast.show({ type: 'info', text1: 'Check your email to confirm your account' });
          return;
        }
        Toast.show({
          type: 'success',
          text1: 'Account Created',
          text2: accountType === 'staff'
            ? 'Your staff account is pending admin approval'
            : 'Welcome to ISMPH Media Tracker',
        });
      } else {
        await dispatch(signIn({ email, password })).unwrap();
        Toast.show({
          type: 'success',
          text1: 'Welcome Back',
          text2: 'Successfully signed in',
        });
      }
      setTimeout(() => {
        router.replace('/(tabs)');
      }, 300);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Please try again';
      Toast.show({
        type: 'error',
        text1: 'Authentication Error',
        text2: errorMessage,
      });
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Email Required',
        text2: 'Please enter your email address',
      });
      return;
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: Platform.OS === 'web' ? window.location.origin + '/auth/reset-password' : 'ismph://auth/reset-password',
      });

      if (error) throw error;

      Toast.show({
        type: 'success',
        text1: 'Reset Email Sent',
        text2: 'Check your email for password reset instructions',
      });
      setShowForgotPassword(false);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Please try again';
      Toast.show({
        type: 'error',
        text1: 'Reset Failed',
        text2: errorMessage,
      });
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Image
            source={require('@/assets/images/ismph_logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>ISMPH Media Tracker</Text>
          <Text style={styles.subtitle}>
            International Society of Media in Public Health
          </Text>
        </View>

        <View style={styles.form}>
          <FormInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            required
          />

          <FormInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            showPasswordToggle
            required
          />

          {!isSignUp && (
            <TouchableOpacity onPress={() => setShowForgotPassword(true)} style={styles.forgotPassword}>
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>
          )}

          {isSignUp && (
            <>
              <FormInput
                label="Full Name"
                value={fullName}
                onChangeText={setFullName}
                required
              />

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Account Type</Text>
                <View style={styles.roleButtons}>
                  <TouchableOpacity
                    style={[styles.accountTypeButton, accountType === 'user' && styles.roleButtonActive]}
                    onPress={() => setAccountType('user')}
                  >
                    <Text style={[styles.roleText, accountType === 'user' && styles.roleTextActive]}>
                      User
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.accountTypeButton, accountType === 'staff' && styles.roleButtonActive]}
                    onPress={() => setAccountType('staff')}
                  >
                    <Text style={[styles.roleText, accountType === 'staff' && styles.roleTextActive]}>
                      Staff
                    </Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.accountTypeHint}>
                  {accountType === 'staff'
                    ? 'Staff accounts require admin approval before accessing staff features.'
                    : 'Register as a regular user to access public features.'}
                </Text>
              </View>

              {accountType === 'staff' && (
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Location (State)</Text>
                  <View style={styles.roleButtons}>
                    {STATES.map((s: string) => (
                      <TouchableOpacity
                        key={s}
                        style={[styles.stateButton, state === s && styles.roleButtonActive]}
                        onPress={() => setState(s)}
                      >
                        <Text style={[styles.roleText, state === s && styles.roleTextActive]}>
                          {s}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            </>
          )}

          <Button
            title={isSignUp ? 'Sign Up' : 'Sign In'}
            onPress={handleAuth}
            loading={loading}
            style={styles.submitButton}
          />

          <TouchableOpacity onPress={() => setIsSignUp(!isSignUp)}>
            <Text style={styles.switchText}>
              {isSignUp
                ? 'Already have an account? Sign In'
                : "Don't have an account? Sign Up"}
            </Text>
          </TouchableOpacity>

          <View style={styles.supportBox}>
            <Text style={styles.supportTitle}>Need help?</Text>
            <Text style={styles.supportText}>Contact ISMPH Support</Text>
            <View style={styles.supportLinks}>
              <TouchableOpacity onPress={() => Linking.openURL('mailto:info@ismph.org')}>
                <Text style={styles.supportLink}>info@ismph.org</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => Linking.openURL('tel:+2348039627357')}>
                <Text style={styles.supportLink}>+234 803 962 7357</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity onPress={() => router.push('/settings/contact')}>
              <Text style={styles.supportPageLink}>Open Contact & Support page</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <Modal visible={showForgotPassword} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Reset Password</Text>
            <Text style={styles.modalSubtitle}>
              Enter your email address and we'll send you a link to reset your password.
            </Text>

            <FormInput
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="your.email@example.com"
              required
            />

            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                onPress={() => setShowForgotPassword(false)}
                variant="outline"
                style={{ flex: 1, marginRight: SPACING.sm }}
              />
              <Button
                title="Send Reset Link"
                onPress={handleForgotPassword}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: SPACING.md,
  },
  title: {
    ...TYPOGRAPHY.h1,
    color: COLORS.white,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  subtitle: {
    ...TYPOGRAPHY.body2,
    color: COLORS.white,
    textAlign: 'center',
    opacity: 0.9,
  },
  form: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: SPACING.lg,
  },
  inputGroup: {
    marginBottom: SPACING.md,
  },
  label: {
    ...TYPOGRAPHY.body2,
    color: COLORS.text,
    marginBottom: SPACING.xs,
    fontWeight: '600',
  },
  roleButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  roleButton: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  stateButton: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  accountTypeButton: {
    flex: 1,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  accountTypeHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
    fontStyle: 'italic',
  },
  roleButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  roleText: {
    ...TYPOGRAPHY.body2,
    color: COLORS.text,
  },
  roleTextActive: {
    color: COLORS.white,
  },
  submitButton: {
    marginTop: SPACING.md,
  },
  switchText: {
    ...TYPOGRAPHY.body2,
    color: COLORS.primary,
    textAlign: 'center',
    marginTop: SPACING.md,
  },
  supportBox: {
    marginTop: SPACING.xl,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.white + '40',
    alignItems: 'center',
  },
  supportTitle: { ...TYPOGRAPHY.body2, color: COLORS.white, fontWeight: '700' },
  supportText: { ...TYPOGRAPHY.caption, color: COLORS.white + 'CC', marginTop: 2 },
  supportLinks: { flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.sm },
  supportLink: { ...TYPOGRAPHY.caption, color: COLORS.accent, textDecorationLine: 'underline' },
  supportPageLink: { ...TYPOGRAPHY.caption, color: COLORS.white, marginTop: SPACING.sm, textDecorationLine: 'underline' },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginTop: SPACING.xs,
    marginBottom: SPACING.md,
  },
  forgotPasswordText: {
    ...TYPOGRAPHY.body2,
    color: COLORS.primary,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: SPACING.lg,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  modalSubtitle: {
    ...TYPOGRAPHY.body2,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  modalActions: {
    flexDirection: 'row',
    marginTop: SPACING.lg,
  },
});
