import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* Parts seen in the reference renders that the outer-body CAD file does not contain.
   Everything is built in the model's own millimetre space (motor axis = Z, drive end = +Z).
   The body meshes from the CAD file are never touched. */

const std = (color, metalness, roughness, extra = {}) => new THREE.MeshStandardMaterial({color, metalness, roughness, envMapIntensity: 1.6, ...extra});
const clamp01 = v => Math.min(1, Math.max(0, v));
export const ease = v => { v = clamp01(v); return v * v * v * (v * (v * 6 - 15) + 10); };
/* The opening runs in two beats: the eight main bolts unscrew (0 → BOLTS), then everything separates. */
export const BOLTS = .24;

/* Fan cover as shown in the reference renders: deep skirt with a rolled lip, rounded shoulder and a
   square-hole grille. It replaces the shallow, closed cover in the CAD file. Model millimetres. */
export function createFanCover() {
  const profile = [[109, 172], [112, 172], [112, 96], [113.6, 93], [112, 90], [108, 72], [99, 52], [90, 38], [85, 34],
    [80, 34], [77, 39], [75, 39], [75, 42], [82, 42], [88, 45], [96, 57], [105, 76], [109, 92], [109, 172]];
  const shell = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 120).rotateX(Math.PI / 2);
  const lip = new THREE.TorusGeometry(111.2, 2.2, 10, 120).translate(0, 0, 171);
  const face = new THREE.Shape().absarc(0, 0, 76, 0, Math.PI * 2);
  face.holes.push(new THREE.Path().absarc(0, 0, 5.5, 0, Math.PI * 2, true));
  const pitch = 10.6, half = 3.6;
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
    const x = i * pitch, y = j * pitch;
    if (Math.hypot(x, y) > 66 || (Math.abs(i) <= 1 && Math.abs(j) <= 1) || (j === 0 && Math.abs(i) === 2)) continue;
    face.holes.push(new THREE.Path().moveTo(x - half, y - half).lineTo(x - half, y + half).lineTo(x + half, y + half).lineTo(x + half, y - half).lineTo(x - half, y - half));
  }
  const grille = new THREE.ExtrudeGeometry(face, {depth: 3, bevelEnabled: false, curveSegments: 72}).translate(0, 0, 39);
  const all = [shell, lip, grille].map(g => g.index ? g.toNonIndexed() : g);
  const out = mergeGeometries(all);
  out.computeBoundingBox();
  return out;
}

export function createInternals() {
  const steel = std(0xc9d2d8, 1, .26), dark = std(0x4a535a, .9, .42), copper = std(0xd9732f, 1, .3),
    brass = std(0xd8b25a, 1, .32), rubber = std(0x14181a, .1, .7), paint = std(0x3f7f84, .55, .34),
    board = std(0x2c6f68, .2, .55);
  const group = new THREE.Group();
  const movers = [], spinners = [], reveal = [];

  /* part: assembled position, exploded offset, stagger delay, channel ('ex' body or 'box' terminal box) */
  function part(name, at, off, delay = 0, channel = 'ex') {
    const g = new THREE.Group(); g.name = name; g.position.set(...at); group.add(g);
    movers.push({g, at: new THREE.Vector3(...at), off: new THREE.Vector3(...off), delay, channel});
    reveal.push({g, channel});
    return g;
  }
  const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.frustumCulled = false; parent.add(m); return m; };
  const alongZ = geo => geo.rotateX(Math.PI / 2);
  const tube = (outer, inner, len, seg = 72) => {
    const h = len / 2, b = 1.2;
    const pts = [[inner, -h + b], [inner + b, -h], [outer - b, -h], [outer, -h + b], [outer, h - b], [outer - b, h], [inner + b, h], [inner, h - b], [inner, -h + b]];
    return alongZ(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg));
  };

  /* stator: slotted lamination stack + copper end windings */
  const stator = part('stator', [0, 0, 262], [0, 0, 235], BOLTS);
  const shape = new THREE.Shape().absarc(0, 0, 86, 0, Math.PI * 2);
  const hole = new THREE.Path(), SLOTS = 36;
  for (let i = 0; i <= SLOTS * 4; i++) {
    const a = -i / (SLOTS * 4) * Math.PI * 2, r = (i % 4 < 2) ? 56 : 69;
    hole[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.holes.push(hole);
  const stack = new THREE.ExtrudeGeometry(shape, {depth: 118, bevelEnabled: false, curveSegments: 64}).translate(0, 0, -59);
  mesh(stack, [dark, dark], stator);
  mesh(tube(86.6, 84, 118), steel, stator);
  for (let k = -5; k <= 5; k++) mesh(new THREE.TorusGeometry(86.7, .45, 4, 96), dark, stator, 0, 0, k * 10);
  for (const side of [-1, 1]) {
    const loops = [];
    for (let i = 0; i < SLOTS; i++) {
      const a0 = i / SLOTS * Math.PI * 2, span = Math.PI * 2 / SLOTS * 5;
      for (const [r, reach] of [[66, 25], [73, 19]]) {
        const pts = [0, .2, .5, .8, 1].map(t => {
          const a = a0 + span * t, out = Math.sin(Math.PI * t);
          return new THREE.Vector3(Math.cos(a) * (r + out * 4), Math.sin(a) * (r + out * 4), side * (57 + Math.sqrt(out) * reach));
        });
        loops.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 1.7, 5));
      }
    }
    mesh(mergeGeometries(loops), copper, stator);
    loops.forEach(g => g.dispose());
  }

  /* rotor: rides on the existing shaft */
  const rotor = part('rotor', [0, 0, 262], [0, 0, -215], BOLTS);
  const rot = new THREE.Group(); rotor.add(rot); spinners.push({o: rot, k: 1});
  mesh(tube(53, 18, 122), steel, rot);
  const bars = [];
  for (let i = 0; i < 28; i++) {
    const g = new THREE.BoxGeometry(2.2, 1.1, 124, 1, 1, 12), p = g.attributes.position;
    const a0 = i / 28 * Math.PI * 2;
    for (let v = 0; v < p.count; v++) {
      const z = p.getZ(v), a = a0 + z * .0028, rr = 53.2 + p.getY(v), t = p.getX(v);
      p.setXY(v, Math.cos(a) * rr - Math.sin(a) * t, Math.sin(a) * rr + Math.cos(a) * t);
    }
    bars.push(g);
  }
  mesh(mergeGeometries(bars), dark, rot);
  for (const s of [-1, 1]) {
    mesh(tube(49, 24, 11), steel, rot, 0, 0, s * 66);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; mesh(new THREE.BoxGeometry(5, 13, 10), steel, rot, Math.cos(a) * 36, Math.sin(a) * 36, s * 74).rotation.z = a - Math.PI / 2; }
  }

  /* deep-groove ball bearings */
  function bearing(name, z, off, delay) {
    const g = part(name, [0, 0, z], [0, 0, off], delay);
    mesh(tube(37, 30.5, 17), steel, g); mesh(tube(24, 18.2, 17), steel, g);
    const balls = new THREE.Group(); g.add(balls); spinners.push({o: balls, k: .45});
    const ball = new THREE.SphereGeometry(5.4, 20, 14);
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; mesh(ball, steel, balls, Math.cos(a) * 27.2, Math.sin(a) * 27.2); }
    mesh(new THREE.TorusGeometry(27.2, 1.1, 6, 64), brass, balls);
  }
  bearing('bearingDrive', 345, 315, BOLTS);
  bearing('bearingFan', 180, -300, BOLTS);

  /* cooling fan, inside the fan cover */
  const fan = part('fan', [0, 0, 100], [0, 0, -500], .04);
  const blades = new THREE.Group(); fan.add(blades); spinners.push({o: blades, k: 1});
  mesh(tube(30, 17, 26, 48), paint, blades);
  mesh(alongZ(new THREE.CylinderGeometry(78, 78, 4, 64, 1, true)), paint, blades, 0, 0, 11).material.side = THREE.DoubleSide;
  mesh(tube(79, 29, 3), paint, blades, 0, 0, 11);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const b = mesh(new THREE.BoxGeometry(50, 3.4, 24), paint, blades, Math.cos(a) * 54, Math.sin(a) * 54, -3); b.rotation.z = a; }

  /* shaft seal */
  const seal = part('seal', [0, 0, 401], [0, 0, 500], 0);
  mesh(new THREE.TorusGeometry(25, 6.5, 16, 64), rubber, seal);

  /* screws: axis +Y before orientation, head at +Y */
  function screwGeo(r, len, hex) {
    const geos = [new THREE.CylinderGeometry(r, r, len, 14).translate(0, -len / 2, 0)];
    for (let y = -len * .2; y > -len; y -= r * .7) geos.push(new THREE.TorusGeometry(r, r * .2, 5, 14).rotateX(Math.PI / 2).translate(0, y, 0));
    geos.push(hex ? new THREE.CylinderGeometry(r * 1.9, r * 1.9, r * 1.5, 6).translate(0, r * .75, 0)
      : new THREE.SphereGeometry(r * 1.9, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .65, 1));
    const flat = geos.map(g => g.index ? g.toNonIndexed() : g);
    const out = mergeGeometries(flat);
    geos.forEach(g => g.dispose());
    return out;
  }
  const tie = screwGeo(3.1, 42, true), bolts = [];
  for (const [dir, seat, travel] of [[1, 370.4, 400], [-1, 154.4, -390]]) { // cover travel matches scene.js
    for (const [x, y] of [[100, 0], [0, 100], [-100, 0], [0, -100]]) {
      const g = new THREE.Group(); g.position.set(x, y, seat); group.add(g);
      mesh(tie, steel, g).rotation.x = dir * Math.PI / 2;
      bolts.push({g, seat, dir, travel});
    }
  }
  /* fan cover screws: each sits in its own hole on the skirt and travels with the cover */
  const panScrew = screwGeo(3.4, 14, false), hardware = new THREE.Group(), coverScrews = [];
  const bore = new THREE.MeshBasicMaterial({color: 0x04090b});
  group.add(hardware);
  for (const deg of [140, 260, 20]) {
    const a = deg * Math.PI / 180, seat = new THREE.Group();
    seat.position.set(Math.cos(a) * 112, Math.sin(a) * 112, 152); seat.rotation.z = a - Math.PI / 2; // local +Y points outwards
    hardware.add(seat);
    mesh(new THREE.CylinderGeometry(5.2, 5.2, .8, 28), bore, seat, 0, .1, 0);
    const screw = new THREE.Group(); seat.add(screw);
    const spin = new THREE.Group(); screw.add(spin);
    mesh(panScrew, steel, spin, 0, .6, 0);
    for (const turn of [0, Math.PI / 2]) mesh(new THREE.BoxGeometry(8, 1, 1.5), bore, spin, 0, 4.9, 0).rotation.y = turn + Math.PI / 4;
    coverScrews.push({screw, spin});
  }

  /* terminal box teardown */
  const lidScrew = screwGeo(2.1, 22, false), boxScrew = screwGeo(2.1, 16, true), lidScrews = [];
  for (const [x, z] of [[-42.7, 265.2], [42.7, 265.2], [-42.7, 350.6], [42.7, 350.6]]) {
    const g = part('lidScrew', [x, 141.5, z], [0, 300, 0], 0, 'box');
    mesh(lidScrew, steel, g); lidScrews.push(g);
  }
  for (const [x, z] of [[-35, 272.8], [35, 272.8], [-35, 342.8], [35, 342.8]]) mesh(boxScrew, steel, part('boxScrew', [x, 113.5, z], [0, 150, 0], .08, 'box'));
  const block = part('terminalBlock', [0, 116, 308], [0, 62, 0], .2, 'box');
  mesh(new THREE.BoxGeometry(46, 7, 34), board, block);
  const stud = screwGeo(3, 14, true);
  for (const x of [-15, 0, 15]) {
    for (const z of [-8, 8]) { mesh(stud, brass, block, x, 17, z); mesh(new THREE.TorusGeometry(4.6, 1.5, 6, 20), brass, block, x, 8, z).rotation.x = Math.PI / 2; }
    mesh(new THREE.BoxGeometry(5, 1.6, 22), copper, block, x, 11, 0);
  }
  // the box has its cable hole on this face at y 123, z 292; the gland rides up with the box, then unscrews
  const gland = part('gland', [-52, 123, 292], [-85, 110, 0], .3, 'box');
  const hexX = (r, len) => new THREE.CylinderGeometry(r, r, len, 6).rotateZ(Math.PI / 2);
  mesh(hexX(15, 9), paint, gland); mesh(hexX(12, 14), paint, gland, -11, 0, 0);
  mesh(new THREE.CylinderGeometry(9, 9, 16, 32).rotateZ(Math.PI / 2), steel, gland, 9, 0, 0);
  mesh(new THREE.CylinderGeometry(6.5, 6.5, 1.5, 32).rotateZ(Math.PI / 2), rubber, gland, -18.5, 0, 0);

  // the lid screws sit in their holes even when the box is closed
  for (let i = reveal.length - 1; i >= 0; i--) if (lidScrews.includes(reveal[i].g)) reveal.splice(i, 1);
  reveal.splice(reveal.findIndex(r => r.g === fan), 1); // seen through the grille, so always drawn

  /* e: whole-motor separation 0..1, box: terminal box separation 0..1 */
  function update(e, box, angle, coverDz = 0) {
    hardware.position.z = coverDz;
    const loose = ease(e / .08);
    for (const c of coverScrews) { c.screw.position.y = 24 * loose; c.spin.rotation.y = loose * Math.PI * 10; }
    for (const m of movers) {
      const v = m.channel === 'box' ? box : e;
      const k = ease((v - m.delay) / (1 - m.delay));
      m.g.position.copy(m.at).addScaledVector(m.off, k);
    }
    for (const r of reveal) r.g.visible = (r.channel === 'box' ? Math.max(box, e) : e) > .004;
    for (const b of bolts) {
      const out = ease(e / BOLTS), away = ease((e - BOLTS) / (1 - BOLTS));
      b.g.position.z = b.seat + b.dir * 75 * out + b.travel * away; // straight along the hole's axis
      b.g.rotation.z = -b.dir * out * Math.PI * 10;
    }
    for (const s of spinners) s.o.rotation.z = angle * s.k;
  }
  update(0, 0, 0);
  const setAssembled = v => { hardware.visible = fan.visible = v; for (const b of bolts) b.g.visible = v; for (const g of lidScrews) g.visible = v; };
  return {group, update, setAssembled, find: name => group.getObjectByName(name)};
}

/* The rating plate: Pailot's own photograph of it, mounted with two rivets through its slots. */
export function createNameplate(url) {
  const tex = new THREE.TextureLoader().load(url);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
  const g = new THREE.Group();
  const edge = std(0xaab2b6, 1, .35);
  const face = new THREE.MeshStandardMaterial({map: tex, metalness: .3, roughness: .5, envMapIntensity: .9});
  g.add(new THREE.Mesh(new THREE.BoxGeometry(84, 43.3, 1.6), [edge, edge, edge, edge, face, edge]));
  for (const sx of [-32, 32]) {
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(2.6, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), std(0xc9d2d8, 1, .25));
    rivet.position.set(sx, 0, .8); g.add(rivet);
  }
  return g;
}
