import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatClock, TARIFF_RM_PER_KWH } from '../../sim/model';
import { useSim } from '../../sim/store';
import { LineChart } from '../../ui/LineChart';
import { color, font } from '../../ui/theme';
import { Txt } from '../../ui/Txt';

const GOAL = 0.1;

export default function EnergyScreen() {
  const insets = useSafeAreaInsets();
  const { state, derived } = useSim();
  const { kwh, baselineKwh, series, habitSet } = state;
  const total = derived.totalKwh;
  const empty = baselineKwh < 0.05;
  const saving = derived.saving;
  const savedKwh = baselineKwh - total;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: color.mist }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 32 }}
    >
      <Txt v="h1">Energy</Txt>
      <Txt v="small" style={{ marginTop: 4 }}>
        Since {formatClock(state.startedAt)}, compared with how this home usually cools: the AC alone at {habitSet}°.
      </Txt>

      {empty ? (
        <View style={[styles.panel, { marginTop: 20 }]}>
          <Txt v="h2">Nothing to compare yet</Txt>
          <Txt v="body" style={{ color: color.ink2, marginTop: 6 }}>
            Turn on auto from the Room tab. Once the devices are cooling, this page compares their electricity with the AC on its own.
          </Txt>
        </View>
      ) : (
        <>
          <View style={styles.hero}>
            <Txt
              v="hero"
              style={{ color: saving >= GOAL ? color.jade : color.ink, fontSize: 88, lineHeight: 90 }}
            >
              {Math.round(saving * 100)}%
            </Txt>
            <Txt v="lead" style={{ marginTop: 2 }}>
              {saving >= 0 ? 'less electricity than the AC alone' : 'more electricity than the AC alone'}
            </Txt>
            <GoalBar saving={saving} />
          </View>

          <View style={styles.panel}>
            <CompareBar label="Coordinated" kwh={total} max={Math.max(total, baselineKwh)} fill={color.jade} />
            <CompareBar label={`AC alone at ${habitSet}°`} kwh={baselineKwh} max={Math.max(total, baselineKwh)} fill={color.ink3} />
            <Txt v="small" style={{ marginTop: 4 }}>
              Saved {savedKwh.toFixed(2)} kWh so far, about RM {(savedKwh * TARIFF_RM_PER_KWH).toFixed(2)} at 45.40 sen per kWh.
            </Txt>
          </View>

          <Txt v="h2" style={styles.section}>
            Power over time
          </Txt>
          <View style={styles.panel}>
            <Legend items={[{ label: 'Coordinated', color: color.jade }, { label: 'AC alone', color: color.ink3, dashed: true }]} />
            <LineChart
              times={series.map((s) => s.at)}
              unit=""
              min={0}
              max={1.6}
              series={[
                { values: series.map((s) => s.baselineKw), color: color.ink3, dashed: true, width: 2 },
                { values: series.map((s) => s.kw), color: color.jade },
              ]}
            />
            <Txt v="micro" style={{ marginTop: 6 }}>
              Kilowatts
            </Txt>
          </View>

          <Txt v="h2" style={styles.section}>
            Comfort over time
          </Txt>
          <View style={styles.panel}>
            <Legend items={[{ label: 'Predicted vote', color: color.ink }, { label: 'Your target', color: color.jadeSoft, block: true }]} />
            <LineChart
              times={series.map((s) => s.at)}
              min={-3}
              max={3}
              band={{ from: state.target - 0.3, to: state.target + 0.3, color: color.jadeSoft }}
              series={[{ values: series.map((s) => s.pmv), color: color.ink }]}
            />
            <Txt v="micro" style={{ marginTop: 6 }}>
              ASHRAE scale, −3 cold to +3 hot
            </Txt>
          </View>

          <Txt v="h2" style={styles.section}>
            By device
          </Txt>
          <View style={styles.panel}>
            {[
              { name: 'Air conditioner', v: kwh.ac },
              { name: 'Dehumidifier', v: kwh.dehum },
              { name: 'Fan', v: kwh.fan },
            ].map((d) => (
              <View key={d.name} style={styles.devRow}>
                <Txt v="body" style={{ flex: 1 }}>
                  {d.name}
                </Txt>
                <Txt v="num" style={{ fontSize: 17 }}>
                  {d.v.toFixed(2)}
                  <Txt v="micro"> kWh</Txt>
                </Txt>
                <Txt v="small" style={{ width: 44, textAlign: 'right' }}>
                  {total > 0 ? Math.round((d.v / total) * 100) : 0}%
                </Txt>
              </View>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

function GoalBar({ saving }: { saving: number }) {
  const max = 0.2;
  const pct = Math.max(0, Math.min(1, saving / max));
  return (
    <View style={{ marginTop: 18 }}>
      <View style={styles.goalTrack}>
        <View style={[styles.goalFill, { width: `${pct * 100}%` }]} />
        <View style={[styles.goalMark, { left: `${(GOAL / max) * 100}%` }]} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
        <Txt v="micro">0%</Txt>
        <Txt v="micro" style={{ color: color.ink, fontFamily: font.bodySemi }}>
          Study goal 10%
        </Txt>
        <Txt v="micro">20%</Txt>
      </View>
    </View>
  );
}

function CompareBar({ label, kwh, max, fill }: { label: string; kwh: number; max: number; fill: string }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
        <Txt v="bodyStrong">{label}</Txt>
        <Txt v="num" style={{ fontSize: 17 }}>
          {kwh.toFixed(2)}
          <Txt v="micro"> kWh</Txt>
        </Txt>
      </View>
      <View style={styles.cmpTrack}>
        <View style={{ height: '100%', width: `${max > 0 ? (kwh / max) * 100 : 0}%`, backgroundColor: fill, borderRadius: 6 }} />
      </View>
    </View>
  );
}

function Legend({ items }: { items: { label: string; color: string; dashed?: boolean; block?: boolean }[] }) {
  return (
    <View style={{ flexDirection: 'row', gap: 16, marginBottom: 10 }}>
      {items.map((i) => (
        <View key={i.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View
            style={
              i.block
                ? { width: 14, height: 10, backgroundColor: i.color, borderRadius: 2 }
                : {
                    width: 16,
                    height: 0,
                    borderTopWidth: 2.5,
                    borderColor: i.color,
                    borderStyle: i.dashed ? 'dashed' : 'solid',
                  }
            }
          />
          <Txt v="small">{i.label}</Txt>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: color.paper, borderRadius: 24, padding: 18 },
  hero: { paddingVertical: 24 },
  section: { marginTop: 28, marginBottom: 10 },
  goalTrack: { height: 10, borderRadius: 5, backgroundColor: color.paper, overflow: 'visible' },
  goalFill: { height: 10, borderRadius: 5, backgroundColor: color.jade },
  goalMark: { position: 'absolute', top: -4, width: 2, height: 18, marginLeft: -1, backgroundColor: color.ink },
  cmpTrack: { height: 12, borderRadius: 6, backgroundColor: color.mist, overflow: 'hidden' },
  devRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 8 },
});
