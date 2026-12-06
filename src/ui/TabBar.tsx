import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { tap } from './controls';
import { color, font } from './theme';
import { Txt } from './Txt';

export function TabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const label = descriptors[route.key].options.title ?? route.name;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            onPress={() => {
              if (focused) return;
              tap();
              navigateToTab(route.key);
            }}
            style={styles.item}
          >
            <View style={[styles.mark, focused && { backgroundColor: color.jade }]} />
            <Txt
              v="small"
              style={{
                fontFamily: focused ? font.display : font.bodyMedium,
                fontSize: 15,
                color: focused ? color.ink : color.ink3,
              }}
            >
              {label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: color.paper,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.line,
    paddingTop: 0,
  },
  item: { flex: 1, alignItems: 'center', gap: 8, paddingBottom: 4 },
  mark: { width: 28, height: 3, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, backgroundColor: 'transparent' },
});
