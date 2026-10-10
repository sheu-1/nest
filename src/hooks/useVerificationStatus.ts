import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { VerificationStatusType } from '../components/ui/VerificationBadge';

interface VerificationRecord {
  status: VerificationStatusType;
  extracted_name: string | null;
  rejection_reason: string | null;
  verified_phone: string | null;
  created_at: string | null;
  updated_at: string | null;
}

interface UseVerificationStatusReturn {
  status: VerificationStatusType;
  record: VerificationRecord | null;
  isLoading: boolean;
  refresh: () => Promise<void>;
}

export function useVerificationStatus(): UseVerificationStatusReturn {
  const { user } = useAuth();
  const [status, setStatus] = useState<VerificationStatusType>('unverified');
  const [record, setRecord] = useState<VerificationRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchStatus = useCallback(async () => {
    if (!user) {
      setStatus('unverified');
      setRecord(null);
      setIsLoading(false);
      return;
    }

    try {
      // Read profile verification_status + verified_phone (fast)
      const { data: profile } = await supabase
        .from('profiles')
        .select('verification_status, verified_phone')
        .eq('id', user.id)
        .single();

      const profileStatus = (profile?.verification_status ?? 'unverified') as VerificationStatusType;
      setStatus(profileStatus);

      // Also fetch the latest verification record for rejection reason / extracted name
      const { data: verif } = await supabase
        .from('id_verifications')
        .select('status, extracted_name, rejection_reason, created_at, updated_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (verif) {
        setRecord({
          ...verif as VerificationRecord,
          verified_phone: profile?.verified_phone ?? null,
        });
      } else if (profile?.verified_phone) {
        // Phone-only verification path — no id_verifications row
        setRecord({
          status: profileStatus,
          extracted_name: null,
          rejection_reason: null,
          verified_phone: profile.verified_phone,
          created_at: null,
          updated_at: null,
        });
      }
    } catch (err) {
      console.warn('useVerificationStatus fetch error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Initial fetch
  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  // Realtime subscription — auto-refresh when profiles row changes
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`profile-verification-${user.id}-${Date.now()}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${user.id}`,
        },
        (payload) => {
          const newStatus = payload.new?.verification_status as VerificationStatusType;
          if (newStatus) setStatus(newStatus);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  return { status, record, isLoading, refresh: fetchStatus };
}
