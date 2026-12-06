/**
 * Predicted Mean Vote / Predicted Percentage Dissatisfied.
 * ISO 7730 / ASHRAE 55 Fanger model, as used in the report's hypothesis.
 */
export type PmvInput = {
  ta: number; // air temperature, °C
  tr: number; // mean radiant temperature, °C
  vel: number; // air speed, m/s
  rh: number; // relative humidity, %
  met: number; // metabolic rate, met
  clo: number; // clothing insulation, clo
};

export function pmv({ ta, tr, vel, rh, met, clo }: PmvInput): number {
  const pa = rh * 10 * Math.exp(16.6536 - 4030.183 / (ta + 235));
  const icl = 0.155 * clo;
  const m = met * 58.15;
  const w = 0;
  const mw = m - w;
  const fcl = icl <= 0.078 ? 1 + 1.29 * icl : 1.05 + 0.645 * icl;
  const hcf = 12.1 * Math.sqrt(vel);
  const taa = ta + 273;
  const tra = tr + 273;

  let tcla = taa + (35.5 - ta) / (3.5 * icl + 0.1);
  const p1 = icl * fcl;
  const p2 = p1 * 3.96;
  const p3 = p1 * 100;
  const p4 = p1 * taa;
  const p5 = 308.7 - 0.028 * mw + p2 * Math.pow(tra / 100, 4);
  let xn = tcla / 100;
  let xf = tcla / 50;
  let hc = hcf;
  let n = 0;
  while (Math.abs(xn - xf) > 0.00015 && n < 150) {
    xf = (xf + xn) / 2;
    const hcn = 2.38 * Math.pow(Math.abs(100 * xf - taa), 0.25);
    hc = hcf > hcn ? hcf : hcn;
    xn = (p5 + p4 * hc - p2 * Math.pow(xf, 4)) / (100 + p3 * hc);
    n++;
  }
  const tcl = 100 * xn - 273;

  const hl1 = 3.05 * 0.001 * (5733 - 6.99 * mw - pa);
  const hl2 = mw > 58.15 ? 0.42 * (mw - 58.15) : 0;
  const hl3 = 1.7 * 0.00001 * m * (5867 - pa);
  const hl4 = 0.0014 * m * (34 - ta);
  const hl5 = 3.96 * fcl * (Math.pow(xn, 4) - Math.pow(tra / 100, 4));
  const hl6 = fcl * hc * (tcl - ta);
  const ts = 0.303 * Math.exp(-0.036 * m) + 0.028;
  return ts * (mw - hl1 - hl2 - hl3 - hl4 - hl5 - hl6);
}

export function ppd(pmvValue: number): number {
  return 100 - 95 * Math.exp(-0.03353 * Math.pow(pmvValue, 4) - 0.2179 * Math.pow(pmvValue, 2));
}

/** ASHRAE seven-point thermal sensation scale. */
export const SENSATIONS = [
  { value: -3, label: 'Cold' },
  { value: -2, label: 'Cool' },
  { value: -1, label: 'Slightly cool' },
  { value: 0, label: 'Neutral' },
  { value: 1, label: 'Slightly warm' },
  { value: 2, label: 'Warm' },
  { value: 3, label: 'Hot' },
] as const;

export function sensationLabel(v: number): string {
  const i = Math.max(-3, Math.min(3, Math.round(v))) + 3;
  return SENSATIONS[i].label;
}
