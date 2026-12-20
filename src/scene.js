import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {createInternals, createFanCover, createNameplate, ease, BOLTS} from './internals.js';
import {createCine} from './cine.js';

/* Shared, GSAP-tweened scene state. Positions are fractions of the visible plane. */
export const S = {
  x: .2, y: -.02, s: 1, rx: .12, ry: -.6, rz: 0,
  explode: 0, reveal: 0, scanI: 0, scan: 0,
  grid: 1, rings: 1, opacity: 1, spin: 1, callouts: 0, tach: 1, giant: 1, particles: 1, single: 0
};

const U = {uReveal: {value: 0}, uScan: {value: 0}, uScanI: {value: 0}};
const _v = new THREE.Vector3();

export function createScene(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'high-performance'});
  } catch (e) { return null; }
  const maxDPR = Math.min(devicePixelRatio || 1, innerWidth < 800 ? 1.5 : 1.75);
  let dpr = maxDPR;
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = .5;

  const camera = new THREE.PerspectiveCamera(32, 1, .1, 200);
  camera.position.set(0, .35, 10);
  camera.lookAt(0, 0, 0);

  /* lights */
  const key = new THREE.DirectionalLight(0xdffcff, 2.4); key.position.set(-4, 6, 5); scene.add(key);
  const rimT = new THREE.PointLight(0x19e0d0, 90, 30, 2); rimT.position.set(-6, 1, -4); scene.add(rimT);
  const rimO = new THREE.PointLight(0xff6a2b, 70, 30, 2); rimO.position.set(7, -1, -3); scene.add(rimO);
  const fill = new THREE.PointLight(0x4aa8ff, 30, 30, 2); fill.position.set(0, -3, 6); scene.add(fill);

  /* rig > orient > model */
  const rig = new THREE.Group(); scene.add(rig);
  const orient = new THREE.Group(); orient.rotation.y = Math.PI / 2; rig.add(orient);
  const model = new THREE.Group(); orient.add(model);
  rig.visible = false;

  /* floor grid */
  const gridMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {uTime: {value: 0}, uOpacity: {value: 1}},
    vertexShader: 'varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec2 vUv;varying vec3 vW;uniform float uTime,uOpacity;
      float g(vec2 p,float s){vec2 q=abs(fract(p/s-.5)-.5)/fwidth(p/s);return 1.-min(min(q.x,q.y),1.);}
      void main(){vec2 p=vW.xz+vec2(0.,uTime*.6);float l=g(p,1.)*.5+g(p,5.)*.5;float d=length(vW.xz-vec2(2.,-3.));float f=smoothstep(24.,2.,d);
      vec3 c=mix(vec3(.04,.45,.5),vec3(.1,.95,.85),smoothstep(10.,0.,d));gl_FragColor=vec4(c,l*f*.55*uOpacity);}`
  });
  gridMat.extensions = {derivatives: true};
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), gridMat);
  grid.rotation.x = -Math.PI / 2; grid.position.y = -2.35; scene.add(grid);

  /* particles */
  const N = innerWidth < 800 ? 700 : 1700;
  const pg = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3), seed = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - .5) * 30; pos[i * 3 + 1] = (Math.random() - .5) * 18; pos[i * 3 + 2] = (Math.random() - .7) * 22;
    seed[i * 4] = Math.random(); seed[i * 4 + 1] = Math.random(); seed[i * 4 + 2] = Math.random(); seed[i * 4 + 3] = Math.random();
  }
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const pMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {uTime: {value: 0}, uPR: {value: dpr}, uOpacity: {value: 1}, uScroll: {value: 0}},
    vertexShader: `attribute vec4 aSeed;uniform float uTime,uPR,uScroll;varying float vA;varying vec3 vC;
      void main(){vec3 p=position;float t=uTime*(.15+aSeed.x*.35);
      p.x+=sin(t+aSeed.y*6.28)*.6;p.y+=cos(t*.8+aSeed.z*6.28)*.6+mod(uTime*.05*(.3+aSeed.w),18.);
      p.y=mod(p.y+9.+uScroll*(1.+aSeed.w*3.),18.)-9.;
      vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
      gl_PointSize=(1.2+aSeed.w*3.2)*uPR*(8./-mv.z);vA=.25+aSeed.y*.75;
      vC=aSeed.z>.93?vec3(1.,.42,.17):mix(vec3(.1,.88,.82),vec3(.8,1.,1.),aSeed.x*.5);}`,
    fragmentShader: 'uniform float uOpacity;varying float vA;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);gl_FragColor=vec4(vC,a*a*vA*uOpacity);}'
  });
  const points = new THREE.Points(pg, pMat); points.frustumCulled = false; scene.add(points);

  /* energy pulse rings along each shaft axis */
  const ringMat = new THREE.MeshBasicMaterial({color: 0x19e0d0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending});
  const ringGeo = new THREE.TorusGeometry(118, .9, 8, 128);
  const rings = [];
  for (const cx of [0, 300]) for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(ringGeo, ringMat.clone()); m.userData = {cx, o: i / 4}; model.add(m); rings.push(m);
  }

  /* ---- loading ---- */
  const parts = []; let internals = null, plate = null, ready = false, center = new THREE.Vector3(), ringBaseZ = 470;
  function patch(mat) {
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vOZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOZ=position.z;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vOZ;uniform float uReveal,uScan,uScanI;')
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat rT=mix(30.,490.,uReveal);if(vOZ>rT)discard;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float rE=(1.-smoothstep(0.,26.,rT-vOZ))*step(uReveal,.999)*step(.001,uReveal);
          float sT=mix(30.,490.,uScan);float sB=exp(-pow((vOZ-sT)/18.,2.))*uScanI;
          totalEmissiveRadiance+=vec3(.08,.95,.85)*(rE*1.8+sB*1.6);`);
    };
    mat.customProgramCacheKey = () => 'pailot-reveal';
  }
  // Meshopt/quantized GLBs store int16 positions + node transforms: bake to float world-space geometry.
  function bake(o) {
    const src = o.geometry, pa = src.attributes.position, na = src.attributes.normal;
    const g = new THREE.BufferGeometry();
    const f = (a) => { const out = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { out[i * 3] = a.getX(i); out[i * 3 + 1] = a.getY(i); out[i * 3 + 2] = a.getZ(i); } return new THREE.BufferAttribute(out, 3); };
    g.setAttribute('position', f(pa)); if (na) g.setAttribute('normal', f(na));
    g.setIndex(src.index);
    g.applyMatrix4(o.matrixWorld);
    o.geometry = g;
  }
  /* Which piece of the body is this? Judged from its bounds in model space. */
  function role(b) {
    const size = b.getSize(new THREE.Vector3());
    if (size.z > 300) return 'shaft';
    if (b.min.y > 130) return 'lid';
    if (b.min.y > 100) return 'box';
    if (b.max.z <= 170) return b.min.z < 100 ? 'fanCover' : 'endFan';
    if (b.min.z >= 355) return 'endDrive';
    return size.x < 20 ? 'key' : 'frame';
  }
  function setup(gltf) {
    const root = gltf.scene;
    const box = new THREE.Box3().setFromObject(root); box.getCenter(center);
    root.updateMatrixWorld(true);
    const meshes = []; root.traverse(o => { if (o.isMesh) meshes.push(o); });
    meshes.forEach(bake);
    root.traverse(o => { o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1); });
    // a piece with several surfaces arrives as one group: classify the group, not each surface
    const bounds = new Map();
    for (const o of meshes) {
      o.geometry.computeBoundingBox();
      const owner = o.parent.isGroup ? o.parent : o;
      if (!bounds.has(owner)) bounds.set(owner, new THREE.Box3());
      bounds.get(owner).union(o.geometry.boundingBox);
    }
    for (const o of meshes) {
      const m = o.material;
      const metal = m.metalness > .5;
      const mat = new THREE.MeshStandardMaterial({
        color: m.color.clone().multiplyScalar(metal ? .9 : 1.0),
        metalness: metal ? .95 : .55, roughness: metal ? .24 : .34,
        envMapIntensity: metal ? 1.6 : 1.2, side: THREE.DoubleSide
      });
      patch(mat); o.material = mat; o.frustumCulled = false;
      const bb = bounds.get(o.parent.isGroup ? o.parent : o);
      const c = bb.getCenter(new THREE.Vector3());
      const r = role(bb);
      parts.push({mesh: o, base: o.position.clone(), c, role: r, main: c.x < 150, shaft: r === 'shaft'});
    }
    addExtras(meshes);
    model.add(root); root.position.copy(center).multiplyScalar(-1);
    // rings live in model space, offset to match the centred root
        model.userData.off = center.clone();
    ready = true; rig.visible = true;
  }
  /* internals + nameplate belong to the foot-mounted motor, the one the hero film shows */
  function addExtras(meshes) {
    // the foot motor's fan cover takes the shape in the reference renders (same paint, same reveal)
    const [cover, ...spare] = parts.filter(p => p.main && p.role === 'fanCover');
    cover.mesh.geometry = createFanCover();
    for (const p of spare) { p.mesh.removeFromParent(); parts.splice(parts.indexOf(p), 1); }
    internals = createInternals();
    internals.group.position.copy(center).multiplyScalar(-1);
    model.add(internals.group);
    // sit the rating plate on the outermost fin of the side that faces the camera
    const frame = parts.filter(p => p.main && p.role === 'frame').map(p => p.mesh);
    const ray = new THREE.Raycaster(); let face = -100;
    const probes = frame.map(m => new THREE.Mesh(m.geometry, m.material));
    for (let dy = -26; dy <= 26; dy += 2) for (let dz = -42; dz <= 42; dz += 6) {
      ray.set(new THREE.Vector3(-400, 6 + dy, 262 + dz), new THREE.Vector3(1, 0, 0));
      const hit = ray.intersectObjects(probes, false)[0];
      if (hit) face = Math.min(face, hit.point.x);
    }
    plate = createNameplate('assets/nameplate.webp');
    plate.position.set(face - 1.4, 6, 262); plate.rotation.y = -Math.PI / 2;
    internals.group.add(plate);
  }
  function parse(buffer) {
    return new Promise((res, rej) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(buffer, '', g => { setup(g); res(); }, rej));
  }
  async function fetchBuffer(onProgress) {
    if (window.PailotHostedModel) return window.PailotHostedModel(onProgress);
    if (location.protocol === 'file:') {
      if (!('DecompressionStream' in window)) throw new Error('Open the site via preview.py to view the 3D model in this browser.');
      await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'assets/models/112F-embedded.js'; s.onload = ok; s.onerror = () => no(new Error('The bundled model is missing.')); document.head.append(s); });
      const packed = atob(window.PailotEmbeddedModel); delete window.PailotEmbeddedModel;
      const bytes = new Uint8Array(packed.length); for (let i = 0; i < packed.length; i++) bytes[i] = packed.charCodeAt(i);
      onProgress(.9);
      return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    }
    let r = await fetch('assets/models/112F-lite.glb');
    if (!r.ok) r = await fetch('assets/models/112F-web.glb');
    if (!r.ok) throw new Error('The model could not be loaded.');
    const total = +r.headers.get('content-length') || 3600000;
    const reader = r.body.getReader(); const chunks = []; let got = 0;
    for (;;) { const {done, value} = await reader.read(); if (done) break; chunks.push(value); got += value.length; onProgress(Math.min(.97, got / total)); }
    const out = new Uint8Array(got); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; }
    return out.buffer;
  }
  async function load(onProgress) {
    const buf = await fetchBuffer(onProgress);
    onProgress(.98);
    await new Promise(r => requestAnimationFrame(r));
    await parse(buf);
    // warm the GPU: compile + first upload hidden behind the loader
    S.reveal = 0; U.uReveal.value = 0;
    applyRig(0); renderer.compile(scene, camera);
    renderer.render(scene, camera);
    onProgress(1);
  }

  /* ---- sizing ---- */
  let visW = 1, visH = 1, W = 1, H = 1;
  function resize() {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.fov = W / H < .8 ? 40 : 32;
    camera.updateProjectionMatrix();
    visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    visW = visH * camera.aspect;
  }
  resize();

  /* ---- pointer / drag ---- */
  const ptr = {x: 0, y: 0, tx: 0, ty: 0};
  let dragYaw = 0, dragPitch = 0, vYaw = 0, vPitch = 0, dragging = false, lastX = 0, lastY = 0, dragEnabled = true;
  addEventListener('pointermove', e => {
    ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1;
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY;
    vYaw = dx * .006; vPitch = dy * .004; dragYaw += vYaw; dragPitch = THREE.MathUtils.clamp(dragPitch + vPitch, -.7, .7);
  }, {passive: true});
  addEventListener('pointerdown', e => {
    if (!dragEnabled || e.button !== 0 || scrollY > innerHeight * .75 || e.target.closest('a,button,input,select,textarea,label,dialog,.glass,.hero-spec')) return;
    dragging = true; lastX = e.clientX; lastY = e.clientY; vYaw = vPitch = 0;
  });
  const endDrag = () => { dragging = false; };
  addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);

  /* ---- frame ---- */
  let t = 0, idle = 0, motion = true, tachEl = null, giantEl = null, last = performance.now(), slow = 0, frames = 0;
  const callouts = []; let calloutHost = null;
  function bindDom() {
    tachEl = document.querySelector('.tach'); giantEl = document.querySelector('.giant-bg');
    captionEl = document.querySelector('.film-caption'); heroEls = [...document.querySelectorAll('.hero-copy,.hero-spec,.hero-top,.hero-bottom')];
  }

  /* ---- hero film ---- */
  const cine = createCine();
  const frozen = new URLSearchParams(location.search).get('t'); // ?t=12 holds the film at 12 s
  let cineOn = false, cineT = 0, cineW = 0, spinA = 0, shot = null, captionEl = null, lastCaption = null, heroEls = [];
  const qPose = new THREE.Quaternion(), qShot = new THREE.Quaternion(), eul = new THREE.Euler(), focus = new THREE.Vector3(), posShot = new THREE.Vector3();

  function applyRig(dt) {
    const fit = Math.min(visW * (W / H < .8 ? 1.05 : .62), visH * 1.02) / 5;
    // the film owns the hero and hands over to the scroll poses as the page scrolls
    const wanted = cineOn && motion && internals ? 1 - ease(scrollY / (innerHeight * .8)) : 0;
    cineW += (wanted - cineW) * Math.min(1, dt * 7);
    if (Math.abs(wanted - cineW) < .002) cineW = wanted;
    const single = cineOn && motion && internals; // one motor, the same one, from the hero downwards
    if (cineW <= 0) cineT = 0; // coming back to the top restarts from the assembled motor
    shot = null;
    if (cineW > 0) {
      if (motion && !dragging) cineT += dt;
      shot = cine.sample(window.PailotFilmTime ?? (frozen !== null ? +frozen : cineT), W / H < .8);
    }
    const mix = (a, b) => a + (b - a) * cineW;
    let scale = S.s * fit * .01;
    rig.position.set(S.x * visW + ptr.x * .12, S.y * visH - ptr.y * .08, 0);
    qPose.setFromEuler(eul.set(S.rx + dragPitch + ptr.y * .05, S.ry + (idle + Math.sin(t * .3) * .12) * (1 - cineW) + dragYaw + ptr.x * .12, S.rz, 'YXZ'));
    if (shot) {
      const shotScale = Math.min(visW / shot.w, visH / shot.h);
      scale = mix(scale, shotScale);
      qShot.setFromEuler(eul.set(shot.rx + dragPitch + ptr.y * .03, shot.ry + dragYaw + ptr.x * .08, shot.rz, 'YXZ'));
      qPose.slerp(qShot, cineW);
      // place the rig so the focus point lands on its screen position
      focus.set(shot.focus[0], shot.focus[1], shot.focus[2]).sub(center).applyQuaternion(orient.quaternion).multiplyScalar(scale).applyQuaternion(qPose);
      posShot.set(shot.sx * visW + ptr.x * .08, shot.sy * visH - ptr.y * .05, 0).sub(focus);
      rig.position.lerp(posShot, cineW);
    }
    rig.scale.setScalar(Math.max(.0001, scale));
    rig.quaternion.copy(qPose);
    if (single && cineW < 1) {
      // centre the scroll poses on the motor that is on screen, following its length as it opens
      focus.set(0, center.y + 30 * S.explode, 257 - 77 * S.explode).sub(center).applyQuaternion(orient.quaternion).multiplyScalar(scale).applyQuaternion(qPose);
      rig.position.addScaledVector(focus, -(1 - cineW));
    }
    if (!ready) return;
    const e = S.explode, ex = Math.max(e, shot ? shot.ex * cineW ** 3 : 0), box = Math.max(e, shot ? shot.box * cineW ** 3 : 0);
    const at = (d, v) => ease((v - d) / (1 - d));
    if (motion && single) spinA += dt * 2.6;
    S.single = single ? 1 : 0;
    const coverTravel = 640 * ease((ex - .04) / .6);
    for (const p of parts) {
      const o = p.mesh.position, b = p.base;
      let dx = 0, dy = 0, dz = 0;
      if (p.main) {
        // film separation, millimetres, in the order of the reference video
        if (p.role === 'endDrive') dz += 400 * at(BOLTS, ex); // covers wait for the bolts
        else if (p.role === 'endFan') dz -= 390 * at(BOLTS, ex);
        else if (p.role === 'fanCover') dz -= coverTravel; // first off, uncovering the rear bolts
        else if (p.role === 'shaft' || p.role === 'key') dz -= 215 * at(BOLTS, ex);
        else if (p.role === 'lid') dy += 260 * at(.22, box);
        else if (p.role === 'box') dy += 110 * at(.3, box);
        if (p.role === 'key') { dy += 70 * at(.3, ex); dz += 60 * at(.3, ex); }
      } else {
        dz = (p.c.z - 257) * 1.25 * e; dy = Math.max(0, p.c.y - 60) * 2.2 * e; dx = 70 * e;
      }
      o.set(b.x + dx, b.y + dy, b.z + dz);
      p.mesh.visible = p.main || !single;
      p.mesh.rotation.z = p.shaft && p.main ? spinA : 0;
    }
    internals.update(ex, box, spinA, -coverTravel);
    internals.setAssembled(S.reveal > .97); // not before the intro has drawn the body around them
    plate.visible = S.reveal > .97;
    U.uReveal.value = S.reveal; U.uScan.value = S.scan; U.uScanI.value = S.scanI;
  }

  function updateFilmDom() {
    const text = shot ? 1 + (shot.text - 1) * cineW : 1;
    for (const el of heroEls) el.style.filter = text > .995 ? '' : `opacity(${text.toFixed(3)})`;
    if (!captionEl) return;
    const cap = shot && cineW > .9 ? shot.caption : '';
    if (cap !== lastCaption) { lastCaption = cap; if (cap) captionEl.textContent = cap; captionEl.classList.toggle('on', !!cap); }
  }

  function render() {
    const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now;
    // adaptive quality
    if (dt > .028) slow++; else slow = Math.max(0, slow - 1);
    if (slow > 50 && dpr > .85) { dpr = Math.max(.85, dpr - .25); renderer.setPixelRatio(dpr); pMat.uniforms.uPR.value = dpr; slow = 0; resize(); }
    ptr.x += (ptr.tx - ptr.x) * Math.min(1, dt * 3); ptr.y += (ptr.ty - ptr.y) * Math.min(1, dt * 3);
    if (!dragging) { vYaw *= .93; dragYaw += vYaw * .5; dragYaw *= .985; dragPitch *= .97; }
    if (motion) {
      t += dt;
      // extra turning only near the contact form; elsewhere settle back so every scroll pose is repeatable
      if (S.spin > 1.01) idle += dt * .14 * S.spin;
      else idle += (Math.round(idle / (Math.PI * 2)) * Math.PI * 2 - idle) * Math.min(1, dt * 2);
    }
    canvas.style.opacity = S.opacity;
    const show = ready && S.s > .02 && S.opacity > .01;
    rig.visible = show;
    if (show) {
      applyRig(dt);
      // rings
      for (const r of rings) {
        const ph = ((t * .22 + r.userData.o) % 1);
        r.position.set(r.userData.cx - center.x, -center.y, ringBaseZ - 20 + ph * 260 - center.z); r.scale.setScalar(.85 + ph * .5);
        r.material.opacity = Math.sin(ph * Math.PI) * .55 * S.rings * (S.explode < .4 ? 1 : .3) * (1 - cineW) * (S.single && r.userData.cx ? 0 : 1);
        r.visible = r.material.opacity > .01;
      }
      // shaft spin feel: lights orbit
    }
    rimT.position.x = -6 + Math.sin(t * .4) * 1.5; rimO.position.x = 7 + Math.cos(t * .35) * 1.5;
    gridMat.uniforms.uTime.value = t; gridMat.uniforms.uOpacity.value = S.grid * (shot ? 1 + (shot.floor - 1) * cineW : 1);
    grid.visible = S.grid > .01;
    pMat.uniforms.uTime.value = t; pMat.uniforms.uOpacity.value = S.particles; pMat.uniforms.uScroll.value = scrollY * .0012;
    camera.position.y = .35 - ptr.y * .12; camera.position.x = ptr.x * .15; camera.lookAt(0, 0, 0);
    // DOM layers
    if (tachEl) { tachEl.style.opacity = S.tach * .55; }
    if (giantEl) giantEl.style.opacity = S.giant;
    updateCallouts();
    updateFilmDom();
    if (show || S.particles > .01) renderer.render(scene, camera);
    else renderer.clear();
  }

  /* ---- callouts projected from 3D ---- */
  function addCallouts(defs, host) {
    calloutHost = host;
    defs.forEach(d => {
      const el = document.createElement('div'); el.className = 'callout' + (d.flip ? ' flip' : '');
      el.innerHTML = `<b>${d.label}</b>`; host.append(el);
      callouts.push({...d, el, local: new THREE.Vector3(...d.at)});
    });
  }
  function updateCallouts() {
    if (!ready) return;
    const on = S.callouts > .02 && rig.visible && W > 700;
    for (const c of callouts) {
      if (!on) { if (c.el.style.opacity !== '0') c.el.style.opacity = 0; continue; }
      if (c.internal) _v.copy(c.local).add(internals.find(c.internal).position).sub(model.userData.off);
      else {
        const part = parts.find(p => p.main && p.role === c.role);
        _v.copy(c.local).add(part.mesh.position).sub(part.base).sub(model.userData.off);
      }
      orient.updateWorldMatrix(true, false);
      _v.applyMatrix4(orient.matrixWorld).project(camera);
      const x = (_v.x * .5 + .5) * W, y = (-_v.y * .5 + .5) * H;
      c.el.style.opacity = S.callouts * c.vis;
      const w = c.el.offsetWidth;
      const left = Math.max(12, Math.min(W - w - 12, c.flip ? x - w : x));
      c.el.style.transform = `translate(${left}px,${y - 11}px)`;
    }
  }

  return {
    S, load, render, resize, addCallouts, bindDom,
    startFilm() { cineOn = true; cineT = 0; },
    setMotion(v) { motion = v; },
    setDrag(v) { dragEnabled = v; },
    isReady: () => ready,
    get dragging() { return dragging; }
  };
}
