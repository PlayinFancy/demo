/**
 * Simulated room, devices and coordinated controller.
 *
 * Nothing here talks to hardware. It stands in for Home Assistant + sensors so the
 * prototype behaves like the system in the report. Device figures come straight
 * from the report:
 *  - AC: 9.04 kWh over 8 h at 22 °C (1.13 kW), 6.14 % less per +1 °C (Maneewan et al.)
 *  - Dehumidifier: Pro Breeze 20 L/day, 0.31 kWh/h, ~2 h from 80 % to 50 %
 *  - Fan: Schallen 16", 0.045 kWh/h at the highest setting
 */
import { pmv } from './pmv';

export type FanLevel = 0 | 1 | 2 | 3;

export type Devices = {
  acOn: boolean;
  acSet: number;
  fan: FanLevel;
  dehumOn: boolean;
};

export type Room = { t: number; rh: number };
export type Outdoor = { t: number; rh: number };

export const FAN_SPEED = [0.1, 0.35, 0.6, 0.8] as const; // m/s at the occupant
export const FAN_KW = [0, 0.025, 0.035, 0.045] as const;
export const DEHUM_KW = 0.31;
export const AC_KW_AT_22 = 1.13;
export const AC_SAVING_PER_DEGREE = 0.0614;
export const TARIFF_RM_PER_KWH = 0.454;
export const HUMIDITY_TARGET = 50;
export const HUMIDITY_LIMIT = 60;
export const AC_MIN = 20;
/** With the AC running, humidity settles here, slowly. */
export const AC_RH_EQ = 65;
export const AC_RH_TAU = 6;
export const AC_MAX = 28;

export function airSpeed(d: Devices): number {
  if (d.fan > 0) return FAN_SPEED[d.fan];
  return d.acOn ? 0.1 : 0.05;
}

export function acKw(set: number, on: boolean, roomT?: number): number {
  if (!on) return 0;
  const steady = AC_KW_AT_22 * (1 - AC_SAVING_PER_DEGREE * (set - 22));
  const pulldown = roomT !== undefined && roomT - set > 0.6 ? 1.15 : 1;
  return Math.max(0.35, steady * pulldown);
}

export function deviceKw(d: Devices, roomT: number) {
  return {
    ac: acKw(d.acSet, d.acOn, roomT),
    dehum: d.dehumOn ? DEHUM_KW : 0,
    fan: FAN_KW[d.fan],
  };
}

/** Advance the room by dtH hours using simple first-order responses. */
export function stepRoom(room: Room, d: Devices, out: Outdoor, dtH: number): Room {
  let t = room.t;
  if (d.acOn) {
    if (t > d.acSet) {
      t = d.acSet + (t - d.acSet) * Math.exp(-dtH / 0.35);
    } else {
      const drift = out.t + (t - out.t) * Math.exp(-dtH / 3);
      t = Math.min(d.acSet, drift);
    }
  } else {
    const eq = out.t - 0.8 + (d.dehumOn ? 0.6 : 0);
    t = eq + (t - eq) * Math.exp(-dtH / 2.5);
  }

  let eqRh: number;
  let tau: number;
  if (d.dehumOn) {
    eqRh = 45;
    tau = 1.0;
  } else if (d.acOn) {
    eqRh = AC_RH_EQ;
    tau = AC_RH_TAU;
  } else {
    eqRh = out.rh;
    tau = 2.5;
  }
  const rh = eqRh + (room.rh - eqRh) * Math.exp(-dtH / tau);
  return { t, rh };
}

export type Comfort = { met: number; clo: number };

export function roomPmv(room: Room, d: Devices, c: Comfort): number {
  return pmv({ ta: room.t, tr: room.t, rh: room.rh, vel: airSpeed(d), met: c.met, clo: c.clo });
}

// ---------------------------------------------------------------------------
// Planner: compare ways to reach the comfort target and pick the cheapest.
// ---------------------------------------------------------------------------

export type OptionId = 'ac' | 'fan' | 'dehum' | 'all';

export const OPTION_NAMES: Record<OptionId, string> = {
  ac: 'Lower the AC',
  fan: 'Fan and AC',
  dehum: 'Dehumidifier and AC',
  all: 'All three together',
};

export type PlanOption = {
  id: OptionId;
  name: string;
  acSet: number;
  fan: FanLevel;
  dehum: boolean;
  predictedPmv: number;
  predictedRh: number;
  kwh: number;
  hitsTarget: boolean;
  humidityOk: boolean;
};

export type Plan = {
  target: number;
  horizonH: number;
  options: PlanOption[];
  chosen: OptionId;
  madeAt: number; // sim clock, hours
  roomAt: Room;
};

const TOLERANCE = 0.15;

function hoursToDry(rh: number): number {
  if (rh <= HUMIDITY_TARGET + 1) return 0;
  return Math.log((rh - 45) / (HUMIDITY_TARGET - 45));
}

function plannedRh(rh: number, dehum: boolean, horizonH: number): number {
  if (dehum) return HUMIDITY_TARGET;
  // Average humidity over the horizon as the AC slowly pulls it towards its equilibrium.
  const factor = (AC_RH_TAU / horizonH) * (1 - Math.exp(-horizonH / AC_RH_TAU));
  return AC_RH_EQ + (rh - AC_RH_EQ) * factor;
}

function solveSetpoint(target: number, rh: number, vel: number, c: Comfort): { set: number; p: number } {
  let best = { set: AC_MIN, p: Infinity };
  for (let s = AC_MIN; s <= AC_MAX + 1e-9; s += 0.5) {
    const p = pmv({ ta: s, tr: s, rh, vel, met: c.met, clo: c.clo });
    if (Math.abs(p - target) < Math.abs(best.p - target)) best = { set: s, p };
  }
  return best;
}

export function makePlan(room: Room, target: number, c: Comfort, clock: number, horizonH = 8): Plan {
  const combos: { id: OptionId; fan: FanLevel; dehum: boolean }[] = [
    { id: 'ac', fan: 0, dehum: false },
    { id: 'fan', fan: 3, dehum: false },
    { id: 'dehum', fan: 0, dehum: true },
    { id: 'all', fan: 3, dehum: true },
  ];
  const options: PlanOption[] = combos.map(({ id, fan, dehum }) => {
    const rh = plannedRh(room.rh, dehum, horizonH);
    const { set, p } = solveSetpoint(target, rh, FAN_SPEED[fan], c);
    const dehumHours = dehum ? hoursToDry(room.rh) + 0.1 * horizonH : 0;
    const kwh = acKw(set, true) * horizonH + FAN_KW[fan] * horizonH + DEHUM_KW * dehumHours;
    return {
      id,
      name: OPTION_NAMES[id],
      acSet: set,
      fan,
      dehum,
      predictedPmv: p,
      predictedRh: rh,
      kwh,
      hitsTarget: Math.abs(p - target) <= TOLERANCE,
      humidityOk: rh <= HUMIDITY_LIMIT + 2,
    };
  });

  const pick = (list: PlanOption[]) => list.slice().sort((a, b) => a.kwh - b.kwh)[0];
  const good = options.filter((o) => o.hitsTarget && o.humidityOk);
  const onTarget = options.filter((o) => o.hitsTarget);
  const chosen =
    pick(good) ??
    pick(onTarget) ??
    options.slice().sort((a, b) => Math.abs(a.predictedPmv - target) - Math.abs(b.predictedPmv - target))[0];

  return { target, horizonH, options, chosen: chosen.id, madeAt: clock, roomAt: room };
}

export function chosenOption(plan: Plan): PlanOption {
  return plan.options.find((o) => o.id === plan.chosen)!;
}

export function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

export function formatClock(h: number): string {
  const total = Math.floor(h * 60);
  const hh = Math.floor(total / 60) % 24;
  const mm = total % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function formatPmv(v: number): string {
  const r = Math.round(v * 10) / 10;
  if (r === 0) return '0.0';
  return `${r > 0 ? '+' : '−'}${Math.abs(r).toFixed(1)}`;
}
