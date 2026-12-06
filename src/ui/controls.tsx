import * as Haptics from 'expo-haptics';
import { Platform, Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import { color, font } from './theme';
import { Txt } from './Txt';

export function tap() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'quiet';
  style?: ViewStyle;
  disabled?: boolean;
};

export function Button({ label, onPress, kind = 'primary', style, disabled }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.btn,
        kind === 'primary' && styles.primary,
        kind === 'secondary' && styles.secondary,
        kind === 'quiet' && styles.quiet,
        pressed && { opacity: 0.8, transform: [{ scale: 0.985 }] },
        disabled && { opacity: 0.4 },
        style,
      ]}
    >
      <Txt
        v="bodyStrong"
        style={{ color: kind === 'primary' ? color.paper : kind === 'secondary' ? color.ink : color.jade }}
      >
        {label}
      </Txt>
    </Pressable>
  );
}

type SegProps<T extends string | number> = {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  compact?: boolean;
};

export function Segmented<T extends string | number>({ value, options, onChange, compact }: SegProps<T>) {
  return (
    <View style={[styles.seg, compact && { padding: 3 }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => {
              tap();
              onChange(o.value);
            }}
            style={[styles.segItem, compact && { paddingVertical: 6 }, on && styles.segOn]}
          >
            <Txt v="small" style={{ fontFamily: on ? font.bodySemi : font.bodyMedium, color: on ? color.ink : color.ink2 }}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Stepper({ value, onChange, step = 0.5, unit = '°' }: { value: number; onChange: (v: number) => void; step?: number; unit?: string }) {
  return (
    <View style={styles.stepper}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Lower"
        style={styles.stepBtn}
        onPress={() => {
          tap();
          onChange(value - step);
        }}
      >
        <Txt v="h2" style={{ color: color.ink }}>−</Txt>
      </Pressable>
      <Txt v="num" style={{ minWidth: 64, textAlign: 'center' }}>
        {value.toFixed(1)}
        {unit}
      </Txt>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Raise"
        style={styles.stepBtn}
        onPress={() => {
          tap();
          onChange(value + step);
        }}
      >
        <Txt v="h2" style={{ color: color.ink }}>+</Txt>
      </Pressable>
    </View>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => {
        tap();
        onChange(!value);
      }}
      style={[styles.track, value && { backgroundColor: color.jade }]}
    >
      <View style={[styles.knob, value && { transform: [{ translateX: 20 }] }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primary: { backgroundColor: color.ink },
  secondary: { backgroundColor: color.paper, borderWidth: 1, borderColor: color.line },
  quiet: { minHeight: 40, paddingHorizontal: 8 },
  seg: { flexDirection: 'row', backgroundColor: color.mist, borderRadius: 12, padding: 4, gap: 4 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 9 },
  segOn: {
    backgroundColor: color.paper,
    shadowColor: color.ink,
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: color.mist,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: { width: 48, height: 28, borderRadius: 14, backgroundColor: color.line, padding: 3 },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: color.white },
});
