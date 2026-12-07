/**
 * useNotifications – registers device for push, saves token to Supabase,
 * listens for incoming messages via Realtime to notify immediately,
 * and opens the conversation when a notification is tapped.
 */
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

let Notifications: typeof import('expo-notifications') | null = null;
let Device: typeof import('expo-device') | null = null;
try {
  Notifications = require('expo-notifications');
  Device = require('expo-device');
} catch (e) {
  console.warn('[useNotifications] expo-notifications not available:', e);
}

if (Notifications) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    } as any),
  });
}

export async function registerForPushNotifications(): Promise<string | null> {
  try {
    if (!Notifications || !Device) return null;
    if (!Device.isDevice) return null;

    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return null;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('messages', {
        name: 'Messages',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#11382B',
      });
    }

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      (Constants as any).easConfig?.projectId;

    const tokenData = projectId
      ? await Notifications.getExpoPushTokenAsync({ projectId })
      : await Notifications.getExpoPushTokenAsync();

    return tokenData.data;
  } catch (e) {
    console.warn('[registerForPushNotifications] Failed:', e);
    return null;
  }
}

export function useNotifications() {
  const { user } = useAuth();
  const router = useRouter();
  const notifRef = useRef<any>(null);
  const responseRef = useRef<any>(null);

  useEffect(() => {
    if (!user || !Notifications) return;

    registerForPushNotifications()
      .then(async (token) => {
        if (!token) return;
        try {
          await supabase
            .from('push_tokens')
            .upsert(
              { user_id: user.id, token, updated_at: new Date().toISOString() },
              { onConflict: 'user_id' }
            );
        } catch (e) {
          console.warn('[useNotifications] Token save failed:', e);
        }
      })
      .catch((e) => {
        console.warn('[useNotifications] Push register failed:', e);
      });

    notifRef.current = Notifications.addNotificationReceivedListener((_notification) => {});

    responseRef.current = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as {
        conversationId?: string;
        senderName?: string;
        listingTitle?: string;
      };
      if (data?.conversationId) {
        const params = new URLSearchParams();
        if (data.senderName) params.set('name', data.senderName);
        if (data.listingTitle) params.set('listing', data.listingTitle);
        const qs = params.toString();
        router.push(`/chat/${data.conversationId}${qs ? `?${qs}` : ''}` as any);
      }
    });

    // Realtime incoming-message local notification fallback for active sessions
    const channel = supabase
      .channel(`user-message-alerts:${user.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        async (payload) => {
          const msg = payload.new as {
            id: string;
            conversation_id: string;
            sender_id: string;
            text?: string;
          };
          if (!msg || !msg.conversation_id || msg.sender_id === user.id || !Notifications) return;

          // Verify this message belongs to a conversation where current user is a participant
          const { data: conv } = await supabase
            .from('conversations')
            .select('id, tenant_id, landlord_id, listing_title')
            .eq('id', msg.conversation_id)
            .maybeSingle();

          if (!conv || (conv.tenant_id !== user.id && conv.landlord_id !== user.id)) return;

          const { data: senderProfile } = await supabase
            .from('profiles')
            .select('name')
            .eq('id', msg.sender_id)
            .maybeSingle();

          const senderName = senderProfile?.name || 'New Message';
          const title = conv.listing_title ? `${senderName} · ${conv.listing_title}` : senderName;

          Notifications.scheduleNotificationAsync({
            content: {
              title,
              body: msg.text || 'Sent you a message',
              sound: 'default',
              data: {
                conversationId: conv.id,
                senderName,
                listingTitle: conv.listing_title || '',
              },
            },
            trigger: null,
          }).catch(() => {});
        }
      )
      .subscribe();

    return () => {
      if (notifRef.current?.remove) {
        notifRef.current.remove();
      } else if (notifRef.current && Notifications) {
        (Notifications as any).removeNotificationSubscription?.(notifRef.current);
      }
      if (responseRef.current?.remove) {
        responseRef.current.remove();
      } else if (responseRef.current && Notifications) {
        (Notifications as any).removeNotificationSubscription?.(responseRef.current);
      }
      supabase.removeChannel(channel);
    };
  }, [user, router]);
}
