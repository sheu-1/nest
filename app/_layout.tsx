import 'react-native-url-polyfill/auto';
import { useEffect, useState, useRef } from 'react';

import { Stack, useRouter, useSegments } from 'expo-router';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import { TabVisibilityProvider } from '../src/context/TabVisibilityContext';
import * as Linking from 'expo-linking';
import { supabase } from '../src/lib/supabase';

import {
  useFonts,
  Inter_400Regular,
  Inter_600SemiBold,
  Inter_700Bold
} from '@expo-google-fonts/inter';
import { ActivityIndicator, View, StyleSheet, Animated } from 'react-native';
import { COLORS } from '../src/constants/theme';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import SplashScreen from '../src/components/ui/SplashScreen';
import { useNotifications } from '../src/hooks/useNotifications';

function RootLayoutNav() {
  const { user, isLoading, onboardingCompleted, role } = useAuth();
  const segments = useSegments() as string[];
  const router = useRouter();
  useNotifications(); // Register device for push notifications

  const [showSplash, setShowSplash] = useState(true);
  const splashOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Hold splash screen for 3.2 seconds, then smoothly fade out over 500ms
    const timer = setTimeout(() => {
      Animated.timing(splashOpacity, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }).start(() => {
        setShowSplash(false);
      });
    }, 3200);

    return () => clearTimeout(timer);
  }, []);

  const extractTokensFromUrl = (url: string) => {
    let tokenPart = '';
    if (url.includes('#')) {
      tokenPart = url.split('#')[1];
    } else if (url.includes('?')) {
      tokenPart = url.split('?')[1];
    } else {
      return null;
    }

    const params: { [key: string]: string } = {};
    tokenPart.split('&').forEach((part) => {
      const [key, value] = part.split('=');
      if (key && value) {
        params[key] = decodeURIComponent(value);
      }
    });

    if (params.access_token && params.refresh_token) {
      return {
        access_token: params.access_token,
        refresh_token: params.refresh_token,
      };
    }
    return null;
  };

  useEffect(() => {
    const handleDeepLink = async (url: string | null) => {
      if (!url) return;
      
      const tokens = extractTokensFromUrl(url);
      if (tokens) {
        try {
          const { error } = await supabase.auth.setSession({
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token,
          });
          
          if (!error) {
            // Force route to reset-password immediately
            router.replace('/(auth)/reset-password');
          }
        } catch (err) {
          console.error('Error setting deep link session:', err);
        }
      }
    };

    // Check initial URL
    Linking.getInitialURL().then((url) => handleDeepLink(url));

    // Listen for incoming URLs
    const subscription = Linking.addEventListener('url', (event) => {
      handleDeepLink(event.url);
    });

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (isLoading || showSplash) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inOnboardingGroup = segments[0] === '(onboarding)';
    const inTenantTabs = segments[0] === '(tenant-tabs)';
    const inLandlordTabs = segments[0] === '(landlord-tabs)';
    const isRoot = !segments[0] || segments[0] === 'index' || segments[0] === '(tabs)';
    const isResetPassword = segments[0] === '(auth)' && segments.length > 1 && segments[1] === 'reset-password';
    const isListingPath = segments[0] === 'listing';

    if (isResetPassword || isListingPath) return;

    // 1. If actively in onboarding, NEVER redirect away unless user is already logged in
    if (inOnboardingGroup) {
      if (user) {
        router.replace(role === 'landlord' ? '/(landlord-tabs)/dashboard' : '/(tenant-tabs)/browse');
      }
      return;
    }

    // 2. If actively in auth screens (sign-in, sign-up), NEVER redirect away unless already logged in
    if (inAuthGroup) {
      if (user) {
        router.replace(role === 'landlord' ? '/(landlord-tabs)/dashboard' : '/(tenant-tabs)/browse');
      }
      return;
    }

    // 3. Logged-out / new user (!user)
    if (!user) {
      // First-time or logged-out user starting at root → go through onboarding
      if (isRoot) {
        router.replace('/(onboarding)/welcome');
        return;
      }
      // Guest browsing tenant-tabs is permitted
      if (inTenantTabs) {
        return;
      }
      // Protected landlord tabs require sign-in
      if (inLandlordTabs) {
        router.replace('/(auth)/sign-in');
        return;
      }
      // Any other screen for logged-out user → welcome screen
      router.replace('/(onboarding)/welcome');
      return;
    }

    // 4. Logged in (user !== null)
    if (user) {
      if (isRoot) {
        router.replace(role === 'landlord' ? '/(landlord-tabs)/dashboard' : '/(tenant-tabs)/browse');
        return;
      }

      // If landlord lands in tenant tabs (or vice versa), correct them
      if (role === 'landlord' && inTenantTabs) {
        router.replace('/(landlord-tabs)/dashboard');
        return;
      }
      if (role === 'tenant' && inLandlordTabs) {
        router.replace('/(tenant-tabs)/browse');
        return;
      }
    }
  }, [user, isLoading, onboardingCompleted, role, segments, showSplash]);

  return (
    <View style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(onboarding)" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tenant-tabs)" />
        <Stack.Screen name="(landlord-tabs)" />
        {/* Keep (tabs) registered so existing deep links don't crash */}
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="listing/[id]" />
        <Stack.Screen name="(landlord)/verify-id" options={{ presentation: 'modal' }} />
      </Stack>

      {(isLoading || showSplash) && (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: splashOpacity, zIndex: 99999 }]}>
          <SplashScreen />
        </Animated.View>
      )}
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <AuthProvider>
          <TabVisibilityProvider>
            <ToastProvider>
              <RootLayoutNav />
            </ToastProvider>
          </TabVisibilityProvider>
        </AuthProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
