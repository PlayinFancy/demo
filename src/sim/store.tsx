import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import {
  Comfort,
  Devices,
  FanLevel,
  OptionId,
  Outdoor,
  Plan,
  Room,
  airSpeed,
  chosenOption,
  clamp,
  deviceKw,
  formatPmv,
  HUMIDITY_LIMIT,
  HUMIDITY_TARGET,
  makePlan,
  OPTION_NAMES,
  roomPmv,
  stepRoom,
} from './model';
import { ppd, sensationLabel } from './pmv';

export type Mode = 'auto' | 'manual';
export type Sheet = null | 'feedback' | 'plan' | 'override';

export type LogEntry = {
  id: number;
  at: number; // sim clock hours
  kind: 'decision' | 'device' | 'feedback' | 'override' | 'system';
  title: string;
  detail?: string;
};

export type Sample = {
  at: number;
  pmv: number;
  t: number;
  rh: number;
  kw: number;
  baselineKw: number;
};

export type Feedback = {
  vote: number;
  humidity: 'dry' | 'ok' | 'humid';
  air: 'less' | 'ok' | 'more';
};

export type Kwh = { ac: number; dehum: number; fan: number };

export type ScenarioId = 'arriving' | 'warm';

export type State = {
  scenario: ScenarioId;
  clock: number;
  startedAt: number;
  speed: number;
  running: boolean;
  mode: Mode;
  devices: Devices;
  room: Room;
  outdoor: Outdoor;
  comfort: Comfort;
  target: number;
  habitSet: number;
  baseline: { room: Room; devices: Devices };
  plan: Plan | null;
  planIsNew: boolean;
  kwh: Kwh;
  baselineKwh: number;
  series: Sample[];
  log: LogEntry[];
  sheet: Sheet;
  lastReplan: number;
  nextLogId: number;
};

type Action =
  | { type: 'tick'; dtSec: number }
  | { type: 'speed'; speed: number }
  | { type: 'toggleRun' }
  | { type: 'sheet'; sheet: Sheet }
  | { type: 'startAuto' }
  | { type: 'takeOver'; reason: string }
  | { type: 'device'; patch: Partial<Devices> }
  | { type: 'feedback'; feedback: Feedback }
  | { type: 'scenario'; id: ScenarioId }
  | { type: 'comfort'; patch: Partial<Comfort> }
  | { type: 'habit'; set: number }
  | { type: 'outdoor'; patch: Partial<Outdoor> }
  | { type: 'seenPlan' };

const SCENARIOS: Record<ScenarioId, { name: string; description: string }> = {
  arriving: {
    name: 'Arriving home',
    description: '29.5°C and 80% humidity at 18:00. Everything is off and auto is paused.',
  },
  warm: {
    name: 'Feeling warm',
    description: 'The report scenario: AC at 26°C and humidity at 78%. Tell the app you feel warm.',
  },
};
export { SCENARIOS };

export function initial(id: ScenarioId, keep?: Partial<State>): State {
  const comfort = keep?.comfort ?? { met: 1.0, clo: 0.5 };
  const habitSet = keep?.habitSet ?? 22;
  const outdoor = keep?.outdoor ?? { t: 30, rh: 80 };
  const base: Omit<State, 'room' | 'devices' | 'baseline' | 'log'> = {
    scenario: id,
    clock: 18,
    startedAt: 18,
    speed: keep?.speed ?? 60,
    running: true,
    mode: 'manual',
    outdoor,
    comfort,
    target: -1.31,
    habitSet,
    plan: null,
    planIsNew: false,
    kwh: { ac: 0, dehum: 0, fan: 0 },
    baselineKwh: 0,
    series: [],
    sheet: null,
    lastReplan: 18,
    nextLogId: 2,
  };
  const habit: Devices = { acOn: true, acSet: habitSet, fan: 0, dehumOn: false };
  if (id === 'warm') {
    const room = { t: 26, rh: 78 };
    return {
      ...base,
      target: 0,
      room,
      devices: { acOn: true, acSet: 26, fan: 0, dehumOn: false },
      baseline: { room, devices: habit },
      log: [{ id: 1, at: 18, kind: 'system', title: 'AC running at 26°', detail: 'Auto is paused, so the devices run as you left them.' }],
    };
  }
  const room = { t: 29.5, rh: 80 };
  return {
    ...base,
    room,
    devices: { acOn: false, acSet: habitSet, fan: 0, dehumOn: false },
    baseline: { room, devices: habit },
    log: [{ id: 1, at: 18, kind: 'system', title: 'You arrived home', detail: 'Room is 29.5° with 80% humidity. All devices are off.' }],
  };
}

function addLog(s: State, e: Omit<LogEntry, 'id' | 'at'>): State {
  return { ...s, log: [{ ...e, id: s.nextLogId, at: s.clock }, ...s.log].slice(0, 120), nextLogId: s.nextLogId + 1 };
}

function dehumWanted(plan: Plan, rh: number, currentlyOn: boolean): boolean {
  if (!chosenOption(plan).dehum && rh <= HUMIDITY_LIMIT + 2) return false;
  if (currentlyOn) return rh > HUMIDITY_TARGET;
  return rh >= HUMIDITY_LIMIT;
}

/** Apply the plan to the devices, logging what changed. */
function applyPlan(s: State, plan: Plan): State {
  const o = chosenOption(plan);
  const next: Devices = {
    acOn: true,
    acSet: o.acSet,
    fan: o.fan,
    dehumOn: dehumWanted(plan, s.room.rh, s.devices.dehumOn),
  };
  let out = { ...s, devices: next };
  const d = s.devices;
  if (!d.acOn || d.acSet !== next.acSet) {
    out = addLog(out, { kind: 'device', title: `AC set to ${next.acSet}°` });
  }
  if (d.fan !== next.fan) {
    out = addLog(out, { kind: 'device', title: next.fan ? `Fan on, speed ${next.fan}` : 'Fan off' });
  }
  if (d.dehumOn !== next.dehumOn) {
    out = addLog(out, {
      kind: 'device',
      title: next.dehumOn ? 'Dehumidifier on' : 'Dehumidifier off',
      detail: next.dehumOn ? `Drying the air from ${Math.round(s.room.rh)}% to ${HUMIDITY_TARGET}%.` : undefined,
    });
  }
  return out;
}

function explain(plan: Plan): string {
  const o = chosenOption(plan);
  const acOnly = plan.options.find((x) => x.id === 'ac')!;
  const saved = acOnly.kwh - o.kwh;
  if (o.id === 'ac') return 'Cooling with the AC alone is the cheapest way to reach your comfort target right now.';
  const base = `Uses ${saved.toFixed(1)} kWh less over the next ${plan.horizonH} hours than lowering the AC to ${acOnly.acSet}°.`;
  if (!acOnly.humidityOk && saved < 0) {
    return `Costs ${(-saved).toFixed(1)} kWh more than lowering the AC, but the AC alone would leave humidity near ${Math.round(acOnly.predictedRh)}%.`;
  }
  return base;
}

function replan(s: State, reason: string, force: boolean): State {
  const plan = makePlan(s.room, s.target, s.comfort, s.clock);
  if (!force && s.plan) {
    const prev = s.plan.chosen;
    const prevNow = plan.options.find((x) => x.id === prev)!;
    const next = chosenOption(plan);
    // The dehumidifier is switched by humidity on its own, so only a different
    // AC setpoint or fan speed counts as a new plan.
    const sameSettings = next.acSet === s.devices.acSet && next.fan === s.devices.fan;
    const worthIt = next.kwh < prevNow.kwh * 0.97 || !prevNow.hitsTarget;
    if (sameSettings || !worthIt) {
      return { ...s, lastReplan: s.clock };
    }
  }
  let out: State = { ...s, plan, lastReplan: s.clock, planIsNew: force };
  out = addLog(out, {
    kind: 'decision',
    title: `${reason}: ${OPTION_NAMES[plan.chosen].toLowerCase()}`,
    detail: explain(plan),
  });
  return applyPlan(out, plan);
}

function tick(s: State, dtSec: number): State {
  if (!s.running) return s;
  let remaining = (dtSec * s.speed) / 3600;
  let out = s;
  while (remaining > 1e-9) {
    const dt = Math.min(remaining, 1 / 60);
    remaining -= dt;
    out = stepOnce(out, dt);
  }
  return out;
}

function stepOnce(s: State, dtH: number): State {
  const anyOn = s.devices.acOn || s.devices.fan > 0 || s.devices.dehumOn;
  const kw = deviceKw(s.devices, s.room.t);
  const room = stepRoom(s.room, s.devices, s.outdoor, dtH);

  // Baseline: the household's usual habit (AC alone at a fixed setpoint),
  // only counted while the real system is cooling so both cover the same time.
  let baseline = s.baseline;
  let baseKw = 0;
  if (anyOn) {
    baseKw = deviceKw(baseline.devices, baseline.room.t).ac;
    baseline = { ...baseline, room: stepRoom(baseline.room, baseline.devices, s.outdoor, dtH) };
  }

  let out: State = {
    ...s,
    clock: s.clock + dtH,
    room,
    baseline,
    kwh: { ac: s.kwh.ac + kw.ac * dtH, dehum: s.kwh.dehum + kw.dehum * dtH, fan: s.kwh.fan + kw.fan * dtH },
    baselineKwh: s.baselineKwh + baseKw * dtH,
  };

  if (out.mode === 'auto' && out.plan) {
    const want = dehumWanted(out.plan, room.rh, out.devices.dehumOn);
    if (want !== out.devices.dehumOn) {
      out = { ...out, devices: { ...out.devices, dehumOn: want } };
      out = addLog(out, {
        kind: 'device',
        title: want ? 'Dehumidifier on' : 'Dehumidifier off',
        detail: want
          ? `Humidity climbed to ${Math.round(room.rh)}%. Drying it back to ${HUMIDITY_TARGET}%.`
          : `Humidity reached ${HUMIDITY_TARGET}%. The room should stay dry for a few hours.`,
      });
    }
    if (out.clock - out.lastReplan >= 0.5) {
      out = replan(out, 'Changed plan', false);
    }
  }

  const last = out.series[out.series.length - 1];
  if (!last || out.clock - last.at >= 5 / 60) {
    const sample: Sample = {
      at: out.clock,
      pmv: roomPmv(out.room, out.devices, out.comfort),
      t: out.room.t,
      rh: out.room.rh,
      kw: anyOn ? kw.ac + kw.dehum + kw.fan : 0,
      baselineKw: baseKw,
    };
    out = { ...out, series: [...out.series, sample].slice(-400) };
  }
  return out;
}

export function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'tick':
      return tick(s, a.dtSec);
    case 'speed':
      return { ...s, speed: a.speed, running: true };
    case 'toggleRun':
      return { ...s, running: !s.running };
    case 'sheet':
      return { ...s, sheet: a.sheet };
    case 'seenPlan':
      return { ...s, planIsNew: false, sheet: null };
    case 'startAuto': {
      const out = addLog({ ...s, mode: 'auto' }, { kind: 'system', title: 'Auto turned on' });
      return { ...replan(out, 'Chose', true), sheet: 'plan' };
    }
    case 'takeOver': {
      const out = addLog(
        { ...s, mode: 'manual', sheet: null },
        { kind: 'override', title: 'You took over', detail: `Reason: ${a.reason}` },
      );
      return out;
    }
    case 'device': {
      const devices = { ...s.devices, ...a.patch };
      if (devices.acOn) devices.acSet = clamp(devices.acSet, 16, 30);
      let label = '';
      if (a.patch.acOn !== undefined) label = a.patch.acOn ? 'AC on' : 'AC off';
      else if (a.patch.acSet !== undefined) label = `AC set to ${devices.acSet}°`;
      else if (a.patch.fan !== undefined) label = devices.fan ? `Fan speed ${devices.fan}` : 'Fan off';
      else if (a.patch.dehumOn !== undefined) label = devices.dehumOn ? 'Dehumidifier on' : 'Dehumidifier off';
      return addLog({ ...s, devices }, { kind: 'override', title: `${label} (by you)` });
    }
    case 'feedback': {
      const { vote, humidity, air } = a.feedback;
      const now = roomPmv(s.room, s.devices, s.comfort);
      const target = clamp(now - 0.5 * vote, -2, 1);
      const extras = [
        humidity === 'humid' ? 'air feels humid' : humidity === 'dry' ? 'air feels dry' : null,
        air === 'more' ? 'wants more air movement' : air === 'less' ? 'wants less air movement' : null,
      ].filter(Boolean);
      let out = addLog(
        { ...s, target },
        {
          kind: 'feedback',
          title: `You feel ${sensationLabel(vote).toLowerCase()}`,
          detail: `Predicted ${formatPmv(now)}. New comfort target ${formatPmv(target)}${extras.length ? `; ${extras.join(', ')}` : ''}.`,
        },
      );
      out = { ...out, mode: 'auto' };
      return { ...replan(out, 'Re-planned', true), sheet: 'plan' };
    }
    case 'scenario':
      return initial(a.id, s);
    case 'comfort':
      return { ...s, comfort: { ...s.comfort, ...a.patch } };
    case 'habit':
      return { ...s, habitSet: a.set, baseline: { ...s.baseline, devices: { ...s.baseline.devices, acSet: a.set } } };
    case 'outdoor':
      return { ...s, outdoor: { ...s.outdoor, ...a.patch } };
  }
}

type Ctx = {
  state: State;
  dispatch: React.Dispatch<Action>;
  derived: {
    pmv: number;
    ppd: number;
    airSpeed: number;
    kwNow: { ac: number; dehum: number; fan: number; total: number };
    totalKwh: number;
    saving: number; // fraction, vs baseline
  };
};

const SimContext = createContext<Ctx | null>(null);

export function SimProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => initial('arriving'));
  const last = useRef(0);

  useEffect(() => {
    last.current = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const dt = Math.min(1, (now - last.current) / 1000);
      last.current = now;
      dispatch({ type: 'tick', dtSec: dt });
    }, 200);
    return () => clearInterval(id);
  }, []);

  const derived = useMemo(() => {
    const p = roomPmv(state.room, state.devices, state.comfort);
    const kw = deviceKw(state.devices, state.room.t);
    const totalKwh = state.kwh.ac + state.kwh.dehum + state.kwh.fan;
    const saving = state.baselineKwh > 0.05 ? 1 - totalKwh / state.baselineKwh : 0;
    return {
      pmv: p,
      ppd: ppd(p),
      airSpeed: airSpeed(state.devices),
      kwNow: { ...kw, total: kw.ac + kw.dehum + kw.fan },
      totalKwh,
      saving,
    };
  }, [state]);

  const value = useMemo(() => ({ state, dispatch, derived }), [state, derived]);
  return <SimContext.Provider value={value}>{children}</SimContext.Provider>;
}

export function useSim() {
  const ctx = useContext(SimContext);
  if (!ctx) throw new Error('useSim must be used inside SimProvider');
  return ctx;
}

export type { FanLevel, OptionId };
