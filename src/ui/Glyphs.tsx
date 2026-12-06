import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

type G = { size?: number; color: string };

export function AcGlyph({ size = 22, color }: G) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={2.5} y={5} width={19} height={9} rx={2.5} stroke={color} strokeWidth={1.8} />
      <Path d="M6 11h12" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      <Path d="M8 17.5c0 1 .8 1.5.8 2.5M12 17.5c0 1 .8 1.5.8 2.5M16 17.5c0 1 .8 1.5.8 2.5" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}

export function DropGlyph({ size = 22, color }: G) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3.2c3.2 4 6 7.3 6 10.6a6 6 0 1 1-12 0c0-3.3 2.8-6.6 6-10.6Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Path d="M9.2 14.6a2.9 2.9 0 0 0 2.6 2.6" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

/** Fan blades that turn at a speed matching the fan level. */
export function FanGlyph({ size = 22, color, level = 0 }: G & { level?: number }) {
  const [spin] = useState(() => new Animated.Value(0));
  const reduce = useReduceMotion();

  useEffect(() => {
    spin.stopAnimation();
    spin.setValue(0);
    if (!level || reduce) return;
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: [0, 1800, 1100, 700][level],
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [level, reduce, spin]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View style={{ width: size, height: size, transform: [{ rotate }] }}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        {[0, 120, 240].map((r) => (
          <Path
            key={r}
            d="M12 12c-1.2-2.6-1-6.2 1.4-7.6 1.8-1 3.4.6 2.6 2.4-.7 1.6-2.4 3.4-4 5.2Z"
            stroke={color}
            strokeWidth={1.7}
            strokeLinejoin="round"
            transform={`rotate(${r} 12 12)`}
          />
        ))}
        <Circle cx={12} cy={12} r={1.6} fill={color} />
      </Svg>
    </Animated.View>
  );
}
