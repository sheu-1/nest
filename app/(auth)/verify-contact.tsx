import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../src/components/ui/Typography';
import { COLORS, SPACING, RADIUS } from '../../src/constants/theme';
import { supabase } from '../../src/lib/supabase';

export default function VerifyContact() {
  const router = useRouter();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async () => {
    if (otp.length < 6) {
      Alert.alert('Invalid Code', 'Please enter the 6-digit code we sent you.');
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        type: 'sms',
        token: otp,
        phone: '',   // phone comes from session context; update as needed
      });
      if (error) throw error;
      router.replace('/(tabs)/browse');
    } catch (err: any) {
      Alert.alert('Verification Failed', err.message ?? 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity style={styles.back} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={24} color={COLORS.brand} />
      </TouchableOpacity>

      <View style={styles.inner}>
        <View style={styles.iconWrap}>
          <Ionicons name="shield-checkmark" size={52} color={COLORS.brand} />
        </View>
        <Text style={styles.title}>Verify your contact</Text>
        <Text style={styles.subtitle}>
          Enter the 6-digit code we sent to your phone or email.
        </Text>

        <TextInput
          style={styles.input}
          value={otp}
          onChangeText={setOtp}
          keyboardType="number-pad"
          maxLength={6}
          placeholder="------"
          placeholderTextColor={COLORS.secondaryText + '55'}
          textAlign="center"
        />

        <TouchableOpacity
          style={[styles.button, loading && { opacity: 0.6 }]}
          onPress={handleVerify}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Verify</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  back: { padding: SPACING.md },
  inner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    gap: SPACING.lg,
  },
  iconWrap: {
    width: 96,
    height: 96,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: 26,
    fontFamily: 'Inter_700Bold',
    color: COLORS.brand,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: COLORS.secondaryText,
    textAlign: 'center',
    lineHeight: 22,
    opacity: 0.8,
  },
  input: {
    width: '100%',
    height: 60,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.secondaryText,
    fontSize: 28,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 12,
    paddingHorizontal: SPACING.lg,
  },
  button: {
    backgroundColor: COLORS.brand,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.full,
    width: '100%',
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
  },
});
