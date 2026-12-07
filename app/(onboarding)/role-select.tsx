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
        {/* Title & Introduction */}
        <View style={styles.headerBlock}>
          <Text style={styles.title}>How will you use househunt?</Text>
          <Text style={styles.subtitle}>
            Choose your primary goal to personalize your experience. You can switch anytime in settings.
          </Text>
        </View>

        {/* ── CARD 1: TENANT / RENTER ─────────────────────────────── */}
        <TouchableOpacity
          style={styles.roleCard}
          activeOpacity={0.9}
          onPress={() => handleSelectRole('tenant')}
          disabled={loadingRole !== null}
        >
          <View style={styles.cardHeader}>
            <View style={styles.iconCircle}>
              <Text style={styles.cardEmoji}>🔍</Text>
            </View>
            <View style={styles.pillBadge}>
              <Text style={styles.pillBadgeText}>Looking to rent</Text>
            </View>
          </View>

          <Text style={styles.cardTitle}>I'm Looking for a Home</Text>
          <Text style={styles.cardDescription}>
            Browse verified apartments and homes, save favorites, and message landlords directly in the app.
          </Text>

          <View style={styles.featureList}>
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={16} color="#0B6B4F" />
              <Text style={styles.featureText}>Zero agent or finder fees</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={16} color="#0B6B4F" />
              <Text style={styles.featureText}>In-app chat with landlords</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={16} color="#0B6B4F" />
              <Text style={styles.featureText}>Verified property listings</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleSelectRole('tenant')}
            disabled={loadingRole !== null}
          >
            {loadingRole === 'tenant' ? (
              <ActivityIndicator color="#FBF7EF" size="small" />
            ) : (
              <>
                <Text style={styles.actionBtnText}>Continue as Renter</Text>
                <Ionicons name="arrow-forward" size={16} color="#FBF7EF" />
              </>
            )}
          </TouchableOpacity>
        </TouchableOpacity>

        {/* ── CARD 2: LANDLORD / PROPERTY OWNER ─────────────────────── */}
        <TouchableOpacity
          style={styles.roleCard}
          activeOpacity={0.9}
          onPress={() => handleSelectRole('landlord')}
          disabled={loadingRole !== null}
        >
          <View style={styles.cardHeader}>
            <View style={styles.iconCircle}>
              <Text style={styles.cardEmoji}>🏠</Text>
            </View>
            <View style={[styles.pillBadge, { backgroundColor: '#FEF3C7', borderColor: '#F59E0B' }]}>
              <Text style={[styles.pillBadgeText, { color: '#B45309' }]}>Property Owner</Text>
            </View>
          </View>

          <Text style={styles.cardTitle}>I'm Listing a Property</Text>
          <Text style={styles.cardDescription}>
            List rentals, homes for sale, or upcoming units, reach qualified tenants across Kenya, and manage your property leads in one place.
          </Text>

          <View style={styles.featureList}>
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={16} color="#0B6B4F" />
              <Text style={styles.featureText}>List in under 3 minutes</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={16} color="#0B6B4F" />
              <Text style={styles.featureText}>Direct tenant inquiries</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="checkmark-circle" size={16} color="#0B6B4F" />
              <Text style={styles.featureText}>Upcoming & off-plan support</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleSelectRole('landlord')}
            disabled={loadingRole !== null}
          >
            {loadingRole === 'landlord' ? (
              <ActivityIndicator color="#FBF7EF" size="small" />
            ) : (
              <>
                <Text style={styles.actionBtnText}>Continue as Landlord</Text>
                <Ionicons name="arrow-forward" size={16} color="#FBF7EF" />
              </>
            )}
          </TouchableOpacity>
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
    backgroundColor: '#FBF7EF', // Theme Cream
  },
  topBar: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E6DFD0',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6DFD0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
  },
  headerBlock: {
    marginBottom: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: '600',
    fontFamily: 'Poppins',
    color: '#16231E',
    letterSpacing: -0.4,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: '#5B6B64',
  },
  roleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1.5,
    borderColor: '#E6DFD0',
    marginBottom: 18,
    shadowColor: '#16231E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#DCE9E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardEmoji: {
    fontSize: 22,
  },
  pillBadge: {
    backgroundColor: '#DCE9E2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: '#B2D4C6',
  },
  pillBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0B6B4F',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    fontFamily: 'Poppins',
    color: '#16231E',
    marginBottom: 6,
  },
  cardDescription: {
    fontSize: 13,
    lineHeight: 19,
    color: '#5B6B64',
    marginBottom: 14,
  },
  featureList: {
    gap: 6,
    marginBottom: 18,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1EEE6',
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureText: {
    fontSize: 12.5,
    color: '#16231E',
  },
  actionBtn: {
    height: 46,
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
    marginTop: 8,
    alignItems: 'center',
  },
  footerNoteText: {
    fontSize: 13,
    color: '#5B6B64',
  },
  signInLink: {
    color: '#0B6B4F',
    fontWeight: '600',
  },
});
