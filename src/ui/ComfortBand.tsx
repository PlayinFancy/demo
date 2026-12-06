import { useEffect, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import { SENSATIONS } from '../sim/pmv';
import { formatPmv } from '../sim/model';
import { color, font } from './theme';
import { Txt } from './Txt';

const MIN = -3.5;
const MAX = 3.5;

function toX(v: number, width: number) {
  const c = Math.max(MIN, Math.min(MAX, v));
  return ((c - MIN) / (MAX - MIN)) * width;
}

type Props = {
  pmv?: number;
  target?: number;
  /** When set, the band becomes a picker for the ASHRAE vote. */
  onPick?: (vote: number) => void;
  picked?: number | null;
  height?: number;
};

/**
 * The ASHRAE seven-point thermal sensation scale, drawn as one band.
 * Shows where the room is now (needle) and the occupant's target (notch),
 * or lets the occupant tap how they feel.
 */
export function ComfortBand({ pmv, target, onPick, picked, height = 22 }: Props) {
  const [width, setWidth] = useState(0);
  const [needle] = useState(() => new Animated.Value(0));
  const [notch] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!width || pmv === undefined) return;
    Animated.timing(needle, {
      toValue: toX(pmv, width),
      duration: 400,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [pmv, width, needle]);

  useEffect(() => {
    if (!width || target === undefined) return;
    Animated.spring(notch, { toValue: toX(target, width), useNativeDriver: true, friction: 7 }).start();
  }, [target, width, notch]);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const picker = !!onPick;

  return (
    <View>
      {pmv !== undefined && width > 0 && (
        <View style={{ height: 28 }}>
          <Animated.View style={[styles.flag, { transform: [{ translateX: needle }] }]}>
            <View style={styles.flagInner}>
              <Txt v="micro" style={styles.flagText}>
                Now {formatPmv(pmv)}
              </Txt>
            </View>
          </Animated.View>
        </View>
      )}

      <View onLayout={onLayout} style={[styles.band, { height: picker ? 64 : height }]}>
        {SENSATIONS.map((s, i) => {
          const selected = picked === s.value;
          const first = i === 0;
          const last = i === SENSATIONS.length - 1;
          const seg = (
            <View
              style={[
                styles.seg,
                {
                  backgroundColor: color.scale[i],
                  borderTopLeftRadius: first ? 12 : 3,
                  borderBottomLeftRadius: first ? 12 : 3,
                  borderTopRightRadius: last ? 12 : 3,
                  borderBottomRightRadius: last ? 12 : 3,
                  opacity: picker && picked != null && !selected ? 0.45 : 1,
                },
                selected && styles.segSelected,
              ]}
            >
              {picker && (
                <Txt
                  v="micro"
                  style={{
                    fontFamily: font.display,
                    fontSize: 15,
                    color: i <= 1 || i >= 5 ? color.white : color.ink,
                  }}
                >
                  {s.value > 0 ? `+${s.value}` : s.value === 0 ? '0' : `−${-s.value}`}
                </Txt>
              )}
            </View>
          );
          return picker ? (
            <Pressable
              key={s.value}
              style={{ flex: 1 }}
              onPress={() => onPick!(s.value)}
              accessibilityRole="button"
              accessibilityLabel={s.label}
              accessibilityState={{ selected }}
            >
              {seg}
            </Pressable>
          ) : (
            <View key={s.value} style={{ flex: 1 }}>
              {seg}
            </View>
          );
        })}

        {pmv !== undefined && width > 0 && (
          <Animated.View pointerEvents="none" style={[styles.needle, { transform: [{ translateX: needle }] }]} />
        )}
      </View>

      {target !== undefined && width > 0 && (
        <View style={{ height: 30 }}>
          <Animated.View style={[styles.notchWrap, { transform: [{ translateX: notch }] }]}>
            <View style={styles.notch} />
            <Txt v="micro" style={styles.notchText}>
              Target {formatPmv(target)}
            </Txt>
          </Animated.View>
        </View>
      )}

      <View style={styles.ends}>
        <Txt v="micro">Cold</Txt>
        <Txt v="micro">Neutral</Txt>
        <Txt v="micro">Hot</Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: { flexDirection: 'row', gap: 3 },
  seg: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  segSelected: { borderWidth: 3, borderColor: color.ink, transform: [{ scaleY: 1.08 }] },
  needle: {
    position: 'absolute',
    top: -6,
    bottom: -6,
    left: -2,
    width: 4,
    borderRadius: 2,
    backgroundColor: color.ink,
    borderWidth: 1,
    borderColor: color.paper,
  },
  flag: { position: 'absolute', left: 0, bottom: 6 },
  flagInner: {
    position: 'absolute',
    bottom: 0,
    left: -40,
    width: 80,
    alignItems: 'center',
  },
  flagText: {
    color: color.paper,
    backgroundColor: color.ink,
    overflow: 'hidden',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    fontFamily: font.bodySemi,
  },
  notchWrap: { position: 'absolute', left: -40, width: 80, top: 8, alignItems: 'center' },
  notch: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderBottomWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: color.jade,
  },
  notchText: { color: color.jade, fontFamily: font.bodySemi, marginTop: 1 },
  ends: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
});
