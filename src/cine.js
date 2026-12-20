import {ease, BOLTS} from './internals.js';

/* The hero film, following the reference video:
   turntable → logo close-up → nameplate → exploded view → terminal box → reassembly.
   focus: point of the motor (model mm) to hold at screen position (sx, sy, fractions of the view)
   w, h:  millimetres that must fit across / down the screen (smaller = closer)
   ex, box: separation of the body and of the terminal box; text: opacity of the page copy */
const FULL = {focus: [0, 10, 260], w: 1420, h: 640, sx: .24, sy: -.02, rx: .14, ry: -.6, rz: 0, ex: 0, box: 0, text: 1, floor: 1};
const k = (t, from, o, caption = '') => ({...from, ...o, t, caption});

function frames(portrait) {
  const full = portrait ? {...FULL, w: 670, h: 1340, sx: 0, sy: .23} : FULL;
  const logo = {...full, focus: [0, 148, 308], w: portrait ? 190 : 330, h: portrait ? 420 : 215, sx: portrait ? 0 : .16, sy: portrait ? .14 : 0, rx: .92, ry: -.95, text: .06, floor: 0};
  const plate = {...full, focus: [-104, 6, 262], w: portrait ? 108 : 170, h: portrait ? 260 : 108, sx: portrait ? 0 : .1, sy: portrait ? .1 : 0, rx: .04, ry: -.22, text: 0, floor: 0};
  const open = {...full, focus: [0, 8, 180], w: portrait ? 820 : 1840, h: portrait ? 1750 : 900, sx: 0, sy: portrait ? .04 : -.01, rx: .24, ry: -.42, rz: portrait ? .95 : 0, ex: 1, text: 0, floor: .25};
  const tbox = {...open, focus: [0, 265, 308], w: portrait ? 400 : 980, h: portrait ? 900 : 545, sx: portrait ? 0 : .06, sy: portrait ? .05 : -.02, rx: .3, ry: -.72, rz: 0, box: 1, floor: 0};
  const bolts = {...full, focus: [0, 0, 250], w: portrait ? 470 : 1000, h: portrait ? 950 : 500, sx: 0, sy: portrait ? .06 : 0, rx: .24, ry: -.92, ex: BOLTS, text: 0, floor: .3};
  const EIGHT = '8 main bolts · 4 front, 4 rear';
  return [
    k(0, full, {}),
    k(3.2, full, {ry: -.2}),
    k(5.4, logo, {}, 'Signature terminal box'),
    k(7.6, logo, {ry: -.62, rx: .8}, 'Signature terminal box'),
    k(9.4, plate, {}, 'Rating plate'),
    k(11.6, plate, {ry: .14}, 'Rating plate'),
    k(13.4, full, {ry: -.5, text: 0}),
    k(15.6, bolts, {}, EIGHT),
    k(17.0, bolts, {ry: -1.05}, EIGHT),
    k(18.8, open, {}, 'Stator · Rotor · Bearings · Cooling fan'),
    k(22.8, open, {ry: -.72, rx: .18}, 'Stator · Rotor · Bearings · Cooling fan'),
    k(24.6, tbox, {box: 0}, 'Terminal box'),
    k(27.2, tbox, {}, 'Lid · Box · Terminal block · Cable gland'),
    k(29.6, tbox, {ry: -.35}, 'Lid · Box · Terminal block · Cable gland'),
    k(31.4, open, {box: 0, ry: -.5}),
    k(34.2, full, {ry: -.6, text: 1}),
    k(40.2, full, {ry: -.6 + Math.PI * 2, text: 1})
  ];
}

export function createCine() {
  let portrait = null, list = [];
  const out = {focus: [0, 0, 0]};
  return {
    sample(time, isPortrait) {
      if (portrait !== isPortrait) { portrait = isPortrait; list = frames(portrait); }
      const end = list[list.length - 1].t, t = ((time % end) + end) % end;
      let i = 0; while (i < list.length - 2 && list[i + 1].t <= t) i++;
      const a = list[i], b = list[i + 1], u = ease((t - a.t) / (b.t - a.t));
      for (const key of ['w', 'h', 'sx', 'sy', 'rx', 'ry', 'rz', 'text', 'floor']) out[key] = a[key] + (b[key] - a[key]) * u;
      // separation runs linearly here: each part applies its own easing and stagger
      const lin = (t - a.t) / (b.t - a.t);
      out.ex = a.ex + (b.ex - a.ex) * lin; out.box = a.box + (b.box - a.box) * lin;
      for (let j = 0; j < 3; j++) out.focus[j] = a.focus[j] + (b.focus[j] - a.focus[j]) * u;
      out.caption = a.caption === b.caption ? a.caption : (u < .5 ? a.caption : b.caption);
      return out;
    }
  };
}
