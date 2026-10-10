import React, { createContext, useContext, useState, useCallback } from 'react';
import { View, StyleSheet, Animated, SafeAreaView } from 'react-native';
import { Text } from '../components/ui/Typography';
import { RADIUS, SPACING } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';
import { Ionicons } from '@expo/vector-icons';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [message, setMessage]   = useState('');
  const [type, setType]         = useState<ToastType>('success');
  const [visible, setVisible]   = useState(false);
  const opacity                 = useState(new Animated.Value(0))[0];
  const { colors }              = useTheme();

  const showToast = useCallback((msg: string, t: ToastType = 'success') => {
    setMessage(msg);
    setType(t);
    setVisible(true);
    Animated.sequence([
      Animated.timing(opacity, { toValue: 1,  duration: 250, useNativeDriver: true }),
      Animated.delay(2200),
      Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(() => setVisible(false));
  }, [opacity]);

  const bgColor = type === 'success' ? colors.success : type === 'warning' ? colors.warning : type === 'info' ? colors.accent : colors.error;
  const iconName = type === 'success' ? 'checkmark-circle' : type === 'warning' ? 'warning' : type === 'info' ? 'information-circle' : 'alert-circle';

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {visible && (
        <SafeAreaView style={styles.overlay} pointerEvents="none">
          <Animated.View style={[styles.toast, { opacity, backgroundColor: bgColor }]}>
            <Ionicons name={iconName} size={18} color={colors.white} />
            <Text bold color={colors.white} style={styles.msg}>{message}</Text>
          </Animated.View>
        </SafeAreaView>
      )}
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 9999,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADIUS.full,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
    maxWidth: '85%',
  },
  msg: {
    marginLeft: SPACING.sm,
    flexShrink: 1,
  },
});



