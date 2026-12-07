import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RADIUS, SPACING, FONT } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';
import { Text } from './ui/Typography';
import { useChatMessages, Message } from '../hooks/useMessages';
import { useAuth } from '../context/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Props {
  conversationId: string;
  otherUserName: string;
  otherUserAvatar?: string | null;
  listingTitle?: string;
}

const getInitials = (name: string) => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : parts[0].slice(0, 2).toUpperCase();
};

function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const bg = '#0B6B4F';
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: bg }]}>
      <Text style={{ color: '#fff', fontSize: size * 0.38, fontFamily: FONT.bold }}>
        {getInitials(name)}
      </Text>
    </View>
  );
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDateHeader(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export const ChatBox: React.FC<Props> = ({ conversationId, otherUserName, listingTitle }) => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { messages, loading, sending, sendMessage } = useChatMessages(conversationId);
  const [inputText, setInputText] = useState('');
  const flatListRef = useRef<FlatList>(null);
  const sendScale = useRef(new Animated.Value(1)).current;
  const isSubmittingRef = useRef(false);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
  }, []);

  useEffect(() => {
    if (messages.length > 0) scrollToBottom();
  }, [messages.length, scrollToBottom]);

  const handleSend = async () => {
    const text = inputText.trim();
    if (!text || sending || isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setInputText('');

    // Pulse animation
    Animated.sequence([
      Animated.timing(sendScale, { toValue: 0.85, duration: 80, useNativeDriver: true }),
      Animated.spring(sendScale, { toValue: 1, useNativeDriver: true }),
    ]).start();

    try {
      await sendMessage(text);
    } finally {
      isSubmittingRef.current = false;
    }
  };

  // Group messages by date for date headers
  const groupedItems = (() => {
    const items: Array<Message | { type: 'date'; date: string; key: string }> = [];
    let lastDate = '';
    for (const msg of messages) {
      const d = new Date(msg.created_at).toDateString();
      if (d !== lastDate) {
        lastDate = d;
        items.push({ type: 'date', date: msg.created_at, key: `date-${d}` });
      }
      items.push(msg);
    }
    return items;
  })();

  const renderItem = ({ item }: { item: any }) => {
    if (item.type === 'date') {
      return (
        <View style={styles.dateHeader}>
          <View style={[styles.datePill, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={[styles.dateText, { color: colors.mutedText }]}>{formatDateHeader(item.date)}</Text>
          </View>
        </View>
      );
    }

    const isMe = item.sender_id === user?.id;
    const isRead = isMe && !!item.is_read;

    return (
      <View style={[styles.messageRow, isMe ? styles.rowRight : styles.rowLeft]}>
        {!isMe && (
          <Avatar name={otherUserName} size={28} />
        )}
        <View style={[
          styles.bubble,
          isMe
            ? [styles.bubbleMe, { backgroundColor: colors.accent }]
            : [styles.bubbleThem, { backgroundColor: colors.surface, borderColor: colors.hairline }]
        ]}>
          <Text style={[styles.bubbleText, { color: isMe ? '#fff' : colors.text }]}>
            {item.text}
          </Text>
          <View style={styles.bubbleMeta}>
            <Text style={[styles.timeText, { color: isMe ? 'rgba(255,255,255,0.65)' : colors.mutedText }]}>
              {formatTime(item.created_at)}
            </Text>
            {isMe && (
              <Ionicons
                name={isRead ? 'checkmark-done' : 'checkmark'}
                size={12}
                color={isRead ? '#a7f3d0' : 'rgba(255,255,255,0.65)'}
                style={{ marginLeft: 3 }}
              />
            )}
          </View>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* Listing context bar */}
      {listingTitle && (
        <View style={[styles.contextBar, { backgroundColor: colors.surface, borderBottomColor: colors.hairline }]}>
          <Ionicons name="home-outline" size={14} color={colors.accent} style={{ marginRight: 6 }} />
          <Text style={[styles.contextText, { color: colors.mutedText }]} numberOfLines={1}>{listingTitle}</Text>
        </View>
      )}

      {/* Empty state */}
      {messages.length === 0 && (
        <View style={styles.emptyState}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.accentLight }]}>
            <Ionicons name="chatbubbles-outline" size={40} color={colors.accent} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Start the conversation</Text>
          <Text style={[styles.emptySubtitle, { color: colors.mutedText }]}>
            Ask about viewings, availability or anything else.
          </Text>
        </View>
      )}

      <FlatList
        ref={flatListRef}
        data={groupedItems}
        keyExtractor={(item: any) => item.key || item.id}
        renderItem={renderItem}
        contentContainerStyle={[styles.list, messages.length === 0 && { flex: 1 }]}
        showsVerticalScrollIndicator={false}
      />

      {/* Input Area */}
      <View style={[styles.inputArea, { backgroundColor: colors.background, paddingBottom: Math.max(insets.bottom, 12) }]}>
        <TextInput
          style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.hairline, color: colors.text }]}
          placeholder="Message…"
          placeholderTextColor={colors.mutedText}
          value={inputText}
          onChangeText={setInputText}
          multiline
          maxLength={1000}
        />
        <Animated.View style={{ transform: [{ scale: sendScale }] }}>
          <TouchableOpacity
            style={[styles.sendBtn, { backgroundColor: colors.accent }, (!inputText.trim() || sending) && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!inputText.trim() || sending}
            activeOpacity={0.8}
          >
            {sending
              ? <ActivityIndicator color="#fff" size="small" />
              : <Ionicons name="arrow-up" size={22} color="#fff" />
            }
          </TouchableOpacity>
        </Animated.View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  contextBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  contextText: {
    fontSize: 12,
    fontFamily: FONT.regular,
    flex: 1,
  },

  list: {
    padding: SPACING.md,
    paddingBottom: SPACING.sm,
  },

  dateHeader: {
    alignItems: 'center',
    marginVertical: SPACING.sm,
  },
  datePill: {
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: 3,
  },
  dateText: {
    fontSize: 11,
    fontFamily: FONT.regular,
  },

  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 6,
  },
  rowLeft: { justifyContent: 'flex-start' },
  rowRight: { justifyContent: 'flex-end' },

  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },

  bubble: {
    maxWidth: '78%',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.lg,
  },
  bubbleMe: {
    borderBottomRightRadius: 4,
  },
  bubbleThem: {
    borderBottomLeftRadius: 4,
    borderWidth: 1,
  },
  bubbleText: {
    fontSize: 15,
    fontFamily: FONT.regular,
    lineHeight: 21,
  },
  bubbleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 3,
  },
  timeText: {
    fontSize: 10,
    fontFamily: FONT.regular,
  },

  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: FONT.bold,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: FONT.regular,
    textAlign: 'center',
    lineHeight: 20,
  },

  inputArea: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: SPACING.md,
    paddingTop: 8,
    gap: 10,
  },
  input: {
    flex: 1,
    minHeight: 50,
    maxHeight: 125,
    borderRadius: 25,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 12,
    fontSize: 16,
    lineHeight: 22,
    fontFamily: FONT.regular,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  sendBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  sendBtnDisabled: {
    shadowOpacity: 0,
    elevation: 0,
  },
});

