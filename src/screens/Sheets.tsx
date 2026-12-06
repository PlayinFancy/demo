import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { chosenOption, formatPmv, HUMIDITY_LIMIT, PlanOption } from '../sim/model';
import { sensationLabel } from '../sim/pmv';
import { Feedback, useSim } from '../sim/store';
import { ComfortBand } from '../ui/ComfortBand';
import { Button, Segmented, tap } from '../ui/controls';
import { Sheet } from '../ui/Sheet';
import { color, font, scaleColor } from '../ui/theme';
import { Txt } from '../ui/Txt';

export function Sheets() {
  return (
    <>
      <FeedbackSheet />
      <PlanSheet />
      <OverrideSheet />
    </>
  );
}

// Sheets with a form mount only while open, so each opening starts fresh.
function FeedbackSheet() {
  const { state } = useSim();
  return state.sheet === 'feedback' ? <FeedbackForm /> : null;
}

function FeedbackForm() {
  const { dispatch } = useSim();
  const [vote, setVote] = useState<number | null>(null);
  const [humidity, setHumidity] = useState<Feedback['humidity']>('ok');
  const [air, setAir] = useState<Feedback['air']>('ok');

  return (
    <Sheet
      visible
      onClose={() => dispatch({ type: 'sheet', sheet: null })}
      title="How do you feel?"
      subtitle="Tap the point on the scale that matches how you feel right now."
      footer={
        <Button
          label="Send feedback"
          disabled={vote === null}
          onPress={() => vote !== null && dispatch({ type: 'feedback', feedback: { vote, humidity, air } })}
        />
      }
    >
      <ComfortBand onPick={setVote} picked={vote} />
      <Txt v="h2" style={{ marginTop: 14, minHeight: 28, color: vote === null ? color.ink3 : color.ink }}>
        {vote === null ? 'Nothing picked yet' : sensationLabel(vote)}
      </Txt>

      <Txt v="bodyStrong" style={styles.q}>
        The air feels
      </Txt>
      <Segmented
        value={humidity}
        onChange={setHumidity}
        options={[
          { value: 'dry', label: 'Too dry' },
          { value: 'ok', label: 'Fine' },
          { value: 'humid', label: 'Too humid' },
        ]}
      />

      <Txt v="bodyStrong" style={styles.q}>
        Air movement
      </Txt>
      <Segmented
        value={air}
        onChange={setAir}
        options={[
          { value: 'less', label: 'Less please' },
          { value: 'ok', label: 'Fine' },
          { value: 'more', label: 'More please' },
        ]}
      />
    </Sheet>
  );
}

function OptionRow({ o, chosen, maxKwh }: { o: PlanOption; chosen: boolean; maxKwh: number }) {
  const parts = [`AC ${o.acSet}°`, o.fan ? 'fan on' : null, o.dehum ? 'dehumidifier' : null].filter(Boolean).join(', ');
  return (
    <View style={[styles.opt, chosen && styles.optChosen]}>
      <View style={styles.optHead}>
        <View style={{ flex: 1 }}>
          <Txt v="bodyStrong" style={chosen ? { fontFamily: font.display, fontSize: 18 } : undefined}>
            {o.name}
          </Txt>
          <Txt v="small">{parts}</Txt>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Txt v="num" style={{ fontSize: 20 }}>
            {o.kwh.toFixed(1)}
          </Txt>
          <Txt v="micro">kWh</Txt>
        </View>
      </View>
      <View style={styles.barTrack}>
        <View
          style={[
            styles.bar,
            { width: `${(o.kwh / maxKwh) * 100}%`, backgroundColor: chosen ? color.jade : color.ink3 },
          ]}
        />
      </View>
      <View style={styles.optMeta}>
        <View style={[styles.dot, { backgroundColor: scaleColor(o.predictedPmv) }]} />
        <Txt v="small">Feels {formatPmv(o.predictedPmv)}</Txt>
        <Txt v="small" style={{ color: o.humidityOk ? color.ink2 : color.alert }}>
          {o.humidityOk ? `Humidity ${Math.round(o.predictedRh)}%` : `Humidity stays near ${Math.round(o.predictedRh)}%`}
        </Txt>
      </View>
      {chosen && (
        <Txt v="micro" style={styles.chosenTag}>
          Using this
        </Txt>
      )}
    </View>
  );
}

function PlanSheet() {
  const { state, dispatch } = useSim();
  const plan = state.plan;
  const visible = state.sheet === 'plan' && !!plan;
  if (!plan) return null;
  const chosen = chosenOption(plan);
  const acOnly = plan.options.find((o) => o.id === 'ac')!;
  const maxKwh = Math.max(...plan.options.map((o) => o.kwh));
  const ordered = [chosen, ...plan.options.filter((o) => o.id !== chosen.id)];
  const diff = acOnly.kwh - chosen.kwh;

  return (
    <Sheet
      visible={visible}
      onClose={() => dispatch({ type: 'seenPlan' })}
      title="Four ways to get you comfortable"
      subtitle={`Each one aims for ${formatPmv(plan.target)} (${sensationLabel(plan.target).toLowerCase()}). Energy is estimated for the next ${plan.horizonH} hours. Humidity should stay under ${HUMIDITY_LIMIT}%.`}
      footer={<Button label="Got it" onPress={() => dispatch({ type: 'seenPlan' })} />}
    >
      <View style={{ gap: 10, paddingTop: 10 }}>
        {ordered.map((o) => (
          <OptionRow key={o.id} o={o} chosen={o.id === chosen.id} maxKwh={maxKwh} />
        ))}
      </View>
      {chosen.id !== 'ac' && (
        <Txt v="body" style={{ marginTop: 16, color: color.ink2 }}>
          {diff >= 0
            ? `Compared with only lowering the AC, this saves about ${diff.toFixed(1)} kWh (RM ${(diff * 0.454).toFixed(2)}) tonight.`
            : `This uses ${(-diff).toFixed(1)} kWh more than only lowering the AC, which would leave the room too humid.`}
        </Txt>
      )}
    </Sheet>
  );
}

const REASONS = ['Too warm', 'Too cold', 'Too humid', 'Fan is too noisy', 'Just checking'];

function OverrideSheet() {
  const { state } = useSim();
  return state.sheet === 'override' ? <OverrideForm /> : null;
}

function OverrideForm() {
  const { dispatch } = useSim();
  const [reason, setReason] = useState<string | null>(null);

  return (
    <Sheet
      visible
      onClose={() => dispatch({ type: 'sheet', sheet: null })}
      title="Take control"
      subtitle="Auto pauses and you set each device yourself. Your reason is saved for the study."
      footer={
        <>
          <Button label="Take control" disabled={!reason} onPress={() => reason && dispatch({ type: 'takeOver', reason })} />
          <Button label="Keep auto on" kind="quiet" onPress={() => dispatch({ type: 'sheet', sheet: null })} />
        </>
      }
    >
      <View style={styles.chips}>
        {REASONS.map((r) => {
          const on = r === reason;
          return (
            <Pressable
              key={r}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => {
                tap();
                setReason(r);
              }}
              style={[styles.chip, on && { backgroundColor: color.ink, borderColor: color.ink }]}
            >
              <Txt v="bodyStrong" style={{ color: on ? color.paper : color.ink }}>
                {r}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  q: { marginTop: 22, marginBottom: 8 },
  opt: {
    borderRadius: 18,
    padding: 14,
    backgroundColor: color.mist,
    gap: 8,
  },
  optChosen: { backgroundColor: color.jadeSoft, borderWidth: 2, borderColor: color.jade },
  optHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  barTrack: { height: 6, borderRadius: 3, backgroundColor: 'rgba(18,48,42,0.08)', overflow: 'hidden' },
  bar: { height: 6, borderRadius: 3 },
  optMeta: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  chosenTag: {
    position: 'absolute',
    top: -9,
    right: 14,
    backgroundColor: color.jade,
    color: color.paper,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
    fontFamily: font.bodySemi,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 42,
    borderRadius: 21,
    paddingHorizontal: 16,
    justifyContent: 'center',
    backgroundColor: color.paper,
    borderWidth: 1,
    borderColor: color.line,
  },
});
