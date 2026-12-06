import { useState } from 'react';
import { LayoutChangeEvent, View } from 'react-native';
import Svg, { Line, Path, Rect } from 'react-native-svg';
import { formatClock } from '../sim/model';
import { color } from './theme';
import { Txt } from './Txt';

export type Series = { values: number[]; color: string; width?: number; dashed?: boolean };

type Props = {
  times: number[];
  series: Series[];
  height?: number;
  min?: number;
  max?: number;
  /** Shaded horizontal band, e.g. the comfort target. */
  band?: { from: number; to: number; color: string };
  /** Horizontal reference line. */
  guide?: { at: number; color: string };
  unit?: string;
};

export function LineChart({ times, series, height = 150, min, max, band, guide, unit = '' }: Props) {
  const [w, setW] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);

  const all = series.flatMap((s) => s.values);
  const lo = min ?? Math.min(...all, 0);
  const hi = max ?? Math.max(...all, 1) * 1.1;
  const padL = 34;
  const padB = 4;
  const innerW = Math.max(1, w - padL);
  const innerH = height - padB;
  const t0 = times[0] ?? 0;
  const t1 = Math.max(t0 + 0.25, times[times.length - 1] ?? 1);
  const x = (t: number) => padL + ((t - t0) / (t1 - t0)) * innerW;
  const y = (v: number) => innerH - ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * innerH;

  const path = (vals: number[]) =>
    vals.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(times[i]).toFixed(1)},${y(v).toFixed(1)}`).join(' ');

  const ticks = [lo, (lo + hi) / 2, hi];

  return (
    <View onLayout={onLayout}>
      {w > 0 && (
        <Svg width={w} height={height}>
          {band && (
            <Rect x={padL} width={innerW} y={y(band.to)} height={Math.max(1, y(band.from) - y(band.to))} fill={band.color} />
          )}
          {ticks.map((t, i) => (
            <Line key={i} x1={padL} x2={w} y1={y(t)} y2={y(t)} stroke={color.line} strokeWidth={1} />
          ))}
          {guide && (
            <Line x1={padL} x2={w} y1={y(guide.at)} y2={y(guide.at)} stroke={guide.color} strokeWidth={1.5} strokeDasharray="4 4" />
          )}
          {times.length > 1 &&
            series.map((s, i) => (
              <Path
                key={i}
                d={path(s.values)}
                stroke={s.color}
                strokeWidth={s.width ?? 2.5}
                fill="none"
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray={s.dashed ? '6 5' : undefined}
              />
            ))}
        </Svg>
      )}
      {w > 0 &&
        ticks.map((t, i) => (
          <Txt key={i} v="micro" style={{ position: 'absolute', left: 0, top: y(t) - 8, width: padL - 6, textAlign: 'right' }}>
            {Math.abs(t) < 10 ? t.toFixed(1) : Math.round(t)}
            {unit}
          </Txt>
        ))}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingLeft: padL, marginTop: 4 }}>
        <Txt v="micro">{formatClock(t0)}</Txt>
        <Txt v="micro">{formatClock(t1)}</Txt>
      </View>
    </View>
  );
}
