import React, { useState } from 'react';
import {
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Text } from './Typography';
import { useTheme } from '../../hooks/useTheme';
import { RADIUS, SPACING } from '../../constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { CountryPicker } from 'react-native-country-codes-picker';

export interface Country {
  dial_code: string;
  flag: string;
}

interface Props {
  selectedCode: string;
  onSelect: (country: Country) => void;
  containerStyle?: any;
}

export const CountryCodePicker: React.FC<Props> = ({ selectedCode, onSelect, containerStyle }) => {
  const { colors } = useTheme();
  const [show, setShow] = useState(false);
  const [currentFlag, setCurrentFlag] = useState('🇰🇪');

  return (
    <>
      <TouchableOpacity
        style={[
          styles.pickerButton,
          {
            backgroundColor: colors.surface,
            borderColor: colors.hairline,
          },
          containerStyle,
        ]}
        onPress={() => setShow(true)}
      >
        <Text style={styles.flag}>{currentFlag}</Text>
        <Text style={[styles.dialCode, { color: colors.text }]}>{selectedCode}</Text>
        <Ionicons name="chevron-down" size={16} color={colors.mutedText} />
      </TouchableOpacity>

      <CountryPicker
        show={show}
        lang="en"
        pickerButtonOnPress={(item) => {
          setCurrentFlag(item.flag);
          onSelect({ dial_code: item.dial_code, flag: item.flag });
          setShow(false);
        }}
        onBackdropPress={() => setShow(false)}
        style={{
          modal: { height: 500, backgroundColor: colors.surface },
          textInput: {
            paddingLeft: 15,
            paddingRight: 15,
            height: 48,
            backgroundColor: colors.surfaceAlt,
            color: colors.text,
          },
          countryButtonStyles: {
            backgroundColor: colors.surface,
            borderColor: colors.hairline,
          },
          dialCode: {
            color: colors.text,
          },
          countryName: {
            color: colors.text,
          },
        }}
      />
    </>
  );
};

const styles = StyleSheet.create({
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 52,
    marginRight: SPACING.sm,
  },
  flag: {
    fontSize: 20,
    marginRight: SPACING.xs,
  },
  dialCode: {
    fontSize: 16,
    marginRight: SPACING.xs,
  },
});

