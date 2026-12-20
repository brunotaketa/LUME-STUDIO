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
#lg .clk{position:absolute;right:calc(max(14px,env(safe-area-inset-right,0px)) + 58px);top:max(12px,env(safe-area-inset-top,0px));height:48px;padding:3px 12px;border-radius:14px;background:rgba(10,14,40,.6);border:1px solid rgba(160,200,255,.35);color:#fff;font:800 16px Nunito,sans-serif;display:flex;flex-direction:column;justify-content:center;align-items:flex-end;line-height:1.1}#lg .clk small{font:700 11px Nunito,sans-serif;color:#bcd0ff}#lg .toast{position:absolute;left:50%;top:max(70px,calc(env(safe-area-inset-top,0px) + 66px));transform:translateX(-50%);background:rgba(8,12,36,.72);border:1px solid rgba(160,200,255,.3);color:#fff;font:700 15px Nunito,sans-serif;padding:8px 16px;border-radius:20px;opacity:0;transition:opacity .5s;pointer-events:none;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis}#lg .panel label{display:flex;flex-direction:column;gap:4px;text-align:left;font:700 14px Nunito,sans-serif;color:#bcd0ff}#lg .panel select{font:700 16px Nunito,sans-serif;padding:10px;border-radius:12px;background:#141a44;color:#fff;border:1px solid #4a5bb0;min-height:44px}#lg .bDash{width:66px;height:66px;right:calc(max(20px,env(safe-area-inset-right,0px)) + 100px);bottom:calc(max(20px,env(safe-area-inset-bottom,0px)) + 112px);font-size:11px}#lg .bShield{width:66px;height:66px;right:calc(max(20px,env(safe-area-inset-right,0px)) + 14px);bottom:calc(max(20px,env(safe-area-inset-bottom,0px)) + 196px);font-size:11px}#lg .bForm{width:66px;height:66px;right:calc(max(20px,env(safe-area-inset-right,0px)) + 100px);bottom:calc(max(20px,env(safe-area-inset-bottom,0px)) + 196px);font-size:11px;border-color:#b8ffb0}#lg .panel .wide{max-width:min(640px,94vw);max-height:92vh;overflow:auto}#lg .panel canvas.map{position:static;inset:auto;width:min(420px,80vw,58vh);height:auto;aspect-ratio:1;border-radius:14px;display:block;margin:0 auto;touch-action:auto}#lg .leg{font-size:12px}#lg .diary{display:grid;gap:6px;max-height:46vh;overflow:auto;text-align:left}#lg .diary div{background:rgba(30,40,100,.5);border-radius:10px;padding:8px 10px}#lg .diary b{display:block;color:#d9fbff;font:800 15px Nunito,sans-serif}#lg .diary span{color:#bcd0ff;font:600 13px Nunito,sans-serif}#lg .diary .no{opacity:.5}#lg .agua{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .25s;background:radial-gradient(ellipse at 50% 25%,rgba(70,180,240,.16),rgba(6,36,86,.55))}#lg .keys{position:absolute;left:50%;bottom:max(14px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);font:600 13px Nunito,sans-serif;color:#9fb0e6;background:rgba(8,10,34,.55);padding:6px 12px;border-radius:10px;pointer-events:none;white-space:nowrap}
`;
function buildUI() {
  if (!$('#lgCss')) { const st = document.createElement('style'); st.id = 'lgCss'; st.textContent = CSS; document.head.appendChild(st); }
  const d = document.createElement('div'); d.id = 'lg';
  d.innerHTML = `<canvas></canvas><div class="agua"></div>
  <div class="hud"><span class="lbl">LUZ</span><div class="bar hp"><i></i></div><span class="lbl">VOO</span><div class="bar en"><i></i></div></div>
  <div class="quest"></div><div class="boss" hidden><b>REI DAS SOMBRAS</b><div class="bar"><i></i></div></div>
  <button class="clk" aria-label="Clima e horário"></button><div class="toast"></div><button class="pause" aria-label="Pausar">II</button>
  <div class="joy"><i></i></div>
  <button class="tb bFly">VOAR<br>▲</button><button class="tb bAtk">LUZ<br>✦</button><button class="tb bTalk" hidden>FALAR</button><button class="tb bDash" hidden>IMPULSO<br>»</button><button class="tb bShield" hidden>ESCUDO<br>◯</button><button class="tb bForm" hidden>FORMA<br>🐾</button>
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
  const LK = mkLakes(S, N, [[.4, 0, -.68, 3.2]]);
  const groundY = (i, d) => { const s = S[clamp(i | 0, 0, N - 1)]; return -lakeDep(LK, i, d) + s.yb + .45 * noise(i * .09, d * .35) + Math.max(0, Math.abs(d) - (s.w - 3)) * .9; };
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
  return lakeFin({ S, N, curve, groundY, ceilY, mesh, wallPt }, LK);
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
  lake.rotation.x = -Math.PI / 2; lake.position.set(C.lakes[0].x, C.lakes[0].y, C.lakes[0].z); scene.add(lake); G.lake = lake;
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
    g.translate(-c.x, -b.min.y, -c.z); g.scale(k, k, k); if (!g.attributes.normal) g.computeVertexNormals(); const m = o.material.clone(); m.color = new T.Color(G.R.rockTint); m.roughness = .9; m.metalness = 0; meshes.push({ g, m }); });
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
function makeShadow(scale = 1, vr) { const g = new T.Group(), body = new T.Mesh(shadowGeo, new T.MeshStandardMaterial({ color: vr ? '#0e1a08' : '#0a0612', roughness: .6, metalness: .2, emissive: vr ? '#0a2000' : '#1a0020', emissiveIntensity: .5 })); g.add(body); body.userData.em = vr ? '#0a2000' : '#1a0020';
  if (vr) { const tm = new T.MeshStandardMaterial({ color: '#3a2a12' }); for (let k = 0; k < 12; k++) { const t = new T.Mesh(new T.ConeGeometry(.08, .45, 5), tm), a = Math.random() * 6.28, b = .3 + Math.random() * 1.6; t.position.set(Math.sin(b) * Math.cos(a) * .8, Math.cos(b) * .85, Math.sin(b) * Math.sin(a) * .8); t.lookAt(t.position.clone().multiplyScalar(2)); t.rotateX(Math.PI / 2); g.add(t); } }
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
function start(dif, reg) {
  // cores do código em sRGB -> lineares (no r128 elas ficavam desbotadas na tela)
  if (!T.Color.prototype.__lin) { const CP = T.Color.prototype, sS = CP.setStyle, sH = CP.setHex, sL = CP.setHSL; let dep = 0; const wrap = f => function (...a) { dep++; f.apply(this, a); dep--; if (!dep) this.convertSRGBToLinear(); return this; };
    CP.setStyle = wrap(sS); CP.setHex = wrap(sH); CP.setHSL = wrap(sL); CP.__lin = 1; }
  if (G) return; sfxInit(); try { if (SFX.c.state === 'suspended') SFX.c.resume(); } catch (e) { }
  let save = {}; try { save = JSON.parse(localStorage.getItem('lume') || '{}'); } catch (e) { }
  const q = save.q || (matchMedia('(pointer: coarse)').matches ? 'mid' : 'high'), D = DIFF[dif] || DIFF.normal;
  const ui = buildUI(), cv = ui.querySelector('canvas');
  const renderer = new T.WebGLRenderer({ canvas: cv, antialias: q !== 'low', powerPreference: 'high-performance' });
  const pr = q === 'low' ? 1 : q === 'mid' ? Math.min(1.5, devicePixelRatio) : q === '4k' ? Math.max(devicePixelRatio, 3840 / innerWidth) : Math.min(2, devicePixelRatio);
  renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = q === 'high' || q === '4k'; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), RG = REG[reg] ? reg : 'cave', Rg = REG[RG];
  const camera = new T.PerspectiveCamera(62, innerWidth / innerHeight, .1, 700);
  const C = Rg.build(q); scene.add(C.mesh);
  G = { reg: RG, R: Rg, ui, renderer, scene, camera, C, q, D, dif, crys: [], t: 0, dead: false, paused: false, done: false, quest: 0, lit: 0, bossOn: false, bossDead: false, enemies: [], orbs: [], shots: [], fx: [], npcs: [], cps: [], qc: [], cp: 0, dlg: null, keys: {}, input: { mx: 0, my: 0, fly: false, atk: false }, cam: { yaw: 0, pitch: .32, dist: 7, drag: 0, p: new V3() }, save };
  Rg.env(G); Rg.decorate(G); ui.querySelector('.boss b').textContent = Rg.bossName;
  // bloom (brilho) em Normal/Alta
  if (q !== 'low' && T.EffectComposer && T.UnrealBloomPass) { try { const cmp = new T.EffectComposer(renderer); cmp.addPass(new T.RenderPass(scene, camera)); const bl = new T.UnrealBloomPass(new T.Vector2(innerWidth / 2, innerHeight / 2), .55, .5, .82); cmp.addPass(bl);
      if (T.ShaderPass) cmp.addPass(new T.ShaderPass({ uniforms: { tDiffuse: { value: null }, ex: { value: renderer.toneMappingExposure } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'uniform sampler2D tDiffuse;uniform float ex;varying vec2 vUv;void main(){vec3 c=texture2D(tDiffuse,vUv).rgb*ex;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);vec2 v=vUv-.5;c*=1.-dot(v,v)*.9;gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}' }));
      G.cmp = cmp; } catch (e) { G.cmp = null; } }
  // jogador
  const lume = buildLume(); scene.add(lume.g); const P = G.pl = { p: place(C, .02, 0, 1.6), v: new V3(), hp: 100 * D.hp, max: 100 * D.hp, en: 100, gnd: false, li: 0, atkCd: 0, inv: 0, face: 0, lume, coyote: 0 };
  P.li = locate(C, P.p).i; G.cam.yaw = Math.atan2(-C.S[P.li].t.x, -C.S[P.li].t.z);
  G.R.setup(G);
  // controles
  bindInput(); questText(); resize(); addEventListener('resize', resize);
  climaInit(G); penasInit(G); aguaInit(G); G.chamaId = save.chama || 'azul'; diaryAdd('lume'); diaryAdd('lua');
  loadKit(G, ['cachorro', 'gato', 'coelho', 'boi', 'porco', 'passarinho', 'aguia', 'peixe'], K => { G.KF = K; if (save.forma && save.forma !== 'lume' && formasTem().includes(save.forma)) setForma(save.forma); });
  setTimeout(() => talk(G.R.first), 1400); ui.querySelector('.keys').hidden = matchMedia('(pointer: coarse)').matches; if (!ui.querySelector('.keys').hidden) setTimeout(() => ui.querySelector('.keys').hidden = true, 12000);
  G.last = performance.now(); requestAnimationFrame(loop);
}
function spawnShadow(u, d, near, vr) { const { C, D, scene } = G, s = makeShadow(.9 + Math.random() * .4, vr), p = near ? near.clone() : place(C, u, d, 1.4); s.g.position.copy(p); scene.add(s.g); G.enemies.push({ ...s, p: s.g.position, home: p.clone(), hp: 3 * D.ehp, st: 'idle', t: Math.random() * 3, cd: 0, li: locate(C, p).i, hurt: 0, wob: Math.random() * 6 }); }
function resize() { if (!G) return; G.camera.aspect = innerWidth / innerHeight; G.camera.updateProjectionMatrix(); G.renderer.setSize(innerWidth, innerHeight); if (G.cmp) G.cmp.setSize(innerWidth, innerHeight); }

/* ================= entrada: teclado, mouse e toque ================= */
function bindInput() { const ui = G.ui, I = G.input, K = G.keys;
  G.onKey = e => { const dn = e.type === 'keydown'; K[e.code] = dn; if (dn && (e.code === 'KeyJ' || e.code === 'KeyF')) attack(); if (dn && e.code === 'KeyE') { if (G.dlg) nextLine(); else talkNear(); } if (dn && e.code === 'Escape') pause(!G.paused); if (dn && (e.code === 'ShiftLeft' || e.code === 'ShiftRight')) dash(); if (dn && e.code === 'KeyR') shield(); if (dn && e.code === 'KeyT') nextForma(); if (dn && e.code === 'Space' && G.dlg) nextLine(); if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); };
  addEventListener('keydown', G.onKey); addEventListener('keyup', G.onKey);
  const joy = ui.querySelector('.joy'), knob = joy.firstChild; let jid = null, j0 = null, cid = null, c0 = null;
  const btn = (sel, dn, up) => { const b = ui.querySelector(sel); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('on'); dn(); try { b.setPointerCapture(e.pointerId); } catch (x) { } }); const u = e => { b.classList.remove('on'); up && up(); }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); };
  btn('.bFly', () => { I.fly = true; }, () => { I.fly = false; }); btn('.bAtk', () => attack()); btn('.bTalk', () => { if (G.dlg) nextLine(); else talkNear(); }); btn('.bDash', () => dash()); btn('.bShield', () => shield()); btn('.bForm', () => nextForma());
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
  gali0: ['Có-có-có! Uma luz! Seja bem-vindo à Vila do Sol Poente, pequena chama!', 'Eu sou a Dona Galinha. O Saci passou por aqui num redemoinho e apagou todos os lampiões da vila.', 'Acenda os cinco lampiões, por favor. Dois deles ficam lá no alto, vai ter que voar!', 'Ah, e se encostar num bicho e soltar sua luz, você aprende a forma dele!'],
  gali1: ['Ainda tem lampião apagado! Procure pelos postes de ferro.', 'Quando acender todos, o Seu Bode abre a porteira.'],
  gali2: ['A vila está iluminada de novo! Vai ter festa com bandeirinha e tudo!'],
  bode0: ['Mééé... Eu sou o Seu Bode, guardião da porteira.', 'Só abro quando os cinco lampiões estiverem acesos.', 'O Saci mora no terreiro depois daqui. Quando ele virar redemoinho, pule! E acerte o gorro vermelho quando ele aparecer.'],
  bode1: ['A porteira está aberta. Cuidado com os redemoinhos, eles roubam o seu voo!'],
  bode2: ['Você deu uma lição no Saci! Agora ele vai ter que costurar o gorro de novo.'],
  vovo0: ['Oh! Uma luz! Faz tanto tempo que não vejo uma luz por aqui...', 'Eu sou a Vovó Cogumelo. A escuridão apagou os grandes cristais desta caverna.', 'Acenda os cinco cristais apagados, pequena chama. Encoste neles e solte a sua luz.', 'Alguns ficam no alto. Segure o botão de voar para subir!', 'E cuidado com as sombras. A sua luz machuca elas.'],
  vovo1: ['Os cristais apagados ficam pela caverna. Ainda faltam alguns!', 'Quando acender todos, o portão de pedra no fundo vai se abrir.'],
  vovo2: ['A caverna inteira está brilhando de novo! Obrigada, Lume!'],
  tito0: ['Opa! Tito, tatu mineiro, a seu dispor.', 'Esse portão só abre com os cinco cristais acesos.', 'E dizem que do outro lado mora o Rei das Sombras... Quando ele pular, voe! A onda dele só pega quem está no chão.'],
  tito1: ['O portão abriu! Vai lá, pequena chama. Eu fico aqui torcendo... de longe.'],
  tito2: ['Você venceu o Rei das Sombras! Siga a luz no fim do túnel, lá fora é a floresta.'],
  capi0: ['Ah, que luz bonita! Eu sou a Dona Capivara, e este passarinho é o Pipoca.', 'O Curupira está bravo. Alguém derrubou árvores da floresta, e ele prendeu os vagalumes em gaiolas de espinhos.', 'Sem os vagalumes, a floresta fica escura à noite. Solte os cinco, pequena chama!', 'Use a sua luz perto das gaiolas. Algumas estão no alto das árvores, então voe!', 'E cuidado com as sombras-espinho.'],
  capi1: ['Ainda tem vagalume preso por aí. Procure o brilho amarelo!', 'Quando soltar todos, a parede de espinhos no fim da trilha vai murchar.'],
  capi2: ['Os vagalumes estão livres! Obrigada, Lume. A floresta inteira agradece.'],
  jabu0: ['Devagar e sempre... Eu sou o Seu Jabuti.', 'Essa parede de espinhos foi o Curupira que fez. Só murcha quando os vagalumes estiverem livres.', 'Um conselho de velho: o Curupira cria cópias de si mesmo. O de verdade tem os pés virados para trás!', 'E quando ele pular, as raízes sobem do chão. Voe!'],
  jabu1: ['A parede murchou! Vá com calma... quer dizer, vá rápido, você é uma chama.'],
  brasa0: ['...', 'Brasa. Pedrinha de carvão.', '...Ainda guardo calor aqui dentro. Não apago nunca.', 'A Lua, a mariposa que voa com você, foi a primeira a te achar. Ela segue qualquer luz.'],
  brasa1: ['...Os cristais acenderam. Ficou quentinho.'],
  brasa2: ['...Você venceu. Leva um pouco do meu calor com você.'],
  pisca0: ['Oi, Lume! Eu sou o Pisca, um vagalume!', 'Olha só, minha barriga acende quando eu fico feliz... e tá acesa!', 'Meus amigos estão presos nas gaiolas de espinho. Eu vou com você soltar todo mundo!'],
  jabu2: ['Você acalmou o Curupira! Ele só queria proteger a floresta. Siga a trilha, a vila fica logo ali.'] };
function talk(id) { const n = G.npcs.find(z => z.id === id); if (!n) return; diaryAdd(id); const key = n.key ? n.key() : G.R.talkKey(id); if (n.after) { G.afterTalk = n; }
  const wl = climaLine(id); G.dlg = { n: n.n, lines: wl ? [...TALK[key], wl] : TALK[key], i: 0 }; showLine(); questText(); }
function talkNear() { const n = G.npcs.find(z => z.p.distanceTo(G.pl.p) < z.r + 1); if (n) talk(n.id); }
function showLine() { const d = G.ui.querySelector('.dlg'), L = G.dlg; d.hidden = false; d.innerHTML = '<b></b><span></span><small>Toque para continuar</small>'; d.firstChild.textContent = L.n; d.children[1].textContent = L.lines[L.i]; voice(L.lines[L.i]); tone(700, 760, .08, .06, 'triangle'); }
function nextLine() { const L = G.dlg; if (!L) return; L.i++; if (L.i >= L.lines.length) { G.dlg = null; G.ui.querySelector('.dlg').hidden = true; try { speechSynthesis.cancel(); } catch (e) { } if (G.afterTalk) { const n = G.afterTalk; G.afterTalk = null; n.after(n); } return; } showLine(); }
function questText() { const el = G.ui.querySelector('.quest'), s = G.R.name; let t;
  if (G.bossDead) t = G.exit.open ? 'Siga a luz até a saída' : 'Pegue o fragmento de luz'; else t = G.R.quest();
  el.innerHTML = '<small></small><span></span>'; el.firstChild.textContent = s.toUpperCase(); el.children[1].textContent = t; }
function msg(big, small = '', ms = 2200) { const m = G.ui.querySelector('.msg'); m.innerHTML = '<span></span><small></small>'; m.firstChild.textContent = big; m.children[1].textContent = small; m.style.opacity = 1; clearTimeout(G.msgT); G.msgT = setTimeout(() => m.style.opacity = 0, ms); }

/* ================= ataque de luz ================= */
function attack() { const P = G.pl; if (!P || G.dead || G.paused || G.dlg) return; if (P.atkCd > 0) { if (P.atkCd > .15 && pw('forte') && (P.forteCd || 0) <= 0) bigBlast(); return; } P.atkCd = .55; learnForma(P); sPulse(); vib(20);
  const ring = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({ color: '#9ff3ff', transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false })); ring.position.copy(P.p); G.scene.add(ring); G.fx.push({ m: ring, t: 0, T: .35, r: 5.5 });
  const R = 5.5 * FS().atk; for (const e of G.enemies) { if (e.dead) continue; const d = e.p.distanceTo(P.p); if (d < R) hitEnemy(e, 1, P.p); }
  if (G.bossOn && !G.bossDead && G.R.onAttack) G.R.onAttack(P, R);
  const B = G.boss, bc = B.g.position.clone(); bc.y += G.R.hitY || 0; if (G.bossOn && !G.bossDead && !B.inv && bc.distanceTo(P.p) < R + 2.6) { B.hp -= 1; B.hurt = .15; tone(200, 120, .2, .2, 'square'); if (!B.half && B.hp < B.max / 2) { B.half = true; G.R.onHalf(B); } if (B.hp <= 0) bossDie(); }
  for (const c of G.qc) if (!c.on && c.p.distanceTo(P.p) < 4) lightCrystal(c); }
function hitEnemy(e, dmg, from) { e.hp -= dmg; e.hurt = .18; const k = e.p.clone().sub(from).setY(0).normalize().multiplyScalar(6); e.kb = k; tone(240, 140, .12, .15, 'square'); if (e.hp <= 0) killEnemy(e); }
function killEnemy(e) { e.dead = true; sKill(); burst(e.p, '#ff6a8a', 26); G.scene.remove(e.g); const o = new T.Sprite(new T.SpriteMaterial({ map: glowTex('180,255,240'), color: '#aaffee', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); o.scale.set(1.1, 1.1, 1); o.position.copy(e.p); G.scene.add(o); G.orbs.push({ m: o, p: o.position, t: 0, heal: 12 }); }
function lightCrystal(c) { c.on = true; G.lit++; G.R.light(c); sChime(G.lit); vib(40);
  G.gate.runes[G.lit - 1].material.color.set(G.R.runeOn); if (G.quest === 0) G.quest = 1;
  if (G.lit >= 5) { msg(G.R.allMsg[0], G.R.allMsg[1], 2600); G.gate.opening = true; noiseHit(1.6, 200, .6); } else msg(G.R.itemMsg(G.lit), '', 1500); questText(); }
function burst(p, col, n) { const g = new T.BufferGeometry(), pos = new Float32Array(n * 3), vel = []; for (let k = 0; k < n; k++) { pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z; vel.push(new V3(Math.random() - .5, Math.random() * .9, Math.random() - .5).normalize().multiplyScalar(3 + Math.random() * 5)); }
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); const m = new T.Points(g, new T.PointsMaterial({ size: .5, map: glowTex(), color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); G.scene.add(m); G.fx.push({ m, t: 0, T: 1, vel, pts: true }); }
const vib = ms => { try { let s = {}; try { s = JSON.parse(localStorage.getItem('lume') || '{}'); } catch (e) { } if (s.vib !== '0' && navigator.vibrate) navigator.vibrate(ms); } catch (e) { } };

/* ================= dano, apagar e voltar ================= */
function hurt(n, from) { const P = G.pl; if (P.inv > 0 || G.dead) return; P.hp -= n * G.D.dmg * FS().def; P.inv = 1; sHurt(); vib(80); if (from) { const k = P.p.clone().sub(from).setY(0).normalize().multiplyScalar(9); P.v.x = k.x; P.v.z = k.z; P.v.y = 4; } G.shake = .35; if (P.hp <= 0) die(); }
function die() { G.dead = true; P0().hp = 0; msg('Sua luz se apagou...', G.D.back === 'perto' ? 'Voltando perto de onde caiu' : 'Voltando para a última fogueira', 2400); const f = G.ui.querySelector('.fade'); f.style.opacity = .85;
  setTimeout(() => { const P = P0(); let p; if (G.D.back === 'perto') { const i = Math.max(2, P.li - 18); p = place(G.C, i / (G.C.N - 1), 0, 1.6); if (G.gate && !G.gate.open && i >= G.gate.i - 3) p = place(G.C, (G.gate.i - 6) / (G.C.N - 1), 0, 1.6); if (G.bossOn && !G.bossDead) p = place(G.C, (G.gate.i + 8) / (G.C.N - 1), 0, 1.6); } else { const c = G.cps[G.cp]; p = c.p.clone().add(new V3(0, 1.6, 0)); if (G.bossOn && !G.bossDead) { G.bossOn = false; G.boss.g.visible = false; G.ui.querySelector('.boss').hidden = true; G.boss.hp = G.boss.max; G.boss.half = false; (G.whirls || []).forEach(w => G.scene.remove(w.m)); G.whirls = []; if (G.boss.whirl) { G.boss.st = 'hop'; G.boss.inv = false; G.boss.body.visible = true; G.boss.whirl.visible = false; } (G.clones || []).forEach(c => G.scene.remove(c.g)); G.clones = []; } }
    P.p.copy(p); P.v.set(0, 0, 0); P.hp = P.max; P.en = 100; P.li = locate(G.C, P.p).i; G.dead = false; f.style.opacity = 0; }, 2200); }
const P0 = () => G.pl;
function bossDie() { const B = G.boss; G.bossDead = true; diaryAdd(G.R.bossId); (G.whirls || []).forEach(w => G.scene.remove(w.m)); G.whirls = []; if (B.whirl) { B.body.visible = true; B.whirl.visible = false; } sBoom(); burst(B.g.position, '#ffffff', 80); burst(B.g.position, '#ff6a8a', 50); B.g.visible = false; G.ui.querySelector('.boss').hidden = true; msg(G.R.bossDown[0], G.R.bossDown[1], 3000); (G.clones || []).forEach(c => G.scene.remove(c.g)); G.clones = [];
  G.enemies.forEach(e => { if (!e.dead) killEnemy(e); }); const f = new T.Mesh(new T.OctahedronGeometry(.6, 0), new T.MeshBasicMaterial({ color: '#fff6c8' })); f.position.copy(B.g.position); { const lo = locate(G.C, f.position, B.li); f.position.y = G.C.groundY(lo.i, lo.d) + 1.8; } G.scene.add(f); const L = new T.PointLight('#fff1c0', 3, 20); f.add(L); G.frag = f; questText(); }
function regionDone() { if (G.done) return; G.done = true; sChime(0); setTimeout(() => sChime(7), 400); let s = {}; try { s = JSON.parse(localStorage.getItem('lume') || '{}'); } catch (e) { } s[G.reg] = 1; try { localStorage.setItem('lume', JSON.stringify(s)); } catch (e) { } const Rg = G.R, me = G.reg;
  const btns = Rg.next ? [['Ir para a ' + REG[Rg.next].name, () => { quit(true); setTimeout(() => start(G0dif, Rg.next), 50); }, 1], ['Voltar ao menu', () => quit()]] : [['Voltar ao menu', () => quit(), 1]];
  btns.push(['Jogar de novo', () => { quit(true); setTimeout(() => start(G0dif, me), 50); }]); panel(Rg.done[0], Rg.done[1] + (Rg.power ? ' Novo poder: ' + Rg.power : ''), btns); }
let G0dif = 'normal';
function panel(h, p, btns) { const el = G.ui.querySelector('.panel'); el.hidden = false; el.innerHTML = '<div><h2></h2><p></p></div>'; el.querySelector('h2').textContent = h; el.querySelector('p').textContent = p; btns.forEach(([t, f, main]) => { const b = document.createElement('button'); b.textContent = t; if (main) b.className = 'main'; b.onclick = f; el.firstChild.appendChild(b); }); }
function pause(on) { if (!G || G.done) return; G.paused = on; const el = G.ui.querySelector('.panel'); if (!on) { el.hidden = true; G.last = performance.now(); return; } panel('Pausado', 'Dificuldade: ' + G.D.n, [['Continuar', () => pause(false), 1], ['Mapa', () => mapPanel()], ['Diário', () => diaryPanel()], ['Lume: chama, formas e poderes', () => lumePanel()], ['Clima e horário', () => climaPanel()], ['Música: ' + (sv().mus === '0' ? 'desligada' : 'ligada'), () => { lsave(x => { x.mus = x.mus === '0' ? '1' : '0'; }); G.musOff = null; pause(true); }], ['Menu principal', () => quit()]]); }
function quit(noMenu) { try { climaStop(); } catch (e) { } if (!G) return; G.stop = true; removeEventListener('keydown', G.onKey); removeEventListener('keyup', G.onKey); removeEventListener('resize', resize); try { speechSynthesis.cancel(); } catch (e) { } G.renderer.dispose(); G.ui.remove(); G = null; if (!noMenu && window.LUME_MENU) LUME_MENU.show(); }

/* ================= laço principal ================= */
function loop(now) { if (!G || G.stop) return; requestAnimationFrame(loop); const dt = Math.min(.05, (now - G.last) / 1000); G.last = now; if (G.paused) return; G.t += dt; update(dt); (G.cmp || G.renderer).render(G.scene, G.camera); }
function update(dt) { const { C, pl: P, cam, input: I, keys: K } = G, t = G.t;
  // entrada
  let mx = I.mx + ((K.KeyD || K.ArrowRight) ? 1 : 0) - ((K.KeyA || K.ArrowLeft) ? 1 : 0), my = I.my + ((K.KeyS || K.ArrowDown) ? 1 : 0) - ((K.KeyW || K.ArrowUp) ? 1 : 0); const fly = I.fly || K.Space; const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
  if (G.dlg || G.dead) { mx = my = 0; }
  // movimento relativo à câmera
  const fw = new V3(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)), rt = new V3(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)), want = new V3().addScaledVector(fw, -my).addScaledVector(rt, mx), spd = 7.5 * (P.wet ? (FS().aqua ? 1.7 : .55) : FS().spd);
  const acc = (P.gnd ? 14 : 7) * (G.W ? G.W.fx.grip : 1) * (P.dashT > 0 ? .04 : 1); P.v.x = lerp(P.v.x, want.x * spd, Math.min(1, acc * dt)); P.v.z = lerp(P.v.z, want.z * spd, Math.min(1, acc * dt));
  if (want.lengthSq() > .01) P.face = Math.atan2(want.x, want.z);
  // pulo e voo
  const gy = C.groundY(P.li, locate(C, P.p, P.li).d) + 1.05;
  const fresh = fly && !P.flyPrev; P.flyPrev = fly; const wl = waterAt(P.p), sub = !!wl && P.p.y < wl.y + (FS().aqua ? -.1 : .1); P.wet = sub; P.wl = wl;
  if (sub) swimStep(P, wl, fly && !G.dlg && !G.dead, dt); else if (fly && !G.dlg && !G.dead) { if (P.gnd || P.coyote > 0) { P.v.y = FS().jump; P.gnd = false; P.coyote = 0; sJump(); P.flyHold = .25; } else if (fresh && FS().dj && !P.dj) { P.v.y = FS().jump * .9; P.dj = true; sJump(); P.flyHold = .25; } else if (P.flyHold > 0) P.flyHold -= dt; else if (P.en > 0) { P.v.y = lerp(P.v.y, 4.2, Math.min(1, 6 * dt)); P.en = Math.max(0, P.en - 26 * dt * FS().drain); } else P.v.y = Math.max(P.v.y, -2.2); }
  else P.flyHold = 0;
  if (!sub) P.v.y -= (fly && P.v.y < 0 ? 9 : 22) * dt; P.p.addScaledVector(P.v, dt);
  rockPush(P.p, .4, P.p.y - 1.05); const lo = confine(C, P.p, .4, P.li); P.li = lo.i; const g2 = C.groundY(lo.i, lo.d) + 1.05, cy = C.ceilY(lo.i, lo.d) - .6;
  if (P.p.y <= g2) { P.p.y = g2; if (P.v.y < -10) G.shake = .15; P.v.y = Math.max(0, P.v.y); P.gnd = true; P.dj = false; P.coyote = .12; P.en = Math.min(100, P.en + 35 * dt * (G.W ? G.W.fx.rech : 1)); } else { P.gnd = false; P.coyote -= dt; } if (P.p.y > cy) { P.p.y = cy; P.v.y = Math.min(0, P.v.y); }
  // portão
  const gt = G.gate; if (gt.opening && gt.open < 1) { gt.open = Math.min(1, gt.open + dt * .35); gt.g.position.y = gt.y0 - gt.open * (gt.h + .5); G.shake = Math.max(G.shake || 0, .08); if (gt.open >= 1) { gt.g.visible = false; } }
  if (gt.open < .8 && P.li >= gt.i - 3) { const s = C.S[gt.i - 3]; P.p.x = s.p.x + s.r.x * lo.d; P.p.z = s.p.z + s.r.z * lo.d; P.li = gt.i - 3; }
  if (!G.bossDead && G.lit >= 5 && !G.bossOn && P.li > gt.i + 6) { G.bossOn = true; G.boss.g.visible = true; G.boss.t = 0; G.ui.querySelector('.boss').hidden = false; msg(G.R.bossIntro[0], G.R.bossIntro[1], 2600); sBoom(); }
  if (!G.bossDead && P.li > Math.round(.95 * (C.N - 1))) { const s = C.S[Math.round(.95 * (C.N - 1))]; P.p.x = s.p.x + s.r.x * lo.d; P.p.z = s.p.z + s.r.z * lo.d; }
  P.atkCd -= dt; P.inv -= dt;
  // visual do Lume
  const L = P.lume; L.g.position.copy(P.p).add(new V3(0, Math.sin(t * 3) * .08, 0)); L.g.rotation.y = lerp(L.g.rotation.y, P.face, Math.min(1, dt * 8)); L.g.rotation.z = lerp(L.g.rotation.z, -mx * .2, dt * 5); L.g.rotation.x = lerp(L.g.rotation.x, my * .15, dt * 5);
  const hpk = clamp(P.hp / P.max, 0, 1), fk = 1 + Math.sin(t * 13) * .05 + Math.sin(t * 7.3) * .04; L.flame.scale.set(fk, fk * (1 + (P.gnd ? 0 : .15)), fk); L.L.intensity = (1.2 + 1.8 * hpk) * (G.W ? G.W.lumeK : 1) * (P.inv > 0 && Math.sin(t * 40) > 0 ? .3 : 1); L.L.distance = 9 + 11 * hpk; L.halo.material.opacity = .4 + .5 * hpk;
  const fh = flameHue(t); L.flame.material.color.setHSL(fh, 1, .42 + .16 * hpk); L.L.color.setHSL(fh, .8, .72); L.halo.material.color.setHSL(fh, 1, .72); L.g.visible = !G.dead;
  // checkpoints
  G.cps.forEach((c, k) => { c.f.scale.y = 2.2 + Math.sin(t * 9 + k) * .25; if (!c.on && c.p.distanceTo(P.p) < 3.2) { c.on = true; G.cp = k; c.L.intensity = 1.6; P.hp = P.max; sChime(5); msg('Fogueira acesa', 'Sua luz foi restaurada', 1800); } else if (c.on && c.p.distanceTo(P.p) < 3) { P.hp = Math.min(P.max, P.hp + 30 * dt); if (k > G.cp) G.cp = k; } });
  // inimigos
  for (const e of G.enemies) { if (e.dead) continue; e.t += dt; e.cd -= dt; e.wob += dt * 3; rockPush(e.p, .7, e.p.y - 1.1); const lo2 = confine(C, e.p, .8, e.li); e.li = lo2.i; const gyE = C.groundY(lo2.i, lo2.d) + 1.1; const dist = e.p.distanceTo(P.p), sp = 3.4 * G.D.spd * (G.W ? G.W.fx.espd : 1);
    if (dist < (G.W ? G.W.fx.det : 13) && !G.dead && Math.abs(P.li - e.li) < 60) { const dir = P.p.clone().sub(e.p).setY(0).normalize(); e.p.addScaledVector(dir, sp * dt); e.g.rotation.y = Math.atan2(dir.x, dir.z); if (dist < 1.7 && e.cd <= 0) { e.cd = 1.2; hurt(12, e.p); } }
    else { const h = e.home.clone().add(new V3(Math.sin(e.t * .5) * 3, 0, Math.cos(e.t * .4) * 3)), dir = h.sub(e.p).setY(0); if (dir.length() > .3) { dir.normalize(); e.p.addScaledVector(dir, sp * .4 * dt); e.g.rotation.y = Math.atan2(dir.x, dir.z); } }
    if (e.kb) { e.p.addScaledVector(e.kb, dt); e.kb.multiplyScalar(Math.pow(.02, dt)); if (e.kb.length() < .1) e.kb = null; }
    e.p.y = lerp(e.p.y, gyE + Math.sin(e.wob) * .2, Math.min(1, dt * 6)); const s = 1 + Math.sin(e.wob * 1.3) * .06; e.body.scale.set(s, 1 / s, s); e.hurt -= dt; e.body.material.emissive.set(e.hurt > 0 ? '#ffffff' : e.body.userData.em); }
  // orbes de cura
  G.orbs = G.orbs.filter(o => { o.t += dt; o.p.y += Math.sin(o.t * 3) * .01; const d = o.p.distanceTo(P.p); if (d < 5) o.p.lerp(P.p, Math.min(1, dt * 6)); if (d < .9) { P.hp = Math.min(P.max, P.hp + o.heal * (FS().heal ? 2 : 1)); tone(900, 1300, .15, .1); G.scene.remove(o.m); return false; } return true; });
  // chefão
  if (G.bossOn && !G.bossDead) G.R.tick(dt);
  else if (G.waves || G.shots.length) bossFx(dt);
  // fragmento e saída
  if (G.frag) { G.frag.rotation.y += dt * 2; G.frag.position.y += Math.sin(t * 2) * .005; if (G.frag.position.distanceTo(P.p) < 1.6) { G.scene.remove(G.frag); G.frag = null; G.exit.open = true; sChime(3); msg('Fragmento de luz!', 'O caminho se abriu', 2600); G.crys.forEach(m => m.emissiveIntensity *= 1.4); questText(); } }
  if (G.exit.open) { G.exit.m.material.opacity = Math.min(1, G.exit.m.material.opacity + dt * .5); if (G.exit.p.distanceTo(P.p) < 8) regionDone(); }
  // efeitos
  G.fx = G.fx.filter(f => { f.t += dt; const k = f.t / f.T; if (f.pts) { const a = f.m.geometry.attributes.position; for (let i = 0; i < f.vel.length; i++) { f.vel[i].y -= 6 * dt; a.setXYZ(i, a.getX(i) + f.vel[i].x * dt, a.getY(i) + f.vel[i].y * dt, a.getZ(i) + f.vel[i].z * dt); } a.needsUpdate = true; f.m.material.opacity = 1 - k; } else { if (f.print) f.m.material.opacity = .8 * (1 - k); else { f.m.scale.setScalar(.5 + k * f.r); f.m.material.opacity = .5 * (1 - k); } if (f.fol) f.m.position.copy(f.fol); } if (k >= 1) { G.scene.remove(f.m); return false; } return true; });
  G.crys.forEach((m, k) => m.emissiveIntensity = (m.userData.b || (m.userData.b = m.emissiveIntensity)) * (.85 + .15 * Math.sin(t * 1.5 + k)));
  if (G.dust) G.dust.rotation.y = Math.sin(t * .05) * .02;
  if (G.lake) G.lake.material.emissiveIntensity = .45 + .15 * Math.sin(t * 1.7);
  if (G.reg === 'cave') { drip -= dt; if (drip <= 0) { drip = 2 + Math.random() * 4; tone(1800 + Math.random() * 900, 900, .18, .04); } }
  else { drip -= dt; if (drip <= 0) { drip = 1.5 + Math.random() * 3; const f = 2200 + Math.random() * 1200; tone(f, f * 1.15, .09, .03, 'triangle'); setTimeout(() => tone(f * 1.1, f * 1.3, .08, .025, 'triangle'), 120); } }
  // vagalumes soltos seguem o Lume
  kitTick(dt); formaTick(dt); penasTick(dt); musicTick();
  (G.followers || []).forEach((c, k) => { c.fly.a += dt * (1.6 + k * .2); const tg = P.p.clone().add(new V3(Math.cos(c.fly.a) * c.fly.r, .5 + Math.sin(c.fly.a * 1.7) * .4, Math.sin(c.fly.a) * c.fly.r)), wp = c.g.position.clone().add(c.c.position); c.c.position.add(tg.sub(wp).multiplyScalar(Math.min(1, dt * 3))); });
  // sol e céu acompanham o jogador
  climaTick(dt); aguaTick(dt);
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
  bossFx(dt);
  const sc = 1 + Math.sin(t * 3) * .05; B.body.scale.set(sc, 1 / sc, sc); B.body.material.emissive.set(B.hurt > 0 ? '#ffffff' : '#1a0020');
  G.ui.querySelector('.boss .bar i').style.width = Math.max(0, B.hp / B.max * 100) + '%'; }

function setupCave(G) { const { C, scene, D } = G;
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
  loadKit(G, ['brasa', 'lua', 'peixe'], K => { kitCave(G, K); swimFish(G, K); });
  // inimigos ao longo da caverna
  [.1, .14, .21, .24, .31, .38, .43, .5, .53, .59, .62, .67].forEach((u, k) => spawnShadow(u, (k % 3 - 1) * 3));
  // chefão
  { const sh = makeShadow(3.4), crown = new T.Group(); for (let k = 0; k < 7; k++) { const c = new T.Mesh(new T.ConeGeometry(.12, .7, 5), new T.MeshStandardMaterial({ color: '#3a0a2a', emissive: '#ff2060', emissiveIntensity: .8 })), a = k / 7 * 6.28; c.position.set(Math.cos(a) * .45, .85, Math.sin(a) * .45); crown.add(c); } sh.g.add(crown);
    sh.g.position.copy(place(C, .87, 0, 4)); sh.g.visible = false; scene.add(sh.g); G.boss = { ...sh, hp: 34 * D.ehp, max: 34 * D.ehp, st: 'idle', t: 0, slamT: 4, shotT: 6, half: false, li: Math.round(.87 * (C.N - 1)), vy: 0, base: 0 }; }
  loadModels(G);
}
function bossFx(dt) { const P = G.pl;
  // ondas: só pegam quem está no chão
  if (G.waves) G.waves = G.waves.filter(w => { w.r += 13 * dt; w.m.scale.set(w.r, w.r, 1); w.m.material.opacity = Math.max(0, .8 - w.r / 18); const d = Math.hypot(P.p.x - w.c.x, P.p.z - w.c.z); const low = P.p.y - (G.C.groundY(P.li, locate(G.C, P.p, P.li).d) + 1.05) < 1.1; if (!w.hit && Math.abs(d - w.r) < 1.1 && low) { w.hit = true; hurt(25, w.c); } if (w.r > 18) { G.scene.remove(w.m); return false; } return true; });
  G.shots = G.shots.filter(s => { s.t += dt; s.m.position.addScaledVector(s.v, dt); if (s.m.position.distanceTo(P.p) < 1) { hurt(15, s.m.position); G.scene.remove(s.m); return false; } if (s.t > 4) { G.scene.remove(s.m); return false; } return true; });
}
/* ================= região 2: a floresta ================= */
function buildForest(q) {
  const N = 560, pts = [];
  for (let i = 0; i <= 12; i++) pts.push(new V3(Math.sin(i * .75) * 22 + Math.sin(i * 1.9) * 6, Math.sin(i * .6) * 5 + Math.sin(i * 1.4) * 1.5, -i * 27));
  const curve = new T.CatmullRomCurve3(pts, false, 'catmullrom', .5), S = [];
  for (let i = 0; i < N; i++) { const u = i / (N - 1), p = curve.getPointAt(u), t = curve.getTangentAt(u), r = new V3().crossVectors(t, new V3(0, 1, 0)).normalize();
    const arena = Math.exp(-Math.pow((u - .86) / .06, 2)), start = Math.exp(-Math.pow(u / .04, 2));
    const w = 9 + 3 * Math.sin(u * 19) + 1.5 * Math.sin(u * 53) + arena * 14 + start * 3;
    S.push({ u, p, t, r, w, H: 40, yb: p.y - 3 }); }
  const LK = mkLakes(S, N, [[.3, -.25, 9, 4], [.58, .3, 6.5, 3]]);
  const groundY = (i, d) => { const s = S[clamp(i | 0, 0, N - 1)]; return -lakeDep(LK, i, d) + s.yb + .7 * noise(i * .07, d * .25) + Math.max(0, Math.abs(d) - (s.w - 2)) * .45; };
  const ceilY = (i, d) => groundY(i, d) + 30;
  const K = 34, R = Math.floor(N / 2), pos = new Float32Array(R * K * 3), col = new Float32Array(R * K * 3), uv = new Float32Array(R * K * 2), idx = [];
  const cP = new T.Color('#c8a878'), cG = new T.Color('#6f9a4a'), cD = new T.Color('#3f6a34'), tmp = new T.Color();
  for (let j = 0; j < R; j++) { const i = Math.min(N - 1, j * 2), s = S[i], ext = s.w + 16;
    for (let k = 0; k < K; k++) { const d = lerp(ext, -ext, k / (K - 1)), y = groundY(i, d), a = Math.abs(d) / s.w;
      // trilha de terra no meio, grama dos lados, mais escuro no meio das árvores
      const trail = clamp(1 - Math.abs(d + Math.sin(i * .05) * 1.5) / 3.2, 0, 1); tmp.copy(cG).lerp(cD, clamp((a - 1) * .8, 0, 1)).lerp(cP, trail * .85);
      const P = s.p.clone().addScaledVector(s.r, d), o = (j * K + k) * 3; pos[o] = P.x; pos[o + 1] = y; pos[o + 2] = P.z; col[o] = tmp.r; col[o + 1] = tmp.g; col[o + 2] = tmp.b; uv[(j * K + k) * 2] = d / 5; uv[(j * K + k) * 2 + 1] = i * .11; }
    if (j < R - 1) for (let k = 0; k < K - 1; k++) { const a = j * K + k, b = a + 1, c2 = a + K, d2 = b + K; idx.push(a, c2, b, b, c2, d2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0, side: T.DoubleSide });
  new T.TextureLoader().load('arte/texturas/floresta/forest_ground_04_diff_1k.jpg', tx => { tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.encoding = T.sRGBEncoding; tx.anisotropy = 4; mat.map = tx; mat.needsUpdate = true; }, undefined, () => { });
  const mesh = new T.Mesh(g, mat); mesh.receiveShadow = q !== 'low';
  return lakeFin({ S, N, curve, groundY, ceilY, mesh, open: true }, LK);
}
function envForest(G) { const { scene, q } = G;
  // céu de fim de tarde (gradiente) + sol
  const sky = new T.Mesh(new T.SphereGeometry(300, 24, 12), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new T.Color('#3d7fd0') }, mid: { value: new T.Color('#f6c58a') }, bot: { value: new T.Color('#8fb59a') } },
    vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top,mid,bot;varying vec3 vP;void main(){float h=vP.y;vec3 c=h>0.?mix(mid,top,pow(clamp(h*1.6,0.,1.),.7)):mix(mid,bot,clamp(-h*4.,0.,1.));gl_FragColor=vec4(c,1.);}' }));
  scene.add(sky); G.sky = sky; scene.background = new T.Color('#9fc4b0'); scene.fog = new T.FogExp2('#b9cfb0', q === 'low' ? .018 : .012);
  scene.add(G.hemi = new T.HemisphereLight('#cfe4ff', '#2c4a20', .45));
  const sun = new T.DirectionalLight('#ffd9a0', 1.15); sun.castShadow = q === 'high' || q === '4k'; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -30; sc.right = sc.top = 30; sc.near = 1; sc.far = 120; sun.shadow.bias = -.0006;
  scene.add(sun, sun.target); G.sun = sun;
  const disc = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,230,170'), color: '#fff0c0', transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending })); disc.scale.set(60, 60, 1); scene.add(disc); G.sunDisc = disc; }
function grassGeo() { const p = []; for (let b = 0; b < 6; b++) { const a = b / 6 * 6.28 + Math.random(), r = .08, lx = Math.cos(a) * .25, lz = Math.sin(a) * .25, h = .5 + Math.random() * .5, cx = Math.cos(a + 1.57) * r, cz = Math.sin(a + 1.57) * r;
    p.push(-cx, 0, -cz, cx, 0, cz, lx, h, lz); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }
function decorateForest(G) { const { C, scene, q } = G, lite = q === 'low'; let a = 5; const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647, m4 = new T.Matrix4(), qt = new T.Quaternion(), sc = new V3(), col = new T.Color();
  // grama
  const ng = lite ? 900 : 2600, gm = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .9, side: T.DoubleSide }), gi = new T.InstancedMesh(grassGeo(), gm, ng);
  for (let k = 0; k < ng; k++) { const u = rnd(), i = Math.round(u * (C.N - 1)), s = C.S[i], d = (rnd() * 2 - 1) * (s.w + 6); if (Math.abs(d) < 2.2 && rnd() < .8) { k--; continue; } const P = s.p.clone().addScaledVector(s.r, d); P.y = C.groundY(i, d) - .05; const z = .8 + rnd() * 1.4;
    qt.setFromEuler(new T.Euler(0, rnd() * 6.3, 0)); m4.compose(P, qt, sc.set(z, z, z)); gi.setMatrixAt(k, m4); gi.setColorAt(k, col.setHSL(.22 + rnd() * .08, .6, .16 + rnd() * .1)); }
  scene.add(gi); G.grass = gi;
  // flores
  const nf = lite ? 140 : 360, fg = new T.SphereGeometry(.13, 6, 4), fm = new T.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: .15, roughness: .6 }), fi = new T.InstancedMesh(fg, fm, nf), fc = ['#ffe25a', '#ff8ac8', '#ffffff', '#b48cff', '#ff9a4a'];
  for (let k = 0; k < nf; k++) { const u = rnd(), i = Math.round(u * (C.N - 1)), s = C.S[i], d = (rnd() * 2 - 1) * (s.w + 3), P = s.p.clone().addScaledVector(s.r, d); P.y = C.groundY(i, d) + .35 + rnd() * .25; m4.compose(P, qt.identity(), sc.set(1, .7, 1)); fi.setMatrixAt(k, m4); fi.setColorAt(k, col.set(fc[k % 5])); }
  G.flowers = fi; G.flowersN = fi.count; scene.add(fi);
  // arbustos
  const nb = lite ? 60 : 140, bg = new T.IcosahedronGeometry(1, 1), bm = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .85, flatShading: true }), bi = new T.InstancedMesh(bg, bm, nb);
  for (let k = 0; k < nb; k++) { const u = rnd(), i = Math.round(u * (C.N - 1)), s = C.S[i], d = (rnd() < .5 ? -1 : 1) * (s.w * (.75 + rnd() * .5)), P = s.p.clone().addScaledVector(s.r, d); P.y = C.groundY(i, d) + .2; const z = .7 + rnd() * 1.2;
    qt.setFromEuler(new T.Euler(0, rnd() * 6, 0)); m4.compose(P, qt, sc.set(z * 1.3, z * .8, z * 1.2)); bi.setMatrixAt(k, m4); bi.setColorAt(k, col.setHSL(.26 + rnd() * .07, .5, .22 + rnd() * .1)); }
  bi.castShadow = !lite; bi.receiveShadow = !lite; G.bushes = bi; scene.add(bi);
  // troncos caídos
  const lg = new T.CylinderGeometry(.45, .55, 1, 10); lg.rotateZ(Math.PI / 2); const lm = new T.MeshStandardMaterial({ color: '#6a4a30', roughness: .95 });
  for (let k = 0; k < 10; k++) { const u = .05 + k * .085 + rnd() * .03, i = Math.round(u * (C.N - 1)), s = C.S[i], d = (k % 2 ? 1 : -1) * s.w * .8, m = new T.Mesh(lg, lm); m.position.copy(s.p).addScaledVector(s.r, d); m.position.y = C.groundY(i, d) + .35; m.scale.set(3 + rnd() * 3, 1, 1); m.rotation.y = rnd() * 3; m.castShadow = !lite; scene.add(m); }
  // vagalumes soltos voando (partículas)
  const np = lite ? 160 : 420, pp = new Float32Array(np * 3); for (let k = 0; k < np; k++) { const u = rnd(), i = Math.round(u * (C.N - 1)), s = C.S[i], d = (rnd() * 2 - 1) * (s.w + 4), P = s.p.clone().addScaledVector(s.r, d); pp[k * 3] = P.x; pp[k * 3 + 1] = C.groundY(i, d) + .6 + rnd() * 5; pp[k * 3 + 2] = P.z; }
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); G.dust = new T.Points(pg, new T.PointsMaterial({ size: .3, map: glowTex('255,240,140'), transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: '#ffe680' })); scene.add(G.dust);
  // raios de sol entre as árvores
  if (!lite) for (let k = 0; k < 9; k++) { const u = .04 + k * .1 + rnd() * .04, i = Math.round(u * (C.N - 1)), s = C.S[i], d = (rnd() - .5) * s.w, cone = new T.Mesh(new T.CylinderGeometry(1.2, 3.2, 22, 16, 1, true), new T.MeshBasicMaterial({ color: '#fff2c0', transparent: true, opacity: .07, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    cone.position.copy(s.p).addScaledVector(s.r, d); cone.position.y = C.groundY(i, d) + 10; cone.rotation.set(.35, 0, -.3); scene.add(cone); (G.rays = G.rays || []).push(cone); }
  // saída: trilha clara no fim
  const eu = .985, ep = place(C, eu, 0, 3), es = C.S[Math.round(eu * (C.N - 1))], ex = new T.Mesh(new T.CircleGeometry(7, 32), new T.MeshBasicMaterial({ color: '#fff6d8', transparent: true, opacity: 0 })); ex.position.copy(ep); ex.lookAt(ep.clone().sub(es.t)); scene.add(ex); G.exit = { m: ex, p: ep, open: false };
  // árvores simples enquanto o modelo baixado carrega (ou se ele falhar)
  const tg = new T.ConeGeometry(1, 1, 7); tg.translate(0, .5, 0); const trunkG = new T.CylinderGeometry(.12, .18, 1, 6); trunkG.translate(0, .5, 0); const nt = lite ? 70 : 140;
  const ti = new T.InstancedMesh(tg, new T.MeshStandardMaterial({ color: '#3f7a3a', roughness: .9, flatShading: true }), nt), tt = new T.InstancedMesh(trunkG, new T.MeshStandardMaterial({ color: '#5a3f2a' }), nt);
  G.treeSpots = []; for (let k = 0; k < (lite ? 150 : 300); k++) { const u = rnd(), i = Math.round(u * (C.N - 1)), s = C.S[i], side = rnd() < .5 ? -1 : 1, d = side * (s.w + .5 + rnd() * rnd() * 15); const P = s.p.clone().addScaledVector(s.r, d); P.y = C.groundY(i, d) - .2; if (u > .8 && u < .93 && Math.abs(d) < s.w + 2) continue; G.treeSpots.push({ P, h: 7 + rnd() * 8, r: rnd() * 6.3, k: rnd() }); }
  G.treeSpots.slice(0, nt).forEach((t, k) => { m4.compose(t.P.clone().setY(t.P.y + t.h * .3), qt.setFromEuler(new T.Euler(0, t.r, 0)), sc.set(t.h * .28, t.h * .75, t.h * .28)); ti.setMatrixAt(k, m4); m4.compose(t.P, qt, sc.set(t.h * .6, t.h * .35, t.h * .6)); tt.setMatrixAt(k, m4); });
  ti.castShadow = tt.castShadow = !lite; scene.add(ti, tt); G.simpleTrees = [ti, tt];
}
function loadForestModels(G) { if (!T.GLTFLoader) return; const ld = new T.GLTFLoader(), me = G, U = window.LUME_GLB || {};
  ld.load(U.arvores || 'arte/modelos/floresta/arvores.glb', g => { if (G !== me || me.stop) return; forestTrees(me, g.scene); }, undefined, () => { });
  ld.load(U.pedras || 'arte/modelos/caverna/pedras.glb', g => { if (G !== me || me.stop) return; rocks(me, g.scene); }, undefined, () => { }); }
function forestTrees(G, root) { const { scene, q } = G, lite = q === 'low', parts = {}; root.updateMatrixWorld(true); root.traverse(o => { if (o.isMesh) { const n = (o.name + ' ' + (o.parent && o.parent.name)).toLowerCase(); const k = n.includes('pinheiro') ? 'pinheiro' : n.includes('rosa') ? 'rosa' : 'arvore'; if (!parts[k]) { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); parts[k] = { g, m: o.material }; } } });
  const kinds = Object.keys(parts); if (!kinds.length) return; G.simpleTrees.forEach(m => scene.remove(m));
  const spots = G.treeSpots.slice(0, lite ? 90 : q === 'mid' ? 150 : 230), by = {}; spots.forEach(t => { const k = t.k < .45 ? 'pinheiro' : t.k < .88 ? 'arvore' : 'rosa'; (by[parts[k] ? k : kinds[0]] = by[parts[k] ? k : kinds[0]] || []).push(t); });
  const m4 = new T.Matrix4(), qt = new T.Quaternion(), sc = new V3();
  Object.entries(by).forEach(([k, list]) => { const im = new T.InstancedMesh(parts[k].g, parts[k].m, list.length); list.forEach((t, j) => { const h = t.h * (k === 'pinheiro' ? 1.25 : 1); m4.compose(t.P, qt.setFromEuler(new T.Euler(0, t.r, 0)), sc.set(h, h, h)); im.setMatrixAt(j, m4); }); im.castShadow = !lite; im.receiveShadow = false; if (G.W) { [].concat(im.material).forEach(m => { if (!m.userData.sway) { G.treeMs = G.treeMs || []; G.treeMs.push(m); climaSway(m, .035); } }); seasonApply(G); } scene.add(im); }); }

/* ---------- personagens da floresta ---------- */
function makeCapivara() { const g = new T.Group(), fur = new T.MeshStandardMaterial({ color: '#6a3e20', roughness: .9 }), dark = new T.MeshStandardMaterial({ color: '#3a2416' });
  const body = new T.Mesh(new T.SphereGeometry(1, 18, 12), fur); body.scale.set(.95, .8, 1.4); body.position.y = .9; g.add(body);
  const head = new T.Mesh(new T.BoxGeometry(.8, .75, 1), fur); head.position.set(0, 1.35, 1.35); g.add(head); const nose = new T.Mesh(new T.BoxGeometry(.7, .5, .3), new T.MeshStandardMaterial({ color: '#6a4026' })); nose.position.set(0, 1.25, 1.9); g.add(nose);
  for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.07, 8, 6), dark); e.position.set(s * .3, 1.5, 1.7); g.add(e); const ear = new T.Mesh(new T.SphereGeometry(.13, 8, 6), fur); ear.position.set(s * .3, 1.8, 1.15); g.add(ear);
    for (const z of [-.7, .7]) { const l = new T.Mesh(new T.CylinderGeometry(.16, .16, .6, 8), fur); l.position.set(s * .5, .3, z); g.add(l); } }
  const bird = new T.Mesh(new T.SphereGeometry(.17, 10, 8), new T.MeshStandardMaterial({ color: '#ffd23a', emissive: '#7a5a00', emissiveIntensity: .4 })); bird.position.set(0, 1.9, 1.3); g.add(bird); const bk = new T.Mesh(new T.ConeGeometry(.05, .14, 6), new T.MeshStandardMaterial({ color: '#ff8a2a' })); bk.rotation.x = Math.PI / 2; bk.position.set(0, 1.92, 1.48); g.add(bk);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
function makeJabuti() { const g = new T.Group(), shell = new T.Mesh(new T.SphereGeometry(1.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: '#5f6a2e', roughness: .7, flatShading: true })); shell.scale.set(1, .8, 1.2); shell.position.y = .35; g.add(shell);
  const rim = new T.Mesh(new T.TorusGeometry(1.08, .1, 6, 20), new T.MeshStandardMaterial({ color: '#c9a24a' })); rim.rotation.x = Math.PI / 2; rim.scale.set(1, 1.2, 1); rim.position.y = .38; g.add(rim);
  const skin = new T.MeshStandardMaterial({ color: '#8f8a5a' }), head = new T.Mesh(new T.SphereGeometry(.38, 12, 10), skin); head.position.set(0, .7, 1.45); g.add(head); const neck = new T.Mesh(new T.CylinderGeometry(.2, .25, .5, 8), skin); neck.rotation.x = 1; neck.position.set(0, .5, 1.15); g.add(neck);
  for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.06, 8, 6), new T.MeshBasicMaterial({ color: '#1a1208' })); e.position.set(s * .17, .8, 1.75); g.add(e); for (const z of [-.7, .7]) { const l = new T.Mesh(new T.CylinderGeometry(.18, .2, .35, 8), skin); l.position.set(s * .8, .17, z); g.add(l); } }
  const hat = new T.Mesh(new T.CylinderGeometry(.5, .55, .08, 16), new T.MeshStandardMaterial({ color: '#e6c870' })), top = new T.Mesh(new T.CylinderGeometry(.24, .28, .25, 14), hat.material); hat.position.set(0, 1.05, 1.45); top.position.set(0, 1.2, 1.45); g.add(hat, top);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
function makeCurupira(real = true) { const g = new T.Group(), skin = new T.MeshStandardMaterial({ color: '#8a4a26', roughness: .7, emissive: '#000000', emissiveIntensity: 1 }), leaf = new T.MeshStandardMaterial({ color: '#3f8a2a', roughness: .8, flatShading: true });
  for (const s of [-1, 1]) { const leg = new T.Mesh(new T.CylinderGeometry(.13, .16, 1.1, 8), skin); leg.position.set(s * .25, .55, 0); g.add(leg);
    // os pés virados para trás (só no Curupira de verdade)
    const foot = new T.Mesh(new T.BoxGeometry(.24, .14, .55), skin); foot.position.set(s * .25, .07, real ? -.2 : .2); g.add(foot);
    const arm = new T.Mesh(new T.CylinderGeometry(.09, .11, 1, 8), skin); arm.position.set(s * .55, 1.55, 0); arm.rotation.z = s * .35; g.add(arm); }
  const torso = new T.Mesh(new T.CylinderGeometry(.33, .28, .9, 10), skin); torso.position.y = 1.55; g.add(torso);
  const skirt = new T.Mesh(new T.ConeGeometry(.6, .6, 9, 1, true), leaf); skirt.position.y = 1.05; g.add(skirt);
  const head = new T.Mesh(new T.SphereGeometry(.36, 14, 10), skin); head.position.y = 2.25; g.add(head);
  const eyeM = new T.MeshBasicMaterial({ color: '#ffe066' }); for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.06, 8, 6), eyeM); e.position.set(s * .13, 2.3, .31); g.add(e); }
  const hairM = new T.MeshStandardMaterial({ color: '#c02a00', emissive: '#ff3a00', emissiveIntensity: 1, roughness: .5 }), hair = new T.Group(); for (let k = 0; k < 11; k++) { const c = new T.Mesh(new T.ConeGeometry(.13, .7 + Math.random() * .35, 6), hairM), a = k / 11 * 6.28; c.position.set(Math.cos(a) * .22, 2.6, Math.sin(a) * .22 - .05); c.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); hair.add(c); } g.add(hair);
  const L = new T.PointLight('#ff7a30', real ? .9 : .4, 12, 2); L.position.set(0, 3.6, 1.2); g.add(L);
  g.scale.setScalar(1.6); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return { g, body: torso, skin, hair, hairM }; }

/* ---------- montagem da floresta ---------- */
function setupForest(G) { const { C, scene, D } = G;
  [.02, .34, .69].forEach((u, k) => { const p = place(C, u, k ? (k % 2 ? 4 : -4) : 3.5), g = new T.Group(); const st = new T.Mesh(new T.CylinderGeometry(.5, .7, .5, 10), new T.MeshStandardMaterial({ color: '#6a5a48', roughness: .9 })); st.position.y = .25; g.add(st);
    const f = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,180,90'), color: '#ffb060', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); f.scale.set(1.8, 2.4, 1); f.position.y = 1.2; g.add(f); const L = new T.PointLight('#ffa050', k === 0 ? 1.6 : .3, 12); L.position.y = 1.4; g.add(L);
    g.position.copy(p); scene.add(g); G.cps.push({ p, g, f, L, on: k === 0, u }); });
  // gaiolas de espinhos com vagalumes presos (algumas no alto, precisa voar)
  const vine = new T.MeshStandardMaterial({ color: '#2c3a1a', roughness: .8 }), thorn = new T.MeshStandardMaterial({ color: '#4a2a1a' });
  [[.15, -1, 0], [.26, 1, 6], [.45, -1, 0], [.55, 1, 7], [.63, -1, 4]].forEach(([u, sd, up]) => { const i = Math.round(u * (C.N - 1)), s = C.S[i], d = sd * s.w * .55, p = place(C, u, d, up), g = new T.Group();
    if (up) { const trunk = new T.Mesh(new T.CylinderGeometry(.7, 1, up + 1.6, 9), new T.MeshStandardMaterial({ color: '#5a3f2a', roughness: .95 })); trunk.position.y = (up + 1.6) / 2 - up - .2; g.add(trunk); const pad = new T.Mesh(new T.CylinderGeometry(1.8, 1.4, .3, 12), new T.MeshStandardMaterial({ color: '#4f7a34' })); pad.position.y = .05; g.add(pad); }
    const cage = new T.Group(); for (let k = 0; k < 4; k++) { const r = new T.Mesh(new T.TorusGeometry(.9, .08, 6, 18), vine); r.rotation.y = k * Math.PI / 4; cage.add(r); } for (let k = 0; k < 14; k++) { const t = new T.Mesh(new T.ConeGeometry(.07, .35, 5), thorn), a = Math.random() * 6.28, b = Math.random() * 3.1; t.position.set(Math.sin(b) * Math.cos(a) * .95, Math.cos(b) * .95, Math.sin(b) * Math.sin(a) * .95); t.lookAt(t.position.clone().multiplyScalar(2)); t.rotateX(Math.PI / 2); cage.add(t); }
    cage.position.y = 1.6; g.add(cage);
    const m = new T.MeshStandardMaterial({ color: '#7a6a30', emissive: '#ffd040', emissiveIntensity: .25 }), c = new T.Mesh(new T.SphereGeometry(.22, 12, 10), m); c.position.y = 1.6; g.add(c);
    const L = new T.PointLight('#ffd060', .25, 6); L.position.y = 1.6; g.add(L); g.position.copy(p); scene.add(g); G.qc.push({ p: p.clone().setY(p.y + 1.6), g, c, m, L, cage, on: false }); });
  // parede de espinhos no fim da trilha
  { const u = .745, i = Math.round(u * (C.N - 1)), s = C.S[i], g = new T.Group(), w = s.w * 2.2, h = 9; const wall = new T.Group();
    for (let k = 0; k < 34; k++) { const r = new T.Mesh(new T.TorusGeometry(1 + Math.random() * 1.6, .18, 6, 14), vine); r.position.set((Math.random() - .5) * w, Math.random() * h, (Math.random() - .5) * .8); r.rotation.set(Math.random() * 3, Math.random() * 3, 0); wall.add(r); }
    for (let k = 0; k < 70; k++) { const t = new T.Mesh(new T.ConeGeometry(.12, .7, 5), thorn); t.position.set((Math.random() - .5) * w, Math.random() * h, (Math.random() - .5) * 1.4); t.rotation.set(Math.random() * 6, 0, Math.random() * 6); wall.add(t); }
    const back = new T.Mesh(new T.BoxGeometry(w, h, .4), new T.MeshStandardMaterial({ color: '#1f2a14', roughness: 1 })); back.position.y = h / 2; wall.add(back); g.add(wall);
    const runes = []; for (let k = 0; k < 5; k++) { const r = new T.Mesh(new T.SphereGeometry(.4, 10, 8), new T.MeshBasicMaterial({ color: '#3a3a20' })); r.position.set((k - 2) * 1.5, 3.4, .7); g.add(r); runes.push(r); }
    g.position.copy(place(C, u, 0)); g.position.y -= .5; g.lookAt(g.position.clone().add(s.t)); scene.add(g); G.gate = { g, i, runes, open: 0, y0: g.position.y, h }; }
  { const v = makeCapivara(), p = place(C, .045, -4.5); v.position.copy(p); v.lookAt(place(C, .03, 0)); scene.add(v); G.npcs.push({ id: 'capi', n: 'Dona Capivara', g: v, p, r: 3.8 }); }
  { const t = makeJabuti(), p = place(C, .715, 4.2); t.position.copy(p); t.lookAt(place(C, .7, 0)); scene.add(t); G.npcs.push({ id: 'jabu', n: 'Seu Jabuti', g: t, p, r: 3.4 }); }
  loadKit(G, ['boi', 'porco', 'cachorro', 'gato', 'coelho', 'passarinho', 'aguia', 'borboleta', 'pisca', 'lua', 'peixe'], K => { kitForest(G, K); swimFish(G, K); });
  [.09, .13, .19, .23, .3, .37, .41, .49, .52, .58, .61, .66, .7].forEach((u, k) => spawnShadow(u, (k % 3 - 1) * 3, null, 'espinho'));
  { const cu = makeCurupira(true); cu.g.position.copy(place(C, .87, 0)); cu.g.visible = false; scene.add(cu.g); G.boss = { ...cu, hp: 38 * D.ehp, max: 38 * D.ehp, st: 'run', t: 0, slamT: 6, shotT: 4, dashT: 3, half: false, li: Math.round(.87 * (C.N - 1)), ang: 0 }; G.clones = []; }
  loadForestModels(G);
}
function freeFirefly(c) { c.g.remove(c.cage); burst(c.p, '#ffe060', 36); c.m.color.set('#fff2a0'); c.m.emissive.set('#ffd040'); c.m.emissiveIntensity = 2.2; c.L.intensity = 2; c.fly = { a: Math.random() * 6.28, r: 1.4 + Math.random() * .8 }; G.followers = (G.followers || []).concat(c); }
function curupiraTick(dt) { const B = G.boss, P = G.pl, C = G.C, g = B.g, t = G.t, D = G.D; B.t += dt; B.slamT -= dt; B.shotT -= dt; B.dashT -= dt; B.hurt = (B.hurt || 0) - dt;
  const lo = confine(C, g.position, 1.5, B.li); B.li = lo.i; const gy = C.groundY(lo.i, lo.d);
  B.hairM.emissiveIntensity = .9 + Math.sin(t * 17) * .25 + Math.sin(t * 11) * .15; B.hair.rotation.y += dt * .8;
  if (B.st === 'run') { B.ang += dt * 1.1 * D.spd; const tgt = P.p.clone().add(new V3(Math.cos(B.ang) * 8, 0, Math.sin(B.ang) * 8)), dir = tgt.sub(g.position).setY(0), l = dir.length(); if (l > .2) { dir.normalize(); g.position.addScaledVector(dir, Math.min(l, 9 * D.spd * dt)); g.rotation.y = Math.atan2(dir.x, dir.z); }
    g.position.y = lerp(g.position.y, gy, dt * 10); stepPrints(B, dt);
    if (B.dashT <= 0) { B.st = 'dash'; B.t = 0; B.dir = P.p.clone().sub(g.position).setY(0).normalize(); tone(500, 200, .4, .15, 'sawtooth'); }
    else if (B.slamT <= 0) { B.st = 'up'; B.t = 0; tone(150, 500, .7, .18, 'triangle'); }
    else if (B.shotT <= 0) { B.shotT = 5 / D.spd; for (let k = -2; k <= 2; k++) { const o = new T.Mesh(new T.ConeGeometry(.18, .6, 6), new T.MeshBasicMaterial({ color: '#7aff5a' })), d2 = P.p.clone().sub(g.position).normalize().applyAxisAngle(new V3(0, 1, 0), k * .22); o.position.copy(g.position).add(new V3(0, 3, 0)); o.lookAt(o.position.clone().add(d2)); o.rotateX(Math.PI / 2); G.scene.add(o); G.shots.push({ m: o, v: d2.multiplyScalar(11 * D.spd), t: 0 }); } tone(700, 300, .25, .1, 'square'); } }
  else if (B.st === 'dash') { g.position.addScaledVector(B.dir, 22 * D.spd * dt); g.rotation.y = Math.atan2(B.dir.x, B.dir.z); g.position.y = gy; stepPrints(B, dt * 3); if (B.t > .6) { B.st = 'run'; B.dashT = (3.5 + Math.random() * 2) / D.spd; } }
  else if (B.st === 'up') { g.position.y = lerp(g.position.y, gy + 7, dt * 5); if (B.t > .8) { B.st = 'down'; B.t = 0; } }
  else if (B.st === 'down') { g.position.y -= 38 * dt; if (g.position.y <= gy) { g.position.y = gy; B.st = 'run'; B.slamT = (7 + Math.random() * 2) / D.spd; sBoom(); G.shake = .5; vib(100);
      const ring = new T.Mesh(new T.TorusGeometry(1, .3, 6, 40), new T.MeshBasicMaterial({ color: '#6aff4a', transparent: true, opacity: .8, blending: T.AdditiveBlending })); ring.rotation.x = Math.PI / 2; ring.position.copy(g.position).setY(gy + .3); G.scene.add(ring); G.waves = G.waves || []; G.waves.push({ m: ring, r: 1, c: ring.position.clone(), hit: false }); } }
  if (P.p.distanceTo(g.position.clone().setY(g.position.y + 2)) < 2.6 && (B.cd = (B.cd || 0) - dt) <= 0) { B.cd = 1; hurt(16, g.position); }
  // cópias (ilusões) depois da metade da vida
  if (B.half) { B.cloneT = (B.cloneT || 0) - dt; if (B.cloneT <= 0 && G.clones.length < 2) { B.cloneT = 9; const c = makeCurupira(false); c.g.position.copy(g.position); G.scene.add(c.g); G.clones.push({ ...c, ang: B.ang + (G.clones.length ? 2.1 : -2.1), alive: true }); burst(g.position, '#ff8a30', 20); } }
  G.clones = G.clones.filter(c => { if (!c.alive) return false; c.ang += dt * 1.1 * D.spd; const tgt = P.p.clone().add(new V3(Math.cos(c.ang) * 8, 0, Math.sin(c.ang) * 8)), dir = tgt.sub(c.g.position).setY(0), l = dir.length(); if (l > .2) { dir.normalize(); c.g.position.addScaledVector(dir, Math.min(l, 9 * D.spd * dt)); c.g.rotation.y = Math.atan2(dir.x, dir.z); } const lc = locate(C, c.g.position, B.li); c.g.position.y = C.groundY(lc.i, lc.d); c.hairM.emissiveIntensity = B.hairM.emissiveIntensity; return true; });
  bossFx(dt); const k = B.hurt > 0 ? 1 : 0; B.skin.emissive.setRGB(k, k, k); G.ui.querySelector('.boss .bar i').style.width = Math.max(0, B.hp / B.max * 100) + '%'; }
function stepPrints(B, dt) { B.pt = (B.pt || 0) - dt; if (B.pt > 0) return; B.pt = .22; const g = B.g, f = new T.Mesh(new T.PlaneGeometry(.35, .7), new T.MeshBasicMaterial({ color: '#ff7a20', transparent: true, opacity: .8, blending: T.AdditiveBlending, depthWrite: false }));
  f.rotation.x = -Math.PI / 2; f.rotation.z = -g.rotation.y + Math.PI; f.position.copy(g.position); f.position.y += .08; G.scene.add(f); G.fx.push({ m: f, t: 0, T: 2.5, r: 0, print: true }); }
function curupiraHit(P, R) { // acertar uma cópia faz ela sumir
  let hitClone = false; G.clones.forEach(c => { if (c.alive && c.g.position.distanceTo(P.p) < R + 2) { c.alive = false; G.scene.remove(c.g); burst(c.g.position.clone().setY(c.g.position.y + 2), '#7aff5a', 30); hitClone = true; } });
  if (hitClone) { tone(900, 1500, .3, .1, 'triangle'); msg('Era uma ilusão!', 'O de verdade tem os pés virados para trás', 1600); } }

/* ================= clima: horários, estações, tempo e nuvens ================= */
// hora, céu topo, céu meio, céu baixo, cor do sol, força do sol, hemi céu, hemi chão, força hemi, neblina
const HORAS = [
  [0, '#04071a', '#0c1430', '#080c18', '#ffffff', 0, '#3a4a8a', '#0c100a', .2, '#0c1226'],
  [4.5, '#070b24', '#161a3a', '#0a0e1c', '#ffffff', 0, '#3a4a8a', '#0c100a', .2, '#101630'],
  [5.6, '#1a2450', '#6a4a6a', '#2a2a3a', '#ff8a5a', 0, '#6a6aa0', '#1a1a14', .28, '#4a3a50'],
  [6.5, '#3a5aa8', '#ff9a6a', '#7a6a6a', '#ff9a5a', .7, '#b0a0c0', '#3a3020', .42, '#d8a888'],
  [8.5, '#4a8ae0', '#bfe0ff', '#9ab8a0', '#ffe6c0', 1.05, '#cfe4ff', '#2c4a20', .48, '#c0d8d0'],
  [12, '#2a6ee0', '#a8d4ff', '#a0c0a8', '#fff6e8', 1.3, '#d8ecff', '#34522a', .52, '#c8dcd8'],
  [15.5, '#3a7ad0', '#e8d8b0', '#9fb59a', '#ffe0b0', 1.15, '#cfe4ff', '#2c4a20', .48, '#c8d4b8'],
  [17.6, '#2a4a90', '#ff8a50', '#7a5a5a', '#ff7a40', .75, '#c0a0a0', '#3a2a1a', .4, '#d89a78'],
  [18.6, '#1a2460', '#a04a5a', '#2a2030', '#ff5a30', .15, '#6a5a90', '#1a1410', .28, '#5a3a50'],
  [19.6, '#0c1238', '#2a2448', '#10101e', '#ffffff', 0, '#3a4a8a', '#0c100a', .22, '#1a1a34'],
  [24, '#04071a', '#0c1430', '#080c18', '#ffffff', 0, '#3a4a8a', '#0c100a', .2, '#0c1226']].map(r => [r[0], ...r.slice(1, 5).map(c => new T.Color(c)), r[5], new T.Color(r[6]), new T.Color(r[7]), r[8], new T.Color(r[9])]);
const TEMPO = { sol: { n: 'Sol', i: '☀️', cl: .12 }, nublado: { n: 'Nublado', i: '☁️', cl: .8 }, chuva: { n: 'Chuva', i: '🌧️', cl: .92, rain: .75 }, tempestade: { n: 'Tempestade', i: '⛈️', cl: 1, rain: 1, storm: 1 }, neblina: { n: 'Neblina', i: '🌫️', cl: .55, fog: 1 }, neve: { n: 'Neve', i: '❄️', cl: .85, snow: 1 } };
const ESTA = [{ n: 'Primavera', i: '🌸', p: { sol: .45, nublado: .2, chuva: .25, neblina: .1 } }, { n: 'Verão', i: '🌞', p: { sol: .55, nublado: .12, chuva: .15, tempestade: .18 } }, { n: 'Outono', i: '🍂', p: { sol: .3, nublado: .3, chuva: .2, neblina: .2 } }, { n: 'Inverno', i: '⛄', p: { sol: .3, nublado: .25, neve: .35, neblina: .1 } }];
const HORA_OPTS = [['ciclo', 'O dia passa sozinho'], ['real', 'Igual ao relógio do aparelho'], ['3', 'Madrugada'], ['6.2', 'Nascer do sol'], ['9', 'Manhã'], ['12', 'Meio-dia'], ['15', 'Tarde'], ['18', 'Pôr do sol'], ['21', 'Noite'], ['0', 'Meia-noite']];
const brSeason = () => { const m = new Date().getMonth(); return m === 11 || m < 2 ? 1 : m < 5 ? 2 : m < 8 ? 3 : 0; }; // estações do Brasil
const periodo = h => h < 1 || h >= 23 ? 'Meia-noite' : h < 5 ? 'Madrugada' : h < 7 ? 'Nascer do sol' : h < 11 ? 'Manhã' : h < 13 ? 'Meio-dia' : h < 17 ? 'Tarde' : h < 19 ? 'Pôr do sol' : 'Noite';
const hsh = k => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function lsave(f) { let s = {}; try { s = JSON.parse(localStorage.getItem('lume') || '{}'); } catch (e) { } f(s); try { localStorage.setItem('lume', JSON.stringify(s)); } catch (e) { } }
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; }

function climaInit(G) { let sv = {}; try { sv = JSON.parse(localStorage.getItem('lume') || '{}'); } catch (e) { }
  const cfg = Object.assign({ hora: 'ciclo', est: 'auto', tempo: 'auto', min: 12 }, sv.clima || {}), ck = sv.climaT || { t: 7.5, day: 0, s0: brSeason() };
  const W = G.W = { cfg, t: ck.t, day: ck.day, s0: ck.s0 ?? brSeason(), season: 0, sPrev: -1, sBlend: 1, weather: 'sol', wTimer: 30, cur: { cl: .12, rain: 0, snow: 0, fog: 0, storm: 0 }, wet: 0, snowAcc: 0, wind: .3, flash: 0, night: 0, dayK: 1,
    fx: { espd: 1, det: 13, rech: 1, grip: 1 }, lumeK: 1, per: '', hudT: 0, saveT: 0, u: { uTime: { value: 0 }, uWind: { value: .4 } }, v: {}, said: {}, prevRain: 0, rainbow: 0, boltT: 8, warned: false };
  W.season = seasonNow(W); W.weather = cfg.tempo !== 'auto' ? cfg.tempo : pickWeather(W.season); setCurTo(W);
  // relógio na tela
  const clk = G.ui.querySelector('.clk'); clk.onclick = e => { e.stopPropagation(); climaPanel(); };
  if (!G.C.open) return; // na caverna só o relógio
  const { scene, q } = G, lite = q === 'low', v = W.v;
  // céu novo com sol, estrelas e nuvens
  G.sky.material = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new T.Color() }, mid: { value: new T.Color() }, bot: { value: new T.Color() }, sunCol: { value: new T.Color() }, sunDir: { value: new V3(0, 1, 0) }, stars: { value: 0 }, time: { value: 0 }, cloud: { value: 0 }, flash: { value: 0 } },
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 top,mid,bot,sunCol,sunDir;uniform float stars,time,cloud,flash;varying vec3 vP;
      float h1(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
      void main(){vec3 d=normalize(vP);float h=d.y;vec3 c=h>0.?mix(mid,top,pow(clamp(h*1.6,0.,1.),.7)):mix(mid,bot,clamp(-h*4.,0.,1.));
        float sd=max(dot(d,sunDir),0.);c+=sunCol*(pow(sd,6.)*.3+pow(sd,90.)*.6)*(1.-cloud*.75);
        if(stars>.01&&h>0.){vec3 q=floor(d*280.);float s=step(.9968,h1(q));float tw=.55+.45*sin(time*(2.+h1(q+3.)*4.)+h1(q+1.)*40.);c+=vec3(.9,.95,1.)*s*tw*stars*(1.-cloud)*smoothstep(0.,.25,h);
          float mw=exp(-pow((d.x*.6+d.z*.8)*3.2,2.))*smoothstep(.05,.6,h);c+=vec3(.12,.12,.2)*mw*stars*(1.-cloud);}
        c=mix(c,vec3(.85,.88,1.),flash);gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }` });
  G.sky.renderOrder = -10; G.sky.frustumCulled = false;
  // lua com fases
  const phase = W.day % 8; v.moon = new T.Sprite(new T.SpriteMaterial({ map: canvasTex(128, 128, (x, w) => { x.fillStyle = '#f2f0e6'; x.beginPath(); x.arc(64, 64, 50, 0, 6.28); x.fill(); x.fillStyle = 'rgba(150,150,140,.35)'; [[48, 50, 10], [78, 70, 7], [60, 86, 8], [82, 44, 5]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, 6.28); x.fill(); });
    if (phase !== 4) { x.globalCompositeOperation = 'destination-out'; const off = (phase < 4 ? 1 - phase / 4 : (phase - 4) / 4) * 100 * (phase < 4 ? 1 : -1); x.beginPath(); x.arc(64 - off, 64, 52, 0, 6.28); x.fill(); } }), transparent: true, depthWrite: false, fog: false })); v.moon.scale.set(22, 22, 1); scene.add(v.moon);
  const mg = new T.Sprite(new T.SpriteMaterial({ map: glowTex('170,190,255'), transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending, opacity: .5 })); mg.scale.set(70, 70, 1); scene.add(mg); v.moonGlow = mg;
  // nuvens
  const puff = canvasTex(128, 128, (x) => { for (let k = 0; k < 9; k++) { const cx = 30 + Math.random() * 68, cy = 40 + Math.random() * 48, r = 18 + Math.random() * 26, g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.6, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } });
  v.clouds = []; const NC = lite ? 12 : 30; for (let k = 0; k < NC; k++) { const g = new T.Group(), m = new T.SpriteMaterial({ map: puff, transparent: true, depthWrite: false, fog: false, opacity: 0 }), np = lite ? 4 : 7;
    for (let j = 0; j < np; j++) { const s = new T.Sprite(m), z = 22 + Math.random() * 26; s.scale.set(z * 1.6, z, 1); s.position.set((Math.random() - .5) * 60, (Math.random() - .5) * 8, (Math.random() - .5) * 30); g.add(s); }
    g.userData = { a: hsh(k) * 6.28, R: 120 + hsh(k + 9) * 110, h: 55 + hsh(k + 3) * 40, m }; scene.add(g); v.clouds.push(g); }
  // aurora (inverno, noite)
  const aur = canvasTex(4, 128, (x, w, h) => { const g = x.createLinearGradient(0, h, 0, 0); g.addColorStop(0, 'rgba(60,255,160,0)'); g.addColorStop(.25, 'rgba(60,255,160,.8)'); g.addColorStop(.6, 'rgba(120,120,255,.5)'); g.addColorStop(1, 'rgba(200,80,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  v.aurora = []; for (let k = 0; k < 3; k++) { const m = new T.Mesh(new T.PlaneGeometry(300, 60, 40, 1), new T.MeshBasicMaterial({ map: aur, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); m.userData.base = m.geometry.attributes.position.array.slice(); m.userData.k = k; scene.add(m); v.aurora.push(m); }
  // arco-íris
  const rb = canvasTex(256, 256, (x) => { const cs = ['#ff3030', '#ff9a20', '#ffe830', '#40d040', '#3090ff', '#4a40c0', '#9a40d0']; cs.forEach((c, i) => { x.strokeStyle = c; x.lineWidth = 2.6; x.globalAlpha = .9; x.beginPath(); x.arc(128, 128, 111 + i * 2.4, 0, 6.28); x.stroke(); }); });
  v.rainbow = new T.Mesh(new T.CircleGeometry(160, 64, 0, Math.PI), new T.MeshBasicMaterial({ map: rb, transparent: true, opacity: 0, depthWrite: false, fog: false, side: T.DoubleSide })); scene.add(v.rainbow);
  // chuva
  const NR = lite ? 700 : 2400, rp = new Float32Array(NR * 6); for (let k = 0; k < NR; k++) { rp[k * 6] = (Math.random() - .5) * 50; rp[k * 6 + 1] = Math.random() * 30; rp[k * 6 + 2] = (Math.random() - .5) * 50; }
  const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(rp, 3)); v.rain = new T.LineSegments(rg, new T.LineBasicMaterial({ color: '#a8c4e8', transparent: true, opacity: 0, depthWrite: false })); v.rain.frustumCulled = false; v.rainN = NR; scene.add(v.rain);
  v.splash = []; const sg = new T.RingGeometry(.06, .13, 12); sg.rotateX(-Math.PI / 2); for (let k = 0; k < 40; k++) { const m = new T.Mesh(sg, new T.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0, depthWrite: false })); m.userData.t = 1; scene.add(m); v.splash.push(m); }
  // neve
  const NS = lite ? 600 : 2000, sp = new Float32Array(NS * 3); for (let k = 0; k < NS; k++) { sp[k * 3] = (Math.random() - .5) * 50; sp[k * 3 + 1] = Math.random() * 30; sp[k * 3 + 2] = (Math.random() - .5) * 50; }
  const sgeo = new T.BufferGeometry(); sgeo.setAttribute('position', new T.BufferAttribute(sp, 3)); v.snow = new T.Points(sgeo, new T.PointsMaterial({ size: .22, map: glowTex('255,255,255'), transparent: true, opacity: 0, depthWrite: false, color: '#ffffff' })); v.snow.frustumCulled = false; v.snowN = NS; v.snowSeed = Float32Array.from({ length: NS }, () => Math.random() * 6.28); scene.add(v.snow);
  // folhas e pétalas caindo
  const NL = lite ? 150 : 420, lp = new Float32Array(NL * 3), lc = new Float32Array(NL * 3); for (let k = 0; k < NL; k++) { lp[k * 3] = (Math.random() - .5) * 40; lp[k * 3 + 1] = Math.random() * 14; lp[k * 3 + 2] = (Math.random() - .5) * 40; }
  const lgeo = new T.BufferGeometry(); lgeo.setAttribute('position', new T.BufferAttribute(lp, 3)); lgeo.setAttribute('color', new T.BufferAttribute(lc, 3));
  const leafTex = canvasTex(32, 32, (x) => { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(16, 16, 13, 7, .6, 0, 6.28); x.fill(); });
  v.leaves = new T.Points(lgeo, new T.PointsMaterial({ size: .2, map: leafTex, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, alphaTest: .1 })); v.leaves.frustumCulled = false; v.leavesN = NL; v.leafSeed = Float32Array.from({ length: NL }, () => Math.random() * 6.28); scene.add(v.leaves); v.leafSeason = -1;
  // poças
  const C = G.C; v.puddles = []; for (let k = 0; k < (lite ? 10 : 18); k++) { const u = .03 + hsh(k + 40) * .94, i = Math.round(u * (C.N - 1)), d = (hsh(k + 41) - .5) * 5, m = new T.Mesh(new T.CircleGeometry(.8 + hsh(k) * 1.4, 20), new T.MeshStandardMaterial({ color: '#1a2a3a', metalness: .9, roughness: .06, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    m.rotation.x = -Math.PI / 2; m.scale.y = .7 + hsh(k + 2) * .5; m.position.copy(place(C, u, d)); m.position.y += .04; scene.add(m); v.puddles.push(m); }
  // neve acumulada no chão (cobertura)
  v.snowCover = new T.Mesh(C.mesh.geometry, new T.MeshStandardMaterial({ color: '#f4f8ff', roughness: .85, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, side: T.DoubleSide })); scene.add(v.snowCover);
  // bonecos de neve
  v.snowmen = [.12, .4, .66].map((u, k) => { const g = new T.Group(), w = new T.MeshStandardMaterial({ color: '#f6f8ff', roughness: .9 }); [[0, .7, .7], [0, 1.65, .5], [0, 2.35, .35]].forEach(([x, y, r]) => { const b = new T.Mesh(new T.SphereGeometry(r, 14, 10), w); b.position.set(x, y, 0); b.castShadow = true; g.add(b); });
    const nose = new T.Mesh(new T.ConeGeometry(.07, .35, 8), new T.MeshStandardMaterial({ color: '#ff7a1a' })); nose.rotation.x = Math.PI / 2; nose.position.set(0, 2.35, .45); g.add(nose); const em = new T.MeshBasicMaterial({ color: '#1a1a1a' }); for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.05, 6, 4), em); e.position.set(s * .12, 2.45, .3); g.add(e); }
    const hat = new T.Mesh(new T.CylinderGeometry(.22, .25, .35, 12), new T.MeshStandardMaterial({ color: '#2a2a3a' })); hat.position.y = 2.75; g.add(hat); const sc = new T.Mesh(new T.TorusGeometry(.42, .08, 6, 16), new T.MeshStandardMaterial({ color: ['#e0303a', '#3a7ae0', '#30b050'][k] })); sc.rotation.x = Math.PI / 2; sc.position.y = 2; g.add(sc);
    const i = Math.round(u * (C.N - 1)), d = (k % 2 ? 1 : -1) * C.S[i].w * .5; g.position.copy(place(C, u, d)); g.lookAt(place(C, u - .02, 0)); g.scale.setScalar(.001); g.visible = false; scene.add(g); return g; });
  // montinhos de folhas (outono)
  { const n = lite ? 25 : 50, im = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ color: '#ffffff', roughness: .9, flatShading: true }), n), m4 = new T.Matrix4(), col = new T.Color();
    for (let k = 0; k < n; k++) { const u = hsh(k + 70), i = Math.round(u * (C.N - 1)), d = (hsh(k + 71) < .5 ? -1 : 1) * C.S[i].w * (.55 + hsh(k + 72) * .4), P = place(C, u, d); const z = .5 + hsh(k + 73) * .7; m4.compose(P, new T.Quaternion().setFromEuler(new T.Euler(0, hsh(k) * 6, 0)), new V3(z * 1.4, z * .35, z * 1.2)); im.setMatrixAt(k, m4); im.setColorAt(k, col.set(['#d8641a', '#c03a1a', '#e8a020', '#a05a20'][k % 4])); }
    im.visible = false; scene.add(im); v.piles = im; }
  // pássaros
  v.birds = []; const bm = new T.LineBasicMaterial({ color: '#2a2a30', transparent: true, opacity: 0 }); for (let k = 0; k < 8; k++) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3)); const l = new T.Line(g, bm); l.frustumCulled = false; l.userData = { a: hsh(k + 90) * 6.28, R: 14 + hsh(k + 91) * 25, h: 16 + hsh(k + 92) * 14, s: .25 + hsh(k + 93) * .2, ph: hsh(k) * 6 }; scene.add(l); v.birds.push(l); } v.birdM = bm;
  // borboletas
  v.flies = []; for (let k = 0; k < (lite ? 6 : 14); k++) { const g = new T.Group(), m = new T.MeshBasicMaterial({ color: ['#ffd23a', '#ff8ac8', '#7ad0ff', '#ffffff', '#ff9a4a'][k % 5], side: T.DoubleSide, transparent: true });
    for (const s of [-1, 1]) { const w = new T.Mesh(new T.PlaneGeometry(.22, .18), m); w.geometry.translate(.11, 0, 0); w.userData.s = s; if (s < 0) w.rotation.y = Math.PI; g.add(w); } g.userData = { a: hsh(k + 120) * 6.28, r: 3 + hsh(k + 121) * 9, h: .7 + hsh(k + 122) * 1.8, ph: hsh(k) * 9, m }; g.visible = false; scene.add(g); v.flies.push(g); }
  // estrelas cadentes e raios
  v.meteors = []; v.bolts = [];
  // grama e árvores balançando com o vento
  if (G.grass) climaSway(G.grass.material, .35);
  // sons de chuva e vento
  if (SFX.c) { const mk = (f, type, qv) => { const C2 = SFX.c, b = C2.createBuffer(1, C2.sampleRate * 2, C2.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = C2.createBufferSource(); s.buffer = b; s.loop = true; const fl = C2.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = qv; const g = C2.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(SFX.m); s.start(); return { s, g }; };
    try { v.sRain = mk(1400, 'bandpass', .4); v.sWind = mk(380, 'lowpass', .8); } catch (e) { } }
  v.sfxT = 0; v.crT = 1; v.owlT = 20; seasonApply(G, true);
}
function climaSway(m, k) { if (!m || m.userData.sway) return; m.userData.sway = 1; const U = G.W.u; m.onBeforeCompile = sh => { sh.uniforms.uTime = U.uTime; sh.uniforms.uWind = U.uWind;
  sh.vertexShader = 'uniform float uTime;uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float swH = max(position.y, 0.); vec2 swP = vec2(0.);
    #ifdef USE_INSTANCING
      swP = instanceMatrix[3].xz;
    #endif
    float swA = sin(uTime * (1.6 + uWind) + swP.x * .21 + swP.y * .17) + .4 * sin(uTime * 3.1 + swP.x * .5);
    transformed.x += swA * swH * swH * ${k.toFixed(3)} * (.3 + uWind); transformed.z += swA * swH * swH * ${(k * .6).toFixed(3)} * (.3 + uWind);`); }; m.needsUpdate = true; }
function seasonNow(W) { const e = W.cfg.est; if (e === 'auto') return (W.s0 + Math.floor(W.day / 2)) % 4; if (e === 'real') return brSeason(); return +e; }
function pickWeather(s) { const p = ESTA[s].p; let r = Math.random(), k; for (k in p) { r -= p[k]; if (r <= 0) return k; } return 'sol'; }
function setCurTo(W) { const tg = TEMPO[W.weather] || TEMPO.sol; ['cl', 'rain', 'snow', 'fog', 'storm'].forEach(k => W.cur[k] = tg[k] || 0); }
function seasonApply(G, now) { const W = G.W, s = W.season, col = new T.Color(); if (!G.C.open) return; const snow = W.snowAcc;
  const GR = [[.27, .62, .2], [.25, .7, .19], [.11, .62, .24], [.2, .18, .45]][s], BU = [[.3, .5, .22], [.28, .56, .19], [.06, .6, .3], [.25, .15, .42]][s];
  if (G.grass) { const n = G.grass.count; for (let k = 0; k < n; k++) { col.setHSL(GR[0] + (hsh(k) - .5) * .06, GR[1], GR[2] + hsh(k + 7) * .08); col.lerp(new T.Color(.85, .9, 1), snow * .8); G.grass.setColorAt(k, col); } G.grass.instanceColor.needsUpdate = true; }
  if (G.bushes) { const n = G.bushes.count; for (let k = 0; k < n; k++) { col.setHSL(BU[0] + (hsh(k + 3) - .5) * .07, BU[1], BU[2] + hsh(k + 5) * .1); col.lerp(new T.Color(.85, .9, 1), snow * .7); G.bushes.setColorAt(k, col); } G.bushes.instanceColor.needsUpdate = true; }
  if (G.flowers) G.flowers.count = Math.round(G.flowersN * [1, .85, .25, 0][s] * (1 - snow));
  const TT = ['#ffffff', '#eefde4', '#ffb070', '#e2eaff'][s]; (G.treeMs || []).forEach(m => { m.color.set(TT).lerp(new T.Color(1.7, 1.8, 1.9), snow * .6); });
  const L = W.v; if (L.piles) L.piles.visible = s === 2;
  if (L.leaves && L.leafSeason !== s) { L.leafSeason = s; const c = L.leaves.geometry.attributes.color, pal = s === 0 ? ['#ffc0e0', '#ffffff', '#ff8ac8'] : ['#d8641a', '#c03a1a', '#e8a020', '#a05a20']; for (let k = 0; k < L.leavesN; k++) { col.set(pal[k % pal.length]); c.setXYZ(k, col.r, col.g, col.b); } c.needsUpdate = true; } }

function climaTick(dt) { const W = G.W; if (!W) return; const P = G.pl, cfg = W.cfg, v = W.v, open = G.C.open;
  // relógio
  const h0 = W.t; if (cfg.hora === 'ciclo') W.t += dt * 24 / (cfg.min * 60); else if (cfg.hora === 'real') { const d = new Date(); W.t = d.getHours() + d.getMinutes() / 60; } else W.t = +cfg.hora;
  if (W.t >= 24) { W.t -= 24; W.day++; } if (cfg.hora === 'ciclo' && h0 > W.t + 12) { }
  const t = W.t, th = (t - 6) / 12 * Math.PI, sunDir = new V3(-Math.cos(th) * .85, Math.sin(th), -.4).normalize(), elev = sunDir.y;
  W.dayK = clamp((elev + .08) / .35, 0, 1); W.night = 1 - clamp((elev + .12) / .2, 0, 1);
  // estação
  const s = seasonNow(W); if (s !== W.season) { W.season = s; seasonApply(G); toast(ESTA[s].i + ' Chegou ' + ['a primavera', 'o verão', 'o outono', 'o inverno'][s] + '!'); if (cfg.tempo === 'auto') W.wTimer = 0; }
  // tempo (troca sozinho)
  W.wTimer -= dt; if (cfg.tempo !== 'auto') W.weather = cfg.tempo; else if (W.wTimer <= 0) { const nw = pickWeather(W.season); W.wTimer = 80 + Math.random() * 140; if (nw !== W.weather) { W.weather = nw; if (open) toast(TEMPO[nw].i + ' ' + ({ sol: 'O céu está abrindo', nublado: 'O céu ficou nublado', chuva: 'Começou a chover', tempestade: 'Vem tempestade aí!', neblina: 'Uma neblina está chegando', neve: 'Começou a nevar' })[nw]); } }
  const tg = TEMPO[W.weather] || TEMPO.sol, rate = Math.min(1, dt * (W.fast > 0 ? .8 : .06)); W.fast -= dt; ['cl', 'rain', 'snow', 'fog', 'storm'].forEach(k => W.cur[k] = lerp(W.cur[k], tg[k] || 0, rate)); const cu = W.cur;
  W.wet = clamp(W.wet + (cu.rain > .2 ? dt * .04 * cu.rain : -dt * .008), 0, 1); const sa = W.snowAcc; W.snowAcc = clamp(W.snowAcc + (cu.snow > .3 ? dt * .03 : -dt * .006 * (W.season === 3 ? .3 : 1)), 0, 1); if (Math.abs(W.snowAcc - (W.saApplied || 0)) > .03) { W.saApplied = W.snowAcc; seasonApply(G); }
  W.wind = .25 + cu.cl * .25 + cu.storm * .9 + cu.rain * .25; W.u.uTime.value = G.t; W.u.uWind.value = W.wind;
  // efeitos no jogo
  if (open) { W.fx.espd = 1 + .15 * W.night; W.fx.det = 13 * (1 - .45 * cu.fog); W.fx.rech = 1 - .3 * cu.rain; W.fx.grip = 1 - .5 * W.snowAcc; W.lumeK = 1 + .9 * W.night;
    if (W.dayK > .9 && cu.cl < .4 && t > 10.5 && t < 13.5 && P.hp < P.max && !G.dead) P.hp = Math.min(P.max, P.hp + 1.2 * dt); }
  // período do dia
  const pn = periodo(t); if (pn !== W.per) { if (W.per && open) toast(({ 'Nascer do sol': '🌅 O sol está nascendo', 'Manhã': '🌤️ Bom dia!', 'Meio-dia': '☀️ Meio-dia: o sol do meio-dia cura a sua luz', 'Tarde': '🌇 Boa tarde', 'Pôr do sol': '🌆 O sol está se pondo', 'Noite': '🌙 Anoiteceu: as sombras ficam mais rápidas', 'Meia-noite': '🌌 Meia-noite', 'Madrugada': '🦉 Madrugada' })[pn]); W.per = pn; }
  // relógio na tela
  W.hudT -= dt; if (W.hudT <= 0) { W.hudT = .5; const hh = Math.floor(t), mm = Math.floor((t - hh) * 60), ic = W.night > .5 && W.weather === 'sol' ? '🌙' : tg.i; const el = G.ui.querySelector('.clk');
    el.innerHTML = '<b></b><small></small>'; el.firstChild.textContent = ic + ' ' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); el.children[1].textContent = open ? ESTA[W.season].n + ' · ' + tg.n : 'Lá fora: ' + periodo(t).toLowerCase(); }
  W.saveT -= dt; if (W.saveT <= 0) { W.saveT = 5; lsave(s2 => { s2.climaT = { t: W.t, day: W.day, s0: W.s0 }; }); }
  if (!open) return;
  // ---- luz e céu ----
  let i = 0; while (i < HORAS.length - 2 && HORAS[i + 1][0] <= t) i++; const A = HORAS[i], B = HORAS[i + 1], k = clamp((t - A[0]) / (B[0] - A[0]), 0, 1), U = G.sky.material.uniforms;
  const gray = c => { const l = c.r * .3 + c.g * .59 + c.b * .11; return new T.Color(l, l, l); }, cloudy = c => c.lerp(gray(c).multiplyScalar(.75 - .35 * cu.storm), cu.cl * .7);
  U.top.value.copy(A[1]).lerp(B[1], k); cloudy(U.top.value); U.mid.value.copy(A[2]).lerp(B[2], k); cloudy(U.mid.value); U.bot.value.copy(A[3]).lerp(B[3], k); cloudy(U.bot.value);
  const sunC = A[4].clone().lerp(B[4], k); U.sunCol.value.copy(sunC); U.sunDir.value.copy(sunDir); U.stars.value = W.night; U.time.value = G.t; U.cloud.value = cu.cl; U.flash.value = W.flash;
  const sunI = lerp(A[5], B[5], k) * (1 - .75 * cu.cl) * (1 - .5 * cu.storm) * [1, 1.08, .95, .85][W.season];
  const Lt = G.sun, moonDir = sunDir.clone().negate(); moonDir.y = Math.abs(moonDir.y) * .9 + .1; moonDir.normalize();
  if (elev > -.03) { Lt.color.copy(sunC); Lt.intensity = sunI; Lt.position.copy(P.p).addScaledVector(sunDir, 60); } else { Lt.color.set('#8fa8ff'); Lt.intensity = .32 * (1 - .85 * cu.cl) * W.night; Lt.position.copy(P.p).addScaledVector(moonDir, 60); }
  Lt.target.position.copy(P.p); Lt.castShadow = (G.q === 'high' || G.q === '4k') && Lt.intensity > .08;
  if (G.hemi) { G.hemi.color.copy(A[6]).lerp(B[6], k); G.hemi.groundColor.copy(A[7]).lerp(B[7], k); G.hemi.intensity = lerp(A[8], B[8], k) * (1 + .25 * cu.cl - .3 * cu.storm) + W.flash * 2.5; }
  const fc = A[9].clone().lerp(B[9], k); cloudy(fc); fc.lerp(new T.Color(.6, .62, .64).multiplyScalar(.3 + .7 * W.dayK), cu.fog * .6); G.scene.fog.color.copy(fc); G.scene.fog.density = (G.q === 'low' ? .018 : .012) + cu.fog * .045 + cu.rain * .01 + cu.snow * .014;
  G.sky.position.copy(G.camera.position);
  G.sunDisc.position.copy(G.camera.position).addScaledVector(sunDir, 250); G.sunDisc.material.color.copy(sunC); G.sunDisc.material.opacity = clamp(elev * 6 + .3, 0, 1) * (1 - .85 * cu.cl);
  v.moon.position.copy(G.camera.position).addScaledVector(moonDir, 240); v.moon.material.opacity = W.night * (1 - .9 * cu.cl); v.moonGlow.position.copy(v.moon.position); v.moonGlow.material.opacity = .35 * v.moon.material.opacity;
  W.flash = Math.max(0, W.flash - dt * 4);
  // vagalumes e chama brilham mais à noite
  (G.rays || []).forEach(r => { r.material.opacity = .07 * W.dayK * (1 - cu.cl); r.visible = r.material.opacity > .004; }); if (G.dust) { G.dust.material.opacity = .35 + .65 * W.night; G.dust.material.size = .3 + .25 * W.night; }
  // nuvens
  const cc = new T.Color(1, 1, 1).multiplyScalar(.12 + .88 * W.dayK).lerp(sunC, (1 - Math.abs(elev * 3 - .45) > .5 && elev > -.1 && elev < .35 ? .45 : 0)); cc.multiplyScalar(1 - .6 * cu.storm - .25 * cu.rain);
  const active = v.clouds.length * (.15 + .85 * cu.cl); v.clouds.forEach((g, j) => { const d = g.userData; d.a += dt * (.002 + W.wind * .006) * (1 + (j % 3) * .2); g.position.set(P.p.x + Math.cos(d.a) * d.R, P.p.y + d.h - cu.storm * 15, P.p.z + Math.sin(d.a) * d.R); d.m.color.copy(cc); d.m.opacity = lerp(d.m.opacity, j < active ? .5 + .45 * cu.cl : 0, Math.min(1, dt * .6)); g.visible = d.m.opacity > .01; });
  // aurora
  const au = W.season === 3 ? W.night * (1 - cu.cl) : 0; v.aurora.forEach(m => { m.visible = au > .02; if (!m.visible) return; const kk = m.userData.k, a = m.geometry.attributes.position, b = m.userData.base; for (let n = 0; n < a.count; n++) { const x = b[n * 3]; a.setZ(n, Math.sin(x * .02 + G.t * .3 + kk) * 18 + Math.sin(x * .05 - G.t * .5) * 6); } a.needsUpdate = true;
    m.position.copy(G.camera.position).add(new V3(-40 + kk * 40, 85 + kk * 8, -190 + kk * 15)); m.lookAt(G.camera.position.x, m.position.y, G.camera.position.z); m.material.opacity = au * (.5 + .3 * Math.sin(G.t * .7 + kk)); });
  // arco-íris depois da chuva
  if (W.prevRain > .45 && cu.rain < .2 && W.dayK > .6) { W.rainbow = 50; toast('🌈 Olha o arco-íris!'); } W.prevRain = cu.rain > .45 ? cu.rain : (cu.rain < .2 ? 0 : W.prevRain);
  W.rainbow -= dt; const rbo = clamp(Math.min(W.rainbow / 8, (50 - W.rainbow) / 6), 0, 1) * .5 * W.dayK; v.rainbow.visible = rbo > .01; if (v.rainbow.visible) { const away = new V3(-sunDir.x, 0, -sunDir.z).normalize(); v.rainbow.position.copy(G.camera.position).addScaledVector(away, 220); v.rainbow.position.y -= 25; v.rainbow.lookAt(G.camera.position.x, v.rainbow.position.y, G.camera.position.z); v.rainbow.material.opacity = rbo; }
  // chuva
  const cam = G.camera.position, rv = v.rain.geometry.attributes.position.array, nR = Math.floor(v.rainN * clamp(cu.rain * 1.2, 0, 1)), wx = W.wind * 4, sp = 26;
  v.rain.visible = nR > 0; v.rain.material.opacity = .35 + .4 * cu.rain; if (nR) { for (let n = 0; n < nR; n++) { const o = n * 6; rv[o] += wx * dt; rv[o + 1] -= sp * dt; if (rv[o + 1] < cam.y - 10 || Math.abs(rv[o] - cam.x) > 25 || Math.abs(rv[o + 2] - cam.z) > 25) { rv[o] = cam.x + (Math.random() - .5) * 50; rv[o + 1] = cam.y + 8 + Math.random() * 22; rv[o + 2] = cam.z + (Math.random() - .5) * 50; } rv[o + 3] = rv[o] - wx * .04; rv[o + 4] = rv[o + 1] + .7; rv[o + 5] = rv[o + 2]; } v.rain.geometry.attributes.position.needsUpdate = true; v.rain.geometry.setDrawRange(0, nR * 2); }
  v.splash.forEach(m => { const d = m.userData; d.t += dt * 2.5; if (d.t >= 1 && cu.rain > .15 && Math.random() < cu.rain * .5) { d.t = 0; const a = Math.random() * 6.28, r = Math.random() * 9, p = P.p.clone().add(new V3(Math.cos(a) * r, 0, Math.sin(a) * r)), lo = locate(G.C, p, P.li); m.position.set(p.x, G.C.groundY(lo.i, lo.d) + .05, p.z); } m.scale.setScalar(.6 + d.t * 1.6); m.material.opacity = d.t < 1 ? (1 - d.t) * .3 : 0; });
  // neve caindo
  const sv = v.snow.geometry.attributes.position.array, nS = Math.floor(v.snowN * cu.snow); v.snow.visible = nS > 0; v.snow.material.opacity = .9 * Math.min(1, cu.snow * 1.5);
  if (nS) { for (let n = 0; n < nS; n++) { const o = n * 3, sd = v.snowSeed[n]; sv[o] += (Math.sin(G.t * .8 + sd) * .6 + W.wind * 1.5) * dt; sv[o + 1] -= (1.4 + (sd % 1)) * dt; sv[o + 2] += Math.cos(G.t * .7 + sd) * .5 * dt; if (sv[o + 1] < cam.y - 8 || Math.abs(sv[o] - cam.x) > 25 || Math.abs(sv[o + 2] - cam.z) > 25) { sv[o] = cam.x + (Math.random() - .5) * 50; sv[o + 1] = cam.y + 6 + Math.random() * 18; sv[o + 2] = cam.z + (Math.random() - .5) * 50; } } v.snow.geometry.attributes.position.needsUpdate = true; v.snow.geometry.setDrawRange(0, nS); }
  // folhas (outono) e pétalas (primavera)
  const la = W.season === 2 ? .9 : W.season === 0 ? .55 : 0, nL = Math.floor(v.leavesN * la), lv = v.leaves.geometry.attributes.position.array; v.leaves.visible = nL > 0; v.leaves.material.opacity = lerp(v.leaves.material.opacity, la ? .95 : 0, dt);
  if (nL) { for (let n = 0; n < nL; n++) { const o = n * 3, sd = v.leafSeed[n]; lv[o] += (Math.sin(G.t * 1.3 + sd) * 1.2 + W.wind * 2) * dt; lv[o + 1] -= (.8 + Math.sin(G.t * 2 + sd) * .4) * dt; lv[o + 2] += Math.cos(G.t * 1.1 + sd * 2) * dt; if (lv[o + 1] < P.p.y - 3 || Math.abs(lv[o] - P.p.x) > 20 || Math.abs(lv[o + 2] - P.p.z) > 20) { lv[o] = P.p.x + (Math.random() - .5) * 40; lv[o + 1] = P.p.y + 4 + Math.random() * 10; lv[o + 2] = P.p.z + (Math.random() - .5) * 40; } } v.leaves.geometry.attributes.position.needsUpdate = true; v.leaves.geometry.setDrawRange(0, nL); }
  // chão molhado, poças, neve no chão, bonecos de neve
  const gm = G.C.mesh.material; gm.roughness = .95 - .45 * W.wet; gm.color.setRGB(1, 1, 1).multiplyScalar(1 - .3 * W.wet); if (W.season === 2) gm.color.multiply(new T.Color(1, .9, .75));
  v.puddles.forEach(m => { m.material.opacity = W.wet * .85; m.visible = W.wet > .03; });
  v.snowCover.material.opacity = W.snowAcc * .88; v.snowCover.visible = W.snowAcc > .01;
  v.snowmen.forEach(g => { const tgt = W.snowAcc > .35 ? 1 : 0; g.userData.k = lerp(g.userData.k || 0, tgt, dt * .8); g.visible = g.userData.k > .02; g.scale.setScalar(Math.max(.001, g.userData.k)); });
  // pássaros de dia
  const bo = W.dayK * (1 - cu.rain) * (1 - cu.storm) * (cu.cl < .9 ? 1 : 0); v.birdM.opacity = lerp(v.birdM.opacity, bo > .3 ? .85 : 0, dt); v.birds.forEach(l => { const d = l.userData; d.a += dt * d.s; const cx = P.p.x + Math.cos(d.a) * d.R, cz = P.p.z + Math.sin(d.a) * d.R, cy = P.p.y + d.h, f = Math.sin(G.t * 9 + d.ph) * .45, dx = -Math.sin(d.a), dz = Math.cos(d.a), px = -dz, pz = dx, a = l.geometry.attributes.position;
    a.setXYZ(0, cx + px * .9 - dx * .3, cy + f, cz + pz * .9 - dz * .3); a.setXYZ(1, cx, cy, cz); a.setXYZ(2, cx - px * .9 - dx * .3, cy + f, cz - pz * .9 - dz * .3); a.needsUpdate = true; l.visible = v.birdM.opacity > .02; });
  // borboletas (primavera e verão)
  const fo = (W.season < 2 ? 1 : 0) * (W.dayK > .4 ? 1 : 0) * (cu.rain < .2 ? 1 : 0); v.flies.forEach(g => { const d = g.userData; g.visible = !!fo; if (!fo) return; d.a += dt * (.4 + (d.ph % 1) * .3); d.ph += dt; g.position.set(P.p.x + Math.cos(d.a) * d.r + Math.sin(d.ph * 1.3) * .8, P.p.y - .6 + d.h + Math.sin(d.ph * 2.1) * .4, P.p.z + Math.sin(d.a) * d.r); g.rotation.y = -d.a; const fl = Math.sin(G.t * 18 + d.ph) * 1.1; if (!d.kit) g.children.forEach(w => { w.rotation.y = (w.userData.s < 0 ? Math.PI - fl : fl); }); });
  // estrelas cadentes
  if (W.night > .8 && cu.cl < .4 && Math.random() < dt / 9) { const a = Math.random() * 6.28, p0 = cam.clone().add(new V3(Math.cos(a) * 180, 110 + Math.random() * 40, Math.sin(a) * 180)), dir = new V3(Math.random() - .5, -.35, Math.random() - .5).normalize(), g = new T.BufferGeometry().setFromPoints([p0, p0.clone().addScaledVector(dir, 14)]), l = new T.Line(g, new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 1, fog: false })); G.scene.add(l); v.meteors.push({ l, dir, t: 0 }); }
  v.meteors = v.meteors.filter(m => { m.t += dt; m.l.position.addScaledVector(m.dir, dt * 120); m.l.material.opacity = 1 - m.t / .9; if (m.t > .9) { G.scene.remove(m.l); return false; } return true; });
  // raios na tempestade
  if (cu.storm > .6) { W.boltT -= dt; if (W.boltT <= 0) { W.boltT = 5 + Math.random() * 7; if (Math.random() < .5 || G.dlg || G.dead) { W.flash = .8; setTimeout(() => noiseHit(2.4, 160, .8), 500 + Math.random() * 1500); }
      else { const a = Math.random() * 6.28, r = 1 + Math.random() * 5, p = P.p.clone().add(new V3(Math.cos(a) * r, 0, Math.sin(a) * r)), lo = locate(G.C, p, P.li); p.y = G.C.groundY(lo.i, lo.d) + .08; const ring = new T.Mesh(new T.RingGeometry(2, 2.4, 32), new T.MeshBasicMaterial({ color: '#ffe23a', transparent: true, opacity: .9, side: T.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.copy(p); G.scene.add(ring); v.bolts.push({ p, ring, t: 0, hit: false });
        if (!W.warned) { W.warned = true; msg('Raios!', 'Saia do círculo amarelo', 2000); } tone(900, 1400, .5, .06, 'triangle'); } } }
  v.bolts = v.bolts.filter(b => { b.t += dt; b.ring.material.opacity = .5 + .4 * Math.sin(b.t * 20); if (b.t > 1.3 && !b.hit) { b.hit = true; G.scene.remove(b.ring); const pts = [], top = b.p.clone().add(new V3(0, 60, 0)); for (let n = 0; n <= 12; n++) { const q = top.clone().lerp(b.p, n / 12); if (n && n < 12) q.add(new V3((Math.random() - .5) * 3, 0, (Math.random() - .5) * 3)); pts.push(q); }
      b.l = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: '#f4f6ff', transparent: true, fog: false })); G.scene.add(b.l); W.flash = 1; sBoom(); noiseHit(1.8, 900, .5); G.shake = .5; burst(b.p.clone().setY(b.p.y + .3), '#fff6a0', 30);
      if (Math.hypot(P.p.x - b.p.x, P.p.z - b.p.z) < 2.4 && P.p.y - b.p.y < 6) hurt(20, b.p); }
    if (b.hit) { b.l.material.opacity = Math.max(0, 1 - (b.t - 1.3) * 4); if (b.t > 1.6) { G.scene.remove(b.l); return false; } } return true; });
  // sons
  v.sfxT -= dt; if (v.sfxT <= 0 && SFX.c) { v.sfxT = .25; const ct = SFX.c.currentTime; if (v.sRain) v.sRain.g.gain.setTargetAtTime(cu.rain * .32, ct, .4); if (v.sWind) v.sWind.g.gain.setTargetAtTime(Math.max(0, W.wind - .35) * .3, ct, .5); }
  if (W.night > .6 && cu.rain < .3) { v.crT -= dt; if (v.crT <= 0) { v.crT = .4 + Math.random() * 1.4; const f = 4200 + Math.random() * 600; [0, 60, 120].forEach(ms => setTimeout(() => tone(f, f * 1.02, .03, .015, 'square'), ms)); } v.owlT -= dt; if (v.owlT <= 0) { v.owlT = 14 + Math.random() * 20; tone(440, 380, .35, .05, 'sine'); setTimeout(() => tone(420, 360, .5, .05, 'sine'), 450); } }
}
function climaStop() { const v = G && G.W && G.W.v; if (!v) return; [v.sRain, v.sWind].forEach(x => { try { x && x.s.stop(); } catch (e) { } }); lsave(s => { s.climaT = { t: G.W.t, day: G.W.day, s0: G.W.s0 }; }); }
function toast(txt) { if (!G) return; const el = G.ui.querySelector('.toast'); el.textContent = txt; el.style.opacity = 1; clearTimeout(G.toastT); G.toastT = setTimeout(() => el.style.opacity = 0, 3200); }
function climaPanel() { if (!G || G.done) return; G.paused = true; const W = G.W, cfg = W.cfg, el = G.ui.querySelector('.panel'); el.hidden = false;
  const opt = (arr, val) => arr.map(([v, n]) => '<option value="' + v + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + n + '</option>').join('');
  el.innerHTML = '<div><h2>Clima e horário</h2><p class="cnow"></p>' +
    '<label>Horário<select id="cHora">' + opt(HORA_OPTS, cfg.hora) + '</select></label>' +
    '<label>Estação<select id="cEst">' + opt([['auto', 'Muda sozinha (a cada 2 dias)'], ['real', 'A estação de agora no Brasil'], ...ESTA.map((e, i) => [String(i), e.i + ' ' + e.n])], cfg.est) + '</select></label>' +
    '<label>Tempo<select id="cTempo">' + opt([['auto', 'Muda sozinho'], ...Object.entries(TEMPO).map(([k, x]) => [k, x.i + ' ' + x.n])], cfg.tempo) + '</select></label>' +
    '<label>Duração do dia<select id="cMin">' + opt([[6, '6 minutos'], [12, '12 minutos'], [24, '24 minutos'], [48, '48 minutos']], cfg.min) + '</select></label>' +
    '<button class="main">Voltar ao jogo</button></div>';
  const now = () => { el.querySelector('.cnow').textContent = periodo(W.t) + ' · ' + ESTA[W.season].n + ' · ' + (TEMPO[W.weather] || TEMPO.sol).n + (G.C.open ? '' : ' (o clima aparece nas regiões ao ar livre)'); }; now();
  const ch = () => { cfg.hora = el.querySelector('#cHora').value; cfg.est = el.querySelector('#cEst').value; cfg.tempo = el.querySelector('#cTempo').value; cfg.min = +el.querySelector('#cMin').value;
    if (cfg.est !== 'auto' || W.season !== seasonNow(W)) { W.season = seasonNow(W); seasonApply(G); } if (cfg.tempo !== 'auto') { W.weather = cfg.tempo; W.fast = 3; } if (cfg.hora !== 'ciclo' && cfg.hora !== 'real') W.t = +cfg.hora; lsave(s => { s.clima = Object.assign({}, cfg); }); now(); };
  el.querySelectorAll('select').forEach(s => s.onchange = ch); el.querySelector('button').onclick = () => pause(false); }
const WLINES = { capi: { chuva: 'Ah, chuva! Capivara adora se molhar. Pode chover o dia todo!', tempestade: 'Que trovoada! Fique longe dos círculos amarelos, os raios caem ali.', neve: 'Brrr! Neve na floresta... meu pelo nem esquenta.', neblina: 'Com essa neblina, as sombras quase não enxergam a gente.', noite: 'De noite as sombras ficam mais rápidas. Mas os vagalumes brilham mais!', sol: 'Que dia lindo! Ao meio-dia, o sol ajuda a sua chama a crescer.' },
  jabu: { chuva: 'Chuva deixa a barra de voo mais lenta para carregar. Devagar e sempre!', tempestade: 'Eu fico dentro do casco quando tem tempestade.', neve: 'Cuidado: na neve o chão fica escorregadio.', neblina: 'Neblina boa para se esconder.', noite: 'Gosto da noite. Dá para ver as estrelas cadentes.', sol: 'Sol bom para esquentar o casco.' } };
function climaLine(id) { const W = G.W; if (!W || !G.C.open || !WLINES[id]) return null; const k = W.night > .6 && W.weather === 'sol' ? 'noite' : W.weather === 'nublado' ? null : W.weather; if (!k || W.said[id + k]) return null; W.said[id + k] = 1; return WLINES[id][k]; }

/* ================= kit: animais e amigos (Brasa, Pisca e Lua) ================= */
const KIT_SZ = { boi: 3.2, cachorro: 1.5, gato: 1.1, coelho: .9, porco: 1.4, passarinho: .55, aguia: 3, peixe: .9, borboleta: .6, pisca: .9, lua: 1, brasa: 1.4 };
function loadKit(G, names, cb) { if (!T.GLTFLoader) return; const ld = new T.GLTFLoader(), me = G, U = window.LUME_GLB || {}, out = {}; let left = names.length;
  const done = () => { if (--left === 0 && G === me && !me.stop) cb(out); };
  names.forEach(n => ld.load(U['kit_' + n] || 'arte/modelos/kit/' + n + '.glb', g => { if (G === me) out[n] = kitPrep(g.scene, KIT_SZ[n], G.q !== 'low'); done(); }, undefined, done)); }
function kitPrep(o, size, sh) { o.traverse(m => { if (m.isMesh) { m.castShadow = sh; const ca = m.geometry.attributes.color; if (ca && !ca.lin) { ca.lin = 1; const mx = !ca.normalized ? 1 : ca.array instanceof Uint16Array ? 65535 : 255; for (let k = 0; k < ca.array.length; k++) if ((k + 1) % ca.itemSize || ca.itemSize === 3) ca.array[k] = Math.pow(ca.array[k] / mx, 2.2) * mx; ca.needsUpdate = true; } if (m.material.emissive && m.material.emissive.getHex()) { m.material.emissiveIntensity = 1.6; m.userData.glow = 1; } } });
  const bb = new T.Box3().setFromObject(o), sz = bb.getSize(new V3()), s = size / Math.max(sz.x, sz.y, sz.z); o.scale.setScalar(s); o.position.set(-(bb.min.x + bb.max.x) / 2 * s, -bb.min.y * s, -(bb.min.z + bb.max.z) / 2 * s);
  const w = new T.Group(); w.add(o); w.rotation.y = -Math.PI / 2; const r = new T.Group(); r.add(w); return r; } // modelo olha para +Z
function kitClone(K, n) { const g = K[n].clone(); g.traverse(m => { if (m.isMesh && m.userData.glow) m.material = m.material.clone(); }); return g; }
function kitGlow(g, k) { g.traverse(m => { if (m.isMesh && m.userData.glow) m.material.emissiveIntensity = k; }); }
const ANI_SND = { cavalo: () => { tone(900, 500, .25, .07, 'sawtooth'); setTimeout(() => tone(800, 400, .3, .06, 'sawtooth'), 220); }, boi: () => { tone(150, 120, .9, .12, 'sawtooth'); }, porco: () => { tone(320, 260, .12, .08, 'square'); setTimeout(() => tone(300, 240, .14, .08, 'square'), 160); }, cachorro: () => { tone(520, 380, .09, .1, 'square'); setTimeout(() => tone(540, 380, .09, .1, 'square'), 180); }, gato: () => tone(700, 900, .4, .06, 'triangle'), passarinho: () => { [0, 90, 180].forEach(ms => setTimeout(() => tone(2600 + Math.random() * 800, 3400, .06, .03, 'sine'), ms)); } };
// amiguinhos que voam junto do Lume
function kitBuddy(G, K, n, r, h) { if (!K[n]) return; const g = kitClone(K, n); g.position.copy(G.pl.p); G.scene.add(g); (G.buddies = G.buddies || []).push({ n, g, a: Math.random() * 6.28, r, h, ph: Math.random() * 6 }); return g; }
function kitCave(G, K) { const C = G.C;
  // Brasa, a pedrinha de carvão, perto da primeira fogueira
  if (K.brasa) { const g = kitClone(K, 'brasa'), p = place(C, .085, -C.S[Math.round(.085 * (C.N - 1))].w * .3); g.position.copy(p); g.lookAt(place(C, .07, 0)); const L = new T.PointLight('#ff7a2a', 2, 8); L.position.y = .9; g.add(L); G.scene.add(g); G.npcs.push({ id: 'brasa', n: 'Brasa, a pedrinha', g, p, r: 3, key: () => G.bossDead ? 'brasa2' : G.lit >= 5 ? 'brasa1' : 'brasa0', glow: g }); }
  // Lua, a mariposa: foi a primeira a encontrar o Lume
  kitBuddy(G, K, 'lua', 2.2, 1.1);
  // peixinhos pulando no lago
  if (K.peixe && G.lake) { G.fish = []; for (let k = 0; k < 3; k++) { const g = kitClone(K, 'peixe'); g.visible = false; G.scene.add(g); G.fish.push({ g, t: 2 + k * 2.5 + Math.random() * 3, j: -1 }); } } }
function kitForest(G, K, vila) { const C = G.C, lite = G.q === 'low'; G.animals = [];
  const spawn = (n, cnt, o) => { if (!K[n] && !(o && o.mk)) return; for (let k = 0; k < cnt; k++) { const g = o && o.mk ? o.mk(k) : kitClone(K, n), u = .05 + Math.random() * .85, i = Math.round(u * (C.N - 1)), d = (Math.random() - .5) * C.S[i].w * 1.5, p = place(C, u, d); g.position.copy(p); g.rotation.y = Math.random() * 6.28; G.scene.add(g);
    G.animals.push(Object.assign({ n, g, li: i, home: u, tgt: null, wait: Math.random() * 3, sp: 1, ph: Math.random() * 6, snd: 4 + Math.random() * 12, shy: 0, fly: 0 }, o)); } };
  spawn('boi', lite ? 2 : 4, { sp: .8 }); spawn('porco', lite ? 3 : 5, { sp: 1.2 }); spawn('cachorro', lite ? 2 : 4, { sp: 3.2, pet: 1 }); spawn('gato', lite ? 2 : 4, { sp: 1.8, shy: 3.5 }); spawn('coelho', lite ? 4 : 9, { sp: 3.4, shy: 5, hop: 1 }); spawn('passarinho', lite ? 5 : 12, { sp: 1.4, shy: 4.5, bird: 1 });
  spawn('cavalo', vila ? (lite ? 3 : 5) : 2, { sp: 2.2, mk: k => makeCavalo(['#8a5a30', '#f0ece4', '#3a2a20', '#c8a070', '#6a6a6a'][k % 5]) });
  if (K.aguia) { G.eagles = [0, 1].map(k => { const g = kitClone(K, 'aguia'); G.scene.add(g); return { g, a: k * 3.1, R: 26 + k * 14, h: 24 + k * 8 }; }); }
  // borboletas de verdade no lugar das borboletas simples do clima
  if (K.borboleta && G.W && G.W.v.flies) G.W.v.flies.forEach(f => { f.clear(); f.add(kitClone(K, 'borboleta')); f.userData.kit = 1; });
  // Pisca, o vagalume: fica num tronco e vai com você depois que conversam
  if (K.pisca && vila) kitBuddy(G, K, 'pisca', 1.6, .9); if (K.pisca && !vila) { const g = kitClone(K, 'pisca'), p = place(C, .16, 3.6, .6); g.position.copy(p); g.lookAt(place(C, .14, 0, .6)); const L = new T.PointLight('#ffcf5a', 1, 6); L.position.y = .3; g.add(L); G.scene.add(g);
    G.npcs.push({ id: 'pisca', n: 'Pisca, o vagalume', g, p, r: 3, key: () => 'pisca0', glow: g, after: n => { G.npcs = G.npcs.filter(z => z !== n); G.scene.remove(g); const b = kitBuddy(G, K, 'pisca', 1.6, .9); if (b) b.add(L); burst(p, '#ffe060', 30); msg('Pisca vai com você!', 'A barriga dele acende quando ele fica feliz', 2400); } }); }
  kitBuddy(G, K, 'lua', 2.4, 1.2); }
function kitTick(dt) { const P = G.pl, C = G.C, t = G.t, W = G.W;
  (G.buddies || []).forEach((b, k) => { b.a += dt * (1.1 + k * .25); b.ph += dt; const tg = P.p.clone().add(new V3(Math.cos(b.a) * b.r, b.h + Math.sin(b.a * 1.6) * .35, Math.sin(b.a) * b.r)); b.g.position.lerp(tg, Math.min(1, dt * 2.5));
    const lk = tg.clone().add(new V3(-Math.sin(b.a), 0, Math.cos(b.a))); b.g.lookAt(lk.x, b.g.position.y, lk.z); b.g.children[0].scale.x = b.n === 'lua' ? .35 + .65 * Math.abs(Math.sin(t * 9 + k)) : 1;
    if (b.n === 'pisca') kitGlow(b.g, 1.2 + (W ? W.night * 1.4 : 0) + .5 * Math.sin(t * 4)); });
  G.npcs.forEach(n => { if (n.glow) kitGlow(n.glow, 1.3 + .6 * Math.sin(t * 2.4)); });
  // peixes pulando
  (G.fish || []).forEach(f => { f.t -= dt; if (f.j < 0 && f.t <= 0) { f.j = 0; const a = Math.random() * 6.28, r = Math.random() * G.lake.geometry.parameters.radius * .6; f.o = G.lake.position.clone().add(new V3(Math.cos(a) * r, 0, Math.sin(a) * r)); f.d = new V3(Math.cos(a + 1.6), 0, Math.sin(a + 1.6)); f.g.visible = true; tone(900, 500, .12, .04); if (G.lake.position.distanceTo(G.pl.p) < 18) diaryAdd('peixe'); }
    if (f.j >= 0) { f.j += dt / 1.1; const k = f.j, p = f.o.clone().addScaledVector(f.d, (k - .5) * 2.4); p.y += Math.sin(k * Math.PI) * 1.6 - .3; f.g.position.copy(p); f.g.lookAt(p.clone().add(f.d).setY(p.y + Math.cos(k * Math.PI) * 1.5)); if (k >= 1) { f.j = -1; f.g.visible = false; f.t = 3 + Math.random() * 5; burst(p, '#7fd8ff', 10); } } });
  (G.swim || []).forEach(f => { f.a += dt * f.sp * (f.flee > 0 ? 3 : 1); f.flee = (f.flee || 0) - dt; const L = f.lk; f.g.position.set(L.x + Math.cos(f.a) * f.rr, L.y - f.h + Math.sin(f.a * 2) * .2, L.z + Math.sin(f.a) * f.rr); f.g.rotation.y = -f.a; f.g.children[0].rotation.y = Math.sin(t * 10 + f.rr) * .25; if (f.g.position.distanceTo(P.p) < 2.5 && FS().aqua) f.flee = 1; });
  // águias planando de dia
  (G.eagles || []).forEach(e => { e.g.visible = !W || W.dayK > .4; e.a += dt * .12; const p = P.p.clone().add(new V3(Math.cos(e.a) * e.R, e.h, Math.sin(e.a) * e.R)); e.g.position.copy(p); e.g.lookAt(p.x - Math.sin(e.a), p.y, p.z + Math.cos(e.a)); e.g.rotateZ(-.25 + Math.sin(t * .5) * .08); });
  // bichos andando pela floresta
  (G.animals || []).forEach(a => { const g = a.g, dx0 = P.p.x - g.position.x, dz0 = P.p.z - g.position.z, dist = Math.hypot(dx0, dz0); a.ph += dt;
    if (dist > 70) return; // longe: nem mexe
    if (a.fly > 0) { a.fly -= dt; g.position.addScaledVector(a.fv, dt * 7); g.position.y += dt * (a.fly > 1.5 ? 3 : -2.5); g.children[0].children[0].rotation.z = Math.sin(t * 30) * .15; if (a.fly <= 0) { const lo = locate(C, g.position, a.li); a.li = lo.i; g.position.y = C.groundY(lo.i, clamp(lo.d, -C.S[lo.i].w, C.S[lo.i].w)); g.children[0].children[0].rotation.z = 0; } return; }
    const night = W ? W.night : 0;
    if (a.shy && dist < a.shy && !G.dead) { if (a.bird) { a.fly = 3; a.fv = new V3(-dx0, 0, -dz0).normalize(); ANI_SND.passarinho(); return; } a.tgt = g.position.clone().add(new V3(-dx0, 0, -dz0).normalize().multiplyScalar(6)); a.run = 1.8; a.wait = 0; }
    else if (a.pet && dist < 9 && dist > 2.6 && !G.dead) { a.tgt = P.p.clone(); a.run = 1; if (!a.met) { a.met = 1; ANI_SND.cachorro(); } }
    if (!a.tgt) { a.wait -= dt * (night > .6 ? .3 : 1); if (a.wait <= 0) { const u = clamp(a.home + (Math.random() - .5) * .05, .02, .97), i = Math.round(u * (C.N - 1)); a.tgt = place(C, u, (Math.random() - .5) * C.S[i].w * 1.6); a.run = 1; } }
    let moving = false; if (a.tgt) { const dx = a.tgt.x - g.position.x, dz = a.tgt.z - g.position.z, dd = Math.hypot(dx, dz); if (dd < .4 || (a.pet && dist < 2.4)) { a.tgt = null; a.wait = 2 + Math.random() * 5; } else { const v = a.sp * a.run * dt; g.position.x += dx / dd * v; g.position.z += dz / dd * v; const yaw = Math.atan2(dx, dz); let dy = yaw - g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); g.rotation.y += dy * Math.min(1, dt * 6); moving = true; } }
    if (moving || !a.gy) { const lo = locate(C, g.position, a.li); a.li = lo.i; const w = C.S[lo.i].w * 1.2; if (Math.abs(lo.d) > w) { g.position.addScaledVector(C.S[lo.i].r, (Math.sign(lo.d) * w - lo.d)); a.tgt = null; } a.gy = C.groundY(lo.i, clamp(lo.d, -w, w)); }
    const body = g.children[0]; g.position.y = a.gy; if (body.userData.legs) body.userData.legs.forEach((lg, k) => lg.rotation.x = moving ? Math.sin(a.ph * 8 * Math.min(2, a.sp * a.run / 2) + GAIT[k]) * .6 : 0); body.rotation.x = moving && !a.hop ? Math.sin(a.ph * 10) * .04 : 0; body.position.y = moving ? (a.hop ? Math.abs(Math.sin(a.ph * 9)) * .3 : Math.abs(Math.sin(a.ph * 10)) * .04) : 0; body.rotation.z = a.pet && dist < 5 ? Math.sin(t * 14) * .05 : 0;
    if (dist < 8 && !a.seen) { a.seen = 1; diaryAdd(a.n); } if (dist < 12) { a.snd -= dt; if (a.snd <= 0) { a.snd = 8 + Math.random() * 16; if (ANI_SND[a.n] && !(night > .6 && a.n === 'passarinho')) ANI_SND[a.n](); } } });
  // borboletas do clima batendo asas
  if (W && W.v.flies) W.v.flies.forEach(f => { if (f.userData.kit && f.visible) { f.children[0].scale.x = .2 + .8 * Math.abs(Math.sin(t * 16 + f.userData.ph)); f.children[0].rotation.y = 0; } }); }

/* ================= região 3: a Vila do Sol Poente ================= */
function buildVila(q) {
  const N = 560, pts = [];
  for (let i = 0; i <= 12; i++) pts.push(new V3(Math.sin(i * .55) * 16 + Math.sin(i * 1.7) * 4, Math.sin(i * .5) * 2.5, -i * 27));
  const curve = new T.CatmullRomCurve3(pts, false, 'catmullrom', .5), S = [];
  for (let i = 0; i < N; i++) { const u = i / (N - 1), p = curve.getPointAt(u), t = curve.getTangentAt(u), r = new V3().crossVectors(t, new V3(0, 1, 0)).normalize();
    const arena = Math.exp(-Math.pow((u - .86) / .06, 2)), praca = Math.exp(-Math.pow((u - .5) / .035, 2)), start = Math.exp(-Math.pow(u / .04, 2));
    const w = 10 + 1.5 * Math.sin(u * 23) + arena * 15 + praca * 7 + start * 3;
    S.push({ u, p, t, r, w, H: 40, yb: p.y - 3, praca, arena }); }
  const LK = mkLakes(S, N, [[.2, .3, 7, 3.2]]);
  const groundY = (i, d) => { const s = S[clamp(i | 0, 0, N - 1)]; return -lakeDep(LK, i, d) + s.yb + .25 * noise(i * .05, d * .2) + Math.max(0, Math.abs(d) - (s.w + 6)) * .35; };
  const ceilY = (i, d) => groundY(i, d) + 30;
  const K = 34, R = Math.floor(N / 2), pos = new Float32Array(R * K * 3), col = new Float32Array(R * K * 3), uv = new Float32Array(R * K * 2), idx = [];
  const cRoad = new T.Color('#c4a070'), cG = new T.Color('#86a84e'), cD = new T.Color('#5e8a3c'), cPedra = new T.Color('#b0a492'), tmp = new T.Color();
  for (let j = 0; j < R; j++) { const i = Math.min(N - 1, j * 2), s = S[i], ext = s.w + 20;
    for (let k = 0; k < K; k++) { const d = lerp(ext, -ext, k / (K - 1)), y = groundY(i, d), a = Math.abs(d) / s.w;
      const road = clamp(1 - Math.abs(d + Math.sin(i * .04) * .8) / 3.6, 0, 1), pr = Math.max(s.praca, s.arena * .6) * clamp(1.2 - a, 0, 1);
      tmp.copy(cG).lerp(cD, clamp((a - 1.4) * .6, 0, 1)).lerp(cRoad, road * .9).lerp(cPedra, pr);
      const P = s.p.clone().addScaledVector(s.r, d), o = (j * K + k) * 3; pos[o] = P.x; pos[o + 1] = y; pos[o + 2] = P.z; col[o] = tmp.r; col[o + 1] = tmp.g; col[o + 2] = tmp.b; uv[(j * K + k) * 2] = d / 5; uv[(j * K + k) * 2 + 1] = i * .11; }
    if (j < R - 1) for (let k = 0; k < K - 1; k++) { const a = j * K + k, b = a + 1, c2 = a + K, d2 = b + K; idx.push(a, c2, b, b, c2, d2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0, side: T.DoubleSide });
  new T.TextureLoader().load('arte/texturas/floresta/forest_ground_04_diff_1k.jpg', tx => { tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.encoding = T.sRGBEncoding; tx.anisotropy = 4; mat.map = tx; mat.needsUpdate = true; }, undefined, () => { });
  const mesh = new T.Mesh(g, mat); mesh.receiveShadow = q !== 'low';
  return lakeFin({ S, N, curve, groundY, ceilY, mesh, open: true }, LK);
}
function decorateVila(G) { decorateForest(G); const { C, scene, q } = G, lite = q === 'low'; let a = 11; const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647;
  // as árvores ficam atrás das casas
  G.treeSpots = G.treeSpots.filter(t => Math.abs(locate(C, t.P).d) > C.S[locate(C, t.P).i].w + 13); G.simpleTrees.forEach(m => scene.remove(m)); G.simpleTrees = [];
  if (G.rays) { G.rays.forEach(r => scene.remove(r)); G.rays = []; }
  G.cols = G.cols || []; G.vila = { clothes: [], flags: [], smoke: [] };
  const winM = new T.MeshStandardMaterial({ color: '#3a2a1a', emissive: '#ffc066', emissiveIntensity: .2, roughness: .4 }); G.vila.winM = winM;
  const roofCols = ['#b8502a', '#a2402a', '#c8682e', '#8a3a26'], wallCols = ['#f2e6c8', '#f4c8a0', '#cfe0f0', '#f8d8e0', '#e8f0c8', '#ffe4a8'], wood = new T.MeshStandardMaterial({ color: '#6a4628', roughness: .9 });
  const house = (u, side) => { const i = Math.round(u * (C.N - 1)), s = C.S[i], hw = 4.5 + rnd() * 2.5, hd = 4.5 + rnd() * 1.5, hh = 3.2 + rnd() * 1.2, d = side * (s.w + 1.2 + hd / 2), p = place(C, u, d), g = new T.Group();
    const wm = new T.MeshStandardMaterial({ color: wallCols[(rnd() * wallCols.length) | 0], roughness: .9 }), wall = new T.Mesh(new T.BoxGeometry(hw, hh, hd), wm); wall.position.y = hh / 2 - .3; wall.castShadow = wall.receiveShadow = !lite; g.add(wall);
    const roof = new T.Mesh(new T.ConeGeometry(Math.max(hw, hd) * .78, 2.2, 4), new T.MeshStandardMaterial({ color: roofCols[(rnd() * 4) | 0], roughness: .8, flatShading: true })); roof.rotation.y = Math.PI / 4; roof.scale.set(hw / Math.max(hw, hd), 1, hd / Math.max(hw, hd)); roof.position.y = hh - .3 + 1.1; roof.castShadow = !lite; g.add(roof);
    const door = new T.Mesh(new T.BoxGeometry(1.1, 2, .12), wood); door.position.set(0, .7, hd / 2 + .03); g.add(door);
    for (const x of [-1, 1]) { const w = new T.Mesh(new T.BoxGeometry(.9, .8, .1), winM); w.position.set(x * hw * .3, 1.6, hd / 2 + .04); g.add(w); const fr = new T.Mesh(new T.BoxGeometry(1.1, .12, .14), wood); fr.position.set(x * hw * .3, 1.15, hd / 2 + .05); g.add(fr); }
    if (rnd() < .6) { const ch = new T.Mesh(new T.BoxGeometry(.6, 1.6, .6), new T.MeshStandardMaterial({ color: '#8a6a5a' })); ch.position.set(hw * .25, hh + 1, -hd * .15); g.add(ch); G.vila.smoke.push(ch); }
    g.position.copy(p); g.lookAt(place(C, u, 0).setY(p.y)); scene.add(g); G.cols.push({ x: p.x, z: p.z, r: Math.max(hw, hd) * .62, top: p.y + hh + 2.4 }); return g; };
  const avoid = [.02, .34, .69, .745, .5]; const step = lite ? .075 : .05;
  for (let u = .07; u < .73; u += step) for (const side of [-1, 1]) { if (avoid.some(v => Math.abs(v - u) < .025) || rnd() < .12) continue; house(u + (side > 0 ? .012 : 0), side); }
  // cercas de madeira
  { const n = lite ? 160 : 380, im = new T.InstancedMesh(new T.BoxGeometry(.12, 1, .12), wood, n), m4 = new T.Matrix4(), qt = new T.Quaternion();
    for (let k = 0; k < n; k++) { const u = .05 + (k / n) * .7, i = Math.round(u * (C.N - 1)), s = C.S[i], side = k % 2 ? 1 : -1, d = side * (s.w + .4), P = place(C, u, d); P.y += .35; m4.compose(P, qt, new V3(1, .9 + (k % 3) * .1, 1)); im.setMatrixAt(k, m4); } scene.add(im); }
  // bandeirinhas de festa junina sobre a rua
  const fc = ['#ff3a3a', '#ffd23a', '#3ab0ff', '#5ad04a', '#ff8ac8', '#ff9a3a', '#ffffff'];
  [.12, .22, .3, .42, .47, .53, .58, .64].forEach(u => { const i = Math.round(u * (C.N - 1)), s = C.S[i], A = place(C, u, -s.w + .3, 5.2), B = place(C, u, s.w - .3, 5.2), pos = [], col = [], cc = new T.Color();
    for (const P of [A, B]) { const pole = new T.Mesh(new T.CylinderGeometry(.09, .12, 5.6, 6), wood); pole.position.copy(P).setY(P.y - 2.6); scene.add(pole); G.cols.push({ x: P.x, z: P.z, r: .35, top: P.y }); }
    const nF = 22; for (let k = 0; k < nF; k++) { const f0 = k / nF, f1 = (k + .8) / nF, p0 = A.clone().lerp(B, f0), p1 = A.clone().lerp(B, f1); p0.y -= Math.sin(f0 * Math.PI) * 1.3; p1.y -= Math.sin(f1 * Math.PI) * 1.3; const mid = p0.clone().lerp(p1, .5); mid.y -= .55;
      pos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, mid.x, mid.y, mid.z); cc.set(fc[(rnd() * fc.length) | 0]); for (let v = 0; v < 3; v++) col.push(cc.r, cc.g, cc.b); }
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); gg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); gg.computeVertexNormals();
    const m = new T.Mesh(gg, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .7, emissive: '#221a10' })); scene.add(m); G.vila.flags.push(m);
    const ln = new T.Line(new T.BufferGeometry().setFromPoints(Array.from({ length: 12 }, (_, k) => { const p = A.clone().lerp(B, k / 11); p.y -= Math.sin(k / 11 * Math.PI) * 1.3; return p; })), new T.LineBasicMaterial({ color: '#3a2a1a' })); scene.add(ln); });
  // varais com roupas
  [.17, .36, .61].forEach((u, k) => { const i = Math.round(u * (C.N - 1)), s = C.S[i], side = k % 2 ? 1 : -1, A = place(C, u - .012, side * (s.w - 1.2), 2.2), B = place(C, u + .012, side * (s.w - 1.2), 2.2);
    for (const P of [A, B]) { const pole = new T.Mesh(new T.CylinderGeometry(.06, .07, 2.4, 6), wood); pole.position.copy(P).setY(P.y - 1.1); scene.add(pole); }
    scene.add(new T.Line(new T.BufferGeometry().setFromPoints([A, B]), new T.LineBasicMaterial({ color: '#eeeeee' })));
    for (let c = 0; c < 4; c++) { const cl = new T.Mesh(new T.PlaneGeometry(.7, .9), new T.MeshStandardMaterial({ color: fc[(c + k * 2) % fc.length], side: T.DoubleSide, roughness: .9 })); cl.geometry.translate(0, -.45, 0); cl.position.copy(A).lerp(B, (c + .5) / 4); cl.lookAt(cl.position.clone().add(s.r)); scene.add(cl); G.vila.clothes.push(cl); } });
  // poço na praça
  { const u = .5, i = Math.round(u * (C.N - 1)), s = C.S[i], p = place(C, u, -s.w * .45), g = new T.Group(), st = new T.MeshStandardMaterial({ color: '#9a9488', roughness: .95, flatShading: true });
    const ring = new T.Mesh(new T.CylinderGeometry(1.2, 1.3, 1, 14, 1, true), st); ring.material.side = T.DoubleSide; ring.position.y = .5; g.add(ring); const water = new T.Mesh(new T.CircleGeometry(1.15, 16), new T.MeshStandardMaterial({ color: '#1a4a7a', metalness: .6, roughness: .1 })); water.rotation.x = -Math.PI / 2; water.position.y = .3; g.add(water);
    for (const x of [-1, 1]) { const po = new T.Mesh(new T.BoxGeometry(.18, 2.4, .18), wood); po.position.set(x * 1.1, 1.2, 0); g.add(po); } const rf = new T.Mesh(new T.ConeGeometry(1.7, 1, 4), new T.MeshStandardMaterial({ color: '#a2402a', flatShading: true })); rf.rotation.y = Math.PI / 4; rf.position.y = 2.7; g.add(rf);
    const bk = new T.Mesh(new T.CylinderGeometry(.25, .2, .35, 8), wood); bk.position.y = 1.5; g.add(bk); g.position.copy(p); scene.add(g); G.cols.push({ x: p.x, z: p.z, r: 1.5, top: p.y + 3 }); }
  // carrinho de mão e caixotes
  for (let k = 0; k < (lite ? 6 : 14); k++) { const u = .08 + rnd() * .62, i = Math.round(u * (C.N - 1)), s = C.S[i], d = (rnd() < .5 ? -1 : 1) * (s.w - .8 - rnd()), b = new T.Mesh(new T.BoxGeometry(.8, .8, .8), new T.MeshStandardMaterial({ color: '#9a7040', roughness: .9 })); b.position.copy(place(C, u, d, .4)); b.rotation.y = rnd() * 3; b.castShadow = !lite; scene.add(b); G.cols.push({ x: b.position.x, z: b.position.z, r: .6, top: b.position.y + .4 }); }
  // terreiro do Saci: mastro com bandeira e fogueira grande apagada
  { const p = place(C, .86, 0), m = new T.Mesh(new T.CylinderGeometry(.15, .2, 9, 8), wood); m.position.copy(p).setY(p.y + 4.5); scene.add(m); G.cols.push({ x: p.x, z: p.z, r: .5, top: p.y + 9 }); const fl = new T.Mesh(new T.PlaneGeometry(2.4, 1.5), new T.MeshStandardMaterial({ color: '#ff5a2a', side: T.DoubleSide })); fl.geometry.translate(1.2, 0, 0); fl.position.copy(p).setY(p.y + 8.2); scene.add(fl); G.vila.clothes.push(fl); }
}
function makeGalinha() { const g = new T.Group(), w = new T.MeshStandardMaterial({ color: '#f6f2ea', roughness: .9 }), r = new T.MeshStandardMaterial({ color: '#e2202a' }), y = new T.MeshStandardMaterial({ color: '#ffb020' }), k = new T.MeshBasicMaterial({ color: '#111' });
  const b = new T.Mesh(new T.SphereGeometry(.75, 16, 12), w); b.scale.set(1, .9, 1.15); b.position.y = 1.05; g.add(b); const h = new T.Mesh(new T.SphereGeometry(.42, 14, 10), w); h.position.set(0, 1.85, .55); g.add(h);
  for (let c = 0; c < 3; c++) { const cr = new T.Mesh(new T.SphereGeometry(.12, 8, 6), r); cr.position.set(0, 2.25 - c * .04, .4 + c * .14); g.add(cr); } const bk = new T.Mesh(new T.ConeGeometry(.1, .28, 6), y); bk.rotation.x = Math.PI / 2; bk.position.set(0, 1.82, .98); g.add(bk);
  const wat = new T.Mesh(new T.SphereGeometry(.09, 6, 5), r); wat.position.set(0, 1.62, .9); g.add(wat); for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.06, 6, 5), k); e.position.set(s * .2, 1.95, .86); g.add(e); const wi = new T.Mesh(new T.SphereGeometry(.42, 10, 8), w); wi.scale.set(.35, .7, 1); wi.position.set(s * .7, 1.1, -.05); g.add(wi); const l = new T.Mesh(new T.CylinderGeometry(.05, .05, .5, 6), y); l.position.set(s * .25, .25, 0); g.add(l); }
  const tail = new T.Mesh(new T.ConeGeometry(.35, .8, 8), w); tail.rotation.x = -.9; tail.position.set(0, 1.5, -.85); g.add(tail); const lenco = new T.Mesh(new T.ConeGeometry(.48, .55, 12), new T.MeshStandardMaterial({ color: '#3a7ae0' })); lenco.position.set(0, 2.15, .5); lenco.rotation.x = -.3; g.add(lenco); return g; }
function makeBode() { const g = new T.Group(), f = new T.MeshStandardMaterial({ color: '#d8d0c0', roughness: .95 }), dk = new T.MeshStandardMaterial({ color: '#6a5a48' }), k = new T.MeshBasicMaterial({ color: '#111' });
  const b = new T.Mesh(new T.CylinderGeometry(.55, .55, 1.8, 12), f); b.rotation.x = Math.PI / 2; b.position.y = 1.3; g.add(b);
  for (const [x, z] of [[-.35, .6], [.35, .6], [-.35, -.6], [.35, -.6]]) { const l = new T.Mesh(new T.CylinderGeometry(.1, .09, 1, 6), dk); l.position.set(x, .5, z); g.add(l); }
  const h = new T.Mesh(new T.BoxGeometry(.55, .55, .8), f); h.position.set(0, 2, 1.15); h.rotation.x = .35; g.add(h); const beard = new T.Mesh(new T.ConeGeometry(.14, .5, 6), new T.MeshStandardMaterial({ color: '#f4f0e6' })); beard.rotation.x = Math.PI; beard.position.set(0, 1.55, 1.45); g.add(beard);
  for (const s of [-1, 1]) { const ho = new T.Mesh(new T.TorusGeometry(.25, .06, 6, 12, Math.PI * 1.2), dk); ho.position.set(s * .2, 2.35, .95); ho.rotation.y = s * .5; g.add(ho); const e = new T.Mesh(new T.SphereGeometry(.06, 6, 5), k); e.position.set(s * .2, 2.12, 1.52); g.add(e); const ea = new T.Mesh(new T.ConeGeometry(.1, .4, 6), f); ea.rotation.z = s * 1.9; ea.position.set(s * .38, 2.1, 1.05); g.add(ea); }
  const hat = new T.Mesh(new T.CylinderGeometry(.35, .6, .3, 14), new T.MeshStandardMaterial({ color: '#d8b060' })); hat.position.set(0, 2.42, 1.1); g.add(hat); return g; }
function makeSaci() { const g = new T.Group(), body = new T.Group(), skin = new T.MeshStandardMaterial({ color: '#5a3420', roughness: .7, emissive: '#000000' }), capM = new T.MeshStandardMaterial({ color: '#d4141e', emissive: '#ff1a1a', emissiveIntensity: .4, roughness: .6 }), wh = new T.MeshBasicMaterial({ color: '#ffffff' }), bk = new T.MeshBasicMaterial({ color: '#111111' });
  const leg = new T.Mesh(new T.CylinderGeometry(.17, .14, 1.4, 8), skin); leg.position.y = .7; body.add(leg); const foot = new T.Mesh(new T.BoxGeometry(.32, .16, .55), skin); foot.position.set(0, .08, .12); body.add(foot);
  const shorts = new T.Mesh(new T.CylinderGeometry(.44, .38, .55, 12), capM); shorts.position.y = 1.6; body.add(shorts); const tor = new T.Mesh(new T.CylinderGeometry(.34, .42, .95, 12), skin); tor.position.y = 2.3; body.add(tor);
  for (const s of [-1, 1]) { const arm = new T.Mesh(new T.CylinderGeometry(.1, .09, 1, 6), skin); arm.position.set(s * .55, 2.3, .1); arm.rotation.z = s * .6; arm.rotation.x = -.4; body.add(arm); const e = new T.Mesh(new T.SphereGeometry(.1, 8, 6), wh); e.position.set(s * .16, 3.25, .36); body.add(e); const pu = new T.Mesh(new T.SphereGeometry(.05, 6, 5), bk); pu.position.set(s * .16, 3.25, .45); body.add(pu); }
  const head = new T.Mesh(new T.SphereGeometry(.45, 16, 12), skin); head.position.y = 3.15; body.add(head); const smile = new T.Mesh(new T.TorusGeometry(.17, .03, 6, 12, Math.PI), wh); smile.rotation.z = Math.PI; smile.position.set(0, 3.0, .42); body.add(smile);
  const cap = new T.Mesh(new T.ConeGeometry(.42, 1.1, 14), capM); cap.position.set(0, 3.95, -.12); cap.rotation.x = -.35; body.add(cap); const pom = new T.Mesh(new T.SphereGeometry(.13, 8, 6), capM); pom.position.set(0, 4.42, -.38); body.add(pom);
  const pipe = new T.Group(), pm = new T.MeshStandardMaterial({ color: '#4a2a14' }); const st = new T.Mesh(new T.CylinderGeometry(.03, .03, .45, 6), pm); st.rotation.x = Math.PI / 2; st.position.z = .2; pipe.add(st); const bowl = new T.Mesh(new T.CylinderGeometry(.08, .06, .16, 8), pm); bowl.position.set(0, .06, .42); pipe.add(bowl); const ember = new T.PointLight('#ff6a20', .8, 4); ember.position.set(0, .15, .42); pipe.add(ember); pipe.position.set(.15, 3.0, .38); body.add(pipe);
  g.add(body); g.scale.setScalar(1.25);
  // redemoinho do Saci
  const wm = new T.MeshBasicMaterial({ color: '#efe2c4', transparent: true, opacity: .45, side: T.DoubleSide, depthWrite: false }), wg = new T.Group(); for (let k = 0; k < 3; k++) { const c = new T.Mesh(new T.ConeGeometry(1.6 - k * .35, 4.5, 18, 1, true), wm); c.rotation.x = Math.PI; c.position.y = 2.25; wg.add(c); } wg.visible = false; g.add(wg);
  return { g, body, skin, capM, whirl: wg }; }
function whirlMesh(sz) { const g = new T.Group(), m = new T.MeshBasicMaterial({ color: '#e8d8b0', transparent: true, opacity: .5, side: T.DoubleSide, depthWrite: false }); for (let k = 0; k < 2; k++) { const c = new T.Mesh(new T.ConeGeometry(sz * (1 - k * .3), sz * 2.6, 14, 1, true), m); c.rotation.x = Math.PI; c.position.y = sz * 1.3; g.add(c); } return g; }
function setupVila(G) { const { C, scene, D } = G;
  [.02, .34, .69].forEach((u, k) => { const p = place(C, u, k ? (k % 2 ? 4 : -4) : 3.5), g = new T.Group(); const st = new T.Mesh(new T.CylinderGeometry(.5, .7, .5, 10), new T.MeshStandardMaterial({ color: '#6a5a48', roughness: .9 })); st.position.y = .25; g.add(st);
    const f = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,180,90'), color: '#ffb060', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); f.scale.set(1.8, 2.4, 1); f.position.y = 1.2; g.add(f); const L = new T.PointLight('#ffa050', k === 0 ? 1.6 : .3, 12); L.position.y = 1.4; g.add(L);
    g.position.copy(p); scene.add(g); G.cps.push({ p, g, f, L, on: k === 0, u }); });
  // lampiões apagados (alguns no alto, precisa voar)
  const iron = new T.MeshStandardMaterial({ color: '#2a2a30', metalness: .6, roughness: .5 });
  [[.13, -1, 0], [.25, 1, 4.5], [.44, -1, 0], [.56, 1, 0], [.64, -1, 5]].forEach(([u, sd, up]) => { const i = Math.round(u * (C.N - 1)), s = C.S[i], d = sd * (s.w - 1.5), p = place(C, u, d), g = new T.Group(), hgt = 3.2 + up;
    const pole = new T.Mesh(new T.CylinderGeometry(.08, .13, hgt, 8), iron); pole.position.y = hgt / 2; g.add(pole); const arm = new T.Mesh(new T.BoxGeometry(.08, .08, .8), iron); arm.position.set(0, hgt - .1, .4); g.add(arm);
    const m = new T.MeshStandardMaterial({ color: '#4a4030', emissive: '#ffb040', emissiveIntensity: .05, roughness: .3, transparent: true, opacity: .9 }), c = new T.Mesh(new T.CylinderGeometry(.22, .16, .5, 6), m); c.position.set(0, hgt - .45, .78); g.add(c); const cap = new T.Mesh(new T.ConeGeometry(.3, .25, 6), iron); cap.position.set(0, hgt - .08, .78); g.add(cap);
    const L = new T.PointLight('#ffb050', 0, 14); L.position.set(0, hgt - .5, .78); g.add(L); g.position.copy(p); g.lookAt(place(C, u, 0).setY(p.y)); scene.add(g); g.updateMatrixWorld(true); const lp = c.getWorldPosition(new V3());
    G.cols.push({ x: p.x, z: p.z, r: .3, top: p.y + hgt }); G.qc.push({ p: lp, g, c, m, L, on: false }); });
  // porteira de madeira no fim da rua (com 5 lanterninhas)
  { const u = .745, i = Math.round(u * (C.N - 1)), s = C.S[i], g = new T.Group(), w = s.w * 2.2, h = 4.2, wood = new T.MeshStandardMaterial({ color: '#7a5030', roughness: .9 });
    for (let k = 0; k < 6; k++) { const pl = new T.Mesh(new T.BoxGeometry(w, .35, .25), wood); pl.position.y = .5 + k * .7; g.add(pl); } for (let k = -4; k <= 4; k++) { const po = new T.Mesh(new T.BoxGeometry(.3, h + .6, .35), wood); po.position.set(k * w / 9, h / 2, 0); g.add(po); }
    const x1 = new T.Mesh(new T.BoxGeometry(w * 1.02, .3, .2), wood); x1.rotation.z = Math.atan2(h, w); x1.position.y = h / 2; x1.position.z = .2; g.add(x1);
    const runes = []; for (let k = 0; k < 5; k++) { const r = new T.Mesh(new T.SphereGeometry(.32, 10, 8), new T.MeshBasicMaterial({ color: '#3a3020' })); r.position.set((k - 2) * 1.5, h + .7, .3); g.add(r); runes.push(r); }
    g.position.copy(place(C, u, 0)); g.lookAt(g.position.clone().add(s.t)); scene.add(g); G.gate = { g, i, runes, open: 0, y0: g.position.y, h: h + 1.2 }; }
  { const v = makeGalinha(), p = place(C, .045, -4.5); v.position.copy(p); v.lookAt(place(C, .03, 0)); scene.add(v); G.npcs.push({ id: 'gali', n: 'Dona Galinha', g: v, p, r: 3.6 }); }
  { const t = makeBode(), p = place(C, .715, 4.2); t.position.copy(p); t.lookAt(place(C, .7, 0)); scene.add(t); G.npcs.push({ id: 'bode', n: 'Seu Bode', g: t, p, r: 3.6 }); }
  loadKit(G, ['boi', 'porco', 'cachorro', 'gato', 'coelho', 'passarinho', 'aguia', 'borboleta', 'pisca', 'lua', 'peixe'], K => { kitForest(G, K, true); swimFish(G, K); });
  [.09, .16, .2, .29, .33, .39, .46, .52, .59, .62, .67, .71].forEach((u, k) => spawnShadow(u, (k % 3 - 1) * 3));
  { const sc = makeSaci(); sc.g.position.copy(place(C, .87, 0)); sc.g.visible = false; scene.add(sc.g); G.boss = { ...sc, hp: 40 * D.ehp, max: 40 * D.ehp, st: 'hop', t: 0, whirlT: 6, shotT: 3, half: false, li: Math.round(.87 * (C.N - 1)), ang: 0 }; G.whirls = []; }
  loadForestModels(G);
}
function lightLamp(c) { c.m.emissiveIntensity = 2.6; c.m.color.set('#ffe0a0'); c.L.intensity = 2.2; burst(c.p, '#ffc050', 30); }
function saciTick(dt) { const B = G.boss, P = G.pl, C = G.C, g = B.g, t = G.t, D = G.D, sp = D.spd * (B.half ? 1.3 : 1); B.t += dt; B.whirlT -= dt; B.shotT -= dt; B.hurt = (B.hurt || 0) - dt;
  const lo = confine(C, g.position, 1.5, B.li); B.li = lo.i; const gy = C.groundY(lo.i, lo.d);
  B.whirl.rotation.y += dt * 14; B.capM.emissiveIntensity = .4 + .2 * Math.sin(t * 6);
  if (B.st === 'hop') { B.ang += dt * .9 * sp; const tgt = P.p.clone().add(new V3(Math.cos(B.ang) * 7, 0, Math.sin(B.ang) * 7)), dir = tgt.sub(g.position).setY(0), l = dir.length(); if (l > .2) { dir.normalize(); g.position.addScaledVector(dir, Math.min(l, 7.5 * sp * dt)); }
    const lk = P.p.clone().sub(g.position); g.rotation.y = Math.atan2(lk.x, lk.z); const hop = Math.abs(Math.sin(B.t * 6.5)); g.position.y = gy + hop * 1.3; B.body.scale.y = 1 - (1 - hop) * .12;
    if (hop < .08 && (B.thud = (B.thud || 0) - dt) <= 0) { B.thud = .3; tone(120, 80, .08, .06, 'sine'); }
    if (B.whirlT <= 0) { B.st = 'whirl'; B.t = 0; B.inv = true; B.body.visible = false; B.whirl.visible = true; const a = Math.random() * 6.28; B.from = g.position.clone(); B.to = P.p.clone().add(new V3(Math.cos(a) * 8, 0, Math.sin(a) * 8)); noiseHit(1.2, 500, .3); msg('O Saci virou redemoinho!', 'Prepare-se para pular', 1400); }
    else if (B.shotT <= 0) { B.shotT = (B.half ? 3.2 : 4.5) / D.spd; const n = B.half ? 3 : 2; for (let k = 0; k < n; k++) { const m = whirlMesh(.45); m.position.copy(g.position).setY(gy); G.scene.add(m); const v = P.p.clone().sub(g.position).setY(0).normalize().applyAxisAngle(new V3(0, 1, 0), (k - (n - 1) / 2) * .6).multiplyScalar(5); G.whirls.push({ m, v, t: 0 }); } tone(300, 900, .5, .08, 'sawtooth'); } }
  else if (B.st === 'whirl') { const k = Math.min(1, B.t / 1.4); g.position.lerpVectors(B.from, B.to, k); const lc = locate(C, g.position, B.li); g.position.y = C.groundY(lc.i, lc.d); B.whirl.scale.setScalar(1 + Math.sin(k * Math.PI) * .3);
    if (k >= 1) { B.st = 'hop'; B.t = 0; B.inv = false; B.body.visible = true; B.whirl.visible = false; B.whirlT = (6 + Math.random() * 2) / D.spd; sBoom(); G.shake = .4; burst(g.position.clone().setY(g.position.y + 1), '#e8d8b0', 30);
      const ring = new T.Mesh(new T.TorusGeometry(1, .3, 6, 40), new T.MeshBasicMaterial({ color: '#ffe0a0', transparent: true, opacity: .8, blending: T.AdditiveBlending })); ring.rotation.x = Math.PI / 2; ring.position.copy(g.position).setY(g.position.y + .3); G.scene.add(ring); G.waves = G.waves || []; G.waves.push({ m: ring, r: 1, c: ring.position.clone(), hit: false }); } }
  if (!B.inv && P.p.distanceTo(g.position.clone().setY(g.position.y + 2)) < 2.4 && (B.cd = (B.cd || 0) - dt) <= 0) { B.cd = 1; hurt(14, g.position); P.en = Math.max(0, P.en - 40); msg('O Saci roubou sua luz!', '', 1000); }
  saciWhirls(dt); bossFx(dt); const fk = B.hurt > 0 ? 1 : 0; B.skin.emissive.setRGB(fk, fk, fk); G.ui.querySelector('.boss .bar i').style.width = Math.max(0, B.hp / B.max * 100) + '%'; }
function saciWhirls(dt) { const P = G.pl; G.whirls = (G.whirls || []).filter(w => { w.t += dt; const want = P.p.clone().sub(w.m.position).setY(0).normalize().multiplyScalar(5.5 * G.D.spd); w.v.lerp(want, Math.min(1, dt * .9)); w.m.position.addScaledVector(w.v, dt); const lo = locate(G.C, w.m.position); w.m.position.y = G.C.groundY(lo.i, lo.d); w.m.rotation.y += dt * 12;
    const low = P.p.y - w.m.position.y < 2.4; if (low && Math.hypot(P.p.x - w.m.position.x, P.p.z - w.m.position.z) < 1.1) { hurt(10, w.m.position); P.en = 0; msg('O redemoinho levou seu voo!', '', 1000); G.scene.remove(w.m); return false; }
    if (w.t > 7) { burst(w.m.position, '#e8d8b0', 10); G.scene.remove(w.m); return false; } return true; }); }
function saciHit(P, R) { let n = 0; G.whirls = (G.whirls || []).filter(w => { if (w.m.position.distanceTo(P.p) < R) { burst(w.m.position, '#fff0c0', 14); G.scene.remove(w.m); n++; return false; } return true; }); if (n) tone(800, 1400, .2, .08, 'triangle');
  const B = G.boss; if (B.inv && B.g.position.distanceTo(P.p) < R + 2) msg('Ele está no redemoinho!', 'Espere ele aparecer', 1000); }

/* ================= salvar ================= */
function sv() { try { return JSON.parse(localStorage.getItem('lume') || '{}'); } catch (e) { return {}; } }
/* ================= música feita no jogo ================= */
const MUS = { cave: { root: 196, sc: [0, 3, 5, 7, 10], bpm: 68, w: 'sine' }, forest: { root: 262, sc: [0, 2, 4, 7, 9], bpm: 86, w: 'triangle' }, vila: { root: 294, sc: [0, 2, 4, 5, 7, 9, 11], bpm: 104, w: 'triangle' } };
function note(c, out, t0, f, dur, vol, type) { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + Math.min(.04, dur * .3)); g.gain.exponentialRampToValueAtTime(.0005, t0 + dur); o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + dur + .05); }
function drum(c, out, t0, f, dur, vol) { const b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); const s = c.createBufferSource(); s.buffer = b; const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f; const g = c.createGain(); g.gain.value = vol; s.connect(fl); fl.connect(g); g.connect(out); s.start(t0); }
function musicTick() { const c = SFX.c; if (!c || !G || c.state !== 'running') return; let M = G.mus; if (!M) { const g = c.createGain(); g.gain.value = 0; g.connect(SFX.m); M = G.mus = { next: c.currentTime + .3, st: 0, g, mel: 4, ph: [] }; }
  if (G.musOff == null) G.musOff = sv().mus === '0'; const off = G.musOff; M.g.gain.setTargetAtTime(off || G.paused ? 0 : .55, c.currentTime, .4); if (off) return;
  const R = MUS[G.reg] || MUS.cave, boss = G.bossOn && !G.bossDead, night = G.W ? G.W.night : 0, rain = G.W ? G.W.cur.rain : 0, bpm = R.bpm * (boss ? 1.5 : 1) * (1 - .12 * night), sp = 60 / bpm / 2;
  const fr = k => R.root * Math.pow(2, (R.sc[((k % R.sc.length) + R.sc.length) % R.sc.length] + 12 * Math.floor(k / R.sc.length)) / 12);
  while (M.next < c.currentTime + .25) { const t0 = M.next, s = M.st % 32, bar = Math.floor(M.st / 32);
    if (s === 0) { M.ph = []; let k = 4; for (let n = 0; n < 16; n++) { k = clamp(k + [-2, -1, -1, 0, 1, 1, 2][(Math.random() * 7) | 0], 0, 9); M.ph.push(Math.random() < (night > .5 ? .45 : .7) ? k : null); } }
    // acorde longo
    if (s === 0 || s === 16) { const base = [0, 4, 3, 5][(bar * 2 + (s ? 1 : 0)) % 4]; [0, 2, 4].forEach(d => note(c, M.g, t0, fr(base + d) / 2, sp * 15, .025 + .015 * night, 'sine')); }
    // baixo
    if (s % 8 === 0) note(c, M.g, t0, fr([0, 4, 3, 5][(bar * 2 + (s >> 4)) % 4]) / 4, sp * 3, boss ? .09 : .06, boss ? 'sawtooth' : 'triangle');
    // melodia
    if (s % 2 === 0) { const k = M.ph[s >> 1]; if (k != null && !(rain > .6 && Math.random() < .4)) note(c, M.g, t0, fr(k) * (night > .5 ? 1 : 2), sp * (Math.random() < .3 ? 3 : 1.6), .035, R.w); }
    // batida
    if (boss) { if (s % 4 === 0) drum(c, M.g, t0, 180, .25, .5); if (s % 8 === 4) drum(c, M.g, t0, 3000, .12, .25); if (s % 2 === 1) drum(c, M.g, t0, 8000, .04, .06); }
    else if (G.reg === 'vila' && night < .5) { if (s % 8 === 0) drum(c, M.g, t0, 220, .18, .18); if (s % 4 === 2) drum(c, M.g, t0, 6000, .05, .05); }
    M.next += sp; M.st++; } }
/* ================= penas douradas e cores da chama ================= */
const CHAMAS = [['azul', 'Azul', .52, 0], ['verde', 'Verde', .33, 5], ['dourada', 'Dourada', .12, 10], ['roxa', 'Roxa', .78, 15], ['rosa', 'Rosa', .9, 20], ['arco', 'Arco-íris', -1, 28]];
const penasTotal = () => { const p = sv().penas || {}; return Object.values(p).reduce((a, l) => a + l.length, 0); };
function flameHue(t) { const id = G.chamaId || 'azul', c = CHAMAS.find(x => x[0] === id) || CHAMAS[0]; return c[2] < 0 ? (t * .08) % 1 : c[2]; }
function penasInit(G) { const C = G.C, got = (sv().penas || {})[G.reg] || [], seed = { cave: 1, forest: 40, vila: 80 }[G.reg] || 120; G.penas = [];
  const shp = new T.Shape(); shp.moveTo(0, -.5); shp.quadraticCurveTo(.32, -.1, .05, .55); shp.quadraticCurveTo(-.3, .1, 0, -.5); const geo = new T.ShapeGeometry(shp, 8), mat = new T.MeshStandardMaterial({ color: '#ffd24a', emissive: '#ffb020', emissiveIntensity: 1.3, side: T.DoubleSide, metalness: .4, roughness: .3 });
  for (let k = 0; k < 10; k++) { if (got.includes(k)) continue; const u = clamp(.05 + k * .072 + hsh(k + seed) * .04, .03, .8), i = Math.round(u * (C.N - 1)), s = C.S[i], d = (hsh(k + seed + 3) - .5) * 1.5 * s.w, up = k % 3 === 2 ? Math.min(5 + hsh(k + seed + 5) * 4, C.ceilY(i, d) - C.groundY(i, d) - 2) : 1.3;
    const g = new T.Group(), m = new T.Mesh(geo, mat); m.scale.setScalar(.9); g.add(m); const gl = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,210,90'), color: '#ffd060', transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .7 })); gl.scale.set(1.8, 1.8, 1); g.add(gl);
    const pil = new T.Mesh(new T.CylinderGeometry(.25, .25, 40, 8, 1, true), new T.MeshBasicMaterial({ color: '#ffe080', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); pil.position.y = 20; g.add(pil);
    g.position.copy(place(C, u, d, up)); G.scene.add(g); G.penas.push({ k, g, m, pil }); } }
function penasTick(dt) { const P = G.pl, t = G.t, show = pw('pisca'); (G.penas || []).forEach(p => { p.m.rotation.y = t * 2; p.g.position.y += Math.sin(t * 2 + p.k) * .004; p.pil.material.opacity = show ? .12 + .06 * Math.sin(t * 3 + p.k) : 0;
    if (!p.got && p.g.position.distanceTo(P.p) < 1.6) { p.got = true; G.scene.remove(p.g); const before = penasTotal(); lsave(s => { s.penas = s.penas || {}; (s.penas[G.reg] = s.penas[G.reg] || []).push(p.k); }); G._pw = null; const tot = before + 1, here = 10 - G.penas.filter(x => !x.got).length;
      sChime(6); burst(p.g.position, '#ffd24a', 24); toast('🪶 Pena dourada! ' + here + '/10 aqui · ' + tot + ' no total'); diaryAdd('pena');
      const nova = CHAMAS.find(c => c[3] === tot); if (nova) setTimeout(() => msg('Nova cor de chama: ' + nova[1] + '!', 'Escolha em Pausa → Lume', 2600), 800); if (tot === 8) setTimeout(() => msg('Novo poder: Escudo de luz!', 'Toque em ESCUDO para ficar protegido', 2800), 1600); } }); G.penas = (G.penas || []).filter(p => !p.got); }
/* ================= poderes ================= */
const PODERES = [['forte', 'Luz forte', 'Toque duas vezes rápido em LUZ para uma explosão de luz enorme.', 'Vença o Rei das Sombras'], ['pisca', 'Pisca ilumina', 'O Pisca mostra colunas de luz onde estão as penas douradas.', 'Vença o Curupira'], ['dash', 'Impulso', 'Toque em IMPULSO (ou Shift) para disparar para a frente.', 'Vença o Saci'], ['escudo', 'Escudo de luz', 'Toque em ESCUDO (ou R) e fique protegido por 3 segundos.', 'Junte 8 penas douradas'], ['forma', 'Formas vivas', 'Encoste num bicho e toque em LUZ para aprender a forma dele. Troque em FORMA (ou T).', 'Desde o começo']];
function pw(id) { if (G && G._pw && G.t - G._pw.t < 1 && id in G._pw.v) return G._pw.v[id]; const s = sv(), r = pw0(id, s); if (G) { if (!G._pw || G.t - G._pw.t >= 1) G._pw = { t: G.t, v: {} }; G._pw.v[id] = r; } return r; }
function pw0(id, s) { return id === 'forte' ? !!s.cave : id === 'pisca' ? !!s.forest : id === 'dash' ? !!s.vila : id === 'escudo' ? penasTotal() >= 8 : true; }
function bigBlast() { const P = G.pl; P.forteCd = 4; noiseHit(.8, 900, .5); tone(300, 1400, .6, .15, 'triangle'); vib(60); G.shake = .3;
  const ring = new T.Mesh(new T.SphereGeometry(1, 24, 16), new T.MeshBasicMaterial({ color: '#c8faff', transparent: true, opacity: .6, blending: T.AdditiveBlending, depthWrite: false })); ring.position.copy(P.p); G.scene.add(ring); G.fx.push({ m: ring, t: 0, T: .55, r: 11 });
  for (const e of G.enemies) if (!e.dead && e.p.distanceTo(P.p) < 11) hitEnemy(e, 2, P.p); const B = G.boss; if (G.bossOn && !G.bossDead && !B.inv && B.g.position.distanceTo(P.p) < 13) { B.hp -= 2; B.hurt = .2; if (!B.half && B.hp < B.max / 2) { B.half = true; G.R.onHalf(B); } if (B.hp <= 0) bossDie(); }
  if (G.R.onAttack && G.bossOn && !G.bossDead) G.R.onAttack(P, 11); for (const c of G.qc) if (!c.on && c.p.distanceTo(P.p) < 8) lightCrystal(c); }
function dash() { const P = G.pl; if (!pw('dash') || G.dead || G.dlg || G.paused || (P.dashCd || 0) > 0 || P.en < 15) return; P.dashCd = 1.1; P.en -= 15; const f = new V3(Math.sin(P.face), 0, Math.cos(P.face)); P.v.x = f.x * 24; P.v.z = f.z * 24; P.v.y = Math.max(P.v.y, 2.5); P.dashT = .25; tone(400, 1200, .25, .1, 'sawtooth'); burst(P.p, '#9ff3ff', 16); }
function shield() { const P = G.pl; if (!pw('escudo') || G.dead || G.paused || (P.shCd || 0) > 0) return; P.shCd = 10; P.inv = 3; P.shield = 3; tone(600, 900, .5, .1, 'sine'); if (!G.shM) { G.shM = new T.Mesh(new T.SphereGeometry(1.3, 20, 14), new T.MeshBasicMaterial({ color: '#9ff3ff', transparent: true, opacity: .25, blending: T.AdditiveBlending, depthWrite: false })); G.scene.add(G.shM); } }
/* ================= formas vivas ================= */
const FORMAS = { lume: { n: 'Lume', i: '🔥', d: 'A chama azul na lanterna. Voa bem.', spd: 1, jump: 8.5, drain: 1, def: 1, atk: 1 },
  cachorro: { n: 'Cachorro', i: '🐶', d: 'Corre rápido e fareja as penas por perto.', spd: 1.4, jump: 9, drain: 2.2, def: .9, atk: 1, faro: 1 },
  gato: { n: 'Gato', i: '🐱', d: 'Pula muito alto e cai de pé.', spd: 1.2, jump: 14, drain: 2, def: 1, atk: 1 },
  coelho: { n: 'Coelho', i: '🐰', d: 'Pulo duplo: toque em VOAR de novo no ar.', spd: 1.25, jump: 11, drain: 2, def: 1.1, atk: .9, dj: 1 },
  cavalo: { n: 'Cavalo', i: '🐴', d: 'O mais rápido de todos. Correndo, derruba as sombras.', spd: 2, jump: 10, drain: 2.5, def: .9, atk: 1, charge: 1 },
  boi: { n: 'Boi', i: '🐂', d: 'Forte: leva metade do dano e empurra tudo com a luz.', spd: .95, jump: 7.5, drain: 3, def: .5, atk: 1.5 },
  porco: { n: 'Porco', i: '🐷', d: 'Se cura sozinho aos poucos, e as bolinhas de luz curam o dobro.', spd: 1.05, jump: 8, drain: 2.5, def: .9, atk: 1, heal: 1 },
  passarinho: { n: 'Passarinho', i: '🐦', d: 'Voa gastando bem pouca energia.', spd: 1.15, jump: 9, drain: .45, def: 1.2, atk: .9 },
  aguia: { n: 'Águia', i: '🦅', d: 'Voa rápido e quase sem cansar.', spd: 1.6, jump: 9, drain: .25, def: 1, atk: 1.1 },
  peixe: { n: 'Peixe', i: '🐟', d: 'Forma aquática: mergulha e nada no fundo dos lagos (VOAR sobe, soltando ele desce). Fora da água só dá pulinhos.', spd: .5, jump: 5, drain: 4, def: 1, atk: 1, aqua: 1 } };
const FS = () => FORMAS[(G && G.forma) || 'lume'] || FORMAS.lume;
const formasTem = () => { if (G && G._fo && G.t - G._fo.t < 1) return G._fo.v; const v = ['lume'].concat(sv().formas || []); if (G) G._fo = { t: G.t, v }; return v; };
function makeCavalo(cor) { const r = new T.Group(), b = new T.Group(), c = new T.MeshStandardMaterial({ color: cor || '#8a5a30', roughness: .8 }), dk = new T.MeshStandardMaterial({ color: '#2a1a10', roughness: .9 }), k = new T.MeshBasicMaterial({ color: '#111' });
  const body = new T.Mesh(new T.CylinderGeometry(.55, .55, 1.9, 12), c); body.rotation.x = Math.PI / 2; body.position.y = 1.55; b.add(body); for (const z of [-.95, .95]) { const e = new T.Mesh(new T.SphereGeometry(.55, 12, 10), c); e.position.set(0, 1.55, z); b.add(e); }
  makeCavaloLegs(b, c, dk);
  const neck = new T.Mesh(new T.CylinderGeometry(.28, .4, 1.1, 10), c); neck.position.set(0, 2.25, 1.15); neck.rotation.x = .6; b.add(neck); const head = new T.Mesh(new T.BoxGeometry(.42, .45, .95), c); head.position.set(0, 2.75, 1.6); head.rotation.x = .35; b.add(head);
  const mane = new T.Mesh(new T.BoxGeometry(.12, .5, 1.1), dk); mane.position.set(0, 2.45, .95); mane.rotation.x = .6; b.add(mane); const tail = new T.Mesh(new T.ConeGeometry(.18, 1.1, 8), dk); tail.position.set(0, 1.3, -1.6); tail.rotation.x = -2.6; b.add(tail);
  for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.06, 6, 5), k); e.position.set(s * .22, 2.85, 1.75); b.add(e); const ea = new T.Mesh(new T.ConeGeometry(.08, .25, 6), c); ea.position.set(s * .14, 3.08, 1.35); b.add(ea); }
  b.traverse(o => { if (o.isMesh) o.castShadow = true; }); b.scale.setScalar(.85); r.add(b); return r; }
function formModel(id) { if (id === 'cavalo') return makeCavalo('#f0ece4'); const K = G.KF || {}; if (!K[id]) return null; return kitClone(K, id); }
function setForma(id) { const P = G.pl, L = P.lume; if (id !== 'lume' && !formModel(id)) { msg('Carregando a forma...', '', 900); return; } G.forma = id; if (L.form) { L.g.remove(L.form); L.form = null; }
  L.g.children.forEach(o => { if (o !== L.fl && o !== L.halo && o !== L.L) o.visible = id === 'lume'; });
  if (id !== 'lume') { const m = formModel(id), h = new T.Group(); h.add(m); h.position.y = FORMAS[id].aqua ? -.45 : -1.05; L.formS = FSC[id] || 1; h.scale.setScalar(L.formS); h.updateMatrixWorld(true); const bb = new T.Box3().setFromObject(h); L.g.add(h); L.form = h; h.userData.body = m; L.popT = .3; const hue = flameHue(G.t);
    m.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); if (o.material.emissive && !o.userData.glow) { o.material.emissive.setHSL(hue, 1, .5); o.material.emissiveIntensity = .22; } } }); L.fl.scale.setScalar(.5); L.fl.position.set(0, bb.max.y + .12, bb.max.z * .45); L.flY = bb.max.y + .12; L.halo.scale.set(2.2, 2.2, 1); } else { L.fl.scale.setScalar(1); L.fl.position.set(0, 0, 0); L.halo.scale.set(3.2, 3.2, 1); }
  burst(P.p, '#9ff3ff', 28); tone(500, 1000, .3, .1, 'triangle'); toast(FORMAS[id].i + ' Forma: ' + FORMAS[id].n + ' — ' + FORMAS[id].d); lsave(s => { s.forma = id; }); }
function nextForma() { if (!G || G.dead || G.paused || G.dlg) return; const l = formasTem(); setForma(l[(l.indexOf(G.forma || 'lume') + 1) % l.length]); }
function learnForma(P) { // encostar num bicho + LUZ
  for (const a of (G.animals || []).concat(G.swim || [])) { const id = a.n; if (!FORMAS[id] || a.g.position.distanceTo(P.p) > 3.6) continue; if (formasTem().includes(id)) continue; lsave(s => { s.formas = (s.formas || []).concat(id); }); G._fo = null; diaryAdd(id); burst(a.g.position.clone().setY(a.g.position.y + 1), '#9ff3ff', 40); sChime(4);
    msg('Lume aprendeu a forma: ' + FORMAS[id].n + '!', 'Toque em FORMA (ou T) para virar ' + FORMAS[id].n.toLowerCase(), 3000); G.ui.querySelector('.bForm').hidden = false; return true; } return false; }
function formaTick(dt) { const P = G.pl, F = FS(), L = P.lume; if (L.form) { const id = G.forma, h = L.form, body = h.userData.body, mv = Math.hypot(P.v.x, P.v.z), run = clamp(mv / 8, 0, 1); P.gph = (P.gph || 0) + dt * (4 + mv * 1.3); const ph = P.gph;
    body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); body.scale.set(1, 1, 1); h.rotation.x = 0; if (F.aqua) h.position.y = P.wet ? -.45 : -.85;
    if (F.aqua) { body.rotation.y = Math.sin(G.t * (P.wet ? 8 : 18)) * (.15 + .25 * run); if (P.wet) h.rotation.x = clamp(-P.v.y * .09, -.7, .7); else { body.rotation.z = Math.PI / 2 * .8; body.position.y = Math.abs(Math.sin(G.t * 9)) * .15; } }
    else if (id === 'aguia' || id === 'passarinho') { const air = !P.gnd; if (air) { body.scale.x = 1 - .3 * Math.abs(Math.sin(G.t * (id === 'aguia' ? 4 : 16))); body.rotation.x = -.12; body.position.y = Math.sin(G.t * (id === 'aguia' ? 4 : 16)) * .05; } else if (run > .1) body.position.y = Math.abs(Math.sin(ph * 2)) * .1; }
    else if (F.dj) { if (P.gnd && run > .05) { const k = Math.abs(Math.sin(ph * 1.2)); body.position.y = k * .35; body.scale.set(1 + (1 - k) * .14, .86 + k * .26, 1); } else if (!P.gnd) body.scale.set(.92, 1.12, .92); else body.scale.y = 1 + Math.sin(G.t * 3) * .02; }
    else { if (P.gnd && run > .05) { body.position.y = Math.abs(Math.sin(ph)) * .08 * (1 + run); body.rotation.x = Math.sin(ph * 2) * .05 * run; body.rotation.z = Math.sin(ph) * .035; } else if (P.gnd) body.scale.y = 1 + Math.sin(G.t * 2.2) * .015; else body.rotation.x = clamp(-P.v.y * .03, -.3, .3);
      const legs = body.children[0] && body.children[0].userData.legs; if (legs) legs.forEach((lg, k) => lg.rotation.x = P.gnd && run > .05 ? Math.sin(ph * 1.5 + GAIT[k]) * .75 * run : (P.gnd ? 0 : .5 * (k < 2 ? -1 : 1))); }
    if (L.popT > 0) { L.popT -= dt; const k = clamp(1 - L.popT / .3, 0, 1); h.scale.setScalar(L.formS * k * (1 + Math.sin(k * Math.PI) * .3)); } else h.scale.setScalar(L.formS); L.fl.position.y = (L.flY || 0) + body.position.y * L.formS; }
  if (F.heal && P.hp < P.max && !G.dead) P.hp = Math.min(P.max, P.hp + 2 * dt);
  if (F.faro && (P.faroT = (P.faroT || 0) - dt) <= 0) { P.faroT = 5; const n = (G.penas || []).filter(p => p.g.position.distanceTo(P.p) < 30); if (n.length) { toast('🐶 Faro: tem ' + n.length + ' pena' + (n.length > 1 ? 's' : '') + ' por perto!'); n.forEach(p => p.pil.material.opacity = .25); } }
  if (F.charge && Math.hypot(P.v.x, P.v.z) > 9) for (const e of G.enemies) if (!e.dead && e.p.distanceTo(P.p) < 2.2 && (e.chT = (e.chT || 0) - dt) <= 0) { e.chT = .6; hitEnemy(e, 1, P.p); }
  P.dashCd = (P.dashCd || 0) - dt; P.dashT = (P.dashT || 0) - dt; P.forteCd = (P.forteCd || 0) - dt; P.shCd = (P.shCd || 0) - dt; P.shield = (P.shield || 0) - dt;
  if (G.shM) { G.shM.visible = P.shield > 0; G.shM.position.copy(P.p); G.shM.material.opacity = .2 + .1 * Math.sin(G.t * 10); }
  const ui = G.ui; ui.querySelector('.bDash').hidden = !pw('dash'); ui.querySelector('.bShield').hidden = !pw('escudo'); ui.querySelector('.bForm').hidden = formasTem().length < 2;
  ui.querySelector('.bShield').style.opacity = P.shCd > 0 ? .45 : 1; ui.querySelector('.bDash').style.opacity = P.dashCd > 0 ? .45 : 1; }
/* ================= diário ================= */
const DIARIO = [['lume', 'Lume', 'A última luz do mundo. Uma chama azul que mora numa lanterna dourada e voa.'], ['lua', 'Lua, a mariposa', 'Segue qualquer luz. Foi a primeira a encontrar o Lume.'], ['vovo', 'Vovó Cogumelo', 'Mora na Caverna de Cristal e lembra de quando tudo brilhava.'], ['tito', 'Tito, o tatu mineiro', 'Cava túneis e sabe todos os segredos da caverna.'], ['brasa', 'Brasa, a pedrinha', 'Um carvãozinho que fala pouco, mas nunca apaga.'], ['peixe', 'Peixinho do lago', 'Pula no lago escuro da caverna, atrás da luz.'],
  ['rei', 'Rei das Sombras', 'Apagou os cristais da caverna. Quando pula, faz uma onda no chão.'], ['capi', 'Dona Capivara', 'A moradora mais calma da floresta. Adora chuva.'], ['jabu', 'Seu Jabuti', 'Devagar e sempre. Conhece cada árvore da floresta.'], ['pisca', 'Pisca, o vagalume', 'A barriga acende quando ele fica feliz.'], ['curupira', 'Curupira', 'Guardião da floresta, de pés virados para trás e cabelo de fogo.'],
  ['gali', 'Dona Galinha', 'Cuida da Vila do Sol Poente e sabe de todas as fofocas.'], ['bode', 'Seu Bode', 'Guarda a porteira da vila. Tem um chapéu de palha.'], ['saci', 'Saci-Pererê', 'Pula numa perna só, vira redemoinho e adora pregar peças.'],
  ['boi', 'Boi', 'Grandão e tranquilo. Na forma de boi, o Lume aguenta muito mais.'], ['cachorro', 'Cachorro caramelo', 'Segue você por todo lado. Tem um faro incrível.'], ['gato', 'Gato laranja', 'Pula alto e sempre cai de pé.'], ['coelho', 'Coelho branco', 'Rápido e assustado. Dá pulos duplos.'], ['porco', 'Porquinho', 'Redondo e feliz. Sara rapidinho.'], ['cavalo', 'Cavalo', 'O mais veloz da vila.'], ['passarinho', 'Passarinho azul', 'Voa embora quando você chega perto.'], ['aguia', 'Águia', 'Plana bem alto no céu durante o dia.'], ['borboleta', 'Borboleta', 'Aparece na primavera e no verão.'], ['perola', 'Pérola do lago', 'Fica no fundo dos lagos, dentro de uma conchinha. Cura a luz do Lume.'], ['pena', 'Pena dourada', 'Penas escondidas pelas regiões. Juntando, a chama do Lume ganha cores novas.']];
function diaryAdd(id) { if (!DIARIO.find(d => d[0] === id)) return; const s = sv(); if ((s.diario || []).includes(id)) return; lsave(x => { x.diario = (x.diario || []).concat(id); }); if (G && id !== 'lume' && id !== 'pena') toast('📖 Novo no diário: ' + DIARIO.find(d => d[0] === id)[1]); }
/* ================= painéis: mapa, diário, Lume ================= */
function subPanel(title, html, onOpen) { G.paused = true; const el = G.ui.querySelector('.panel'); el.hidden = false; el.innerHTML = '<div class="wide"><h2></h2>' + html + '<button class="main">Voltar</button></div>'; el.querySelector('h2').textContent = title; el.querySelector('button.main').onclick = () => pause(true); onOpen && onOpen(el); }
function mapPanel() { subPanel('Mapa: ' + G.R.name, '<canvas class="map" width="600" height="600"></canvas><p class="leg"><b style="color:#7ff0ff">▲</b> você &nbsp; <b style="color:#ff9a40">●</b> fogueira &nbsp; <b style="color:#ffe060">●</b> ' + ({ cave: 'cristal', forest: 'vagalume', vila: 'lampião' }[G.reg] || 'missão') + ' &nbsp; <b style="color:#7ab0ff">●</b> amigo &nbsp; <b style="color:#ffffff">●</b> pena' + (pw('pisca') ? '' : ' (aparece depois do Curupira)') + ' &nbsp; <b style="color:#ff4a5a">●</b> chefe</p>', el => {
  const cv = el.querySelector('canvas'), x = cv.getContext('2d'), S = G.C.S; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; S.forEach(s => { a = Math.min(a, s.p.x); b = Math.max(b, s.p.x); c = Math.min(c, s.p.z); d = Math.max(d, s.p.z); });
  const sc = 540 / Math.max(b - a, d - c), X = p => 30 + (p.x - a) * sc + (540 - (b - a) * sc) / 2, Y = p => 30 + (p.z - c) * sc + (540 - (d - c) * sc) / 2;
  x.fillStyle = 'rgba(10,14,40,.6)'; x.fillRect(0, 0, 600, 600); x.lineCap = 'round'; x.strokeStyle = G.reg === 'cave' ? '#3a3a7a' : '#4a6a3a'; x.beginPath(); S.forEach((s, i) => { if (i % 3) return; x.lineWidth = s.w * sc * 2; x.lineTo(X(s.p), Y(s.p)); }); x.stroke();
  x.strokeStyle = '#c8a878'; x.lineWidth = 3; x.beginPath(); S.forEach((s, i) => { if (i % 3 === 0) x.lineTo(X(s.p), Y(s.p)); }); x.stroke();
  const dot = (p, col, r) => { x.fillStyle = col; x.beginPath(); x.arc(X(p), Y(p), r, 0, 6.28); x.fill(); };
  G.cps.forEach(cp => dot(cp.p, cp.on ? '#ff9a40' : '#6a4a30', 7)); G.qc.forEach(q => dot(q.p, q.on ? '#ffe060' : '#7a7a7a', 7)); if (pw('pisca')) (G.penas || []).forEach(p => dot(p.g.position, '#ffffff', 5)); G.npcs.forEach(n => dot(n.p, '#7ab0ff', 6));
  if (!G.bossDead) dot(G.boss.g.position.clone().copy(place(G.C, .87, 0)), '#ff4a5a', 10); dot(G.exit.p, G.exit.open ? '#ffffff' : '#555', 8);
  const P = G.pl.p; x.save(); x.translate(X(P), Y(P)); x.rotate(-G.pl.face + Math.PI); x.fillStyle = '#7ff0ff'; x.beginPath(); x.moveTo(0, -12); x.lineTo(8, 9); x.lineTo(-8, 9); x.closePath(); x.fill(); x.restore(); }); }
function diaryPanel() { const got = sv().diario || []; subPanel('Diário do Lume', '<p>' + got.length + ' de ' + DIARIO.length + ' descobertos</p><div class="diary">' + DIARIO.map(([id, n, d]) => got.includes(id) ? '<div><b>' + n + '</b><span>' + d + '</span></div>' : '<div class="no"><b>???</b><span>Ainda não descoberto</span></div>').join('') + '</div>'); }
function lumePanel() { const s = sv(), tot = penasTotal(), fs = formasTem(); subPanel('Lume: chama, formas e poderes', '<p>🪶 ' + tot + ' penas douradas</p><label>Cor da chama<select id="lCh">' + CHAMAS.map(c => '<option value="' + c[0] + '"' + (tot < c[3] ? ' disabled' : '') + ((s.chama || 'azul') === c[0] ? ' selected' : '') + '>' + c[1] + (tot < c[3] ? ' (' + c[3] + ' penas)' : '') + '</option>').join('') + '</select></label>' +
  '<label>Forma<select id="lFo">' + Object.entries(FORMAS).map(([k, f]) => '<option value="' + k + '"' + (fs.includes(k) ? '' : ' disabled') + ((G.forma || 'lume') === k ? ' selected' : '') + '>' + f.i + ' ' + f.n + (fs.includes(k) ? '' : ' (encontre um ' + f.n.toLowerCase() + ')') + '</option>').join('') + '</select></label>' +
  '<div class="diary">' + PODERES.map(([id, n, d, how]) => '<div' + (pw(id) ? '' : ' class="no"') + '><b>' + (pw(id) ? '✦ ' : '🔒 ') + n + '</b><span>' + (pw(id) ? d : how) + '</span></div>').join('') + '</div>', el => {
    el.querySelector('#lCh').onchange = e => { G.chamaId = e.target.value; lsave(x => { x.chama = e.target.value; }); }; el.querySelector('#lFo').onchange = e => { const id = e.target.value; G.paused = false; setForma(id); G.paused = true; }; }); }

/* ================= água: lagos fundos, nadar e a forma de peixe ================= */
function mkLakes(S, N, list) { return list.map(([u, df, R, dep]) => { const i0 = Math.round(u * (N - 1)), s = S[i0]; return { i0, d0: df * s.w, R: R < 0 ? -R * s.w : R, dep }; }); }
function lakeDep(LK, i, d) { let x = 0; for (const l of LK) { const dist = Math.hypot((i - l.i0) * .57, d - l.d0); if (dist < l.R) { const k = 1 - dist / l.R; x += l.dep * k * k * (3 - 2 * k); } } return x; }
function lakeFin(C, LK) { C.lakes = LK.map(l => { const s = C.S[l.i0], p = s.p.clone().addScaledVector(s.r, l.d0); return { x: p.x, z: p.z, r: l.R * .9, y: C.groundY(l.i0, l.d0) + l.dep - .4, i0: l.i0, d0: l.d0 }; }); return C; }
function waterAt(p) { for (const l of (G.C.lakes || [])) if (Math.hypot(p.x - l.x, p.z - l.z) < l.r) return l; return null; }
const FSC = { gato: 1.25, coelho: 1.35, passarinho: 1.7, peixe: 1.4, boi: .7, aguia: .6, cachorro: 1.1, porco: 1.1 };
function aguaInit(G) { const C = G.C, lite = G.q === 'low'; G.perolas = []; G.lilies = [];
  (C.lakes || []).forEach((l, n) => {
    if (!(G.reg === 'cave' && n === 0 && G.lake)) { const w = new T.Mesh(new T.CircleGeometry(l.r / .9 * .97, 40), new T.MeshStandardMaterial({ color: '#2a6a9a', emissive: '#0a2a40', metalness: .35, roughness: .08, transparent: true, opacity: .74, side: T.DoubleSide, depthWrite: false })); w.rotation.x = -Math.PI / 2; w.position.set(l.x, l.y, l.z); w.renderOrder = 2; G.scene.add(w); }
    else G.lake.material.side = T.DoubleSide;
    // pérolas no fundo
    for (let k = 0; k < 3; k++) { const a = hsh(k + n * 7) * 6.28, r = l.r * (.15 + hsh(k + n * 7 + 1) * .45), x = l.x + Math.cos(a) * r, z = l.z + Math.sin(a) * r, lo = locate(C, new V3(x, 0, z), l.i0), g = new T.Group();
      const m = new T.Mesh(new T.SphereGeometry(.22, 14, 10), new T.MeshStandardMaterial({ color: '#fff6f0', emissive: '#bfe8ff', emissiveIntensity: .6, metalness: .3, roughness: .15 })); g.add(m); const sh = new T.Mesh(new T.SphereGeometry(.42, 12, 6, 0, 6.28, 0, 1.4), new T.MeshStandardMaterial({ color: '#c89ab8', side: T.DoubleSide, roughness: .5 })); sh.rotation.x = Math.PI; sh.position.y = -.12; sh.scale.y = .5; g.add(sh);
      g.position.set(x, C.groundY(lo.i, lo.d) + .3, z); G.scene.add(g); G.perolas.push({ m: g }); }
    // vitórias-régias na superfície
    if (G.reg !== 'cave') for (let k = 0; k < (lite ? 4 : 9); k++) { const a = hsh(k + n * 13) * 6.28, r = l.r * (.3 + hsh(k + n * 13 + 2) * .6), p = new T.Mesh(new T.CircleGeometry(.6 + hsh(k) * .5, 16, .3, 5.9), new T.MeshStandardMaterial({ color: '#3a8a3a', roughness: .7, side: T.DoubleSide })); p.rotation.x = -Math.PI / 2; p.rotation.z = hsh(k + 5) * 6; p.position.set(l.x + Math.cos(a) * r, l.y + .03, l.z + Math.sin(a) * r); p.userData.y = p.position.y; G.scene.add(p); G.lilies.push(p);
      if (k % 3 === 0) { const f = new T.Mesh(new T.ConeGeometry(.16, .25, 6, 1, true), new T.MeshStandardMaterial({ color: '#ff9ad0', emissive: '#ff6ab0', emissiveIntensity: .3, side: T.DoubleSide })); f.rotation.x = Math.PI; f.position.y = .02; f.rotation.x = -Math.PI / 2; p.add(f); f.rotation.set(Math.PI / 2, 0, 0); f.position.set(0, 0, .12); } } }); }
function swimStep(P, wl, fly, dt) { const F = FS(); P.gnd = false; P.coyote = 0; P.dj = false;
  if (F.aqua) { P.v.y = lerp(P.v.y, fly ? 4.5 : -1.6, Math.min(1, dt * 3)); P.en = Math.min(100, P.en + 20 * dt); if (fly && P.p.y > wl.y - .5) P.v.y = Math.max(P.v.y, 9); }
  else { const tgt = wl.y - .15; P.v.y = lerp(P.v.y, (tgt - P.p.y) * 4, Math.min(1, dt * 4)); if (fly && P.p.y > tgt - .35) { P.v.y = 8; sJump(); } } }
function aguaTick(dt) { const P = G.pl, cam = G.camera.position; let uw = null; for (const l of (G.C.lakes || [])) if (Math.hypot(cam.x - l.x, cam.z - l.z) < l.r && cam.y < l.y) uw = l;
  G.ui.querySelector('.agua').style.opacity = uw ? 1 : 0; const fg = G.scene.fog;
  if (fg) { if (uw) { if (!G.uw) G.uw = { c: fg.color.clone(), d: fg.density }; fg.color.set('#0e4a6a'); fg.density = .08; } else if (G.uw) { fg.color.copy(G.uw.c); fg.density = G.uw.d; G.uw = null; } }
  if (!!P.wet !== !!P.wasWet) { if (P.wl || P.wasWl) { const l = P.wl || P.wasWl; burst(new V3(P.p.x, l.y + .1, P.p.z), '#cfeeff', 18); noiseHit(.35, 1500, .25); } P.wasWet = P.wet; P.wasWl = P.wl; }
  if (P.wet && FS().aqua && Math.random() < dt * 5) { const b = new T.Sprite(G.bubM || (G.bubM = new T.SpriteMaterial({ map: glowTex('220,240,255'), color: '#dff4ff', transparent: true, depthWrite: false, opacity: .8 }))); b.scale.setScalar(.12 + Math.random() * .14); b.position.copy(P.p).add(new V3((Math.random() - .5) * .4, .3, (Math.random() - .5) * .4)); G.scene.add(b); (G.bubs = G.bubs || []).push({ m: b, y: P.wl.y }); }
  G.bubs = (G.bubs || []).filter(b => { b.m.position.y += dt * 1.6; b.m.position.x += Math.sin(G.t * 6 + b.m.id) * dt * .3; if (b.m.position.y > b.y) { G.scene.remove(b.m); return false; } return true; });
  (G.perolas || []).forEach(p => { if (p.got) return; p.m.children[0].position.y = Math.sin(G.t * 2) * .03; if (p.m.position.distanceTo(P.p) < 1.6) { p.got = true; G.scene.remove(p.m); P.hp = Math.min(P.max, P.hp + 30); sChime(5); burst(p.m.position, '#e8f6ff', 20); toast('🦪 Pérola do lago! Sua luz cresceu'); diaryAdd('perola'); } });
  (G.lilies || []).forEach((m, k) => m.position.y = m.userData.y + Math.sin(G.t * 1.2 + k) * .03); }
function swimFish(G, K) { if (!K.peixe) return; G.swim = G.swim || []; (G.C.lakes || []).forEach((l, n) => { for (let k = 0; k < (G.q === 'low' ? 2 : 4); k++) { const g = kitClone(K, 'peixe'); G.scene.add(g); G.swim.push({ n: 'peixe', g, lk: l, a: hsh(k + n * 3) * 6.28, rr: l.r * (.25 + hsh(k + n * 3 + 1) * .5), h: .8 + hsh(k + n) * 1.4, sp: .5 + hsh(k + 9) * .4 }); } }); }
function makeCavaloLegs(b, c, dk) { const legs = []; for (const [x, z] of [[-.3, .8], [.3, .8], [-.3, -.8], [.3, -.8]]) { const lg = new T.Group(); lg.position.set(x, 1.35, z); const l = new T.Mesh(new T.CylinderGeometry(.13, .1, 1.3, 8), c); l.position.y = -.65; lg.add(l); const h = new T.Mesh(new T.CylinderGeometry(.13, .14, .16, 8), dk); h.position.y = -1.27; lg.add(h); b.add(lg); legs.push(lg); } b.userData.legs = legs; }
const GAIT = [0, Math.PI, Math.PI * .5, Math.PI * 1.5];

/* ================= regiões ================= */
function envCave(G) { const { scene, q } = G; scene.background = new T.Color('#05040f'); scene.fog = new T.FogExp2('#0a0820', q === 'low' ? .03 : .022); scene.add(new T.HemisphereLight('#5a66d8', '#2a1838', .4)); }
const REG = {
  cave: { name: 'Caverna de Cristal', build: buildCave, env: envCave, decorate, setup: setupCave, first: 'vovo', tick: bossTick, rockTint: '#9a94c8', runeOn: '#7ff0ff',
    light: c => { lit(c); c.L.intensity = 2.5; burst(c.p, '#9ff3ff', 40); }, itemMsg: n => 'Cristal aceso! ' + n + '/5', allMsg: ['O portão se abriu!', 'Siga até o fundo da caverna'],
    quest: () => G.lit >= 5 ? 'Atravesse o portão e enfrente o Rei das Sombras' : G.quest === 0 ? 'Fale com a Vovó Cogumelo' : 'Acenda os cristais apagados: ' + G.lit + '/5',
    talkKey: id => { if (id === 'vovo') { const k = G.quest === 0 ? 'vovo0' : G.lit >= 5 ? 'vovo2' : 'vovo1'; if (G.quest === 0) G.quest = 1; return k; } return G.bossDead ? 'tito2' : G.lit >= 5 ? 'tito1' : 'tito0'; },
    bossName: 'REI DAS SOMBRAS', bossIntro: ['REI DAS SOMBRAS', 'Quando ele pular, voe!'], bossDown: ['Rei das Sombras derrotado!', 'Pegue o fragmento de luz'],
    onHalf: B => { msg('O Rei está furioso!', 'Mais sombras apareceram', 1800); spawnShadow(0, 0, B.g.position.clone().addScaledVector(G.C.S[B.li].r, 5)); spawnShadow(0, 0, B.g.position.clone().addScaledVector(G.C.S[B.li].r, -5)); },
    done: ['Caverna de Cristal concluída!', 'Você acendeu a caverna e derrotou o Rei das Sombras. Lá fora, a Floresta espera por você!'], next: 'forest', bossId: 'rei', power: 'Luz forte (toque duas vezes rápido em LUZ).' },
  forest: { name: 'Floresta dos Vagalumes', build: buildForest, env: envForest, decorate: decorateForest, setup: setupForest, first: 'capi', tick: curupiraTick, rockTint: '#b8b2a4', runeOn: '#ffd23a',
    light: freeFirefly, itemMsg: n => 'Vagalume livre! ' + n + '/5', allMsg: ['A parede de espinhos murchou!', 'Siga a trilha até a clareira'],
    quest: () => G.lit >= 5 ? 'Atravesse os espinhos e acalme o Curupira' : G.quest === 0 ? 'Fale com a Dona Capivara' : 'Solte os vagalumes presos: ' + G.lit + '/5',
    talkKey: id => { if (id === 'capi') { const k = G.quest === 0 ? 'capi0' : G.lit >= 5 ? 'capi2' : 'capi1'; if (G.quest === 0) G.quest = 1; return k; } return G.bossDead ? 'jabu2' : G.lit >= 5 ? 'jabu1' : 'jabu0'; },
    bossName: 'CURUPIRA', bossIntro: ['CURUPIRA', 'O guardião da floresta está furioso!'], bossDown: ['O Curupira se acalmou!', 'Ele deixou um fragmento de luz'],
    onHalf: B => { msg('O Curupira se multiplicou!', 'Ache o que tem os pés virados para trás', 2400); B.cloneT = 0; }, onAttack: curupiraHit,
    done: ['Floresta dos Vagalumes concluída!', 'Você soltou os vagalumes e acalmou o Curupira. A Vila do Sol Poente espera por você!'], hitY: 2.4, next: 'vila', bossId: 'curupira', power: 'Pisca ilumina (ele mostra onde estão as penas douradas).' },
  vila: { name: 'Vila do Sol Poente', build: buildVila, env: envForest, decorate: decorateVila, setup: setupVila, first: 'gali', tick: saciTick, rockTint: '#c8b8a0', runeOn: '#ffc040',
    light: lightLamp, itemMsg: n => 'Lampião aceso! ' + n + '/5', allMsg: ['A porteira se abriu!', 'Siga até o terreiro do Saci'],
    quest: () => G.lit >= 5 ? 'Passe a porteira e enfrente o Saci' : G.quest === 0 ? 'Fale com a Dona Galinha' : 'Acenda os lampiões da vila: ' + G.lit + '/5',
    talkKey: id => { if (id === 'gali') { const k = G.quest === 0 ? 'gali0' : G.lit >= 5 ? 'gali2' : 'gali1'; if (G.quest === 0) G.quest = 1; return k; } return G.bossDead ? 'bode2' : G.lit >= 5 ? 'bode1' : 'bode0'; },
    bossName: 'SACI', bossIntro: ['SACI-PERERÊ', 'Acerte o gorro vermelho quando ele não estiver no redemoinho!'], bossDown: ['O Saci devolveu a luz da vila!', 'Ele deixou um fragmento de luz'],
    onHalf: B => { msg('O Saci ficou mais rápido!', 'Agora ele solta três redemoinhos', 2200); }, onAttack: saciHit, hitY: 3,
    done: ['Vila do Sol Poente concluída!', 'Você acendeu os lampiões e o Saci devolveu a luz. A festa na vila vai até de manhã!'], bossId: 'saci', power: 'Impulso (botão IMPULSO ou Shift).' } };
window.LUME = { start: (d, reg) => { G0dif = d; if (!reg) { let s = {}; try { s = JSON.parse(localStorage.getItem('lume') || '{}'); } catch (e) { } reg = s.forest ? 'vila' : s.cave ? 'forest' : 'cave'; } start(d, reg); }, get G() { return G; } };
})();
