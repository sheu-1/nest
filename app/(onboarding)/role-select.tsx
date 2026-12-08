import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Dimensions,
  ScrollView,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../src/components/ui/Typography';
import { useAuth, UserRole } from '../../src/context/AuthContext';
import { SPACING, RADIUS } from '../../src/constants/theme';
import NestLogo from '../../src/components/ui/NestLogo';

const { width } = Dimensions.get('window');

export default function RoleSelectScreen() {
  const router = useRouter();
  const { setRole, completeOnboarding, user } = useAuth();
  const [loadingRole, setLoadingRole] = useState<UserRole | null>(null);

  const handleSelectRole = async (role: UserRole) => {
    setLoadingRole(role);
    try {
      await setRole(role);
      await completeOnboarding();

      if (user) {
        // If already logged in, redirect straight to their dashboard
        router.replace(role === 'landlord' ? '/(landlord-tabs)/dashboard' : '/(tenant-tabs)/browse');
      } else if (role === 'landlord') {
        // Landlords need an account to publish and manage listings
        router.push('/(auth)/landlord-sign-up');
      } else {
        // Renters can browse, search on the map, and contact landlords without signing in
        router.replace('/(tenant-tabs)/browse');
      }
    } catch {
      Alert.alert('Error', 'Failed to save your preference. Please try again.');
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Header bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={20} color="#16231E" />
        </TouchableOpacity>
        <NestLogo width={110} textColor="#0B6B4F" />
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Minimal Header */}
        <View style={styles.headerBlock}>
          <Text style={styles.title}>How will you use Nest?</Text>
          <Text style={styles.subtitle}>
            You can switch anytime in settings.
          </Text>
        </View>

        {/* ── CARD 1: HOME SEEKER ─────────────────────────────── */}
        <TouchableOpacity
          style={styles.roleCard}
          activeOpacity={0.88}
          onPress={() => handleSelectRole('tenant')}
          disabled={loadingRole !== null}
        >
          <View style={styles.cardTopRow}>
            <View style={styles.iconCircle}>
              <Text style={styles.cardEmoji}>🔍</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>I'm Looking for a Home</Text>
              <Text style={styles.cardDescription}>
                Browse homes and message owners directly.
              </Text>
            </View>
          </View>

          <View style={styles.actionBtn}>
            {loadingRole === 'tenant' ? (
              <ActivityIndicator color="#FBF7EF" size="small" />
            ) : (
              <>
                <Text style={styles.actionBtnText}>Browse Homes</Text>
                <Ionicons name="arrow-forward" size={16} color="#FBF7EF" />
              </>
            )}
          </View>
        </TouchableOpacity>

        {/* ── CARD 2: PROPERTY OWNER ─────────────────────── */}
        <TouchableOpacity
          style={styles.roleCard}
          activeOpacity={0.88}
          onPress={() => handleSelectRole('landlord')}
          disabled={loadingRole !== null}
        >
          <View style={styles.cardTopRow}>
            <View style={[styles.iconCircle, { backgroundColor: '#FEF3C7' }]}>
              <Text style={styles.cardEmoji}>🏠</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>I'm a Property Owner</Text>
              <Text style={styles.cardDescription}>
                List rentals, sales, or upcoming units.
              </Text>
            </View>
          </View>

          <View style={styles.actionBtn}>
            {loadingRole === 'landlord' ? (
              <ActivityIndicator color="#FBF7EF" size="small" />
            ) : (
              <>
                <Text style={styles.actionBtnText}>Continue as Owner</Text>
                <Ionicons name="arrow-forward" size={16} color="#FBF7EF" />
              </>
            )}
          </View>
        </TouchableOpacity>

        {/* Footer info & sign-in swap */}
        <View style={styles.footerNote}>
          <Text style={styles.footerNoteText}>
            Already have an account?{' '}
            <Text
              style={styles.signInLink}
              onPress={() => router.push('/(auth)/sign-in')}
            >
              Sign in
            </Text>
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FBF7EF',
  },
  topBar: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6DFD0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 48,
  },
  headerBlock: {
    marginBottom: 36,
  },
  title: {
    fontSize: 28,
    fontWeight: '600',
    fontFamily: 'Poppins',
    color: '#16231E',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: '#5B6B64',
  },
  roleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: '#E6DFD0',
    marginBottom: 22,
    shadowColor: '#16231E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 22,
  },
  iconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#DCE9E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardEmoji: {
    fontSize: 24,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'Poppins',
    color: '#16231E',
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 14,
    lineHeight: 20,
    color: '#5B6B64',
  },
  actionBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: '#0B6B4F',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionBtnText: {
    color: '#FBF7EF',
    fontSize: 14,
    fontWeight: '600',
  },
  footerNote: {
    marginTop: 18,
    alignItems: 'center',
  },
  footerNoteText: {
    fontSize: 14,
    color: '#5B6B64',
  },
  signInLink: {
    color: '#0B6B4F',
    fontWeight: '600',
  },
});
