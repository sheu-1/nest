/**
 * useMessages – Supabase-backed real-time messaging hook.
 * Handles: conversation creation, message loading, sending, read receipts.
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

export interface Conversation {
  id: string;
  listing_id: string;
  tenant_id: string;
  landlord_id: string;
  listing_title: string;
  listing_image: string | null;
  created_at: string;
  updated_at: string;
  // joined fields
  other_user_name?: string;
  other_user_avatar?: string;
  last_message?: string;
  last_message_at?: string;
  unread_count?: number;
}

// ── Conversations list hook ────────────────────────────────────────────────────
export function useConversations() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const { data, error } = await supabase
      .from('conversations')
      .select(`
        *,
        last_msg:messages(body, created_at, sender_id, read_at)
      `)
      .or(`tenant_id.eq.${user.id},landlord_id.eq.${user.id}`)
      .order('updated_at', { ascending: false });

    if (error) { setLoading(false); return; }

    // Enrich with other-user profile
    const enriched: Conversation[] = await Promise.all(
      (data || []).map(async (conv: any) => {
        const otherId = conv.tenant_id === user.id ? conv.landlord_id : conv.tenant_id;
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name, avatar_url')
          .eq('id', otherId)
          .single();

        // Last message
        const msgs = (conv.last_msg || []) as any[];
        msgs.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        const lastMsg = msgs[0];

        // Unread count (messages not sent by me, not yet read)
        const unread = msgs.filter((m: any) => m.sender_id !== user.id && !m.read_at).length;

        return {
          ...conv,
          other_user_name: profile?.full_name || 'User',
          other_user_avatar: profile?.avatar_url || null,
          last_message: lastMsg?.body || null,
          last_message_at: lastMsg?.created_at || conv.updated_at,
          unread_count: unread,
        };
      })
    );

    setConversations(enriched);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();

    // Realtime: refresh list on any conversation update
    const channel = supabase
      .channel('conversations-list')
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'conversations',
        filter: `tenant_id=eq.${user?.id}`,
      }, load)
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'conversations',
        filter: `landlord_id=eq.${user?.id}`,
      }, load)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'messages',
      }, load)
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [load, user?.id]);

  return { conversations, loading, reload: load };
}

// ── Single conversation / messages hook ───────────────────────────────────────
export function useChatMessages(conversationId: string | null) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const sendingLock = useRef(false);

  const load = useCallback(async () => {
    if (!conversationId) return;
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (!error && data) {
      setMessages((prev) => {
        // Keep pending optimistic messages that haven't landed in DB yet
        const pending = prev.filter(
          (p) => p.id.startsWith('temp-') && !data.some((d) => d.sender_id === p.sender_id && d.body === p.body)
        );
        return [...data, ...pending];
      });
    }
    setLoading(false);

    // Mark incoming messages as read
    if (user) {
      await supabase
        .from('messages')
        .update({ read_at: new Date().toISOString() })
        .eq('conversation_id', conversationId)
        .neq('sender_id', user.id)
        .is('read_at', null);
    }
  }, [conversationId, user]);

  useEffect(() => {
    load();

    if (!conversationId) return;

    // Give each subscription channel a unique id to prevent stale listener collisions
    const channelId = `chat:${conversationId}:${Date.now()}`;
    const channel = supabase
      .channel(channelId)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      }, (payload) => {
        const newMsg = payload.new as Message;
        if (!newMsg || !newMsg.id) return;

        setMessages((prev) => {
          // 1. If this message ID already exists, do not duplicate
          if (prev.some((m) => m.id === newMsg.id)) {
            return prev;
          }

          // 2. If it matches a pending optimistic message by this sender and body, replace it
          const tempIdx = prev.findIndex(
            (m) => m.id.startsWith('temp-') && m.sender_id === newMsg.sender_id && m.body === newMsg.body
          );
          if (tempIdx !== -1) {
            const next = [...prev];
            next[tempIdx] = newMsg;
            return next;
          }

          // 3. Otherwise append new message
          return [...prev, newMsg];
        });

        // Mark as read immediately if we are looking at this chat
        if (user && newMsg.sender_id !== user.id) {
          supabase
            .from('messages')
            .update({ read_at: new Date().toISOString() })
            .eq('id', newMsg.id);
        }
      })
      .subscribe();

    return () => {
      channel.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, [load, conversationId, user]);

  const sendMessage = useCallback(async (body: string) => {
    const text = body.trim();
    if (!conversationId || !user || !text || sendingLock.current) return;

    sendingLock.current = true;
    setSending(true);

    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const optimisticMsg: Message = {
      id: tempId,
      conversation_id: conversationId,
      sender_id: user.id,
      body: text,
      read_at: null,
      created_at: new Date().toISOString(),
    };

    // Show optimistically right away
    setMessages((prev) => [...prev, optimisticMsg]);

    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: user.id,
          body: text,
        })
        .select('*')
        .single();

      if (error) {
        console.error('Error sending message:', error);
        // Rollback optimistic message
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
      } else if (data) {
        setMessages((prev) => {
          // If realtime already delivered the message, remove the temp one
          if (prev.some((m) => m.id === data.id)) {
            return prev.filter((m) => m.id !== tempId);
          }
          // Otherwise swap tempId with real persisted record
          return prev.map((m) => (m.id === tempId ? data : m));
        });
      }
    } catch (err) {
      console.error('Exception sending message:', err);
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
    } finally {
      sendingLock.current = false;
      setSending(false);
    }
  }, [conversationId, user]);

  return { messages, loading, sending, sendMessage };
}

// ── Get or create a conversation ──────────────────────────────────────────────
export async function getOrCreateConversation(params: {
  listingId: string;
  tenantId: string;
  landlordId: string;
  listingTitle: string;
  listingImage?: string | null;
}): Promise<string | null> {
  // Try existing
  const { data: existing } = await supabase
    .from('conversations')
    .select('id')
    .eq('listing_id', params.listingId)
    .eq('tenant_id', params.tenantId)
    .eq('landlord_id', params.landlordId)
    .single();

  if (existing) return existing.id;

  // Create new — only insert core required columns; metadata columns (listing_title,
  // listing_image) are added via migration and updated separately if needed.
  const { data, error } = await supabase
    .from('conversations')
    .insert({
      listing_id: params.listingId,
      tenant_id: params.tenantId,
      landlord_id: params.landlordId,
    })
    .select('id')
    .single();

  if (error) { console.error('Error creating conversation:', error); return null; }
  return data.id;
}
