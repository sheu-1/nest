import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { View, TouchableOpacity, Animated, StyleSheet, Text } from 'react-native';
import { useTabVisibility } from '../../src/context/TabVisibilityContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../src/hooks/useTheme';
import { FONT, RADIUS, SPACING, TAB_BAR_BOTTOM } from '../../src/constants/theme';

export default function TenantTabLayout() {
  const { translateY } = useTabVisibility();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <Tabs
      tabBar={(props) => {
        const { state, descriptors, navigation } = props;
        return (
          <Animated.View style={[
            styles.tabBar,
            {
              transform: [{ translateY }],
              bottom: Math.max(insets.bottom + TAB_BAR_BOTTOM, TAB_BAR_BOTTOM),
              backgroundColor: colors.surface,
              borderColor: colors.hairline,
            }
          ]}>
            {state.routes
              .filter(r => ['browse', 'map', 'saved', 'messages', 'profile'].includes(r.name))
              .map((route) => {
                const { options } = descriptors[route.key];
                const label = options.title !== undefined ? options.title : route.name;
                const isFocused = state.routes[state.index].name === route.name;

                const onPress = () => {
                  const event = navigation.emit({
                    type: 'tabPress',
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!isFocused && !event.defaultPrevented) {
                    navigation.navigate({ name: route.name, params: undefined, merge: true });
                  }
                };

                let iconName: any = 'home-outline';
                if (route.name === 'browse')   iconName = isFocused ? 'search'        : 'search-outline';
                else if (route.name === 'map')      iconName = isFocused ? 'map'           : 'map-outline';
                else if (route.name === 'saved')    iconName = isFocused ? 'heart'         : 'heart-outline';
                else if (route.name === 'messages') iconName = isFocused ? 'chatbubble'    : 'chatbubble-outline';
                else if (route.name === 'profile')  iconName = isFocused ? 'person'        : 'person-outline';

                const tabColor = isFocused ? colors.accent : colors.mutedText;

                return (
                  <TouchableOpacity
                    key={route.key}
                    onPress={onPress}
                    style={styles.tabItem}
                    activeOpacity={0.7}
                  >
                    <Ionicons name={iconName} size={22} color={tabColor} />
                    <Text style={[styles.tabLabel, { color: tabColor, fontFamily: FONT.semibold }]}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
          </Animated.View>
        );
      }}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="browse"   options={{ title: 'Explore' }} />
      <Tabs.Screen name="map"      options={{ title: 'Map' }} />
      <Tabs.Screen name="saved"    options={{ title: 'Saved' }} />
      <Tabs.Screen name="messages" options={{ title: 'Messages' }} />
      <Tabs.Screen name="profile"  options={{ title: 'Profile' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    height: 60,
    paddingVertical: SPACING.xs,
    // Light shadow — minimal elevation per design rules
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    minHeight: 44,
  },
  tabLabel: {
    fontSize: 10,
    marginTop: 2,
  },
});
