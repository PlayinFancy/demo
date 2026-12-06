import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatClock } from '../../sim/model';
import { SCENARIOS, ScenarioId, useSim } from '../../sim/store';
import { Button, Segmented, Stepper, tap } from '../../ui/controls';
import { color, font } from '../../ui/theme';
import { Txt } from '../../ui/Txt';

export default function DemoScreen() {
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useSim();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: color.mist }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 32 }}
    >
      <Txt v="h1">Demo controls</Txt>
      <Txt v="small" style={{ marginTop: 4 }}>
        The sensors and devices in this prototype are simulated using the figures from our report. Use these controls to set up a scene for the presentation.
      </Txt>

      <Txt v="h2" style={styles.section}>
        Time
      </Txt>
      <View style={styles.panel}>
        <View style={styles.rowBetween}>
          <View>
            <Txt v="num" style={{ fontSize: 28, lineHeight: 32 }}>
              {formatClock(state.clock)}
            </Txt>
            <Txt v="small">{state.running ? `Running at ${state.speed}× speed` : 'Paused'}</Txt>
          </View>
          <Button
            label={state.running ? 'Pause' : 'Resume'}
            kind="secondary"
            onPress={() => dispatch({ type: 'toggleRun' })}
            style={{ minHeight: 44, paddingHorizontal: 18 }}
          />
        </View>
        <View style={{ marginTop: 14 }}>
          <Segmented
            value={state.speed}
            onChange={(speed) => dispatch({ type: 'speed', speed })}
            options={[
              { value: 1, label: 'Real time' },
              { value: 60, label: '1 min/s' },
              { value: 600, label: '10 min/s' },
            ]}
          />
        </View>
      </View>

      <Txt v="h2" style={styles.section}>
        Scenes
      </Txt>
      <View style={{ gap: 10 }}>
        {(Object.keys(SCENARIOS) as ScenarioId[]).map((id) => {
          const active = state.scenario === id;
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              onPress={() => {
                tap();
                dispatch({ type: 'scenario', id });
              }}
              style={({ pressed }) => [styles.scene, active && styles.sceneActive, pressed && { opacity: 0.85 }]}
            >
              <View style={styles.rowBetween}>
                <Txt v="bodyStrong" style={{ fontFamily: font.display, fontSize: 18 }}>
                  {SCENARIOS[id].name}
                </Txt>
                <Txt v="small" style={{ color: color.jade, fontFamily: font.bodySemi }}>
                  {active ? 'Restart' : 'Load'}
                </Txt>
              </View>
              <Txt v="small" style={{ marginTop: 4 }}>
                {SCENARIOS[id].description}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      <Txt v="h2" style={styles.section}>
        Occupant
      </Txt>
      <View style={styles.panel}>
        <Txt v="bodyStrong" style={{ marginBottom: 8 }}>
          Clothing
        </Txt>
        <Segmented
          value={state.comfort.clo}
          onChange={(clo) => dispatch({ type: 'comfort', patch: { clo } })}
          options={[
            { value: 0.5, label: 'Summer, 0.5' },
            { value: 0.7, label: 'Light, 0.7' },
            { value: 1.0, label: 'Warm, 1.0' },
          ]}
        />
        <Txt v="bodyStrong" style={{ marginTop: 16, marginBottom: 8 }}>
          Activity
        </Txt>
        <Segmented
          value={state.comfort.met}
          onChange={(met) => dispatch({ type: 'comfort', patch: { met } })}
          options={[
            { value: 1.0, label: 'Seated, 1.0' },
            { value: 1.2, label: 'Light work, 1.2' },
            { value: 1.6, label: 'Chores, 1.6' },
          ]}
        />
      </View>

      <Txt v="h2" style={styles.section}>
        Comparison
      </Txt>
      <View style={styles.panel}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Txt v="bodyStrong">Usual AC setting</Txt>
            <Txt v="small">What the AC-alone comparison runs at.</Txt>
          </View>
          <Stepper value={state.habitSet} onChange={(v) => dispatch({ type: 'habit', set: Math.max(18, Math.min(27, v)) })} />
        </View>
        <View style={[styles.rowBetween, { marginTop: 16 }]}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Txt v="bodyStrong">Outside</Txt>
            <Txt v="small">{Math.round(state.outdoor.rh)}% humidity</Txt>
          </View>
          <Stepper
            value={state.outdoor.t}
            onChange={(t) => dispatch({ type: 'outdoor', patch: { t: Math.max(24, Math.min(36, t)) } })}
          />
        </View>
      </View>

      <Txt v="small" style={{ marginTop: 24 }}>
        Comfort uses the ISO 7730 PMV model. AC energy follows Maneewan et al. (1.13 kW at 22°, 6.14% less per degree). The dehumidifier draws 0.31 kW and the fan 0.045 kW at full speed.
      </Txt>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 28, marginBottom: 10 },
  panel: { backgroundColor: color.paper, borderRadius: 24, padding: 18 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scene: { backgroundColor: color.paper, borderRadius: 20, padding: 16, borderWidth: 2, borderColor: 'transparent' },
  sceneActive: { borderColor: color.jade },
});
