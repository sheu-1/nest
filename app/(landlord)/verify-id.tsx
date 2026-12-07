import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  Animated,
  Keyboard,
  Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as WebBrowser from 'expo-web-browser';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../src/components/ui/Typography';
import { COLORS, SPACING, RADIUS } from '../../src/constants/theme';
import { useTheme } from '../../src/hooks/useTheme';
import { useAuth } from '../../src/context/AuthContext';
import { supabase } from '../../src/lib/supabase';
import { useVerificationStatus } from '../../src/hooks/useVerificationStatus';
import { VerificationBadge } from '../../src/components/ui/VerificationBadge';

type ScreenStep = 'status' | 'method_pick' | 'id_upload' | 'phone_input' | 'otp_input' | 'success';

const OTP_LENGTH = 6;
const RESEND_WAIT = 60;

// ─── Format helpers ───────────────────────────────────────────────────────────
const formatToE164 = (raw: string): string => {
  const cleaned = raw.replace(/\D/g, '');
  if (cleaned.startsWith('0') && cleaned.length === 10) return '+254' + cleaned.slice(1);
  if (cleaned.startsWith('254') && cleaned.length === 12) return '+' + cleaned;
  if (cleaned.length === 9) return '+254' + cleaned;
  return '+254' + cleaned; // best-effort fallback
};

const maskPhone = (e164: string) => {
  // Show +254 7XX *** ***
  if (e164.length < 10) return e164;
  return e164.slice(0, 7) + ' *** ' + e164.slice(-3);
};

// ─── OTP Box Input ────────────────────────────────────────────────────────────
const OtpInput = ({
  value,
  onChange,
}: {
  value: string[];
  onChange: (digits: string[]) => void;
}) => {
  const refs = useRef<(TextInput | null)[]>(Array(OTP_LENGTH).fill(null));

  const focus = (i: number) => refs.current[i]?.focus();

  const handleChange = (text: string, i: number) => {
    // Handle paste of full code
    if (text.length > 1) {
      const pasted = text.replace(/\D/g, '').slice(0, OTP_LENGTH);
      const filled = [...pasted.split(''), ...Array(OTP_LENGTH).fill('')].slice(0, OTP_LENGTH);
      onChange(filled);
      focus(Math.min(pasted.length, OTP_LENGTH - 1));
      return;
    }
    const digit = text.replace(/\D/g, '');
    const next = [...value];
    next[i] = digit;
    onChange(next);
    if (digit && i < OTP_LENGTH - 1) focus(i + 1);
  };

  const handleKeyPress = (key: string, i: number) => {
    if (key === 'Backspace' && !value[i] && i > 0) focus(i - 1);
  };

  return (
    <View style={otpStyles.row}>
      {value.map((digit, i) => (
        <TextInput
          key={i}
          ref={ref => { refs.current[i] = ref; }}
          style={[otpStyles.box, digit ? otpStyles.boxFilled : null]}
          value={digit}
          onChangeText={text => handleChange(text, i)}
          onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, i)}
          keyboardType="number-pad"
          maxLength={6}
          textAlign="center"
          selectionColor={COLORS.brand}
          autoFocus={i === 0}
        />
      ))}
    </View>
  );
};

const otpStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xl,
  },
  box: {
    width: 48,
    height: 56,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    color: COLORS.text,
  },
  boxFilled: {
    borderColor: COLORS.brand,
    backgroundColor: 'rgba(255,111,0,0.08)',
  },
});

// ─── Progress Dots ────────────────────────────────────────────────────────────
const ProgressDots = ({ step }: { step: ScreenStep }) => {
  const steps: ScreenStep[] = ['phone_input', 'otp_input', 'success'];
  const current = steps.indexOf(step);
  if (current < 0) return null;
  return (
    <View style={dotStyles.row}>
      {steps.map((_, i) => (
        <View
          key={i}
          style={[
            dotStyles.dot,
            i <= current ? dotStyles.dotActive : null,
          ]}
        />
      ))}
    </View>
  );
};

const dotStyles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6, marginBottom: SPACING.xl, justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.border },
  dotActive: { backgroundColor: COLORS.brand, width: 20 },
});

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function VerifyIdScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { colors } = useTheme();
  const { status, record, isLoading: statusLoading, refresh } = useVerificationStatus();

  const [step, setStep] = useState<ScreenStep>('status');
  const [phone, setPhone] = useState('');
  const [e164Phone, setE164Phone] = useState('');
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [isLoading, setIsLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ID photo upload state
  const [selectedDocType, setSelectedDocType] = useState<'national_id' | 'passport' | 'drivers_license'>('national_id');
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [docNumberInput, setDocNumberInput] = useState('');
  const [diditLoading, setDiditLoading] = useState(false);

  // ── Didit KYC Verification (Free automated check) ────────────────────────────
  const handleStartDiditVerification = async () => {
    if (!user) return;
    setDiditLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('didit-create-session', {
        body: { documentType: selectedDocType },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      if (data?.status === 'verified') {
        await refresh();
        setStep('success');
        return;
      }

      if (!data?.url) {
        throw new Error('Could not obtain verification link from Didit.');
      }

      await WebBrowser.openAuthSessionAsync(
        data.url,
        'nest-app://(landlord)/verify-id',
      );

      // Refresh status from Supabase after returning from Didit
      await refresh();
      setStep('status');
    } catch (err: any) {
      console.error('Didit start error:', err);
      Alert.alert(
        'Verification Unavailable',
        err?.message || 'Could not start Didit verification. You can still upload your ID photo below for free review.',
      );
    } finally {
      setDiditLoading(false);
    }
  };

  // Pulse animation for success icon
  const pulseAnim = useRef(new Animated.Value(0.85)).current;
  useEffect(() => {
    if (step === 'success') {
      Animated.spring(pulseAnim, { toValue: 1, friction: 4, tension: 60, useNativeDriver: true }).start();
    }
  }, [step]);

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  const startResendTimer = () => {
    setResendTimer(RESEND_WAIT);
    timerRef.current = setInterval(() => {
      setResendTimer(prev => {
        if (prev <= 1) { clearInterval(timerRef.current!); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  // ── Send OTP ────────────────────────────────────────────────────────────────
  const handleSendOtp = async () => {
    Keyboard.dismiss();
    const raw = phone.trim();
    if (raw.replace(/\D/g, '').length < 9) {
      Alert.alert('Invalid Number', 'Please enter a valid Kenyan phone number (e.g. 0712 345 678).');
      return;
    }
    const formatted = formatToE164(raw);
    setE164Phone(formatted);
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ phone: formatted });
      if (error) throw error;
      setStep('otp_input');
      startResendTimer();
    } catch (err: any) {
      const msg: string = err?.message ?? 'Failed to send SMS code.';
      if (msg.toLowerCase().includes('phone provider') || msg.toLowerCase().includes('not enabled')) {
        Alert.alert(
          'Phone Auth Not Enabled',
          'Enable Phone Auth in your Supabase dashboard:\nAuthentication → Providers → Phone → Enable\nThen configure a free Africa\'s Talking or Twilio account.',
        );
      } else {
        Alert.alert('Error Sending Code', msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // ── Verify OTP ──────────────────────────────────────────────────────────────
  const handleVerifyOtp = async () => {
    Keyboard.dismiss();
    const token = otp.join('');
    if (token.length < OTP_LENGTH) {
      Alert.alert('Incomplete Code', 'Please enter all 6 digits of your verification code.');
      return;
    }
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        phone: e164Phone,
        token,
        type: 'phone_change',
      });
      if (error) throw error;

      // Mark as verified in the profiles table
      const { error: profileErr } = await supabase
        .from('profiles')
        .update({ verification_status: 'verified', verified_phone: e164Phone })
        .eq('id', user!.id);
      if (profileErr) throw profileErr;

      await refresh();
      setStep('success');
    } catch (err: any) {
      const msg: string = err?.message ?? 'The code was incorrect or has expired.';
      Alert.alert('Verification Failed', msg + '\n\nPlease check the code and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Resend / go back to re-enter phone ─────────────────────────────────────
  const handleResend = () => {
    setOtp(Array(OTP_LENGTH).fill(''));
    setStep('phone_input');
    if (timerRef.current) clearInterval(timerRef.current);
  };

  // ── Pick & Upload ID photo ────────────────────────────────────────────────
  const handlePickIdPhoto = async () => {
    const { status: permStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permStatus !== 'granted') {
      Alert.alert('Permission Required', 'Please allow access to your photo library.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setSelectedImageUri(result.assets[0].uri);
    }
  };

  const handleCaptureIdPhoto = async () => {
    const { status: camStatus } = await ImagePicker.requestCameraPermissionsAsync();
    if (camStatus !== 'granted') {
      Alert.alert('Permission Required', 'Please allow camera access.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.85,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setSelectedImageUri(result.assets[0].uri);
    }
  };

  const handleSubmitIdPhoto = async () => {
    if (!selectedImageUri || !user) return;
    setIsLoading(true);
    try {
      // Determine extension & MIME type
      // Support jpg, jpeg, png, heic, heif, webp, pdf
      const rawExt = selectedImageUri.split('.').pop()?.toLowerCase() ?? 'jpg';
      // Normalise heif → heic for storage; everything else pass-through
      const fileExt = rawExt === 'heif' ? 'heic' : rawExt;
      const mimeMap: Record<string, string> = {
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        png: 'image/png',
        heic: 'image/heic',
        heif: 'image/heic',
        webp: 'image/webp',
        pdf: 'application/pdf',
      };
      const mimeType = mimeMap[fileExt] ?? `image/${fileExt}`;
      const filePath = `${user.id}/id-document-${Date.now()}.${fileExt}`;

      // Read file as base64, then convert to Uint8Array for upload
      // This avoids the "unsupported formDataPart" error from broken RN FormData
      const { readAsStringAsync, EncodingType } = await import('expo-file-system/legacy');
      const base64 = await readAsStringAsync(selectedImageUri, {
        encoding: EncodingType.Base64,
      });

      // Convert base64 → Uint8Array
      const binaryStr = atob(base64);
      const bytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }

      const { error: uploadError } = await supabase.storage
        .from('id-documents')
        .upload(filePath, bytes, {
          contentType: mimeType,
          upsert: true,
        });

      if (uploadError) throw uploadError;

      // Upsert id_verifications record → pending
      const { error: verifError } = await supabase
        .from('id_verifications')
        .upsert({
          user_id: user.id,
          document_type: selectedDocType,
          extracted_id_number: docNumberInput.trim() || null,
          status: 'pending',
          storage_path: filePath,
          raw_response: { method: 'free_manual_upload', timestamp: new Date().toISOString() },
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' });

      if (verifError) throw verifError;

      // Update profile status → pending (and id_number if entered)
      const profileUpdates: Record<string, any> = { verification_status: 'pending' };
      if (docNumberInput.trim()) {
        profileUpdates.id_number = docNumberInput.trim();
      }
      await supabase
        .from('profiles')
        .update(profileUpdates)
        .eq('id', user.id);

      await refresh();
      setStep('success');
    } catch (err: any) {
      console.error('ID upload error:', err);
      Alert.alert('Upload Failed', err?.message ?? 'Could not upload your document. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // ── Loading gate ────────────────────────────────────────────────────────────
  if (statusLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.accent} style={{ flex: 1 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <View style={[styles.header, { backgroundColor: colors.background, borderBottomColor: colors.hairline }]}>
        <TouchableOpacity onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.surfaceAlt }]} hitSlop={14}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text variant="h2" bold color={colors.text}>Verification</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* ── STEP: STATUS ───────────────────────────────────────────────────── */}
      {step === 'status' && (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.statusCard}>
            {/* Icon ring */}
            <View style={[
              styles.iconRing,
              status === 'verified' ? styles.iconRingBrand :
                status === 'pending' ? styles.iconRingAmber : styles.iconRingGray,
            ]}>
              <Ionicons
                name={
                  status === 'verified' ? 'phone-portrait' :
                    status === 'pending' ? 'time' : 'shield-outline'
                }
                size={44}
                color={
                  status === 'verified' ? COLORS.brand :
                    status === 'pending' ? '#FFA500' : COLORS.secondaryText
                }
              />
            </View>

            <Text variant="h2" bold style={styles.statusTitle}>
              {status === 'verified' ? 'Identity Verified ✓' :
                status === 'pending' ? 'Under Review' :
                  status === 'rejected' ? 'Verification Failed' :
                    'Verify Your Identity'}
            </Text>

            <VerificationBadge status={status} />

            <Text variant="body" color={COLORS.secondaryText} style={styles.statusDesc}>
              {status === 'verified'
                ? 'Your profile and listings display the blue ✓ verified badge.'
                : status === 'pending'
                  ? 'Your verification is under review. You can keep posting listings while we review it.'
                  : status === 'rejected'
                    ? (record?.rejection_reason || 'Verification was not approved. You can retry anytime with a clearer photo or still list without the badge.')
                    : 'Verification is completely free and optional. You can post listings without verifying, or verify your ID to earn the blue ✓ badge on your profile and listings.'}
            </Text>

            {status === 'unverified' && (
              <View style={styles.infoBox}>
                <Ionicons name="lock-closed-outline" size={16} color={COLORS.brand} />
                <Text variant="small" color={COLORS.secondaryText} style={{ flex: 1, marginLeft: 10, lineHeight: 20 }}>
                  Your data is private & encrypted. Only you can see your verification documents.
                </Text>
              </View>
            )}

            {status !== 'verified' && (
              <TouchableOpacity style={styles.primaryBtn} onPress={() => setStep('method_pick')} activeOpacity={0.85}>
                <Ionicons name="shield-checkmark-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
                <Text variant="body" bold style={{ color: '#fff' }}>
                  {status === 'rejected' ? 'Try Again' : 'Verify My Identity'}
                </Text>
              </TouchableOpacity>
            )}


            {status === 'verified' && (
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: COLORS.accent }]}
                onPress={() => router.back()}
                activeOpacity={0.85}
              >
                <Text variant="body" bold style={{ color: COLORS.brand }}>Back to Posting ↗</Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      )}
      {/* ── STEP: METHOD PICKER ─────────────────────────────────────────────── */}
      {step === 'method_pick' && (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text variant="h3" bold style={styles.stepTitle}>Get Your Verified Badge (Free)</Text>
          <Text variant="body" color={COLORS.secondaryText} style={styles.stepDesc}>
            Verification is 100% free and optional. Choose how to verify your identity to display the blue ✓ badge on your profile and listings.
          </Text>

          {/* Option 1: Didit Automated KYC — instant & free */}
          <TouchableOpacity
            style={[styles.methodCard, { borderColor: '#1877F2' }]}
            onPress={handleStartDiditVerification}
            disabled={diditLoading}
            activeOpacity={0.82}
          >
            <View style={[styles.methodIcon, { backgroundColor: '#E8F4FD' }]}>
              {diditLoading ? (
                <ActivityIndicator size="small" color="#1877F2" />
              ) : (
                <Ionicons name="shield-checkmark" size={28} color="#1877F2" />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Text variant="body" bold>Instant ID Check (Didit)</Text>
                <View style={[styles.instantBadge, { backgroundColor: '#1877F2' }]}>
                  <Text variant="small" bold style={{ color: '#fff', fontSize: 10 }}>FREE · INSTANT ✓</Text>
                </View>
              </View>
              <Text variant="small" color={COLORS.secondaryText} style={{ marginTop: 3, lineHeight: 18 }}>
                Verify in ~1 minute with your ID & selfie via Didit. Earn your blue ✓ badge automatically.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.secondaryText} />
          </TouchableOpacity>

          {/* Option 2: ID Photo Upload — free admin review */}
          <TouchableOpacity style={styles.methodCard} onPress={() => setStep('id_upload')} activeOpacity={0.82}>
            <View style={[styles.methodIcon, { backgroundColor: '#ECFDF5' }]}>
              <Ionicons name="card" size={28} color="#0B6B4F" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Text variant="body" bold>Manual ID Upload</Text>
                <View style={[styles.instantBadge, { backgroundColor: '#0B6B4F' }]}>
                  <Text variant="small" bold style={{ color: '#fff', fontSize: 10 }}>FREE · REVIEW</Text>
                </View>
              </View>
              <Text variant="small" color={COLORS.secondaryText} style={{ marginTop: 3, lineHeight: 18 }}>
                Upload your National ID, Passport, or License for free team review.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.secondaryText} />
          </TouchableOpacity>

          {/* Option 2: Phone OTP — optional if enabled */}
          <TouchableOpacity style={styles.methodCard} onPress={() => setStep('phone_input')} activeOpacity={0.82}>
            <View style={[styles.methodIcon, { backgroundColor: 'rgba(255,111,0,0.12)' }]}>
              <Ionicons name="phone-portrait" size={28} color={COLORS.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Text variant="body" bold>Phone SMS Code</Text>
                <View style={styles.instantBadge}>
                  <Text variant="small" bold style={{ color: '#fff', fontSize: 10 }}>SMS OTP</Text>
                </View>
              </View>
              <Text variant="small" color={COLORS.secondaryText} style={{ marginTop: 3, lineHeight: 18 }}>
                Verify with a 6-digit SMS code sent to your Kenyan phone number.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.secondaryText} />
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setStep('status')} style={{ alignSelf: 'center', marginTop: SPACING.lg }}>
            <Text variant="small" color={COLORS.secondaryText}>← Back</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* ── STEP: ID PHOTO UPLOAD ───────────────────────────────────────────── */}
      {step === 'id_upload' && (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text variant="h3" bold style={styles.stepTitle}>Upload ID Document</Text>
          <Text variant="body" color={COLORS.secondaryText} style={styles.stepDesc}>
            Take a clear photo of your National ID, Passport, or Driver's License placed flat on a surface.
          </Text>

          {/* Document type selector */}
          <Text variant="small" bold style={{ marginBottom: SPACING.sm, color: COLORS.text }}>Document Type</Text>
          <View style={styles.docTypeRow}>
            {([
              ['national_id', 'National ID'],
              ['passport', 'Passport'],
              ['drivers_license', "Driver's Lic."],
            ] as const).map(([val, label]) => (
              <TouchableOpacity
                key={val}
                style={[styles.docTypeChip, selectedDocType === val && styles.docTypeChipActive]}
                onPress={() => setSelectedDocType(val)}
              >
                <Text variant="small" bold style={{ color: selectedDocType === val ? '#fff' : COLORS.secondaryText }}>
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text variant="small" bold style={{ marginBottom: SPACING.xs, color: COLORS.text }}>ID / Document Number (Optional)</Text>
          <TextInput
            style={[styles.phoneRow, { paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm + 4, fontSize: 15, color: COLORS.text, marginBottom: SPACING.lg }]}
            placeholder="e.g. 12345678 or Passport No."
            placeholderTextColor={COLORS.secondaryText}
            value={docNumberInput}
            onChangeText={setDocNumberInput}
            autoCapitalize="characters"
          />

          {/* Image preview / pick area */}
          {selectedImageUri ? (
            <View style={styles.imagePreviewContainer}>
              <Image source={{ uri: selectedImageUri }} style={styles.imagePreview} resizeMode="cover" />
              <TouchableOpacity style={styles.changePhotoBtn} onPress={() => setSelectedImageUri(null)}>
                <Ionicons name="close-circle" size={26} color="#fff" />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.pickArea}>
              <Ionicons name="card-outline" size={52} color={COLORS.secondaryText} style={{ marginBottom: SPACING.md }} />
              <Text variant="body" color={COLORS.secondaryText} style={{ textAlign: 'center', marginBottom: SPACING.lg, lineHeight: 22 }}>
                Stored in a private, encrypted bucket.{'\n'}Only our verification team can access it.
              </Text>
              <View style={styles.pickBtnRow}>
                <TouchableOpacity style={styles.pickBtn} onPress={handleCaptureIdPhoto}>
                  <Ionicons name="camera-outline" size={22} color={COLORS.brand} />
                  <Text variant="small" bold style={{ color: COLORS.brand, marginTop: 4 }}>Camera</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.pickBtn} onPress={handlePickIdPhoto}>
                  <Ionicons name="images-outline" size={22} color={COLORS.brand} />
                  <Text variant="small" bold style={{ color: COLORS.brand, marginTop: 4 }}>Gallery</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <TouchableOpacity
            style={[styles.primaryBtn, { marginTop: SPACING.xl }, (!selectedImageUri || isLoading) && styles.btnDisabled]}
            onPress={handleSubmitIdPhoto}
            disabled={!selectedImageUri || isLoading}
            activeOpacity={0.85}
          >
            {isLoading
              ? <ActivityIndicator color="#fff" size="small" />
              : <>
                <Ionicons name="cloud-upload-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
                <Text variant="body" bold style={{ color: '#fff' }}>Submit for Review</Text>
              </>
            }
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setStep('method_pick')} style={{ alignSelf: 'center', marginTop: SPACING.lg }}>
            <Text variant="small" color={COLORS.secondaryText}>← Choose different method</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* ── STEP: PHONE INPUT ──────────────────────────────────────────────── */}
      {step === 'phone_input' && (

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <ProgressDots step={step} />

          <Text variant="h3" bold style={styles.stepTitle}>Your Phone Number</Text>
          <Text variant="body" color={COLORS.secondaryText} style={styles.stepDesc}>
            We'll send a 6-digit verification code via SMS. Standard rates may apply.
          </Text>

          {/* Phone input row */}
          <View style={styles.phoneRow}>
            <View style={styles.countryBadge}>
              <Text variant="body" bold style={{ color: COLORS.text, letterSpacing: 0.5 }}>🇰🇪 +254</Text>
            </View>
            <TextInput
              style={styles.phoneInput}
              placeholder="7XX XXX XXX"
              placeholderTextColor={COLORS.secondaryText}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              maxLength={12}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleSendOtp}
              selectionColor={COLORS.brand}
            />
          </View>

          <Text variant="small" color={COLORS.secondaryText} style={styles.hint}>
            Enter your number starting with 07, 01, or just the 9 digits after the country code
          </Text>

          <TouchableOpacity
            style={[styles.primaryBtn, (isLoading || phone.replace(/\D/g, '').length < 9) && styles.btnDisabled]}
            onPress={handleSendOtp}
            disabled={isLoading || phone.replace(/\D/g, '').length < 9}
            activeOpacity={0.85}
          >
            {isLoading
              ? <ActivityIndicator color="#fff" size="small" />
              : <>
                <Text variant="body" bold style={{ color: '#fff' }}>Send Verification Code</Text>
                <Ionicons name="send" size={16} color="#fff" style={{ marginLeft: 8 }} />
              </>
            }
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* ── STEP: OTP INPUT ────────────────────────────────────────────────── */}
      {step === 'otp_input' && (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <ProgressDots step={step} />

          <Text variant="h3" bold style={styles.stepTitle}>Enter the Code</Text>
          <Text variant="body" color={COLORS.secondaryText} style={styles.stepDesc}>
            A 6-digit code was sent to{' '}
            <Text variant="body" bold style={{ color: COLORS.brand }}>{maskPhone(e164Phone)}</Text>
          </Text>

          <OtpInput value={otp} onChange={setOtp} />

          <TouchableOpacity
            style={[styles.primaryBtn, (isLoading || otp.join('').length < OTP_LENGTH) && styles.btnDisabled]}
            onPress={handleVerifyOtp}
            disabled={isLoading || otp.join('').length < OTP_LENGTH}
            activeOpacity={0.85}
          >
            {isLoading
              ? <ActivityIndicator color="#fff" size="small" />
              : <>
                <Ionicons name="checkmark-circle-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
                <Text variant="body" bold style={{ color: '#fff' }}>Verify Code</Text>
              </>
            }
          </TouchableOpacity>

          {/* Resend / change number */}
          <TouchableOpacity
            style={styles.resendRow}
            onPress={resendTimer === 0 ? handleResend : undefined}
            disabled={resendTimer > 0}
            activeOpacity={0.7}
          >
            <Ionicons
              name="refresh-outline"
              size={14}
              color={resendTimer > 0 ? COLORS.secondaryText : COLORS.brand}
              style={{ marginRight: 5 }}
            />
            <Text variant="small" style={{ color: resendTimer > 0 ? COLORS.secondaryText : COLORS.brand }}>
              {resendTimer > 0 ? `Resend or change number in ${resendTimer}s` : 'Change number or resend code'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* ── STEP: SUCCESS ──────────────────────────────────────────────────── */}
      {step === 'success' && (
        <View style={styles.centeredFlex}>
          <Animated.View style={[
            styles.iconRing,
            selectedImageUri
              ? { backgroundColor: '#E8F4FD', borderColor: '#B3D9F8' }
              : styles.iconRingBrand,
            { transform: [{ scale: pulseAnim }] },
          ]}>
            <Ionicons
              name={selectedImageUri ? 'time' : 'checkmark-circle'}
              size={60}
              color={selectedImageUri ? '#1877F2' : COLORS.brand}
            />
          </Animated.View>

          <Text variant="h2" bold style={{ marginTop: SPACING.xl, textAlign: 'center' }}>
            {selectedImageUri ? 'Document Submitted! 📄' : 'All Done! 🎉'}
          </Text>
          <Text variant="body" color={COLORS.secondaryText} style={styles.statusDesc}>
            {selectedImageUri
              ? "Your ID document is under review. We'll verify it within 24 hours — once approved, your listings will show the blue ✓ verified badge!"
              : 'Your phone number is verified. You can now post and manage property listings on Nest.'}
          </Text>

          <View style={[styles.infoBox, selectedImageUri && { backgroundColor: '#EEF6FD', borderColor: '#B3D9F8' }]}>
            <Ionicons
              name={selectedImageUri ? 'lock-closed' : 'phone-portrait'}
              size={16}
              color={selectedImageUri ? '#1877F2' : COLORS.brand}
            />
            <Text variant="small" bold style={{ color: selectedImageUri ? '#1877F2' : COLORS.brand, marginLeft: 10, flex: 1 }}>
              {selectedImageUri
                ? 'Stored securely · Private · Admin-only access'
                : maskPhone(e164Phone)}
            </Text>
            {!selectedImageUri && (
              <Ionicons name="checkmark-circle" size={14} color={COLORS.brand} style={{ marginLeft: 6 }} />
            )}
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={() => router.back()} activeOpacity={0.85}>
            <Ionicons name="home-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
            <Text variant="body" bold style={{ color: '#fff' }}>
              {selectedImageUri ? 'Back to Listings' : 'Start Posting Listings'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(255,111,0,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingTop: SPACING.xl,
    flexGrow: 1,
  },
  centeredFlex: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
  },

  // ── Status card ─────────────────────────────────────────────────────────────
  statusCard: {
    alignItems: 'center',
    paddingTop: SPACING.lg,
  },
  iconRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
    borderWidth: 1.5,
  },
  iconRingBrand: {
    backgroundColor: 'rgba(255,111,0,0.10)',
    borderColor: 'rgba(255,111,0,0.30)',
  },
  iconRingAmber: {
    backgroundColor: 'rgba(255,165,0,0.10)',
    borderColor: 'rgba(255,165,0,0.30)',
  },
  iconRingGray: {
    backgroundColor: 'rgba(160,160,160,0.08)',
    borderColor: 'rgba(160,160,160,0.20)',
  },
  statusTitle: {
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  statusDesc: {
    textAlign: 'center',
    lineHeight: 22,
    marginTop: SPACING.md,
    marginBottom: SPACING.lg,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,111,0,0.06)',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(255,111,0,0.18)',
    padding: SPACING.md,
    marginBottom: SPACING.xl,
    width: '100%',
  },

  // ── Steps ───────────────────────────────────────────────────────────────────
  stepTitle: {
    marginBottom: SPACING.sm,
  },
  stepDesc: {
    lineHeight: 22,
    marginBottom: SPACING.xl,
  },

  // ── Phone input ─────────────────────────────────────────────────────────────
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    marginBottom: SPACING.sm,
  },
  countryBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
    backgroundColor: COLORS.accent,
  },
  phoneInput: {
    flex: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
    color: COLORS.text,
    letterSpacing: 1,
  },
  hint: {
    marginBottom: SPACING.xl,
    lineHeight: 18,
  },

  // ── Resend ──────────────────────────────────────────────────────────────────
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.lg,
    paddingVertical: SPACING.sm,
  },

  // ── Primary button ──────────────────────────────────────────────────────────
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.brand,
    borderRadius: RADIUS.md,
    paddingVertical: 16,
    paddingHorizontal: SPACING.lg,
    width: '100%',
    shadowColor: COLORS.brand,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  btnDisabled: {
    opacity: 0.45,
  },

  // ── Method picker cards ─────────────────────────────────────────────────────
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  methodIcon: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  instantBadge: {
    backgroundColor: COLORS.brand,
    borderRadius: RADIUS.full,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },

  // ── Doc type chips ───────────────────────────────────────────────────────────
  docTypeRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
    flexWrap: 'wrap',
  },
  docTypeChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  docTypeChipActive: {
    backgroundColor: COLORS.brand,
    borderColor: COLORS.brand,
  },

  // ── Image pick area ──────────────────────────────────────────────────────────
  pickArea: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.card,
    marginBottom: SPACING.sm,
  },
  pickBtnRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  pickBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,111,0,0.08)',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(255,111,0,0.2)',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    minWidth: 110,
  },

  // ── Image preview ────────────────────────────────────────────────────────────
  imagePreviewContainer: {
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    marginBottom: SPACING.sm,
    position: 'relative',
  },
  imagePreview: {
    width: '100%',
    height: 220,
    borderRadius: RADIUS.lg,
  },
  changePhotoBtn: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: RADIUS.full,
    padding: 2,
  },
});

