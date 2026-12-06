import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatClock } from '../../sim/model';
import { LogEntry, useSim } from '../../sim/store';
import { Button } from '../../ui/controls';
import { color } from '../../ui/theme';
import { Txt } from '../../ui/Txt';

const KIND_COLOR: Record<LogEntry['kind'], string> = {
  decision: color.jade,
  device: color.ink3,
  feedback: color.scale[5],
  override: color.alert,
  system: color.line,
};

const KIND_NAME: Record<LogEntry['kind'], string> = {
  decision: 'Decision',
  device: 'Device',
  feedback: 'Feedback',
  override: 'Override',
  system: 'Note',
};

export default function ActivityScreen() {
  const insets = useSafeAreaInsets();
  const { state } = useSim();
  const feedbacks = state.log.filter((l) => l.kind === 'feedback').length;
  const overrides = state.log.filter((l) => l.kind === 'override').length;
  const decisions = state.log.filter((l) => l.kind === 'decision').length;

  const share = () => {
    const rows = state.log
      .slice()
      .reverse()
      .map((l) => [formatClock(l.at), KIND_NAME[l.kind], l.title, l.detail ?? ''].map((c) => `"${c.replace(/"/g, '""')}"`).join(','));
    const csv = ['time,type,event,detail', ...rows].join('\n');
    Share.share({ message: csv, title: 'Sejuk study log' }).catch(() => {});
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: color.mist }}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 32 }}
    >
      <Txt v="h1">Activity</Txt>
      <Txt v="small" style={{ marginTop: 4 }}>
        Every decision, change and piece of feedback, newest first. This is the log the user study analyses.
      </Txt>

      <View style={styles.stats}>
        <Stat n={decisions} label="decisions" />
        <Stat n={feedbacks} label="feedback" />
        <Stat n={overrides} label="overrides" />
      </View>

      <View style={styles.panel}>
        {state.log.map((l, i) => (
          <View key={l.id} style={styles.item}>
            <Txt v="small" style={styles.time}>
              {formatClock(l.at)}
            </Txt>
            <View style={styles.rail}>
              <View style={[styles.dot, { backgroundColor: KIND_COLOR[l.kind] }]} />
              {i < state.log.length - 1 && <View style={styles.line} />}
            </View>
            <View style={{ flex: 1, paddingBottom: 16 }}>
              <Txt v="bodyStrong">{l.title}</Txt>
              {l.detail ? <Txt v="small">{l.detail}</Txt> : null}
            </View>
          </View>
        ))}
      </View>

      <Button label="Share study log" kind="secondary" onPress={share} style={{ marginTop: 16 }} />
    </ScrollView>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Txt v="num" style={{ fontSize: 28, lineHeight: 32 }}>
        {n}
      </Txt>
      <Txt v="small">{label}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 10, marginTop: 18, marginBottom: 12 },
  stat: { flex: 1, backgroundColor: color.paper, borderRadius: 16, padding: 14 },
  panel: { backgroundColor: color.paper, borderRadius: 24, paddingHorizontal: 16, paddingTop: 18 },
  item: { flexDirection: 'row', gap: 10 },
  time: { width: 42, paddingTop: 2, fontVariant: ['tabular-nums'] },
  rail: { width: 12, alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },
  line: { flex: 1, width: 2, backgroundColor: color.mist, marginTop: 4 },
});
