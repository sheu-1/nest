import { useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export function useLandlordFollow(landlordId?: string | null, onAuthRedirect?: () => void) {
  const { user } = useAuth();
  const router = useRouter();
  const [followerCount, setFollowerCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  const load = useCallback(async () => {
    if (!landlordId) {
      setFollowerCount(0);
      setIsFollowing(false);
      return;
    }
    try {
      const { count, error } = await supabase
        .from('landlord_followers')
        .select('id', { count: 'exact', head: true })
        .eq('landlord_id', landlordId);

      if (!error) {
        setFollowerCount(count ?? 0);
      }

      if (user && user.id !== landlordId) {
        const { data: row } = await supabase
          .from('landlord_followers')
          .select('id')
          .eq('landlord_id', landlordId)
          .eq('follower_id', user.id)
          .maybeSingle();
        setIsFollowing(!!row);
      } else {
        setIsFollowing(false);
      }
    } catch {
      // Ignore if migration hasn't been applied yet
    }
  }, [landlordId, user]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleFollow = useCallback(async () => {
    if (!landlordId) return;
    if (!user) {
      Alert.alert(
        'Sign In to Follow',
        'Create a free account or sign in to follow property owners and get updates on their listings.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Sign In',
            onPress: () => {
              onAuthRedirect?.();
              router.push('/(auth)/sign-in');
            },
          },
        ]
      );
      return;
    }
    if (user.id === landlordId) {
      Alert.alert('Your Profile', 'You cannot follow yourself.');
      return;
    }
    if (isToggling) return;

    const nextFollowing = !isFollowing;
    setIsFollowing(nextFollowing);
    setFollowerCount(c => Math.max(0, c + (nextFollowing ? 1 : -1)));
    setIsToggling(true);

    try {
      if (nextFollowing) {
        const { error } = await supabase
          .from('landlord_followers')
          .insert({ landlord_id: landlordId, follower_id: user.id });
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('landlord_followers')
          .delete()
          .eq('landlord_id', landlordId)
          .eq('follower_id', user.id);
        if (error) throw error;
      }
    } catch (err: any) {
      // Roll back optimistic state
      setIsFollowing(!nextFollowing);
      setFollowerCount(c => Math.max(0, c + (nextFollowing ? -1 : 1)));
      Alert.alert('Could Not Update Follow', err?.message || 'Please try again.');
    } finally {
      setIsToggling(false);
    }
  }, [landlordId, user, isFollowing, isToggling, onAuthRedirect, router]);

  return { followerCount, isFollowing, isToggling, toggleFollow, refresh: load };
}
