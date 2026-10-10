import React from 'react';
import { View, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Listing } from '../../types';
import { RADIUS, SPACING } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { Text } from '../ui/Typography';
import { formatFriendlyLocation } from './ListingCard';

interface Props {
  listing: Listing;
  onPress: (listing: Listing) => void;
  onToggleSave?: (id: string) => void;
}

export const SavedListingCard: React.FC<Props> = ({ listing, onPress, onToggleSave }) => {
  const { colors } = useTheme();

  return (
    <TouchableOpacity 
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.hairline,
        }
      ]} 
      activeOpacity={0.7} 
      onPress={() => onPress(listing)}
    >
      <Image 
        source={{ uri: listing.images[0] || 'https://via.placeholder.com/150' }} 
        style={[styles.image, { backgroundColor: colors.hairline }]} 
      />
      
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text variant="body" bold numberOfLines={1} style={{ flex: 1, marginRight: SPACING.sm, color: colors.text, fontSize: 15 }}>
            {listing.title}
          </Text>
          <TouchableOpacity 
            onPress={() => onToggleSave?.(listing.id)}
            hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
          >
            <Ionicons name="heart" size={22} color={colors.saved} />
          </TouchableOpacity>
        </View>

        <Text variant="small" color={colors.mutedText} numberOfLines={1} style={{ marginTop: 2 }}>
          📍 {formatFriendlyLocation(listing.location)}
        </Text>

        <Text variant="body" bold color={colors.text} style={{ marginTop: 4 }}>
          KSh {listing.price.toLocaleString()} / mo
        </Text>

        <Text variant="small" color={colors.mutedText} style={{ marginTop: 4 }}>
          {listing.beds} beds • {listing.baths} baths
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: RADIUS.lg,
    padding: SPACING.sm,
    marginBottom: SPACING.md,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  image: {
    width: 100,
    height: 100,
    borderRadius: RADIUS.md,
  },
  content: {
    flex: 1,
    marginLeft: SPACING.md,
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
});

