import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FanLevel, formatClock, formatPmv, HUMIDITY_TARGET } from '../../sim/model';
import { sensationLabel } from '../../sim/pmv';
import { useSim } from '../../sim/store';
import { ComfortBand } from '../../ui/ComfortBand';
import { Button, Segmented, Stepper, Toggle } from '../../ui/controls';
import { AcGlyph, DropGlyph, FanGlyph } from '../../ui/Glyphs';
import { color, font, scaleColor } from '../../ui/theme';
import { Txt } from '../../ui/Txt';

export default function RoomScreen() {
  const insets = useSafeAreaInsets();
  const { state, dispatch, derived } = useSim();
  const { room, devices, mode } = state;
  const manual = mode === 'manual';

  const statusLine = (() => {
    if (manual) {
      const anyOn = devices.acOn || devices.fan > 0 || devices.dehumOn;
      return anyOn
        ? 'Your devices run exactly as you set them. Auto can find the same comfort for less electricity.'
        : 'Everything is off. Turn on auto and it will pick the cheapest way to reach your comfort target.';
    }
    if (devices.dehumOn) return `Drying the air to ${HUMIDITY_TARGET}% so the AC can stay at ${devices.acSet}° instead of going colder.`;
    if (devices.fan > 0) return `The fan adds a breeze so the AC can stay at ${devices.acSet}°.`;
    return `Holding the AC at ${devices.acSet}°.`;
  })();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: color.mist }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 32 }}
    >
      <View style={styles.top}>
        <Txt v="h2">Living room</Txt>
        <View style={styles.clock}>
          <Txt v="small" style={{ fontFamily: font.bodySemi, color: color.ink }}>
            {formatClock(state.clock)}
          </Txt>
          <Txt v="micro">{state.running ? `${state.speed}× speed` : 'Paused'}</Txt>
        </View>
      </View>

      <View style={styles.readouts}>
        <View accessible accessibilityLabel={`Air temperature ${room.t.toFixed(1)} degrees`}>
          <Txt v="hero">
            {room.t.toFixed(1)}
            <Txt v="hero" style={{ color: color.ink3, letterSpacing: 0 }}>
              °
            </Txt>
          </Txt>
          <Txt v="small" style={{ marginTop: 2 }}>
            Air temperature
          </Txt>
        </View>
        <View style={styles.side}>
          <Readout value={`${Math.round(room.rh)}%`} label="Humidity" />
          <Readout value={`${derived.airSpeed.toFixed(1)} m/s`} label="Air speed" />
        </View>
      </View>

      <View style={styles.panel}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Txt v="h1" style={{ color: color.ink }}>
            {sensationLabel(derived.pmv)}
          </Txt>
          <View style={[styles.swatch, { backgroundColor: scaleColor(derived.pmv) }]} />
        </View>
        <Txt v="small" style={{ marginTop: 4, marginBottom: 14 }}>
          Predicted vote {formatPmv(derived.pmv)}. About {Math.round(derived.ppd)} in 100 people would be uncomfortable.
        </Txt>
        <ComfortBand pmv={derived.pmv} target={state.target} />
      </View>

      <View style={[styles.panel, styles.status, manual && { borderColor: color.line, backgroundColor: color.paper }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={[styles.led, { backgroundColor: manual ? color.ink3 : color.jade }]} />
          <Txt v="bodyStrong">{manual ? 'Auto is paused' : 'Auto is on'}</Txt>
        </View>
        <Txt v="body" style={{ marginTop: 6, color: color.ink2 }}>
          {statusLine}
        </Txt>
        <View style={styles.actions}>
          {manual ? (
            <Button label="Turn on auto" onPress={() => dispatch({ type: 'startAuto' })} style={{ flex: 1 }} />
          ) : (
            <>
              <Button label="See plan" kind="secondary" onPress={() => dispatch({ type: 'sheet', sheet: 'plan' })} style={{ flex: 1 }} />
              <Button label="Take control" kind="secondary" onPress={() => dispatch({ type: 'sheet', sheet: 'override' })} style={{ flex: 1 }} />
            </>
          )}
        </View>
      </View>

      <Txt v="h2" style={{ marginTop: 28, marginBottom: 10 }}>
        Devices
      </Txt>
      <View style={styles.list}>
        <DeviceRow
          glyph={<AcGlyph color={devices.acOn ? color.jade : color.ink3} />}
          on={devices.acOn}
          name="Air conditioner"
          status={devices.acOn ? `Cooling to ${devices.acSet.toFixed(1)}°` : 'Off'}
          kw={derived.kwNow.ac}
          control={
            manual && (
              <View style={styles.ctrlRow}>
                <Toggle label="Air conditioner power" value={devices.acOn} onChange={(v) => dispatch({ type: 'device', patch: { acOn: v } })} />
                {devices.acOn && (
                  <Stepper value={devices.acSet} onChange={(v) => dispatch({ type: 'device', patch: { acSet: v } })} />
                )}
              </View>
            )
          }
        />
        <DeviceRow
          glyph={<DropGlyph color={devices.dehumOn ? color.jade : color.ink3} />}
          on={devices.dehumOn}
          name="Dehumidifier"
          status={devices.dehumOn ? `Drying, ${Math.round(room.rh)}% to ${HUMIDITY_TARGET}%` : 'Off'}
          kw={derived.kwNow.dehum}
          control={
            manual && (
              <View style={styles.ctrlRow}>
                <Toggle label="Dehumidifier power" value={devices.dehumOn} onChange={(v) => dispatch({ type: 'device', patch: { dehumOn: v } })} />
              </View>
            )
          }
        />
        <DeviceRow
          glyph={<FanGlyph level={devices.fan} color={devices.fan ? color.jade : color.ink3} />}
          on={devices.fan > 0}
          name="Fan"
          status={devices.fan ? `Speed ${devices.fan} of 3, ${derived.airSpeed.toFixed(1)} m/s at your seat` : 'Off'}
          kw={derived.kwNow.fan}
          last
          control={
            manual && (
              <View style={{ marginTop: 10 }}>
                <Segmented<FanLevel>
                  compact
                  value={devices.fan}
                  onChange={(v) => dispatch({ type: 'device', patch: { fan: v } })}
                  options={[
                    { value: 0, label: 'Off' },
                    { value: 1, label: '1' },
                    { value: 2, label: '2' },
                    { value: 3, label: '3' },
                  ]}
                />
              </View>
            )
          }
        />
        <View style={styles.total}>
          <Txt v="bodyStrong">Using now</Txt>
          <Txt v="num">{derived.kwNow.total.toFixed(2)} kW</Txt>
        </View>
      </View>

      <Button
        label="How do you feel?"
        onPress={() => dispatch({ type: 'sheet', sheet: 'feedback' })}
        style={{ marginTop: 24, minHeight: 58, borderRadius: 18 }}
      />
    </ScrollView>
  );
}

function Readout({ value, label }: { value: string; label: string }) {
  return (
    <View>
      <Txt v="num" style={{ fontSize: 26, lineHeight: 30 }}>
        {value}
      </Txt>
      <Txt v="small">{label}</Txt>
    </View>
  );
}

function DeviceRow({
  glyph,
  on,
  name,
  status,
  kw,
  control,
  last,
}: {
  glyph: React.ReactNode;
  on: boolean;
  name: string;
  status: string;
  kw: number;
  control?: React.ReactNode;
  last?: boolean;
}) {
  return (
    <View style={[styles.row, !last && styles.rowLine]}>
      <View style={styles.rowMain}>
        <View style={[styles.icon, { backgroundColor: on ? color.jadeSoft : color.mist }]}>{glyph}</View>
        <View style={{ flex: 1 }}>
          <Txt v="bodyStrong">{name}</Txt>
          <Txt v="small">{status}</Txt>
        </View>
        <Txt v="num" style={{ fontSize: 17, color: on ? color.ink : color.ink3 }}>
          {kw.toFixed(2)}
          <Txt v="micro"> kW</Txt>
        </Txt>
      </View>
      {control || null}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  clock: {
    backgroundColor: color.paper,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignItems: 'flex-end',
  },
  readouts: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 22, marginBottom: 22 },
  side: { gap: 12, paddingBottom: 4, alignItems: 'flex-end' },
  panel: { backgroundColor: color.paper, borderRadius: 24, padding: 18 },
  swatch: { width: 14, height: 14, borderRadius: 7 },
  status: { marginTop: 12, backgroundColor: color.jadeSoft, borderWidth: 1, borderColor: 'transparent' },
  led: { width: 10, height: 10, borderRadius: 5 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  list: { backgroundColor: color.paper, borderRadius: 20, paddingHorizontal: 16 },
  row: { paddingVertical: 14 },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.line },
  rowMain: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  ctrlRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingLeft: 54 },
  total: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: color.line,
    paddingVertical: 14,
  },
});
