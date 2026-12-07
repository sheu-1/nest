import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChatBox } from '../../src/components/ChatBox';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONT, SPACING } from '../../src/constants/theme';
import { useTheme } from '../../src/hooks/useTheme';
import { Text } from '../../src/components/ui/Typography';

export default function ChatScreen() {
  const { id, name, listing } = useLocalSearchParams<{ id: string; name?: string; listing?: string }>();
  const router = useRouter();
  const { colors } = useTheme();

  const otherUserName = name ? decodeURIComponent(name) : 'User';
  const listingTitle  = listing ? decodeURIComponent(listing) : undefined;

  if (!id) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <Text color={colors.text}>Conversation not found.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={[styles.navBar, { backgroundColor: colors.surface, borderBottomColor: colors.hairline }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </TouchableOpacity>

        {/* Avatar + name */}
        <View style={styles.headerCenter}>
          <View style={[styles.headerAvatar, { backgroundColor: colors.accent }]}>
            <Text style={styles.headerInitials}>
              {otherUserName.slice(0, 1).toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={[styles.headerName, { color: colors.text }]} numberOfLines={1}>{otherUserName}</Text>
            <Text style={[styles.headerSub, { color: colors.mutedText }]}>Tap to view profile</Text>
          </View>
        </View>

        {/* Spacer to balance back button */}
        <View style={{ width: 40 }} />
      </View>

      <ChatBox
        conversationId={id}
        otherUserName={otherUserName}
        listingTitle={listingTitle}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface || '#fff',
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerInitials: {
    color: '#fff',
    fontSize: 15,
    fontFamily: FONT.bold,
  },
  headerName: {
    fontSize: 16,
    fontFamily: FONT.bold,
    color: COLORS.text,
  },
  headerSub: {
    fontSize: 11,
    fontFamily: FONT.regular,
    color: COLORS.secondaryText,
  },
});
