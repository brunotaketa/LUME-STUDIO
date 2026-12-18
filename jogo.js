/* Lume — mundo 3D. Região 1: Caverna de Cristal.
   Thunderhill Games. Three.js r128. */
(function () {
'use strict';
const T = THREE, V3 = T.Vector3;
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const noise = (x, y) => Math.sin(x * 1.3 + y * .7) * .5 + Math.sin(x * .37 - y * 1.1 + 1.3) * .35 + Math.sin(x * 2.1 + y * 1.7 + 4.1) * .15;

/* dificuldade: vida, dano recebido, velocidade e vida dos inimigos, onde volta ao apagar */
const DIFF = {
  facil:   { n: 'Fácil',   hp: 1.6,  dmg: .5,  spd: .8,  ehp: .7,  back: 'perto' },
  normal:  { n: 'Normal',  hp: 1,    dmg: 1,   spd: 1,   ehp: 1,   back: 'perto' },
  medio:   { n: 'Médio',   hp: .9,   dmg: 1.3, spd: 1.12, ehp: 1.3, back: 'fogueira' },
  dificil: { n: 'Difícil', hp: .75,  dmg: 1.7, spd: 1.25, ehp: 1.6, back: 'fogueira' } };

let G = null; // estado do jogo

/* ================= interface (HUD, botões de toque, diálogo) ================= */
const CSS = `
#lg [hidden]{display:none!important}
#lg{position:fixed;inset:0;z-index:20;background:#03030a;touch-action:none;user-select:none;-webkit-user-select:none}
#lg canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#lg .hud{position:absolute;left:max(14px,env(safe-area-inset-left,0px));top:max(12px,env(safe-area-inset-top,0px));display:grid;gap:6px;width:min(260px,46vw);pointer-events:none}
#lg .bar{height:12px;border-radius:8px;background:rgba(10,14,40,.7);border:1px solid rgba(160,200,255,.35);overflow:hidden}
#lg .bar i{display:block;height:100%;width:100%;border-radius:8px;transition:width .2s}
#lg .hp i{background:linear-gradient(90deg,#3ac8ff,#bff8ff);box-shadow:0 0 12px #5fe3ff}
#lg .en i{background:linear-gradient(90deg,#b28cff,#efe2ff)}
#lg .lbl{font:700 12px Nunito,system-ui,sans-serif;letter-spacing:.12em;color:#cfe0ff;text-shadow:0 1px 3px #000}
#lg .quest{position:absolute;top:max(12px,env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);background:rgba(8,10,34,.62);border:1px solid rgba(140,170,255,.35);border-radius:14px;padding:8px 14px;font:700 15px Nunito,system-ui,sans-serif;color:#e6efff;text-align:center;pointer-events:none;max-width:min(520px,60vw)}
#lg .quest small{display:block;font-weight:600;color:#9fb0e6;font-size:12px;letter-spacing:.1em}
#lg .boss{position:absolute;top:calc(max(12px,env(safe-area-inset-top,0px)) + 64px);left:50%;transform:translateX(-50%);width:min(520px,80vw);text-align:center;pointer-events:none}
#lg .boss b{font:400 20px Cinzel,Georgia,serif;letter-spacing:.2em;color:#ffb3c0;text-shadow:0 0 10px #f04}
#lg .boss .bar{height:14px;margin-top:4px}#lg .boss .bar i{background:linear-gradient(90deg,#ff3060,#ff9ab0)}
#lg .pause{position:absolute;right:max(14px,env(safe-area-inset-right,0px));top:max(12px,env(safe-area-inset-top,0px));width:48px;height:48px;border-radius:14px;background:rgba(10,14,40,.6);border:1px solid rgba(160,200,255,.35);color:#fff;font:800 18px Nunito,sans-serif}
#lg .tb{position:absolute;border-radius:50%;border:2px solid rgba(160,220,255,.5);background:radial-gradient(circle at 50% 40%,rgba(80,140,255,.45),rgba(10,16,50,.55));color:#eaf6ff;font:800 14px Nunito,sans-serif;display:grid;place-items:center;text-align:center;line-height:1.05}
#lg .tb.on{background:radial-gradient(circle,rgba(127,240,255,.8),rgba(40,90,200,.6))}
#lg .bAtk{width:84px;height:84px;right:calc(max(20px,env(safe-area-inset-right,0px)) + 6px);bottom:calc(max(20px,env(safe-area-inset-bottom,0px)) + 96px)}
#lg .bFly{width:96px;height:96px;right:calc(max(20px,env(safe-area-inset-right,0px)) + 92px);bottom:max(20px,env(safe-area-inset-bottom,0px))}
#lg .bTalk{width:76px;height:76px;right:calc(max(20px,env(safe-area-inset-right,0px)) + 2px);bottom:max(20px,env(safe-area-inset-bottom,0px));border-color:#ffe39a;background:radial-gradient(circle,rgba(255,220,120,.6),rgba(80,50,10,.6))}
#lg .joy{position:absolute;width:120px;height:120px;border-radius:50%;border:2px solid rgba(160,220,255,.35);background:rgba(20,30,80,.25);pointer-events:none;display:none}
#lg .joy i{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px;border-radius:50%;background:radial-gradient(circle,#bff8ff,#3aa8e8);box-shadow:0 0 16px #5fe3ff}
#lg .dlg{position:absolute;left:50%;transform:translateX(-50%);bottom:max(20px,env(safe-area-inset-bottom,0px));width:min(640px,calc(100% - 32px));background:linear-gradient(180deg,rgba(28,34,90,.95),rgba(12,14,44,.97));border:1px solid #5866c0;border-radius:18px;padding:14px 18px 12px;color:#eaf0ff;font:600 17px/1.45 Nunito,sans-serif;z-index:3}
#lg .dlg b{display:block;font:400 18px Cinzel,Georgia,serif;color:#ffe39a;margin-bottom:4px}
#lg .dlg small{display:block;text-align:right;color:#8f9ad0;font-size:13px;margin-top:6px}
#lg .msg{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);text-align:center;pointer-events:none;font:400 clamp(26px,5vw,46px) Cinzel,Georgia,serif;color:#e6fbff;text-shadow:0 0 18px #5fe3ff,0 2px 6px #000;opacity:0;transition:opacity .5s}
#lg .msg small{display:block;font:600 clamp(14px,2.2vw,18px) Nunito,sans-serif;color:#c9d6ff;margin-top:6px;letter-spacing:.05em}
#lg .tip{position:absolute;left:50%;bottom:calc(max(20px,env(safe-area-inset-bottom,0px)) + 130px);transform:translateX(-50%);background:rgba(8,10,34,.7);border-radius:12px;padding:6px 12px;color:#ffe39a;font:700 14px Nunito,sans-serif;pointer-events:none;white-space:nowrap}
#lg .panel{position:absolute;inset:0;display:grid;place-items:center;background:rgba(3,4,16,.7);backdrop-filter:blur(4px);z-index:4}
#lg .panel>div{width:min(460px,calc(100% - 32px));background:linear-gradient(180deg,rgba(28,34,90,.95),rgba(12,14,44,.97));border:1px solid #4a5bb0;border-radius:20px;padding:22px;display:grid;gap:10px;text-align:center;color:#eaf0ff}
#lg .panel h2{margin:0;font:400 28px Cinzel,Georgia,serif;color:#d9fbff}
#lg .panel p{margin:0;color:#c3cbea}
#lg .panel button{font:800 18px Nunito,sans-serif;color:#eaf6ff;background:linear-gradient(180deg,rgba(40,52,120,.9),rgba(20,24,70,.9));border:1px solid #4a5bb0;border-radius:14px;padding:12px;min-height:48px}
#lg .panel button.main{background:linear-gradient(180deg,#7ff0ff,#3aa8e8);color:#06213a;border-color:transparent}
#lg .fade{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .8s}
#lg .keys{position:absolute;left:50%;bottom:max(14px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);font:600 13px Nunito,sans-serif;color:#9fb0e6;background:rgba(8,10,34,.55);padding:6px 12px;border-radius:10px;pointer-events:none;white-space:nowrap}
`;
function buildUI() {
  if (!$('#lgCss')) { const st = document.createElement('style'); st.id = 'lgCss'; st.textContent = CSS; document.head.appendChild(st); }
  const d = document.createElement('div'); d.id = 'lg';
  d.innerHTML = `<canvas></canvas>
  <div class="hud"><span class="lbl">LUZ</span><div class="bar hp"><i></i></div><span class="lbl">VOO</span><div class="bar en"><i></i></div></div>
  <div class="quest"></div><div class="boss" hidden><b>REI DAS SOMBRAS</b><div class="bar"><i></i></div></div>
  <button class="pause" aria-label="Pausar">II</button>
  <div class="joy"><i></i></div>
  <button class="tb bFly">VOAR<br>▲</button><button class="tb bAtk">LUZ<br>✦</button><button class="tb bTalk" hidden>FALAR</button>
  <div class="tip" hidden></div><div class="msg"></div><div class="keys" hidden>WASD andar · Espaço pular/voar · J ou clique: luz · E falar · arraste: câmera</div>
  <div class="dlg" hidden></div><div class="fade"></div><div class="panel" hidden></div>`;
  document.body.appendChild(d); return d;
}

/* ================= som ================= */
const SFX = { c: null, m: null };
function sfxInit() { if (SFX.c) return; try { const C = new (window.AudioContext || window.webkitAudioContext)(), m = C.createGain(); let v = .8; try { v = (JSON.parse(localStorage.getItem('lume') || '{}').vol ?? 80) / 100; } catch (e) { } m.gain.value = v * .6; m.connect(C.destination); SFX.c = C; SFX.m = m; } catch (e) { } }
function tone(f0, f1, dur, vol = .2, type = 'sine') { const C = SFX.c; if (!C) return; const o = C.createOscillator(), g = C.createGain(), t = C.currentTime; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(SFX.m); o.start(t); o.stop(t + dur + .05); }
function noiseHit(dur = .3, f = 600, vol = .4) { const C = SFX.c; if (!C) return; const b = C.createBuffer(1, C.sampleRate * dur, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2); const s = C.createBufferSource(), fl = C.createBiquadFilter(), g = C.createGain(); fl.type = 'lowpass'; fl.frequency.value = f; g.gain.value = vol; s.buffer = b; s.connect(fl); fl.connect(g); g.connect(SFX.m); s.start(); }
const sPulse = () => { tone(520, 1400, .35, .16, 'triangle'); tone(1040, 2200, .25, .06); };
const sChime = (n = 0) => [0, 4, 7].forEach((k, i) => setTimeout(() => tone(660 * Math.pow(2, (n + k) / 12), 660 * Math.pow(2, (n + k) / 12), 1.2, .12), i * 90));
const sHurt = () => { tone(300, 90, .35, .25, 'sawtooth'); noiseHit(.2, 800, .2); };
const sKill = () => { tone(900, 200, .4, .12, 'square'); noiseHit(.4, 1500, .15); };
const sBoom = () => noiseHit(1.2, 300, .9);
const sJump = () => tone(400, 800, .15, .08, 'triangle');
let drip = 0;
function voice(txt) { let s = {}; try { s = JSON.parse(localStorage.getItem('lume') || '{}'); } catch (e) { } if (s.nar === '0' || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; u.rate = .98; u.pitch = 1.05; const v = speechSynthesis.getVoices().find(z => /pt-BR/i.test(z.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch (e) { } }

/* ================= texturas geradas ================= */
function glowTex(c1 = '255,255,255') { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(' + c1 + ',1)'); g.addColorStop(.3, 'rgba(' + c1 + ',.45)'); g.addColorStop(1, 'rgba(' + c1 + ',0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); return t; }

/* ================= a caverna ================= */
function buildCave(q) {
  const N = 560, pts = [];
  for (let i = 0; i <= 11; i++) pts.push(new V3(Math.sin(i * .9) * 16 + Math.sin(i * 2.1) * 5, Math.sin(i * .55) * 4 + (i > 8 ? -2 : 0), -i * 28));
  const curve = new T.CatmullRomCurve3(pts, false, 'catmullrom', .5), S = [];
  for (let i = 0; i < N; i++) { const u = i / (N - 1), p = curve.getPointAt(u), t = curve.getTangentAt(u), r = new V3().crossVectors(t, new V3(0, 1, 0)).normalize();
    const arena = Math.exp(-Math.pow((u - .86) / .055, 2)), start = Math.exp(-Math.pow(u / .04, 2));
    const w = 8.5 + 2.5 * Math.sin(u * 23) + 1.5 * Math.sin(u * 61) + arena * 13 + start * 3, H = 9 + 2 * Math.sin(u * 17 + 1) + arena * 9;
    S.push({ u, p, t, r, w, H, yb: p.y - 3 }); }
  const groundY = (i, d) => { const s = S[clamp(i | 0, 0, N - 1)]; return s.yb + .45 * noise(i * .09, d * .35) + Math.max(0, Math.abs(d) - (s.w - 3)) * .9; };
  const ceilY = (i, d) => { const s = S[clamp(i | 0, 0, N - 1)], k = clamp(Math.abs(d) / s.w, 0, 1); return s.yb + Math.pow(Math.max(0, 1 - k * k), .45) * s.H * .92 - 1; };
  // malha: chão + paredes em arco, anel por anel
  const idxF = [], K = 16, A = 26, M = K + A, ring = 2, R = Math.floor(N / ring), pos = new Float32Array(R * M * 3), col = new Float32Array(R * M * 3), uv = new Float32Array(R * M * 2), idx = [];
  const cF = new T.Color('#857ba6'), cW = new T.Color('#6a6aa8'), cT = new T.Color('#2a2c60'), tmp = new T.Color();
  for (let j = 0; j < R; j++) { const i = Math.min(N - 1, j * ring), s = S[i];
    for (let k = 0; k < M; k++) { let d, y, c;
      if (k < K) { d = lerp(s.w, -s.w, k / (K - 1)); y = groundY(i, d); c = tmp.copy(cF).lerp(cW, Math.pow(Math.abs(d) / s.w, 3)); }
      else { const a = Math.PI * (1 - (k - K + 1) / (A + 1)), ca = Math.cos(a), sa = Math.sin(a); const nz = noise(i * .13 + k, k * .7) * 1.1 + noise(i * .4, k * 1.9) * .5;
        d = Math.sign(ca) * Math.pow(Math.abs(ca), .55) * (s.w + nz * .8); y = s.yb + Math.pow(sa, .45) * s.H + nz * .6 * sa; c = tmp.copy(cW).lerp(cT, sa * .9); }
      const P = s.p.clone().addScaledVector(s.r, d); const o = (j * M + k) * 3; pos[o] = P.x; pos[o + 1] = y; pos[o + 2] = P.z; col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b; if (k < K) { uv[(j * M + k) * 2] = d / 4.5; uv[(j * M + k) * 2 + 1] = i * .12; } else { uv[(j * M + k) * 2] = k / M * 6; uv[(j * M + k) * 2 + 1] = i * .06; } }
    if (j < R - 1) for (let k = 0; k < M; k++) { const a = j * M + k, b = j * M + (k + 1) % M, c2 = a + M, d2 = b + M; (k < K - 1 ? idxF : idx).push(a, c2, b, b, c2, d2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idxF.concat(idx)); g.addGroup(0, idxF.length, 0); g.addGroup(idxF.length, idx.length, 1); g.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: .05, side: T.DoubleSide });
  // chão: textura montada com as pedras do "70 Stylized Rocks"
  const matF = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: T.DoubleSide }), TL = new T.TextureLoader(), rep = tx => { tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.anisotropy = 4; return tx; };
  TL.load('arte/texturas/caverna/chao_pedras_cor.jpg', tx => { rep(tx).encoding = T.sRGBEncoding; matF.map = tx; matF.needsUpdate = true; }, undefined, () => { });
  if (q !== 'low') { TL.load('arte/texturas/caverna/chao_pedras_normal.jpg', tx => { matF.normalMap = rep(tx); matF.normalScale.set(1.4, 1.4); matF.needsUpdate = true; }, undefined, () => { });
    TL.load('arte/texturas/caverna/chao_pedras_rough.jpg', tx => { matF.roughnessMap = rep(tx); matF.needsUpdate = true; }, undefined, () => { }); }
  // paredes: textura montada com as pedras baixadas (maiores)
  new T.TextureLoader().load('arte/texturas/caverna/parede_pedras_cor.jpg', tx => { tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.encoding = T.sRGBEncoding; tx.anisotropy = 4; mat.map = tx; mat.needsUpdate = true; }, undefined, () => { });
  if (q !== 'low') new T.TextureLoader().load('arte/texturas/caverna/parede_pedras_normal.jpg', tx => { tx.wrapS = tx.wrapT = T.RepeatWrapping; mat.normalMap = tx; mat.normalScale.set(1.6, 1.6); mat.needsUpdate = true; }, undefined, () => { });
  const mesh = new T.Mesh(g, [matF, mat]); mesh.receiveShadow = q !== 'low';
  // tampas no começo e no fim
  // ponto na parede (f: 0 = chão da esquerda, 1 = chão da direita) e a direção para dentro da caverna
  const wallPt = (i, f) => { const s = S[clamp(i | 0, 0, N - 1)], a = Math.PI * (1 - f), ca = Math.cos(a), sa = Math.sin(a), d = Math.sign(ca) * Math.pow(Math.abs(ca), .55) * (s.w + .5), y = s.yb + Math.pow(sa, .45) * s.H + .2 * sa;
    const P = s.p.clone().addScaledVector(s.r, d); P.y = y; const c = s.p.clone(); c.y = s.yb + s.H * .3; return { P, n: c.sub(P).normalize() }; };
  return { S, N, curve, groundY, ceilY, mesh, wallPt };
}
function place(C, u, d, up = 0) { const i = clamp(Math.round(u * (C.N - 1)), 0, C.N - 1), s = C.S[i]; const P = s.p.clone().addScaledVector(s.r, d); P.y = C.groundY(i, d) + up; return P; }
function locate(C, p, guess) { let best = guess ?? 0, bd = 1e9; const a = guess == null ? 0 : Math.max(0, guess - 25), b = guess == null ? C.N - 1 : Math.min(C.N - 1, guess + 25);
  for (let i = a; i <= b; i++) { const s = C.S[i], dx = p.x - s.p.x, dz = p.z - s.p.z, dd = dx * dx + dz * dz; if (dd < bd) { bd = dd; best = i; } }
  const s = C.S[best], d = (p.x - s.p.x) * s.r.x + (p.z - s.p.z) * s.r.z; return { i: best, d }; }
function confine(C, p, rad, L) { const lo = locate(C, p, L), s = C.S[lo.i], lim = s.w - 1 - rad; if (Math.abs(lo.d) > lim) { const e = lo.d - Math.sign(lo.d) * lim; p.x -= s.r.x * e; p.z -= s.r.z * e; lo.d = Math.sign(lo.d) * lim; }
  if (lo.i <= 1) { const s0 = C.S[2], f = (p.x - s0.p.x) * s0.t.x + (p.z - s0.p.z) * s0.t.z; if (f < 0) { p.x -= s0.t.x * f; p.z -= s0.t.z * f; } } return lo; }

/* ================= decoração: cristais, estalactites, cogumelos, poeira ================= */
function decorate(G) { const { C, scene, q } = G, lite = q === 'low', rnd = (() => { let a = 7; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
  const crGeo = new T.OctahedronGeometry(1, 0); crGeo.scale(.45, 1.6, .45); crGeo.translate(0, 1.1, 0);
  const cols = ['#5fe3ff', '#b47cff', '#ff7ad9'], m4 = new T.Matrix4(), qt = new T.Quaternion(), sc = new V3();
  cols.forEach((c, ci) => { const n = lite ? 70 : 150, mat = new T.MeshStandardMaterial({ color: new T.Color(c).multiplyScalar(.3), emissive: c, emissiveIntensity: .5, roughness: .15, metalness: .1, transparent: true, opacity: .92 }), im = new T.InstancedMesh(crGeo, mat, n);
    for (let k = 0; k < n; k++) { const u = rnd(), i = Math.round(u * (C.N - 1)), s = C.S[i], side = rnd() < .5 ? -1 : 1, d = side * (s.w - 1.5 - rnd() * 3.5), ceil = rnd() < .22;
      const P = s.p.clone().addScaledVector(s.r, d); P.y = ceil ? C.ceilY(i, d) + 1 : C.groundY(i, d) - .2; const e = new T.Euler((rnd() - .5) * .8 + (ceil ? Math.PI : 0), rnd() * 6, (rnd() - .5) * .8 - side * .3); qt.setFromEuler(e); const z = .4 + rnd() * 1.3; sc.set(z, z * (.7 + rnd() * .8), z);
      m4.compose(P, qt, sc); im.setMatrixAt(k, m4); }
    scene.add(im); G.crys.push(mat); });
  // estalactites e estalagmites
  const stG = new T.ConeGeometry(.6, 1, 6); stG.translate(0, -.5, 0); const stM = new T.MeshStandardMaterial({ color: '#1c1a36', roughness: .95 }), n2 = lite ? 90 : 200, st = new T.InstancedMesh(stG, stM, n2);
  for (let k = 0; k < n2; k++) { const u = rnd(), i = Math.round(u * (C.N - 1)), s = C.S[i], d = (rnd() - .5) * s.w * 1.4, up = rnd() < .7; const P = s.p.clone().addScaledVector(s.r, d); P.y = up ? C.ceilY(i, d) + 1.2 : C.groundY(i, d) - .1; const h = 1 + rnd() * (up ? 4 : 2.2);
    qt.setFromEuler(new T.Euler(up ? 0 : Math.PI, rnd() * 6, 0)); sc.set(.6 + rnd(), h, .6 + rnd()); m4.compose(P, qt, sc); st.setMatrixAt(k, m4); }
  st.castShadow = !lite; scene.add(st);
  // cogumelos que brilham
  const mG = new T.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2); mG.scale(1, .55, 1); const sG = new T.CylinderGeometry(.12, .18, 1, 6); sG.translate(0, .5, 0);
  const cap = new T.MeshStandardMaterial({ color: '#1a6a50', emissive: '#2bffb0', emissiveIntensity: .6, roughness: .4 }), stem = new T.MeshStandardMaterial({ color: '#d9fff0', emissive: '#4a8a7a', emissiveIntensity: .4 });
  const n3 = lite ? 50 : 110, ic = new T.InstancedMesh(mG, cap, n3), is = new T.InstancedMesh(sG, stem, n3);
  for (let k = 0; k < n3; k++) { const u = rnd(), i = Math.round(u * (C.N - 1)), s = C.S[i], d = (rnd() < .5 ? -1 : 1) * (s.w * (.45 + rnd() * .45)); const P = s.p.clone().addScaledVector(s.r, d); P.y = C.groundY(i, d); const z = .25 + rnd() * .5, h = .5 + rnd() * .9;
    m4.compose(P, qt.identity(), sc.set(.4, h * z * 2, .4)); is.setMatrixAt(k, m4); m4.compose(P.clone().setY(P.y + h * z * 2), qt, sc.set(z, z, z)); ic.setMatrixAt(k, m4); }
  scene.add(ic, is); G.crys.push(cap);
  // luzes coloridas espalhadas
  const nl = lite ? 3 : 8; for (let k = 0; k < nl; k++) { const u = (k + .5) / nl, i = Math.round(u * (C.N - 1)), s = C.S[i], d = (k % 2 ? 1 : -1) * (s.w - 3); const L = new T.PointLight(cols[k % 3], 2.2, 26, 1.6); L.position.copy(place(C, u, d, 2.5)); scene.add(L); }
  // lago com peixinhos de luz
  const lu = .4, li = Math.round(lu * (C.N - 1)), ls = C.S[li]; const lake = new T.Mesh(new T.CircleGeometry(ls.w * .75, 40), new T.MeshStandardMaterial({ color: '#0a3a6a', emissive: '#0a4a8a', emissiveIntensity: .5, roughness: .05, metalness: .6, transparent: true, opacity: .82 }));
  lake.rotation.x = -Math.PI / 2; lake.position.copy(ls.p).setY(C.groundY(li, 0) + .25); scene.add(lake); G.lake = lake;
  // poeira brilhante
  const np = lite ? 260 : 700, pp = new Float32Array(np * 3); for (let k = 0; k < np; k++) { const u = rnd(), i = Math.round(u * (C.N - 1)), s = C.S[i], d = (rnd() - .5) * s.w * 1.6; const P = s.p.clone().addScaledVector(s.r, d); pp[k * 3] = P.x; pp[k * 3 + 1] = C.groundY(i, d) + rnd() * s.H * .8; pp[k * 3 + 2] = P.z; }
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); const pts = new T.Points(pg, new T.PointsMaterial({ size: .35, map: glowTex('170,240,255'), transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: '#9ff3ff' })); scene.add(pts); G.dust = pts;
  // saída: luz do dia no fim
  const eu = .985, ep = place(C, eu, 0, 3); const ex = new T.Mesh(new T.CircleGeometry(7, 32), new T.MeshBasicMaterial({ color: '#fff6d8', transparent: true, opacity: 0 })); const es = C.S[Math.round(eu * (C.N - 1))]; ex.position.copy(ep); ex.lookAt(ep.clone().sub(es.t)); scene.add(ex); G.exit = { m: ex, p: ep, open: false };
}

/* ================= modelos 3D baixados (pedras e cristal) ================= */
function loadModels(G) { if (!T.GLTFLoader) return; const ld = new T.GLTFLoader(), me = G;
  const U = window.LUME_GLB || {}; ld.load(U.pedras || 'arte/modelos/caverna/pedras.glb', g => { if (G !== me || me.stop) return; rocks(me, g.scene); }, undefined, () => { });
  ld.load(U.cristal || 'arte/modelos/caverna/cristal.glb', g => { if (G !== me || me.stop) return; crystalModel(me, g.scene); }, undefined, () => { }); }
function rocks(G, root) { const { C, scene, q } = G, lite = q === 'low', meshes = []; let a = 11; const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647;
  root.updateMatrixWorld(true); root.traverse(o => { if (!o.isMesh) return; const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(new V3()), sz = b.getSize(new V3()), k = 1 / Math.max(sz.x, sz.y, sz.z);
    g.translate(-c.x, -b.min.y, -c.z); g.scale(k, k, k); if (!g.attributes.normal) g.computeVertexNormals(); const m = o.material.clone(); m.color = new T.Color('#9a94c8'); m.roughness = .9; m.metalness = 0; meshes.push({ g, m }); });
  if (!meshes.length) return; const avoid = [...G.cps.map(c => c.p), ...G.qc.map(c => c.p), ...G.npcs.map(n => n.p)], total = lite ? 70 : 170, per = Math.ceil(total / meshes.length), m4 = new T.Matrix4(), qt = new T.Quaternion(), sc = new V3();
  meshes.forEach(({ g, m }) => { const im = new T.InstancedMesh(g, m, per); let n = 0;
    for (let k = 0; k < per * 3 && n < per; k++) { const u = .01 + rnd() * .97, i = Math.round(u * (C.N - 1)), s = C.S[i], side = rnd() < .5 ? -1 : 1, d = side * s.w * (.62 + rnd() * .38), P = s.p.clone().addScaledVector(s.r, d);
      P.y = C.groundY(i, d) - .25; if (avoid.some(v => Math.hypot(v.x - P.x, v.z - P.z) < 3.5)) continue; if (G.gate && Math.abs(i - G.gate.i) < 4) continue;
      const z = .7 + rnd() * rnd() * 3.2 * (Math.abs(d) / s.w); qt.setFromEuler(new T.Euler((rnd() - .5) * .3, rnd() * 6.3, (rnd() - .5) * .3)); sc.set(z * (.8 + rnd() * .5), z * (.6 + rnd() * .6), z * (.8 + rnd() * .5)); m4.compose(P, qt, sc); im.setMatrixAt(n++, m4); }
    im.count = n; im.castShadow = im.receiveShadow = !lite; scene.add(im); });
  // pedras do chão: pedrinhas no caminho todo + pedras médias no meio (com colisão)
  const nP = lite ? 260 : 600, perP = Math.ceil(nP / meshes.length), nM = lite ? 40 : 60, perM = Math.ceil(nM / meshes.length); G.cols = G.cols || [];
  meshes.forEach(({ g, m }, j) => { const im = new T.InstancedMesh(g, m, perP + perM); let n = 0;
    for (let k = 0; k < perP; k++) { const u = .005 + rnd() * .985, i = Math.round(u * (C.N - 1)), s = C.S[i], d = (rnd() * 2 - 1) * s.w * .75, P = s.p.clone().addScaledVector(s.r, d); P.y = C.groundY(i, d) - .06;
      const z = .12 + rnd() * rnd() * .45; qt.setFromEuler(new T.Euler(rnd() * .6, rnd() * 6.3, rnd() * .6)); sc.set(z * (.8 + rnd() * .6), z * (.4 + rnd() * .4), z * (.8 + rnd() * .6)); m4.compose(P, qt, sc); im.setMatrixAt(n++, m4); }
    for (let k = 0, t = 0; k < perM && t < perM * 6; t++) { const u = .05 + rnd() * .9, i = Math.round(u * (C.N - 1)), s = C.S[i], d = (rnd() * 2 - 1) * s.w * .55, P = s.p.clone().addScaledVector(s.r, d);
      if (avoid.some(v => Math.hypot(v.x - P.x, v.z - P.z) < 5)) continue; if (G.gate && Math.abs(i - G.gate.i) < 8) continue; if (u > .8 && u < .93) continue; if (G.lake && Math.hypot(G.lake.position.x - P.x, G.lake.position.z - P.z) < s.w * .8) continue;
      P.y = C.groundY(i, d) - .15; const z = .9 + rnd() * 1.1, h = z * (.5 + rnd() * .5); qt.setFromEuler(new T.Euler((rnd() - .5) * .2, rnd() * 6.3, (rnd() - .5) * .2)); sc.set(z, h, z); m4.compose(P, qt, sc); im.setMatrixAt(n++, m4); k++;
      G.cols.push({ x: P.x, z: P.z, r: z * .42, top: P.y + h * .9 }); }
    im.count = n; im.castShadow = im.receiveShadow = !lite; scene.add(im); }); }
function rockPush(p, rad, footY) { if (!G.cols) return; for (const c of G.cols) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + rad; if (d < m && d > 1e-4 && footY < c.top) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } } }
function crystalModel(G, root) { const { C, scene } = G; let base = null; root.traverse(o => { if (o.isMesh && !base) base = o; }); if (!base) return;
  const g = base.geometry.clone(); root.updateMatrixWorld(true); g.applyMatrix4(base.matrixWorld); g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(new V3()), sz = b.getSize(new V3()); g.translate(-c.x, -b.min.y, -c.z); g.scale(1 / sz.y, 1 / sz.y, 1 / sz.y); if (!g.attributes.normal) g.computeVertexNormals();
  const m0 = base.material; const mk = () => { const m = m0.clone(); m.emissive = new T.Color('#000000'); m.emissiveIntensity = 1; m.color = new T.Color('#6a6e88'); return m; };
  // os 5 cristais da missão viram o modelo
  G.qc.forEach(q => { const m = mk(), mesh = new T.Mesh(g, m); mesh.scale.setScalar(3.4); mesh.castShadow = G.q !== 'low'; q.g.add(mesh); q.c.visible = false; q.m = m; if (q.on) lit(q); });
  // cristais saindo das paredes (cachos de 2 a 3), com cores e brilho
  { const lite = G.q === 'low', cols = ['#5fe3ff', '#b47cff', '#ff7ad9', '#7fffd0'], per = lite ? 26 : 60, up = new V3(0, 1, 0), m4 = new T.Matrix4(), qt = new T.Quaternion(), q2 = new T.Quaternion(), sc = new V3();
    cols.forEach((col, ci) => { const m = m0.clone(); m.emissive = new T.Color(col); m.emissiveIntensity = 1.5; m.color = new T.Color(col).multiplyScalar(.6); m.roughness = .25; const im = new T.InstancedMesh(g, m, per * 3); let n = 0;
      for (let k = 0; k < per; k++) { const i = Math.floor(((k + ci / cols.length) / per) * (C.N - 6)) + 3 + Math.floor(Math.random() * 4), f = Math.random() < .5 ? .08 + Math.random() * .32 : .6 + Math.random() * .32, w = C.wallPt(i, f);
        const cl = 1 + Math.floor(Math.random() * 3); for (let c = 0; c < cl; c++) { const tilt = new T.Euler((Math.random() - .5) * .9, Math.random() * 6.3, (Math.random() - .5) * .9); qt.setFromUnitVectors(up, w.n); q2.setFromEuler(tilt); qt.multiply(q2);
          const z = (c ? 1.2 : 2) + Math.random() * 1.8, P = w.P.clone().addScaledVector(w.n, -.35 * z).add(new V3((Math.random() - .5) * .8, (Math.random() - .5) * .8, (Math.random() - .5) * .8)); sc.set(z * .7, z * (1.1 + Math.random() * .8), z * .7); m4.compose(P, qt, sc); im.setMatrixAt(n++, m4); } }
      im.count = n; scene.add(im); G.crys.push(m); });
    // algumas luzes coloridas perto dos cristais (só em Normal/Alta)
    if (!lite) for (let k = 0; k < 6; k++) { const i = Math.round((k + .3) / 6 * (C.N - 1)), w = C.wallPt(i, k % 2 ? .25 : .75), L = new T.PointLight(cols[k % 4], 1.4, 14, 1.8); L.position.copy(w.P).addScaledVector(w.n, 1.5); scene.add(L); } }
  // cristais gigantes em volta da arena do chefão e da entrada
  const pos = [[.8, -.8], [.83, .85], [.88, -.9], [.91, .85], [.86, .95], [.06, .8], [.42, -.8]]; pos.forEach(([u, k], j) => { const i = Math.round(u * (C.N - 1)), s = C.S[i], m = m0.clone(), col = ['#b47cff', '#5fe3ff', '#ff7ad9'][j % 3];
    m.emissive = new T.Color(col); m.emissiveIntensity = .9; m.color = new T.Color(col).multiplyScalar(.4); const mesh = new T.Mesh(g, m), d = k * s.w * .85; mesh.position.copy(place(C, u, d)).setY(C.groundY(i, d) - .4); mesh.scale.setScalar(5 + (j % 3) * 1.5); mesh.rotation.set((Math.random() - .5) * .4, Math.random() * 6, -Math.sign(k) * .25); scene.add(mesh); G.crys.push(m); }); }
function lit(c) { c.m.color.set('#bff8ff'); c.m.emissive.set('#5fe3ff'); c.m.emissiveIntensity = 1.6; }

/* ================= o Lume ================= */
function buildLume() { const g = new T.Group(), gold = new T.MeshStandardMaterial({ color: '#e0c27a', metalness: .85, roughness: .3 });
  const ring = new T.Mesh(new T.TorusGeometry(.18, .035, 8, 20), gold); ring.position.y = 1.02; g.add(ring);
  const top = new T.Mesh(new T.CylinderGeometry(.22, .38, .14, 12), gold); top.position.y = .82; g.add(top);
  const base = new T.Mesh(new T.CylinderGeometry(.4, .34, .1, 12), gold); base.position.y = -.42; g.add(base);
  for (let k = 0; k < 4; k++) { const b = new T.Mesh(new T.CylinderGeometry(.025, .025, 1.2, 6), gold), a = k * Math.PI / 2 + Math.PI / 4; b.position.set(Math.cos(a) * .34, .2, Math.sin(a) * .34); g.add(b); }
  const glass = new T.Mesh(new T.CylinderGeometry(.33, .33, 1.18, 16, 1, true), new T.MeshStandardMaterial({ color: '#bfefff', transparent: true, opacity: .14, roughness: .05, side: T.DoubleSide, depthWrite: false })); glass.position.y = .2; g.add(glass);
  const fl = new T.Group(); const shp = []; for (let i = 0; i <= 12; i++) { const v = i / 12; shp.push(new T.Vector2(Math.sin(Math.PI * Math.pow(v, .8)) * .24 * (1 - v * .35), v * .78)); }
  const flame = new T.Mesh(new T.LatheGeometry(shp, 18), new T.MeshBasicMaterial({ color: '#9ff3ff' })); flame.position.y = -.3; fl.add(flame);
  const core = new T.Mesh(new T.SphereGeometry(.12, 12, 10), new T.MeshBasicMaterial({ color: '#ffffff' })); core.position.y = -.12; fl.add(core);
  const eyeM = new T.MeshBasicMaterial({ color: '#0e2a4a' }); for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.035, 8, 6), eyeM); e.scale.set(1, 1.4, .6); e.position.set(s * .075, -.08, .2); fl.add(e); }
  g.add(fl); const halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex('120,230,255'), color: '#7ff0ff', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); halo.scale.set(3.2, 3.2, 1); halo.position.y = .05; g.add(halo);
  const L = new T.PointLight('#8ff0ff', 2.6, 18, 1.6); L.position.y = .1; g.add(L);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return { g, fl, flame, halo, L }; }

/* ================= inimigos: sombras ================= */
const shadowGeo = (() => { const g = new T.IcosahedronGeometry(.8, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new V3().fromBufferAttribute(p, i), k = 1 + .18 * noise(v.x * 4, v.y * 4 + v.z * 3); p.setXYZ(i, v.x * k, v.y * k * 1.1, v.z * k); } g.computeVertexNormals(); return g; })();
function makeShadow(scale = 1) { const g = new T.Group(), body = new T.Mesh(shadowGeo, new T.MeshStandardMaterial({ color: '#0a0612', roughness: .6, metalness: .2, emissive: '#1a0020', emissiveIntensity: .5 })); g.add(body);
  const eM = new T.MeshBasicMaterial({ color: '#ff3355' }); for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.11, 8, 6), eM); e.scale.set(1.4, .7, .6); e.position.set(s * .26, .18, .68); g.add(e); }
  const gl = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,40,80'), color: '#ff2050', transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .55 })); gl.scale.set(2.2, 1.2, 1); gl.position.set(0, .18, .7); g.add(gl);
  g.scale.setScalar(scale); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return { g, body }; }

/* ================= NPCs ================= */
function makeVovo() { const g = new T.Group(); const stem = new T.Mesh(new T.CylinderGeometry(.55, .75, 2, 14), new T.MeshStandardMaterial({ color: '#efe3c8', roughness: .8 })); stem.position.y = 1; g.add(stem);
  const cap = new T.Mesh(new T.SphereGeometry(1.6, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: '#ff8ad0', emissive: '#c0408a', emissiveIntensity: .7, roughness: .5 })); cap.scale.y = .6; cap.position.y = 2; g.add(cap);
  const dotM = new T.MeshBasicMaterial({ color: '#fff3fb' }); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28, d = new T.Mesh(new T.SphereGeometry(.16, 8, 6), dotM); d.position.set(Math.cos(a) * 1.05, 2.55, Math.sin(a) * 1.05); g.add(d); }
  const eM = new T.MeshBasicMaterial({ color: '#2a1a10' }); for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.09, 8, 6), eM); e.scale.y = .5; e.position.set(s * .22, 1.45, .62); g.add(e); }
  const glasses = new T.Mesh(new T.TorusGeometry(.14, .02, 6, 16), new T.MeshStandardMaterial({ color: '#c8a050', metalness: .8 })); for (const s of [-1, 1]) { const q = glasses.clone(); q.position.set(s * .22, 1.45, .66); g.add(q); }
  const L = new T.PointLight('#ff9ad8', 1.6, 10); L.position.y = 2.6; g.add(L); return g; }
function makeTatu() { const g = new T.Group(), shell = new T.Mesh(new T.SphereGeometry(.9, 18, 12), new T.MeshStandardMaterial({ color: '#9a7a5a', roughness: .7 })); shell.scale.set(1.3, .85, 1); shell.position.y = .8; g.add(shell);
  for (let k = 0; k < 5; k++) { const b = new T.Mesh(new T.TorusGeometry(.78, .05, 6, 24, Math.PI), new T.MeshStandardMaterial({ color: '#6a5038' })); b.rotation.y = Math.PI / 2; b.position.set(-.7 + k * .35, .8, 0); b.scale.set(1, 1, .9); g.add(b); }
  const head = new T.Mesh(new T.ConeGeometry(.32, .8, 12), new T.MeshStandardMaterial({ color: '#b8956a' })); head.rotation.z = -Math.PI / 2; head.position.set(1.4, .7, 0); g.add(head);
  const hat = new T.Mesh(new T.CylinderGeometry(.3, .34, .22, 12), new T.MeshStandardMaterial({ color: '#f2c200' })); hat.position.set(1.1, 1.05, 0); g.add(hat); const lamp = new T.Mesh(new T.SphereGeometry(.09, 8, 6), new T.MeshBasicMaterial({ color: '#fff6c8' })); lamp.position.set(1.3, 1.08, 0); g.add(lamp);
  const L = new T.PointLight('#ffe39a', 1.4, 9); L.position.set(1.4, 1.2, 0); g.add(L); g.rotation.y = -Math.PI / 2; return g; }

/* ================= iniciar ================= */
function start(dif) {
  if (G) return; sfxInit(); try { if (SFX.c.state === 'suspended') SFX.c.resume(); } catch (e) { }
  let save = {}; try { save = JSON.parse(localStorage.getItem('lume') || '{}'); } catch (e) { }
  const q = save.q || (matchMedia('(pointer: coarse)').matches ? 'mid' : 'high'), D = DIFF[dif] || DIFF.normal;
  const ui = buildUI(), cv = ui.querySelector('canvas');
  const renderer = new T.WebGLRenderer({ canvas: cv, antialias: q !== 'low', powerPreference: 'high-performance' });
  const pr = q === 'low' ? 1 : q === 'mid' ? Math.min(1.5, devicePixelRatio) : q === '4k' ? Math.max(devicePixelRatio, 3840 / innerWidth) : Math.min(2, devicePixelRatio);
  renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = q === 'high' || q === '4k'; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(); scene.background = new T.Color('#05040f'); scene.fog = new T.FogExp2('#0a0820', q === 'low' ? .03 : .022);
  scene.add(new T.HemisphereLight('#5a66d8', '#2a1838', .4));
  const camera = new T.PerspectiveCamera(62, innerWidth / innerHeight, .1, 400);
  const C = buildCave(q); scene.add(C.mesh);
  G = { ui, renderer, scene, camera, C, q, D, dif, crys: [], t: 0, dead: false, paused: false, done: false, quest: 0, lit: 0, bossOn: false, bossDead: false, enemies: [], orbs: [], shots: [], fx: [], npcs: [], cps: [], qc: [], cp: 0, dlg: null, keys: {}, input: { mx: 0, my: 0, fly: false, atk: false }, cam: { yaw: 0, pitch: .32, dist: 7, drag: 0, p: new V3() }, save };
  decorate(G);
  // bloom (brilho) em Normal/Alta
  if (q !== 'low' && T.EffectComposer && T.UnrealBloomPass) { try { const cmp = new T.EffectComposer(renderer); cmp.addPass(new T.RenderPass(scene, camera)); const bl = new T.UnrealBloomPass(new T.Vector2(innerWidth / 2, innerHeight / 2), .55, .5, .82); cmp.addPass(bl);
      if (T.ShaderPass) cmp.addPass(new T.ShaderPass({ uniforms: { tDiffuse: { value: null }, ex: { value: renderer.toneMappingExposure } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'uniform sampler2D tDiffuse;uniform float ex;varying vec2 vUv;void main(){vec3 c=texture2D(tDiffuse,vUv).rgb*ex;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);vec2 v=vUv-.5;c*=1.-dot(v,v)*.9;gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}' }));
      G.cmp = cmp; } catch (e) { G.cmp = null; } }
  // jogador
  const lume = buildLume(); scene.add(lume.g); const P = G.pl = { p: place(C, .02, 0, 1.6), v: new V3(), hp: 100 * D.hp, max: 100 * D.hp, en: 100, gnd: false, li: 0, atkCd: 0, inv: 0, face: 0, lume, coyote: 0 };
  P.li = locate(C, P.p).i; G.cam.yaw = Math.atan2(-C.S[P.li].t.x, -C.S[P.li].t.z);
  // fogueiras (checkpoints)
  [.02, .34, .69].forEach((u, k) => { const p = place(C, u, k ? (k % 2 ? 4 : -4) : 3.5), g = new T.Group(); const st = new T.Mesh(new T.CylinderGeometry(.5, .7, .5, 10), new T.MeshStandardMaterial({ color: '#4a4060', roughness: .9 })); st.position.y = .25; g.add(st);
    const f = new T.Sprite(new T.SpriteMaterial({ map: glowTex('120,220,255'), color: '#6fdcff', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); f.scale.set(1.8, 2.4, 1); f.position.y = 1.2; g.add(f); const L = new T.PointLight('#6fdcff', k === 0 ? 1.6 : .3, 12); L.position.y = 1.4; g.add(L);
    g.position.copy(p); scene.add(g); G.cps.push({ p, g, f, L, on: k === 0, u }); });
  // cristais da missão (apagados)
  [[.17, -1, 0], [.27, 1, 5.5], [.47, -1, 0], [.56, 1, 6], [.64, -1, 0]].forEach(([u, sd, up]) => { const i = Math.round(u * (C.N - 1)), s = C.S[i], d = sd * s.w * .5; if (up) up = Math.max(3.2, Math.min(up, C.ceilY(i, d) - C.groundY(i, d) - 3.2)); const p = place(C, u, d, up), g = new T.Group();
    if (up) { const led = new T.Mesh(new T.CylinderGeometry(1.6, 1, up, 8), new T.MeshStandardMaterial({ color: '#2c2a52', roughness: .95 })); led.position.y = -up / 2; g.add(led); }
    const m = new T.MeshStandardMaterial({ color: '#555a70', emissive: '#000000', roughness: .3, metalness: .2 }), c = new T.Mesh(new T.OctahedronGeometry(1, 0), m); c.scale.set(.7, 1.8, .7); c.position.y = 1.6; g.add(c);
    const L = new T.PointLight('#5fe3ff', 0, 16); L.position.y = 2; g.add(L); g.position.copy(p); scene.add(g); G.qc.push({ p: p.clone().setY(p.y + 1.6), g, c, m, L, on: false }); });
  // portão de pedra com runas
  { const u = .745, i = Math.round(u * (C.N - 1)), s = C.S[i], g = new T.Group(), w = s.w * 2.2, h = s.H + 2; const wall = new T.Mesh(new T.BoxGeometry(w, h, 1.6), new T.MeshStandardMaterial({ color: '#2a2648', roughness: .9 })); wall.position.y = h / 2 - 1; g.add(wall);
    const runes = []; for (let k = 0; k < 5; k++) { const r = new T.Mesh(new T.RingGeometry(.35, .55, 20), new T.MeshBasicMaterial({ color: '#2a3060', side: T.DoubleSide })); r.position.set((k - 2) * 1.5, 3.2, .85); g.add(r); runes.push(r); }
    g.position.copy(place(C, u, 0)); g.lookAt(g.position.clone().add(s.t)); scene.add(g); G.gate = { g, i, runes, open: 0, y0: g.position.y, h }; }
  // NPCs
  { const v = makeVovo(), p = place(C, .045, -4.5); v.position.copy(p); v.lookAt(place(C, .03, 0)); scene.add(v); G.npcs.push({ id: 'vovo', n: 'Vovó Cogumelo', g: v, p, r: 3.6 }); }
  { const t = makeTatu(), p = place(C, .715, 4.2); t.position.copy(p); t.lookAt(place(C, .7, 0)); t.rotateY(-Math.PI / 2); scene.add(t); G.npcs.push({ id: 'tito', n: 'Tito, o tatu mineiro', g: t, p, r: 3.4 }); }
  // inimigos ao longo da caverna
  [.1, .14, .21, .24, .31, .38, .43, .5, .53, .59, .62, .67].forEach((u, k) => spawnShadow(u, (k % 3 - 1) * 3));
  // chefão
  { const sh = makeShadow(3.4), crown = new T.Group(); for (let k = 0; k < 7; k++) { const c = new T.Mesh(new T.ConeGeometry(.12, .7, 5), new T.MeshStandardMaterial({ color: '#3a0a2a', emissive: '#ff2060', emissiveIntensity: .8 })), a = k / 7 * 6.28; c.position.set(Math.cos(a) * .45, .85, Math.sin(a) * .45); crown.add(c); } sh.g.add(crown);
    sh.g.position.copy(place(C, .87, 0, 4)); sh.g.visible = false; scene.add(sh.g); G.boss = { ...sh, hp: 34 * D.ehp, max: 34 * D.ehp, st: 'idle', t: 0, slamT: 4, shotT: 6, half: false, li: Math.round(.87 * (C.N - 1)), vy: 0, base: 0 }; }
  loadModels(G);
  // controles
  bindInput(); questText(); resize(); addEventListener('resize', resize);
  setTimeout(() => talk('vovo'), 1400); ui.querySelector('.keys').hidden = matchMedia('(pointer: coarse)').matches; if (!ui.querySelector('.keys').hidden) setTimeout(() => ui.querySelector('.keys').hidden = true, 12000);
  G.last = performance.now(); requestAnimationFrame(loop);
}
function spawnShadow(u, d, near) { const { C, D, scene } = G, s = makeShadow(.9 + Math.random() * .4), p = near ? near.clone() : place(C, u, d, 1.4); s.g.position.copy(p); scene.add(s.g); G.enemies.push({ ...s, p: s.g.position, home: p.clone(), hp: 3 * D.ehp, st: 'idle', t: Math.random() * 3, cd: 0, li: locate(C, p).i, hurt: 0, wob: Math.random() * 6 }); }
function resize() { if (!G) return; G.camera.aspect = innerWidth / innerHeight; G.camera.updateProjectionMatrix(); G.renderer.setSize(innerWidth, innerHeight); if (G.cmp) G.cmp.setSize(innerWidth, innerHeight); }

/* ================= entrada: teclado, mouse e toque ================= */
function bindInput() { const ui = G.ui, I = G.input, K = G.keys;
  G.onKey = e => { const dn = e.type === 'keydown'; K[e.code] = dn; if (dn && (e.code === 'KeyJ' || e.code === 'KeyF')) attack(); if (dn && e.code === 'KeyE') { if (G.dlg) nextLine(); else talkNear(); } if (dn && e.code === 'Escape') pause(!G.paused); if (dn && e.code === 'Space' && G.dlg) nextLine(); if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); };
  addEventListener('keydown', G.onKey); addEventListener('keyup', G.onKey);
  const joy = ui.querySelector('.joy'), knob = joy.firstChild; let jid = null, j0 = null, cid = null, c0 = null;
  const btn = (sel, dn, up) => { const b = ui.querySelector(sel); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('on'); dn(); try { b.setPointerCapture(e.pointerId); } catch (x) { } }); const u = e => { b.classList.remove('on'); up && up(); }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); };
  btn('.bFly', () => { I.fly = true; }, () => { I.fly = false; }); btn('.bAtk', () => attack()); btn('.bTalk', () => { if (G.dlg) nextLine(); else talkNear(); });
  ui.querySelector('.pause').onclick = () => pause(true);
  const cv = ui.querySelector('canvas');
  cv.addEventListener('pointerdown', e => { sfxInit(); if (G.dlg) { nextLine(); return; } if (e.pointerType === 'mouse' && e.button === 0 && !e.shiftKey) { c0 = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: 0, mouse: true }; cid = e.pointerId; return; }
    if (e.clientX < innerWidth * .45 && jid == null) { jid = e.pointerId; j0 = { x: e.clientX, y: e.clientY }; joy.style.display = 'block'; joy.style.left = (e.clientX - 60) + 'px'; joy.style.top = (e.clientY - 60) + 'px'; knob.style.transform = ''; }
    else if (cid == null) { cid = e.pointerId; c0 = { x: e.clientX, y: e.clientY, moved: 0 }; } try { cv.setPointerCapture(e.pointerId); } catch (x) { } });
  cv.addEventListener('pointermove', e => { if (e.pointerId === jid) { let dx = e.clientX - j0.x, dy = e.clientY - j0.y; const l = Math.hypot(dx, dy), m = 50; if (l > m) { dx *= m / l; dy *= m / l; } knob.style.transform = `translate(${dx}px,${dy}px)`; I.mx = dx / m; I.my = dy / m; }
    else if (e.pointerId === cid) { const dx = e.clientX - c0.x, dy = e.clientY - c0.y; c0.moved += Math.abs(dx) + Math.abs(dy); G.cam.yaw -= dx * .006; G.cam.pitch = clamp(G.cam.pitch + dy * .004, -.15, 1.1); c0.x = e.clientX; c0.y = e.clientY; G.cam.drag = 1.5; } });
  const end = e => { if (e.pointerId === jid) { jid = null; I.mx = I.my = 0; joy.style.display = 'none'; } if (e.pointerId === cid) { if (c0 && c0.mouse && c0.moved < 6) attack(); cid = null; } };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
}

/* ================= diálogos e missão ================= */
const TALK = {
  vovo0: ['Oh! Uma luz! Faz tanto tempo que não vejo uma luz por aqui...', 'Eu sou a Vovó Cogumelo. A escuridão apagou os grandes cristais desta caverna.', 'Acenda os cinco cristais apagados, pequena chama. Encoste neles e solte a sua luz.', 'Alguns ficam no alto. Segure o botão de voar para subir!', 'E cuidado com as sombras. A sua luz machuca elas.'],
  vovo1: ['Os cristais apagados ficam pela caverna. Ainda faltam alguns!', 'Quando acender todos, o portão de pedra no fundo vai se abrir.'],
  vovo2: ['A caverna inteira está brilhando de novo! Obrigada, Lume!'],
  tito0: ['Opa! Tito, tatu mineiro, a seu dispor.', 'Esse portão só abre com os cinco cristais acesos.', 'E dizem que do outro lado mora o Rei das Sombras... Quando ele pular, voe! A onda dele só pega quem está no chão.'],
  tito1: ['O portão abriu! Vai lá, pequena chama. Eu fico aqui torcendo... de longe.'],
  tito2: ['Você venceu o Rei das Sombras! Siga a luz no fim do túnel, lá fora é a floresta.'] };
function talk(id) { const n = G.npcs.find(z => z.id === id); if (!n) return; let key;
  if (id === 'vovo') { key = G.quest === 0 ? 'vovo0' : G.lit >= 5 ? 'vovo2' : 'vovo1'; if (G.quest === 0) G.quest = 1; }
  else key = G.bossDead ? 'tito2' : G.lit >= 5 ? 'tito1' : 'tito0';
  G.dlg = { n: n.n, lines: TALK[key], i: 0 }; showLine(); questText(); }
function talkNear() { const n = G.npcs.find(z => z.p.distanceTo(G.pl.p) < z.r + 1); if (n) talk(n.id); }
function showLine() { const d = G.ui.querySelector('.dlg'), L = G.dlg; d.hidden = false; d.innerHTML = '<b></b><span></span><small>Toque para continuar</small>'; d.firstChild.textContent = L.n; d.children[1].textContent = L.lines[L.i]; voice(L.lines[L.i]); tone(700, 760, .08, .06, 'triangle'); }
function nextLine() { const L = G.dlg; if (!L) return; L.i++; if (L.i >= L.lines.length) { G.dlg = null; G.ui.querySelector('.dlg').hidden = true; try { speechSynthesis.cancel(); } catch (e) { } return; } showLine(); }
function questText() { const el = G.ui.querySelector('.quest'); let t, s = 'Caverna de Cristal';
  if (G.bossDead) t = G.exit.open ? 'Siga a luz até a saída' : 'Pegue o fragmento de luz'; else if (G.lit >= 5) t = 'Atravesse o portão e enfrente o Rei das Sombras'; else if (G.quest === 0) t = 'Fale com a Vovó Cogumelo'; else t = 'Acenda os cristais apagados: ' + G.lit + '/5';
  el.innerHTML = '<small></small><span></span>'; el.firstChild.textContent = s.toUpperCase(); el.children[1].textContent = t; }
function msg(big, small = '', ms = 2200) { const m = G.ui.querySelector('.msg'); m.innerHTML = '<span></span><small></small>'; m.firstChild.textContent = big; m.children[1].textContent = small; m.style.opacity = 1; clearTimeout(G.msgT); G.msgT = setTimeout(() => m.style.opacity = 0, ms); }

/* ================= ataque de luz ================= */
function attack() { const P = G.pl; if (!P || G.dead || G.paused || G.dlg || P.atkCd > 0) return; P.atkCd = .55; sPulse(); vib(20);
  const ring = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({ color: '#9ff3ff', transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false })); ring.position.copy(P.p); G.scene.add(ring); G.fx.push({ m: ring, t: 0, T: .35, r: 5.5 });
  const R = 5.5; for (const e of G.enemies) { if (e.dead) continue; const d = e.p.distanceTo(P.p); if (d < R) hitEnemy(e, 1, P.p); }
  const B = G.boss; if (G.bossOn && !G.bossDead && B.g.position.distanceTo(P.p) < R + 2.6) { B.hp -= 1; B.hurt = .15; tone(200, 120, .2, .2, 'square'); if (!B.half && B.hp < B.max / 2) { B.half = true; msg('O Rei está furioso!', 'Mais sombras apareceram', 1800); spawnShadow(0, 0, B.g.position.clone().addScaledVector(G.C.S[B.li].r, 5)); spawnShadow(0, 0, B.g.position.clone().addScaledVector(G.C.S[B.li].r, -5)); } if (B.hp <= 0) bossDie(); }
  for (const c of G.qc) if (!c.on && c.p.distanceTo(P.p) < 4) lightCrystal(c); }
function hitEnemy(e, dmg, from) { e.hp -= dmg; e.hurt = .18; const k = e.p.clone().sub(from).setY(0).normalize().multiplyScalar(6); e.kb = k; tone(240, 140, .12, .15, 'square'); if (e.hp <= 0) killEnemy(e); }
function killEnemy(e) { e.dead = true; sKill(); burst(e.p, '#ff6a8a', 26); G.scene.remove(e.g); const o = new T.Sprite(new T.SpriteMaterial({ map: glowTex('180,255,240'), color: '#aaffee', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); o.scale.set(1.1, 1.1, 1); o.position.copy(e.p); G.scene.add(o); G.orbs.push({ m: o, p: o.position, t: 0, heal: 12 }); }
function lightCrystal(c) { c.on = true; G.lit++; lit(c); c.L.intensity = 2.5; sChime(G.lit); burst(c.p, '#9ff3ff', 40); vib(40);
  G.gate.runes[G.lit - 1].material.color.set('#7ff0ff'); if (G.quest === 0) G.quest = 1;
  if (G.lit >= 5) { msg('O portão se abriu!', 'Siga até o fundo da caverna', 2600); G.gate.opening = true; noiseHit(1.6, 200, .6); } else msg('Cristal aceso! ' + G.lit + '/5', '', 1500); questText(); }
function burst(p, col, n) { const g = new T.BufferGeometry(), pos = new Float32Array(n * 3), vel = []; for (let k = 0; k < n; k++) { pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z; vel.push(new V3(Math.random() - .5, Math.random() * .9, Math.random() - .5).normalize().multiplyScalar(3 + Math.random() * 5)); }
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); const m = new T.Points(g, new T.PointsMaterial({ size: .5, map: glowTex(), color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); G.scene.add(m); G.fx.push({ m, t: 0, T: 1, vel, pts: true }); }
const vib = ms => { try { let s = {}; try { s = JSON.parse(localStorage.getItem('lume') || '{}'); } catch (e) { } if (s.vib !== '0' && navigator.vibrate) navigator.vibrate(ms); } catch (e) { } };

/* ================= dano, apagar e voltar ================= */
function hurt(n, from) { const P = G.pl; if (P.inv > 0 || G.dead) return; P.hp -= n * G.D.dmg; P.inv = 1; sHurt(); vib(80); if (from) { const k = P.p.clone().sub(from).setY(0).normalize().multiplyScalar(9); P.v.x = k.x; P.v.z = k.z; P.v.y = 4; } G.shake = .35; if (P.hp <= 0) die(); }
function die() { G.dead = true; P0().hp = 0; msg('Sua luz se apagou...', G.D.back === 'perto' ? 'Voltando perto de onde caiu' : 'Voltando para a última fogueira', 2400); const f = G.ui.querySelector('.fade'); f.style.opacity = .85;
  setTimeout(() => { const P = P0(); let p; if (G.D.back === 'perto') { const i = Math.max(2, P.li - 18); p = place(G.C, i / (G.C.N - 1), 0, 1.6); if (G.gate && !G.gate.open && i >= G.gate.i - 3) p = place(G.C, (G.gate.i - 6) / (G.C.N - 1), 0, 1.6); if (G.bossOn && !G.bossDead) p = place(G.C, (G.gate.i + 8) / (G.C.N - 1), 0, 1.6); } else { const c = G.cps[G.cp]; p = c.p.clone().add(new V3(0, 1.6, 0)); if (G.bossOn && !G.bossDead) { G.bossOn = false; G.boss.g.visible = false; G.ui.querySelector('.boss').hidden = true; G.boss.hp = G.boss.max; G.boss.half = false; } }
    P.p.copy(p); P.v.set(0, 0, 0); P.hp = P.max; P.en = 100; P.li = locate(G.C, P.p).i; G.dead = false; f.style.opacity = 0; }, 2200); }
const P0 = () => G.pl;
function bossDie() { const B = G.boss; G.bossDead = true; sBoom(); burst(B.g.position, '#ffffff', 80); burst(B.g.position, '#ff6a8a', 50); B.g.visible = false; G.ui.querySelector('.boss').hidden = true; msg('Rei das Sombras derrotado!', 'Pegue o fragmento de luz', 3000);
  G.enemies.forEach(e => { if (!e.dead) killEnemy(e); }); const f = new T.Mesh(new T.OctahedronGeometry(.6, 0), new T.MeshBasicMaterial({ color: '#fff6c8' })); f.position.copy(B.g.position).setY(G.C.groundY(B.li, 0) + 1.8); G.scene.add(f); const L = new T.PointLight('#fff1c0', 3, 20); f.add(L); G.frag = f; questText(); }
function regionDone() { if (G.done) return; G.done = true; sChime(0); setTimeout(() => sChime(7), 400); let s = {}; try { s = JSON.parse(localStorage.getItem('lume') || '{}'); } catch (e) { } s.cave = 1; try { localStorage.setItem('lume', JSON.stringify(s)); } catch (e) { }
  panel('Caverna de Cristal concluída!', 'Você acendeu a caverna e derrotou o Rei das Sombras. A próxima região, a Floresta, está chegando!', [['Voltar ao menu', quit, 1], ['Jogar de novo', () => { quit(); setTimeout(() => start(G0dif), 50); }]]); }
let G0dif = 'normal';
function panel(h, p, btns) { const el = G.ui.querySelector('.panel'); el.hidden = false; el.innerHTML = '<div><h2></h2><p></p></div>'; el.querySelector('h2').textContent = h; el.querySelector('p').textContent = p; btns.forEach(([t, f, main]) => { const b = document.createElement('button'); b.textContent = t; if (main) b.className = 'main'; b.onclick = f; el.firstChild.appendChild(b); }); }
function pause(on) { if (!G || G.done) return; G.paused = on; const el = G.ui.querySelector('.panel'); if (!on) { el.hidden = true; G.last = performance.now(); return; } panel('Pausado', 'Dificuldade: ' + G.D.n, [['Continuar', () => pause(false), 1], ['Menu principal', quit]]); }
function quit() { if (!G) return; G.stop = true; removeEventListener('keydown', G.onKey); removeEventListener('keyup', G.onKey); removeEventListener('resize', resize); try { speechSynthesis.cancel(); } catch (e) { } G.renderer.dispose(); G.ui.remove(); G = null; if (window.LUME_MENU) LUME_MENU.show(); }

/* ================= laço principal ================= */
function loop(now) { if (!G || G.stop) return; requestAnimationFrame(loop); const dt = Math.min(.05, (now - G.last) / 1000); G.last = now; if (G.paused) return; G.t += dt; update(dt); (G.cmp || G.renderer).render(G.scene, G.camera); }
function update(dt) { const { C, pl: P, cam, input: I, keys: K } = G, t = G.t;
  // entrada
  let mx = I.mx + ((K.KeyD || K.ArrowRight) ? 1 : 0) - ((K.KeyA || K.ArrowLeft) ? 1 : 0), my = I.my + ((K.KeyS || K.ArrowDown) ? 1 : 0) - ((K.KeyW || K.ArrowUp) ? 1 : 0); const fly = I.fly || K.Space; const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
  if (G.dlg || G.dead) { mx = my = 0; }
  // movimento relativo à câmera
  const fw = new V3(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)), rt = new V3(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)), want = new V3().addScaledVector(fw, -my).addScaledVector(rt, mx), spd = 7.5;
  const acc = P.gnd ? 14 : 7; P.v.x = lerp(P.v.x, want.x * spd, Math.min(1, acc * dt)); P.v.z = lerp(P.v.z, want.z * spd, Math.min(1, acc * dt));
  if (want.lengthSq() > .01) P.face = Math.atan2(want.x, want.z);
  // pulo e voo
  const gy = C.groundY(P.li, locate(C, P.p, P.li).d) + 1.05;
  if (fly && !G.dlg && !G.dead) { if (P.gnd || P.coyote > 0) { P.v.y = 8.5; P.gnd = false; P.coyote = 0; sJump(); P.flyHold = .25; } else if (P.flyHold > 0) P.flyHold -= dt; else if (P.en > 0) { P.v.y = lerp(P.v.y, 4.2, Math.min(1, 6 * dt)); P.en = Math.max(0, P.en - 26 * dt); } else P.v.y = Math.max(P.v.y, -2.2); }
  else P.flyHold = 0;
  P.v.y -= (fly && P.v.y < 0 ? 9 : 22) * dt; P.p.addScaledVector(P.v, dt);
  rockPush(P.p, .4, P.p.y - 1.05); const lo = confine(C, P.p, .4, P.li); P.li = lo.i; const g2 = C.groundY(lo.i, lo.d) + 1.05, cy = C.ceilY(lo.i, lo.d) - .6;
  if (P.p.y <= g2) { P.p.y = g2; if (P.v.y < -10) G.shake = .15; P.v.y = Math.max(0, P.v.y); P.gnd = true; P.coyote = .12; P.en = Math.min(100, P.en + 35 * dt); } else { P.gnd = false; P.coyote -= dt; } if (P.p.y > cy) { P.p.y = cy; P.v.y = Math.min(0, P.v.y); }
  // portão
  const gt = G.gate; if (gt.opening && gt.open < 1) { gt.open = Math.min(1, gt.open + dt * .35); gt.g.position.y = gt.y0 - gt.open * (gt.h + .5); G.shake = Math.max(G.shake || 0, .08); if (gt.open >= 1) { gt.g.visible = false; } }
  if (gt.open < .8 && P.li >= gt.i - 3) { const s = C.S[gt.i - 3]; P.p.x = s.p.x + s.r.x * lo.d; P.p.z = s.p.z + s.r.z * lo.d; P.li = gt.i - 3; }
  if (!G.bossDead && G.lit >= 5 && !G.bossOn && P.li > gt.i + 6) { G.bossOn = true; G.boss.g.visible = true; G.boss.t = 0; G.ui.querySelector('.boss').hidden = false; msg('REI DAS SOMBRAS', 'Quando ele pular, voe!', 2600); sBoom(); }
  if (!G.bossDead && P.li > Math.round(.95 * (C.N - 1))) { const s = C.S[Math.round(.95 * (C.N - 1))]; P.p.x = s.p.x + s.r.x * lo.d; P.p.z = s.p.z + s.r.z * lo.d; }
  P.atkCd -= dt; P.inv -= dt;
  // visual do Lume
  const L = P.lume; L.g.position.copy(P.p).add(new V3(0, Math.sin(t * 3) * .08, 0)); L.g.rotation.y = lerp(L.g.rotation.y, P.face, Math.min(1, dt * 8)); L.g.rotation.z = lerp(L.g.rotation.z, -mx * .2, dt * 5); L.g.rotation.x = lerp(L.g.rotation.x, my * .15, dt * 5);
  const hpk = clamp(P.hp / P.max, 0, 1), fk = 1 + Math.sin(t * 13) * .05 + Math.sin(t * 7.3) * .04; L.flame.scale.set(fk, fk * (1 + (P.gnd ? 0 : .15)), fk); L.L.intensity = (1.2 + 1.8 * hpk) * (P.inv > 0 && Math.sin(t * 40) > 0 ? .3 : 1); L.L.distance = 9 + 11 * hpk; L.halo.material.opacity = .4 + .5 * hpk;
  L.flame.material.color.setHSL(.52, 1, .42 + .16 * hpk); L.g.visible = !G.dead;
  // checkpoints
  G.cps.forEach((c, k) => { c.f.scale.y = 2.2 + Math.sin(t * 9 + k) * .25; if (!c.on && c.p.distanceTo(P.p) < 3.2) { c.on = true; G.cp = k; c.L.intensity = 1.6; P.hp = P.max; sChime(5); msg('Fogueira acesa', 'Sua luz foi restaurada', 1800); } else if (c.on && c.p.distanceTo(P.p) < 3) { P.hp = Math.min(P.max, P.hp + 30 * dt); if (k > G.cp) G.cp = k; } });
  // inimigos
  for (const e of G.enemies) { if (e.dead) continue; e.t += dt; e.cd -= dt; e.wob += dt * 3; rockPush(e.p, .7, e.p.y - 1.1); const lo2 = confine(C, e.p, .8, e.li); e.li = lo2.i; const gyE = C.groundY(lo2.i, lo2.d) + 1.1; const dist = e.p.distanceTo(P.p), sp = 3.4 * G.D.spd;
    if (dist < 13 && !G.dead && Math.abs(P.li - e.li) < 60) { const dir = P.p.clone().sub(e.p).setY(0).normalize(); e.p.addScaledVector(dir, sp * dt); e.g.rotation.y = Math.atan2(dir.x, dir.z); if (dist < 1.7 && e.cd <= 0) { e.cd = 1.2; hurt(12, e.p); } }
    else { const h = e.home.clone().add(new V3(Math.sin(e.t * .5) * 3, 0, Math.cos(e.t * .4) * 3)), dir = h.sub(e.p).setY(0); if (dir.length() > .3) { dir.normalize(); e.p.addScaledVector(dir, sp * .4 * dt); e.g.rotation.y = Math.atan2(dir.x, dir.z); } }
    if (e.kb) { e.p.addScaledVector(e.kb, dt); e.kb.multiplyScalar(Math.pow(.02, dt)); if (e.kb.length() < .1) e.kb = null; }
    e.p.y = lerp(e.p.y, gyE + Math.sin(e.wob) * .2, Math.min(1, dt * 6)); const s = 1 + Math.sin(e.wob * 1.3) * .06; e.body.scale.set(s, 1 / s, s); e.hurt -= dt; e.body.material.emissive.set(e.hurt > 0 ? '#ffffff' : '#1a0020'); }
  // orbes de cura
  G.orbs = G.orbs.filter(o => { o.t += dt; o.p.y += Math.sin(o.t * 3) * .01; const d = o.p.distanceTo(P.p); if (d < 5) o.p.lerp(P.p, Math.min(1, dt * 6)); if (d < .9) { P.hp = Math.min(P.max, P.hp + o.heal); tone(900, 1300, .15, .1); G.scene.remove(o.m); return false; } return true; });
  // chefão
  if (G.bossOn && !G.bossDead) bossTick(dt);
  // fragmento e saída
  if (G.frag) { G.frag.rotation.y += dt * 2; G.frag.position.y += Math.sin(t * 2) * .005; if (G.frag.position.distanceTo(P.p) < 1.6) { G.scene.remove(G.frag); G.frag = null; G.exit.open = true; sChime(3); msg('Fragmento de luz!', 'A saída da caverna se abriu', 2600); G.crys.forEach(m => m.emissiveIntensity *= 1.4); questText(); } }
  if (G.exit.open) { G.exit.m.material.opacity = Math.min(1, G.exit.m.material.opacity + dt * .5); if (G.exit.p.distanceTo(P.p) < 8) regionDone(); }
  // efeitos
  G.fx = G.fx.filter(f => { f.t += dt; const k = f.t / f.T; if (f.pts) { const a = f.m.geometry.attributes.position; for (let i = 0; i < f.vel.length; i++) { f.vel[i].y -= 6 * dt; a.setXYZ(i, a.getX(i) + f.vel[i].x * dt, a.getY(i) + f.vel[i].y * dt, a.getZ(i) + f.vel[i].z * dt); } a.needsUpdate = true; f.m.material.opacity = 1 - k; } else { f.m.scale.setScalar(.5 + k * f.r); f.m.material.opacity = .5 * (1 - k); if (f.fol) f.m.position.copy(f.fol); } if (k >= 1) { G.scene.remove(f.m); return false; } return true; });
  G.crys.forEach((m, k) => m.emissiveIntensity = (m.userData.b || (m.userData.b = m.emissiveIntensity)) * (.85 + .15 * Math.sin(t * 1.5 + k)));
  if (G.dust) G.dust.rotation.y = Math.sin(t * .05) * .02;
  if (G.lake) G.lake.material.emissiveIntensity = .45 + .15 * Math.sin(t * 1.7);
  drip -= dt; if (drip <= 0) { drip = 2 + Math.random() * 4; tone(1800 + Math.random() * 900, 900, .18, .04); }
  // NPC próximo
  const near = G.npcs.find(z => z.p.distanceTo(P.p) < z.r + 1); const bt = G.ui.querySelector('.bTalk'), tip = G.ui.querySelector('.tip'); bt.hidden = !near || !!G.dlg; tip.hidden = !near || !!G.dlg; if (near) tip.textContent = 'Falar com ' + near.n + (matchMedia('(pointer: coarse)').matches ? '' : ' (E)');
  G.npcs.forEach(n => { n.g.position.y = n.p.y + Math.sin(t * 2 + n.p.x) * .04; });
  // HUD
  G.ui.querySelector('.hp i').style.width = (hpk * 100).toFixed(1) + '%'; G.ui.querySelector('.en i').style.width = P.en.toFixed(1) + '%';
  // câmera: atrás do Lume, sem atravessar a parede
  cam.drag -= dt; if (cam.drag <= 0 && ml > .2) { const s = C.S[P.li], ty = Math.atan2(s.t.x, s.t.z) + Math.PI, dir = Math.sign(-((P.v.x * s.t.x + P.v.z * s.t.z))); if (dir < 0 || true) { let dy = ((ty - cam.yaw + Math.PI) % (2 * Math.PI)) - Math.PI; if (dy < -Math.PI) dy += 2 * Math.PI; if (Math.abs(dy) < 1.4) cam.yaw += dy * Math.min(1, dt * 1.2); } }
  const off = new V3(Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch)).multiplyScalar(cam.dist), cp = P.p.clone().add(off).add(new V3(0, .6, 0));
  const cl = confine(C, cp, .6, P.li); const cg = C.groundY(cl.i, cl.d) + .6, cc = C.ceilY(cl.i, cl.d) - .4; cp.y = clamp(cp.y, cg, Math.max(cg, cc));
  cam.p.lerp(cp, Math.min(1, dt * 8)); G.camera.position.copy(cam.p); if (G.shake > 0) { G.camera.position.add(new V3((Math.random() - .5) * G.shake, (Math.random() - .5) * G.shake, 0)); G.shake -= dt; } G.camera.lookAt(P.p.x, P.p.y + .5, P.p.z);
}
function bossTick(dt) { const B = G.boss, P = G.pl, C = G.C, g = B.g, t = G.t; B.t += dt; B.slamT -= dt; B.shotT -= dt; B.hurt = (B.hurt || 0) - dt;
  const lo = confine(C, g.position, 2.8, B.li); B.li = lo.i; const gy = C.groundY(lo.i, lo.d) + 3.2, D = G.D;
  if (B.st === 'idle') { const dir = P.p.clone().sub(g.position).setY(0); if (dir.length() > 3) { dir.normalize(); g.position.addScaledVector(dir, 2.2 * D.spd * dt); } g.rotation.y = Math.atan2(dir.x, dir.z); g.position.y = lerp(g.position.y, gy + Math.sin(t * 2) * .3, dt * 4);
    if (P.p.distanceTo(g.position) < 3.6 && (B.cd = (B.cd || 0) - dt) <= 0) { B.cd = 1; hurt(18, g.position); }
    if (B.slamT <= 0) { B.st = 'up'; B.t = 0; tone(120, 400, .8, .2, 'sawtooth'); } else if (B.shotT <= 0) { B.shotT = 6.5 / D.spd; for (let k = -1; k <= 1; k++) { const o = new T.Mesh(new T.SphereGeometry(.45, 12, 8), new T.MeshBasicMaterial({ color: '#ff2050' })), dir2 = P.p.clone().sub(g.position).normalize().applyAxisAngle(new V3(0, 1, 0), k * .28); o.position.copy(g.position).add(new V3(0, 1, 0)); G.scene.add(o); G.shots.push({ m: o, v: dir2.multiplyScalar(9 * D.spd), t: 0 }); } tone(300, 600, .3, .12, 'sawtooth'); } }
  else if (B.st === 'up') { g.position.y = lerp(g.position.y, gy + 8, dt * 4); if (B.t > .9) { B.st = 'down'; B.t = 0; } }
  else if (B.st === 'down') { g.position.y -= 40 * dt; if (g.position.y <= gy - .6) { g.position.y = gy - .6; B.st = 'idle'; B.slamT = (5.5 + Math.random() * 1.5) / D.spd; sBoom(); G.shake = .6; vib(120);
      const ring = new T.Mesh(new T.TorusGeometry(1, .25, 8, 48), new T.MeshBasicMaterial({ color: '#ff3060', transparent: true, opacity: .8, blending: T.AdditiveBlending })); ring.rotation.x = Math.PI / 2; ring.position.copy(g.position).setY(C.groundY(lo.i, lo.d) + .3); G.scene.add(ring); G.waves = G.waves || []; G.waves.push({ m: ring, r: 1, c: ring.position.clone(), hit: false }); } }
  // ondas: só pegam quem está no chão
  if (G.waves) G.waves = G.waves.filter(w => { w.r += 13 * dt; w.m.scale.set(w.r, w.r, 1); w.m.material.opacity = Math.max(0, .8 - w.r / 18); const d = Math.hypot(P.p.x - w.c.x, P.p.z - w.c.z); const low = P.p.y - (G.C.groundY(P.li, locate(G.C, P.p, P.li).d) + 1.05) < 1.1; if (!w.hit && Math.abs(d - w.r) < 1.1 && low) { w.hit = true; hurt(25, w.c); } if (w.r > 18) { G.scene.remove(w.m); return false; } return true; });
  G.shots = G.shots.filter(s => { s.t += dt; s.m.position.addScaledVector(s.v, dt); if (s.m.position.distanceTo(P.p) < 1) { hurt(15, s.m.position); G.scene.remove(s.m); return false; } if (s.t > 4) { G.scene.remove(s.m); return false; } return true; });
  const sc = 1 + Math.sin(t * 3) * .05; B.body.scale.set(sc, 1 / sc, sc); B.body.material.emissive.set(B.hurt > 0 ? '#ffffff' : '#1a0020');
  G.ui.querySelector('.boss .bar i').style.width = Math.max(0, B.hp / B.max * 100) + '%'; }

window.LUME = { start: d => { G0dif = d; start(d); }, get G() { return G; } };
})();
