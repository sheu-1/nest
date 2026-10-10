import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert, ActivityIndicator, Modal, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../../src/components/ui/Typography';
import { SPACING, RADIUS } from '../../src/constants/theme';
import { useTheme } from '../../src/hooks/useTheme';
import { PostListingForm } from '../../src/components/forms/PostListingForm';
import { useAuth } from '../../src/context/AuthContext';
import { supabase } from '../../src/lib/supabase';
import { useToast } from '../../src/context/ToastContext';
import { Ionicons } from '@expo/vector-icons';
import { useVerificationStatus } from '../../src/hooks/useVerificationStatus';

export default function LandlordPostScreen() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const { editId } = useLocalSearchParams();
  const { colors } = useTheme();
  const { status: verificationStatus, isLoading: verifLoading } = useVerificationStatus();
  
  const [formKey, setFormKey] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [initialData, setInitialData] = useState<any>(null);
  const [isLoadingEdit, setIsLoadingEdit] = useState(!!editId);

  useEffect(() => {
    const fetchEditData = async () => {
      if (!editId) {
        setIsLoadingEdit(false);
        return;
      }
      try {
        const { data, error } = await supabase
          .from('listings')
          .select('*')
          .eq('id', editId)
          .single();
        if (error) throw error;
        setInitialData(data);
      } catch (err: any) {
        Alert.alert('Error', 'Failed to load listing for editing');
        router.back();
      } finally {
        setIsLoadingEdit(false);
      }
    };
    fetchEditData();
  }, [editId]);

  const handleSubmit = async (data: any) => {
    if (!user) { Alert.alert('Error', 'Not signed in'); return; }

    if (verificationStatus !== 'verified') {
      router.push('/(landlord)/verify-id');
      return;
    }

    setIsUploading(true);
    setUploadProgress('Preparing upload...');

    try {
      const uploadedUrls: string[] = [];
      const mediaFiles = data.images ?? [];

      for (let i = 0; i < mediaFiles.length; i++) {
        const uri = mediaFiles[i];
        
        if (uri.startsWith('http')) {
          uploadedUrls.push(uri);
          continue;
        }

        setUploadProgress(`Uploading media ${i + 1} of ${mediaFiles.length}...`);

        const fileExt = uri.split('.').pop()?.split('?')[0]?.toLowerCase() || 'jpg';
        const isVideo = ['mp4', 'mov', 'm4v', '3gp', 'avi'].includes(fileExt) || uri.toLowerCase().includes('video');
        const contentType = isVideo ? `video/${fileExt}` : `image/${fileExt}`;
        
        const fileName = `${user.id}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

        const formData = new FormData();
        formData.append('file', {
          uri,
          name: fileName,
          type: contentType,
        } as any);

        const { error: uploadError } = await supabase.storage
          .from('listings')
          .upload(fileName, formData, {
            upsert: true
          });

        if (uploadError) {
          console.error('Supabase upload error details:', uploadError);
          throw new Error(`Media upload failed: ${uploadError.message}`);
        }

        const { data: { publicUrl } } = supabase.storage
          .from('listings')
          .getPublicUrl(fileName);

        uploadedUrls.push(publicUrl);
      }

      setUploadProgress(editId ? 'Updating listing details...' : 'Saving listing details...');

      const listingPayload = {
        landlord_id: user.id,
        landlord_name: user.user_metadata?.name ?? user.email,
        title: data.title,
        location: data.location,
        price: Number(data.price),
        property_type: data.type,
        type: data.type,
        listing_purpose: data.listing_purpose || 'rent',
        beds: Number(data.beds) || 0,
        baths: Number(data.baths) || 0,
        sqft: initialData?.sqft || 0,
        description: data.description,
        images: uploadedUrls,
        emoji: initialData?.emoji || '🏠',
        amenities: data.amenities ?? [],
        available: initialData?.available ?? true,
        status: initialData?.status ?? 'Available',
        phone: data.phone,
        latitude: data.coords?.latitude,
        longitude: data.coords?.longitude,
        completion_date: data.completion_date || null,
        developer_name: data.developer_name || null,
        units_total: data.units_total ? Number(data.units_total) : null,
        units_available: data.units_available ? Number(data.units_available) : null,
      };

      let error;
      if (editId) {
        const { error: updateErr } = await supabase
          .from('listings')
          .update(listingPayload)
          .eq('id', editId);
        error = updateErr;
      } else {
        const { error: insertErr } = await supabase
          .from('listings')
          .insert(listingPayload);
        error = insertErr;
      }

      if (error) throw error;

      showToast(editId ? 'Listing updated successfully!' : 'Listing posted successfully!', 'success');
      setFormKey(k => k + 1);
      if (editId) {
        router.back();
      }
    } catch (err: any) {
      console.error('Submit error:', err);
      Alert.alert('Error', err.message ?? 'Failed to post listing');
    } finally {
      setIsUploading(false);
      setUploadProgress('');
    }
  };

  if (isLoadingEdit) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text variant="h1" bold color={colors.accent}>
          {editId ? 'Edit Listing 🏠' : 'Post a Listing 🏠'}
        </Text>
        <Text variant="small" color={colors.mutedText} style={{ marginTop: 2 }}>
          {editId ? 'Update details about your property' : 'Fill in the details about your property'}
        </Text>
      </View>

      {/* Verification status banner */}
      {!verifLoading && verificationStatus !== 'verified' && (
        <TouchableOpacity
          style={[
            styles.verifBanner,
            { backgroundColor: colors.accentLight, borderColor: colors.accentBorder },
            verificationStatus === 'pending' && { backgroundColor: colors.warningLight, borderColor: colors.warningBorder },
            verificationStatus === 'rejected' && { backgroundColor: colors.errorLight, borderColor: colors.errorBorder },
          ]}
          onPress={() => router.push('/(landlord)/verify-id')}
          activeOpacity={0.8}
        >
          <Ionicons
            name={verificationStatus === 'pending' ? 'time-outline' : 'shield-outline'}
            size={18}
            color={verificationStatus === 'pending' ? colors.warning : verificationStatus === 'rejected' ? colors.error : colors.accent}
          />
          <View style={{ flex: 1 }}>
            <Text variant="small" bold color={verificationStatus === 'pending' ? colors.warning : verificationStatus === 'rejected' ? colors.error : colors.accent}>
              {verificationStatus === 'pending' ? 'Verification Under Review' :
               verificationStatus === 'rejected' ? 'Verification Rejected — Retry' :
               'Identity Verification Required'}
            </Text>
            <Text variant="small" color={colors.mutedText}>
              {verificationStatus === 'pending'
                ? 'We\'ll notify you once approved. Tap for status.'
                : 'Tap to verify your ID before posting a listing.'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.accent} />
        </TouchableOpacity>
      )}

      <PostListingForm
        key={formKey}
        onClose={() => {}}
        onSubmit={handleSubmit}
        initialData={initialData}
      />

      {isUploading && (
        <Modal transparent animationType="fade" visible={isUploading}>
          <View style={styles.loadingOverlay}>
            <View style={[styles.loadingBox, { backgroundColor: colors.surface, borderColor: colors.hairline }]}>
              <ActivityIndicator size="large" color={colors.accent} />
              <Text variant="h3" color={colors.text} style={{ marginTop: SPACING.md }}>Posting Listing...</Text>
              <Text variant="body" color={colors.mutedText} style={{ marginTop: SPACING.xs, textAlign: 'center' }}>
                {uploadProgress}
              </Text>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  verifBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  loadingOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingBox: {
    padding: SPACING.xl,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    width: '80%',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
});

