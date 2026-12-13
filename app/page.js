'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Antonio, Manrope } from 'next/font/google';

const antonio = Antonio({ subsets: ['latin'], weight: '400', variable: '--font-antonio' });
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope' });

const ALLOWED_ADMINS = ['chriskobia17@gmail.com',  'douglasrukunga2@gmail.com',
  'aganiafrica@gmail.com',];

const DELIVERY_ZONES = [
  { area: 'Inside Nairobi (CBD / Ngara / Westlands)', hub: 'Nairobi CBD Hub', fee: 150 },
  { area: 'Inside Nairobi (Rongai / Kitengela / Mlolongo / Bypass)', hub: 'Nairobi CBD Hub', fee: 150 },
  { area: 'Outside Nairobi (Thika / Juja / Ruiru & Upcountry)', hub: 'Thika / Metro Hub', fee: 300 },
];

const ORDER_STAGES = ['pending_mpesa', 'mpesa_submitted', 'paid', 'dispatched', 'delivered'];

function Num({ children, className = '' }) {
  return <span className={`italic ${className}`}>{children}</span>;
}
/* ---------- Wisteria canopy hero: all art and sound is generated in code ---------- */

function seededRandom(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

// 4 x 4 sprite atlas. Row 0 lilac wisteria, row 1 blossoms, row 2 grapes + violet wisteria, row 3 leaves.
function buildAtlas() {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = S * 4;
  const g = canvas.getContext('2d');
  const rnd = seededRandom(7);
  const pick = (list) => list[Math.floor(rnd() * list.length)];

  const floret = (x, y, r, color) => {
    g.save();
    g.translate(x, y);
    g.rotate(rnd() * 6.28);
    g.fillStyle = color;
    for (let i = 0; i < 5; i++) {
      g.rotate(1.2566);
      g.beginPath();
      g.ellipse(0, -r * 0.6, r * 0.48, r * 0.72, 0, 0, 6.28);
      g.fill();
    }
    g.fillStyle = 'rgba(255,240,200,0.9)';
    g.beginPath();
    g.arc(0, 0, r * 0.2, 0, 6.28);
    g.fill();
    g.restore();
  };

  // Hanging raceme: wide at the top, tapering down.
  const raceme = (cx, top, length, width, colors) => {
    for (let i = 0; i < 95; i++) {
      const t = i / 95;
      const spread = width * (1 - t * 0.85);
      floret(cx + (rnd() - 0.5) * spread + Math.sin(t * 4) * 5, top + t * length, 13 - t * 8, pick(colors));
    }
  };

  const blossoms = (cx, cy, colors) => {
    for (let i = 0; i < 34; i++) {
      const a = rnd() * 6.28;
      const d = Math.sqrt(rnd()) * 88;
      floret(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, 12 + rnd() * 10, pick(colors));
    }
  };

  const grapes = (cx, top) => {
    g.strokeStyle = '#703E28';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(cx, top);
    g.lineTo(cx, top + 34);
    g.stroke();
    [5, 6, 5, 4, 3, 2, 1].forEach((count, row) => {
      for (let i = 0; i < count; i++) {
        const x = cx + (i - (count - 1) / 2) * 25 + (rnd() - 0.5) * 7;
        const y = top + 42 + row * 24;
        const fill = g.createRadialGradient(x - 5, y - 6, 2, x, y, 16);
        fill.addColorStop(0, '#FFE3C2');
        fill.addColorStop(0.55, '#F0A060');
        fill.addColorStop(1, '#8a4630');
        g.fillStyle = fill;
        g.beginPath();
        g.arc(x, y, 15, 0, 6.28);
        g.fill();
      }
    });
  };

  const leaves = (cx, cy, colors) => {
    for (let i = 0; i < 16; i++) {
      g.save();
      g.translate(cx + (rnd() - 0.5) * 110, cy + (rnd() - 0.5) * 110);
      g.rotate(rnd() * 6.28);
      g.fillStyle = pick(colors);
      g.beginPath();
      g.moveTo(0, -42);
      g.bezierCurveTo(34, -20, 30, 22, 0, 42);
      g.bezierCurveTo(-30, 22, -34, -20, 0, -42);
      g.fill();
      g.strokeStyle = 'rgba(255,220,200,0.22)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, -34);
      g.lineTo(0, 36);
      g.stroke();
      g.restore();
    }
  };

  const lilac = ['#9C7BE0', '#B79AF0', '#DCC8FF', '#8A68D6'];
  const violet = ['#6E4FC8', '#9C7BE0', '#8260d0'];
  const pink = ['#D8466E', '#FF7FB0', '#FFC2DE', '#e9628f'];
  for (let c = 0; c < 4; c++) {
    const cx = c * S + S / 2;
    raceme(cx, 34, 185, 118, lilac);
    raceme(cx - 48, 30, 110 + c * 10, 62, lilac);
    raceme(cx + 46, 30, 140 - c * 10, 62, lilac);
    blossoms(cx, S * 1.5, pink);
    if (c < 2) grapes(cx, S * 2 + 24);
    else {
      raceme(cx - 30, S * 2 + 30, 190, 100, violet);
      raceme(cx + 40, S * 2 + 30, 130, 74, violet);
    }
    leaves(cx, S * 3.5, [['#762648', '#8d3358'], ['#703E28', '#8a5236'], ['#4E2860', '#62397a'], ['#762648', '#4E2860']][c]);
  }
  return canvas;
}

const VERTEX = `
attribute vec4 aPos;   // angle, radius, depth, hang
attribute vec4 aInfo;  // column, row, size, seed
uniform float uTime, uTravel, uAspect, uBurst, uIntro, uHeight, uMaxSize;
uniform mediump float uOrb;
uniform vec2 uMouse;
varying vec2 vCell;
varying float vRot, vLight, vSeed, vLeaf, vFade;

float hash(float n) { return fract(sin(n) * 43758.5453); }

void main() {
  float seed = aInfo.w;
  float depth = mod(aPos.z - uTravel, 36.0) + 3.0;
  float rx = 4.3 * clamp(uAspect, 0.55, 1.9);
  vec3 world = vec3(cos(aPos.x) * aPos.y * rx, sin(aPos.x) * aPos.y * 4.0 - aPos.w + 0.3, -depth);
  float focal = 2.05; // 1 / tan(fov / 2)
  vec2 ndc = vec2(world.x * focal / uAspect, world.y * focal) / depth;

  float leaf = step(2.5, aInfo.y);
  float grow = smoothstep(seed * 0.6, seed * 0.6 + 0.4, uIntro);
  float nearFade = smoothstep(3.0, 6.0, depth);
  float size = aInfo.z * focal / depth * uHeight * 0.5 * grow * nearFade * mix(0.6, 1.0, clamp(uAspect, 0.0, 1.0));

  // keep the middle of the screen open behind the headline
  float open = smoothstep(0.28, 0.86, length(ndc * vec2(0.9, 1.15)));

  // cursor push and glow, in screen space so it sits exactly under the pointer
  vec2 away = (ndc - uMouse) * vec2(uAspect, 1.0);
  float dist = length(away);
  float touch = 1.0 - smoothstep(0.0, 0.42, dist);
  ndc += away / max(dist, 0.001) * touch * 0.085 / vec2(uAspect, 1.0);

  float s = uBurst * uBurst * (3.0 - 2.0 * uBurst);
  vec2 target = vec2(hash(seed * 91.7) - 0.5, hash(seed * 47.3) - 0.5) * 2.2;
  target += 0.025 * vec2(sin(uTime * 0.7 + seed * 40.0), cos(uTime * 0.6 + seed * 23.0));
  ndc = mix(ndc, target, s);

  float fog = 1.0 - smoothstep(9.0, 38.0, depth);
  if (uOrb < 0.5) {
    size *= 1.0 - s * 0.75;
    size *= step(s, 0.3 + hash(seed * 13.0) * 0.55);
    vFade = 1.0;
  } else {
    float orb = uHeight * (0.008 + pow(hash(seed * 5.1), 4.0) * 0.06);
    size = mix(size * 0.4, orb, s);
    vFade = s * (1.0 - leaf) * step(0.45, hash(seed * 3.3)) * (0.35 + 0.65 * abs(sin(uTime + seed * 30.0)));
  }

  float z = mix((depth - 3.0) / 36.0, seed, s) * 2.0 - 1.0;
  gl_Position = vec4(ndc, z, 1.0);
  gl_PointSize = min(size, uMaxSize);

  vCell = aInfo.xy;
  vLeaf = leaf;
  vSeed = seed;
  vRot = leaf * (seed * 12.566 - 6.283) + sin(uTime * (0.5 + seed) + seed * 20.0) * 0.11;
  vLight = fog * mix(mix(0.12, 1.0, open), 1.0, max(touch, s)) * (1.0 + touch * (1.0 - leaf) * 1.1);
}`;

const FRAGMENT = `
precision mediump float;
uniform sampler2D uAtlas;
uniform float uOrb;
varying vec2 vCell;
varying float vRot, vLight, vSeed, vLeaf, vFade;

void main() {
  if (uOrb > 0.5) {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = (exp(-d * d * 9.0) + 0.35 * (1.0 - smoothstep(0.35, 1.0, d))) * vFade;
    vec3 tint = vSeed < 0.34 ? vec3(1.0, 0.77, 0.55) : vSeed < 0.67 ? vec3(1.0, 0.5, 0.69) : vec3(0.67, 0.52, 1.0);
    gl_FragColor = vec4(tint * a, a);
    return;
  }
  float c = cos(vRot), s = sin(vRot);
  vec2 uv = mat2(c, s, -s, c) * (gl_PointCoord - 0.5) + 0.5;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
  vec4 tex = texture2D(uAtlas, (vCell + uv) * 0.25);
  if (tex.a < 0.5) discard;
  vec3 base = vec3(0.055);
  vec3 color = tex.rgb * mix(1.0, 0.68, vLeaf);
  gl_FragColor = vec4(mix(base, color, clamp(vLight, 0.0, 1.0)) * max(vLight, 1.0), 1.0);
}`;

function createCanopy(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return null;

  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);

  const count = window.innerWidth < 820 ? 1900 : 3200;
  const rnd = seededRandom(1234);
  const data = new Float32Array(count * 8);
  for (let i = 0; i < count; i++) {
    const kind = rnd();
    const row = kind < 0.34 ? 0 : kind < 0.52 ? 1 : kind < 0.62 ? 2 : 3;
    // arch over the top and down both sides
    const angle = -0.3 * Math.PI + rnd() * 1.6 * Math.PI;
    const radius = 0.86 + Math.pow(rnd(), 1.4) * 0.95;
    const hang = row === 0 ? rnd() * 0.9 : rnd() * 0.3;
    const size = (row === 3 ? 1.25 : row === 0 ? 1.4 : 0.95) * (0.75 + rnd() * 0.5);
    data.set([angle, radius, rnd() * 36, hang, Math.floor(rnd() * 4), row, size, rnd()], i * 8);
  }
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  ['aPos', 'aInfo'].forEach((name, i) => {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 4, gl.FLOAT, false, 32, i * 16);
  });

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, buildAtlas());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const uniforms = {};
  ['uTime', 'uTravel', 'uAspect', 'uBurst', 'uIntro', 'uHeight', 'uMaxSize', 'uOrb', 'uMouse'].forEach((name) => {
    uniforms[name] = gl.getUniformLocation(program, name);
  });
  gl.uniform1f(uniforms.uMaxSize, gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1]);
  gl.clearColor(0.055, 0.055, 0.055, 1);

  return {
    render({ width, height, time, travel, burst, intro, mouse }) {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.round(width * dpr);
      const h = Math.round(height * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform1f(uniforms.uTime, time);
      gl.uniform1f(uniforms.uTravel, travel);
      gl.uniform1f(uniforms.uAspect, width / height);
      gl.uniform1f(uniforms.uBurst, burst);
      gl.uniform1f(uniforms.uIntro, intro);
      gl.uniform1f(uniforms.uHeight, h);
      gl.uniform2f(uniforms.uMouse, mouse.x, mouse.y);

      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.uniform1f(uniforms.uOrb, 0);
      gl.drawArrays(gl.POINTS, 0, count);

      if (burst > 0.01) {
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.uniform1f(uniforms.uOrb, 1);
        gl.drawArrays(gl.POINTS, 0, count);
      }
    },
    destroy() {
      gl.deleteBuffer(buffer);
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

const PETAL_COLORS = [
  ['#c93a7c', '#ffc2de'],
  ['#d8466e', '#ffd0d9'],
  ['#7c4ad0', '#e0cbff'],
  ['#e2804a', '#ffdcb4'],
  ['#b0378f', '#ffb3e0'],
];
const PETAL_BLURS = [0, 1.5, 4, 8];

function buildPetalSprites() {
  return PETAL_COLORS.map(([deep, light]) =>
    PETAL_BLURS.map((blur) => {
      const s = 64;
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = s + 40;
      const g = canvas.getContext('2d');
      g.filter = blur ? `blur(${blur}px)` : 'none';
      g.translate(canvas.width / 2, canvas.height / 2);
      const fill = g.createLinearGradient(0, -s / 2, 0, s / 2);
      fill.addColorStop(0, light);
      fill.addColorStop(1, deep);
      g.fillStyle = fill;
      g.beginPath();
      g.moveTo(0, 0.5 * s);
      g.bezierCurveTo(-0.5 * s, 0.2 * s, -0.42 * s, -0.5 * s, -0.04 * s, -0.44 * s);
      g.lineTo(0, -0.38 * s);
      g.lineTo(0.04 * s, -0.44 * s);
            g.bezierCurveTo(0.42 * s, -0.5 * s, 0.5 * s, 0.2 * s, 0, 0.5 * s);
      g.fill();
      return canvas;
    })
  );
}

function createPetals(canvas) {
  const g = canvas.getContext('2d');
  const sprites = buildPetalSprites();
  const between = (a, b) => a + Math.random() * (b - a);
  let petals = [];
  let size = { w: 0, h: 0 };
  let gust = 0;
  let alpha = 0;
  const smooth = { x: 0.5, y: 0.5 };

  const spawn = (w, y) => {
    const z = Math.random();
    return {
      x: Math.random() * w, y, z,
      size: 9 + z * z * 44,
      fall: 18 + z * 46 + Math.random() * 10,
      sway: between(14, 44), swayRate: between(0.5, 1.4), phase: between(0, 6.28),
      spin: between(-0.8, 0.8), angle: between(0, 6.28),
      flipRate: between(1.2, 3.4), flip: between(0, 6.28),
      color: Math.floor(Math.random() * sprites.length),
      blur: z > 0.88 ? 3 : z > 0.72 ? 2 : z < 0.12 ? 1 : 0,
      vx: 0, vy: 0,
    };
  };

  return {
    render({ width, height, time, dt, hovering, pointer, visible }) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (size.w !== width || size.h !== height) {
        size = { w: width, h: height };
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        const count = Math.round(Math.min(80, Math.max(30, (width * height) / 18000)));
        petals = Array.from({ length: count }, () => spawn(width, Math.random() * height));
      }
      gust += ((hovering ? 1 : 0) - gust) * Math.min(1, dt * 2.5);
      alpha += ((visible ? 1 : 0) - alpha) * Math.min(1, dt * 1.2);
      smooth.x += (pointer.x - smooth.x) * Math.min(1, dt * 3);
      smooth.y += (pointer.y - smooth.y) * Math.min(1, dt * 3);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, width, height);

      petals.forEach((p, i) => {
        p.vx = (p.vx + Math.sign(p.x - width / 2) * 520 * (0.3 + p.z * 0.7) * gust * dt) * 0.97;
        p.vy = (p.vy + Math.sign(p.y - height / 2) * 320 * gust * dt) * 0.97;
        p.vx = Math.max(-260, Math.min(260, p.vx));
        p.vy = Math.max(-160, Math.min(160, p.vy));
        p.x += p.vx * dt;
        p.y += (p.fall * (1 + gust * 0.6) + p.vy) * dt;
        p.angle += p.spin * dt;
        p.flip += p.flipRate * dt;
        const x = p.x + Math.sin(time * p.swayRate + p.phase) * p.sway - (smooth.x - 0.5) * 60 * (0.2 + p.z);
        const y = p.y - (smooth.y - 0.5) * 34 * (0.2 + p.z);
        if (p.y > height + 60 || p.x < -80 || p.x > width + 80) {
          petals[i] = spawn(width, -between(60, 330));
          return;
        }
        const flip = Math.abs(Math.cos(p.flip));
        const sprite = sprites[p.color][p.blur];
        const scale = p.size / 64;
        g.save();
        g.globalAlpha = alpha * (0.6 + p.z * 0.4) * (0.55 + 0.45 * flip);
        g.translate(x, y);
        g.rotate(p.angle);
        g.scale((0.25 + 0.75 * flip) * scale, scale);
        g.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
        g.restore();
      });
    },
  };
}

// Soft night-garden ambience made with Web Audio. Starts only when the sound button is pressed.
function createAmbience() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx();
  const master = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 6000;
  master.gain.value = 0;
  master.connect(filter).connect(ctx.destination);

  [146.8, 220, 293.7, 370].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.value = 0.03;
    lfo.frequency.value = 0.05 + i * 0.03;
    depth.gain.value = 0.018;
    lfo.connect(depth).connect(gain.gain);
    osc.connect(gain).connect(master);
    osc.start();
    lfo.start();
  });

  const chirp = setInterval(() => {
    if (master.gain.value < 0.05) return;
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + i * 0.09;
      osc.frequency.value = 4200;
      gain.gain.setValueAtTime(0, t);
            gain.gain.linearRampToValueAtTime(0.012, t + 0.01);
      gain.gain.linearRampToValueAtTime(0, t + 0.05);
      osc.connect(gain).connect(master);
      osc.start(t);
      osc.stop(t + 0.06);
    }
  }, 1700);

  return {
    setOn(on) {
      ctx.resume();
      master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.4);
    },
    muffle(on) {
      filter.frequency.setTargetAtTime(on ? 500 : 6000, ctx.currentTime, 0.3);
    },
    destroy() {
      clearInterval(chirp);
      ctx.close();
    },
  };
}

function CanopyHero({ onShop }) {
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const valleyRef = useRef(null);
  const petalsRef = useRef(null);
  const hoverRef = useRef(false);
  const audioRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(false);
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // The canvas is created here so that a remount always gets a fresh WebGL context.
    const glCanvas = document.createElement('canvas');
    valleyRef.current.appendChild(glCanvas);
    const canopy = createCanopy(glCanvas);
    const petals = reduced ? null : createPetals(petalsRef.current);

    const pointer = { x: 0.5, y: 0.5 };
    const mouse = { x: 3, y: 3 };
    const target = { x: 3, y: 3 };
    let frame = 0;
    let last = performance.now();
    let time = 0;
    let drift = 0;
    let driftSpeed = 0;
    let scrollEased = 0;
    let burst = 0;
    let inView = true;

    const move = (e) => {
      const rect = stage.getBoundingClientRect();
      pointer.x = (e.clientX - rect.left) / rect.width;
      pointer.y = (e.clientY - rect.top) / rect.height;
      target.x = pointer.x * 2 - 1;
      target.y = 1 - pointer.y * 2;
    };
    const leave = () => {
      target.x = 3;
      target.y = 3;
    };
    const touchEnd = (e) => {
      if (e.pointerType === 'touch') leave();
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', move, { passive: true });
    window.addEventListener('pointerup', touchEnd);
    window.addEventListener('pointercancel', touchEnd);
    document.documentElement.addEventListener('pointerleave', leave);

    const tick = (nowMs) => {
      const dt = Math.min(0.05, Math.max(0, (nowMs - last) / 1000));
      last = nowMs;
      time += dt;
      const hovering = hoverRef.current;
      driftSpeed += ((hovering || reduced ? 0 : 0.55) - driftSpeed) * Math.min(1, dt * 3);
      drift += driftSpeed * dt;
      const scrolled = Math.max(0, -track.getBoundingClientRect().top);
      scrollEased += (scrolled - scrollEased) * Math.min(1, dt * 6);
      burst += ((hovering ? 1 : 0) - burst) * Math.min(1, dt * (hovering ? 2.5 : 3));
      mouse.x += (target.x - mouse.x) * Math.min(1, dt * 8);
      mouse.y += (target.y - mouse.y) * Math.min(1, dt * 8);
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      canopy?.render({
        width, height, time, burst, mouse,
        travel: drift + scrollEased * 0.012,
        intro: reduced ? 1 : Math.min(1, time / 2),
      });
      petals?.render({ width, height, time, dt, hovering, pointer, visible: time > 1 });
      if (inView) frame = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (inView) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    });
    observer.observe(track);

    setReady(true);
    const timer = setTimeout(() => setShown(true), 900);

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', move);
      window.removeEventListener('pointerup', touchEnd);
      window.removeEventListener('pointercancel', touchEnd);
      document.documentElement.removeEventListener('pointerleave', leave);
        canopy?.destroy();
      glCanvas.remove();
      audioRef.current?.destroy();
      audioRef.current = null;
      hoverRef.current = false;
    };
  }, []);

  const setHover = (on) => {
    hoverRef.current = on;
    audioRef.current?.muffle(on);
  };

  const toggleSound = () => {
    if (!audioRef.current) audioRef.current = createAmbience();
    audioRef.current?.setOn(!soundOn);
    setSoundOn(!soundOn);
  };

  return (
    <div ref={trackRef} className="la-track">
      <div ref={stageRef} className="la-stage">
        <div ref={valleyRef} className="la-valley" aria-hidden="true" />
        <canvas ref={petalsRef} className="la-petals" aria-hidden="true" />
        <div className={`la-ui ${shown ? 'on' : ''}`}>
          <section className="la-hero">
            <h1>Elevate your daily routine with Agani Stores, your trusted destination for quality skincare, serums, scrubs, and wellness essentials. Enjoy clear pricing, verified customer reviews, effortless M-Pesa checkout, and reliable delivery designed to bring authentic self-care straight to your doorstep with confidence, convenience, and ease every single day.</h1>
            <p>
              Skincare and wellness essentials.
              <br />
              Delivered across Nairobi and beyond.
            </p>
            <button
              type="button"
              className="la-go"
              aria-label="Shop the catalogue"
              onPointerEnter={() => setHover(true)}
              onPointerLeave={() => setHover(false)}
              onFocus={(e) => e.target.matches(':focus-visible') && setHover(true)}
              onBlur={() => setHover(false)}
              onClick={() => {
                setHover(false);
                onShop();
              }}
            >
              <svg viewBox="0 0 24 24">
                <path d="M4 12h16M14 6l6 6-6 6" />
              </svg>
            </button>
          </section>
          <div className="la-corner">
            <span>Scroll to wander</span>
            <i />
            <button type="button" className="la-sound" aria-pressed={soundOn} aria-label="Ambient sound" onClick={toggleSound}>
              <svg viewBox="0 0 24 24">
                <path d="M4 9.5v5h3.5L12 18V6L7.5 9.5Z" />
                {soundOn ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="m16 10 4 4m0-4-4 4" />}
              </svg>
            </button>
          </div>
        </div>
        <div className={`la-loader ${ready ? 'gone' : ''}`} aria-hidden="true">
          <span />
        </div>
      </div>
    </div>
  );
}

const THEME_CSS = `
.la-root { --cream: #f5efe2; --u: min(calc(100vw / 1600), calc(100vh / 900)); color-scheme: dark; background: #0e0e0e; color: var(--cream); -webkit-font-smoothing: antialiased; }
.la-track { height: 220vh; }
.la-stage { position: sticky; top: 0; height: 100vh; height: 100svh; overflow: hidden; background: #0e0e0e; }
.la-valley, .la-valley canvas, .la-petals, .la-ui, .la-loader { position: absolute; inset: 0; width: 100%; height: 100%; }
.la-valley::after { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 48%, rgba(8,6,12,.55), transparent 42%, rgba(0,0,0,.62) 100%); }
.la-petals { pointer-events: none; z-index: 1; }
.la-ui { z-index: 2; pointer-events: none; opacity: 0; transition: opacity 1.6s ease; }
.la-ui.on { opacity: 1; }
.la-ui button { pointer-events: auto; cursor: pointer; }
.la-hero { position: absolute; left: 0; right: 0; top: 50%; transform: translateY(-46%); display: flex; flex-direction: column; align-items: center; text-align: center; }
.la-hero h1 { font-size: calc(158 * var(--u)); line-height: .92; letter-spacing: -.012em; white-space: nowrap; font-weight: 400; text-shadow: 0 4px 30px rgba(0,0,0,.55); }
.la-hero p { margin-top: calc(48 * var(--u)); font-size: max(14px, calc(20 * var(--u))); line-height: 1.3; text-shadow: 0 2px 12px rgba(0,0,0,.8); }
.la-go { margin-top: calc(34 * var(--u)); width: max(46px, calc(58 * var(--u))); height: max(46px, calc(58 * var(--u))); border-radius: 50%; border: 1.5px solid var(--cream); display: grid; place-items: center; transition: background .3s, color .3s; }
.la-go:hover, .la-go:focus-visible { background: var(--cream); color: #151510; }
.la-go svg, .la-sound svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.la-corner { position: absolute; right: calc(44 * var(--u)); bottom: calc(44 * var(--u)); display: flex; align-items: center; gap: 18px; font-size: 12px; font-weight: 500; letter-spacing: .16em; text-transform: uppercase; }
  .la-corner i { width: 1px; height: 26px; background: rgba(245,239,226,.45); }
.la-sound { display: grid; place-items: center; width: 36px; height: 36px; }
.la-loader { z-index: 3; background: #000; display: grid; place-items: center; pointer-events: none; transition: opacity 1s; }
.la-loader.gone { opacity: 0; }
.la-loader span { width: max(6px, calc(9 * var(--u))); height: max(6px, calc(9 * var(--u))); border-radius: 50%; background: var(--cream); animation: la-pulse 1.2s ease-in-out infinite; }
@keyframes la-pulse { 50% { transform: scale(.4); opacity: .4; } }
@media (max-width: 820px) {
  .la-root { --u: 1px; }
  .la-valley::after { background: radial-gradient(ellipse 85% 34% at 50% 50%, rgba(8,6,12,.78) 40%, transparent 100%); }
  .la-hero { left: 20px; right: 20px; }
  .la-hero h1 { font-size: clamp(64px, 19vw, 96px); white-space: normal; }
  .la-hero p { font-size: 17px; margin-top: 28px; }
  .la-corner { left: 20px; right: 20px; bottom: 30px; justify-content: center; font-size: 11px; }
}
@media (prefers-reduced-motion: reduce) {
  .la-track { height: 100svh; }
  .la-loader span { animation: none; }
}
`;

function DepthCard({ children, className = '' }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sx: 50, sy: 50, active: false });

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const ry = (x - 0.5) * 10;
    const rx = (0.5 - y) * 10;
    setTilt({ rx, ry, sx: Math.round(x * 100), sy: Math.round(y * 100), active: true });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0, sx: 50, sy: 50, active: false });
  };

  return (
    <div style={{ perspective: '900px' }} className="h-full">
      <div
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={{
          transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateZ(${tilt.active ? '6px' : '0px'})`,
          transformStyle: 'preserve-3d',
          boxShadow: tilt.active
            ? '0 20px 34px -12px rgba(15, 23, 42, 0.22), 0 6px 12px -4px rgba(37, 99, 235, 0.14)'
            : '0 10px 22px -12px rgba(15, 23, 42, 0.16), 0 3px 6px -2px rgba(37, 99, 235, 0.08)',
        }}
        className={`relative overflow-hidden transition-transform duration-200 ease-out h-full ${className}`}
      >
        <div
          style={{
            background: `radial-gradient(circle at ${tilt.sx}% ${tilt.sy}%, rgba(220,200,255,0.10), transparent 62%)`,
            opacity: tilt.active ? 0.85 : 0,
          }}
          className="pointer-events-none absolute inset-0 transition-opacity duration-200 z-10"
        />
        <div className="relative z-20 h-full">{children}</div>
      </div>
    </div>
  );
          }
function WelcomeCartoonBadge({ isNewUser, currentTimeLabel, userEmail }) {
  return (
    <div className="flex items-center gap-2 bg-[#18151f] border border-white/10 rounded-2xl px-3 py-2 shadow-sm min-w-0">
      <div className="w-8 h-8 rounded-full bg-sky-100 border border-sky-200 flex items-center justify-center shrink-0">
        <svg viewBox="0 0 36 36" className="w-6 h-6" aria-hidden="true">
          <circle cx="18" cy="18" r="15" fill="#38BDF8" />
          <circle cx="18" cy="19.5" r="10" fill="#FEF3C7" />
          <circle cx="14.5" cy="18" r="1.6" fill="#0F172A" />
          <circle cx="21.5" cy="18" r="1.6" fill="#0F172A" />
          <path d="M14.5 22.5 Q18 25.5 21.5 22.5" fill="none" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </div>
      <div className="leading-tight min-w-0">
        <p className="text-xs font-bold text-[#f5efe2] truncate">{isNewUser ? 'Welcome!' : 'Welcome back!'}</p>
        <p className="text-[11px] font-semibold text-[#c9b0ff] tabular-nums italic">{currentTimeLabel}</p>
        {userEmail ? <p className="text-[10px] text-[#a299b2] truncate max-w-[150px]">{userEmail}</p> : null}
      </div>
    </div>
  );
    }
    export default function StorefrontPage() {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const [now, setNow] = useState(() => new Date());
  const [activeView, setActiveView] = useState('home');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [pdpQty, setPdpQty] = useState(1);

  const [session, setSession] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState([]);
      const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedZoneIdx, setSelectedZoneIdx] = useState(0);
  const [paymentRef, setPaymentRef] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderNotice, setOrderNotice] = useState({ type: '', text: '' });

  const [myOrders, setMyOrders] = useState([]);
  const [loadingMyOrders, setLoadingMyOrders] = useState(false);
  const [orderLookup, setOrderLookup] = useState('');

  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewerName, setReviewerName] = useState('');
  const [reviewItemName, setReviewItemName] = useState('');
  const [reviewItemFilter, setReviewItemFilter] = useState('All');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewNotice, setReviewNotice] = useState({ type: '', text: '' });
  const [toastMessage, setToastMessage] = useState('');
     const [paymentDetails, setPaymentDetails] = useState({
    recipient_name: 'Douglas Rukunga',
    phone_number: '0722550361',
    payment_method: 'M-Pesa / Send Money',
    instructions: 'Send the total amount below, then enter your M-Pesa confirmation code above.',
  });
  const [savingPayment, setSavingPayment] = useState(false);
  const [paymentNotice, setPaymentNotice] = useState({ type: '', text: '' });
      
        useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const currentTimeLabel = now.toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const user = session?.user || null;
  const userEmail = user?.email?.toLowerCase() || '';
    const isAdmin = ALLOWED_ADMINS.includes(userEmail);
      
  const isNewUser = Boolean(
    user?.created_at && user?.last_sign_in_at && Math.abs(new Date(user.last_sign_in_at) - new Date(user.created_at)) < 15000
  );

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((prev) => (prev === msg ? '' : prev)), 2600);
  }, []);
      const fetchProducts = useCallback(async () => {
    if (!supabaseUrl || !supabaseKey) return;
    setLoadingProducts(true);
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/products?select=*&order=created_at.desc`, {
        headers: { apikey: supabaseKey, Authorization: `Bearer ${session?.access_token || supabaseKey}` },
      });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : [];
        setProducts(list);
        if (list.length > 0 && !reviewItemName) setReviewItemName(list[0].name);
      }
    } catch (err) {
      console.error('Failed to load products:', err);
    } finally {
      setLoadingProducts(false);
    }
  }, [supabaseUrl, supabaseKey, session, reviewItemName]);

  const fetchMyOrders = useCallback(async () => {
    if (!supabaseUrl || !supabaseKey || !session?.access_token || !user?.id) {
      setMyOrders([]);
      return;
        }
    setLoadingMyOrders(true);
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/orders?user_id=eq.${encodeURIComponent(user.id)}&select=*&order=created_at.desc`,
        {
          headers: { apikey: supabaseKey, Authorization: `Bearer ${session.access_token}` },
        }
      );
      if (res.ok) {
        const rows = await res.json();
        setMyOrders(Array.isArray(rows) ? rows : []);
      }
    } catch (err) {
      console.error('Failed to load order history:', err);
    } finally {
      setLoadingMyOrders(false);
    }
  }, [supabaseUrl, supabaseKey, session, user]);
        const fetchReviews = useCallback(async () => {
    if (!supabaseUrl || !supabaseKey) return;
    setLoadingReviews(true);
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/reviews?select=*&order=created_at.desc`, {
        headers: { apikey: supabaseKey, Authorization: `Bearer ${session?.access_token || supabaseKey}` },
      });
      if (res.ok) {
        const data = await res.json();
        setReviews(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to load reviews:', err);
    } finally {
      setLoadingReviews(false);
    }
  }, [supabaseUrl, supabaseKey, session]);
  const fetchPaymentDetails = useCallback(async () => {
    if (!supabaseUrl || !supabaseKey) return;
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/payment_settings?id=eq.1&select=*`, {
        headers: { apikey: supabaseKey, Authorization: `Bearer ${session?.access_token || supabaseKey}` },
      });
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows[0]) {
          setPaymentDetails((prev) => ({ ...prev, ...rows[0] }));
        }
      }
    } catch (err) {
      console.error('Failed to load payment settings:', err);
    }
  }, [supabaseUrl, supabaseKey, session]);

  const handleSavePaymentDetails = async (e) => {
    e.preventDefault();
    if (!supabaseUrl || !supabaseKey || !session?.access_token || !isAdmin) return;
    setSavingPayment(true);
    setPaymentNotice({ type: '', text: '' });
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/payment_settings?id=eq.1`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseKey,
          Authorization: `Bearer ${session.access_token}`,
          Prefer: 'return=representation',
        },
        body: JSON.stringify({
          recipient_name: paymentDetails.recipient_name.trim(),
          phone_number: paymentDetails.phone_number.trim(),
          payment_method: paymentDetails.payment_method.trim() || 'M-Pesa / Send Money',
          instructions: paymentDetails.instructions.trim(),
          updated_at: new Date().toISOString(),
        }),
      });
      if (!res.ok) throw new Error((await res.text()) || 'Could not update payment details.');
      const updated = await res.json();
      if (Array.isArray(updated) && updated[0]) {
        setPaymentDetails((prev) => ({ ...prev, ...updated[0] }));
      }
      setPaymentNotice({ type: 'success', text: 'Payment details updated live!' });
      showToast('Payment details saved');
    } catch (err) {
      setPaymentNotice({ type: 'error', text: err.message || 'Save failed.' });
    } finally {
      setSavingPayment(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchReviews();
    fetchPaymentDetails();
  }, [fetchProducts, fetchReviews, fetchPaymentDetails]);
      
  useEffect(() => {
    if (session?.access_token && user?.id) fetchMyOrders();
    else setMyOrders([]);
  }, [session, user, fetchMyOrders]);
        const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (!supabaseUrl || !supabaseKey) return setAuthError('Missing Supabase configuration.');
    setAuthSubmitting(true);
    setAuthError('');
    try {
      const cleanEmail = authEmail.trim().toLowerCase();
      const endpoint =
        authMode === 'register'
          ? `${supabaseUrl}/auth/v1/signup`
          : `${supabaseUrl}/auth/v1/token?grant_type=password`;
      const res = await fetch(endpoint, {
        method: 'POST',
            headers: { 'Content-Type': 'application/json', apikey: supabaseKey },
        body: JSON.stringify({ email: cleanEmail, password: authPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error_description || data.msg || 'Authentication failed.');
      if (data.access_token && data.user) {
        setSession(data);
        if (!reviewerName) setReviewerName(cleanEmail.split('@')[0]);
        setShowAuthModal(false);
        setAuthEmail('');
        setAuthPassword('');
        showToast(authMode === 'register' ? 'Account created! Welcome.' : 'Welcome back!');
      } else if (authMode === 'register') {
        setAuthError('Check your email to confirm your account, then sign in.');
      }
    } catch (err) {
      setAuthError(err.message || 'Could not complete request.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSignOut = () => {
    setSession(null);
    setMyOrders([]);
    showToast('Signed out');
  };
         const handleAddToCart = (product, qtyToAdd = 1) => {
    const safeQty = Math.max(1, Number(qtyToAdd) || 1);
    setReviewItemName(product.name);
    setReviewItemFilter(product.name);
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) => (item.id === product.id ? { ...item, qty: (item.qty || 1) + safeQty } : item));
      }
      return [
        ...prev,
        { id: product.id, name: product.name, price: Number(product.price || 0), image_url: product.image_url || '', qty: safeQty },
      ];
    });
    showToast(`Added ${safeQty}x ${product.name} to cart`);
  };

  const updateCartQty = (id, delta) => {
    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, qty: (item.qty || 1) + delta } : item)).filter((item) => (item.qty || 1) > 0)
    );
  };

  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const goHome = () => {
    setActiveView('home');
    setSelectedCategory('All');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showProducts = () => {
    setActiveView('home');
    setTimeout(() => document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  const openProductDetail = (product) => {
    setSelectedProduct(product);
    setPdpQty(1);
    setReviewItemName(product.name);
    setActiveView('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cartCount = cart.reduce((sum, item) => sum + (item.qty || 1), 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + Number(item.price || 0) * (item.qty || 1), 0);
  const activeZone = DELIVERY_ZONES[selectedZoneIdx] || DELIVERY_ZONES[0];
  const orderTotal = cartSubtotal + (cart.length > 0 ? activeZone.fee : 0);
        const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!user || !session?.access_token) {
      setAuthMode('login');
      setShowAuthModal(true);
      return;
    }
    if (cart.length === 0) return setOrderNotice({ type: 'error', text: 'Your cart is empty.' });
    if (!customerName.trim() || !customerPhone.trim()) return setOrderNotice({ type: 'error', text: 'Enter your name and phone number.' });
    setPlacingOrder(true);
    setOrderNotice({ type: '', text: '' });
    try {
      const firstItemName = cart[0]?.name || products[0]?.name || 'General Order';
      setReviewItemName(firstItemName);
      setReviewItemFilter(firstItemName);
      if (!reviewerName.trim()) setReviewerName(customerName.trim());
      const payload = {
        user_id: user.id,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        origin_hub: activeZone.hub,
        delivery_area: activeZone.area,
        delivery_fee: activeZone.fee,
        total_amount: orderTotal,
        payment_status: paymentRef.trim() ? 'mpesa_submitted' : 'pending_mpesa',
        payment_reference: paymentRef.trim() || null,
                  items: cart.map((c) => ({ id: c.id, name: c.name, price: c.price, qty: c.qty })),
      };
      const res = await fetch(`${supabaseUrl}/rest/v1/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseKey,
          Authorization: `Bearer ${session.access_token}`,
          Prefer: 'return=representation',
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error((await res.text()) || 'Could not place order.');
      const createdRows = await res.json();
      if (Array.isArray(createdRows) && createdRows[0]) {
        setMyOrders((prev) => [createdRows[0], ...prev]);
      }
      setCart([]);
      setCustomerPhone('');
      setPaymentRef('');
      setOrderNotice({ type: 'success', text: `Order placed! Track it below or leave a review for "${firstItemName}".` });
      fetchMyOrders();
    } catch (err) {
      setOrderNotice({ type: 'error', text: err.message || 'Order failed.' });
    } finally {
      setPlacingOrder(false);
    }
  };
        const handleAddReview = async (e) => {
    e.preventDefault();
    if (!supabaseUrl || !supabaseKey) return;
    const cleanName = (reviewerName || customerName || userEmail.split('@')[0] || '').trim();
    if (!cleanName || !comment.trim()) return setReviewNotice({ type: 'error', text: 'Please enter your name and review comment.' });
    const chosenItem = (reviewItemName || cart[0]?.name || products[0]?.name || 'General Order').trim();
    setSubmittingReview(true);
    setReviewNotice({ type: '', text: '' });
    try {
      const headers = {
        'Content-Type': 'application/json',
        apikey: supabaseKey,
        Authorization: `Bearer ${session?.access_token || supabaseKey}`,
        Prefer: 'return=representation',
      };
      const primaryBody = {
        reviewer_name: cleanName,
        customer_name: cleanName,
        product_name: chosenItem,
        rating: Number(rating) || 5,
        comment: comment.trim(),
      };
      let res = await fetch(`${supabaseUrl}/rest/v1/reviews`, { method: 'POST', headers, body: JSON.stringify(primaryBody) });
      if (!res.ok) {
        const errText = await res.text();
        const fallbackBody = {
          reviewer_name: cleanName,
          customer_name: cleanName,
          rating: Number(rating) || 5,
          comment: `[Item: ${chosenItem}] ${comment.trim()}`,
        };
        res = await fetch(`${supabaseUrl}/rest/v1/reviews`, { method: 'POST', headers, body: JSON.stringify(fallbackBody) });
        if (!res.ok) throw new Error((await res.text()) || errText || 'Could not post review.');
      }
      const created = await res.json();
      if (Array.isArray(created) && created[0]) setReviews((prev) => [created[0], ...prev]);
      else fetchReviews();
      setReviewerName(cleanName);
      setComment('');
      setRating(5);
      setReviewItemFilter(chosenItem);
      setReviewNotice({ type: 'success', text: `Posted under "${chosenItem}" as ${cleanName}!` });
    } catch (err) {
      setReviewNotice({ type: 'error', text: err.message || 'Could not submit review.' });
    } finally {
      setSubmittingReview(false);
    }
  };
            const filteredProducts = products.filter((prod) => {
    const matchesCat = selectedCategory === 'All' || String(prod.category || '').toLowerCase() === selectedCategory.toLowerCase();
    const matchesSearch = !searchQuery.trim() || String(prod.name || '').toLowerCase().includes(searchQuery.trim().toLowerCase());
    return matchesCat && matchesSearch;
  });

  const filteredReviews =
    reviewItemFilter === 'All'
      ? reviews
      : reviews.filter(
          (r) =>
            String(r.product_name || '').toLowerCase() === reviewItemFilter.toLowerCase() ||
            String(r.comment || '').startsWith(`[Item: ${reviewItemFilter}]`)
        );

  const trackedOrders = myOrders.filter((ord) => {
    if (!orderLookup.trim()) return true;
    const q = orderLookup.trim().toLowerCase();
    return (
      String(ord.id || '').toLowerCase().includes(q) ||
      String(ord.payment_reference || '').toLowerCase().includes(q) ||
      String(ord.delivery_area || '').toLowerCase().includes(q) ||
             String(ord.payment_status || '').toLowerCase().includes(q)
    );
  });

  const getOrderStatusBadge = (status) => {
    switch (status) {
      case 'paid':
        return 'bg-sky-100 text-sky-900 border border-sky-200';
      case 'mpesa_submitted':
        return 'bg-amber-100 text-amber-900 border border-[#e2804a]/40';
      case 'dispatched':
        return 'bg-orange-100 text-orange-900 border border-orange-200';
      case 'delivered':
        return 'bg-emerald-100 text-emerald-900 border border-emerald-200';
      default:
        return 'bg-white/10 text-[#e8e0f0] border border-white/15';
    }
  };

  const getStageStep = (status) => {
    const idx = ORDER_STAGES.indexOf(status || 'pending_mpesa');
    return idx === -1 ? 0 : idx;
  };
      return (
    <div className={`la-root ${antonio.variable} ${manrope.variable} min-h-screen`} style={{ fontFamily: 'var(--font-manrope), sans-serif' }}>
      <style>{`${THEME_CSS}
.la-display, .la-hero h1 { font-family: var(--font-antonio), 'Arial Narrow', sans-serif; font-weight: 400; }`}</style>
      {toastMessage ? (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-[#4e2860] text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg">
          {toastMessage}
        </div>
      ) : null}

      <header
        className={`fixed top-0 inset-x-0 z-30 transition-colors duration-300 border-b ${
          activeView === 'home' && !scrolled ? 'bg-gradient-to-b from-black/70 to-transparent border-transparent' : 'bg-[#0e0e0e]/90 backdrop-blur-sm border-white/10'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-3 sm:py-4 flex items-center justify-between gap-2">
          <button type="button" onClick={goHome} className="active:scale-[0.96] transition text-left min-w-0">
            <span className="block text-lg sm:text-2xl font-medium tracking-tight truncate">Agani Stores</span>
          </button>
          <nav aria-label="Main" className="flex items-center gap-3 sm:gap-8 shrink-0 text-[11px] sm:text-xs font-medium uppercase tracking-[0.16em]">
            <button type="button" onClick={showProducts} className="hidden sm:block uppercase tracking-[0.16em] hover:opacity-60 transition">
              Catalogue
            </button>
            <button type="button" onClick={() => { setActiveView('checkout'); window.scrollTo(0, 0); }} className="uppercase tracking-[0.16em] hover:opacity-60 transition">
              Cart (<Num>{cartCount}</Num>)
            </button>
            <button
              type="button"
              onClick={
                user
                  ? handleSignOut
                  : () => {
                      setAuthMode('login');
                      setAuthError('');
                      setShowAuthModal(true);
                    }
              }
              className="h-10 px-4 sm:px-6 rounded-full bg-[#f5efe2] text-[#151510] uppercase tracking-[0.16em] hover:-translate-y-px transition"
            >
              {user ? 'Log Out' : 'Account'}
            </button>
          </nav>
        </div>
      </header>

      {activeView === 'home' ? <CanopyHero onShop={showProducts} /> : null}

      <main className={`max-w-3xl mx-auto px-3 sm:px-5 pb-10 space-y-5 ${activeView === 'home' ? 'pt-6' : 'pt-24'}`}>
        {activeView === 'home' ? (
          <DepthCard className="bg-[#18151f] border border-white/10 rounded-2xl p-2.5">
            <div className="flex items-center justify-between gap-2">
              {user ? (
                <WelcomeCartoonBadge isNewUser={isNewUser} currentTimeLabel={currentTimeLabel} userEmail={userEmail} />
              ) : (
                <span className="text-xs text-[#bdb4cb] font-semibold px-2 tabular-nums italic">{currentTimeLabel}</span>
              )}
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    setAuthMode('login');
                    setShowAuthModal(true);
                  } else {
                    fetchMyOrders();
                    document.getElementById('order-history-card')?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className="active:scale-[0.96] transition bg-[#f5efe2] text-[#151510] text-xs font-bold px-3.5 py-2 rounded-xl whitespace-nowrap shrink-0 shadow-[0_4px_0_#9c7be0]"
              >
                Orders (<Num>{myOrders.length}</Num>)
              </button>
            </div>
          </DepthCard>
        ) : null}

        {activeView === 'checkout' ? (
          <section className="space-y-5">
            <DepthCard className="bg-[#18151f] border border-white/10 rounded-2xl p-4 sm:p-6">
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h1 className="la-display text-2xl text-[#f5efe2]">Checkout & Payment</h1>
                  <button
                    type="button"
                    onClick={showProducts}
                    className="active:scale-[0.96] transition text-xs font-bold text-[#c9b0ff] underline"
                  >
                    ← Back to Catalogue
                  </button>
                </div>
                {cart.length > 0 ? (
                  <div className="space-y-2 border-b border-white/10 pb-4">
                    {cart.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-2 bg-white/5 rounded-xl p-2.5 text-xs shadow-2xs">
                        <span className="font-semibold text-[#e8e0f0] truncate">{item.name}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, -1)}
                            className="active:scale-[0.95] transition w-6 h-6 rounded-lg bg-[#18151f] border border-white/15 font-bold shadow-2xs"
                          >
                            -
                          </button>
                          <span className="font-bold px-1 italic">{item.qty}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, 1)}
                            className="active:scale-[0.95] transition w-6 h-6 rounded-lg bg-[#18151f] border border-white/15 font-bold shadow-2xs"
                          >
                            +
                          </button>
                          <span className="font-bold text-[#c9b0ff] ml-1">
                            KES <Num>{Number(item.price * item.qty).toLocaleString()}</Num>
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#a299b2]">Your cart is currently empty. Add items from Featured Products below.</p>
                )}
                                      <form onSubmit={handlePlaceOrder} className="space-y-3 text-xs">
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full name"
                    className="w-full border border-white/15 focus:border-[#9c7be0] rounded-xl px-3.5 py-2.5 text-sm outline-none"
                  />
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Phone (e.g. 0712345678)"
                    className="w-full border border-white/15 focus:border-[#9c7be0] rounded-xl px-3.5 py-2.5 text-sm outline-none italic"
                  />
                  <select
                    value={selectedZoneIdx}
                    onChange={(e) => setSelectedZoneIdx(Number(e.target.value))}
                    className="w-full border border-white/15 focus:border-[#9c7be0] rounded-xl px-3.5 py-2.5 text-sm bg-[#18151f] outline-none"
                  >
                    {DELIVERY_ZONES.map((z, idx) => (
                      <option key={z.area} value={idx}>
                        {z.area} ({z.hub}) — KES {z.fee}
                               </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="M-Pesa reference code (optional)"
                    className="w-full border border-white/15 focus:border-[#9c7be0] rounded-xl px-3.5 py-2.5 text-sm outline-none"
                  />
                                        <div className="bg-[#e2804a]/10 border border-[#e2804a]/40 rounded-xl p-3 space-y-1.5 text-[#e8e0f0]">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#ffd8a8]">
                        Payment Details ({paymentDetails.payment_method})
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(paymentDetails.phone_number);
                          showToast(`Copied ${paymentDetails.phone_number}`);
                        }}
                        className="active:scale-[0.95] transition bg-amber-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-lg"
                      >
                        Copy Number
                      </button>
                    </div>
                    <p className="text-xs font-bold text-[#f5efe2]">
                      Name: <span className="font-extrabold">{paymentDetails.recipient_name}</span>
                    </p>
                    <p className="text-xs font-bold text-[#f5efe2]">
                      Phone Number: <span className="font-extrabold italic">{paymentDetails.phone_number}</span>
                    </p>
                    <p className="text-[11px] text-[#bdb4cb]">{paymentDetails.instructions}</p>
                  </div>

                  {isAdmin ? (
                    <div className="bg-white/5 border border-[#9c7be0]/40 rounded-xl p-3 space-y-2">
                      <p className="text-[11px] font-extrabold uppercase text-[#c9b0ff]">
                        Admin: Edit Payment Details
                      </p>
                      <input
                        type="text"
                        value={paymentDetails.recipient_name}
                        onChange={(e) => setPaymentDetails((p) => ({ ...p, recipient_name: e.target.value }))}
                        placeholder="Recipient Name"
                        className="w-full border border-white/15 rounded-lg px-3 py-2 text-xs bg-[#18151f] outline-none"
                      />
                      <input
                        type="text"
                        value={paymentDetails.phone_number}
                        onChange={(e) => setPaymentDetails((p) => ({ ...p, phone_number: e.target.value }))}
                        placeholder="Phone / Till / Paybill Number"
                        className="w-full border border-white/15 rounded-lg px-3 py-2 text-xs bg-[#18151f] outline-none italic"
                      />
                      <input
                        type="text"
                        value={paymentDetails.payment_method}
                        onChange={(e) => setPaymentDetails((p) => ({ ...p, payment_method: e.target.value }))}
                        placeholder="Method (e.g. M-Pesa / Send Money)"
                        className="w-full border border-white/15 rounded-lg px-3 py-2 text-xs bg-[#18151f] outline-none"
                      />
                      <input
                        type="text"
                        value={paymentDetails.instructions}
                        onChange={(e) => setPaymentDetails((p) => ({ ...p, instructions: e.target.value }))}
                        placeholder="Payment instructions"
                        className="w-full border border-white/15 rounded-lg px-3 py-2 text-xs bg-[#18151f] outline-none"
                      />
                      {paymentNotice.text ? (
                        <p className={`text-[11px] font-semibold ${paymentNotice.type === 'error' ? 'text-rose-300' : 'text-emerald-300'}`}>
                                            {paymentNotice.text}
                        </p>
                      ) : null}
                      <button
                        type="button"
                        disabled={savingPayment}
                        onClick={handleSavePaymentDetails}
                        className="active:scale-[0.97] transition w-full bg-[#f5efe2] !text-[#151510] hover:bg-white disabled:opacity-50 text-[#151510] font-bold py-2 rounded-lg text-xs"
                      >
                        {savingPayment ? 'Saving...' : 'Save Payment Details'}
                      </button>
                    </div>
                  ) : null}
                    
                  <div className="bg-[#9c7be0]/10 border border-white/10 rounded-xl p-3 space-y-1">
                    <div className="flex justify-between text-[#bdb4cb]">
                      <span>Subtotal</span>
                      <span>
                        KES <Num>{cartSubtotal.toLocaleString()}</Num>
                      </span>
                    </div>
                    <div className="flex justify-between text-[#bdb4cb]">
                      <span>Delivery ({activeZone.hub})</span>
                      <span>
                        KES <Num>{cart.length > 0 ? activeZone.fee : 0}</Num>
                      </span>
                    </div>
                    <div className="flex justify-between text-sm font-extrabold text-[#c9b0ff] pt-1 border-t border-white/10">
                      <span>Total</span>
                      <span>
                        KES <Num>{orderTotal.toLocaleString()}</Num>
                      </span>
                    </div>
                  </div>
                  {orderNotice.text ? (
                    <p className={`text-xs font-semibold ${orderNotice.type === 'error' ? 'text-rose-300' : 'text-emerald-300'}`}>
                      {orderNotice.text}
                    </p>
                  ) : null}
                  {user ? (
                    <button
                      type="submit"
                      disabled={placingOrder || cart.length === 0}
                      className="active:scale-[0.97] transition w-full bg-[#f5efe2] hover:bg-white disabled:opacity-50 text-[#151510] font-bold py-3 rounded-xl text-sm shadow-[0_4px_0_#9c7be0]"
                    >
                      {placingOrder ? 'Placing Order...' : 'Pay & Place Order'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('login');
                        setShowAuthModal(true);
                      }}
                      className="active:scale-[0.97] transition w-full bg-[#f5efe2] hover:bg-white text-[#151510] font-bold py-3 rounded-xl text-sm shadow-[0_4px_0_#9c7be0]"
                    >
                      Sign In to Pay & Place Order
                    </button>
                  )}
                </form>
              </div>
            </DepthCard>
                             <DepthCard className="bg-[#18151f] border border-white/10 rounded-2xl p-4 sm:p-5">
              <div id="checkout-reviews-section" className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h2 className="la-display text-3xl sm:text-2xl text-[#f5efe2]">
                      Checkout Item Reviews (<Num>{filteredReviews.length}</Num>)
                    </h2>
                    <p className="text-xs text-[#a299b2]">Leave or read a review for the item you are paying for.</p>
                  </div>
                  <select
                    value={reviewItemFilter}
                    onChange={(e) => setReviewItemFilter(e.target.value)}
                    className="border border-white/15 rounded-xl px-3 py-1.5 text-xs bg-[#18151f] font-semibold"
                  >
                    <option value="All">All Items</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.name}>
                                              {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <form onSubmit={handleAddReview} className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
                  <input
                    type="text"
                    required
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder="Your real name"
                    className="border border-white/15 focus:border-[#9c7be0] rounded-xl px-3 py-2 bg-[#18151f] outline-none"
                  />
                  <select
                    value={reviewItemName}
                    onChange={(e) => {
                      setReviewItemName(e.target.value);
                      setReviewItemFilter(e.target.value);
                    }}
                    className="border border-white/15 focus:border-[#9c7be0] rounded-xl px-3 py-2 bg-[#18151f] outline-none"
                  >
                    {products.length > 0 ? (
                      products.map((p) => (
                        <option key={p.id} value={p.name}>
                          Item: {p.name}
                        </option>
                      ))
                    ) : (
                      <option value="General Order">Item: General Order</option>
                    )}
                  </select>
                  <select
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="border border-white/15 focus:border-[#9c7be0] rounded-xl px-3 py-2 bg-[#18151f] outline-none italic"
                  >
                    <option value={5}>5 Stars (5/5)</option>
                    <option value={4}>4 Stars (4/5)</option>
                    <option value={3}>3 Stars (3/5)</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Write a short review..."
                    className="border border-white/15 focus:border-[#9c7be0] rounded-xl px-3 py-2 bg-[#18151f] outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="active:scale-[0.97] transition bg-[#f5efe2] hover:bg-white disabled:opacity-50 text-[#151510] font-bold py-2 px-3 rounded-xl shadow-[0_3px_0_#9c7be0]"
                  >
                    {submittingReview ? 'Posting...' : 'Post Review'}
                  </button>
                </form>
                {reviewNotice.text ? (
                  <p className={`text-xs font-semibold ${reviewNotice.type === 'error' ? 'text-rose-300' : 'text-emerald-300'}`}>
                    {reviewNotice.text}
                  </p>
                ) : null}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {filteredReviews.map((rev, i) => {
                    const displayItem = rev.product_name || String(rev.comment || '').match(/^\[Item:\s*([^\]]+)\]/)?.[1] || '';
                    const cleanComment = String(rev.comment || '').replace(/^\[Item:\s*[^\]]+\]\s*/, '');
                    return (
                      <div key={rev.id || i} className="rounded-xl border border-white/10 bg-white/5 p-3 space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#f5efe2]">{rev.reviewer_name || rev.customer_name || 'Verified Buyer'}</span>
                          <span className="text-amber-500 italic">{'★'.repeat(Number(rev.rating) || 5)}</span>
                        </div>
                        {displayItem ? <p className="text-[11px] font-semibold text-[#c9b0ff]">Item: {displayItem}</p> : null}
                        <p className="text-[#bdb4cb]">{cleanComment}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </DepthCard>
          </section>
                                       ) : activeView === 'product' && selectedProduct ? (
          <DepthCard className="bg-[#18151f] border border-white/10 rounded-2xl p-4 sm:p-6">
            <section className="space-y-4">
              <button
                type="button"
                onClick={showProducts}
                className="active:scale-[0.96] transition text-xs font-bold text-[#c9b0ff] underline"
              >
                ← Back to Featured Products
              </button>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-center">
                <div className="aspect-square rounded-2xl bg-white/10 overflow-hidden flex items-center justify-center shadow-inner">
                  {selectedProduct.image_url ? (
                    <img src={selectedProduct.image_url} alt={selectedProduct.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xs text-[#857c96]">No Photo</span>
                  )}
                </div>
                <div className="space-y-3">
                  {selectedProduct.badge ? (
                    <span className="inline-block bg-[#f5efe2] text-[#151510] text-[10px] font-bold px-2.5 py-1 rounded-md uppercase shadow-xs">
                      {selectedProduct.badge}
                    </span>
                  ) : null}
                  <h1 className="la-display text-3xl text-[#f5efe2]">{selectedProduct.name}</h1>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-extrabold text-[#c9b0ff]">
                      KES <Num>{Number(selectedProduct.price || 0).toLocaleString()}</Num>
                    </span>
                    {selectedProduct.old_price ? (
                      <span className="text-xs text-[#857c96] line-through">
                        KES <Num>{Number(selectedProduct.old_price).toLocaleString()}</Num>
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setPdpQty((q) => Math.max(1, q - 1))}
                      className="active:scale-[0.95] transition w-8 h-8 rounded-lg border border-white/15 font-bold shadow-2xs"
                    >
                      -
                    </button>
                    <span className="text-sm font-bold px-2 italic">{pdpQty}</span>
                    <button
                      type="button"
                      onClick={() => setPdpQty((q) => q + 1)}
                      className="active:scale-[0.95] transition w-8 h-8 rounded-lg border border-white/15 font-bold shadow-2xs"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddToCart(selectedProduct, pdpQty)}
                      className="active:scale-[0.97] transition flex-1 bg-[#f5efe2] hover:bg-white text-[#151510] font-bold py-2.5 px-4 rounded-xl text-xs shadow-[0_4px_0_#9c7be0]"
                    >
                      Add to Cart
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </DepthCard>
        ) : (
          <DepthCard className="rounded-3xl bg-[#18151f] border border-white/10 p-5 sm:p-7">
            <section className="space-y-4">
              <span className="inline-block border border-white/20 text-[10px] sm:text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full">
                FAST HUB DELIVERY
              </span>
              <div className="space-y-1">
                <h2 className="la-display text-3xl sm:text-4xl leading-tight">Authentic Skincare & Wellness Essentials</h2>
                <p className="text-xs sm:text-sm text-[#bdb4cb]">Browse side by side, add to cart, and track your orders anytime.</p>
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search products..."
                className="w-full bg-white/5 border border-white/15 focus:border-[#9c7be0] rounded-2xl px-4 py-3 text-sm font-medium outline-none"
              />
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {['All', 'Skincare', 'Supplements', 'Gadgets'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`active:scale-[0.96] transition text-xs font-bold px-4 py-2 rounded-full ${
                      selectedCategory === cat ? 'bg-[#f5efe2] text-[#151510]' : 'bg-white/10 text-[#e8e0f0] hover:bg-white/10'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </section>
          </DepthCard>
        )}
                          <section id="products" className="space-y-3 scroll-mt-24">
          <div className="flex items-center justify-between">
            <h2 className="la-display text-2xl sm:text-3xl text-[#f5efe2]">
              Featured Products (<Num>{filteredProducts.length}</Num>)
            </h2>
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  setAuthMode('login');
                  setShowAuthModal(true);
                } else {
                  fetchMyOrders();
                  document.getElementById('order-history-card')?.scrollIntoView({ behavior: 'smooth' });
                }
              }}
              className="active:scale-[0.96] transition text-xs font-bold text-[#c9b0ff] underline"
            >
              View Order History (<Num>{myOrders.length}</Num>)
            </button>
          </div>
          {loadingProducts && products.length === 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {[1, 2].map((n) => (
                <div key={n} className="h-64 rounded-2xl bg-white/80 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {filteredProducts.map((product) => (
                <DepthCard key={product.id} className="bg-[#18151f] rounded-2xl border border-white/10 p-3">
                  <div className="flex flex-col justify-between h-full">
                    <div>
                      <div
                        onClick={() => openProductDetail(product)}
                        className="relative aspect-[4/5] rounded-xl bg-white/5 overflow-hidden cursor-pointer mb-2.5 flex items-center justify-center shadow-inner"
                      >
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.name}
                            className="w-full h-full object-cover hover:scale-105 transition duration-300"
                          />
                        ) : (
                          <span className="text-xs text-[#857c96]">No Photo</span>
                        )}
                        {product.badge ? (
                          <span className="absolute top-2 left-2 bg-[#f5efe2] text-[#151510] text-[10px] font-extrabold px-2.5 py-0.5 rounded-md uppercase shadow-sm">
                            {product.badge}
                          </span>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => openProductDetail(product)}
                        className="active:scale-[0.98] transition text-left text-sm font-bold text-[#f5efe2] line-clamp-1 hover:text-[#c9b0ff]"
                      >
                        {product.name}
                      </button>
                      <p className="text-sm font-extrabold text-[#c9b0ff] mt-1">
                        KES <Num>{Number(product.price || 0).toLocaleString()}</Num>
                      </p>
                      {product.old_price ? (
                        <p className="text-xs text-[#857c96] line-through">
                          KES <Num>{Number(product.old_price).toLocaleString()}</Num>
                        </p>
                      ) : (
                        <p className="text-xs text-transparent select-none">-</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddToCart(product)}
                      className="active:scale-[0.97] transition mt-2.5 w-full bg-[#f5efe2] hover:bg-white text-[#151510] text-xs font-bold py-2.5 rounded-xl shadow-[0_3px_0_#9c7be0]"
                    >
                      Add to Cart
                    </button>
                  </div>
                </DepthCard>
              ))}
            </div>
          )}
        </section>
                        <DepthCard className="bg-[#18151f] border border-white/10 rounded-2xl p-4 sm:p-5">
          <section id="order-history-card" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="la-display text-3xl sm:text-2xl text-[#f5efe2]">
                  Your Order History & Tracking (<Num>{trackedOrders.length}</Num>)
                </h2>
                <p className="text-xs text-[#a299b2]">
                  {user ? `Live status updates for orders placed under ${userEmail}` : 'Sign in to view and track your orders.'}
                </p>
              </div>
              <button
                type="button"
                onClick={fetchMyOrders}
                className="active:scale-[0.96] transition bg-white/10 hover:bg-white/15 text-[#c9b0ff] text-xs font-bold px-3.5 py-2 rounded-xl shrink-0 shadow-[0_2px_0_#9c7be0]"
              >
                {loadingMyOrders ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
            {user ? (
              <input
                type="text"
                value={orderLookup}
                onChange={(e) => setOrderLookup(e.target.value)}
                placeholder="Track order by ID, M-Pesa ref, status, or area..."
                className="w-full border border-white/15 focus:border-[#9c7be0] rounded-xl px-3.5 py-2 text-xs outline-none bg-[#18151f]"
              />
            ) : null}
            {!user ? (
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setShowAuthModal(true);
                }}
                className="active:scale-[0.97] transition bg-[#f5efe2] hover:bg-white text-[#151510] text-xs font-bold px-4 py-2 rounded-xl shadow-[0_3px_0_#9c7be0]"
              >
                Sign In to Track Orders
              </button>
            ) : trackedOrders.length === 0 ? (
              <p className="text-xs text-[#a299b2]">No matching orders found yet.</p>
            ) : (
              <div className="space-y-2.5">
                {trackedOrders.map((ord) => {
                  const st = ord.payment_status || 'pending_mpesa';
                  const stepIdx = getStageStep(st);
                  const itemsList = Array.isArray(ord.items) ? ord.items : [];
                  return (
                    <div key={ord.id} className="border border-white/10 rounded-xl p-3 bg-white/5 space-y-2 text-xs shadow-2xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-[#f5efe2]">
                            KES <Num>{Number(ord.total_amount || 0).toLocaleString()}</Num>
                          </p>
                          <p className="text-[#a299b2]">{ord.delivery_area}</p>
                          {ord.id ? (
                            <p className="text-[11px] text-[#a299b2]">
                              Tracking ID: <Num>{String(ord.id).slice(0, 8)}</Num>
                              {ord.payment_reference ? ` • Ref: ${ord.payment_reference}` : ''}
                            </p>
                          ) : null}
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase shrink-0 ${getOrderStatusBadge(st)}`}>
                                                    {st.replace('_', ' ')}
                        </span>
                      </div>
                      {itemsList.length > 0 ? (
                        <p className="text-[11px] text-[#bdb4cb]">
                          Items:{' '}
                          {itemsList.map((it, idx) => (
                            <span key={idx}>
                              {idx > 0 ? ', ' : ''}
                              {it.name} (<Num>x{it.qty || 1}</Num>)
                            </span>
                          ))}
                        </p>
                      ) : null}
                      <div className="grid grid-cols-5 gap-1 pt-1">
                        {ORDER_STAGES.map((stage, sIdx) => (
                          <div
                            key={stage}
                            className={`h-1.5 rounded-full ${sIdx <= stepIdx ? 'bg-[#f5efe2]' : 'bg-white/15'}`}
                            title={stage.replace('_', ' ')}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </DepthCard>
      </main>

      {showAuthModal && !user ? (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#18151f] rounded-2xl max-w-sm w-full p-6 border border-white/10 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="la-display text-2xl text-[#f5efe2]">
                {authMode === 'login' ? 'Sign In to Agani Store' : 'Create Account'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAuthModal(false)}
                className="active:scale-[0.96] transition text-xs text-[#857c96] hover:text-white font-bold"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleAuthSubmit} className="space-y-3 text-xs">
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border border-white/15 focus:border-[#9c7be0] rounded-xl px-3.5 py-2.5 text-sm outline-none"
              />
              <input
                type="password"
                required
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="Password"
                className="w-full border border-white/15 focus:border-[#9c7be0] rounded-xl px-3.5 py-2.5 text-sm outline-none"
              />
              {authError ? <p className="text-rose-300 font-semibold">{authError}</p> : null}
              <button
                type="submit"
                disabled={authSubmitting}
                className="active:scale-[0.97] transition w-full bg-[#f5efe2] hover:bg-white text-[#151510] font-bold py-2.5 rounded-xl text-sm shadow-[0_4px_0_#9c7be0]"
              >
                {authSubmitting ? 'Please wait...' : authMode === 'login' ? 'Sign In' : 'Register Account'}
              </button>
            </form>
            <div className="text-center text-xs text-[#bdb4cb]">
              <button
                type="button"
                onClick={() => {
                  setAuthMode((m) => (m === 'login' ? 'register' : 'login'));
                  setAuthError('');
                }}
                className="active:scale-[0.96] transition underline font-semibold text-[#c9b0ff]"
              >
                {authMode === 'login' ? 'New customer? Create an account' : 'Already have an account? Sign in'}
              </button>
            </div>
            <footer className="pt-3 border-t border-white/10 text-center text-[11px] font-medium text-[#a299b2]">
              made by Kobiatechnologies®.
            </footer>
          </div>
        </div>
      ) : null}
    </div>
  );
                  }

