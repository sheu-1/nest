import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../src/context/AuthContext';
import { useRouter, useFocusEffect } from 'expo-router';
import { Text } from '../../src/components/ui/Typography';
import { RADIUS, SPACING } from '../../src/constants/theme';
import { useTheme } from '../../src/hooks/useTheme';
import { Button } from '../../src/components/ui/Button';
import { useToast } from '../../src/context/ToastContext';
import { storage } from '../../src/utils/storage';
import { supabase } from '../../src/lib/supabase';

const NOTIFICATIONS_KEY = '@nest_pref_notifications';
const SHOW_PHONE_KEY = '@nest_pref_show_phone';

// ─── Change Password Modal ───────────────────────────────────
function ChangePasswordModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const { showToast } = useToast();

  const handleChange = async () => {
    if (!newPassword || !confirmPassword) {
      Alert.alert('Missing Fields', 'Please fill in all fields.'); return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Too Short', 'Password must be at least 6 characters.'); return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'New passwords do not match.'); return;
    }
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      showToast('Password changed successfully!', 'success');
      setNewPassword('');
      setConfirmPassword('');
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err.message ?? 'Failed to change password.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setNewPassword('');
    setConfirmPassword('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <View style={cpModal.overlay}>
        <View style={[cpModal.sheet, { backgroundColor: colors.surface }]}>
          <View style={cpModal.header}>
            <Text variant="h2" bold color={colors.text}>Change Password</Text>
            <TouchableOpacity onPress={handleClose} style={[cpModal.closeBtn, { backgroundColor: colors.surfaceAlt }]}>
              <Ionicons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          <Text variant="small" bold color={colors.mutedText} style={cpModal.label}>New Password</Text>
          <View style={[cpModal.inputRow, { backgroundColor: colors.surfaceAlt, borderColor: colors.hairline }]}>
            <Ionicons name="lock-closed-outline" size={20} color={colors.mutedText} />
            <TextInput
              style={[cpModal.input, { color: colors.text }]}
              placeholder="Minimum 6 characters"
              placeholderTextColor={colors.mutedText}
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry={!showNew}
              autoFocus
            />
            <TouchableOpacity onPress={() => setShowNew(v => !v)}>
              <Ionicons name={showNew ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.mutedText} />
            </TouchableOpacity>
          </View>

          <Text variant="small" bold color={colors.mutedText} style={[cpModal.label, { marginTop: SPACING.md }]}>Confirm New Password</Text>
          <View style={[cpModal.inputRow, { backgroundColor: colors.surfaceAlt, borderColor: colors.hairline }]}>
            <Ionicons name="lock-closed-outline" size={20} color={colors.mutedText} />
            <TextInput
              style={[cpModal.input, { color: colors.text }]}
              placeholder="Repeat new password"
              placeholderTextColor={colors.mutedText}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showCurrent}
            />
            <TouchableOpacity onPress={() => setShowCurrent(v => !v)}>
              <Ionicons name={showCurrent ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.mutedText} />
            </TouchableOpacity>
          </View>

          <Button
            label={isLoading ? 'Saving...' : 'Update Password'}
            onPress={handleChange}
            loading={isLoading}
            size="lg"
            style={{ width: '100%', marginTop: SPACING.xl, backgroundColor: colors.accent }}
          />
        </View>
      </View>
    </Modal>
  );
}

const cpModal = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: SPACING.xl,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  closeBtn: { padding: SPACING.xs, borderRadius: RADIUS.full },
  label: { marginBottom: SPACING.xs },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 52,
  },
  input: { flex: 1, marginLeft: SPACING.sm, fontSize: 16 },
});

export default function ProfileScreen() {
  const { user, signOut, role, switchRole } = useAuth();
  const router = useRouter();
  const { showToast } = useToast();
  const { colors, isDark, setMode } = useTheme();

  const [followersCount, setFollowersCount] = useState(0);
  const [notifications, setNotifications] = useState(true);
  const [showPhone, setShowPhone] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  const loadFollowers = useCallback(async () => {
    if (!user) {
      setFollowersCount(0);
      return;
    }
    try {
      const { count, error } = await supabase
        .from('landlord_followers')
        .select('id', { count: 'exact', head: true })
        .eq('landlord_id', user.id);
      if (!error && count !== null) {
        setFollowersCount(count);
      }
    } catch {
      // ignore non-fatal count fetch errors
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadFollowers();
    }, [loadFollowers])
  );

  useEffect(() => {
    AsyncStorage.getItem(NOTIFICATIONS_KEY).then(val => {
      if (val !== null) setNotifications(val === 'true');
    });
    AsyncStorage.getItem(SHOW_PHONE_KEY).then(val => {
      if (val !== null) setShowPhone(val === 'true');
    });
  }, []);

  const handleToggleNotifications = async (val: boolean) => {
    setNotifications(val);
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, String(val));
    showToast(val ? 'Notifications enabled' : 'Notifications disabled', 'info');
  };

  const handleToggleShowPhone = async (val: boolean) => {
    setShowPhone(val);
    await AsyncStorage.setItem(SHOW_PHONE_KEY, String(val));
    showToast(val ? 'Phone number will be visible to inquirers' : 'Phone number hidden', 'info');
  };

  const isLandlord = role === 'landlord';

  if (!user) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <Text variant="h1" bold color={colors.text}>Profile</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl, paddingBottom: 120 }}>
          <Ionicons name="person-circle-outline" size={80} color={colors.hairline} />
          <Text variant="h3" color={colors.text} style={{ marginTop: SPACING.md }}>Sign in Required</Text>
          <Text variant="body" color={colors.mutedText} style={{ marginTop: SPACING.sm, textAlign: 'center', marginBottom: SPACING.lg }}>
            You need an account to view and manage your profile.
          </Text>
          <Button
            label="Sign In"
            onPress={() => router.push('/(auth)/sign-in')}
            size="lg"
            style={{ width: '100%', backgroundColor: colors.accent }}
          />
        </View>
      </SafeAreaView>
    );
  }

  const displayName = user?.user_metadata?.name || user?.email?.split('@')[0] || 'User';
  const initials = displayName.slice(0, 2).toUpperCase();
  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
    : 'N/A';

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      isLandlord
        ? 'You will be logged out of your Nest account.'
        : 'You will be logged out of your Nest account.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await signOut();
          },
        },
      ]
    );
  };

  const handleResetApp = () => {
    Alert.alert(
      'Reset App Data',
      'This will clear all local data. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await storage.clearAllData();
            showToast('App data reset', 'success');
            await signOut();
          },
        },
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This permanently deletes your Nest account, profile, listings, and messages. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Forever',
          style: 'destructive',
          onPress: async () => {
            setIsDeletingAccount(true);
            try {
              const { data, error } = await supabase.functions.invoke('delete-account');
              if (error) throw error;
              if (data?.error) throw new Error(data.error);
              await storage.clearAllData();
              await signOut();
              showToast('Your account has been permanently deleted.', 'success');
              router.replace('/(onboarding)/role-select');
            } catch (err: any) {
              Alert.alert('Deletion Failed', err?.message || 'Could not delete your account. Please try again.');
            } finally {
              setIsDeletingAccount(false);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text variant="h1" bold color={colors.text}>Profile</Text>
        <View style={[styles.roleTag, { backgroundColor: colors.accentLight, borderColor: colors.accentBorder }]}>
          <Ionicons
            name={isLandlord ? 'home' : 'search'}
            size={13}
            color={colors.accent}
          />
          <Text variant="small" bold style={{ color: colors.accent, marginLeft: 4 }}>
            {isLandlord ? 'Owner' : 'Home Seeker'}
          </Text>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
        {/* Avatar + Name */}
        <View style={styles.avatarSection}>
          <View style={[styles.avatarCircle, { backgroundColor: colors.accent }]}>
            <Text style={styles.initials}>{initials}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: SPACING.md }}>
            <Text variant="h2" bold color={colors.text}>{displayName}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: SPACING.sm, flexWrap: 'wrap', justifyContent: 'center' }}>
            <View style={[styles.badge, { backgroundColor: colors.accentLight, marginTop: 0 }]}>
              <Ionicons name={isLandlord ? 'home' : 'search'} size={12} color={colors.accent} />
              <Text variant="small" bold style={{ color: colors.accent, marginLeft: 4 }}>
                {isLandlord ? 'Property Owner' : 'Home Seeker'}
              </Text>
            </View>
            <View style={[styles.badge, { backgroundColor: colors.surfaceAlt, marginTop: 0 }]}>
              <Ionicons name="people-outline" size={12} color={colors.text} />
              <Text variant="small" bold style={{ color: colors.text, marginLeft: 4 }}>
                {followersCount} {followersCount === 1 ? 'Follower' : 'Followers'}
              </Text>
            </View>
          </View>
          <Text variant="small" color={colors.mutedText} style={{ marginTop: SPACING.xs }}>
            Member since {memberSince}
          </Text>
        </View>

        {/* Account Info */}
        <View style={styles.section}>
          <Text variant="h3" bold style={[styles.sectionTitle, { color: colors.mutedText }]}>Account</Text>
          <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.hairline }]}>
            <InfoRow icon="mail-outline" label="Email" value={user?.email ?? '—'} colors={colors} />
            <InfoRow icon="calendar-outline" label="Joined" value={memberSince} colors={colors} />
            <InfoRow icon="people-outline" label="Followers" value={`${followersCount}`} colors={colors} />
            <InfoRow icon={isLandlord ? 'home-outline' : 'search-outline'} label="Role" value={isLandlord ? 'Property Owner' : 'Home Seeker'} accent={colors.accent} colors={colors} />
          </View>
        </View>

        {/* Switch Role */}
        <View style={styles.section}>
          <Text variant="h3" bold style={[styles.sectionTitle, { color: colors.mutedText }]}>Role</Text>
          <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.hairline }]}>
            <View style={{ padding: SPACING.md }}>
              <Text variant="body" color={colors.text} style={{ marginBottom: SPACING.sm }}>
                You are currently signed in as <Text bold color={colors.text}>{isLandlord ? 'Property Owner' : 'Tenant'}</Text>
              </Text>
              <TouchableOpacity
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: colors.accent,
                  borderRadius: RADIUS.md,
                  paddingVertical: 14,
                  gap: 8,
                }}
                onPress={() => {
                  Alert.alert(
                    'Switch Role',
                    `Switch from ${isLandlord ? 'Property Owner' : 'Tenant'} to ${isLandlord ? 'Tenant' : 'Property Owner'}?`,
                    [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Switch',
                        onPress: async () => {
                          await switchRole();
                          showToast(`Switched to ${role === 'tenant' ? 'Property Owner' : 'Tenant'}!`, 'success');
                          if (role === 'tenant') {
                            router.replace('/(landlord-tabs)/dashboard');
                          } else {
                            router.replace('/(tenant-tabs)/browse');
                          }
                        },
                      },
                    ]
                  );
                }}
              >
                <Ionicons name="swap-horizontal" size={20} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 }}>
                  Switch to {isLandlord ? 'Tenant' : 'Property Owner'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Preferences */}
        <View style={styles.section}>
          <Text variant="h3" bold style={[styles.sectionTitle, { color: colors.mutedText }]}>Preferences</Text>
          <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.hairline }]}>
            {/* Dark Mode Toggle */}
            <View style={[styles.toggleRow, { borderBottomColor: colors.hairline }]}>
              <View style={styles.toggleLeft}>
                <Ionicons name={isDark ? "moon-outline" : "sunny-outline"} size={20} color={colors.text} />
                <Text variant="body" color={colors.text} style={{ marginLeft: SPACING.sm }}>Dark Mode</Text>
              </View>
              <Switch
                value={isDark}
                onValueChange={(val) => setMode(val ? 'dark' : 'light')}
                trackColor={{ false: colors.hairline, true: colors.accent }}
              />
            </View>

            {/* Notifications Toggle */}
            <View style={[styles.toggleRow, { borderBottomColor: colors.hairline }]}>
              <View style={styles.toggleLeft}>
                <Ionicons name="notifications-outline" size={20} color={colors.text} />
                <Text variant="body" color={colors.text} style={{ marginLeft: SPACING.sm }}>Notifications</Text>
              </View>
              <Switch
                value={notifications}
                onValueChange={handleToggleNotifications}
                trackColor={{ false: colors.hairline, true: colors.accent }}
              />
            </View>

            {/* Show Phone Toggle */}
            <View style={[styles.toggleRow, { borderBottomWidth: 0 }]}>
              <View style={styles.toggleLeft}>
                <Ionicons name="call-outline" size={20} color={colors.text} />
                <Text variant="body" color={colors.text} style={{ marginLeft: SPACING.sm }}>Show Phone Number</Text>
              </View>
              <Switch
                value={showPhone}
                onValueChange={handleToggleShowPhone}
                trackColor={{ false: colors.hairline, true: colors.accent }}
              />
            </View>
          </View>
        </View>

        {/* Security */}
        <View style={styles.section}>
          <Text variant="h3" bold style={[styles.sectionTitle, { color: colors.mutedText }]}>Security</Text>
          <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.hairline }]}>
            <TouchableOpacity
              style={[infoStyles.row, { borderBottomWidth: 0 }]}
              onPress={() => setShowChangePassword(true)}
            >
              <Ionicons name="key-outline" size={18} color={colors.accent} style={{ width: 24 }} />
              <Text variant="small" color={colors.mutedText} style={{ width: 80 }}>Password</Text>
              <Text variant="body" style={{ flex: 1, color: colors.accent }}>Change Password</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.mutedText} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Legal & Privacy */}
        <View style={styles.section}>
          <Text variant="h3" bold style={[styles.sectionTitle, { color: colors.mutedText }]}>Legal</Text>
          <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.hairline }]}>
            <TouchableOpacity
              style={[infoStyles.row, { borderBottomWidth: 0 }]}
              onPress={() => router.push('/(auth)/terms')}
            >
              <Ionicons name="document-text-outline" size={18} color={colors.accent} style={{ width: 24 }} />
              <Text variant="body" style={{ flex: 1, color: colors.text }}>Privacy Policy & Terms</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.mutedText} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Danger Zone */}
        <View style={styles.section}>
          <Text variant="h3" bold style={[styles.sectionTitle, { color: colors.mutedText }]}>Danger Zone</Text>
          <View style={[styles.dangerCard, { backgroundColor: colors.errorLight, borderColor: colors.errorBorder }]}>
            <TouchableOpacity style={[styles.dangerRow, { borderBottomColor: colors.errorBorder }]} onPress={handleResetApp}>
              <Ionicons name="refresh-outline" size={20} color={colors.error} />
              <Text variant="body" style={{ color: colors.error, marginLeft: SPACING.sm }}>Reset All App Data</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.dangerRow, { borderBottomColor: colors.errorBorder }]} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={20} color={colors.error} />
              <Text variant="body" bold style={{ color: colors.error, marginLeft: SPACING.sm }}>Logout</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.dangerRow, { borderBottomWidth: 0 }]}
              onPress={handleDeleteAccount}
              disabled={isDeletingAccount}
            >
              <Ionicons name="trash-outline" size={20} color={colors.error} />
              <Text variant="body" bold style={{ color: colors.error, marginLeft: SPACING.sm }}>
                {isDeletingAccount ? 'Deleting Account...' : 'Delete Account Permanently'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text variant="small" color={colors.mutedText} style={styles.version}>
          Nest v1.0.0
        </Text>
      </ScrollView>

      <ChangePasswordModal
        visible={showChangePassword}
        onClose={() => setShowChangePassword(false)}
      />
    </SafeAreaView>
  );
}

const InfoRow = ({ icon, label, value, accent, colors }: { icon: any; label: string; value: string; accent?: string; colors: any }) => (
  <View style={[infoStyles.row, { borderBottomColor: colors.hairline }]}>
    <Ionicons name={icon} size={18} color={accent ?? colors.mutedText} style={{ width: 24 }} />
    <Text variant="small" color={colors.mutedText} style={{ width: 80 }}>{label}</Text>
    <Text variant="body" style={{ flex: 1, color: accent ?? colors.text }}>{value}</Text>
  </View>
);

const infoStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderBottomWidth: 1,
  },
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  roleTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontSize: 28,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    marginTop: SPACING.sm,
  },
  section: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  sectionTitle: {
    marginBottom: SPACING.sm,
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dangerCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  dangerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
  },
  version: {
    textAlign: 'center',
    paddingVertical: SPACING.xl,
  },
});

