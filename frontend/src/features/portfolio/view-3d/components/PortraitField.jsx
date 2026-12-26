import React, { useEffect, useRef } from "react";
import * as THREE from "three";

export const PHOTO = "/shivakumar_cutout.webp";
// 3:4, their edges already fade out; "photo" 1 and 2 in STAGE
const OTHERS = ["/shivakumar_office.webp", "/shivakumar_corridor.webp"];

/* Where the photo stands while each section is on screen. x: centre as a share of the width, h: height as a share
   of the screen, o: how strong,
   photo: which other photo stands here instead of the main one. Phones have their own, as there is no room beside the text. */
const STAGE = {
  hero: { x: 0.74, h: 0.94, o: 1, shape: 0 },
  about: { x: 0.84, h: 1, o: 0.36, shape: 1, photo: 1 },
  projects: { x: 0.5, h: 0.95, o: 0.08, shape: 2 },
  skills: { x: 0.88, h: 0.9, o: 0.14, shape: 3 },
  experience: { x: 0.84, h: 1, o: 0.28, shape: 4, photo: 2 },
  services: { x: 0.14, h: 0.86, o: 0.12, shape: 5 },
  contact: { x: 0.2, h: 1, o: 0.16, shape: 1, photo: 1 },
};
const PHONE = { x: 0.5, h: 0.6, o: 0.09 };
const SHAPES = 6; // portrait, helix, tunnel, globe, path, waves

const vertex = `
  attribute vec3 p1; attribute vec3 p2; attribute vec3 p3; attribute vec3 p4; attribute vec3 p5;
  attribute vec3 tint; attribute float seed;
  uniform float w[6]; uniform float time; uniform float unit; uniform vec2 photoAt; uniform float photoH;
  uniform vec2 globeAt; uniform float globeR; uniform vec2 pointer; uniform float ratio; uniform float build;
  varying vec3 vTint; varying float vA;
  mat3 ry(float a){ return mat3(cos(a),0.,-sin(a), 0.,1.,0., sin(a),0.,cos(a)); }
  void main(){
    // the portrait follows the photo on screen; the other shapes are sized by the screen
    vec3 face = position * photoH + vec3(photoAt, 0.);
    vec3 s = p1 * unit; s = ry(time * .22) * s; s.x += photoAt.x * .55;
    vec3 t = p2 * unit; t.xy = mat2(cos(time*.05), sin(time*.05), -sin(time*.05), cos(time*.05)) * t.xy;
    t.z = mod(t.z + time * unit * .12 + unit, unit * 2.) - unit;
    // this shape sits exactly behind the skills globe
    vec3 g = ry(time * .18) * (p3 / .42 * globeR) + vec3(globeAt, 0.);
    vec3 r = p4 * unit; r.y += sin(time * .6 + p4.y * 5.) * unit * .02;
    vec3 v = p5 * unit; v.y += sin(v.x / unit * 4. + time) * unit * .06 + cos(v.z / unit * 5. + time * .7) * unit * .05;
    vec3 p = face*w[0] + s*w[1] + t*w[2] + g*w[3] + r*w[4] + v*w[5];
    // arriving: the points fly in from around the screen
    float a = clamp(build * 1.6 - seed * .6, 0., 1.); a = 1. - pow(1. - a, 3.);
    vec3 far = vec3(sin(seed*91.)*2., cos(seed*57.)*2., sin(seed*33.)) * unit;
    p = mix(far, p, a);
    p.xy += vec2(sin(time*.9 + seed*40.), cos(time*.7 + seed*25.)) * (1.5 + 3.*(1. - w[0]));
    // the pointer pushes the nearest points aside
    vec2 d = p.xy - pointer; float near = smoothstep(130., 0., length(d));
    p.xy += normalize(d + .001) * near * 34.; p.z += near * 60.;
    vec4 mv = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (1.2 + seed * mix(1.3, 1.9, w[0])) * ratio * (cameraPosition.z / -mv.z);
    vTint = mix(tint, mix(vec3(.66,.80,1.), vec3(1.,.70,.48), step(.82, seed)), (1. - w[0]) * .85);
    // over the finished photo only a few sparks remain, so the face stays clear
    float settled = w[0] * smoothstep(.85, 1., build);
    vA = mix(mix(.3, .62, w[0]), step(.93, seed) * .55 + near * .8, settled);
  }
`;
const fragment = `
  varying vec3 vTint; varying float vA; uniform float fade;
  void main(){
    float d = length(gl_PointCoord - .5);
    if (d > .5) discard;
    gl_FragColor = vec4(vTint, vA * fade * smoothstep(.5, .2, d));
  }
`;

/** Points of the photo (where it is not transparent) and the five shapes the same points can take. */
function makeGeometry(img, count) {
  const size = 320;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size).data;
  const spots = [];
  for (let i = 0; i < size * size; i++) if (data[i * 4 + 3] > 120) spots.push(i);
  const n = Math.min(count, spots.length);

  const make = () => new Float32Array(n * 3);
  const [home, helix, tunnel, globe, path, waves, tint] = [make(), make(), make(), make(), make(), make(), make()];
  const seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const spot = spots[Math.floor((i * spots.length) / n)];
    const x = (spot % size) / size - 0.5;
    const y = 0.5 - Math.floor(spot / size) / size;
    const [r, g, b] = [data[spot * 4] / 255, data[spot * 4 + 1] / 255, data[spot * 4 + 2] / 255];
    const k = i / n;
    const s = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    seed[i] = Math.abs(s);
    const j = i * 3;
    home.set([x, y, (r + g + b) * 0.03], j);
    tint.set([r, g, b], j);
    const turn = k * Math.PI * 16 + (i % 2) * Math.PI;
    const thick = 0.19 + (seed[i] - 0.5) * 0.05;
    helix.set([Math.cos(turn) * thick, (k - 0.5) * 1.9, Math.sin(turn) * thick], j);
    const around = seed[i] * Math.PI * 2;
    const wide = 0.62 + ((i % 7) / 7) * 0.2;
    tunnel.set([Math.cos(around) * wide, Math.sin(around) * wide * 0.72, (k - 0.5) * 2], j);
    const h = 1 - 2 * k;
    const ring = Math.sqrt(1 - h * h);
    const lon = i * 2.399963;
    globe.set([Math.cos(lon) * ring * 0.42, h * 0.42, Math.sin(lon) * ring * 0.42], j);
    path.set([Math.sin(k * Math.PI * 5) * 0.34 + (seed[i] - 0.5) * 0.07, (0.5 - k) * 1.5, Math.cos(k * Math.PI * 5) * 0.25], j);
    const cols = Math.ceil(Math.sqrt(n * 2.2));
    waves.set([((i % cols) / cols - 0.5) * 2.4, -0.36, (Math.floor(i / cols) / (n / cols) - 0.5) * 1.3], j);
  }
  const geometry = new THREE.BufferGeometry();
  [["position", home], ["p1", helix], ["p2", tunnel], ["p3", globe], ["p4", path], ["p5", waves], ["tint", tint]]
    .forEach(([name, array]) => geometry.setAttribute(name, new THREE.BufferAttribute(array, 3)));
  geometry.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
  return geometry;
}

/**
 * The photo behind the whole page. The picture itself is a plain image, never bent or recoloured; around it a
 * field of points (taken from the picture) gathers into it, then takes a new shape for each section.
 * Without WebGL, or with reduced motion, the picture alone is shown.
 */
export default function PortraitField() {
  const canvasRef = useRef(null);
  const photoRef = useRef(null);
  const otherRefs = useRef([]);

  useEffect(() => {
    const photos = [{ el: photoRef.current, ratio: 1, shown: 0 }, ...otherRefs.current.map((el) => ({ el, ratio: 0.75, shown: 0 }))];
    const canvas = canvasRef.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const now = { x: STAGE.hero.x, h: STAGE.hero.h, o: [0, 0, 0], w: [1, 0, 0, 0, 0, 0] };
    const mouse = { x: 0, y: 0, px: -9999, py: -9999 };
    let globe = null, seen = "hero", lastY = -1, width = 0, height = 0, frame = 0, start = 0, renderer = null, scene, camera, material, geometry, disposed = false;

    /* The section whose top passed the middle of the screen last */
    const current = () => {
      let name = "hero";
      Object.keys(STAGE).forEach((key) => {
        const el = document.getElementById(`cyber-${key}`);
        if (el && el.getBoundingClientRect().top < height * 0.55) name = key;
      });
      return name;
    };

    const resize = () => {
      width = window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      if (!renderer) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
      renderer.setSize(width, height, false);
      material.uniforms.ratio.value = renderer.getPixelRatio();
      // one world unit is one screen pixel at z = 0, so the points and the picture line up
      camera.aspect = width / height;
      camera.position.z = height / 2 / Math.tan((camera.fov * Math.PI) / 360);
      camera.far = camera.position.z * 4;
      camera.updateProjectionMatrix();
    };

    const place = (ease) => {
      // measuring the page is slow, so look for the section only after a scroll
      if (window.scrollY !== lastY) { lastY = window.scrollY; seen = current(); }
      const stage = STAGE[seen];
      const phone = width < 860;
      const goal = phone ? { ...PHONE, o: stage.shape === 0 ? 0.9 : PHONE.o } : stage;
      now.x += (goal.x - now.x) * ease;
      now.h += (goal.h - now.h) * ease;
      // on small laptops the text reaches over the photo, so it is fainter there
      const dim = !phone && stage.photo && width < 1200 ? 0.6 : 1;
      // one photo fades out while the other fades in
      for (let i = 0; i < now.o.length; i++) now.o[i] += ((i === (stage.photo || 0) ? goal.o * dim : 0) - now.o[i]) * ease;
      for (let i = 0; i < SHAPES; i++) now.w[i] += ((i === stage.shape ? 1 : 0) - now.w[i]) * ease;
      // as large as the screen allows, without going past its sides
      const size = Math.min(now.h * height, width * (phone ? 1.1 : 0.62));
      const left = now.x * width - size / 2;
      const drift = calm ? 0 : mouse.x * -14;
      const lift = calm ? 0 : mouse.y * -8;
      return { size, left: left + drift, lift };
    };

    const show = (size, left, lift, share) => photos.forEach((p, i) => {
      const strength = now.o[i] * share;
      if (strength < 0.004) {
        if (p.el.style.opacity !== "0") p.el.style.opacity = "0";
        return;
      }
      // a new size means new layout, so only when it changed by a visible amount
      if (Math.abs(size - p.shown) > 0.5) {
        p.shown = size;
        p.el.style.height = `${size}px`;
        p.el.style.width = `${size * p.ratio}px`;
      }
      p.el.style.transform = `translate3d(${left + (size * (1 - p.ratio)) / 2}px, ${-lift}px, 0)`;
      p.el.style.opacity = strength.toFixed(3);
    });

    const draw = (time) => {
      frame = requestAnimationFrame(draw);
      if (document.hidden) return;
      if (!start) start = time;
      const t = (time - start) / 1000;
      // measure first, write after: mixing the two makes the browser work out the page's styles again each time
      if (!globe?.isConnected) globe = document.querySelector(".v3-globe");
      const box = globe && now.w[3] > 0.002 ? globe.getBoundingClientRect() : null;
      const { size, left, lift } = place(calm ? 1 : 0.055);
      const build = Math.min(1, t / 2.6);
      // the picture appears as the points arrive
      show(size, left, lift, renderer ? Math.max(0, (build - 0.45) / 0.55) : 1);
      if (!renderer) return;
      const u = material.uniforms;
      u.time.value = t;
      u.build.value = build;
      u.unit.value = Math.min(width, height);
      u.photoH.value = size;
      if (box) {
        u.globeAt.value.set(box.left + box.width / 2 - width / 2, height / 2 - (box.top + box.height / 2));
        u.globeR.value = box.width * (box.width > 420 ? 0.48 : 0.45);
      }
      u.photoAt.value.set(left + size / 2 - width / 2, -(height / 2) + size / 2 + lift);
      u.pointer.value.set(mouse.px - width / 2, height / 2 - mouse.py);
      u.fade.value = width < 860 ? 0.6 : 1;
      for (let i = 0; i < SHAPES; i++) u.w.value[i] = now.w[i];
      camera.position.x = mouse.x * 18;
      camera.position.y = mouse.y * 12;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };

    const onMove = (e) => {
      mouse.px = e.clientX;
      mouse.py = e.clientY;
      mouse.x = e.clientX / width - 0.5;
      mouse.y = 0.5 - e.clientY / height;
    };

    // Reduced motion: no loop, only the picture placed again after a scroll or resize
    const still = () => {
      const { size, left } = place(1);
      show(size, left, 0, 1);
    };
    const onResize = () => { resize(); if (calm) still(); };

    resize();
    if (calm) {
      still();
      window.addEventListener("scroll", still, { passive: true });
    } else {
      const img = new Image();
      img.onload = () => {
        if (disposed) return;
        try {
          renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
        } catch {
          return; // no WebGL: the picture still moves with the page
        }
        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(42, 1, 1, 10000);
        geometry = makeGeometry(img, window.innerWidth < 860 ? 9000 : 26000);
        material = new THREE.ShaderMaterial({
          vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false,
          uniforms: {
            w: { value: [1, 0, 0, 0, 0, 0] }, time: { value: 0 }, unit: { value: 800 }, photoAt: { value: new THREE.Vector2() },
            photoH: { value: 600 }, globeAt: { value: new THREE.Vector2() }, globeR: { value: 300 }, pointer: { value: new THREE.Vector2(-9999, -9999) }, ratio: { value: 1 }, build: { value: 0 }, fade: { value: 1 },
          },
        });
        const points = new THREE.Points(geometry, material);
        points.frustumCulled = false;
        scene.add(points);
        start = 0;
        resize();
      };
      img.src = PHOTO;
      frame = requestAnimationFrame(draw);
      window.addEventListener("pointermove", onMove, { passive: true });
    }
    window.addEventListener("resize", onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", still);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      geometry?.dispose();
      material?.dispose();
      renderer?.dispose();
    };
  }, []);

  return (
    <div className="v3-bg" aria-hidden="true">
      <div className="v3-glow" />
      <img ref={photoRef} className="v3-photo" src={PHOTO} alt="" style={{ opacity: 0 }} />
      {OTHERS.map((src, i) => <img key={src} ref={(el) => { otherRefs.current[i] = el; }} className="v3-photo v3-other" src={src} alt="" decoding="async" style={{ opacity: 0 }} />)}
      <canvas ref={canvasRef} />
    </div>
  );
}
