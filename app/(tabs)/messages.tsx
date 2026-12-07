import React, { useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FONT, RADIUS, SPACING } from '../../src/constants/theme';
import { useTheme } from '../../src/hooks/useTheme';
import { Text } from '../../src/components/ui/Typography';
import { useConversations, Conversation } from '../../src/hooks/useMessages';
import { useAuth } from '../../src/context/AuthContext';

function getInitials(name: string) {
  if (!name) return '?';
  const p = name.trim().split(/\s+/);
  return p.length >= 2 ? `${p[0][0]}${p[1][0]}`.toUpperCase() : p[0].slice(0, 2).toUpperCase();
}

function formatRelativeTime(iso: string) {
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d`;
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function ConversationRow({ conv, onPress }: { conv: Conversation; onPress: () => void }) {
  const { colors } = useTheme();
  const hasUnread = (conv.unread_count ?? 0) > 0;

  return (
    <TouchableOpacity style={[styles.row, { borderBottomColor: colors.hairline, backgroundColor: colors.background }]} onPress={onPress} activeOpacity={0.7}>
      {/* Avatar */}
      <View style={styles.avatarWrap}>
        <View style={[styles.avatarCircle, { backgroundColor: colors.accent }]}>
          <Text style={styles.avatarText}>{getInitials(conv.other_user_name || '')}</Text>
        </View>
        {hasUnread && <View style={[styles.onlineDot, { borderColor: colors.background }]} />}
      </View>

      {/* Content */}
      <View style={styles.rowContent}>
        <View style={styles.rowTop}>
          <Text style={[styles.rowName, { color: colors.text }, hasUnread && styles.rowNameBold]} numberOfLines={1}>
            {conv.other_user_name || 'User'}
          </Text>
          <Text style={[styles.rowTime, { color: colors.mutedText }]}>{formatRelativeTime(conv.last_message_at || conv.updated_at)}</Text>
        </View>
        <View style={styles.rowBottom}>
          <Text
            style={[styles.rowPreview, { color: colors.mutedText }, hasUnread && styles.rowPreviewBold]}
            numberOfLines={1}
          >
            {conv.last_message || conv.listing_title}
          </Text>
          {hasUnread && (
            <View style={[styles.badge, { backgroundColor: colors.accent }]}>
              <Text style={styles.badgeText}>{conv.unread_count}</Text>
            </View>
          )}
        </View>
        <Text style={[styles.rowListing, { color: colors.mutedText }]} numberOfLines={1}>
          <Ionicons name="home-outline" size={11} color={colors.mutedText} /> {conv.listing_title}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

export default function MessagesScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors } = useTheme();
  const { conversations, loading, reload } = useConversations();

  const handlePress = useCallback((conv: Conversation) => {
    router.push(`/chat/${conv.id}?name=${encodeURIComponent(conv.other_user_name || 'User')}&listing=${encodeURIComponent(conv.listing_title || '')}`);
  }, [router]);

  if (!user) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.empty}>
          <Ionicons name="chatbubbles-outline" size={48} color={colors.hairline} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Sign in to see messages</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.background, borderBottomColor: colors.hairline }]}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Messages</Text>
        {conversations.length > 0 && (
          <View style={[styles.totalBadge, { backgroundColor: colors.accentLight }]}>
            <Text style={[styles.totalBadgeText, { color: colors.accent }]}>{conversations.length}</Text>
          </View>
        )}
      </View>

      {loading ? (
        <View style={styles.empty}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : conversations.length === 0 ? (
        <View style={styles.empty}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.accentLight }]}>
            <Ionicons name="chatbubble-ellipses-outline" size={40} color={colors.accent} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No conversations yet</Text>
          <Text style={[styles.emptySub, { color: colors.mutedText }]}>
            When you message a landlord or a renter contacts you, it'll appear here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ConversationRow conv={item} onPress={() => handlePress(item)} />
          )}
          ItemSeparatorComponent={() => <View style={[styles.separator, { backgroundColor: colors.hairline }]} />}
          contentContainerStyle={{ paddingBottom: 120 }}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={reload} tintColor={colors.accent} />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: FONT.bold,
    flex: 1,
  },
  totalBadge: {
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  totalBadgeText: {
    fontSize: 13,
    fontFamily: FONT.bold,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 4,
  },
  avatarWrap: { position: 'relative', marginRight: SPACING.sm + 4 },
  avatarCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 18,
    fontFamily: FONT.bold,
  },
  onlineDot: {
    position: 'absolute',
    right: 1,
    bottom: 1,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#22c55e',
    borderWidth: 2,
  },

  rowContent: { flex: 1 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 },
  rowName: { fontSize: 15, fontFamily: FONT.regular, flex: 1, marginRight: 8 },
  rowNameBold: { fontFamily: FONT.bold },
  rowTime: { fontSize: 12, fontFamily: FONT.regular },
  rowBottom: { flexDirection: 'row', alignItems: 'center' },
  rowPreview: { fontSize: 13, fontFamily: FONT.regular, flex: 1, marginRight: 6 },
  rowPreviewBold: { fontFamily: FONT.bold },
  rowListing: { fontSize: 11, fontFamily: FONT.regular, marginTop: 2 },

  badge: {
    borderRadius: RADIUS.full,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: { color: '#fff', fontSize: 11, fontFamily: FONT.bold },

  separator: { height: 1, marginLeft: 82 },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  emptyTitle: { fontSize: 18, fontFamily: FONT.bold, marginBottom: 8 },
  emptySub: { fontSize: 14, fontFamily: FONT.regular, textAlign: 'center', lineHeight: 20 },
});

