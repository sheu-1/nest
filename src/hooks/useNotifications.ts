/**
 * useNotifications – registers device for push, saves token to Supabase,
 * and wires up foreground message handler.
 * 
 * Wrapped in try/catch so any Expo Go / native module issue never crashes the app.
 */
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

// Lazy-load expo-notifications so a missing/broken native module doesn't crash startup
let Notifications: typeof import('expo-notifications') | null = null;
let Device: typeof import('expo-device') | null = null;
try {
  Notifications = require('expo-notifications');
  Device = require('expo-device');
} catch (e) {
  console.warn('[useNotifications] expo-notifications not available:', e);
}

// Show notifications even when app is open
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
        lightColor: '#0B6B4F',
      });
    }

    const tokenData = await Notifications.getExpoPushTokenAsync();
    return tokenData.data;
  } catch (e) {
    console.warn('[registerForPushNotifications] Failed:', e);
    return null;
  }
}

export function useNotifications() {
  const { user } = useAuth();
  const notifRef = useRef<any>(null);
  const responseRef = useRef<any>(null);

  useEffect(() => {
    if (!user || !Notifications) return;

    // Register & save token
    registerForPushNotifications().then(async (token) => {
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
    });

    // Foreground notification listener
    notifRef.current = Notifications.addNotificationReceivedListener((_notification) => {
      // badge / sound handled by setNotificationHandler above
    });

    // Tap on notification
    responseRef.current = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as { conversationId?: string };
      if (data?.conversationId) {
        console.log('[useNotifications] Tapped, conversationId:', data.conversationId);
      }
    });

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
    };
  }, [user]);
}
