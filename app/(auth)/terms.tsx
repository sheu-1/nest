import React from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text } from '../../src/components/ui/Typography';
import { SPACING, RADIUS } from '../../src/constants/theme';
import { useTheme } from '../../src/hooks/useTheme';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function TermsScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.hairline }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text variant="h2" bold color={colors.text} style={styles.title}>Terms & Privacy Policy</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text variant="small" color={colors.mutedText} style={{ marginBottom: SPACING.sm }}>
          Last Updated: December 2026 · Nest / HouseHunt (com.nest.househunt)
        </Text>

        <Text variant="h3" bold style={[styles.sectionTitle, { color: colors.accent }]}>
          1. Acceptance of Terms
        </Text>
        <Text variant="body" color={colors.mutedText} style={styles.paragraph}>
          By browsing or using the Nest mobile application (displayed as househunt on your device launcher), you agree to these Terms and Conditions and our Privacy Policy. Home seekers may browse listings without signing in; creating an account is required to message property owners, follow owners, or publish property listings.
        </Text>

        <Text variant="h3" bold style={[styles.sectionTitle, { color: colors.accent }]}>
          2. Property Listings & Owner Responsibilities
        </Text>
        <Text variant="body" color={colors.mutedText} style={styles.paragraph}>
          Property owners are solely responsible for the accuracy, legality, pricing, availability status (Available, Upcoming, or Occupied), photos, videos, and coordinates of properties they publish. Nest connects home seekers directly with property owners in-app and does not charge brokerage or agent fees. Always inspect a property in person before paying deposits or rent.
        </Text>

        <Text variant="h3" bold style={[styles.sectionTitle, { color: colors.accent }]}>
          3. Information We Collect & How It Is Used
        </Text>
        <Text variant="body" color={colors.mutedText} style={styles.paragraph}>
          • Account details: Name, email address, phone number, and optional Google Sign-In profile info used for authentication and profile display.{'\n'}
          • Listings & media: Property photos, videos (up to 60s), descriptions, and pinned map coordinates submitted by property owners.{'\n'}
          • Messaging & notifications: In-app chat messages and Expo push tokens used strictly to deliver real-time replies between seekers and owners.{'\n'}
          • Location: Approximate or precise foreground location (only when granted) to center the map and help owners pin properties. Background location is never collected.{'\n'}
          • Advertising: Banner ads are served via Google AdMob, which may collect device advertising identifiers in accordance with Google's privacy policy.
        </Text>

        <Text variant="h3" bold style={[styles.sectionTitle, { color: colors.accent }]}>
          4. Acceptable Use & Community Safety
        </Text>
        <Text variant="body" color={colors.mutedText} style={styles.paragraph}>
          You agree not to post fraudulent listings, spam, offensive media, or misleading pricing, and not to harass other users in chat. We reserve the right to remove violating content or suspend abusive accounts.
        </Text>

        <Text variant="h3" bold style={[styles.sectionTitle, { color: colors.accent }]}>
          5. Account & Data Deletion
        </Text>
        <Text variant="body" color={colors.mutedText} style={styles.paragraph}>
          You can permanently delete your account—along with your profile, listings, uploaded media, saved favorites, followers, and in-app conversations—at any time inside the app via Profile → Danger Zone → Delete Account Permanently, or by contacting us by email.
        </Text>

        <Text variant="h3" bold style={[styles.sectionTitle, { color: colors.accent }]}>
          6. Contact Us
        </Text>
        <Text variant="body" color={colors.mutedText} style={styles.paragraph}>
          Questions, takedown notices, or data deletion requests can be sent to pesadollar123@gmail.com.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
  },
  backBtn: {
    padding: SPACING.xs,
  },
  title: {
    flex: 1,
    textAlign: 'center',
  },
  content: {
    padding: SPACING.lg,
    paddingBottom: 60,
  },
  sectionTitle: {
    marginTop: SPACING.lg,
    marginBottom: SPACING.xs,
  },
  paragraph: {
    lineHeight: 23,
    borderRadius: RADIUS.sm,
  },
});
