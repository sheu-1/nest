import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
  Animated,
  Dimensions,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth, UserRole } from '../../src/context/AuthContext';
import { Text } from '../../src/components/ui/Typography';
import { COLORS, RADIUS, SPACING } from '../../src/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import NestLogo from '../../src/components/ui/NestLogo';
import { validateEmail, formatKenyanPhoneNumber } from '../../src/utils/authValidation';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function SignUpScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+254');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  // Role is always tenant on this page
  const selectedRole: UserRole = 'tenant';

  // Focus states
  const [isNameFocused, setIsNameFocused] = useState(false);
  const [isEmailFocused, setIsEmailFocused] = useState(false);
  const [isPhoneFocused, setIsPhoneFocused] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);

  const router = useRouter();
  const { signUp, setRole, completeOnboarding, signInWithGoogle } = useAuth();

  // Animation values
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const triggerShake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 40, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 40, useNativeDriver: true }),
    ]).start();
  };

  const handleSignUp = async () => {
    if (!name.trim() || !email.trim() || !phone.trim() || !password) {
      triggerShake();
      Alert.alert('Required Fields', 'Please fill in all standard signup fields.');
      return;
    }
    if (!validateEmail(email)) {
      triggerShake();
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      triggerShake();
      Alert.alert('Invalid Password', 'Password must be at least 6 characters long.');
      return;
    }
    if (!agreeTerms) {
      triggerShake();
      Alert.alert('Terms of Service', 'You must agree to the Terms of Service to continue.');
      return;
    }

    const formattedPhone = formatKenyanPhoneNumber(phone);

    setIsLoading(true);
    try {
      const { error } = await signUp({
        email,
        password,
        options: {
          data: {
            name,
            phone: formattedPhone,
            role: selectedRole,
          },
        },
      });

      if (error) {
        triggerShake();
        Alert.alert('Sign Up Failed', error.message);
      } else {
        // Successful signup: settle chosen role and skip onboarding!
        await setRole(selectedRole); 
        await completeOnboarding();
        
        router.replace('/(tenant-tabs)/browse');
      }
    } catch (e) {
      console.error(e);
      triggerShake();
      Alert.alert('Error', 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      const { error, role: resolvedRole } = await signInWithGoogle(selectedRole);
      if (error) {
        if (error.message !== 'Google Sign In cancelled.') {
          Alert.alert('Google Sign Up Error', error.message);
        }
      } else {
        const finalRole = resolvedRole || selectedRole;
        await setRole(finalRole);
        await completeOnboarding();
        if (finalRole === 'landlord') {
          router.replace('/(landlord-tabs)/dashboard');
        } else {
          router.replace('/(tenant-tabs)/browse');
        }
      }
    } catch (e: any) {
      Alert.alert('Google Sign Up Failed', e?.message || 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const isMobile = SCREEN_WIDTH < 600;

  return (
    <View style={styles.container}>
      {isMobile ? (
        // MOBILE STACKED LAYOUT
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <ScrollView style={styles.mobileScrollView} keyboardShouldPersistTaps="handled">
            <View style={styles.mobileTopHeader}>
              <TouchableOpacity style={styles.mobileBackBtn} onPress={() => router.back()}>
                <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              <NestLogo width={180} textColor="#FFFFFF" centered />
            </View>

          <View style={styles.mobileFormSection}>
            <View style={styles.headerBlock}>
              <Text style={styles.heading}>Create Account</Text>
              <Text style={styles.subheading}>Join Nest to find your perfect home</Text>
            </View>

            {/* Property owner link at top */}
            <TouchableOpacity
              style={styles.ownerBanner}
              onPress={() => router.push('/(auth)/landlord-sign-up')}
            >
              <Ionicons name="business-outline" size={16} color="#0a0501" />
              <Text style={styles.ownerBannerText}>Are you a property owner? <Text style={styles.ownerBannerLink}>Sign up here →</Text></Text>
            </TouchableOpacity>

            <Animated.View style={{ transform: [{ translateX: shakeAnim }], width: '100%' }}>
              {/* Fields */}
              <Text style={styles.label}>Full Name</Text>
              <View style={[styles.inputWrapper, isNameFocused && styles.inputWrapperFocused]}>
                <Ionicons name="person-outline" size={18} color={isNameFocused ? '#0a0501' : '#888888'} />
                <TextInput
                  style={styles.textInput}
                  placeholder="Jane Doe"
                  placeholderTextColor="#CCCCCC"
                  value={name}
                  onChangeText={setName}
                  onFocus={() => setIsNameFocused(true)}
                  onBlur={() => setIsNameFocused(false)}
                />
              </View>

              <Text style={styles.label}>Email Address</Text>
              <View style={[styles.inputWrapper, isEmailFocused && styles.inputWrapperFocused]}>
                <Ionicons name="mail-outline" size={18} color={isEmailFocused ? '#0a0501' : '#888888'} />
                <TextInput
                  style={styles.textInput}
                  placeholder="name@example.com"
                  placeholderTextColor="#CCCCCC"
                  value={email}
                  onChangeText={setEmail}
                  onFocus={() => setIsEmailFocused(true)}
                  onBlur={() => setIsEmailFocused(false)}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>

              <Text style={styles.label}>Phone Number</Text>
              <View style={[styles.inputWrapper, isPhoneFocused && styles.inputWrapperFocused]}>
                <Ionicons name="call-outline" size={18} color={isPhoneFocused ? '#0a0501' : '#888888'} />
                <TextInput
                  style={styles.textInput}
                  placeholder="+254712345678"
                  placeholderTextColor="#CCCCCC"
                  value={phone}
                  onChangeText={setPhone}
                  onFocus={() => setIsPhoneFocused(true)}
                  onBlur={() => setIsPhoneFocused(false)}
                  keyboardType="phone-pad"
                />
              </View>

              <Text style={styles.label}>Password</Text>
              <View style={[styles.inputWrapper, isPasswordFocused && styles.inputWrapperFocused]}>
                <Ionicons name="lock-closed-outline" size={18} color={isPasswordFocused ? '#0a0501' : '#888888'} />
                <TextInput
                  style={styles.textInput}
                  placeholder="••••••••"
                  placeholderTextColor="#CCCCCC"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  onFocus={() => setIsPasswordFocused(true)}
                  onBlur={() => setIsPasswordFocused(false)}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
                  <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color="#888888" />
                </TouchableOpacity>
              </View>

              {/* Checkbox */}
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setAgreeTerms(!agreeTerms)}
                activeOpacity={0.8}
              >
                <View style={[styles.checkbox, agreeTerms && styles.checkboxChecked]}>
                  {agreeTerms && <Ionicons name="checkmark" size={12} color="#FFFFFF" />}
                </View>
                <Text style={styles.checkboxText}>I agree to the Terms of Service</Text>
              </TouchableOpacity>

              <Pressable
                onPress={handleSignUp}
                disabled={isLoading}
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && { transform: [{ scale: 0.98 }] }
                ]}
              >
                <Text style={styles.primaryButtonText}>Sign Up</Text>
              </Pressable>

              <View style={styles.dividerContainer}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or</Text>
                <View style={styles.dividerLine} />
              </View>

              <TouchableOpacity
                style={styles.googleButton}
                onPress={handleGoogleSignIn}
                disabled={isLoading}
                activeOpacity={0.85}
              >
                <Ionicons name="logo-google" size={18} color="#DB4437" style={{ marginRight: 10 }} />
                <Text style={styles.googleButtonText}>Continue with Google</Text>
              </TouchableOpacity>

              <View style={styles.footerLinkRow}>
                <Text style={styles.footerMutedText}>Already have an account? </Text>
                <TouchableOpacity onPress={() => router.replace('/(auth)/sign-in')}>
                  <Text style={styles.linkText}>Sign In</Text>
                </TouchableOpacity>
              </View>

            </Animated.View>
          </View>
        </ScrollView>
        </KeyboardAvoidingView>
      ) : (
        // DESKTOP SPLIT LAYOUT
        <View style={styles.splitScreenContainer}>
          {/* Left Orange Panel */}
          <View style={styles.leftOrangePanel}>
            <NestLogo width={240} textColor="#FFFFFF" centered />
            <Text style={styles.leftTagline}>Find Your Perfect Home</Text>
          </View>

          {/* Right White Form Panel */}
          <View style={styles.rightFormPanel}>
            <ScrollView contentContainerStyle={styles.desktopScrollViewContent} keyboardShouldPersistTaps="handled">
              <View style={{ width: '100%', maxWidth: 440 }}>
                <View style={styles.headerBlock}>
                  <Text style={styles.heading}>Create Account</Text>
                  <Text style={styles.subheading}>Join Nest to find your perfect home</Text>
                </View>

                <Animated.View style={{ transform: [{ translateX: shakeAnim }], width: '100%' }}>
                  <Text style={styles.label}>Full Name</Text>
                  <View style={[styles.inputWrapper, isNameFocused && styles.inputWrapperFocused]}>
                    <Ionicons name="person-outline" size={18} color={isNameFocused ? '#0a0501' : '#888888'} />
                    <TextInput
                      style={styles.textInput}
                      placeholder="Jane Doe"
                      placeholderTextColor="#CCCCCC"
                      value={name}
                      onChangeText={setName}
                      onFocus={() => setIsNameFocused(true)}
                      onBlur={() => setIsNameFocused(false)}
                    />
                  </View>

                  <Text style={styles.label}>Email Address</Text>
                  <View style={[styles.inputWrapper, isEmailFocused && styles.inputWrapperFocused]}>
                    <Ionicons name="mail-outline" size={18} color={isEmailFocused ? '#0a0501' : '#888888'} />
                    <TextInput
                      style={styles.textInput}
                      placeholder="name@example.com"
                      placeholderTextColor="#CCCCCC"
                      value={email}
                      onChangeText={setEmail}
                      onFocus={() => setIsEmailFocused(true)}
                      onBlur={() => setIsEmailFocused(false)}
                      autoCapitalize="none"
                      keyboardType="email-address"
                    />
                  </View>

                  <Text style={styles.label}>Phone Number</Text>
                  <View style={[styles.inputWrapper, isPhoneFocused && styles.inputWrapperFocused]}>
                    <Ionicons name="call-outline" size={18} color={isPhoneFocused ? '#0a0501' : '#888888'} />
                    <TextInput
                      style={styles.textInput}
                      placeholder="+254712345678"
                      placeholderTextColor="#CCCCCC"
                      value={phone}
                      onChangeText={setPhone}
                      onFocus={() => setIsPhoneFocused(true)}
                      onBlur={() => setIsPhoneFocused(false)}
                      keyboardType="phone-pad"
                    />
                  </View>

                  <Text style={styles.label}>Password</Text>
                  <View style={[styles.inputWrapper, isPasswordFocused && styles.inputWrapperFocused]}>
                    <Ionicons name="lock-closed-outline" size={18} color={isPasswordFocused ? '#0a0501' : '#888888'} />
                    <TextInput
                      style={styles.textInput}
                      placeholder="••••••••"
                      placeholderTextColor="#CCCCCC"
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry={!showPassword}
                      onFocus={() => setIsPasswordFocused(true)}
                      onBlur={() => setIsPasswordFocused(false)}
                    />
                    <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
                      <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color="#888888" />
                    </TouchableOpacity>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
                    <TouchableOpacity
                      style={[styles.checkbox, agreeTerms && styles.checkboxChecked]}
                      onPress={() => setAgreeTerms(!agreeTerms)}
                    >
                      {agreeTerms && <Ionicons name="checkmark" size={12} color="#FFFFFF" />}
                    </TouchableOpacity>
                    <Text style={styles.checkboxText}>
                      I agree to the{' '}
                      <Text style={{ color: COLORS.brand, textDecorationLine: 'underline' }} onPress={() => router.push('/(auth)/terms')}>
                        Terms of Service & Privacy Policy
                      </Text>
                    </Text>
                  </View>

                  <Pressable
                    onPress={handleSignUp}
                    disabled={isLoading}
                    style={({ pressed }) => [
                      styles.primaryButton,
                      pressed && { transform: [{ scale: 0.98 }] }
                    ]}
                  >
                    <Text style={styles.primaryButtonText}>Sign Up</Text>
                  </Pressable>

                  <View style={styles.dividerContainer}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>or</Text>
                    <View style={styles.dividerLine} />
                  </View>

                  <TouchableOpacity
                    style={styles.googleButton}
                    onPress={handleGoogleSignIn}
                    disabled={isLoading}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="logo-google" size={18} color="#DB4437" style={{ marginRight: 10 }} />
                    <Text style={styles.googleButtonText}>Continue with Google</Text>
                  </TouchableOpacity>

                  <View style={styles.footerLinkRow}>
                    <Text style={styles.footerMutedText}>Already have an account? </Text>
                    <TouchableOpacity onPress={() => router.replace('/(auth)/sign-in')}>
                      <Text style={styles.linkText}>Sign In</Text>
                    </TouchableOpacity>
                  </View>

                </Animated.View>
              </View>
            </ScrollView>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  // Responsive layout: Desktop Split view
  splitScreenContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  leftOrangePanel: {
    width: '45%',
    backgroundColor: '#0a0501', // Solid orange panel
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  leftTagline: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '300',
    marginTop: 20,
    opacity: 0.8,
  },
  rightFormPanel: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  desktopScrollViewContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 60,
  },

  // Responsive layout: Mobile stacked view
  mobileScrollView: {
    flex: 1,
    backgroundColor: '#FBF7EF',
  },
  mobileTopHeader: {
    height: 180,
    backgroundColor: '#0B6B4F', // Solid brand green
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  mobileBackBtn: {
    position: 'absolute',
    left: 20,
    top: 40,
    padding: 8,
  },
  mobileFormSection: {
    flex: 1,
    backgroundColor: '#FBF7EF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    marginTop: -20,
    padding: 24,
    paddingBottom: 40,
  },

  // Form Components
  headerBlock: {
    marginBottom: 24,
  },
  heading: {
    fontSize: 26,
    fontWeight: '600',
    fontFamily: 'Poppins',
    color: '#16231E',
  },
  subheading: {
    fontSize: 14,
    color: '#5B6B64',
    marginTop: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#16231E',
    marginTop: 14,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E6DFD0',
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 50,
    backgroundColor: '#FFFFFF',
  },
  inputWrapperFocused: {
    borderColor: '#0B6B4F',
    backgroundColor: '#FFFFFF',
  },
  textInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    color: '#16231E',
  },
  eyeBtn: {
    padding: SPACING.xs,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 24,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 1.5,
    borderColor: '#E6DFD0',
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  checkboxChecked: {
    backgroundColor: '#0B6B4F',
    borderColor: '#0B6B4F',
  },
  checkboxText: {
    fontSize: 13,
    color: '#5B6B64',
  },
  linkText: {
    fontSize: 13,
    color: '#0B6B4F',
    fontWeight: '600',
  },
  primaryButton: {
    width: '100%',
    backgroundColor: '#0B6B4F',
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#0B6B4F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  primaryButtonText: {
    color: '#FBF7EF',
    fontSize: 15,
    fontWeight: '600',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E6DFD0',
  },
  dividerText: {
    fontSize: 12,
    color: '#5B6B64',
    marginHorizontal: 12,
  },
  googleButton: {
    width: '100%',
    flexDirection: 'row',
    height: 50,
    borderWidth: 1,
    borderColor: '#E6DFD0',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  googleButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#16231E',
  },
  footerLinkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 20,
  },
  footerMutedText: {
    fontSize: 13,
    color: '#5B6B64',
  },
  roleToggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#DCE9E2',
    borderRadius: 12,
    padding: 3,
    marginBottom: 16,
    marginTop: 4,
  },
  roleTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
  },
  roleTabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0B6B4F',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  roleTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0B6B4F',
  },
  roleTabTextActive: {
    color: '#0B6B4F',
    fontWeight: '600',
  },
  ownerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#DCE9E2',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#B2D4C6',
    marginBottom: 20,
  },
  ownerBannerText: {
    flex: 1,
    fontSize: 13,
    color: '#16231E',
  },
  ownerBannerLink: {
    color: '#0B6B4F',
    fontWeight: '600',
  },
});
