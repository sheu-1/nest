import React, { createContext, useContext, useRef, useCallback } from 'react';
import { Animated } from 'react-native';

interface TabVisibilityContextProps {
  translateY: Animated.Value;
  hideTabBar: () => void;
  showTabBar: () => void;
}

const TabVisibilityContext = createContext<TabVisibilityContextProps>({
  translateY: new Animated.Value(0),
  hideTabBar: () => {},
  showTabBar: () => {},
});

export const TabVisibilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const translateY = useRef(new Animated.Value(0)).current;
  // Track running animation so we don't restart it on every scroll tick
  const isHidden = useRef(false);

  const hideTabBar = useCallback(() => {
    if (isHidden.current) return;           // already hidden, skip
    isHidden.current = true;
    Animated.spring(translateY, {
      toValue: 120,
      useNativeDriver: true,
      bounciness: 0,
      speed: 20,                            // snappy but not jittery
    }).start();
  }, [translateY]);

  const showTabBar = useCallback(() => {
    if (!isHidden.current) return;          // already visible, skip
    isHidden.current = false;
    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: true,
      bounciness: 0,
      speed: 20,
    }).start();
  }, [translateY]);

  return (
    <TabVisibilityContext.Provider value={{ translateY, hideTabBar, showTabBar }}>
      {children}
    </TabVisibilityContext.Provider>
  );
};

export const useTabVisibility = () => useContext(TabVisibilityContext);
