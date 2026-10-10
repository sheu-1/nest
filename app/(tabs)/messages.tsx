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
import { COLORS, FONT, RADIUS, SPACING } from '../../src/constants/theme';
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
  const hasUnread = (conv.unread_count ?? 0) > 0;

  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
      {/* Avatar */}
      <View style={styles.avatarWrap}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>{getInitials(conv.other_user_name || '')}</Text>
        </View>
        {hasUnread && <View style={styles.onlineDot} />}
      </View>

      {/* Content */}
      <View style={styles.rowContent}>
        <View style={styles.rowTop}>
          <Text style={[styles.rowName, hasUnread && styles.rowNameBold]} numberOfLines={1}>
            {conv.other_user_name || 'User'}
          </Text>
          <Text style={styles.rowTime}>{formatRelativeTime(conv.last_message_at || conv.updated_at)}</Text>
        </View>
        <View style={styles.rowBottom}>
          <Text
            style={[styles.rowPreview, hasUnread && styles.rowPreviewBold]}
            numberOfLines={1}
          >
            {conv.last_message || conv.listing_title}
          </Text>
          {hasUnread && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{conv.unread_count}</Text>
            </View>
          )}
        </View>
        <Text style={styles.rowListing} numberOfLines={1}>
          <Ionicons name="home-outline" size={11} color={COLORS.secondaryText} /> {conv.listing_title}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

export default function MessagesScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { conversations, loading, reload } = useConversations();

  const handlePress = useCallback((conv: Conversation) => {
    router.push(`/chat/${conv.id}?name=${encodeURIComponent(conv.other_user_name || 'User')}&listing=${encodeURIComponent(conv.listing_title || '')}`);
  }, [router]);

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.empty}>
          <Ionicons name="chatbubbles-outline" size={48} color={COLORS.border} />
          <Text style={styles.emptyTitle}>Sign in to see messages</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Messages</Text>
        {conversations.length > 0 && (
          <View style={styles.totalBadge}>
            <Text style={styles.totalBadgeText}>{conversations.length}</Text>
          </View>
        )}
      </View>

      {loading ? (
        <View style={styles.empty}>
          <ActivityIndicator color={COLORS.brand} />
        </View>
      ) : conversations.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Ionicons name="chatbubble-ellipses-outline" size={40} color={COLORS.brand} />
          </View>
          <Text style={styles.emptyTitle}>No conversations yet</Text>
          <Text style={styles.emptySub}>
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
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={{ paddingBottom: 120 }}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={reload} tintColor={COLORS.brand} />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface || '#fff',
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: FONT.bold,
    color: COLORS.text,
    flex: 1,
  },
  totalBadge: {
    backgroundColor: COLORS.accentLight,
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  totalBadgeText: {
    fontSize: 13,
    fontFamily: FONT.bold,
    color: COLORS.brand,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 4,
    backgroundColor: COLORS.surface || '#fff',
  },
  avatarWrap: { position: 'relative', marginRight: SPACING.sm + 4 },
  avatarCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.brand,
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
    borderColor: COLORS.surface || '#fff',
  },

  rowContent: { flex: 1 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 },
  rowName: { fontSize: 15, fontFamily: FONT.regular, color: COLORS.text, flex: 1, marginRight: 8 },
  rowNameBold: { fontFamily: FONT.bold },
  rowTime: { fontSize: 12, fontFamily: FONT.regular, color: COLORS.secondaryText },
  rowBottom: { flexDirection: 'row', alignItems: 'center' },
  rowPreview: { fontSize: 13, fontFamily: FONT.regular, color: COLORS.secondaryText, flex: 1, marginRight: 6 },
  rowPreviewBold: { fontFamily: FONT.bold, color: COLORS.text },
  rowListing: { fontSize: 11, fontFamily: FONT.regular, color: COLORS.secondaryText, marginTop: 2 },

  badge: {
    backgroundColor: COLORS.brand,
    borderRadius: RADIUS.full,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: { color: '#fff', fontSize: 11, fontFamily: FONT.bold },

  separator: { height: 1, backgroundColor: COLORS.border, marginLeft: 82 },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  emptyTitle: { fontSize: 18, fontFamily: FONT.bold, color: COLORS.text, marginBottom: 8 },
  emptySub: { fontSize: 14, fontFamily: FONT.regular, color: COLORS.secondaryText, textAlign: 'center', lineHeight: 20 },
});
