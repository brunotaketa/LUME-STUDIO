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
#lg .quest em{display:block;font-style:normal;font-weight:600;color:#ffe080;font-size:12px;margin-top:4px}
#lg .rolo{height:52vh;overflow:hidden;position:relative;-webkit-mask:linear-gradient(transparent,#000 15%,#000 85%,transparent);mask:linear-gradient(transparent,#000 15%,#000 85%,transparent)}#lg .rolo>div{animation:rolo 38s linear infinite;text-align:center;padding:52vh 0}#lg .rolo h3{margin:22px 0 4px;color:#ffe080;font-size:16px}#lg .rolo p{margin:0;opacity:.9;font-size:14px}@keyframes rolo{to{transform:translateY(-100%)}}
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
#lg .clk{position:absolute;right:calc(max(14px,env(safe-area-inset-right,0px)) + 58px);top:max(12px,env(safe-area-inset-top,0px));height:48px;padding:3px 12px;border-radius:14px;background:rgba(10,14,40,.6);border:1px solid rgba(160,200,255,.35);color:#fff;font:800 16px Nunito,sans-serif;display:flex;flex-direction:column;justify-content:center;align-items:flex-end;line-height:1.1}#lg .clk small{font:700 11px Nunito,sans-serif;color:#bcd0ff}#lg .toast{position:absolute;left:50%;top:max(70px,calc(env(safe-area-inset-top,0px) + 66px));transform:translateX(-50%);background:rgba(8,12,36,.72);border:1px solid rgba(160,200,255,.3);color:#fff;font:700 15px Nunito,sans-serif;padding:8px 16px;border-radius:20px;opacity:0;transition:opacity .5s;pointer-events:none;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis}#lg .panel label{display:flex;flex-direction:column;gap:4px;text-align:left;font:700 14px Nunito,sans-serif;color:#bcd0ff}#lg .panel select{font:700 16px Nunito,sans-serif;padding:10px;border-radius:12px;background:#141a44;color:#fff;border:1px solid #4a5bb0;min-height:44px}#lg .bDash{width:66px;height:66px;right:calc(max(20px,env(safe-area-inset-right,0px)) + 100px);bottom:calc(max(20px,env(safe-area-inset-bottom,0px)) + 112px);font-size:11px}#lg .bShield{width:66px;height:66px;right:calc(max(20px,env(safe-area-inset-right,0px)) + 14px);bottom:calc(max(20px,env(safe-area-inset-bottom,0px)) + 196px);font-size:11px}#lg .bForm{width:66px;height:66px;right:calc(max(20px,env(safe-area-inset-right,0px)) + 100px);bottom:calc(max(20px,env(safe-area-inset-bottom,0px)) + 196px);font-size:11px;border-color:#b8ffb0}#lg .panel .wide{max-width:min(640px,94vw);max-height:92vh;overflow:auto}#lg .panel canvas.map{position:static;inset:auto;width:min(420px,80vw,58vh);height:auto;aspect-ratio:1;border-radius:14px;display:block;margin:0 auto;touch-action:auto}#lg .leg{font-size:12px}#lg .dnum{position:absolute;left:0;top:0;pointer-events:none;font:900 22px/1 system-ui,sans-serif;color:#fff6c8;text-shadow:0 2px 0 #3a2200,0 0 10px rgba(255,220,120,.8);z-index:6}#lg .dnum.big{font-size:30px;color:#ffe060}#lg .dnum.ruim{color:#ff6a7a;text-shadow:0 2px 0 #300,0 0 8px rgba(255,60,80,.8)}#lg .combo{position:absolute;right:max(18px,env(safe-area-inset-right));top:96px;font:900 26px/1 system-ui,sans-serif;color:#ffe060;text-shadow:0 3px 0 #5a2a00,0 0 14px rgba(255,200,60,.7);opacity:0;transition:opacity .4s;pointer-events:none}#lg .combo.pop{animation:cpop .25s}@keyframes cpop{0%{transform:scale(1.6)}100%{transform:scale(1)}}#lg .ehp{position:absolute;left:0;top:0;width:54px;height:6px;border-radius:4px;background:rgba(0,0,0,.6);border:1px solid rgba(255,255,255,.35);pointer-events:none;display:none;overflow:hidden}#lg .ehp i{display:block;height:100%;background:linear-gradient(90deg,#ff3a6a,#ff9a6a)}
#lg .fraca{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(255,0,40,0) 55%,rgba(200,0,30,.55))}
#lg .encanto{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .3s;background:radial-gradient(ellipse at center,rgba(255,120,200,0) 35%,rgba(255,80,190,.4))}#lg .cine{position:absolute;inset:0;pointer-events:none;z-index:20}#lg .cine:before,#lg .cine:after{content:'';position:absolute;left:0;right:0;height:0;background:#000;transition:height .5s}#lg .cine:before{top:0}#lg .cine:after{bottom:0}#lg .cine.on:before,#lg .cine.on:after{height:11vh}#lg .wheel{position:absolute;inset:0;background:rgba(5,8,22,.6);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);z-index:30}#lg .wheel button{position:absolute;transform:translate(-50%,-50%);width:86px;height:86px;border-radius:50%;border:2px solid rgba(180,255,200,.6);background:rgba(18,28,52,.9);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font:700 12px Nunito,sans-serif;gap:2px}#lg .wheel button i{font-style:normal;font-size:30px;line-height:1}#lg .wheel button.cur{border-color:#ffe060;box-shadow:0 0 20px rgba(255,224,96,.6)}#lg .wheel button:disabled{opacity:.35}#lg .wheel .x{left:50%;top:50%;width:66px;height:66px}#lg .fotobar{position:absolute;left:50%;bottom:max(16px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:flex;gap:8px;z-index:25}#lg .fotobar button{padding:12px 16px;border-radius:14px;border:1px solid rgba(255,255,255,.4);background:rgba(10,14,40,.7);color:#fff;font:800 15px Nunito,sans-serif}#lg.foto>:not(canvas):not(.fotobar){display:none!important}#lg .panel label.ck{flex-direction:row}#lg .panel input[type=range]{width:100%}#lg .vg{width:100%;text-align:left;padding:10px 12px;border-radius:10px;border:0;background:rgba(30,40,100,.6);color:#d9fbff;font:800 15px Nunito,sans-serif}#lg .vg:disabled{opacity:.45}#lg .diary{display:grid;gap:6px;max-height:46vh;overflow:auto;text-align:left}#lg .diary div{background:rgba(30,40,100,.5);border-radius:10px;padding:8px 10px}#lg .diary b{display:block;color:#d9fbff;font:800 15px Nunito,sans-serif}#lg .diary span{color:#bcd0ff;font:600 13px Nunito,sans-serif}#lg .diary .no{opacity:.5}#lg .agua{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .25s;background:radial-gradient(ellipse at 50% 25%,rgba(70,180,240,.16),rgba(6,36,86,.55))}#lg .keys{position:absolute;left:50%;bottom:max(14px,env(safe-area-inset-bottom,0px));transform:translateX(-50%);font:600 13px Nunito,sans-serif;color:#9fb0e6;background:rgba(8,10,34,.55);padding:6px 12px;border-radius:10px;pointer-events:none;white-space:nowrap}
`;
function buildUI() {
  if (!$('#lgCss')) { const st = document.createElement('style'); st.id = 'lgCss'; st.textContent = CSS; document.head.appendChild(st); }
  const d = document.createElement('div'); d.id = 'lg';
  d.innerHTML = `<canvas></canvas><div class="agua"></div><div class="encanto"></div><div class="combo"></div><div class="fraca"></div><div class="cine"></div><div class="wheel" hidden></div><div class="fotobar" hidden><button data-f="-">➖</button><button data-f="+">➕</button><button data-f="fil">🎨 Normal</button><button data-f="shot">📸 Salvar</button><button data-f="x">✕ Sair</button></div>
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
  const crGeo = quartz(21, lite ? 3 : 5, '#ffffff').geo.clone(); crGeo.scale(1.5, 2.4, 1.5); crGeo.translate(0, -.15, 0);
  const cols = ['#5fe3ff', '#b47cff', '#ff7ad9'], m4 = new T.Matrix4(), qt = new T.Quaternion(), sc = new V3();
  cols.forEach((c, ci) => { const n = lite ? 70 : 150, mat = crysMat(G, c, .86, .28), im = new T.InstancedMesh(crGeo, mat, n); mat.color.set(c).lerp(new T.Color('#ffffff'), .2); mat.envMapIntensity = 1;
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
function loadModels(G, noCrys) { if (!T.GLTFLoader) return; const ld = new T.GLTFLoader(), me = G;
  const U = window.LUME_GLB || {}; ld.load(U.pedras || 'arte/modelos/caverna/pedras.glb', g => { if (G !== me || me.stop) return; rocks(me, g.scene); }, undefined, () => { });
  if (!noCrys) crystalModel(G); }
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
function crystalModel(G) { const { C, scene } = G; const g = quartz(11, G.q === 'low' ? 4 : 6, '#ffffff').geo, m0 = crysMat(G, '#000000', .86, 0);
  // cristais saindo das paredes (cachos de 2 a 3), com cores e brilho
  { const lite = G.q === 'low', cols = ['#5fe3ff', '#b47cff', '#ff7ad9', '#7fffd0'], per = lite ? 26 : 60, up = new V3(0, 1, 0), m4 = new T.Matrix4(), qt = new T.Quaternion(), q2 = new T.Quaternion(), sc = new V3();
    cols.forEach((col, ci) => { const m = m0.clone(); m.emissive = new T.Color(col); m.emissiveIntensity = .32; m.color = new T.Color(col).lerp(new T.Color('#ffffff'), .2); m.envMapIntensity = 1; const im = new T.InstancedMesh(g, m, per * 3); let n = 0;
      for (let k = 0; k < per; k++) { const i = Math.floor(((k + ci / cols.length) / per) * (C.N - 6)) + 3 + Math.floor(Math.random() * 4), f = Math.random() < .5 ? .08 + Math.random() * .32 : .6 + Math.random() * .32, w = C.wallPt(i, f);
        const cl = 1 + Math.floor(Math.random() * 3); for (let c = 0; c < cl; c++) { const tilt = new T.Euler((Math.random() - .5) * .9, Math.random() * 6.3, (Math.random() - .5) * .9); qt.setFromUnitVectors(up, w.n); q2.setFromEuler(tilt); qt.multiply(q2);
          const z = (c ? 1.2 : 2) + Math.random() * 1.8, P = w.P.clone().addScaledVector(w.n, -.35 * z).add(new V3((Math.random() - .5) * .8, (Math.random() - .5) * .8, (Math.random() - .5) * .8)); sc.set(z * .7, z * (1.1 + Math.random() * .8), z * .7); m4.compose(P, qt, sc); im.setMatrixAt(n++, m4); } }
      im.count = n; scene.add(im); G.crys.push(m); });
    // algumas luzes coloridas perto dos cristais (só em Normal/Alta)
    if (!lite) for (let k = 0; k < 6; k++) { const i = Math.round((k + .3) / 6 * (C.N - 1)), w = C.wallPt(i, k % 2 ? .25 : .75), L = new T.PointLight(cols[k % 4], .8, 14, 1.8); L.position.copy(w.P).addScaledVector(w.n, 1.5); scene.add(L); } }
  // cristais gigantes em volta da arena do chefão e da entrada
  const pos = [[.8, -.8], [.83, .85], [.88, -.9], [.91, .85], [.86, .95], [.06, .8], [.42, -.8]]; pos.forEach(([u, k], j) => { const i = Math.round(u * (C.N - 1)), s = C.S[i], m = m0.clone(), col = ['#b47cff', '#5fe3ff', '#ff7ad9'][j % 3];
    m.emissive = new T.Color(col); m.emissiveIntensity = .3; m.color = new T.Color(col).lerp(new T.Color('#ffffff'), .18); m.envMapIntensity = 1; const mesh = new T.Mesh(g, m), d = k * s.w * .85; mesh.position.copy(place(C, u, d)).setY(C.groundY(i, d) - .4); mesh.scale.setScalar(5 + (j % 3) * 1.5); mesh.rotation.set((Math.random() - .5) * .4, Math.random() * 6, -Math.sign(k) * .25); scene.add(mesh); G.crys.push(m); }); }
function lit(c) { if (c.qz) return qzLight(c); c.m.color.set('#bff8ff'); c.m.emissive.set('#5fe3ff'); c.m.emissiveIntensity = 1.6; }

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
  G.R.setup(G); try { realismo(G); } catch (e) { }
  // controles
  bindInput(); questText(); resize(); addEventListener('resize', resize);
  climaInit(G); penasInit(G); aguaInit(G); sideInit(G); ctrlApply(); aceApply(); G.chamaId = save.chama || 'azul'; diaryAdd('lume'); diaryAdd('lua');
  loadKit(G, ['cachorro', 'gato', 'coelho', 'boi', 'porco', 'passarinho', 'aguia', 'peixe'], K => { G.KF = K; if (save.forma && save.forma !== 'lume' && formasTem().includes(save.forma)) setForma(save.forma); });
  setTimeout(() => talk(G.R.first), 1400); ui.querySelector('.keys').hidden = matchMedia('(pointer: coarse)').matches; if (!ui.querySelector('.keys').hidden) setTimeout(() => ui.querySelector('.keys').hidden = true, 12000);
  G.last = performance.now(); requestAnimationFrame(loop);
}
function resize() { if (!G) return; G.camera.aspect = innerWidth / innerHeight; G.camera.updateProjectionMatrix(); G.renderer.setSize(innerWidth, innerHeight); if (G.cmp) G.cmp.setSize(innerWidth, innerHeight); }

/* ================= entrada: teclado, mouse e toque ================= */
function bindInput() { const ui = G.ui, I = G.input, K = G.keys;
  G.onKey = e => { const dn = e.type === 'keydown'; K[e.code] = dn; if (dn && (e.code === 'KeyJ' || e.code === 'KeyF')) attack(); if (dn && e.code === 'KeyE') { if (G.dlg) nextLine(); else talkNear(); } if (dn && e.code === 'Escape') pause(!G.paused); if (dn && (e.code === 'ShiftLeft' || e.code === 'ShiftRight')) dash(); if (dn && e.code === 'KeyR') shield(); if (dn && e.code === 'KeyT') nextForma(); if (dn && e.code === 'KeyY') formWheel(); if (dn && e.code === 'Space' && G.dlg) nextLine(); if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); };
  addEventListener('keydown', G.onKey); addEventListener('keyup', G.onKey);
  const joy = ui.querySelector('.joy'), knob = joy.firstChild; let jid = null, j0 = null, cid = null, c0 = null;
  const btn = (sel, dn, up) => { const b = ui.querySelector(sel); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('on'); dn(); try { b.setPointerCapture(e.pointerId); } catch (x) { } }); const u = e => { b.classList.remove('on'); up && up(); }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); };
  btn('.bFly', () => { I.fly = true; }, () => { I.fly = false; }); btn('.bAtk', () => attack()); btn('.bTalk', () => { if (G.dlg) nextLine(); else talkNear(); }); btn('.bDash', () => dash()); btn('.bShield', () => shield()); btn('.bForm', () => { clearTimeout(G.formHold); G.formHold = setTimeout(() => { G.formHold = null; formWheel(); }, 380); }, () => { if (G.formHold) { clearTimeout(G.formHold); G.formHold = null; nextForma(); } });
  ui.querySelector('.pause').onclick = () => pause(true);
  const cv = ui.querySelector('canvas');
  cv.addEventListener('pointerdown', e => { sfxInit(); if (G.dlg) { nextLine(); return; } if (e.pointerType === 'mouse' && e.button === 0 && !e.shiftKey) { c0 = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: 0, mouse: true }; cid = e.pointerId; return; }
    if (!G.foto && e.clientX < innerWidth * .45 && jid == null) { jid = e.pointerId; j0 = { x: e.clientX, y: e.clientY }; joy.style.display = 'block'; joy.style.left = (e.clientX - 60) + 'px'; joy.style.top = (e.clientY - 60) + 'px'; knob.style.transform = ''; }
    else if (cid == null) { cid = e.pointerId; c0 = { x: e.clientX, y: e.clientY, moved: 0 }; } try { cv.setPointerCapture(e.pointerId); } catch (x) { } });
  cv.addEventListener('pointermove', e => { if (e.pointerId === jid) { let dx = e.clientX - j0.x, dy = e.clientY - j0.y; const l = Math.hypot(dx, dy), m = 50; if (l > m) { dx *= m / l; dy *= m / l; } knob.style.transform = `translate(${dx}px,${dy}px)`; I.mx = dx / m; I.my = dy / m; }
    else if (e.pointerId === cid) { const dx = e.clientX - c0.x, dy = e.clientY - c0.y; c0.moved += Math.abs(dx) + Math.abs(dy); G.cam.yaw -= dx * .006 * (G.sens || 1); G.cam.pitch = clamp(G.cam.pitch + dy * .004 * (G.sens || 1) * (G.invY ? -1 : 1), -.15, 1.1); c0.x = e.clientX; c0.y = e.clientY; G.cam.drag = 1.5; } });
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
  const wl = climaLine(id); G.dlg = { n: n.n, lines: sideLines(id, wl ? [...TALK[key], wl] : TALK[key]), i: 0 }; showLine(); questText(); }
function talkNear() { const n = G.npcs.find(z => z.p.distanceTo(G.pl.p) < z.r + 1); if (n) talk(n.id); }
function showLine() { const d = G.ui.querySelector('.dlg'), L = G.dlg; d.hidden = false; d.innerHTML = '<b></b><span></span><small>Toque para continuar</small>'; d.firstChild.textContent = L.n; d.children[1].textContent = L.lines[L.i]; voice(L.lines[L.i]); tone(700, 760, .08, .06, 'triangle'); }
function nextLine() { const L = G.dlg; if (!L) return; L.i++; if (L.i >= L.lines.length) { G.dlg = null; G.ui.querySelector('.dlg').hidden = true; try { speechSynthesis.cancel(); } catch (e) { } if (G.afterTalk) { const n = G.afterTalk; G.afterTalk = null; n.after(n); } return; } showLine(); }
function questText() { const el = G.ui.querySelector('.quest'), s = G.R.name; let t;
  if (G.bossDead) t = G.exit.open ? 'Siga a luz até a saída' : 'Pegue o fragmento de luz'; else t = G.R.quest();
  el.innerHTML = '<small></small><span></span>'; el.firstChild.textContent = s.toUpperCase(); el.children[1].textContent = t; const st = sideText(); if (st) { const e = document.createElement('em'); e.textContent = st; el.appendChild(e); } }
function msg(big, small = '', ms = 2200) { const m = G.ui.querySelector('.msg'); m.innerHTML = '<span></span><small></small>'; m.firstChild.textContent = big; m.children[1].textContent = small; m.style.opacity = 1; clearTimeout(G.msgT); G.msgT = setTimeout(() => m.style.opacity = 0, ms); }

/* ================= ataque de luz ================= */
function attack() { const P = G.pl; if (!P || G.dead || G.paused || G.dlg) return; if (P.atkCd > 0) { if (P.atkCd > .15 && pw('forte') && (P.forteCd || 0) <= 0) bigBlast(); return; } P.atkCd = .55; learnForma(P); sPulse(); vib(20);
  const ring = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({ color: '#9ff3ff', transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false })); ring.position.copy(P.p); G.scene.add(ring); G.fx.push({ m: ring, t: 0, T: .35, r: 5.5 });
  const R = 5.5 * FS().atk; for (const e of G.enemies) { if (e.dead) continue; const d = e.p.distanceTo(P.p); if (d < R) hitEnemy(e, pw('fogo') ? 2 : 1, P.p); }
  if (G.bossOn && !G.bossDead && G.R.onAttack) G.R.onAttack(P, R);
  const B = G.boss, bc = B.g.position.clone(); bc.y += G.R.hitY || 0; if (G.bossOn && !G.bossDead && !B.inv && bc.distanceTo(P.p) < R + 2.6) { B.hp -= 1; B.hurt = .15; vib(30); dmgNum(bc, 1, 'big'); comboHit(); G.hitstop = Math.max(G.hitstop || 0, .06); burst(bc, '#ffffff', 10); tone(200, 120, .2, .2, 'square'); if (!B.half && B.hp < B.max / 2) { B.half = true; G.R.onHalf(B); } if (B.hp <= 0) bossDie(); }
  for (const c of G.qc) if (!c.on && !c.lock && c.p.distanceTo(P.p) < 4) lightCrystal(c); }
function hitEnemy(e, dmg, from) { e.hp -= dmg; e.hurt = .18; dmgNum(e.p, dmg, dmg > 1 ? 'big' : ''); comboHit(); G.hitstop = Math.max(G.hitstop || 0, .045); G.shake = Math.max(G.shake || 0, .08); burst(e.p.clone().add(new V3(0, .3, 0)), '#ffffff', 8); if (e.st === 'wind' && e.kind !== 'bruto') { e.st = 'rec'; e.st0 = 0; e.cd = 1; } const k = e.p.clone().sub(from).setY(0).normalize().multiplyScalar(6); e.kb = k; tone(240, 140, .12, .15, 'square'); if (e.hp <= 0) killEnemy(e); }
function killEnemy(e) { e.dead = true; sKill(); burst(e.p, '#ff6a8a', 26); burst(e.p, mSkin()[1], 18); (G.dying = G.dying || []).push(e); diaryAdd(MON_NOME[e.kind] || 'sombra'); lsave(x => { x.kills = (x.kills || 0) + 1; if (e.kind === 'bruto') x.brutos = (x.brutos || 0) + 1; if (e.kind === 'morcego') x.morcegos = (x.morcegos || 0) + 1; }); const o = new T.Sprite(new T.SpriteMaterial({ map: glowTex('180,255,240'), color: '#aaffee', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); o.scale.set(1.1, 1.1, 1); o.position.copy(e.p); G.scene.add(o); G.orbs.push({ m: o, p: o.position, t: 0, heal: 12 }); }
function lightCrystal(c) { c.on = true; G.lit++; G.R.light(c); sChime(G.lit); vib(40);
  G.gate.runes[G.lit - 1].material.color.set(G.R.runeOn); if (G.quest === 0) G.quest = 1;
  if (G.lit >= 5) { msg(G.R.allMsg[0], G.R.allMsg[1], 2600); G.gate.opening = true; noiseHit(1.6, 200, .6); } else msg(G.R.itemMsg(G.lit), '', 1500); questText(); }
function burst(p, col, n) { const g = new T.BufferGeometry(), pos = new Float32Array(n * 3), vel = []; for (let k = 0; k < n; k++) { pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z; vel.push(new V3(Math.random() - .5, Math.random() * .9, Math.random() - .5).normalize().multiplyScalar(3 + Math.random() * 5)); }
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); const m = new T.Points(g, new T.PointsMaterial({ size: .5, map: glowTex(), color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); G.scene.add(m); G.fx.push({ m, t: 0, T: 1, vel, pts: true }); }
const vib = ms => { try { let s = {}; try { s = JSON.parse(localStorage.getItem('lume') || '{}'); } catch (e) { } if (s.vib !== '0' && navigator.vibrate) navigator.vibrate(ms); } catch (e) { } };

/* ================= dano, apagar e voltar ================= */
function hurt(n, from) { const P = G.pl; if (P.inv > 0 || G.dead) return; G.combo = 0; G.comboT = 0; try { dmgNum(P.p, '-' + Math.round(n * G.D.dmg * FS().def), 'ruim'); } catch (e) { } P.hp -= n * G.D.dmg * FS().def; P.inv = 1; sHurt(); vib(80); if (from) { const k = P.p.clone().sub(from).setY(0).normalize().multiplyScalar(9); P.v.x = k.x; P.v.z = k.z; P.v.y = 4; } G.shake = .35; if (P.hp <= 0) die(); }
function die() { G.dead = true; P0().hp = 0; msg('Sua luz se apagou...', G.D.back === 'perto' ? 'Voltando perto de onde caiu' : 'Voltando para a última fogueira', 2400); const f = G.ui.querySelector('.fade'); f.style.opacity = .85;
  setTimeout(() => { const P = P0(); let p; if (G.D.back === 'perto') { const i = Math.max(2, P.li - 18); p = place(G.C, i / (G.C.N - 1), 0, 1.6); if (G.gate && !G.gate.open && i >= G.gate.i - 3) p = place(G.C, (G.gate.i - 6) / (G.C.N - 1), 0, 1.6); if (G.bossOn && !G.bossDead) p = place(G.C, (G.gate.i + 8) / (G.C.N - 1), 0, 1.6); } else { const c = G.cps[G.cp]; p = c.p.clone().add(new V3(0, 1.6, 0)); if (G.bossOn && !G.bossDead) { G.bossOn = false; G.boss.g.visible = false; G.ui.querySelector('.boss').hidden = true; G.boss.hp = G.boss.max; G.boss.half = false; (G.whirls || []).forEach(w => G.scene.remove(w.m)); G.whirls = []; if (G.boss.whirl) { G.boss.st = 'hop'; G.boss.inv = false; G.boss.body.visible = true; G.boss.whirl.visible = false; } if (G.R.reset) G.R.reset(); (G.clones || []).forEach(c => G.scene.remove(c.g)); G.clones = []; } }
    P.p.copy(p); P.v.set(0, 0, 0); P.hp = P.max; P.en = 100; P.li = locate(G.C, P.p).i; G.dead = false; f.style.opacity = 0; }, 2200); }
const P0 = () => G.pl;
function bossDie() { const B = G.boss; G.bossDead = true; if (G.R.reset) G.R.reset(true); diaryAdd(G.R.bossId); (G.whirls || []).forEach(w => G.scene.remove(w.m)); G.whirls = []; if (B.whirl) { B.body.visible = true; B.whirl.visible = false; } sBoom(); burst(B.g.position, '#ffffff', 80); burst(B.g.position, '#ff6a8a', 50); B.g.visible = false; G.ui.querySelector('.boss').hidden = true; msg(G.R.bossDown[0], G.R.bossDown[1], 3000); (G.clones || []).forEach(c => G.scene.remove(c.g)); G.clones = [];
  G.enemies.forEach(e => { if (!e.dead) killEnemy(e); }); const f = new T.Mesh(new T.OctahedronGeometry(.6, 0), new T.MeshBasicMaterial({ color: '#fff6c8' })); f.position.copy(B.g.position); { const lo = locate(G.C, f.position, B.li); f.position.y = Math.max(G.C.groundY(lo.i, lo.d), (waterAt(f.position) || { y: -1e9 }).y) + 1.8; } G.scene.add(f); const L = new T.PointLight('#fff1c0', 3, 20); f.add(L); G.frag = f; questText(); }
function regionDone() { if (G.done) return; G.done = true; sChime(0); setTimeout(() => sChime(7), 400); let s = {}; try { s = JSON.parse(localStorage.getItem('lume') || '{}'); } catch (e) { } s[G.reg] = 1; try { localStorage.setItem('lume', JSON.stringify(s)); } catch (e) { } const Rg = G.R, me = G.reg;
  const btns = Rg.next ? [['Ir para a ' + REG[Rg.next].name, () => { quit(true); setTimeout(() => start(G0dif, Rg.next), 50); }, 1], ['Voltar ao menu', () => quit()]] : [['Voltar ao menu', () => quit(), !Rg.fim]];
  btns.push(['Jogar de novo', () => { quit(true); setTimeout(() => start(G0dif, me), 50); }]); if (Rg.fim) btns.unshift(['Ver o final', () => creditos(), 1]); panel(Rg.done[0], Rg.done[1] + (Rg.power ? ' Novo poder: ' + Rg.power : ''), btns); }
let G0dif = 'normal';
function panel(h, p, btns) { const el = G.ui.querySelector('.panel'); el.hidden = false; el.innerHTML = '<div><h2></h2><p></p></div>'; el.querySelector('h2').textContent = h; el.querySelector('p').textContent = p; btns.forEach(([t, f, main]) => { const b = document.createElement('button'); b.textContent = t; if (main) b.className = 'main'; b.onclick = f; el.firstChild.appendChild(b); }); }
function pause(on) { if (!G || G.done) return; G.paused = on; const el = G.ui.querySelector('.panel'); if (!on) { el.hidden = true; G.last = performance.now(); return; } panel('Pausado', 'Dificuldade: ' + G.D.n, [['Continuar', () => pause(false), 1], ['Mapa', () => mapPanel()], ['Diário', () => diaryPanel()], ['Lume: chama, formas e poderes', () => lumePanel()], ['Clima e horário', () => climaPanel()], ['Viajar', () => viagemPanel()], ['Conquistas', () => conqPanel()], ['Missões dos amigos', () => missoesPanel()], ['Créditos', () => creditos(true)], ['Controles', () => ctrlPanel()], ['Modo foto', () => fotoMode()], ['Música: ' + (sv().mus === '0' ? 'desligada' : 'ligada'), () => { lsave(x => { x.mus = x.mus === '0' ? '1' : '0'; }); G.musOff = null; pause(true); }], ['Menu principal', () => quit()]]); }
function quit(noMenu) { try { climaStop(); } catch (e) { } if (!G) return; G.stop = true; removeEventListener('keydown', G.onKey); removeEventListener('keyup', G.onKey); removeEventListener('resize', resize); try { speechSynthesis.cancel(); } catch (e) { } G.renderer.dispose(); G.ui.remove(); G = null; if (!noMenu && window.LUME_MENU) LUME_MENU.show(); }

/* ================= laço principal ================= */
function loop(now) { if (!G || G.stop) return; requestAnimationFrame(loop); let dt = Math.min(.05, (now - G.last) / 1000); G.last = now; if (G.hitstop > 0) { G.hitstop -= dt; dt *= .12; } if (G.foto) { fotoTick(); (G.cmp || G.renderer).render(G.scene, G.camera); return; } if (G.paused) return; G.t += dt; update(dt); (G.cmp || G.renderer).render(G.scene, G.camera); }
function update(dt) { const { C, pl: P, cam, input: I, keys: K } = G, t = G.t;
  // entrada
  let mx = I.mx + ((K.KeyD || K.ArrowRight) ? 1 : 0) - ((K.KeyA || K.ArrowLeft) ? 1 : 0), my = I.my + ((K.KeyS || K.ArrowDown) ? 1 : 0) - ((K.KeyW || K.ArrowUp) ? 1 : 0); const fly = I.fly || K.Space; const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; }
  if (G.dlg || G.dead || G.cine) { mx = my = 0; } if (P.charm > 0) { P.charm -= dt; mx = -mx; my = -my; } G.ui.querySelector('.encanto').style.opacity = P.charm > 0 ? 1 : 0;
  // movimento relativo à câmera
  const fw = new V3(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)), rt = new V3(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)), want = new V3().addScaledVector(fw, -my).addScaledVector(rt, mx), spd = 7.5 * (P.wet ? (FS().aqua ? 1.7 : pw('mergulho') ? 1 : .55) : FS().spd);
  const acc = (P.gnd ? 14 : 7) * (G.W ? G.W.fx.grip : 1) * (G.onIce ? .18 : 1) * (P.dashT > 0 ? .04 : 1); P.v.x = lerp(P.v.x, want.x * spd, Math.min(1, acc * dt)); P.v.z = lerp(P.v.z, want.z * spd, Math.min(1, acc * dt));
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
  if (!G.bossDead && G.lit >= 5 && !G.bossOn && P.li > gt.i + 6) { G.bossOn = true; G.boss.g.visible = true; G.boss.t = 0; G.ui.querySelector('.boss').hidden = false; msg(G.R.bossIntro[0], G.R.bossIntro[1], 2600); sBoom(); G.cine = { t: 0, T: 3.2, a0: Math.atan2(P.p.x - G.boss.g.position.x, P.p.z - G.boss.g.position.z) }; G.ui.querySelector('.cine').classList.add('on'); }
  if (!G.bossDead && P.li > Math.round(.95 * (C.N - 1))) { const s = C.S[Math.round(.95 * (C.N - 1))]; P.p.x = s.p.x + s.r.x * lo.d; P.p.z = s.p.z + s.r.z * lo.d; }
  P.atkCd -= dt; P.inv -= dt;
  // visual do Lume
  const L = P.lume; L.g.position.copy(P.p).add(new V3(0, Math.sin(t * 3) * .08, 0)); L.g.rotation.y = lerp(L.g.rotation.y, P.face, Math.min(1, dt * 8)); L.g.rotation.z = lerp(L.g.rotation.z, -mx * .2, dt * 5); L.g.rotation.x = lerp(L.g.rotation.x, my * .15, dt * 5);
  const hpk = clamp(P.hp / P.max, 0, 1), fk = 1 + Math.sin(t * 13) * .05 + Math.sin(t * 7.3) * .04; L.flame.scale.set(fk, fk * (1 + (P.gnd ? 0 : .15)), fk); L.L.intensity = (1.2 + 1.8 * hpk) * (G.W ? G.W.lumeK : 1) * (P.inv > 0 && Math.sin(t * 40) > 0 ? .3 : 1); L.L.distance = 9 + 11 * hpk; L.halo.material.opacity = .4 + .5 * hpk;
  const fh = flameHue(t); L.flame.material.color.setHSL(fh, 1, .42 + .16 * hpk); L.L.color.setHSL(fh, .8, .72); L.halo.material.color.setHSL(fh, 1, .72); L.g.visible = !G.dead;
  // checkpoints
  G.cps.forEach((c, k) => { c.f.scale.y = 2.2 + Math.sin(t * 9 + k) * .25; if (!c.on && c.p.distanceTo(P.p) < 3.2) { c.on = true; G.cp = k; c.L.intensity = 1.6; P.hp = P.max; sChime(5); msg('Fogueira acesa', 'Sua luz foi restaurada', 1800); } else if (c.on && c.p.distanceTo(P.p) < 3) { P.hp = Math.min(P.max, P.hp + 30 * dt); if (k > G.cp) G.cp = k; } });
  // inimigos
  MU.t.value = G.t; for (const e of G.enemies) { if (!e.dead) enemyTick(e, dt); } dyingTick(dt); npcLook(dt); trailTick(dt);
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
  else if (G.reg === 'pantano') { drip -= dt; if (drip <= 0) { drip = 2 + Math.random() * 4; const f = 110 + Math.random() * 60; [0, 160, 320].forEach(d => setTimeout(() => tone(f * 1.3, f, .14, .05, 'triangle'), d)); } } else if (G.reg !== 'vulcao') { drip -= dt; if (drip <= 0) { drip = 1.5 + Math.random() * 3; const f = 2200 + Math.random() * 1200; tone(f, f * 1.15, .09, .03, 'triangle'); setTimeout(() => tone(f * 1.1, f * 1.3, .08, .025, 'triangle'), 120); } }
  // vagalumes soltos seguem o Lume
  kitTick(dt); formaTick(dt); penasTick(dt); musicTick(); qzTick(dt); boulderTick(dt); mistTick(dt); conqTick(dt); sideTick(dt); juiceTick(dt); try { svTick(dt); tatuTick(dt); } catch (e) { if (!G.svErr) { G.svErr = 1; console.error(e); } } vidaTick(dt); if (G.R.amb) G.R.amb(dt);
  (G.followers || []).forEach((c, k) => { c.fly.a += dt * (1.6 + k * .2); const tg = P.p.clone().add(new V3(Math.cos(c.fly.a) * c.fly.r, .5 + Math.sin(c.fly.a * 1.7) * .4, Math.sin(c.fly.a) * c.fly.r)), wp = c.g.position.clone().add(c.c.position); c.c.position.add(tg.sub(wp).multiplyScalar(Math.min(1, dt * 3))); });
  // sol e céu acompanham o jogador
  climaTick(dt); gradeTick(); aguaTick(dt);
  // NPC próximo
  const near = G.npcs.find(z => z.p.distanceTo(P.p) < z.r + 1); const bt = G.ui.querySelector('.bTalk'), tip = G.ui.querySelector('.tip'); bt.hidden = !near || !!G.dlg; tip.hidden = !near || !!G.dlg; if (near) tip.textContent = 'Falar com ' + near.n + (matchMedia('(pointer: coarse)').matches ? '' : ' (E)');
  G.npcs.forEach(n => { n.g.position.y = n.p.y + Math.sin(t * 2 + n.p.x) * .04; });
  // HUD
  G.ui.querySelector('.hp i').style.width = (hpk * 100).toFixed(1) + '%'; G.ui.querySelector('.en i').style.width = P.en.toFixed(1) + '%';
  // câmera: atrás do Lume, sem atravessar a parede
  cam.drag -= dt; if (cam.drag <= 0 && ml > .2) { const s = C.S[P.li], ty = Math.atan2(s.t.x, s.t.z) + Math.PI, dir = Math.sign(-((P.v.x * s.t.x + P.v.z * s.t.z))); if (dir < 0 || true) { let dy = ((ty - cam.yaw + Math.PI) % (2 * Math.PI)) - Math.PI; if (dy < -Math.PI) dy += 2 * Math.PI; if (Math.abs(dy) < 1.4) cam.yaw += dy * Math.min(1, dt * 1.2); } }
  const off = new V3(Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch)).multiplyScalar(cam.dist), cp = P.p.clone().add(off).add(new V3(0, .6, 0));
  const cl = confine(C, cp, .6, P.li); const cg = C.groundY(cl.i, cl.d) + .6, cc = C.ceilY(cl.i, cl.d) - .4; cp.y = clamp(cp.y, cg, Math.max(cg, cc));
  cam.p.lerp(cp, Math.min(1, dt * 8)); G.camera.position.copy(cam.p); if (G.shake > 0) { G.camera.position.add(new V3((Math.random() - .5) * G.shake, (Math.random() - .5) * G.shake, 0)); G.shake -= dt; } G.camera.lookAt(P.p.x, P.p.y + .5, P.p.z); cineTick(dt);
}
function bossTick(dt) { const B = G.boss, P = G.pl, C = G.C, g = B.g, t = G.t; B.t += dt; B.slamT -= dt; B.shotT -= dt; B.hurt = (B.hurt || 0) - dt;
  const lo = confine(C, g.position, 2.8, B.li); B.li = lo.i; const gy = C.groundY(lo.i, lo.d) + 3.2, D = G.D;
  if (B.st === 'idle') { const dir = P.p.clone().sub(g.position).setY(0); if (dir.length() > 3) { dir.normalize(); g.position.addScaledVector(dir, 2.2 * D.spd * dt); } g.rotation.y = Math.atan2(dir.x, dir.z); g.position.y = lerp(g.position.y, gy + Math.sin(t * 2) * .3, dt * 4);
    if (P.p.distanceTo(g.position) < 3.6 && (B.cd = (B.cd || 0) - dt) <= 0) { B.cd = 1; hurt(18, g.position); }
    if (B.slamT <= 0) { B.st = 'up'; B.t = 0; tone(120, 400, .8, .2, 'sawtooth'); } else if (B.shotT <= 0) { B.shotT = 6.5 / D.spd; for (let k = -1; k <= 1; k++) { const o = new T.Mesh(new T.SphereGeometry(.4, 12, 8), new T.MeshBasicMaterial({ color: '#1a0010' })); { const gl = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,40,90'), color: '#ff2050', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); gl.scale.setScalar(2.2); o.add(gl); } const dir2 = P.p.clone().sub(g.position).normalize().applyAxisAngle(new V3(0, 1, 0), k * .28); o.position.copy(g.position).add(new V3(0, 1, 0)); G.scene.add(o); G.shots.push({ m: o, v: dir2.multiplyScalar(9 * D.spd), t: 0 }); } tone(300, 600, .3, .12, 'sawtooth'); } }
  else if (B.st === 'up') { g.position.y = lerp(g.position.y, gy + 8, dt * 4); if (B.t > .9) { B.st = 'down'; B.t = 0; } }
  else if (B.st === 'down') { g.position.y -= 40 * dt; if (g.position.y <= gy - .6) { g.position.y = gy - .6; B.st = 'idle'; B.slamT = (5.5 + Math.random() * 1.5) / D.spd; sBoom(); G.shake = .6; vib(120);
      const ring = new T.Mesh(new T.TorusGeometry(1, .25, 8, 48), new T.MeshBasicMaterial({ color: '#ff3060', transparent: true, opacity: .8, blending: T.AdditiveBlending })); ring.rotation.x = Math.PI / 2; ring.position.copy(g.position).setY(C.groundY(lo.i, lo.d) + .3); G.scene.add(ring); G.waves = G.waves || []; G.waves.push({ m: ring, r: 1, c: ring.position.clone(), hit: false }); } }
  bossFx(dt);
  B.wob = (B.wob || 0) + dt * 2; B.t2 = (B.t2 || 0) + dt; shadowLive({ ...B, t: B.t2, p: B.g.position }, dt, C.groundY(lo.i, lo.d), B.st === 'up' ? 1.9 : 1, B.st === 'up' || B.st === 'down' ? 1 : .3 + Math.max(0, Math.sin(t * 1.3)) * .3, B.st === 'up' ? 1 : B.st === 'down' ? -1 : 0);
  G.ui.querySelector('.boss .bar i').style.width = Math.max(0, B.hp / B.max * 100) + '%'; }

function setupCave(G) { const { C, scene, D } = G;
  // fogueiras (checkpoints)
  [.02, .34, .69].forEach((u, k) => { const p = place(C, u, k ? (k % 2 ? 4 : -4) : 3.5), g = new T.Group(); const st = new T.Mesh(new T.CylinderGeometry(.5, .7, .5, 10), new T.MeshStandardMaterial({ color: '#4a4060', roughness: .9 })); st.position.y = .25; g.add(st);
    const f = new T.Sprite(new T.SpriteMaterial({ map: glowTex('120,220,255'), color: '#6fdcff', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); f.scale.set(1.8, 2.4, 1); f.position.y = 1.2; g.add(f); const L = new T.PointLight('#6fdcff', k === 0 ? 1.6 : .3, 12); L.position.y = 1.4; g.add(L);
    g.position.copy(p); scene.add(g); G.cps.push({ p, g, f, L, on: k === 0, u }); });
  // cristais da missão (apagados)
  [[.17, -1, 0], [.27, 1, 5.5], [.47, -1, 0], [.56, 1, 6], [.64, -1, 0]].forEach(([u, sd, up], qk) => { const i = Math.round(u * (C.N - 1)), s = C.S[i], d = sd * s.w * .5; if (up) up = Math.max(3.2, Math.min(up, C.ceilY(i, d) - C.groundY(i, d) - 3.2)); const p = place(C, u, d, up), g = new T.Group();
    if (up) { const led = new T.Mesh(new T.CylinderGeometry(1.6, 1, up, 8), new T.MeshStandardMaterial({ color: '#2c2a52', roughness: .95 })); led.position.y = -up / 2; g.add(led); }
    const Z = questCrystal(G, g, '#7fe8ff', -.1, 2.7, qk + 1), m = Z.m, c = Z.grp;
    const L = new T.PointLight('#5fe3ff', 0, 16); L.position.y = 2; g.add(L); g.position.copy(p); scene.add(g); G.qc.push({ p: p.clone().setY(p.y + 1.4), g, c, m, L, qz: Z, on: false }); });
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
  { const sh = makeShadow(3.4, false, 'bruto'), crown = new T.Group(), cm = crysMat(G, '#2a0820', .92, .6), cq = quartz(66, 3, '#ff4080').geo; cm.emissive = new T.Color('#ff2060'); cm.emissiveIntensity = .7; for (let k = 0; k < 9; k++) { const c = new T.Mesh(cq, cm), a = k / 9 * 6.28; c.scale.set(.32, .55 + (k % 2) * .35, .32); c.position.set(Math.cos(a) * .42, .78, Math.sin(a) * .42); c.rotation.set(Math.sin(a) * .35, a, -Math.cos(a) * .35); crown.add(c); } const cL = new T.PointLight('#ff2060', 1.2, 10); cL.position.y = 1.2; crown.add(cL); sh.body.add(crown);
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
function makeCurupira(real = true) { const g = new T.Group(), skin = new T.MeshStandardMaterial({ color: '#8a4a26', roughness: .7, emissive: '#000000', emissiveIntensity: 1 }), leaf = new T.MeshStandardMaterial({ color: '#3f8a2a', roughness: .8, side: T.DoubleSide }), dk = new T.MeshStandardMaterial({ color: '#2a1408', roughness: .6 }), paint = new T.MeshStandardMaterial({ color: '#e8e0c8', roughness: .9 });
  const lathe = (pts, seg = 14) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg), limb = (r0, r1, l, m) => { const geo = new T.CylinderGeometry(r1, r0, l, 10); geo.translate(0, -l / 2, 0); return new T.Mesh(geo, m); };
  // pernas com joelho e os pés virados para trás
  for (const s of [-1, 1]) { const hip = new T.Group(); hip.position.set(s * .2, 1.12, 0); g.add(hip); const th = limb(.15, .11, .56, skin); hip.add(th); const kn = new T.Group(); kn.position.y = -.56; hip.add(kn); const kb = new T.Mesh(new T.SphereGeometry(.11, 10, 8), skin); kn.add(kb); const sh = limb(.11, .075, .5, skin); kn.add(sh); hip.rotation.x = -.12; kn.rotation.x = .2;
    const ft = new T.Group(); ft.position.y = -.5; kn.add(ft); const dir = real ? -1 : 1, fb = new T.Mesh(new T.SphereGeometry(.13, 10, 8), skin); fb.scale.set(.85, .5, 1.9); fb.position.set(0, -.04, dir * .14); ft.add(fb); const heel = new T.Mesh(new T.SphereGeometry(.09, 8, 6), skin); heel.position.set(0, -.03, -dir * .08); ft.add(heel);
    for (let k = 0; k < 4; k++) { const toe = new T.Mesh(new T.SphereGeometry(.04, 6, 5), skin); toe.scale.set(1, .8, 1.4); toe.position.set((k - 1.5) * .055, -.05, dir * .37); ft.add(toe); } g.userData['leg' + s] = hip; }
  // tronco de menino magro, com pinturas
  const torso = new T.Mesh(lathe([[0, 0], [.24, .02], [.27, .14], [.23, .34], [.25, .55], [.3, .72], [.26, .82], [.12, .9], [0, .92]]), skin); torso.position.y = 1.08; torso.scale.z = .78; g.add(torso);
  for (const y of [.45, .55]) { const st = new T.Mesh(new T.TorusGeometry(.245, .018, 4, 24, Math.PI), paint); st.rotation.set(Math.PI / 2, 0, 0); st.position.set(0, 1.08 + y, .02); st.scale.set(1, .78, 1); g.add(st); }
  { const nk = new T.Mesh(new T.TorusGeometry(.2, .025, 5, 18), dk); nk.rotation.x = Math.PI / 2 - .3; nk.position.set(0, 1.86, .04); g.add(nk); for (let k = 0; k < 7; k++) { const sd = new T.Mesh(new T.SphereGeometry(.035, 6, 5), new T.MeshStandardMaterial({ color: k % 2 ? '#d02a1a' : '#1a1a1a', roughness: .3 })), a = Math.PI * (.2 + k * .1); sd.position.set(Math.cos(a) * .2, 1.8 - Math.sin(a) * .06, Math.sin(a) * .16 + .04); g.add(sd); } }
  // braços com mãos e dedos
  for (const s of [-1, 1]) { const sh = new T.Group(); sh.position.set(s * .3, 1.8, 0); g.add(sh); const up = limb(.085, .065, .42, skin); sh.add(up); const el = new T.Group(); el.position.y = -.42; sh.add(el); const lo = limb(.065, .05, .4, skin); el.add(lo); sh.rotation.z = s * .28; el.rotation.x = -.5;
    const hd = new T.Group(); hd.position.y = -.42; el.add(hd); const pal = new T.Mesh(new T.SphereGeometry(.07, 8, 6), skin); pal.scale.set(.7, 1, .45); hd.add(pal); for (let k = 0; k < 4; k++) { const f = limb(.016, .012, .12, skin); f.position.set((k - 1.5) * .028, -.05, 0); f.rotation.x = .3; hd.add(f); } g.userData['arm' + s] = sh; }
  // saia de folhas de verdade
  { const lg = new T.PlaneGeometry(.16, .42, 2, 6); lg.translate(0, -.21, 0); const pa = lg.attributes.position; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); pa.setX(i, pa.getX(i) * Math.sin(Math.max(0, -y / .42) * Math.PI) * 1.4); } lg.computeVertexNormals(); for (let k = 0; k < 18; k++) { const a = k / 18 * 6.28, l = new T.Mesh(lg, leaf); l.position.set(Math.sin(a) * .25, 1.18, Math.cos(a) * .2); l.rotation.set(-.35 * Math.cos(0), a, 0); l.rotateX(.35); g.add(l); } const belt = new T.Mesh(new T.TorusGeometry(.26, .035, 5, 20), dk); belt.rotation.x = Math.PI / 2; belt.position.y = 1.18; belt.scale.set(1, .8, 1); g.add(belt); }
  // cabeça com orelhas pontudas, nariz, sobrancelha e dentinhos
  const hg = new T.Group(); hg.position.y = 2.2; g.add(hg); const head = new T.Mesh(new T.SphereGeometry(.34, 18, 14), skin); head.scale.set(.92, 1.05, .95); hg.add(head);
  const jaw = new T.Mesh(new T.SphereGeometry(.26, 14, 10), skin); jaw.scale.set(1, .7, .9); jaw.position.set(0, -.17, .07); hg.add(jaw);
  const nose = new T.Mesh(new T.ConeGeometry(.06, .16, 8), skin); nose.rotation.x = Math.PI / 2 + .3; nose.position.set(0, -.02, .34); hg.add(nose); const brow = new T.Mesh(new T.CylinderGeometry(.04, .04, .36, 6), dk); brow.rotation.z = Math.PI / 2; brow.position.set(0, .12, .3); hg.add(brow);
  const mouth = new T.Mesh(new T.TorusGeometry(.09, .015, 4, 12, Math.PI), dk); mouth.rotation.z = Math.PI; mouth.position.set(0, -.15, .3); hg.add(mouth); for (const s of [-1, 1]) { const ft = new T.Mesh(new T.ConeGeometry(.018, .05, 4), paint); ft.rotation.x = Math.PI; ft.position.set(s * .04, -.17, .31); hg.add(ft); }
  const eyeM = new T.MeshBasicMaterial({ color: '#ffe066' }); for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.06, 10, 8), eyeM); e.scale.set(1.2, .9, .6); e.position.set(s * .12, .05, .29); hg.add(e); const pu = new T.Mesh(new T.SphereGeometry(.028, 6, 5), new T.MeshBasicMaterial({ color: '#1a0a00' })); pu.position.set(0, 0, .04); e.add(pu);
    const ear = new T.Mesh(new T.ConeGeometry(.07, .28, 6), skin); ear.position.set(s * .33, .05, -.02); ear.rotation.set(0, 0, -s * 1.15); hg.add(ear); const st = new T.Mesh(new T.BoxGeometry(.12, .02, .01), paint); st.position.set(s * .2, -.06, .28); st.rotation.y = s * .4; hg.add(st); }
  // cabelo de fogo
  const hairM = new T.MeshStandardMaterial({ color: '#c02a00', emissive: '#ff3a00', emissiveIntensity: 1, roughness: .5 }), hair = new T.Group(); hair.position.y = 2.42; for (let k = 0; k < 22; k++) { const c = new T.Mesh(new T.ConeGeometry(.08 + hsh(k) * .06, .5 + hsh(k + 3) * .6, 6), hairM), a = k / 22 * 6.28 * 2.3, r = .08 + (k % 3) * .08; c.position.set(Math.cos(a) * r, .1 + (k % 3) * .02, Math.sin(a) * r - .05); c.rotation.set(Math.sin(a) * .6 - .2, 0, -Math.cos(a) * .6); hair.add(c); }
  if (G && G.q !== 'low') for (let k = 0; k < 5; k++) { const f = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,140,40'), color: '#ff7020', transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .7 })); f.scale.set(.5, .8, 1); f.position.set((k - 2) * .1, .45 + (k % 2) * .15, 0); hair.add(f); } g.add(hair);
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
  { const g0 = B.g, lp = B._lp || g0.position.clone(), v = g0.position.distanceTo(lp) / Math.max(dt, 1e-3); B._lp = g0.position.clone(); B.wph = (B.wph || 0) + dt * Math.min(14, v * 2.2); const w = Math.min(1, v / 4); [-1, 1].forEach(s => { const L = g0.userData['leg' + s], A = g0.userData['arm' + s], ph = B.wph + (s > 0 ? Math.PI : 0); if (L) L.rotation.x = -.12 + Math.sin(ph) * .7 * w; if (A) A.rotation.x = -Math.sin(ph) * .6 * w; }); }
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
function pickWeather(s) { if (G && G.R && G.R.tempoF) return G.R.tempoF(); const p = ESTA[s].p; let r = Math.random(), k; for (k in p) { r -= p[k]; if (r <= 0) return k; } return 'sol'; }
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
  const fo = (W.season < 2 && G.reg !== 'neve' && G.reg !== 'vulcao' ? 1 : 0) * (W.dayK > .4 ? 1 : 0) * (cu.rain < .2 ? 1 : 0); v.flies.forEach(g => { const d = g.userData; g.visible = !!fo; if (!fo) return; d.a += dt * (.4 + (d.ph % 1) * .3); d.ph += dt; g.position.set(P.p.x + Math.cos(d.a) * d.r + Math.sin(d.ph * 1.3) * .8, P.p.y - .6 + d.h + Math.sin(d.ph * 2.1) * .4, P.p.z + Math.sin(d.a) * d.r); g.rotation.y = -d.a; const fl = Math.sin(G.t * 18 + d.ph) * 1.1; if (!d.kit) g.children.forEach(w => { w.rotation.y = (w.userData.s < 0 ? Math.PI - fl : fl); }); });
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
  const lathe = (pts, seg = 16) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg), limb = (r0, r1, l, m) => { const geo = new T.CylinderGeometry(r1, r0, l, 10); geo.translate(0, -l / 2, 0); return new T.Mesh(geo, m); }, dk = new T.MeshStandardMaterial({ color: '#2a160c', roughness: .6 }), teethM = new T.MeshStandardMaterial({ color: '#f4efe4', roughness: .3 });
  // uma perna só, com joelho, pé e dedos
  { const hip = new T.Group(); hip.position.set(0, 1.5, 0); body.add(hip); hip.add(limb(.18, .13, .72, skin)); const kn = new T.Group(); kn.position.y = -.72; hip.add(kn); kn.add(new T.Mesh(new T.SphereGeometry(.13, 10, 8), skin)); kn.add(limb(.13, .09, .68, skin)); kn.rotation.x = .12; hip.rotation.x = -.1;
    const ft = new T.Group(); ft.position.y = -.68; kn.add(ft); const fb = new T.Mesh(new T.SphereGeometry(.15, 10, 8), skin); fb.scale.set(.9, .5, 1.8); fb.position.set(0, -.06, .14); ft.add(fb); for (let k = 0; k < 5; k++) { const t = new T.Mesh(new T.SphereGeometry(.045, 6, 5), skin); t.position.set((k - 2) * .06, -.08, .4 - Math.abs(k - 2) * .02); ft.add(t); } body.userData.leg = hip; }
  // bermuda vermelha e tronco de menino
  const shorts = new T.Mesh(lathe([[0, 0], [.4, 0], [.44, .2], [.42, .5], [.36, .58], [0, .6]]), capM); shorts.position.y = 1.32; body.add(shorts);
  const tor = new T.Mesh(lathe([[0, 0], [.36, 0], [.34, .25], [.33, .5], [.38, .75], [.42, .88], [.2, 1.0], [0, 1.02]]), skin); tor.position.y = 1.85; tor.scale.z = .8; body.add(tor);
  { const bel = new T.Mesh(new T.SphereGeometry(.03, 6, 5), dk); bel.position.set(0, 2.1, .28); body.add(bel); }
  // braços com mãos e dedos
  for (const s of [-1, 1]) { const sh = new T.Group(); sh.position.set(s * .43, 2.75, 0); body.add(sh); sh.add(limb(.1, .08, .5, skin)); const el = new T.Group(); el.position.y = -.5; sh.add(el); el.add(new T.Mesh(new T.SphereGeometry(.08, 8, 6), skin)); el.add(limb(.08, .065, .48, skin)); sh.rotation.z = s * .55; el.rotation.x = -.7;
    const hd = new T.Group(); hd.position.y = -.5; el.add(hd); const pal = new T.Mesh(new T.SphereGeometry(.09, 8, 6), skin); pal.scale.set(.75, 1, .5); hd.add(pal); for (let k = 0; k < 4; k++) { const f = limb(.02, .016, .15, skin); f.position.set((k - 1.5) * .035, -.06, 0); f.rotation.x = .35; hd.add(f); } const th = limb(.022, .016, .12, skin); th.position.set(s * -.07, -.02, .03); th.rotation.z = s * .8; hd.add(th); body.userData['arm' + s] = sh; }
  // cabeça: orelhas, nariz, sorriso maroto com dentes
  const hg = new T.Group(); hg.position.y = 3.2; body.add(hg); { const nk = new T.Mesh(new T.CylinderGeometry(.13, .16, .3, 10), skin); nk.position.y = -.42; hg.add(nk); }
  const head = new T.Mesh(new T.SphereGeometry(.45, 20, 16), skin); head.scale.set(.95, 1, .95); hg.add(head); const jw = new T.Mesh(new T.SphereGeometry(.34, 16, 10), skin); jw.scale.set(1, .7, .95); jw.position.set(0, -.2, .08); hg.add(jw);
  const nose = new T.Mesh(new T.SphereGeometry(.09, 10, 8), skin); nose.scale.set(1.3, .9, 1); nose.position.set(0, -.04, .44); hg.add(nose);
  const mouth = new T.Mesh(new T.SphereGeometry(.2, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new T.MeshStandardMaterial({ color: '#3a0a0a' })); mouth.scale.set(1.15, .55, .5); mouth.position.set(0, -.2, .36); hg.add(mouth); const tt = new T.Mesh(new T.BoxGeometry(.32, .06, .04), teethM); tt.position.set(0, -.21, .45); hg.add(tt);
  const lip = new T.Mesh(new T.TorusGeometry(.2, .03, 6, 16, Math.PI), skin); lip.rotation.z = Math.PI; lip.scale.set(1.15, .7, 1); lip.position.set(0, -.2, .42); hg.add(lip);
  for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.1, 12, 10), wh); e.scale.set(1, 1.15, .6); e.position.set(s * .16, .1, .38); hg.add(e); const pu = new T.Mesh(new T.SphereGeometry(.052, 8, 6), bk); pu.position.set(s * .01, -.01, .06); e.add(pu); const sp = new T.Mesh(new T.SphereGeometry(.016, 5, 4), wh); sp.position.set(.02, .03, .05); pu.add(sp);
    const br = new T.Mesh(new T.BoxGeometry(.16, .03, .03), dk); br.position.set(s * .16, .26, .4); br.rotation.z = s * -.25; hg.add(br); const ear = new T.Mesh(new T.SphereGeometry(.11, 10, 8), skin); ear.scale.set(.5, 1, .8); ear.position.set(s * .44, 0, 0); hg.add(ear); }
  // gorro vermelho dobrado, com pompom
  const cap = new T.Group(); cap.position.set(0, .3, -.05); hg.add(cap); { const c1 = new T.Mesh(new T.CylinderGeometry(.32, .47, .45, 18), capM); c1.position.y = .1; cap.add(c1); const c2 = new T.Mesh(new T.CylinderGeometry(.18, .32, .45, 16), capM); c2.position.set(0, .45, -.08); c2.rotation.x = -.45; cap.add(c2); const c3 = new T.Mesh(new T.ConeGeometry(.18, .5, 14), capM); c3.position.set(0, .7, -.35); c3.rotation.x = -1.25; cap.add(c3); const pom = new T.Mesh(new T.SphereGeometry(.12, 10, 8), capM); pom.position.set(0, .7, -.62); cap.add(pom); const rim = new T.Mesh(new T.TorusGeometry(.46, .05, 8, 24), capM); rim.rotation.x = Math.PI / 2; rim.position.y = -.1; cap.add(rim); }
  // cachimbo com fumacinha
  const pipe = new T.Group(), pm = new T.MeshStandardMaterial({ color: '#4a2a14', roughness: .5 }); const st = new T.Mesh(new T.CylinderGeometry(.025, .025, .4, 6), pm); st.rotation.x = Math.PI / 2; st.position.z = .2; pipe.add(st); const bowl = new T.Mesh(new T.CylinderGeometry(.08, .06, .16, 10), pm); bowl.position.set(0, .06, .4); pipe.add(bowl); const ember = new T.PointLight('#ff6a20', .8, 4); ember.position.set(0, .15, .4); pipe.add(ember); const emb = new T.Mesh(new T.CircleGeometry(.06, 10), new T.MeshBasicMaterial({ color: '#ff7a20' })); emb.rotation.x = -Math.PI / 2; emb.position.set(0, .141, .4); pipe.add(emb);
  const puffs = []; for (let k = 0; k < 5; k++) { const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: '#d8d0c8', transparent: true, depthWrite: false, opacity: 0 })); pipe.add(sp); puffs.push(sp); }
  bowl.onBeforeRender = () => { const t = G ? G.t : 0; puffs.forEach((p, k) => { const f = ((t * .5 + k / 5) % 1); p.position.set(Math.sin(t * 2 + k) * .06 * f, .2 + f * .9, .4 - f * .15); p.scale.setScalar(.08 + f * .35); p.material.opacity = Math.sin(f * Math.PI) * .45; }); ember.intensity = .6 + Math.sin(t * 9) * .2; };
  pipe.position.set(.12, -.2, .42); hg.add(pipe);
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
    else if (G.reg === 'vulcao') { if (s % 8 === 0) drum(c, M.g, t0, 140, .3, .3); if (s % 8 === 6) drum(c, M.g, t0, 320, .12, .12); } else if (G.reg === 'vila' && night < .5) { if (s % 8 === 0) drum(c, M.g, t0, 220, .18, .18); if (s % 4 === 2) drum(c, M.g, t0, 6000, .05, .05); }
    M.next += sp; M.st++; } }
/* ================= penas douradas e cores da chama ================= */
const CHAMAS = [['azul', 'Azul', .52, 0], ['verde', 'Verde', .33, 5], ['dourada', 'Dourada', .12, 10], ['roxa', 'Roxa', .78, 15], ['rosa', 'Rosa', .9, 20], ['arco', 'Arco-íris', -1, 28]];
const penasTotal = () => { const p = sv().penas || {}; return Object.values(p).reduce((a, l) => a + l.length, 0); };
function flameHue(t) { const id = G.chamaId || 'azul', c = CHAMAS.find(x => x[0] === id) || CHAMAS[0]; return c[2] < 0 ? (t * .08) % 1 : c[2]; }
function penasInit(G) { const C = G.C, got = (sv().penas || {})[G.reg] || [], seed = { cave: 1, forest: 40, vila: 80, pantano: 120, vulcao: 160, neve: 200, cerrado: 240 }[G.reg] || 200; G.penas = [];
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
function pw0(id, s) { return id === 'forte' ? !!s.cave : id === 'pisca' ? !!s.forest : id === 'dash' ? !!s.vila : id === 'escudo' ? penasTotal() >= 8 : id === 'mergulho' ? !!s.pantano : id === 'fogo' ? !!s.vulcao : true; }
function bigBlast() { const P = G.pl; P.forteCd = 4; noiseHit(.8, 900, .5); tone(300, 1400, .6, .15, 'triangle'); vib(60); G.shake = .3;
  const ring = new T.Mesh(new T.SphereGeometry(1, 24, 16), new T.MeshBasicMaterial({ color: '#c8faff', transparent: true, opacity: .6, blending: T.AdditiveBlending, depthWrite: false })); ring.position.copy(P.p); G.scene.add(ring); G.fx.push({ m: ring, t: 0, T: .55, r: 11 });
  for (const e of G.enemies) if (!e.dead && e.p.distanceTo(P.p) < 11) hitEnemy(e, 2, P.p); const B = G.boss; if (G.bossOn && !G.bossDead && !B.inv && B.g.position.distanceTo(P.p) < 13) { B.hp -= 2; B.hurt = .2; if (!B.half && B.hp < B.max / 2) { B.half = true; G.R.onHalf(B); } if (B.hp <= 0) bossDie(); }
  if (G.R.onAttack && G.bossOn && !G.bossDead) G.R.onAttack(P, 11); for (const c of G.qc) if (!c.on && !c.lock && c.p.distanceTo(P.p) < 8) lightCrystal(c); }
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
function formModel(id) { if (id === 'cavalo') return makeCavalo('#f0ece4'); if (id === 'onca') return makeOnca(); if (id === 'tatu') return makeTatuBola(); const K = G.KF || {}; if (!K[id]) return null; return kitClone(K, id); }
function setForma(id) { const P = G.pl, L = P.lume; if (id !== 'lume' && !formModel(id)) { msg('Carregando a forma...', '', 900); return; } G.forma = id; if (L.form) { L.g.remove(L.form); L.form = null; }
  L.g.children.forEach(o => { if (o !== L.fl && o !== L.halo && o !== L.L) o.visible = id === 'lume'; });
  if (id !== 'lume') { const m = formModel(id), h = new T.Group(); h.add(m); h.position.y = FORMAS[id].aqua ? -.45 : -1.05; L.formS = FSC[id] || 1; h.scale.setScalar(L.formS); h.updateMatrixWorld(true); const bb = new T.Box3().setFromObject(h); L.g.add(h); L.form = h; h.userData.body = m; L.popT = .3; const hue = flameHue(G.t);
    m.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); if (o.material.emissive && !o.userData.glow) { o.material.emissive.setHSL(hue, 1, .5); o.material.emissiveIntensity = .22; } } }); L.fl.scale.setScalar(.5); L.fl.position.set(0, bb.max.y + .12, bb.max.z * .45); L.flY = bb.max.y + .12; L.halo.scale.set(2.2, 2.2, 1); } else { L.fl.scale.setScalar(1); L.fl.position.set(0, 0, 0); L.halo.scale.set(3.2, 3.2, 1); }
  burst(P.p, '#9ff3ff', 28); tone(500, 1000, .3, .1, 'triangle'); toast(FORMAS[id].i + ' Forma: ' + FORMAS[id].n + ' — ' + FORMAS[id].d); lsave(s => { s.forma = id; }); aceApply(); }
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
function mapPanel() { subPanel('Mapa: ' + G.R.name, '<canvas class="map" width="600" height="600"></canvas><p class="leg"><b style="color:#7ff0ff">▲</b> você &nbsp; <b style="color:#ff9a40">●</b> fogueira &nbsp; <b style="color:#ffe060">●</b> ' + ({ cave: 'cristal', forest: 'vagalume', vila: 'lampião', pantano: 'cristal d\'água', vulcao: 'cristal' }[G.reg] || 'missão') + ' &nbsp; <b style="color:#7ab0ff">●</b> amigo &nbsp; <b style="color:#ff9ad0">●</b> forma nova &nbsp; <b style="color:#bfe8ff">●</b> pérola &nbsp; <b style="color:#ffffff">●</b> pena' + (pw('pisca') ? '' : ' (aparece depois do Curupira)') + ' &nbsp; <b style="color:#ff4a5a">●</b> chefe</p>', el => {
  const cv = el.querySelector('canvas'), x = cv.getContext('2d'), S = G.C.S; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; S.forEach(s => { a = Math.min(a, s.p.x); b = Math.max(b, s.p.x); c = Math.min(c, s.p.z); d = Math.max(d, s.p.z); });
  const sc = 540 / Math.max(b - a, d - c), X = p => 30 + (p.x - a) * sc + (540 - (b - a) * sc) / 2, Y = p => 30 + (p.z - c) * sc + (540 - (d - c) * sc) / 2;
  x.fillStyle = 'rgba(10,14,40,.6)'; x.fillRect(0, 0, 600, 600); x.lineCap = 'round'; x.strokeStyle = { cave: '#3a3a7a', pantano: '#3a5a44', vulcao: '#7a3a24', neve: '#7a8aa8', cerrado: '#8a6a40' }[G.reg] || '#4a6a3a'; x.beginPath(); S.forEach((s, i) => { if (i % 3) return; x.lineWidth = s.w * sc * 2; x.lineTo(X(s.p), Y(s.p)); }); x.stroke();
  x.strokeStyle = '#c8a878'; x.lineWidth = 3; x.beginPath(); S.forEach((s, i) => { if (i % 3 === 0) x.lineTo(X(s.p), Y(s.p)); }); x.stroke();
  const dot = (p, col, r) => { x.fillStyle = col; x.beginPath(); x.arc(X(p), Y(p), r, 0, 6.28); x.fill(); };
  G.cps.forEach(cp => dot(cp.p, cp.on ? '#ff9a40' : '#6a4a30', 7)); (G.C.lakes || []).forEach(l => { x.fillStyle = 'rgba(60,140,220,.5)'; x.beginPath(); x.arc(X(l), Y(l), l.r * sc, 0, 6.28); x.fill(); }); (G.C.ices || []).forEach(l => { x.fillStyle = 'rgba(210,235,255,.6)'; x.beginPath(); x.arc(X(l), Y(l), l.r * sc, 0, 6.28); x.fill(); }); (G.C.lavas || []).forEach(l => { x.fillStyle = 'rgba(255,100,30,.65)'; x.beginPath(); x.arc(X(l), Y(l), l.r * sc, 0, 6.28); x.fill(); }); G.qc.forEach(q => dot(q.p, q.on ? '#ffe060' : '#7a7a7a', 7)); (G.perolas || []).forEach(p => { if (!p.got) dot(p.m.position, '#bfe8ff', 4); }); const fs = formasTem(); (G.animals || []).concat(G.swim || []).forEach(a => { if (FORMAS[a.n] && !fs.includes(a.n)) dot(a.g.position, '#ff9ad0', 4); }); if (pw('pisca')) (G.penas || []).forEach(p => dot(p.g.position, '#ffffff', 5)); G.npcs.forEach(n => dot(n.p, '#7ab0ff', 6)); if (G.side) G.side.items.forEach(it => { if (!it.got && ((sv().side || {})[G.reg] || {}).on) dot(it.g.position, '#ffd040', 5); });
  if (!G.bossDead) dot(G.boss.g.position.clone().copy(place(G.C, .87, 0)), '#ff4a5a', 10); dot(G.exit.p, G.exit.open ? '#ffffff' : '#555', 8);
  const P = G.pl.p; x.save(); x.translate(X(P), Y(P)); x.rotate(-G.pl.face + Math.PI); x.fillStyle = '#7ff0ff'; x.beginPath(); x.moveTo(0, -12); x.lineTo(8, 9); x.lineTo(-8, 9); x.closePath(); x.fill(); x.restore(); }); }
function diaryPanel() { const got = sv().diario || []; subPanel('Diário do Lume', '<p>' + got.length + ' de ' + DIARIO.length + ' descobertos</p><div class="diary">' + DIARIO.map(([id, n, d]) => got.includes(id) ? '<div><b>' + n + '</b><span>' + d + '</span></div>' : '<div class="no"><b>???</b><span>Ainda não descoberto</span></div>').join('') + '</div>'); }
function lumePanel() { const s = sv(), tot = penasTotal(), fs = formasTem(); subPanel('Lume: chama, formas e poderes', '<p>🪶 ' + tot + ' penas douradas</p><label>Cor da chama<select id="lCh">' + CHAMAS.map(c => '<option value="' + c[0] + '"' + (tot < c[3] ? ' disabled' : '') + ((s.chama || 'azul') === c[0] ? ' selected' : '') + '>' + c[1] + (tot < c[3] ? ' (' + c[3] + ' penas)' : '') + '</option>').join('') + '</select></label>' +
  '<label>Forma<select id="lFo">' + Object.entries(FORMAS).map(([k, f]) => '<option value="' + k + '"' + (fs.includes(k) ? '' : ' disabled') + ((G.forma || 'lume') === k ? ' selected' : '') + '>' + f.i + ' ' + f.n + (fs.includes(k) ? '' : ' (encontre um ' + f.n.toLowerCase() + ')') + '</option>').join('') + '</select></label>' +
  '<label>Acessório<select id="lAc">' + Object.entries(ACES).map(([k, a]) => { const ok = acesTem().includes(k); return '<option value="' + k + '"' + (ok ? '' : ' disabled') + ((s.ace || 'nada') === k ? ' selected' : '') + '>' + a[1] + ' ' + a[0] + (ok ? '' : ' (' + a[2] + ')') + '</option>'; }).join('') + '</select></label>' +
  '<div class="diary">' + PODERES.map(([id, n, d, how]) => '<div' + (pw(id) ? '' : ' class="no"') + '><b>' + (pw(id) ? '✦ ' : '🔒 ') + n + '</b><span>' + (pw(id) ? d : how) + '</span></div>').join('') + '</div>', el => {
    el.querySelector('#lCh').onchange = e => { G.chamaId = e.target.value; lsave(x => { x.chama = e.target.value; }); }; el.querySelector('#lFo').onchange = e => { const id = e.target.value; G.paused = false; setForma(id); G.paused = true; }; el.querySelector('#lAc').onchange = e => { lsave(x => { x.ace = e.target.value; }); aceApply(); }; }); }

/* ================= água: lagos fundos, nadar e a forma de peixe ================= */
function mkLakes(S, N, list) { return list.map(([u, df, R, dep]) => { const i0 = Math.round(u * (N - 1)), s = S[i0]; return { i0, d0: df * s.w, R: R < 0 ? -R * s.w : R, dep }; }); }
function lakeDep(LK, i, d) { let x = 0; for (const l of LK) { const dist = Math.hypot((i - l.i0) * .57, d - l.d0); if (dist < l.R) { const k = 1 - dist / l.R; x += l.dep * k * k * (3 - 2 * k); } } return x; }
function lakeFin(C, LK) { C.lakes = LK.map(l => { const s = C.S[l.i0], p = s.p.clone().addScaledVector(s.r, l.d0); return { x: p.x, z: p.z, r: l.R * .9, y: C.groundY(l.i0, l.d0) + l.dep - .4, i0: l.i0, d0: l.d0 }; }); return C; }
function waterAt(p) { for (const l of (G.C.lakes || [])) if (Math.hypot(p.x - l.x, p.z - l.z) < l.r) return l; return null; }
const FSC = { gato: 1.25, coelho: 1.35, passarinho: 1.7, peixe: 1.4, boi: .7, aguia: .6, cachorro: 1.1, porco: 1.1 };
function aguaInit(G) { const C = G.C, lite = G.q === 'low'; G.perolas = []; G.lilies = [];
  (C.lakes || []).forEach((l, n) => {
    if (!(G.reg === 'cave' && n === 0 && G.lake)) { const w = new T.Mesh(new T.CircleGeometry(l.r / .9 * .97, 40), waterMat(G, l)); w.rotation.x = -Math.PI / 2; w.position.set(l.x, l.y, l.z); w.renderOrder = 2; G.scene.add(w); }
    else G.lake.material.side = T.DoubleSide;
    // pérolas no fundo
    for (let k = 0; k < 3; k++) { const a = hsh(k + n * 7) * 6.28, r = l.r * (.15 + hsh(k + n * 7 + 1) * .45), x = l.x + Math.cos(a) * r, z = l.z + Math.sin(a) * r, lo = locate(C, new V3(x, 0, z), l.i0), g = new T.Group();
      const m = new T.Mesh(new T.SphereGeometry(.22, 14, 10), new T.MeshStandardMaterial({ color: '#fff6f0', emissive: '#bfe8ff', emissiveIntensity: .6, metalness: .3, roughness: .15 })); g.add(m); const sh = new T.Mesh(new T.SphereGeometry(.42, 12, 6, 0, 6.28, 0, 1.4), new T.MeshStandardMaterial({ color: '#c89ab8', side: T.DoubleSide, roughness: .5 })); sh.rotation.x = Math.PI; sh.position.y = -.12; sh.scale.y = .5; g.add(sh);
      g.position.set(x, C.groundY(lo.i, lo.d) + .3, z); G.scene.add(g); G.perolas.push({ m: g }); }
    // vitórias-régias na superfície
    if (G.reg !== 'cave') for (let k = 0; k < (lite ? 4 : 9); k++) { const a = hsh(k + n * 13) * 6.28, r = l.r * (.3 + hsh(k + n * 13 + 2) * .6), p = new T.Mesh(new T.CircleGeometry(.6 + hsh(k) * .5, 16, .3, 5.9), new T.MeshStandardMaterial({ color: '#3a8a3a', roughness: .7, side: T.DoubleSide })); p.rotation.x = -Math.PI / 2; p.rotation.z = hsh(k + 5) * 6; p.position.set(l.x + Math.cos(a) * r, l.y + .03, l.z + Math.sin(a) * r); p.userData.y = p.position.y; G.scene.add(p); G.lilies.push(p);
      if (k % 3 === 0) { const f = new T.Mesh(new T.ConeGeometry(.16, .25, 6, 1, true), new T.MeshStandardMaterial({ color: '#ff9ad0', emissive: '#ff6ab0', emissiveIntensity: .3, side: T.DoubleSide })); f.rotation.x = Math.PI; f.position.y = .02; f.rotation.x = -Math.PI / 2; p.add(f); f.rotation.set(Math.PI / 2, 0, 0); f.position.set(0, 0, .12); } } }); }
function swimStep(P, wl, fly, dt) { const F = FS(); P.gnd = false; P.coyote = 0; P.dj = false;
  if (F.aqua || pw('mergulho')) { P.v.y = lerp(P.v.y, fly ? 4.5 : -1.6, Math.min(1, dt * 3)); P.en = Math.min(100, P.en + 20 * dt); if (fly && P.p.y > wl.y - .5) P.v.y = Math.max(P.v.y, 9); }
  else { const tgt = wl.y - .15; P.v.y = lerp(P.v.y, (tgt - P.p.y) * 4, Math.min(1, dt * 4)); if (fly && P.p.y > tgt - .35) { P.v.y = 8; sJump(); } } }
function aguaTick(dt) { const P = G.pl, cam = G.camera.position; let uw = null; for (const l of (G.C.lakes || [])) if (Math.hypot(cam.x - l.x, cam.z - l.z) < l.r && cam.y < l.y) uw = l;
  G.ui.querySelector('.agua').style.opacity = uw ? 1 : 0; const fg = G.scene.fog;
  if (fg) { if (uw) { if (!G.uw) G.uw = { c: fg.color.clone(), d: fg.density }; fg.color.set(G.R.uw || '#0e4a6a'); fg.density = .08; } else if (G.uw) { fg.color.copy(G.uw.c); fg.density = G.uw.d; G.uw = null; } }
  if (!!P.wet !== !!P.wasWet) { if (P.wl || P.wasWl) { const l = P.wl || P.wasWl; burst(new V3(P.p.x, l.y + .1, P.p.z), '#cfeeff', 18); noiseHit(.35, 1500, .25); } P.wasWet = P.wet; P.wasWl = P.wl; }
  if (P.wet && FS().aqua && Math.random() < dt * 5) { const b = new T.Sprite(G.bubM || (G.bubM = new T.SpriteMaterial({ map: glowTex('220,240,255'), color: '#dff4ff', transparent: true, depthWrite: false, opacity: .8 }))); b.scale.setScalar(.12 + Math.random() * .14); b.position.copy(P.p).add(new V3((Math.random() - .5) * .4, .3, (Math.random() - .5) * .4)); G.scene.add(b); (G.bubs = G.bubs || []).push({ m: b, y: P.wl.y }); }
  G.bubs = (G.bubs || []).filter(b => { b.m.position.y += dt * 1.6; b.m.position.x += Math.sin(G.t * 6 + b.m.id) * dt * .3; if (b.m.position.y > b.y) { G.scene.remove(b.m); return false; } return true; });
  (G.perolas || []).forEach(p => { if (p.got) return; p.m.children[0].position.y = Math.sin(G.t * 2) * .03; if (p.m.position.distanceTo(P.p) < 1.6) { p.got = true; G.scene.remove(p.m); P.hp = Math.min(P.max, P.hp + 30); sChime(5); burst(p.m.position, '#e8f6ff', 20); toast('🦪 Pérola do lago! Sua luz cresceu'); diaryAdd('perola'); } });
  (G.lilies || []).forEach((m, k) => m.position.y = m.userData.y + Math.sin(G.t * 1.2 + k) * .03); (G.waterMs || []).forEach((m, k) => m.normalMap.offset.set(G.t * .018 + k * .3, G.t * .012)); }
function swimFish(G, K) { if (!K.peixe) return; G.swim = G.swim || []; (G.C.lakes || []).forEach((l, n) => { for (let k = 0; k < (G.q === 'low' ? 2 : 4); k++) { const g = kitClone(K, 'peixe'); G.scene.add(g); G.swim.push({ n: 'peixe', g, lk: l, a: hsh(k + n * 3) * 6.28, rr: l.r * (.25 + hsh(k + n * 3 + 1) * .5), h: .8 + hsh(k + n) * 1.4, sp: .5 + hsh(k + 9) * .4 }); } }); }
function makeCavaloLegs(b, c, dk) { const legs = []; for (const [x, z] of [[-.3, .8], [.3, .8], [-.3, -.8], [.3, -.8]]) { const lg = new T.Group(); lg.position.set(x, 1.35, z); const l = new T.Mesh(new T.CylinderGeometry(.13, .1, 1.3, 8), c); l.position.y = -.65; lg.add(l); const h = new T.Mesh(new T.CylinderGeometry(.13, .14, .16, 8), dk); h.position.y = -1.27; lg.add(h); b.add(lg); legs.push(lg); } b.userData.legs = legs; }
const GAIT = [0, Math.PI, Math.PI * .5, Math.PI * 1.5];

/* ================= cristais de verdade (quartzo) ================= */
// um cacho de quartzo: prismas de 6 faces com ponta, base leitosa e ponta transparente
const QZ = {};
function quartz(seed, n, tint) { const key = seed + '|' + n + '|' + tint; if (QZ[key]) return QZ[key]; let a = seed * 7919 + 13; const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
  const pos = [], col = [], cT = new T.Color(tint || '#ffffff'), cW = new T.Color('#f4f8ff'), tmp = new T.Color(), m4 = new T.Matrix4(), q = new T.Quaternion(), paths = [], V2 = T.Vector2;
  for (let k = 0; k < n; k++) { const main = k === 0, h = main ? 1 : .28 + r() * .5, rad = (main ? .19 : .06 + r() * .08) * (.9 + r() * .3), tip = .15 + r() * .12, sk = (r() - .5) * .25;
    const g = new T.LatheGeometry([new V2(0, -.12), new V2(rad * .96, -.12), new V2(rad, h * (1 - tip)), new V2(rad * .05, h)], 6).toNonIndexed();
    const ang = r() * 6.28, tl = main ? .04 + r() * .1 : .22 + r() * .6, off = main ? 0 : rad + .08 + r() * .2, ax = new V3(Math.sin(ang), 0, -Math.cos(ang));
    q.setFromAxisAngle(ax, tl); m4.compose(new V3(Math.cos(ang) * off, 0, Math.sin(ang) * off), q, new V3(.85 + r() * .3, 1, .85 + r() * .3));
    const p = g.attributes.position; for (let v = 0; v < p.count; v++) { const y = p.getY(v), f = clamp(y / h, 0, 1); if (y > h * .9) p.setX(v, p.getX(v) + sk * rad); }
    g.applyMatrix4(m4); const ny = p.count; for (let v = 0; v < ny; v += 3) { const fb = .82 + r() * .3; for (let w = 0; w < 3; w++) { const f = clamp(g.attributes.position.getY(v + w) / h, 0, 1); tmp.copy(cW).lerp(cT, .25 + .75 * Math.pow(f, .6)).multiplyScalar(fb * (.75 + .25 * f)); col.push(tmp.r, tmp.g, tmp.b); } }
    pos.push(...g.attributes.position.array); g.dispose();
    if (main) for (const s of [0, 3]) { const c = j => new V3(Math.sin((s + j) / 6 * 6.283) * rad, 0, Math.cos((s + j) / 6 * 6.283) * rad), up = (v, y) => v.clone().setY(y);
      paths.push([up(c(0), 0), up(c(0), h * (1 - tip)), new V3(0, h, 0), up(c(2), h * (1 - tip)), up(c(2), 0), up(c(1), 0), up(c(0), 0)].map(v => v.applyMatrix4(m4))); } }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); geo.computeBoundingSphere();
  return QZ[key] = { geo, paths }; }
// reflexo: um "céu" pequeno só para os cristais brilharem como vidro
function crysEnv(G) { if (G.envCrys !== undefined) return G.envCrys; G.envCrys = null; try { const pm = new T.PMREMGenerator(G.renderer), sc = new T.Scene(), E = G.R.crysEnv || ['#4a4a8a', '#05040f', [['#7fe8ff', 4, 3, 2], ['#d08aff', -4, 2, -3], ['#ffffff', 0, 6, 0], ['#ff8ad8', 3, -1, -4]]];
    sc.add(new T.Mesh(new T.SphereGeometry(10, 24, 12), new T.ShaderMaterial({ side: T.BackSide, uniforms: { a: { value: new T.Color(E[0]) }, b: { value: new T.Color(E[1]) } }, vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b;varying vec3 vP;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.5,.8,vP.y)),1.);}' })));
    E[2].forEach(([c, x, y, z]) => { const m = new T.Mesh(new T.SphereGeometry(1.1, 10, 8), new T.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); sc.add(m); });
    G.envCrys = pm.fromScene(sc, .03).texture; pm.dispose(); } catch (e) { G.envCrys = null; } return G.envCrys; }
function crysMat(G, col, op, emi) { const lite = G.q === 'low', o = { color: '#ffffff', vertexColors: true, roughness: .07, metalness: 0, transparent: true, opacity: op || .8, emissive: col, emissiveIntensity: emi == null ? .35 : emi, flatShading: true, envMap: crysEnv(G), envMapIntensity: 1.8 };
  return lite ? new T.MeshStandardMaterial(o) : new T.MeshPhysicalMaterial(Object.assign(o, { clearcoat: 1, clearcoatRoughness: .03, reflectivity: .9 })); }
const RIM_V = 'varying vec3 n;varying vec3 v;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}';
const RIM_F = 'uniform vec3 c;uniform float k;varying vec3 n;varying vec3 v;void main(){float f=pow(1.-abs(dot(normalize(n),v)),2.2);gl_FragColor=vec4(c*f*k,1.);}';
// cristal da missão: cacho grande + núcleo + brilho de borda + luzinhas correndo pelo contorno
function questCrystal(G, g, col, y, size, seed, smoky) { const Q = quartz(seed || 3, 7, smoky ? '#9aa0b8' : col), grp = new T.Group(), lite = G.q === 'low';
  const m = crysMat(G, col, .82, .05); m.color.set(smoky || '#5a6078'); const body = new T.Mesh(Q.geo, m); body.castShadow = !lite; grp.add(body);
  const coreM = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: .12, blending: T.AdditiveBlending, depthWrite: false }), core = new T.Mesh(Q.geo, coreM); core.scale.set(.55, .82, .55); grp.add(core);
  const rimM = new T.ShaderMaterial({ uniforms: { c: { value: new T.Color(col) }, k: { value: .8 } }, vertexShader: RIM_V, fragmentShader: RIM_F, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), rim = new T.Mesh(Q.geo, rimM); rim.scale.setScalar(1.035); grp.add(rim);
  const edM = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, c: { value: new T.Color(col) }, on: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'varying float vy;varying float va;void main(){vy=position.y;va=atan(position.z,position.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float t,on;uniform vec3 c;varying float vy;varying float va;void main(){float k=fract(vy*1.1-t*.6+va*.05);float b=smoothstep(0.,.05,k)*smoothstep(.2,.05,k);gl_FragColor=vec4(c*(.5+4.*b)*on,1.);}' });
  const edges = new T.LineSegments(new T.EdgesGeometry(Q.geo, 25), edM); edges.scale.setScalar(1.01); grp.add(edges);
  const sm = new T.SpriteMaterial({ map: glowTex(), color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), sparks = [];
  Q.paths.forEach((pth, j) => { const L = []; let tot = 0; for (let i = 1; i < pth.length; i++) { tot += pth[i].distanceTo(pth[i - 1]); L.push(tot); } for (let k = 0; k < 5; k++) { const s = new T.Sprite(sm); const z = (k ? .42 - k * .07 : .7) / size; s.scale.set(z, z, 1); grp.add(s); sparks.push({ s, pth, L, tot, k, j }); } });
  grp.scale.setScalar(size); grp.position.y = y; grp.rotation.y = (seed || 0) * 1.7; g.add(grp);
  const soft = G.reg === 'cave'; if (soft) { rimM.uniforms.c.value.set('#ffffff'); edM.uniforms.c.value.lerp(new T.Color('#ffffff'), .7); sm.color.set('#ffffff'); sparks.forEach(S => S.s.scale.multiplyScalar(.55)); }
  return { grp, body, m, coreM, rimM, edM, sparks, sm, col: new T.Color(col), soft }; }
function qzLight(c) { const Z = c.qz; if (!Z) return; Z.m.color.set('#ffffff'); Z.m.emissive.copy(Z.col); Z.m.emissiveIntensity = Z.soft ? .5 : .9; Z.coreM.opacity = Z.soft ? .3 : .55; Z.rimM.uniforms.k.value = Z.soft ? .6 : 1.4; if (Z.soft) Z.rimM.uniforms.c.value.copy(Z.col); Z.lit = 0; }
// anima as luzinhas do contorno (só nos apagados) e o acender
function qzTick(dt) { const t = G.t; for (const c of G.qc) { const Z = c.qz; if (!Z) continue; Z.edM.uniforms.t.value = t;
    if (!c.on) { const pul = .6 + .4 * Math.sin(t * 3 + c.p.x); Z.rimM.uniforms.k.value = Z.soft ? .2 + .2 * pul : .5 + .6 * pul; Z.coreM.opacity = Z.soft ? .04 + .04 * pul : .08 + .08 * pul; if (Z.soft) Z.edM.uniforms.on.value = .35;
      const near = c.p.distanceTo(G.pl.p) < 14 ? 1.6 : 1; Z.sparks.forEach(S => { let d = ((t * .55 * near + S.j * .5) % 1) * S.tot - S.k * .05; if (d < 0) d += S.tot; let i = 0; while (i < S.L.length - 1 && S.L[i] < d) i++; const a = i ? S.L[i - 1] : 0, f = (d - a) / ((S.L[i] - a) || 1); S.s.position.lerpVectors(S.pth[i], S.pth[i + 1], clamp(f, 0, 1)); S.s.visible = true; S.s.material.opacity = 1; }); }
    else { if (Z.lit == null) Z.lit = 0; Z.lit += dt; const k = Math.max(0, 1 - Z.lit / 1.2); Z.sparks.forEach(S => { S.s.visible = k > 0; S.s.scale.setScalar(.6 * (1 + Z.lit * 2) / (Z.grp.scale.x)); }); Z.sm.opacity = k; Z.edM.uniforms.on.value = .25 + 2 * k; Z.coreM.opacity = (Z.soft ? .25 : .45) + .15 * Math.sin(t * 2 + c.p.z); } } }

/* ================= ajudantes de cenário ================= */
function mergeG(parts, colors) { let n = 0; const gs = parts.map(([g, m]) => { const x = (g.index ? g.toNonIndexed() : g.clone()); if (m) x.applyMatrix4(m); n += x.attributes.position.count; return x; });
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = colors ? new Float32Array(n * 3) : null; let o = 0;
  gs.forEach((x, k) => { const c = x.attributes.position.count; pos.set(x.attributes.position.array, o * 3); if (x.attributes.uv) uv.set(x.attributes.uv.array, o * 2); if (col) { const cc = parts[k][2] || [1, 1, 1]; for (let v = 0; v < c; v++) col.set(cc, (o + v) * 3); } o += c; x.dispose(); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); if (col) g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeVertexNormals(); return g; }
function cylB(a, b, r0, r1, seg) { const d = b.clone().sub(a), l = d.length(); return [new T.CylinderGeometry(r1, r0, l, seg || 6, 1, true), new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), new V3(1, 1, 1))]; }
function canvasTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; }
let _wn = null;
function waterNormals() { if (_wn) return _wn; const S = 128, d = new Uint8Array(S * S * 4), W = [[3, 1, .5, 0], [-2, 4, .4, 1], [7, -3, .18, 2], [1, 9, .12, 3], [-11, -5, .07, 4]], H = (x, y) => W.reduce((s, [a, b, h, p]) => s + h * Math.sin(6.2832 * (a * x + b * y) / S + p), 0);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = H(x + 1, y) - H(x - 1, y), dy = H(x, y + 1) - H(x, y - 1), l = Math.hypot(dx * 6, dy * 6, 1), o = (y * S + x) * 4; d[o] = (-dx * 6 / l * .5 + .5) * 255; d[o + 1] = (-dy * 6 / l * .5 + .5) * 255; d[o + 2] = (1 / l * .5 + .5) * 255; d[o + 3] = 255; }
  _wn = new T.DataTexture(d, S, S, T.RGBAFormat); _wn.wrapS = _wn.wrapT = T.RepeatWrapping; _wn.needsUpdate = true; return _wn; }
// pedra que só bicho forte quebra (cavalo correndo ou boi)
function boulder(G, p, r, mat) { const m = new T.Mesh(new T.DodecahedronGeometry(r, 1), mat || new T.MeshStandardMaterial({ color: G.R.rockTint || '#7a7468', roughness: .95, flatShading: true })); const pa = m.geometry.attributes.position; for (let v = 0; v < pa.count; v++) { const k = 1 + (hsh(v * 3.1) - .5) * .25; pa.setXYZ(v, pa.getX(v) * k, pa.getY(v) * k * .85, pa.getZ(v) * k); } m.geometry.computeVertexNormals();
  m.position.copy(p).setY(p.y + r * .55); m.castShadow = G.q !== 'low'; G.scene.add(m); const crack = new T.Mesh(new T.TorusGeometry(r * .7, .04, 4, 24), new T.MeshBasicMaterial({ color: '#ffd28a', transparent: true, opacity: .5, blending: T.AdditiveBlending })); crack.rotation.x = 1.2; crack.position.copy(m.position); G.scene.add(crack);
  const col = { x: p.x, z: p.z, r: r * .95, top: p.y + r * 1.4 }; G.cols = G.cols || []; G.cols.push(col); const b = { m, crack, col, p: m.position.clone(), r }; (G.rocksB = G.rocksB || []).push(b); return b; }
function boulderTick(dt) { const P = G.pl, F = FS(), sp = Math.hypot(P.v.x, P.v.z); (G.rocksB || []).forEach(b => { if (b.broke) return; const d = Math.hypot(P.p.x - b.p.x, P.p.z - b.p.z); b.crack.material.opacity = .35 + .25 * Math.sin(G.t * 3);
    if (d < b.r + 1.6 && P.p.y < b.col.top + 1) { if ((F.charge && sp > 8) || (P.dashT > 0 && F.atk > 1.2)) breakBoulder(b); else if (b.ice && pw('fogo') && P.atkCd > .45) { b.heat = (b.heat || 0) + 1; b.m.scale.multiplyScalar(.88); burst(b.p, '#ffb060', 14); tone(900, 300, .3, .08, 'sawtooth'); if (b.heat >= 3) breakBoulder(b); P.atkCd = .44; } else if ((b.tipT = (b.tipT || 0) - dt) <= 0) { b.tipT = 6; if (b.ice) msg('Gelo muito duro!', pw('fogo') ? 'Use a sua LUZ bem perto: a Chama do Boitatá derrete!' : 'Venha correndo na forma de Cavalo', 2600); else msg('Pedra muito dura!', 'Venha correndo na forma de Cavalo (ou use o Impulso como Boi)', 2600); } }
    if (b.ice && !b.broke && d < b.r + 3.2 && pw('fogo') && P.atkCd > .45 && (b.mT = (b.mT || 0) - dt) <= 0) { b.mT = .5; b.heat = (b.heat || 0) + 1; b.m.scale.multiplyScalar(.86); burst(b.p, '#ffb060', 14); tone(900, 300, .3, .08, 'sawtooth'); if (b.heat >= 3) breakBoulder(b); } }); }
function breakBoulder(b) { b.broke = true; G.scene.remove(b.m); G.scene.remove(b.crack); G.cols = G.cols.filter(c => c !== b.col); sBoom(); G.shake = .5; vib(90); burst(b.p, b.ice ? '#dff4ff' : G.R.rockTint || '#9a9080', 50); burst(b.p, b.ice ? '#9fdcff' : '#ffe0a0', 20);
  for (const c of G.qc) if (c.lock === b) c.lock = null; msg(b.ice ? 'O gelo derreteu!' : 'A pedra quebrou!', 'Agora acenda o cristal', 1800); }
// névoa baixa que passeia
function mistInit(G, n, col, op, hgt) { const m = new T.SpriteMaterial({ map: glowTex('230,235,225'), color: col, transparent: true, depthWrite: false, opacity: op }); G.mist = []; for (let k = 0; k < n; k++) { const s = new T.Sprite(m), u = hsh(k * 5.1 + 2), i = Math.round(u * (G.C.N - 1)), d = (hsh(k * 2.3) - .5) * G.C.S[i].w * 2.4, p = place(G.C, u, d, (hgt || 1) * (.4 + hsh(k) * .8)); s.position.copy(p); const z = 9 + hsh(k * 7) * 9; s.scale.set(z * 1.8, z * .6, 1); G.scene.add(s); G.mist.push({ s, o: p.clone(), a: hsh(k * 9) * 6 }); } }
function mistTick(dt) { (G.mist || []).forEach(m => { m.a += dt * .05; m.s.position.set(m.o.x + Math.sin(m.a) * 4, m.o.y + Math.sin(m.a * 2.3) * .3, m.o.z + Math.cos(m.a * .7) * 4); }); }
// escala de cor por cima do clima (pântano esverdeado, vulcão avermelhado)
function gradeTick() { const R = G.R.grade; if (!R || !G.C.open) return; const f = G.scene.fog; if (f && !G.uw) { f.color.lerp(R.fogC || (R.fogC = new T.Color(R.fog)), R.k); f.density += R.dens; }
  const U = G.sky && G.sky.material.uniforms; if (U && U.top) { if (!R.c) R.c = R.sky.map(c => new T.Color(c)); U.top.value.lerp(R.c[0], R.sk); U.mid.value.lerp(R.c[1], R.sk); U.bot.value.lerp(R.c[2], R.sk); }
  if (G.hemi && R.hemi) G.hemi.intensity *= R.hemi; if (G.sun && R.sun) G.sun.intensity *= R.sun; }

/* ================= região 4: o Pântano da Iara ================= */
function buildPantano(q) {
  const N = 560, pts = [];
  for (let i = 0; i <= 12; i++) pts.push(new V3(Math.sin(i * .7) * 20 + Math.sin(i * 2.1) * 5, Math.sin(i * .45) * 1.2, -i * 27));
  const curve = new T.CatmullRomCurve3(pts, false, 'catmullrom', .5), S = [];
  for (let i = 0; i < N; i++) { const u = i / (N - 1), p = curve.getPointAt(u), t = curve.getTangentAt(u), r = new V3().crossVectors(t, new V3(0, 1, 0)).normalize();
    const arena = Math.exp(-Math.pow((u - .86) / .06, 2)), start = Math.exp(-Math.pow(u / .04, 2));
    const w = 11 + 2.5 * Math.sin(u * 17) + 1.2 * Math.sin(u * 41) + arena * 17 + start * 3;
    S.push({ u, p, t, r, w, H: 40, yb: p.y - 3, arena }); }
  const LK = mkLakes(S, N, [[.11, .45, 6, 2.6], [.2, -.42, 7, 3], [.29, .25, 5.5, 7.5], [.45, -.35, 7.5, 3], [.53, .45, 6, 3], [.6, -.15, 6.5, 6.5], [.66, .45, 5, 2.6], [.86, 0, 13, 4.5]]);
  const raw = (i, d) => { const s = S[clamp(i | 0, 0, N - 1)]; return -lakeDep(LK, i, d) + s.yb + .45 * noise(i * .08, d * .3) + .2 * noise(i * .35, d * .9) + Math.max(0, Math.abs(d) - (s.w - 1)) * .3; };
  // passarelas de madeira por cima da água no meio da trilha
  const plank = new Float32Array(N); for (let i = 0; i < N; i++) { if (S[i].arena > .3) continue; for (const l of LK) { const dd = Math.hypot((i - l.i0) * .57, l.d0); if (dd < l.R * .92) { plank[i] = Math.max(plank[i], raw(l.i0, l.d0) + l.dep + .05); } } }
  const groundY = (i, d) => { const ii = clamp(i | 0, 0, N - 1), y = raw(ii, d); return plank[ii] && Math.abs(d) < 1.5 ? Math.max(y, plank[ii]) : y; };
  const ceilY = (i, d) => groundY(i, d) + 30;
  const K = 34, R = Math.floor(N / 2), pos = new Float32Array(R * K * 3), col = new Float32Array(R * K * 3), uv = new Float32Array(R * K * 2), idx = [];
  const cMud = new T.Color('#4b3d28'), cMoss = new T.Color('#4d6230'), cDark = new T.Color('#2e3622'), cWet = new T.Color('#2a2418'), tmp = new T.Color();
  for (let j = 0; j < R; j++) { const i = Math.min(N - 1, j * 2), s = S[i], ext = s.w + 18;
    for (let k = 0; k < K; k++) { const d = lerp(ext, -ext, k / (K - 1)), y = raw(i, d), a = Math.abs(d) / s.w, wet = clamp(lakeDep(LK, i, d) * 1.5, 0, 1);
      const trail = clamp(1 - Math.abs(d + Math.sin(i * .06) * 1.2) / 2.6, 0, 1); tmp.copy(cMoss).lerp(cDark, clamp((a - 1) * .7, 0, 1)).lerp(cMud, trail * .8 + noise(i * .2, d * .4) * .2).lerp(cWet, wet);
      const P = s.p.clone().addScaledVector(s.r, d), o = (j * K + k) * 3; pos[o] = P.x; pos[o + 1] = y; pos[o + 2] = P.z; col[o] = tmp.r; col[o + 1] = tmp.g; col[o + 2] = tmp.b; uv[(j * K + k) * 2] = d / 5; uv[(j * K + k) * 2 + 1] = i * .11; }
    if (j < R - 1) for (let k = 0; k < K - 1; k++) { const a = j * K + k, b = a + 1, c2 = a + K, d2 = b + K; idx.push(a, c2, b, b, c2, d2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0, side: T.DoubleSide });
  new T.TextureLoader().load('arte/texturas/pantano/brown_mud_leaves_01_diff_1k.jpg', tx => { tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.encoding = T.sRGBEncoding; tx.anisotropy = 4; mat.map = tx; mat.needsUpdate = true; }, undefined, () => { });
  const mesh = new T.Mesh(g, mat); mesh.receiveShadow = q !== 'low';
  const C = lakeFin({ S, N, curve, groundY, ceilY, mesh, open: true, plank }, LK); C.lakes.forEach((l, k) => l.y = raw(LK[k].i0, LK[k].d0) + LK[k].dep - .4); return C; }
function mangroveGeo(seed) { let a = seed * 131 + 7; const r = () => (a = (a * 16807) % 2147483647) / 2147483647, wood = [], moss = [];
  const nr = 6 + (r() * 3 | 0); for (let k = 0; k < nr; k++) { const an = k / nr * 6.28 + r() * .4, R1 = 1.2 + r() * .6, R2 = 2 + r() * 1.3, p1 = new V3(Math.cos(an) * R1 * .45, 1.5 + r() * .6, Math.sin(an) * R1 * .45), p2 = new V3(Math.cos(an) * R1, 1 + r() * .4, Math.sin(an) * R1), p3 = new V3(Math.cos(an) * R2, -.5, Math.sin(an) * R2);
    wood.push(cylB(new V3(0, 2, 0), p1, .16, .13, 5), cylB(p1, p2, .13, .1, 5), cylB(p2, p3, .1, .08, 5)); }
  let q = new V3(0, .8, 0), rad = .45; for (let k = 0; k < 4; k++) { const n = q.clone().add(new V3((r() - .5) * .9, 1.6 + r() * .7, (r() - .5) * .9)); wood.push(cylB(q, n, rad, rad * .78, 8)); rad *= .78; q = n; }
  for (let k = 0; k < 6; k++) { const an = r() * 6.28, from = q.clone().add(new V3(0, -r() * 2, 0)), to = from.clone().add(new V3(Math.cos(an) * (1.6 + r() * 1.8), .2 + r() * 1.3, Math.sin(an) * (1.6 + r() * 1.8))); wood.push(cylB(from, to, .17, .05, 5));
    const tw = to.clone().add(new V3(Math.cos(an + 1) * .9, .5 + r() * .4, Math.sin(an + 1) * .9)); wood.push(cylB(to, tw, .05, .02, 4));
    for (let j = 0; j < 3; j++) { const pt = from.clone().lerp(to, .3 + j * .27), L = 1.2 + r() * 2, pg = new T.PlaneGeometry(.6, L); pg.translate(0, -L / 2, 0); moss.push([pg, new T.Matrix4().compose(pt, new T.Quaternion().setFromEuler(new T.Euler(0, r() * 3.14, 0)), new V3(1, 1, 1))]); } }
  return { wood: mergeG(wood), moss: mergeG(moss) }; }
function taboaGeo() { const parts = [], gr = [.16, .26, .1], gr2 = [.24, .34, .14], br = [.24, .13, .06];
  for (let b = 0; b < 7; b++) { const an = b / 7 * 6.28 + hsh(b) * .5, h = 1.3 + hsh(b + 3) * 1, lean = .15 + hsh(b + 7) * .3, bx = Math.cos(an) * .1, bz = Math.sin(an) * .1, cx = Math.cos(an + 1.57) * .05, cz = Math.sin(an + 1.57) * .05, g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([bx - cx, 0, bz - cz, bx + cx, 0, bz + cz, bx + Math.cos(an) * lean, h, bz + Math.sin(an) * lean], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, .5, 1], 2)); parts.push([g, null, b % 2 ? gr : gr2]); }
  for (let k = 0; k < 2; k++) { const x = (k - .5) * .14, h = 1.9 + k * .35; parts.push([new T.CylinderGeometry(.018, .022, h, 4), new T.Matrix4().makeTranslation(x, h / 2, 0), gr], [new T.CylinderGeometry(.055, .055, .34, 6), new T.Matrix4().makeTranslation(x, h - .26, 0), br]); }
  return mergeG(parts, true); }
const mossTex = () => canvasTex(64, 256, (x, w, h) => { for (let k = 0; k < 70; k++) { const sx = Math.random() * w, L = h * (.35 + Math.random() * .65), gr = x.createLinearGradient(0, 0, 0, L); gr.addColorStop(0, 'rgba(190,200,160,.95)'); gr.addColorStop(1, 'rgba(150,160,120,0)'); x.strokeStyle = gr; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); x.moveTo(sx, 0); x.quadraticCurveTo(sx + (Math.random() - .5) * 14, L * .5, sx + (Math.random() - .5) * 10, L); x.stroke(); } });
function decoratePantano(G) { decorateForest(G); const { C, scene, q } = G, lite = q === 'low', m4 = new T.Matrix4(), qt = new T.Quaternion(), sc = new V3(); let a = 21; const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647;
  const inLake = (P, m) => (C.lakes || []).some(l => Math.hypot(P.x - l.x, P.z - l.z) < l.r + (m || 0));
  G.treeSpots = G.treeSpots.filter((t, k) => k % 3 === 0 && !inLake(t.P, 2)); if (G.rays) { G.rays.forEach(r => scene.remove(r)); G.rays = []; }
  if (G.grass) G.grass.material.color.set('#9aa070'); if (G.flowers) G.flowers.count = Math.floor(G.flowersN * .35);
  // manguezais com barba-de-velho
  const vars = [0, 1, 2].map(k => mangroveGeo(k + 3)), wM = new T.MeshStandardMaterial({ color: '#4a4034', roughness: .95 }), mM = new T.MeshStandardMaterial({ color: '#8a9868', map: mossTex(), alphaTest: .35, side: T.DoubleSide, roughness: 1 });
  const nt = lite ? 9 : 20, per = Math.ceil(nt / 3); vars.forEach((v, j) => { const iw = new T.InstancedMesh(v.wood, wM, per), im = new T.InstancedMesh(v.moss, mM, per); let n = 0;
    for (let k = 0; k < per * 4 && n < per; k++) { const u = .03 + rnd() * .8, i = Math.round(u * (C.N - 1)), s = C.S[i], d = (rnd() < .5 ? -1 : 1) * (s.w * (.55 + rnd() * .7)), P = s.p.clone().addScaledVector(s.r, d); if (Math.abs(u - .745) < .03) continue; P.y = C.groundY(i, d) - .2;
      const z = .9 + rnd() * .5; qt.setFromEuler(new T.Euler(0, rnd() * 6.3, 0)); m4.compose(P, qt, sc.set(z, z * (.9 + rnd() * .3), z)); iw.setMatrixAt(n, m4); im.setMatrixAt(n, m4); n++; (G.cols = G.cols || []).push({ x: P.x, z: P.z, r: .55 * z, top: P.y + 9 }); }
    iw.count = im.count = n; iw.castShadow = !lite; scene.add(iw, im); });
  // taboas em volta dos lagos
  const tg = taboaGeo(), tm = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .85 }), ntb = lite ? 160 : 420, ti = new T.InstancedMesh(tg, tm, ntb); let n = 0;
  (C.lakes || []).forEach(l => { const cnt = Math.round(ntb / C.lakes.length); for (let k = 0; k < cnt && n < ntb; k++) { const an = rnd() * 6.28, rr = l.r * (.8 + rnd() * .35), P = new V3(l.x + Math.cos(an) * rr, 0, l.z + Math.sin(an) * rr), lo = locate(C, P, l.i0); if (Math.abs(lo.d) < 1.8) continue; P.y = C.groundY(lo.i, lo.d) - .1; const z = .7 + rnd() * .6;
    qt.setFromEuler(new T.Euler((rnd() - .5) * .2, rnd() * 6.3, 0)); m4.compose(P, qt, sc.set(z, z, z)); ti.setMatrixAt(n++, m4); } }); ti.count = n; scene.add(ti);
  // troncos caídos com musgo
  const lg = new T.CylinderGeometry(.35, .4, 1, 8); lg.rotateZ(Math.PI / 2); const lm = new T.MeshStandardMaterial({ color: '#5a4a38', roughness: .95 }), nl = lite ? 10 : 22, li = new T.InstancedMesh(lg, lm, nl);
  for (let k = 0; k < nl; k++) { const u = .03 + rnd() * .8, i = Math.round(u * (C.N - 1)), s = C.S[i], d = (rnd() < .5 ? -1 : 1) * s.w * (.5 + rnd() * .5), P = s.p.clone().addScaledVector(s.r, d); P.y = C.groundY(i, d) + .1; qt.setFromEuler(new T.Euler(0, rnd() * 6.3, (rnd() - .5) * .2)); m4.compose(P, qt, sc.set(3 + rnd() * 4, 1, 1)); li.setMatrixAt(k, m4); li.setColorAt(k, new T.Color().setHSL(.1 + rnd() * .12, .3, .22 + rnd() * .1)); }
  scene.add(li);
  // passarela de madeira
  const pk = new T.BoxGeometry(2.6, .1, .5), pm = new T.MeshStandardMaterial({ color: '#7a5a3a', roughness: .9 }), pst = new T.CylinderGeometry(.08, .08, 3, 6), np = [], pp = []; for (let i = 0; i < C.N; i++) if (C.plank[i] && i % 1 === 0) { const s = C.S[i]; np.push([s.p.clone().setY(C.plank[i] - .05), Math.atan2(s.t.x, s.t.z)]); if (i % 5 === 0) for (const sd of [-1.2, 1.2]) pp.push(s.p.clone().addScaledVector(s.r, sd).setY(C.plank[i] - 1.4)); }
  const pi = new T.InstancedMesh(pk, pm, np.length || 1), po = new T.InstancedMesh(pst, pm, pp.length || 1); np.forEach(([p, y], k) => { qt.setFromEuler(new T.Euler(0, y, (hsh(k) - .5) * .05)); m4.compose(p, qt, sc.set(1, 1, .9 + hsh(k + 1) * .2)); pi.setMatrixAt(k, m4); pi.setColorAt(k, new T.Color().setHSL(.08, .35, .26 + hsh(k * 3) * .12)); }); pi.count = np.length;
  pp.forEach((p, k) => { m4.compose(p, qt.identity(), sc.set(1, 1, 1)); po.setMatrixAt(k, m4); }); po.count = pp.length; pi.receiveShadow = true; scene.add(pi, po);
  // fogo-fátuo sobre a água
  G.wisps = []; const wm = new T.SpriteMaterial({ map: glowTex('160,255,220'), color: '#9fffd8', transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  (C.lakes || []).forEach((l, k) => { for (let j = 0; j < (lite ? 1 : 2); j++) { const s = new T.Sprite(wm); s.scale.setScalar(.7); scene.add(s); const w = { s, l, a: hsh(k * 3 + j) * 6.28, h: 1.2 + hsh(k + j) * 1.5 }; if (!lite && j === 0 && k % 2 === 0) { w.L = new T.PointLight('#8affd0', .8, 9); s.add(w.L); } G.wisps.push(w); } });
  mistInit(G, lite ? 12 : 30, '#c8d2bc', lite ? .1 : .14, 1.2); }
function envPantano(G) { envForest(G); }
function makeSapo() { const g = new T.Group(), gr = new T.MeshStandardMaterial({ color: '#5a8a3a', roughness: .55 }), be = new T.MeshStandardMaterial({ color: '#d8d8a0', roughness: .7 }), w = new T.MeshStandardMaterial({ color: '#f4f0d0' }), k = new T.MeshBasicMaterial({ color: '#111' });
  const b = new T.Mesh(new T.SphereGeometry(.7, 16, 12), gr); b.scale.set(1.1, .75, 1); b.position.y = .55; g.add(b); const bl = new T.Mesh(new T.SphereGeometry(.6, 14, 10), be); bl.scale.set(1, .6, .8); bl.position.set(0, .42, .25); g.add(bl);
  for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.2, 10, 8), gr); e.position.set(s * .32, 1.02, .3); g.add(e); const ew = new T.Mesh(new T.SphereGeometry(.13, 10, 8), w); ew.position.set(s * .34, 1.06, .42); g.add(ew); const ep = new T.Mesh(new T.SphereGeometry(.07, 8, 6), k); ep.position.set(s * .35, 1.08, .52); g.add(ep);
    const lg = new T.Mesh(new T.SphereGeometry(.3, 10, 8), gr); lg.scale.set(.7, .45, 1.2); lg.position.set(s * .62, .25, -.15); g.add(lg); const ft = new T.Mesh(new T.SphereGeometry(.16, 8, 6), gr); ft.scale.set(1.3, .3, 1); ft.position.set(s * .42, .05, .55); g.add(ft); }
  const mo = new T.Mesh(new T.TorusGeometry(.38, .025, 4, 16, Math.PI), k); mo.rotation.set(Math.PI / 2 + .2, 0, Math.PI); mo.position.set(0, .62, .58); g.add(mo); g.scale.setScalar(1.3); return g; }
function makeGarca() { const g = new T.Group(), w = new T.MeshStandardMaterial({ color: '#f4f4f0', roughness: .8 }), y = new T.MeshStandardMaterial({ color: '#e0b030' }), dk = new T.MeshStandardMaterial({ color: '#2a2a2a' }), k = new T.MeshBasicMaterial({ color: '#111' });
  const b = new T.Mesh(new T.SphereGeometry(.5, 14, 10), w); b.scale.set(.8, .8, 1.4); b.position.y = 1.9; g.add(b); const tl = new T.Mesh(new T.ConeGeometry(.3, .7, 8), w); tl.rotation.x = -2; tl.position.set(0, 1.75, -.75); g.add(tl);
  const n1 = cylB(new V3(0, 2.1, .4), new V3(0, 2.7, .55), .12, .09, 8), n2 = cylB(new V3(0, 2.7, .55), new V3(0, 3.1, .35), .09, .08, 8); for (const [gg, m] of [n1, n2]) { const me = new T.Mesh(gg, w); me.applyMatrix4(m); g.add(me); }
  const h = new T.Mesh(new T.SphereGeometry(.17, 12, 10), w); h.position.set(0, 3.15, .38); g.add(h); const bk = new T.Mesh(new T.ConeGeometry(.05, .65, 6), y); bk.rotation.x = Math.PI / 2; bk.position.set(0, 3.12, .82); g.add(bk);
  for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.035, 6, 5), k); e.position.set(s * .12, 3.2, .48); g.add(e); } const l1 = new T.Mesh(new T.CylinderGeometry(.03, .03, 1.6, 5), dk); l1.position.set(.1, .8, 0); g.add(l1); const l2 = new T.Mesh(new T.CylinderGeometry(.03, .03, .9, 5), dk); l2.position.set(-.1, 1.45, .15); l2.rotation.x = -1; g.add(l2);
  return g; }
// a Iara: sereia do rio, cabelo comprido, cauda de peixe
function makeIara() { const g = new T.Group(), body = new T.Group(), skin = new T.MeshStandardMaterial({ color: '#9a6644', roughness: .55, emissive: '#000000' }), hairM = new T.MeshStandardMaterial({ color: '#140c0a', roughness: .6, side: T.DoubleSide }), tailM = new T.MeshStandardMaterial({ color: '#1f7a6a', emissive: '#0aa080', emissiveIntensity: .35, metalness: .5, roughness: .3 }), top = new T.MeshStandardMaterial({ color: '#2aa88a', emissive: '#106050', emissiveIntensity: .3, roughness: .4 }), k = new T.MeshBasicMaterial({ color: '#0a0a0a' }), wE = new T.MeshBasicMaterial({ color: '#ffffff' });
  const torso = new T.Mesh(new T.CylinderGeometry(.27, .24, 1, 14), skin); torso.position.y = .55; body.add(torso); const chest = new T.Mesh(new T.CylinderGeometry(.3, .29, .3, 14), top); chest.position.y = .85; body.add(chest);
  const hip = new T.Mesh(new T.SphereGeometry(.29, 14, 10), tailM); hip.scale.y = .7; hip.position.y = .05; body.add(hip);
  const neck = new T.Mesh(new T.CylinderGeometry(.08, .1, .2, 8), skin); neck.position.y = 1.12; body.add(neck); const head = new T.Mesh(new T.SphereGeometry(.24, 18, 14), skin); head.scale.set(.9, 1.05, .95); head.position.y = 1.38; body.add(head);
  for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.045, 8, 6), wE); e.position.set(s * .085, 1.42, .2); body.add(e); const p = new T.Mesh(new T.SphereGeometry(.026, 6, 5), k); p.position.set(s * .085, 1.42, .24); body.add(p);
    const arm = new T.Group(); arm.position.set(s * .33, .95, 0); const a1 = new T.Mesh(new T.CylinderGeometry(.065, .055, .62, 8), skin); a1.position.y = -.31; arm.add(a1); arm.rotation.z = s * .35; body.add(arm); body.userData['arm' + s] = arm; }
  const lip = new T.Mesh(new T.SphereGeometry(.04, 8, 6), new T.MeshStandardMaterial({ color: '#8a3a3a' })); lip.scale.set(1.6, .6, 1); lip.position.set(0, 1.28, .22); body.add(lip);
  // cabelo: casca atrás da cabeça + mechas compridas
  const hc = new T.Mesh(new T.SphereGeometry(.27, 16, 12, 0, Math.PI * 2, 0, Math.PI * .62), hairM); hc.position.y = 1.4; hc.rotation.x = -.25; body.add(hc); const locks = [];
  for (let j = 0; j < 9; j++) { const an = Math.PI * (.55 + j / 8 * .9), L = 1.3 + (j % 3) * .25, pl = new T.Mesh(new T.PlaneGeometry(.16, L, 1, 4), hairM); pl.geometry.translate(0, -L / 2, 0); const hg = new T.Group(); hg.position.set(Math.cos(an) * .2, 1.45, Math.sin(an) * -.2 + -.02); hg.rotation.y = -an + Math.PI / 2; hg.add(pl); body.add(hg); locks.push(hg); }
  const flor = new T.Mesh(new T.ConeGeometry(.1, .14, 6, 1, true), new T.MeshStandardMaterial({ color: '#ff8ac8', emissive: '#ff5aa8', emissiveIntensity: .5, side: T.DoubleSide })); flor.position.set(.2, 1.55, .05); flor.rotation.z = -.8; body.add(flor);
  // cauda em gomos
  const tail = []; let par = body, ty = 0, rr = .27; for (let j = 0; j < 6; j++) { const seg = new T.Group(); seg.position.y = j ? -.38 : -.1; const m = new T.Mesh(new T.CylinderGeometry(rr, rr * .82, .4, 12), tailM); m.position.y = -.2; seg.add(m); par.add(seg); tail.push(seg); par = seg; rr *= .82; }
  const fin = new T.Mesh(new T.ConeGeometry(.42, .5, 3, 1), tailM); fin.scale.set(1, 1, .18); fin.position.y = -.5; fin.rotation.z = Math.PI; par.add(fin);
  const glow = new T.PointLight('#5affd0', 1.4, 12); glow.position.y = 1.2; body.add(glow);
  g.add(body); body.scale.setScalar(1.7); return { g, body, skin, tailM, tail, locks }; }
function noteTex() { return canvasTex(64, 64, (x) => { x.shadowColor = '#ff7ad0'; x.shadowBlur = 14; x.fillStyle = '#ffd8f0'; x.font = 'bold 46px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♪', 32, 34); }); }
function spiralTex() { return canvasTex(128, 128, (x) => { x.translate(64, 64); for (let k = 0; k < 4; k++) { x.rotate(Math.PI / 2); x.beginPath(); for (let a = 0; a < 9; a += .1) { const r = a * 6.5; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.strokeStyle = 'rgba(200,255,240,.55)'; x.lineWidth = 5; x.stroke(); } }); }
function setupPantano(G) { const { C, scene, D } = G;
  [.02, .38, .7].forEach((u, k) => { const p = place(C, u, k ? (k % 2 ? 4 : -4) : 3.5), g = new T.Group(); const st = new T.Mesh(new T.CylinderGeometry(.5, .7, .5, 10), new T.MeshStandardMaterial({ color: '#5a5040', roughness: .9 })); st.position.y = .25; g.add(st);
    const f = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,180,90'), color: '#ffb060', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); f.scale.set(1.8, 2.4, 1); f.position.y = 1.2; g.add(f); const L = new T.PointLight('#ffa050', k === 0 ? 1.6 : .3, 12); L.position.y = 1.4; g.add(L);
    g.position.copy(p); scene.add(g); G.cps.push({ p, g, f, L, on: k === 0, u }); });
  // cristais d'água: um no chão, um no fundo do poço, um no alto da árvore morta, um debaixo da pedra, um no meio das taboas
  const col = '#6affd8', deep = C.lakes[2];
  [[.15, -1, 0], ['fundo'], [.4, 1, 6.5], [.5, -1, 0, 'pedra'], [.64, 1, 0]].forEach((it, k) => { const g = new T.Group(); let p;
    if (it[0] === 'fundo') { const lo = locate(C, new V3(deep.x, 0, deep.z), deep.i0); p = new V3(deep.x, C.groundY(lo.i, lo.d), deep.z); }
    else { const [u, sd, up] = it, i = Math.round(u * (C.N - 1)), s = C.S[i], d = sd * s.w * .55; p = place(C, u, d, up);
      if (up) { const stump = new T.Mesh(new T.CylinderGeometry(.9, 1.3, up + 1, 9), new T.MeshStandardMaterial({ color: '#3e352a', roughness: 1 })); stump.position.y = -(up + 1) / 2 + .4; g.add(stump); const top = new T.Mesh(new T.CylinderGeometry(1.5, 1.2, .3, 10), new T.MeshStandardMaterial({ color: '#4e6a34' })); top.position.y = .1; g.add(top); } }
    const Z = questCrystal(G, g, col, -.15, 2.4, k + 31, '#5a6a68'); const L = new T.PointLight(col, 0, 16); L.position.y = 2; g.add(L); g.position.copy(p); scene.add(g);
    const c = { p: p.clone().setY(p.y + 1.2), g, c: Z.grp, m: Z.m, L, qz: Z, on: false }; if (it[3] === 'pedra') c.lock = boulder(G, p, 2.1); G.qc.push(c); });
  // cerca de juncos com 5 flores-runas
  { const u = .745, i = Math.round(u * (C.N - 1)), s = C.S[i], g = new T.Group(), w = s.w * 2.2, h = 6.5, rm = new T.MeshStandardMaterial({ color: '#6a7a40', roughness: .9 }), bd = new T.MeshStandardMaterial({ color: '#8a7040', roughness: .9 });
    for (let k = 0; k < 40; k++) { const x = (k / 39 - .5) * w, hh = h * (.75 + hsh(k) * .35), st = new T.Mesh(new T.CylinderGeometry(.12, .2, hh, 6), rm); st.position.set(x, hh / 2 - .5, (hsh(k + 3) - .5) * .6); st.rotation.z = (hsh(k + 5) - .5) * .2; g.add(st); }
    for (const y of [1.2, 3.6]) { const tie = new T.Mesh(new T.BoxGeometry(w, .22, .9), bd); tie.position.y = y; g.add(tie); }
    const runes = []; for (let k = 0; k < 5; k++) { const r = new T.Mesh(new T.ConeGeometry(.42, .5, 8, 1, true), new T.MeshBasicMaterial({ color: '#2a3a30', side: T.DoubleSide })); r.rotation.x = Math.PI; r.position.set((k - 2) * 1.6, h - .3, .5); g.add(r); runes.push(r); }
    g.position.copy(place(C, u, 0)); g.lookAt(g.position.clone().add(s.t)); scene.add(g); G.gate = { g, i, runes, open: 0, y0: g.position.y, h: h + .5 }; }
  { const v = makeSapo(), p = place(C, .045, -4.5); v.position.copy(p); v.lookAt(place(C, .03, 0)); scene.add(v); G.npcs.push({ id: 'sapo', n: 'Seu Cururu, o sapo', g: v, p, r: 3.6 }); }
  { const t = makeGarca(), p = place(C, .715, 4.2); t.position.copy(p); t.lookAt(place(C, .7, 0)); scene.add(t); G.npcs.push({ id: 'garca', n: 'Dona Garça', g: t, p, r: 3.6 }); }
  loadKit(G, ['boi', 'coelho', 'passarinho', 'aguia', 'borboleta', 'pisca', 'lua', 'peixe'], K => { kitForest(G, K, true); swimFish(G, K); });
  [.08, .13, .18, .24, .34, .41, .44, .49, .56, .61, .67, .71].forEach((u, k) => spawnShadow(u, (k % 3 - 1) * 3, null, k % 2));
  // a Iara mora na lagoa grande
  { const L = C.lakes[C.lakes.length - 1], ia = makeIara(); ia.g.position.set(L.x, L.y - 3, L.z); ia.g.visible = false; scene.add(ia.g);
    const rocks = [0, 2.1, 4.2].map(an => { const x = L.x + Math.cos(an) * L.r * .55, z = L.z + Math.sin(an) * L.r * .55, lo = locate(C, new V3(x, 0, z), L.i0), gy = C.groundY(lo.i, lo.d), top = L.y + .9, m = new T.Mesh(new T.DodecahedronGeometry(1.6, 1), new T.MeshStandardMaterial({ color: '#4a4a40', roughness: .9, flatShading: true }));
      m.scale.set(1.2, (top - gy) / 1.6 * .62, 1.2); m.position.set(x, gy + (top - gy) * .45, z); scene.add(m); return new V3(x, top, z); });
    const wp = new T.Mesh(new T.CircleGeometry(5, 32), new T.MeshBasicMaterial({ map: spiralTex(), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); wp.rotation.x = -Math.PI / 2; wp.position.set(L.x, L.y + .06, L.z); scene.add(wp);
    G.boss = { ...ia, hp: 40 * D.ehp, max: 40 * D.ehp, st: 'swim', t: 0, swimT: 3, noteT: 1, half: false, li: L.i0, lk: L, rocks, rk: 0, ang: 0, inv: true, wp }; G.notes = []; G.iw = []; }
  loadForestModels(G); }
function iaraTick(dt) { const B = G.boss, P = G.pl, D = G.D, g = B.g, t = G.t, L = B.lk, sp = D.spd * (B.half ? 1.25 : 1), body = B.body; B.t += dt; B.hurt = (B.hurt || 0) - dt;
  B.tail.forEach((s, j) => s.rotation.x = Math.sin(t * 3 - j * .7) * (B.st === 'sing' ? .12 : .35)); B.locks.forEach((h, j) => h.rotation.x = .15 + Math.sin(t * 2 + j) * .12);
  const look = () => { const lk = P.p.clone().sub(g.position); g.rotation.y = lerp(g.rotation.y, Math.atan2(lk.x, lk.z), Math.min(1, dt * 4)); };
  if (B.st === 'swim') { B.inv = true; B.ang += dt * .9 * sp; const tg = new V3(L.x + Math.cos(B.ang) * L.r * .45, L.y - 2.6, L.z + Math.sin(B.ang) * L.r * .45); g.position.lerp(tg, Math.min(1, dt * 2)); g.rotation.y = -B.ang; body.rotation.x = 1.2;
    if (Math.random() < dt * 6) burst(new V3(g.position.x, L.y + .1, g.position.z), '#bff0e8', 3);
    if (B.t > B.swimT) { if (B.half && Math.random() < .45 && !B.pullDone) { B.st = 'pull'; B.t = 0; B.pullDone = true; msg('Redemoinho!', 'Voe para longe do meio da lagoa', 1600); noiseHit(1.5, 300, .35); } else { B.st = 'rise'; B.t = 0; B.rk = (B.rk + 1 + (Math.random() * 2 | 0)) % 3; B.from = g.position.clone(); } } }
  else if (B.st === 'pull') { B.inv = true; const k = Math.min(1, B.t / .6) * (B.t > 3.4 ? Math.max(0, 1 - (B.t - 3.4) * 2) : 1); B.wp.material.opacity = .8 * k; B.wp.rotation.z += dt * 4; B.wp.scale.setScalar(1 + .1 * Math.sin(t * 5));
    const dx = L.x - P.p.x, dz = L.z - P.p.z, d = Math.hypot(dx, dz); if (d < L.r + 5 && P.p.y < L.y + 4.5) { P.v.x += dx / d * 16 * dt * k; P.v.z += dz / d * 16 * dt * k; if (d < 2.6 && P.p.y < L.y + 1.5) hurt(12, new V3(L.x, P.p.y, L.z)); }
    if (B.t > 3.9) { B.st = 'swim'; B.t = 0; B.swimT = 2.5 / sp; B.wp.material.opacity = 0; } }
  else if (B.st === 'rise') { const to = B.rocks[B.rk], k = Math.min(1, B.t / 1.1); g.position.lerpVectors(B.from, to, k); g.position.y = lerp(B.from.y, to.y - .2, k * k); body.rotation.x = lerp(1.2, 0, k); look();
    if (k >= 1) { B.st = 'sing'; B.t = 0; B.inv = false; B.noteT = .4; burst(to.clone().setY(to.y + 1), '#bff0e8', 24); tone(660, 990, .9, .06, 'sine'); } }
  else if (B.st === 'sing') { look(); body.userData['arm1'].rotation.z = .35 + Math.sin(t * 3) * .5; body.userData['arm-1'].rotation.z = -.35 - Math.sin(t * 3 + 1) * .5; B.noteT -= dt;
    if (B.noteT <= 0) { B.noteT = (B.half ? .75 : 1.1) / D.spd; const n = B.half ? 2 : 1; for (let j = 0; j < n; j++) { const s = new T.Sprite(G.noteM || (G.noteM = new T.SpriteMaterial({ map: noteTex(), transparent: true, depthWrite: false }))); s.scale.setScalar(1.1); s.position.copy(g.position).add(new V3(0, 2.6, 0)); G.scene.add(s); G.notes.push({ m: s, v: new V3((Math.random() - .5) * 3, 2, (Math.random() - .5) * 3), t: 0 }); }
      const f = [523, 587, 659, 784, 880][Math.random() * 5 | 0]; tone(f, f * 1.01, .5, .05, 'sine'); }
    if (B.t > (B.half ? 4.2 : 5.2)) { B.st = 'dive'; B.t = 0; } }
  else if (B.st === 'dive') { B.inv = true; const k = Math.min(1, B.t / .6); g.position.y -= dt * 6; body.rotation.x = lerp(0, 1.2, k);
    if (B.t > .6 && !B.waved) { B.waved = true; noiseHit(.8, 700, .35); burst(g.position.clone().setY(L.y + .3), '#cfeeff', 30); const ring = new T.Mesh(new T.TorusGeometry(1, .28, 6, 48), new T.MeshBasicMaterial({ color: '#bff0ff', transparent: true, opacity: .8, blending: T.AdditiveBlending })); ring.rotation.x = Math.PI / 2; ring.position.set(g.position.x, L.y + .25, g.position.z); G.scene.add(ring); G.iw.push({ m: ring, r: 1, hit: false }); }
    if (B.t > 1.1) { B.st = 'swim'; B.t = 0; B.waved = false; B.swimT = (2.6 + Math.random() * 1.5) / sp; } }
  // ondas da Iara: pegam quem está perto da água
  G.iw = G.iw.filter(w => { w.r += 11 * dt; w.m.scale.set(w.r, w.r, 1); w.m.material.opacity = Math.max(0, .8 - w.r / 20); const d = Math.hypot(P.p.x - w.m.position.x, P.p.z - w.m.position.z); if (!w.hit && Math.abs(d - w.r) < 1.2 && P.p.y < L.y + 2.3) { w.hit = true; hurt(18, w.m.position); } if (w.r > 20) { G.scene.remove(w.m); return false; } return true; });
  // notas do canto: perseguem e embaralham os controles
  G.notes = G.notes.filter(n => { n.t += dt; const want = P.p.clone().sub(n.m.position).normalize().multiplyScalar(5 * D.spd); n.v.lerp(want, Math.min(1, dt * 1.1)); n.m.position.addScaledVector(n.v, dt); n.m.material.rotation = Math.sin(n.t * 5) * .3;
    if (n.m.position.distanceTo(P.p) < 1.1) { G.scene.remove(n.m); P.charm = 3.5; hurt(6, n.m.position); msg('Encantado pelo canto!', 'Os controles ficaram trocados por um tempo', 1600); return false; } if (n.t > 6) { burst(n.m.position, '#ffb0e0', 8); G.scene.remove(n.m); return false; } return true; });
  if (B.st !== 'swim' && B.st !== 'pull') { B.pullDone = B.pullDone && B.st !== 'sing' ? B.pullDone : false; }
  const fk = B.hurt > 0 ? .8 : 0; B.skin.emissive.setRGB(fk, fk, fk); G.ui.querySelector('.boss .bar i').style.width = Math.max(0, B.hp / B.max * 100) + '%'; }
function iaraHit(P, R) { let n = 0; G.notes = (G.notes || []).filter(x => { if (x.m.position.distanceTo(P.p) < R) { burst(x.m.position, '#ffd0f0', 12); G.scene.remove(x.m); n++; return false; } return true; }); if (n) tone(900, 1500, .2, .08, 'triangle');
  const B = G.boss; if (B.inv && B.st !== 'pull' && B.g.position.distanceTo(P.p) < R + 4) msg('Ela está debaixo d\'água!', 'Espere ela subir na pedra para cantar', 1200); }
function iaraReset(dead) { (G.notes || []).forEach(n => G.scene.remove(n.m)); G.notes = []; (G.iw || []).forEach(w => G.scene.remove(w.m)); G.iw = []; const B = G.boss; if (!B) return; B.wp.material.opacity = 0; if (!dead) { B.st = 'swim'; B.t = 0; B.inv = true; B.g.position.set(B.lk.x, B.lk.y - 3, B.lk.z); } }
function pantanoTick(dt) { const t = G.t; (G.wisps || []).forEach((w, k) => { w.a += dt * (.25 + k % 3 * .1); w.s.position.set(w.l.x + Math.cos(w.a) * w.l.r * .6, w.l.y + w.h + Math.sin(t * 1.3 + k) * .3, w.l.z + Math.sin(w.a * 1.3) * w.l.r * .6); w.s.material.opacity = .6 + .4 * Math.sin(t * 3 + k); }); }

/* ================= região 5: o Vulcão do Boitatá ================= */
function buildVulcao(q) {
  const N = 560, pts = [];
  for (let i = 0; i <= 12; i++) pts.push(new V3(Math.sin(i * .6) * 18 + Math.sin(i * 1.7) * 5, i * 1.6 + Math.sin(i * .9) * 1.4, -i * 27));
  const curve = new T.CatmullRomCurve3(pts, false, 'catmullrom', .5), S = [];
  for (let i = 0; i < N; i++) { const u = i / (N - 1), p = curve.getPointAt(u), t = curve.getTangentAt(u), r = new V3().crossVectors(new V3(t.x, 0, t.z).normalize(), new V3(0, 1, 0)).normalize();
    const arena = Math.exp(-Math.pow((u - .86) / .06, 2)), start = Math.exp(-Math.pow(u / .04, 2));
    const w = 10 + 2 * Math.sin(u * 21) + 1 * Math.sin(u * 47) + arena * 16 + start * 3;
    S.push({ u, p, t, r, w, H: 40, yb: p.y - 3, arena }); }
  const LV = mkLakes(S, N, [[.21, -.6, 3.6, 1.6], [.21, 0, 3.8, 1.6], [.21, .6, 3.6, 1.6], [.47, -.55, 3.4, 1.5], [.47, 0, 3.6, 1.5], [.47, .55, 3.4, 1.5], [.33, .8, 4, 1.3], [.58, -.8, 4, 1.3], [.8, -1.05, 5, 1.5], [.92, 1.05, 5, 1.5]]);
  const groundY = (i, d) => { const s = S[clamp(i | 0, 0, N - 1)]; return -lakeDep(LV, i, d) + s.yb + .6 * noise(i * .09, d * .3) + .3 * noise(i * .4, d) + Math.max(0, Math.abs(d) - (s.w - 2)) * .6; };
  const ceilY = (i, d) => groundY(i, d) + 30;
  const K = 34, R = Math.floor(N / 2), pos = new Float32Array(R * K * 3), col = new Float32Array(R * K * 3), uv = new Float32Array(R * K * 2), idx = [];
  const cBas = new T.Color('#2c2826'), cAsh = new T.Color('#5c5550'), cRed = new T.Color('#4e2a1e'), cHot = new T.Color('#c0501a'), tmp = new T.Color();
  for (let j = 0; j < R; j++) { const i = Math.min(N - 1, j * 2), s = S[i], ext = s.w + 18;
    for (let k = 0; k < K; k++) { const d = lerp(ext, -ext, k / (K - 1)), y = groundY(i, d), a = Math.abs(d) / s.w, hot = clamp(lakeDep(LV, i, d) * 2.2, 0, 1);
      const trail = clamp(1 - Math.abs(d + Math.sin(i * .05) * 1.4) / 3, 0, 1); tmp.copy(cBas).lerp(cRed, clamp(noise(i * .15, d * .2) * 1.4 - .2, 0, 1)).lerp(cAsh, trail * .55 + clamp((a - 1.1) * .4, 0, .5)).lerp(cHot, hot * .8);
      const P = s.p.clone().addScaledVector(s.r, d), o = (j * K + k) * 3; pos[o] = P.x; pos[o + 1] = y; pos[o + 2] = P.z; col[o] = tmp.r; col[o + 1] = tmp.g; col[o + 2] = tmp.b; uv[(j * K + k) * 2] = d / 5; uv[(j * K + k) * 2 + 1] = i * .11; }
    if (j < R - 1) for (let k = 0; k < K - 1; k++) { const a = j * K + k, b = a + 1, c2 = a + K, d2 = b + K; idx.push(a, c2, b, b, c2, d2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0, side: T.DoubleSide, color: '#b8b0a8' });
  new T.TextureLoader().load('arte/texturas/vulcao/rocks_ground_02_col_1k.jpg', tx => { tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.encoding = T.sRGBEncoding; tx.anisotropy = 4; mat.map = tx; mat.needsUpdate = true; }, undefined, () => { });
  const mesh = new T.Mesh(g, mat); mesh.receiveShadow = q !== 'low';
  const C = { S, N, curve, groundY, ceilY, mesh, open: true, lakes: [] }; C.lavas = LV.map(l => { const s = S[l.i0], p = s.p.clone().addScaledVector(s.r, l.d0); return { x: p.x, z: p.z, r: l.R * .92, y: groundY(l.i0, l.d0) + l.dep - .55, i0: l.i0, R: l.R }; }); return C; }
function lavaMat() { return new T.ShaderMaterial({ uniforms: { t: { value: 0 }, hot: { value: new T.Color('#ffb030') }, mid: { value: new T.Color('#ff3a08') }, crust: { value: new T.Color('#1a0806') } },
  vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: 'uniform float t;uniform vec3 hot,mid,crust;varying vec3 vW;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p*=2.07;a*=.5;}return s;}' +
    'void main(){vec2 p=vW.xz*.32;float w=fb(p*1.6-vec2(t*.05,t*.03));float c=fb(p+vec2(t*.04,-t*.025)+w*1.3);float k=smoothstep(.45,.62,c);vec3 col=mix(mix(hot*2.6,mid*1.6,smoothstep(.25,.45,c)),crust,k);col+=hot*pow(1.-k,6.)*.6*(.7+.3*sin(t*2.+c*9.));gl_FragColor=linearToOutputTexel(vec4(col,1.));}' }); }
function basaltGeo() { const g = new T.CylinderGeometry(1, 1, 1, 6); g.translate(0, .5, 0); return g; }
function burntTreeGeo(seed) { let a = seed * 77 + 5; const r = () => (a = (a * 16807) % 2147483647) / 2147483647, parts = []; let q = new V3(0, -.3, 0), rad = .32; for (let k = 0; k < 3; k++) { const n = q.clone().add(new V3((r() - .5) * .6, 1.8 + r() * .8, (r() - .5) * .6)); parts.push(cylB(q, n, rad, rad * .7, 6)); rad *= .7; q = n; }
  for (let k = 0; k < 5; k++) { const an = r() * 6.28, f = new V3(0, 1.6 + r() * 3, 0), to = f.clone().add(new V3(Math.cos(an) * (1 + r() * 1.4), .6 + r() * 1.2, Math.sin(an) * (1 + r() * 1.4))); parts.push(cylB(f, to, .1, .03, 4)); }
  return mergeG(parts); }
function decorateVulcao(G) { const { C, scene, q } = G, lite = q === 'low', m4 = new T.Matrix4(), qt = new T.Quaternion(), sc = new V3(); let a = 33; const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647, col = new T.Color();
  const inLava = (P, m) => C.lavas.some(l => Math.hypot(P.x - l.x, P.z - l.z) < l.r + (m || 0)); G.cols = G.cols || [];
  // rios e poças de lava
  G.lavaM = lavaMat(); C.lavas.forEach(l => { const m = new T.Mesh(new T.CircleGeometry(l.R * 1.02, 36), G.lavaM); m.rotation.x = -Math.PI / 2; m.position.set(l.x, l.y, l.z); scene.add(m); });
  C.lavas.forEach((l, k) => { if (lite ? k % 4 : k % 2) return; const L = new T.PointLight('#ff6a20', 2.2, 18, 1.6); L.position.set(l.x, l.y + 1.5, l.z); scene.add(L); (G.lavaL = G.lavaL || []).push(L); });
  // colunas de basalto (prismas de 6 lados, como na vida real)
  const bg = basaltGeo(), bm = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .88, flatShading: true }), nb = lite ? 140 : 320, bi = new T.InstancedMesh(bg, bm, nb); let n = 0;
  for (let c = 0; n < nb && c < 400; c++) { const u = .02 + rnd() * .96, i = Math.round(u * (C.N - 1)), s = C.S[i], side = rnd() < .5 ? -1 : 1, d0 = side * s.w * (.75 + rnd() * .6), P0 = s.p.clone().addScaledVector(s.r, d0); if (inLava(P0, 2) || Math.abs(u - .745) < .02) continue; const H = 2 + rnd() * 6 * (Math.abs(d0) / s.w);
    for (let k = 0; k < 7 && n < nb; k++) { const an = k / 6 * 6.28, rr = k ? 1.25 : 0, P = P0.clone().add(new V3(Math.cos(an) * rr, 0, Math.sin(an) * rr)), lo = locate(C, P, i); P.y = C.groundY(lo.i, lo.d) - .3; const h = H * (.6 + rnd() * .6), z = .62 + rnd() * .1;
      qt.setFromEuler(new T.Euler((rnd() - .5) * .06, rnd() * .3, (rnd() - .5) * .06)); m4.compose(P, qt, sc.set(z, h, z)); bi.setMatrixAt(n, m4); bi.setColorAt(n, col.setHSL(.05, .08 + rnd() * .06, .1 + rnd() * .06)); n++; }
    if (Math.abs(d0) < s.w * 1.05) G.cols.push({ x: P0.x, z: P0.z, r: 2, top: C.groundY(i, d0) + H }); }
  bi.count = n; bi.castShadow = bi.receiveShadow = !lite; scene.add(bi);
  // árvores queimadas
  const tv = [0, 1, 2].map(k => burntTreeGeo(k + 2)), tm = new T.MeshStandardMaterial({ color: '#1c1816', roughness: 1 }), per = lite ? 5 : 11;
  tv.forEach(geo => { const im = new T.InstancedMesh(geo, tm, per); let c = 0; for (let k = 0; k < per * 4 && c < per; k++) { const u = .02 + rnd() * .8, i = Math.round(u * (C.N - 1)), s = C.S[i], d = (rnd() < .5 ? -1 : 1) * s.w * (.6 + rnd() * .5), P = s.p.clone().addScaledVector(s.r, d); if (inLava(P, 2)) continue; P.y = C.groundY(i, d);
    qt.setFromEuler(new T.Euler((rnd() - .5) * .2, rnd() * 6.3, (rnd() - .5) * .2)); const z = .8 + rnd() * .6; m4.compose(P, qt, sc.set(z, z, z)); im.setMatrixAt(c++, m4); } im.count = c; im.castShadow = !lite; scene.add(im); });
  // obsidiana (vidro vulcânico) perto da lava
  { const og = quartz(41, 4, '#5a4a48').geo, om = crysMat(G, '#ff4a10', .92, .12); om.color.set('#2a2020'); const no = lite ? 40 : 90, oi = new T.InstancedMesh(og, om, no); let c = 0;
    for (let k = 0; k < no * 3 && c < no; k++) { const l = C.lavas[k % C.lavas.length], an = rnd() * 6.28, rr = l.R * (1 + rnd() * .5), P = new V3(l.x + Math.cos(an) * rr, 0, l.z + Math.sin(an) * rr), lo = locate(C, P, l.i0); if (Math.abs(lo.d) < 1.5) continue; P.y = C.groundY(lo.i, lo.d) - .1;
      qt.setFromEuler(new T.Euler((rnd() - .5) * .8, rnd() * 6.3, (rnd() - .5) * .8)); const z = .6 + rnd() * 1.4; m4.compose(P, qt, sc.set(z, z * (1 + rnd()), z)); oi.setMatrixAt(c++, m4); } oi.count = c; scene.add(oi); G.crys.push(om); }
  // vulcão ao fundo, soltando fumaça
  { const e = C.S[C.N - 1], far = e.p.clone().addScaledVector(new V3(e.t.x, 0, e.t.z).normalize(), 330); far.y = e.p.y - 40; const vm = new T.MeshBasicMaterial({ color: '#3a2420', fog: false }), cone = new T.Mesh(new T.CylinderGeometry(26, 130, 110, 28, 4, true), vm); cone.position.copy(far).setY(far.y + 55); scene.add(cone);
    const gl = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,120,40'), color: '#ff6a20', transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending, opacity: .9 })); gl.scale.set(90, 50, 1); gl.position.copy(far).setY(far.y + 112); scene.add(gl); G.crater = gl;
    G.plume = []; const pm = new T.SpriteMaterial({ map: glowTex('90,80,80'), color: '#3a3030', transparent: true, depthWrite: false, fog: false, opacity: .75 }); for (let k = 0; k < (lite ? 6 : 14); k++) { const s = new T.Sprite(pm); scene.add(s); G.plume.push({ s, o: far.clone().setY(far.y + 115), k: k / (lite ? 6 : 14) }); } }
  // brasas subindo e cinza caindo perto do Lume
  const mkP = (n, c, sz, add) => { const g = new T.BufferGeometry(), p = new Float32Array(n * 3); for (let k = 0; k < n; k++) { p[k * 3] = (rnd() - .5) * 50; p[k * 3 + 1] = rnd() * 22; p[k * 3 + 2] = (rnd() - .5) * 50; } g.setAttribute('position', new T.BufferAttribute(p, 3));
    const m = new T.Points(g, new T.PointsMaterial({ size: sz, map: glowTex(add ? '255,150,60' : '170,165,160'), color: c, transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, opacity: add ? 1 : .7 })); m.frustumCulled = false; scene.add(m); return m; };
  G.embers = mkP(lite ? 120 : 320, '#ffa050', .28, true); G.ash = mkP(lite ? 160 : 420, '#a8a29c', .16, false);
  mistInit(G, lite ? 8 : 18, '#5a4a46', lite ? .12 : .16, 2);
  const eu = .985, ep = place(C, eu, 0, 3), es = C.S[Math.round(eu * (C.N - 1))], ex = new T.Mesh(new T.CircleGeometry(7, 32), new T.MeshBasicMaterial({ color: '#fff6d8', transparent: true, opacity: 0 })); ex.position.copy(ep); ex.lookAt(ep.clone().sub(es.t)); scene.add(ex); G.exit = { m: ex, p: ep, open: false }; }
function makeTeiu() { const g = new T.Group(), dk = new T.MeshStandardMaterial({ color: '#1e1e1c', roughness: .6 }), lt = new T.MeshStandardMaterial({ color: '#e8e4d0', roughness: .7 }), k = new T.MeshBasicMaterial({ color: '#111' }), y = new T.MeshStandardMaterial({ color: '#d0a040' });
  for (let j = 0; j < 7; j++) { const s = new T.Mesh(new T.SphereGeometry(.42 - Math.abs(j - 2) * .03, 12, 10), j % 2 ? lt : dk); s.scale.set(1, .7, .9); s.position.set(0, .45, .9 - j * .42); g.add(s); }
  const tail = new T.Mesh(new T.ConeGeometry(.24, 2.4, 10), dk); tail.rotation.x = -Math.PI / 2; tail.position.set(0, .4, -2.8); g.add(tail); const h = new T.Mesh(new T.SphereGeometry(.34, 12, 10), dk); h.scale.set(.9, .7, 1.4); h.position.set(0, .6, 1.5); g.add(h);
  for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.07, 8, 6), y); e.position.set(s * .2, .74, 1.7); g.add(e); const p = new T.Mesh(new T.SphereGeometry(.035, 6, 5), k); p.position.set(s * .22, .76, 1.75); g.add(p); for (const z of [.7, -1.1]) { const l = new T.Mesh(new T.CylinderGeometry(.09, .07, .6, 6), dk); l.position.set(s * .45, .25, z); l.rotation.z = s * .9; g.add(l); } }
  const tg = new T.Mesh(new T.ConeGeometry(.04, .4, 4), new T.MeshStandardMaterial({ color: '#c03050' })); tg.rotation.x = Math.PI / 2; tg.position.set(0, .52, 2.05); g.add(tg); g.userData.tongue = tg; return g; }
function makeCoruja() { const g = new T.Group(), br = new T.MeshStandardMaterial({ color: '#8a6a48', roughness: .85 }), wh = new T.MeshStandardMaterial({ color: '#efe4cc', roughness: .8 }), y = new T.MeshStandardMaterial({ color: '#ffd030', emissive: '#a07000', emissiveIntensity: .3 }), k = new T.MeshBasicMaterial({ color: '#111' }), lg = new T.MeshStandardMaterial({ color: '#b8a070' });
  const b = new T.Mesh(new T.SphereGeometry(.55, 16, 12), br); b.scale.set(.9, 1.15, .85); b.position.y = 1.45; g.add(b); const be = new T.Mesh(new T.SphereGeometry(.45, 14, 10), wh); be.scale.set(.8, 1, .5); be.position.set(0, 1.35, .3); g.add(be); const h = new T.Mesh(new T.SphereGeometry(.42, 16, 12), br); h.position.y = 2.25; g.add(h);
  for (const s of [-1, 1]) { const f = new T.Mesh(new T.CircleGeometry(.2, 16), wh); f.position.set(s * .17, 2.3, .38); g.add(f); const e = new T.Mesh(new T.SphereGeometry(.12, 12, 10), y); e.position.set(s * .17, 2.3, .4); g.add(e); const p = new T.Mesh(new T.SphereGeometry(.065, 8, 6), k); p.position.set(s * .17, 2.3, .5); g.add(p);
    const l = new T.Mesh(new T.CylinderGeometry(.04, .04, .9, 5), lg); l.position.set(s * .15, .5, 0); g.add(l); const w = new T.Mesh(new T.SphereGeometry(.4, 10, 8), br); w.scale.set(.3, .9, .8); w.position.set(s * .5, 1.45, -.05); g.add(w); }
  const bk = new T.Mesh(new T.ConeGeometry(.06, .16, 6), new T.MeshStandardMaterial({ color: '#d0b070' })); bk.rotation.x = Math.PI / 2 + .4; bk.position.set(0, 2.18, .45); g.add(bk); return g; }
// o Boitatá: cobra de fogo com olhos enormes
function makeBoitata(n) { const g = new T.Group(), skin = new T.MeshStandardMaterial({ color: '#3a0c02', emissive: '#ff4a08', emissiveIntensity: 1.1, roughness: .55, flatShading: true }), scM = new T.MeshStandardMaterial({ color: '#1e0600', emissive: '#ff7018', emissiveIntensity: .8, roughness: .5, flatShading: true }), eyeM = new T.MeshBasicMaterial({ color: '#fff4c0' }), k = new T.MeshBasicMaterial({ color: '#2a0800' });
  const head = new T.Mesh(new T.IcosahedronGeometry(1, 2), skin); head.scale.set(1.15, .72, 1.7); g.add(head); const jaw = new T.Mesh(new T.IcosahedronGeometry(.8, 1), scM); jaw.scale.set(1.05, .35, 1.4); jaw.position.set(0, -.42, .35); g.add(jaw);
  const eyes = []; for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.4, 16, 12), eyeM); e.position.set(s * .62, .34, .85); g.add(e); const p = new T.Mesh(new T.SphereGeometry(.13, 8, 6), k); p.scale.set(.5, 1.4, .5); p.position.set(s * .7, .36, 1.2); g.add(p); const gl = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,230,150'), color: '#ffe8a0', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); gl.scale.setScalar(2.2); gl.position.copy(e.position); g.add(gl); eyes.push(gl); }
  for (let j = 0; j < 6; j++) { const c = new T.Mesh(new T.ConeGeometry(.16, .7, 5), scM); c.position.set(0, .7, .6 - j * .4); c.rotation.x = -.5; g.add(c); }
  const fm = new T.SpriteMaterial({ map: glowTex('255,140,40'), color: '#ff8a30', transparent: true, depthWrite: false, blending: T.AdditiveBlending }), flames = [];
  for (let j = 0; j < 4; j++) { const f = new T.Sprite(fm); f.position.set((hsh(j) - .5) * 1.2, .9, -.6 + j * .4); f.scale.set(1.2, 2, 1); g.add(f); flames.push(f); }
  const L = new T.PointLight('#ff7a20', 3, 22, 1.5); L.position.y = 1; g.add(L);
  const segs = [], sg = new T.IcosahedronGeometry(1, 1); for (let j = 0; j < n; j++) { const r = .95 * (1 - j / n * .7), m = new T.Mesh(sg, scM); m.scale.setScalar(r); m.visible = false; const s = { m, r }; if (j % 2 === 0) { const f = new T.Sprite(fm); f.scale.set(r * 2, r * 3, 1); f.position.y = .7; m.add(f); s.f = f; } segs.push(s); }
  return { g, body: head, skin, scM, eyes, flames, segs, L }; }
function setupVulcao(G) { const { C, scene, D } = G;
  [.02, .4, .7].forEach((u, k) => { const p = place(C, u, k ? (k % 2 ? 4 : -4) : 3.5), g = new T.Group(); const st = new T.Mesh(new T.CylinderGeometry(.5, .7, .5, 10), new T.MeshStandardMaterial({ color: '#3a3230', roughness: .9 })); st.position.y = .25; g.add(st);
    const f = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,180,90'), color: '#ffb060', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); f.scale.set(1.8, 2.4, 1); f.position.y = 1.2; g.add(f); const L = new T.PointLight('#ffa050', k === 0 ? 1.6 : .3, 12); L.position.y = 1.4; g.add(L);
    g.position.copy(p); scene.add(g); G.cps.push({ p, g, f, L, on: k === 0, u }); });
  // gêiseres de vapor: jogam o Lume para cima
  G.vents = []; const stM = new T.SpriteMaterial({ map: glowTex('235,235,235'), color: '#e8e4e0', transparent: true, depthWrite: false, opacity: .5 });
  [[.29, -.45], [.36, .2], [.55, .35], [.66, -.5]].forEach(([u, sd], k) => { const i = Math.round(u * (C.N - 1)), s = C.S[i], d = sd * s.w, p = place(C, u, d); p.y = C.groundY(i, d); const ring = new T.Mesh(new T.TorusGeometry(1.1, .35, 6, 16), new T.MeshStandardMaterial({ color: '#6a5a48', roughness: 1 })); ring.rotation.x = Math.PI / 2; ring.position.copy(p).setY(p.y + .1); scene.add(ring);
    const hole = new T.Mesh(new T.CircleGeometry(.8, 16), new T.MeshBasicMaterial({ color: '#ffb070' })); hole.rotation.x = -Math.PI / 2; hole.position.copy(p).setY(p.y + .12); scene.add(hole); const puffs = []; for (let j = 0; j < (G.q === 'low' ? 6 : 12); j++) { const sp = new T.Sprite(stM.clone()); scene.add(sp); puffs.push({ s: sp, k: j / 12 }); }
    G.vents.push({ p, ph: k * 1.3, puffs, on: false }); });
  // cristais de obsidiana
  const col = '#ff9a40', lv = C.lavas[1];
  [[.12, -1, 0], ['lava'], [.36, 1, 12], [.52, -1, 0, 'pedra'], [.64, 1, 0]].forEach((it, k) => { const g = new T.Group(); let p;
    if (it[0] === 'lava') { p = new V3(lv.x, lv.y + 3.4, lv.z); const rk = new T.Mesh(new T.DodecahedronGeometry(1.8, 1), new T.MeshStandardMaterial({ color: '#2a2422', roughness: .9, flatShading: true })); rk.scale.set(1.2, .5, 1.2); rk.position.y = -.5; g.add(rk); }
    else { const [u, sd, up] = it, i = Math.round(u * (C.N - 1)), s = C.S[i], d = sd * s.w * .55; p = place(C, u, d, up);
      if (up) { const colm = new T.Mesh(basaltGeo(), new T.MeshStandardMaterial({ color: '#2e2826', roughness: .9, flatShading: true })); colm.scale.set(1.7, up + 1, 1.7); colm.position.y = -up - .7; g.add(colm); G.cols.push({ x: p.x, z: p.z, r: 1.6, top: p.y + .2 }); } }
    const Z = questCrystal(G, g, col, -.15, 2.4, k + 51, '#3a2c2a'); const L = new T.PointLight(col, 0, 16); L.position.y = 2; g.add(L); g.position.copy(p); scene.add(g);
    const c = { p: p.clone().setY(p.y + 1.2), g, c: Z.grp, m: Z.m, L, qz: Z, on: false }; if (it[3] === 'pedra') c.lock = boulder(G, p, 2.1); G.qc.push(c); });
  // portão de basalto
  { const u = .745, i = Math.round(u * (C.N - 1)), s = C.S[i], g = new T.Group(), w = s.w * 2.2, h = 9; for (let k = 0; k < 16; k++) { const c = new T.Mesh(basaltGeo(), new T.MeshStandardMaterial({ color: '#2a2422', roughness: .9, flatShading: true })); c.scale.set(w / 26, h * (.85 + hsh(k) * .3), w / 26); c.position.set((k / 15 - .5) * w, -1, 0); g.add(c); }
    const runes = []; for (let k = 0; k < 5; k++) { const r = new T.Mesh(new T.RingGeometry(.35, .55, 6), new T.MeshBasicMaterial({ color: '#3a1a10', side: T.DoubleSide })); r.position.set((k - 2) * 1.5, 4, w / 26 + .1); g.add(r); runes.push(r); }
    g.position.copy(place(C, u, 0)); g.lookAt(g.position.clone().add(new V3(s.t.x, 0, s.t.z))); scene.add(g); G.gate = { g, i, runes, open: 0, y0: g.position.y, h: h + 1 }; }
  { const v = makeTeiu(), p = place(C, .045, -4.5); v.position.copy(p); v.lookAt(place(C, .03, 0).setY(p.y)); scene.add(v); G.npcs.push({ id: 'teiu', n: 'Teiú', g: v, p, r: 3.8 }); }
  { const t = makeCoruja(), p = place(C, .715, 4.2); t.position.copy(p); t.lookAt(place(C, .7, 0).setY(p.y)); scene.add(t); G.npcs.push({ id: 'coru', n: 'Dona Coruja', g: t, p, r: 3.6 }); }
  loadKit(G, ['aguia', 'lua', 'pisca'], K => { kitForest(G, K, true); });
  [.08, .15, .25, .3, .38, .43, .5, .56, .6, .65, .68, .72].forEach((u, k) => spawnShadow(u, (k % 3 - 1) * 3));
  { const n = G.q === 'low' ? 14 : 22, bt = makeBoitata(n), ctr = place(C, .87, 0); bt.g.position.copy(ctr).setY(ctr.y + 1.4); bt.g.visible = false; scene.add(bt.g); bt.segs.forEach(s => scene.add(s.m));
    const mk = new T.Mesh(new T.RingGeometry(.6, 2.4, 24), new T.MeshBasicMaterial({ color: '#ff6a20', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); mk.rotation.x = -Math.PI / 2; scene.add(mk);
    G.boss = { ...bt, hp: 46 * D.ehp, max: 46 * D.ehp, st: 'circle', t: 0, chargeT: 4, spitT: 2.5, burT: 6, half: false, li: Math.round(.87 * (C.N - 1)), ang: 0, R: 10, ctr, trail: [], mk }; G.fires = []; }
  loadModels(G, true); }
function boitataTrail(B, reset) { const g = B.g.position; if (reset || !B.trail.length) { B.trail = []; for (let j = B.segs.length * 3 + 2; j >= 0; j--) B.trail.push(g.clone().add(new V3(0, -j * .25, 0))); return; } if (B.trail[B.trail.length - 1].distanceTo(g) > .3) { B.trail.push(g.clone()); if (B.trail.length > B.segs.length * 3 + 6) B.trail.shift(); } }
function boitataTick(dt) { const B = G.boss, P = G.pl, C = G.C, D = G.D, g = B.g, t = G.t, sp = D.spd * (B.half ? 1.25 : 1); B.t += dt; B.hurt = (B.hurt || 0) - dt; B.chargeT -= dt; B.spitT -= dt; B.burT -= dt;
  const lo = confine(C, g.position, 2, B.li); B.li = lo.i; const gy = C.groundY(lo.i, lo.d), face = v => { if (v.lengthSq() > .001) g.rotation.y = lerp(g.rotation.y, g.rotation.y + Math.atan2(Math.sin(Math.atan2(v.x, v.z) - g.rotation.y), Math.cos(Math.atan2(v.x, v.z) - g.rotation.y)), Math.min(1, dt * 6)); };
  let eyeK = 1; if (!B.trail.length) boitataTrail(B, true);
  if (B.st === 'circle') { B.inv = false; B.ang += dt * .55 * sp; const tg = B.ctr.clone().add(new V3(Math.cos(B.ang) * B.R + Math.sin(t * 1.3) * 2, 0, Math.sin(B.ang) * B.R)), dir = tg.sub(g.position).setY(0), l = dir.length(); if (l > .1) { dir.normalize(); g.position.addScaledVector(dir, Math.min(l, 9 * sp * dt)); face(dir); }
    g.position.y = lerp(g.position.y, gy + 1.4 + Math.sin(t * 3) * .3, Math.min(1, dt * 4));
    if (B.chargeT <= 0) { B.st = 'aim'; B.t = 0; tone(140, 60, .9, .12, 'sawtooth'); msg('Os olhos do Boitatá brilharam!', 'Saia da frente dele!', 1300); }
    else if (B.spitT <= 0) { B.spitT = (B.half ? 2.6 : 3.6) / D.spd; const n = B.half ? 5 : 3, d0 = P.p.clone().sub(g.position).setY(0).normalize(); for (let j = 0; j < n; j++) { const m = new T.Mesh(new T.SphereGeometry(.45, 10, 8), new T.MeshBasicMaterial({ color: '#ffb040' })), f = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,140,40'), color: '#ff7a20', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); f.scale.setScalar(2.2); m.add(f); m.position.copy(g.position);
        const v = d0.clone().applyAxisAngle(new V3(0, 1, 0), (j - (n - 1) / 2) * .35).multiplyScalar(11 * D.spd); v.y = (P.p.y - g.position.y) * .4; G.scene.add(m); G.shots.push({ m, v, t: 0 }); } noiseHit(.4, 500, .3); }
    else if (B.half && B.burT <= 0) { B.st = 'burrow'; B.t = 0; msg('O Boitatá mergulhou na terra!', 'Voe!', 1400); } }
  else if (B.st === 'aim') { eyeK = 2.2; const d = P.p.clone().sub(g.position).setY(0); face(d); g.position.y = lerp(g.position.y, gy + 3.6, Math.min(1, dt * 4)); if (B.t > 1 / D.spd) { B.st = 'charge'; B.t = 0; B.dir = d.normalize(); noiseHit(.7, 380, .45); B.fT = 0; } }
  else if (B.st === 'charge') { eyeK = 1.8; g.position.addScaledVector(B.dir, 22 * sp * dt); g.position.y = lerp(g.position.y, gy + 1.2, Math.min(1, dt * 6)); B.fT -= dt;
    if (B.fT <= 0) { B.fT = .07; const f = new T.Sprite(G.fireM || (G.fireM = new T.SpriteMaterial({ map: glowTex('255,140,40'), color: '#ff7020', transparent: true, depthWrite: false, blending: T.AdditiveBlending }))); f.position.set(g.position.x, gy + .8, g.position.z); f.scale.set(1.6, 2.4, 1); G.scene.add(f); G.fires.push({ m: f, p: f.position.clone().setY(gy), t: 0 }); }
    if (B.t > 1.1 || g.position.distanceTo(B.ctr) > B.R + 9) { B.st = 'daze'; B.t = 0; sBoom(); G.shake = .45; vib(80); burst(g.position, '#ffb060', 30); } }
  else if (B.st === 'daze') { eyeK = .35; g.position.y = lerp(g.position.y, gy + .7, Math.min(1, dt * 5)); g.rotation.z = Math.sin(t * 8) * .15; if (B.t > 1.9) { g.rotation.z = 0; B.st = 'circle'; B.t = 0; B.chargeT = (5 + Math.random() * 2) / D.spd; } }
  else if (B.st === 'burrow') { B.inv = B.t > .4; g.position.y -= dt * 8; if (B.t > .9) { B.st = 'under'; B.t = 0; B.mk.position.set(P.p.x, gy + .08, P.p.z); B.segs.forEach(s => s.m.visible = false); g.visible = false; } }
  else if (B.st === 'under') { B.inv = true; const lp = locate(C, P.p, P.li); B.mk.position.lerp(new V3(P.p.x, C.groundY(lp.i, lp.d) + .1, P.p.z), Math.min(1, dt * 2.2)); B.mk.material.opacity = .5 + .4 * Math.sin(t * 14); B.mk.rotation.z += dt * 3; G.shake = Math.max(G.shake || 0, .06);
    if (B.t > 1.6 / D.spd) { B.st = 'erupt'; B.t = 0; g.visible = true; g.position.copy(B.mk.position).setY(B.mk.position.y - 2); boitataTrail(B, true); B.mk.material.opacity = 0; sBoom(); G.shake = .6; vib(120); burst(B.mk.position, '#ff8a30', 60);
      const ring = new T.Mesh(new T.TorusGeometry(1, .3, 6, 40), new T.MeshBasicMaterial({ color: '#ff8030', transparent: true, opacity: .85, blending: T.AdditiveBlending })); ring.rotation.x = Math.PI / 2; ring.position.copy(B.mk.position).setY(B.mk.position.y + .3); G.scene.add(ring); G.waves = G.waves || []; G.waves.push({ m: ring, r: 1, c: ring.position.clone(), hit: false });
      if (Math.hypot(P.p.x - B.mk.position.x, P.p.z - B.mk.position.z) < 2.6 && P.p.y - B.mk.position.y < 3) hurt(20, B.mk.position); } }
  else if (B.st === 'erupt') { B.inv = false; g.position.y = lerp(g.position.y, gy + 4, Math.min(1, dt * 7)); if (B.t > .9) { B.st = 'circle'; B.t = 0; B.burT = (10 + Math.random() * 3) / D.spd; } }
  // corpo segue a cabeça
  boitataTrail(B); const show = B.st !== 'under'; B.segs.forEach((s, j) => { const k = Math.max(0, B.trail.length - 1 - (j + 1) * 3), p = B.trail[k]; s.m.visible = show; s.m.position.copy(p); s.m.position.y += Math.sin(t * 5 - j * .6) * .12; if (s.f) s.f.scale.set(s.r * (1.8 + Math.sin(t * 13 + j) * .3), s.r * (2.6 + Math.sin(t * 9 + j * 2) * .5), 1);
    if (show && !G.dead && s.m.position.distanceTo(P.p) < s.r + .7 && (B.cd = (B.cd || 0)) <= 0) { B.cd = 1; hurt(12, s.m.position); } }); B.cd = (B.cd || 0) - dt;
  if (g.visible && g.position.distanceTo(P.p) < 2 && B.cd <= 0) { B.cd = 1; hurt(14, g.position); }
  B.eyes.forEach(e => e.scale.setScalar(2.2 * eyeK * (1 + .1 * Math.sin(t * 20)))); B.flames.forEach((f, j) => f.scale.set(1.1 + Math.sin(t * 11 + j) * .25, 2 + Math.sin(t * 8 + j * 2) * .5, 1)); B.L.intensity = 2.5 + Math.sin(t * 17) * .6;
  // fogo no chão: queima quem estiver baixo
  G.fires = G.fires.filter(f => { f.t += dt; f.m.scale.set(1.4 + Math.sin(f.t * 12) * .2, (2.4 + Math.sin(f.t * 9) * .4) * Math.min(1, (4 - f.t) * 2), 1); if (!G.dead && Math.hypot(P.p.x - f.p.x, P.p.z - f.p.z) < 1.1 && P.p.y - f.p.y < 2) hurt(10, f.p); if (f.t > 4) { G.scene.remove(f.m); return false; } return true; });
  bossFx(dt); const fk = B.hurt > 0 ? 1 : 0; B.skin.emissive.setRGB(1, fk ? 1 : .29, fk ? 1 : .03); G.ui.querySelector('.boss .bar i').style.width = Math.max(0, B.hp / B.max * 100) + '%'; }
function boitataReset(dead) { (G.fires || []).forEach(f => G.scene.remove(f.m)); G.fires = []; const B = G.boss; if (!B) return; B.mk.material.opacity = 0; B.segs.forEach(s => s.m.visible = false); if (!dead) { B.st = 'circle'; B.t = 0; B.inv = false; B.g.visible = false; B.g.position.copy(B.ctr).setY(B.ctr.y + 1.4); boitataTrail(B, true); B.chargeT = 4; B.burT = 6; } }
function vulcaoTick(dt) { const P = G.pl, t = G.t, C = G.C;
  if (G.lavaM) G.lavaM.uniforms.t.value = t; (G.lavaL || []).forEach((L, k) => L.intensity = 1.9 + .5 * Math.sin(t * 2.3 + k * 1.7));
  // lava queima e joga para cima
  if (!G.dead) for (const l of C.lavas) if (Math.hypot(P.p.x - l.x, P.p.z - l.z) < l.r && P.p.y - 1.05 < l.y + .3) { hurt(14, null); P.v.y = 11; P.p.y = Math.max(P.p.y, l.y + 1.4); burst(P.p, '#ff8a30', 16); noiseHit(.3, 2500, .2); if ((G.lavaTip = (G.lavaTip || 0) - 1) < 0) { G.lavaTip = 4; msg('A lava queima!', 'Voe por cima dela', 1400); } break; }
  // gêiseres
  (G.vents || []).forEach(v => { const c = (t + v.ph) % 4.6, on = c < 1.3; if (on && !v.on && v.p.distanceTo(P.p) < 20) noiseHit(1.2, 1200, .25); v.on = on;
    v.puffs.forEach(pf => { const k = ((t * (on ? 1.6 : .5) + pf.k) % 1), h = on ? k * 11 : k * 2.2; pf.s.position.set(v.p.x + Math.sin(pf.k * 30 + t) * .3 * k, v.p.y + .5 + h, v.p.z + Math.cos(pf.k * 30 + t) * .3 * k); const z = (on ? 1.2 : .7) + k * (on ? 3.5 : 1.4); pf.s.scale.set(z, z, 1); pf.s.material.opacity = (on ? .55 : .18) * (1 - k); });
    if (on && Math.hypot(P.p.x - v.p.x, P.p.z - v.p.z) < 1.9 && P.p.y < v.p.y + 11) { P.v.y = Math.max(P.v.y, 17); P.gnd = false; P.en = 100; if (!v.said) { v.said = 1; msg('Gêiser!', 'O vapor te jogou lá para cima', 1300); } } });
  // brasas e cinza acompanham o Lume
  const wrap = (m, vy) => { const a = m.geometry.attributes.position; for (let k = 0; k < a.count; k++) { let x = a.getX(k), y = a.getY(k) + vy * dt * (.6 + (k % 5) * .15), z = a.getZ(k); if (vy > 0 && y > 22) y = 0; if (vy < 0 && y < 0) y = 22; x += Math.sin(t + k) * dt * .4; a.setXYZ(k, x, y, z); } a.needsUpdate = true; };
  if (G.embers) { wrap(G.embers, 2.2); G.embers.position.set(P.p.x, P.p.y - 6, P.p.z); G.embers.material.opacity = .7 + .3 * Math.sin(t * 7); } if (G.ash) { wrap(G.ash, -1.1); G.ash.position.set(P.p.x, P.p.y - 6, P.p.z); }
  (G.plume || []).forEach(p => { const k = (t * .02 + p.k) % 1; p.s.position.copy(p.o).add(new V3(Math.sin(k * 3 + p.k * 9) * 12 * k, k * 140, k * -30)); const z = 30 + k * 120; p.s.scale.set(z, z, 1); p.s.material.opacity = .7 * (1 - k); }); if (G.crater) G.crater.material.opacity = .75 + .25 * Math.sin(t * 1.7);
  if ((G.rumT = (G.rumT || 5) - dt) <= 0) { G.rumT = 7 + Math.random() * 9; noiseHit(1.6, 110, .3); G.shake = Math.max(G.shake || 0, .12); }
  const tg = (G.npcs.find(n => n.id === 'teiu') || {}).g; if (tg && tg.userData.tongue) tg.userData.tongue.scale.z = Math.sin(t * 9) > .7 ? 1 : .01; }

/* ================= extras: roda de formas, controles, modo foto, viagem e conquistas ================= */
function formWheel() { if (!G || G.dead || G.dlg || G.done) return; const tem = formasTem(), el = G.ui.querySelector('.wheel'), ids = Object.keys(FORMAS), n = ids.length, R = Math.min(innerWidth, innerHeight) * .33; G.paused = true; el.innerHTML = ''; el.hidden = false;
  const close = () => { el.hidden = true; G.paused = false; G.last = performance.now(); };
  ids.forEach((id, k) => { const a = -Math.PI / 2 + k / n * 6.283, b = document.createElement('button'), ok = tem.includes(id); b.innerHTML = '<i>' + (ok ? FORMAS[id].i : '❔') + '</i><small>' + (ok ? FORMAS[id].n : '???') + '</small>'; b.style.left = 'calc(50% + ' + (Math.cos(a) * R).toFixed(0) + 'px)'; b.style.top = 'calc(50% + ' + (Math.sin(a) * R).toFixed(0) + 'px)';
    if ((G.forma || 'lume') === id) b.className = 'cur'; b.disabled = !ok; b.onclick = e => { e.stopPropagation(); close(); setForma(id); vib(25); }; el.appendChild(b); });
  const x = document.createElement('button'); x.className = 'x'; x.innerHTML = '<i>✕</i>'; x.onclick = e => { e.stopPropagation(); close(); }; el.appendChild(x); el.onclick = close; }
function ctrlApply() { if (!G) return; const s = sv(); G.sens = +(s.sens || 1); G.invY = s.invY === '1'; G.cam.dist = 7 * +(s.camd || 1); const z = +(s.bsz || 1); G.ui.querySelectorAll('.bFly,.bAtk,.bDash,.bShield,.bForm,.bTalk').forEach(b => b.style.zoom = z); G.ui.querySelectorAll('.fotobar button').forEach(b => { b.onclick = e => { e.stopPropagation(); fotoBtn(b.dataset.f); }; b.onpointerdown = e => e.stopPropagation(); }); }
function ctrlPanel() { const s = sv(), cd = s.camd || '1'; subPanel('Controles', '<label>Sensibilidade da câmera<input id="cS" type="range" min="0.4" max="2.2" step="0.1" value="' + (s.sens || 1) + '"></label><label>Tamanho dos botões<input id="cB" type="range" min="0.7" max="1.5" step="0.05" value="' + (s.bsz || 1) + '"></label>' +
  '<label>Distância da câmera<select id="cD"><option value="0.8"' + (cd === '0.8' ? ' selected' : '') + '>Perto</option><option value="1"' + (cd === '1' ? ' selected' : '') + '>Normal</option><option value="1.3"' + (cd === '1.3' ? ' selected' : '') + '>Longe</option></select></label>' +
  '<label class="ck"><span><input id="cI" type="checkbox"' + (s.invY === '1' ? ' checked' : '') + '> Inverter a câmera (cima/baixo)</span></label><label class="ck"><span><input id="cV" type="checkbox"' + (s.vib !== '0' ? ' checked' : '') + '> Vibrar o tablet</span></label><p class="leg">Dica: segure o botão FORMA para abrir a roda de formas.</p>', el => {
    const set = (k, v) => { lsave(x => { x[k] = v; }); ctrlApply(); }; el.querySelector('#cS').oninput = e => set('sens', e.target.value); el.querySelector('#cB').oninput = e => set('bsz', e.target.value); el.querySelector('#cD').onchange = e => set('camd', e.target.value);
    el.querySelector('#cI').onchange = e => set('invY', e.target.checked ? '1' : '0'); el.querySelector('#cV').onchange = e => { set('vib', e.target.checked ? '1' : '0'); vib(60); }; }); }
const FILTROS = [['Normal', ''], ['Vívido', 'saturate(1.55) contrast(1.08)'], ['Sépia', 'sepia(.75) contrast(1.05)'], ['P&B', 'grayscale(1) contrast(1.15)'], ['Sonho', 'brightness(1.08) saturate(1.25) blur(.7px)'], ['Noite', 'hue-rotate(200deg) saturate(.8) brightness(.85)']];
function fotoMode() { G.ui.querySelector('.panel').hidden = true; G.paused = false; G.foto = { d: G.cam.dist, f: 0 }; G.ui.classList.add('foto'); G.ui.querySelector('.fotobar').hidden = false; G.last = performance.now(); }
function fotoBtn(a) { const F = G.foto, cv = G.ui.querySelector('canvas'); if (!F) return;
  if (a === '+') F.d = Math.max(2.5, F.d - 1.2); else if (a === '-') F.d = Math.min(22, F.d + 1.2); else if (a === 'fil') { F.f = (F.f + 1) % FILTROS.length; cv.style.filter = FILTROS[F.f][1]; G.ui.querySelector('.fotobar [data-f=fil]').textContent = '🎨 ' + FILTROS[F.f][0]; }
  else if (a === 'shot') { fotoTick(); (G.cmp || G.renderer).render(G.scene, G.camera); try { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.filter = FILTROS[F.f][1] || 'none'; x.drawImage(cv, 0, 0); const a2 = document.createElement('a'); a2.href = c.toDataURL('image/png'); a2.download = 'lume-foto.png'; document.body.appendChild(a2); a2.click(); a2.remove(); toast('📸 Foto salva!'); sChime(4); } catch (e) { toast('Não deu para salvar a foto'); } }
  else if (a === 'x') { G.foto = null; G.ui.classList.remove('foto'); G.ui.querySelector('.fotobar').hidden = true; cv.style.filter = ''; pause(true); } }
function fotoTick() { const P = G.pl, cam = G.cam, off = new V3(Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch)).multiplyScalar(G.foto.d); G.camera.position.copy(P.p).add(off).add(new V3(0, .6, 0)); G.camera.lookAt(P.p.x, P.p.y + .5, P.p.z); }
const ORDEM = ['cave', 'forest', 'vila', 'pantano', 'vulcao'];
function viagemPanel() { const s = sv(); subPanel('Viajar', '<div class="diary">' + ORDEM.map((r, k) => { const ok = k === 0 || s[ORDEM[k - 1]]; return '<button class="vg" data-r="' + r + '"' + (ok ? '' : ' disabled') + '>' + (s[r] ? '✅ ' : ok ? '➡️ ' : '🔒 ') + REG[r].name + (ok ? '' : ' (termine a anterior)') + '</button>'; }).join('') + '</div>',
  el => el.querySelectorAll('.vg').forEach(b => b.onclick = () => { const r = b.dataset.r; quit(true); setTimeout(() => start(G0dif, r), 50); })); }
const CONQ = [['🔦', 'Primeira luz', 'Termine a Caverna de Cristal', s => !!s.cave], ['🌳', 'Amigo da floresta', 'Termine a Floresta dos Vagalumes', s => !!s.forest], ['🎉', 'Festa na vila', 'Termine a Vila do Sol Poente', s => !!s.vila], ['🧜', 'Encanto quebrado', 'Termine o Pântano da Iara', s => !!s.pantano], ['🐍', 'Olhos de luz', 'Termine o Vulcão do Boitatá', s => !!s.vulcao],
  ['🪶', 'Catador de penas', 'Junte 10 penas douradas', () => penasTotal() >= 10], ['🌈', 'Chama arco-íris', 'Junte 28 penas douradas', () => penasTotal() >= 28], ['🐾', 'Bicho solto', 'Aprenda 3 formas', s => (s.formas || []).length >= 3], ['🦁', 'Todas as formas', 'Aprenda todas as formas vivas', s => (s.formas || []).length >= Object.keys(FORMAS).length - 1],
  ['📖', 'Escritor', 'Tenha 20 páginas no diário', s => (s.diario || []).length >= 20], ['🦪', 'Mergulhador', 'Ache uma pérola no fundo de um lago', s => (s.diario || []).includes('perola')], ['🐟', 'Peixe fora d\'água', 'Aprenda a forma de peixe', s => (s.formas || []).includes('peixe')]];
function conqPanel() { const s = sv(), n = CONQ.filter(c => c[3](s)).length; subPanel('Conquistas', '<p>🏆 ' + n + ' de ' + CONQ.length + '</p><div class="diary">' + CONQ.map(([i, nm, d, f]) => '<div' + (f(s) ? '' : ' class="no"') + '><b>' + (f(s) ? i + ' ' : '🔒 ') + nm + '</b><span>' + d + '</span></div>').join('') + '</div>'); }
function conqTick(dt) { if ((G.cqT = (G.cqT || 1) - dt) > 0) return; G.cqT = 2; const s = sv(), got = s.conq || [], nov = CONQ.filter(c => c[3](s) && !got.includes(c[1])); if (!nov.length) return; lsave(x => { x.conq = (x.conq || []).concat(nov.map(c => c[1])); }); if (got.length || G.t > 3) nov.forEach((c, k) => setTimeout(() => { toast('🏆 Conquista: ' + c[0] + ' ' + c[1]); sChime(6); vib(40); }, k * 1800)); }
function cineTick(dt) { const c = G.cine; if (!c) return; c.t += dt; G.pl.inv = Math.max(G.pl.inv, .3); const B = G.boss, b = B.g.position, a = c.a0 + c.t * .32, d = 11 - c.t * .8, tp = b.clone().add(new V3(Math.sin(a) * d, 3 + c.t * .5, Math.cos(a) * d)); G.camera.position.lerp(tp, c.t < .05 ? 1 : Math.min(1, dt * 5)); G.camera.lookAt(b.x, b.y + (G.R.hitY || 1.5), b.z);
  if (c.t > c.T) { G.cine = null; G.ui.querySelector('.cine').classList.remove('on'); } }

Object.assign(TALK, {
  sapo0: ['Croac! Uma luz no pântano? Que milagre!', 'Eu sou o Seu Cururu. A Iara cantou tão bonito que os cristais d\'água dormiram e apagaram.', 'Acenda os cinco cristais. Os apagados têm uma luzinha correndo em volta, é fácil de ver.', 'Um deles caiu no fundo do poço mais fundo... só nadando como peixe para chegar lá!', 'E tem outro preso debaixo de uma pedra enorme. Só um bicho forte quebra: o cavalo correndo, ou o boi com impulso.', 'Ah, quando a Iara cantar, não escute! As notas cor-de-rosa embaralham o seu caminho.'],
  sapo1: ['Ainda tem cristal apagado. Procure as luzinhas correndo em volta deles!', 'Lembre: um está no fundo do poço, outro debaixo da pedra e outro no alto do toco de árvore.'],
  sapo2: ['O pântano brilha de novo! Croac, croac!'],
  garca0: ['Olá, pequena chama. Eu sou a Dona Garça. Fico aqui, numa perna só, vigiando a passagem.', 'A cerca de juncos só se abre quando os cinco cristais d\'água estiverem acesos.', 'A Iara mora na lagoa grande. Quando ela subir na pedra para cantar, acerte ela!', 'Quando ela mergulhar, voe: vem onda.'],
  garca1: ['A passagem abriu. Não escute o canto da Iara... e boa sorte!'],
  garca2: ['A Iara voltou a cantar só para os peixes. Dizem que o Boitatá anda nervoso lá no vulcão...'],
  teiu0: ['Ssss... calma, eu não mordo. Sou o Teiú, morador das pedras quentes.', 'O Boitatá, a cobra de fogo, sempre protegeu as matas dos incêndios. Mas a escuridão entrou nos olhos dele.', 'Agora ele queima tudo! Acenda os cinco cristais de obsidiana para abrir o portão de basalto.', 'Cuidado com a lava, ela queima. E os gêiseres de vapor jogam você lá para cima. Aproveite!'],
  teiu1: ['Um cristal fica no alto da coluna de basalto, perto do gêiser. Outro flutua em cima do rio de lava.', 'E um está preso debaixo de uma rocha. Cavalo correndo ou boi com impulso quebram ela!'],
  teiu2: ['O vulcão se acalmou! Você é uma chama corajosa.'],
  coru0: ['Uhu! Eu sou a Dona Coruja, vigio a noite inteira.', 'O portão de basalto só abre com os cinco cristais acesos.', 'Quando os olhos do Boitatá brilham forte, ele avança em linha reta. Saia da frente e acerte a cabeça dele quando ele ficar tonto!', 'Ele deixa fogo no chão, então voe por cima. E quando ele mergulhar na terra, voe também!'],
  coru1: ['O portão abriu. Acerte a cabeça do Boitatá, onde ficam os olhos de fogo!'],
  coru2: ['Os olhos do Boitatá voltaram a ser de luz boa. Agora ele protege as matas de novo. Uhu!'] });
Object.assign(MUS, { pantano: { root: 220, sc: [0, 2, 3, 7, 8], bpm: 70, w: 'sine' }, vulcao: { root: 147, sc: [0, 1, 4, 5, 7, 8, 10], bpm: 92, w: 'sawtooth' } });
DIARIO.push(['sapo', 'Seu Cururu', 'Sapo cantor do pântano. Conhece cada poço fundo.'], ['garca', 'Dona Garça', 'Fica horas numa perna só vigiando a cerca de juncos.'], ['iara', 'Iara, a mãe d\'água', 'Seu canto encanta quem escuta e embaralha o caminho. Mora na lagoa grande.'],
  ['teiu', 'Teiú', 'Lagarto listrado que adora pedras quentes.'], ['coru', 'Dona Coruja', 'Coruja-buraqueira. Mora num buraco no chão e vê tudo à noite.'], ['boitata', 'Boitatá', 'Cobra de fogo com olhos enormes. Protege as matas dos incêndios.']);
PODERES.push(['mergulho', 'Mergulho', 'Qualquer forma mergulha e nada no fundo dos lagos (VOAR sobe).', 'Vença a Iara'], ['fogo', 'Chama do Boitatá', 'Sua luz queima o dobro nas sombras.', 'Vença o Boitatá']);
function waterMat(G, l) { const W = G.R.water || ['#2a6a9a', '#0a2a40', .74], nm = waterNormals().clone(); nm.needsUpdate = true; nm.repeat.set(l.r / 3, l.r / 3);
  const m = new T.MeshStandardMaterial({ color: W[0], emissive: W[1], metalness: .2, roughness: .05, transparent: true, opacity: W[2], side: T.DoubleSide, depthWrite: false, normalMap: nm, normalScale: new T.Vector2(.3, .3), envMap: crysEnv(G), envMapIntensity: 1.3 }); (G.waterMs = G.waterMs || []).push(m); return m; }

/* ================= região 6: a Serra Gelada do Lobisomem ================= */
function buildNeve(q) {
  const N = 560, pts = [];
  for (let i = 0; i <= 12; i++) pts.push(new V3(Math.sin(i * .5) * 22 + Math.sin(i * 1.5) * 6, i * 2.2 + Math.sin(i * .8) * 2, -i * 27));
  const curve = new T.CatmullRomCurve3(pts, false, 'catmullrom', .5), S = [];
  for (let i = 0; i < N; i++) { const u = i / (N - 1), p = curve.getPointAt(u), t = curve.getTangentAt(u), r = new V3().crossVectors(new V3(t.x, 0, t.z).normalize(), new V3(0, 1, 0)).normalize();
    const arena = Math.exp(-Math.pow((u - .86) / .06, 2)), start = Math.exp(-Math.pow(u / .04, 2)), lago = Math.exp(-Math.pow((u - .42) / .04, 2));
    const w = 11 + 2.5 * Math.sin(u * 19) + arena * 16 + start * 3 + lago * 9;
    S.push({ u, p, t, r, w, H: 40, yb: p.y - 3, arena, lago }); }
  // lago congelado: chão plano de gelo
  const IC = mkLakes(S, N, [[.42, 0, 12, 1.2], [.6, .55, 6, .8]]);
  const raw = (i, d) => { const s = S[clamp(i | 0, 0, N - 1)]; return s.yb + .5 * noise(i * .07, d * .25) + .25 * noise(i * .3, d * .8) + Math.max(0, Math.abs(d) - (s.w - 2)) * .7; };
  const iceY = IC.map(l => raw(l.i0, l.d0) - .3), inIce = (i, d) => { for (let k = 0; k < IC.length; k++) { const l = IC[k]; if (Math.hypot((i - l.i0) * .57, d - l.d0) < l.R * .92) return k; } return -1; };
  const groundY = (i, d) => { const k = inIce(i, d); if (k >= 0) return iceY[k]; return raw(i, d) - lakeDep(IC, i, d) * .4; };
  const ceilY = (i, d) => groundY(i, d) + 30;
  const K = 34, R = Math.floor(N / 2), pos = new Float32Array(R * K * 3), col = new Float32Array(R * K * 3), uv = new Float32Array(R * K * 2), idx = [];
  const cSnow = new T.Color('#e8eef6'), cShade = new T.Color('#b8c6da'), cRock = new T.Color('#6a6a72'), cPath = new T.Color('#d0d4dc'), tmp = new T.Color();
  for (let j = 0; j < R; j++) { const i = Math.min(N - 1, j * 2), s = S[i], ext = s.w + 18;
    for (let k = 0; k < K; k++) { const d = lerp(ext, -ext, k / (K - 1)), y = groundY(i, d), a = Math.abs(d) / s.w;
      const trail = clamp(1 - Math.abs(d + Math.sin(i * .05) * 1.4) / 2.4, 0, 1), rock = clamp((noise(i * .2, d * .3) - .55) * 4, 0, 1) * clamp(a - .6, 0, 1); tmp.copy(cSnow).lerp(cShade, clamp(noise(i * .1, d * .15) * .9, 0, .6)).lerp(cPath, trail * .6).lerp(cRock, rock * .8);
      const P = s.p.clone().addScaledVector(s.r, d), o = (j * K + k) * 3; pos[o] = P.x; pos[o + 1] = y; pos[o + 2] = P.z; col[o] = tmp.r; col[o + 1] = tmp.g; col[o + 2] = tmp.b; uv[(j * K + k) * 2] = d / 5; uv[(j * K + k) * 2 + 1] = i * .11; }
    if (j < R - 1) for (let k = 0; k < K - 1; k++) { const a = j * K + k, b = a + 1, c2 = a + K, d2 = b + K; idx.push(a, c2, b, b, c2, d2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .75, metalness: 0, side: T.DoubleSide }); chaoTex(mat, 'arte/texturas/neve/snow_02_diff_1k.jpg', 'arte/texturas/neve/snow_02_rough_1k.jpg');
  const mesh = new T.Mesh(g, mat); mesh.receiveShadow = q !== 'low';
  const C = { S, N, curve, groundY, ceilY, mesh, open: true, lakes: [] }; C.ices = IC.map((l, k) => { const s = S[l.i0], p = s.p.clone().addScaledVector(s.r, l.d0); return { x: p.x, z: p.z, r: l.R * .92, y: iceY[k] }; }); return C; }
// araucária: tronco reto e copa em forma de taça (bem do sul do Brasil)
function araucariaGeo(seed) { let a = seed * 53 + 11; const r = () => (a = (a * 16807) % 2147483647) / 2147483647, parts = [], br = [.3, .2, .14], gr = [.07, .16, .09], sn = [.92, .95, 1], H = 11 + r() * 4;
  parts.push([...cylB(new V3(0, -.3, 0), new V3(0, H, 0), .42, .2, 8), br]);
  const nb = 9 + (r() * 4 | 0); for (let k = 0; k < nb; k++) { const an = k / nb * 6.28 + r() * .3, y0 = H - 2.2 + r() * 1.6, L = 2.2 + r() * 1.6, tip = new V3(Math.cos(an) * L, y0 + 1.4 + r() * .8, Math.sin(an) * L);
    parts.push([...cylB(new V3(0, y0, 0), tip, .1, .06, 5), br]); const tuft = new T.CylinderGeometry(1.1, .7, .5, 9); parts.push([tuft, new T.Matrix4().makeTranslation(tip.x, tip.y + .1, tip.z), gr]);
    const snow = new T.SphereGeometry(1, 9, 5, 0, 6.28, 0, 1.3); snow.scale(1.05, .3, 1.05); parts.push([snow, new T.Matrix4().makeTranslation(tip.x, tip.y + .32, tip.z), sn]); }
  return mergeG(parts, true); }
function pinheiroGeo() { const parts = [[...cylB(new V3(0, -.3, 0), new V3(0, 2, 0), .22, .16, 6), [.28, .18, .12]]]; for (let k = 0; k < 4; k++) { const y = 1.2 + k * 1.3, rr = 1.9 - k * .4, c = new T.ConeGeometry(rr, 2.2, 9); parts.push([c, new T.Matrix4().makeTranslation(0, y + 1, 0), [.05, .17, .1]]);
    const s = new T.ConeGeometry(rr * .82, 1, 9); parts.push([s, new T.Matrix4().makeTranslation(0, y + 1.75, 0), [.93, .96, 1]]); } return mergeG(parts, true); }
function decorateNeve(G) { const { C, scene, q } = G, lite = q === 'low', m4 = new T.Matrix4(), qt = new T.Quaternion(), sc = new V3(); let a = 47; const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647; G.cols = G.cols || [];
  const onIce = P => C.ices.some(l => Math.hypot(P.x - l.x, P.z - l.z) < l.r + 1.5);
  // lagos congelados
  C.ices.forEach(l => { const nm = waterNormals().clone(); nm.needsUpdate = true; nm.repeat.set(l.r / 6, l.r / 6); const m = new T.Mesh(new T.CircleGeometry(l.r / .92, 48), crysEnv(G) ? new T.MeshStandardMaterial({ color: '#cfe8ff', roughness: .08, metalness: .1, envMap: crysEnv(G), envMapIntensity: 1.5, normalMap: nm, normalScale: new T.Vector2(.08, .08), transparent: true, opacity: .93 }) : new T.MeshStandardMaterial({ color: '#cfe8ff', roughness: .1 }));
    m.rotation.x = -Math.PI / 2; m.position.set(l.x, l.y + .02, l.z); m.receiveShadow = true; scene.add(m);
    const ck = canvasTex(256, 256, (x) => { x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.5; for (let k = 0; k < 24; k++) { x.beginPath(); let px = Math.random() * 256, py = Math.random() * 256; x.moveTo(px, py); for (let j = 0; j < 5; j++) { px += (Math.random() - .5) * 60; py += (Math.random() - .5) * 60; x.lineTo(px, py); } x.stroke(); } });
    const cr = new T.Mesh(new T.CircleGeometry(l.r / .92, 32), new T.MeshBasicMaterial({ map: ck, transparent: true, opacity: .5, depthWrite: false })); cr.rotation.x = -Math.PI / 2; cr.position.set(l.x, l.y + .04, l.z); scene.add(cr); });
  // araucárias e pinheiros com neve
  const am = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 }); [0, 1, 2].forEach(v => { const geo = araucariaGeo(v + 4), n = lite ? 7 : 16, im = new T.InstancedMesh(geo, am, n); let c = 0;
    for (let k = 0; k < n * 4 && c < n; k++) { const u = .02 + rnd() * .96, i = Math.round(u * (C.N - 1)), s = C.S[i], d = (rnd() < .5 ? -1 : 1) * (s.w + 1 + rnd() * 14), P = s.p.clone().addScaledVector(s.r, d); if (onIce(P)) continue; P.y = C.groundY(i, d); qt.setFromEuler(new T.Euler(0, rnd() * 6.3, 0)); const z = .8 + rnd() * .5; m4.compose(P, qt, sc.set(z, z, z)); im.setMatrixAt(c++, m4); }
    im.count = c; im.castShadow = !lite; scene.add(im); });
  { const geo = pinheiroGeo(), n = lite ? 60 : 150, im = new T.InstancedMesh(geo, am, n); let c = 0; for (let k = 0; k < n * 3 && c < n; k++) { const u = .01 + rnd() * .98, i = Math.round(u * (C.N - 1)), s = C.S[i], d = (rnd() < .5 ? -1 : 1) * (s.w * .7 + rnd() * 16), P = s.p.clone().addScaledVector(s.r, d); if (onIce(P) || Math.abs(u - .745) < .02) continue; P.y = C.groundY(i, d) - .1;
      qt.setFromEuler(new T.Euler((rnd() - .5) * .1, rnd() * 6.3, 0)); const z = .7 + rnd() * .9; m4.compose(P, qt, sc.set(z, z * (.9 + rnd() * .4), z)); im.setMatrixAt(c++, m4); if (Math.abs(d) < s.w) G.cols.push({ x: P.x, z: P.z, r: .5 * z, top: P.y + 8 }); } im.count = c; im.castShadow = !lite; scene.add(im); }
  // montes de neve e pedras com neve
  { const g = new T.SphereGeometry(1, 12, 8, 0, 6.28, 0, 1.6), m = new T.MeshStandardMaterial({ color: '#f2f6fb', roughness: .7 }), n = lite ? 50 : 120, im = new T.InstancedMesh(g, m, n); for (let k = 0; k < n; k++) { const u = rnd(), i = Math.round(u * (C.N - 1)), s = C.S[i], d = (rnd() < .5 ? -1 : 1) * s.w * (.5 + rnd() * .8), P = s.p.clone().addScaledVector(s.r, d); P.y = C.groundY(i, d) - .4; const z = .8 + rnd() * 2.2;
      qt.setFromEuler(new T.Euler(0, rnd() * 6.3, 0)); m4.compose(P, qt, sc.set(z * 1.6, z * .45, z)); im.setMatrixAt(k, m4); } im.receiveShadow = true; scene.add(im); }
  // pingentes e cristais de gelo
  { const ig = quartz(61, 4, '#dff4ff').geo, imM = crysMat(G, '#9fdcff', .8, .15), n = lite ? 30 : 70, im = new T.InstancedMesh(ig, imM, n); for (let k = 0; k < n; k++) { const u = rnd(), i = Math.round(u * (C.N - 1)), s = C.S[i], d = (rnd() < .5 ? -1 : 1) * s.w * (.85 + rnd() * .4), P = s.p.clone().addScaledVector(s.r, d); P.y = C.groundY(i, d) - .2;
      qt.setFromEuler(new T.Euler((rnd() - .5) * .7, rnd() * 6.3, (rnd() - .5) * .7)); const z = .6 + rnd() * 1.6; m4.compose(P, qt, sc.set(z, z * 1.4, z)); im.setMatrixAt(k, m4); } scene.add(im); G.crys.push(imM); }
  // montanhas ao fundo
  { const mm = new T.MeshBasicMaterial({ color: '#8a9ab8', fog: false }), sm = new T.MeshBasicMaterial({ color: '#e8f0fa', fog: false }); for (let k = 0; k < 7; k++) { const e = C.S[C.N - 1], an = (k - 3) * .32, dir = new V3(e.t.x, 0, e.t.z).normalize().applyAxisAngle(new V3(0, 1, 0), an), p = e.p.clone().addScaledVector(dir, 300 + hsh(k) * 120), H = 90 + hsh(k + 3) * 80, Rr = 70 + hsh(k + 5) * 50;
      const m = new T.Mesh(new T.ConeGeometry(Rr, H, 7), mm); m.position.copy(p).setY(e.p.y - 30 + H / 2); scene.add(m); const cap = new T.Mesh(new T.ConeGeometry(Rr * .38, H * .38, 7), sm); cap.position.copy(p).setY(e.p.y - 30 + H - H * .19 + .5); scene.add(cap); } }
  // neve caindo perto do Lume
  { const n = lite ? 260 : 700, g = new T.BufferGeometry(), p = new Float32Array(n * 3); for (let k = 0; k < n; k++) { p[k * 3] = (rnd() - .5) * 46; p[k * 3 + 1] = rnd() * 22; p[k * 3 + 2] = (rnd() - .5) * 46; } g.setAttribute('position', new T.BufferAttribute(p, 3));
    G.flakes = new T.Points(g, new T.PointsMaterial({ size: .18, map: glowTex('255,255,255'), color: '#ffffff', transparent: true, depthWrite: false, opacity: .9 })); G.flakes.frustumCulled = false; scene.add(G.flakes); }
  mistInit(G, lite ? 6 : 12, '#e8eef6', lite ? .07 : .09, 1.2);
  const eu = .985, ep = place(C, eu, 0, 3), es = C.S[Math.round(eu * (C.N - 1))], ex = new T.Mesh(new T.CircleGeometry(7, 32), new T.MeshBasicMaterial({ color: '#fff6d8', transparent: true, opacity: 0 })); ex.position.copy(ep); ex.lookAt(ep.clone().sub(es.t)); scene.add(ex); G.exit = { m: ex, p: ep, open: false }; }
function makeGuara() { const g = new T.Group(), o = new T.MeshStandardMaterial({ color: '#c8642a', roughness: .85 }), k = new T.MeshStandardMaterial({ color: '#1a1410', roughness: .9 }), w = new T.MeshStandardMaterial({ color: '#f4ece0' }), e = new T.MeshBasicMaterial({ color: '#111' });
  const b = new T.Mesh(new T.SphereGeometry(.55, 14, 10), o); b.scale.set(.8, .85, 1.6); b.position.y = 1.7; g.add(b); const mane = new T.Mesh(new T.SphereGeometry(.4, 10, 8), k); mane.scale.set(.7, .8, 1); mane.position.set(0, 2.05, .45); g.add(mane);
  for (const [x, z] of [[-.25, .6], [.25, .6], [-.25, -.6], [.25, -.6]]) { const l = new T.Mesh(new T.CylinderGeometry(.07, .05, 1.4, 6), k); l.position.set(x, .7, z); g.add(l); }
  const h = new T.Mesh(new T.SphereGeometry(.3, 12, 10), o); h.position.set(0, 2.35, .95); g.add(h); const sn = new T.Mesh(new T.ConeGeometry(.14, .5, 8), o); sn.rotation.x = Math.PI / 2; sn.position.set(0, 2.28, 1.3); g.add(sn); const no = new T.Mesh(new T.SphereGeometry(.06, 6, 5), k); no.position.set(0, 2.28, 1.55); g.add(no);
  for (const s of [-1, 1]) { const ea = new T.Mesh(new T.ConeGeometry(.13, .5, 6), o); ea.position.set(s * .17, 2.75, .9); ea.rotation.z = -s * .25; g.add(ea); const ey = new T.Mesh(new T.SphereGeometry(.045, 6, 5), e); ey.position.set(s * .12, 2.42, 1.18); g.add(ey); }
  const t = new T.Mesh(new T.ConeGeometry(.16, .9, 8), w); t.rotation.x = -2.3; t.position.set(0, 1.6, -1.15); g.add(t); return g; }
function makeQuati() { const g = new T.Group(), b = new T.MeshStandardMaterial({ color: '#8a6440', roughness: .85 }), d = new T.MeshStandardMaterial({ color: '#3a2a1c' }), l = new T.MeshStandardMaterial({ color: '#d8c8a8' }), e = new T.MeshBasicMaterial({ color: '#111' });
  const bd = new T.Mesh(new T.SphereGeometry(.45, 14, 10), b); bd.scale.set(.85, .8, 1.4); bd.position.y = .6; g.add(bd); const h = new T.Mesh(new T.SphereGeometry(.26, 12, 10), b); h.position.set(0, .8, .7); g.add(h); const sn = new T.Mesh(new T.ConeGeometry(.1, .55, 8), l); sn.rotation.x = Math.PI / 2 + .2; sn.position.set(0, .72, 1.05); g.add(sn);
  for (const s of [-1, 1]) { const ey = new T.Mesh(new T.SphereGeometry(.04, 6, 5), e); ey.position.set(s * .1, .88, .92); g.add(ey); const ea = new T.Mesh(new T.SphereGeometry(.08, 6, 5), b); ea.position.set(s * .15, 1.02, .62); g.add(ea); for (const z of [.35, -.35]) { const lg = new T.Mesh(new T.CylinderGeometry(.06, .05, .4, 6), d); lg.position.set(s * .2, .2, z); g.add(lg); } }
  for (let k = 0; k < 8; k++) { const r = new T.Mesh(new T.CylinderGeometry(.09 - k * .006, .1 - k * .006, .2, 8), k % 2 ? d : l); r.position.set(0, .7 + k * .19, -.75 - Math.sin(k * .2) * .1); g.add(r); }
  // gorrinho de lã
  const hat = new T.Mesh(new T.ConeGeometry(.24, .35, 12), new T.MeshStandardMaterial({ color: '#3a6ad8' })); hat.position.set(0, 1.1, .68); g.add(hat); const pom = new T.Mesh(new T.SphereGeometry(.08, 8, 6), new T.MeshStandardMaterial({ color: '#ffffff' })); pom.position.set(0, 1.3, .68); g.add(pom); g.scale.setScalar(1.2); return g; }
// o Lobisomem
// pelagem: tufos de pelo espalhados pela superfície (acompanham a animação)
function furCoat(mesh, n, len, col, down = .6) { if (!G || G.q === 'low') return; const geo = mesh.geometry; if (!geo.attributes.normal) geo.computeVertexNormals(); const pa = geo.attributes.position, na = geo.attributes.normal, cone = new T.ConeGeometry(.05, 1, 4); cone.translate(0, .5, 0);
  const im = new T.InstancedMesh(cone, new T.MeshStandardMaterial({ color: col, roughness: 1 }), n), q = new T.Quaternion(), m4 = new T.Matrix4(), Y = new V3(0, 1, 0), inv = new V3(1 / mesh.scale.x, 1 / mesh.scale.y, 1 / mesh.scale.z);
  for (let k = 0; k < n; k++) { const i = Math.floor(hsh(k * 3.7 + n * .13 + len) * pa.count), v = new V3().fromBufferAttribute(pa, i), nn = new V3().fromBufferAttribute(na, i), dir = nn.clone().add(new V3((hsh(k) - .5) * .5, -down, (hsh(k + 9) - .5) * .5)).normalize(); q.setFromUnitVectors(Y, dir); const l = len * (.6 + hsh(k * 1.3) * .7); m4.compose(v.multiplyScalar(.97), q, new V3(inv.x, l * inv.y, inv.z)); im.setMatrixAt(k, m4); }
  im.instanceMatrix.needsUpdate = true; mesh.add(im); return im; }
function makeLobisomem() { const g = new T.Group(), body = new T.Group(), fur = new T.MeshStandardMaterial({ color: '#4a4038', roughness: .95, flatShading: true, emissive: '#000000' }), dk = new T.MeshStandardMaterial({ color: '#2a2420', roughness: .95, flatShading: true }), cl = new T.MeshStandardMaterial({ color: '#e8e0d0' }), eyeM = new T.MeshBasicMaterial({ color: '#ffd040' });
  const ch = new T.Mesh(new T.IcosahedronGeometry(1, 1), fur); ch.scale.set(1, 1.1, .8); ch.position.y = 2.6; body.add(ch); const bl = new T.Mesh(new T.IcosahedronGeometry(.75, 1), fur); bl.scale.set(.9, 1, .8); bl.position.set(0, 1.7, -.1); body.add(bl);
  const head = new T.Group(); head.position.set(0, 3.6, .55); body.add(head); const sk = new T.Mesh(new T.IcosahedronGeometry(.48, 1), fur); head.add(sk); const sn = new T.Mesh(new T.ConeGeometry(.25, .8, 6), dk); sn.rotation.x = Math.PI / 2; sn.position.set(0, -.1, .55); head.add(sn);
  const jaw = new T.Mesh(new T.ConeGeometry(.18, .6, 6), dk); jaw.rotation.x = Math.PI / 2 + .25; jaw.position.set(0, -.3, .45); head.add(jaw); head.userData.jaw = jaw;
  for (let k = 0; k < 4; k++) { const t = new T.Mesh(new T.ConeGeometry(.03, .12, 4), cl); t.rotation.x = Math.PI; t.position.set((k - 1.5) * .07, -.2, .75); head.add(t); }
  const eyes = []; for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.08, 8, 6), eyeM); e.position.set(s * .18, .1, .38); head.add(e); const gl = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,210,80'), color: '#ffd040', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); gl.scale.setScalar(.6); gl.position.copy(e.position); head.add(gl); eyes.push(gl);
    const ea = new T.Mesh(new T.ConeGeometry(.15, .45, 4), fur); ea.position.set(s * .25, .45, -.05); ea.rotation.z = -s * .2; head.add(ea);
    const arm = new T.Group(); arm.position.set(s * 1.05, 3, 0); const a1 = new T.Mesh(new T.CylinderGeometry(.22, .16, 1.4, 7), fur); a1.position.y = -.7; arm.add(a1); const a2 = new T.Group(); a2.position.y = -1.4; arm.add(a2); const fo = new T.Mesh(new T.CylinderGeometry(.15, .12, 1.2, 7), fur); fo.position.y = -.6; a2.add(fo);
    for (let k = 0; k < 3; k++) { const c = new T.Mesh(new T.ConeGeometry(.04, .3, 4), cl); c.position.set((k - 1) * .08, -1.3, .1); c.rotation.x = .4; a2.add(c); } a2.rotation.x = -.6; arm.rotation.z = s * .25; body.add(arm); body.userData['arm' + s] = arm;
    const leg = new T.Group(); leg.position.set(s * .45, 1.4, 0); const l1 = new T.Mesh(new T.CylinderGeometry(.26, .18, .9, 7), fur); l1.position.set(0, -.35, .2); l1.rotation.x = -.5; leg.add(l1); const l2 = new T.Mesh(new T.CylinderGeometry(.14, .1, .8, 6), dk); l2.position.set(0, -.95, .05); l2.rotation.x = .5; leg.add(l2); body.add(leg); body.userData['leg' + s] = leg; }
  const tail = new T.Mesh(new T.ConeGeometry(.25, 1.4, 7), fur); tail.position.set(0, 1.5, -.9); tail.rotation.x = -2.2; body.add(tail); body.userData.tail = tail;
  const L = new T.PointLight('#ffd060', .8, 6); L.position.set(0, 3.7, .9); body.add(L); g.add(body); body.scale.setScalar(1.05);
  fur.flatShading = dk.flatShading = false; fur.color.set('#4e4236');
  furCoat(ch, 220, .42, '#4a3e32', .35); furCoat(ch, 60, .3, '#8a7a66', .9); furCoat(bl, 110, .32, '#3e342a', .7); furCoat(sk, 70, .2, '#4a3e32', .3); furCoat(tail, 50, .35, '#3a3028', -.2);
  { const mane = new T.Mesh(new T.IcosahedronGeometry(.62, 1), fur); mane.scale.set(1.5, .7, 1.1); mane.position.set(0, 3.3, .05); body.add(mane); furCoat(mane, 160, .55, '#3a3028', -.4); }
  { const cm = new T.Mesh(new T.IcosahedronGeometry(.6, 1), new T.MeshStandardMaterial({ color: '#8a7a66', roughness: 1 })); cm.scale.set(1, 1.1, .45); cm.position.set(0, 2.55, .55); body.add(cm); furCoat(cm, 70, .22, '#9a8a74', .8); }
  body.traverse(o => { if (o.isMesh && o.material === fur && o.geometry.type === 'CylinderGeometry') furCoat(o, 40, .22, '#463a2e', .9); });
  return { g, body, skin: fur, head, eyes }; }
function setupNeve(G) { const { C, scene, D } = G;
  [.02, .34, .69].forEach((u, k) => { const p = place(C, u, k ? (k % 2 ? 4 : -4) : 3.5), g = new T.Group(); const st = new T.Mesh(new T.CylinderGeometry(.5, .7, .5, 10), new T.MeshStandardMaterial({ color: '#5a5048', roughness: .9 })); st.position.y = .25; g.add(st);
    const f = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,180,90'), color: '#ffb060', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); f.scale.set(1.8, 2.4, 1); f.position.y = 1.2; g.add(f); const L = new T.PointLight('#ffa050', k === 0 ? 1.6 : .3, 12); L.position.y = 1.4; g.add(L);
    g.position.copy(p); scene.add(g); G.cps.push({ p, g, f, L, on: k === 0, u }); });
  // cristais de gelo: um dentro de um bloco de gelo (Cavalo, Boi ou a Chama do Boitatá derretem), um no alto do rochedo, um no meio do lago congelado
  const col = '#9fe4ff', lk = C.ices[0];
  [[.13, -1, 0], [.27, 1, 0, 'gelo'], ['lago'], [.55, -1, 9], [.65, 1, 0]].forEach((it, k) => { const g = new T.Group(); let p;
    if (it[0] === 'lago') p = new V3(lk.x + lk.r * .35, lk.y, lk.z);
    else { const [u, sd, up] = it, i = Math.round(u * (C.N - 1)), s = C.S[i], d = sd * s.w * .55; p = place(C, u, d, up);
      if (up) { const rk = new T.Mesh(new T.CylinderGeometry(1.3, 2.4, up + 1, 7), new T.MeshStandardMaterial({ color: '#7a7a84', roughness: .9, flatShading: true })); rk.position.y = -(up + 1) / 2 + .3; g.add(rk); const cap = new T.Mesh(new T.SphereGeometry(1.5, 10, 6, 0, 6.28, 0, 1.4), new T.MeshStandardMaterial({ color: '#f4f8fc' })); cap.scale.y = .35; cap.position.y = .2; g.add(cap); G.cols.push({ x: p.x, z: p.z, r: 1.8, top: p.y + .3 }); } }
    const Z = questCrystal(G, g, col, -.15, 2.4, k + 71, '#6a7a8a'); const L = new T.PointLight(col, 0, 16); L.position.y = 2; g.add(L); g.position.copy(p); scene.add(g);
    const c = { p: p.clone().setY(p.y + 1.2), g, c: Z.grp, m: Z.m, L, qz: Z, on: false }; if (it[3] === 'gelo') { const ice = new T.MeshPhysicalMaterial ? new T.MeshPhysicalMaterial({ color: '#cfeeff', roughness: .05, transparent: true, opacity: .55, envMap: crysEnv(G), clearcoat: 1, flatShading: true }) : null; c.lock = boulder(G, p, 2, ice); c.lock.ice = true; } G.qc.push(c); });
  // portão de gelo
  { const u = .745, i = Math.round(u * (C.N - 1)), s = C.S[i], g = new T.Group(), w = s.w * 2.2, h = 8, im = new T.MeshStandardMaterial({ color: '#d8f2ff', emissive: '#5aa8e0', emissiveIntensity: .3, roughness: .08, metalness: .15, transparent: true, opacity: .88, flatShading: true, envMap: crysEnv(G) }), Q = quartz(81, 5, '#e8f6ff').geo; for (let k = 0; k < 14; k++) { const m = new T.Mesh(Q, im); m.scale.set(2.6, h * (.8 + hsh(k) * .5), 2.6); m.position.set((k / 13 - .5) * w, -1, (hsh(k + 2) - .5) * .8); m.rotation.y = hsh(k) * 3; g.add(m); }
    const runes = []; for (let k = 0; k < 5; k++) { const r = new T.Mesh(new T.RingGeometry(.35, .55, 6), new T.MeshBasicMaterial({ color: '#2a3a50', side: T.DoubleSide })); r.position.set((k - 2) * 1.5, 4.5, 1.6); g.add(r); runes.push(r); }
    g.position.copy(place(C, u, 0)); g.lookAt(g.position.clone().add(new V3(s.t.x, 0, s.t.z))); scene.add(g); G.gate = { g, i, runes, open: 0, y0: g.position.y, h: h + 4 }; }
  { const v = makeGuara(), p = place(C, .045, -4.5); v.position.copy(p); v.lookAt(place(C, .03, 0).setY(p.y)); scene.add(v); G.npcs.push({ id: 'guara', n: 'Dona Guará', g: v, p, r: 3.8 }); }
  { const t = makeQuati(), p = place(C, .715, 4.2); t.position.copy(p); t.lookAt(place(C, .7, 0).setY(p.y)); scene.add(t); G.npcs.push({ id: 'quati', n: 'Seu Quati', g: t, p, r: 3.6 }); }
  loadKit(G, ['coelho', 'aguia', 'passarinho', 'lua', 'pisca', 'cachorro'], K => { kitForest(G, K, true); (G.animals || []).forEach(a => { if (a.n === 'coelho') a.g.traverse(o => { if (o.isMesh && o.material.color) { o.material = o.material.clone(); o.material.color.lerp(new T.Color('#ffffff'), .7); } }); }); });
  [.08, .16, .21, .31, .37, .45, .5, .58, .61, .66, .7, .72].forEach((u, k) => spawnShadow(u, (k % 3 - 1) * 3));
  { const lb = makeLobisomem(), ctr = place(C, .87, 0); lb.g.position.copy(ctr); lb.g.visible = false; scene.add(lb.g); G.boss = { ...lb, hp: 50 * D.ehp, max: 50 * D.ehp, st: 'stalk', t: 0, howlT: 5, leapT: 3, half: false, li: Math.round(.87 * (C.N - 1)), ang: 0, ctr, vy: 0 }; }
  loadModels(G, true); }
function lobisomemTick(dt) { const B = G.boss, P = G.pl, C = G.C, D = G.D, g = B.g, t = G.t, body = B.body, sp = D.spd * (B.half ? 1.25 : 1); B.t += dt; B.hurt = (B.hurt || 0) - dt; B.howlT -= dt; B.leapT -= dt;
  const lo = confine(C, g.position, 2, B.li); B.li = lo.i; const gy = C.groundY(lo.i, lo.d), toP = P.p.clone().sub(g.position).setY(0), dist = toP.length(), look = () => { g.rotation.y = lerp(g.rotation.y, g.rotation.y + Math.atan2(Math.sin(Math.atan2(toP.x, toP.z) - g.rotation.y), Math.cos(Math.atan2(toP.x, toP.z) - g.rotation.y)), Math.min(1, dt * 7)); };
  const walk = k => { body.userData['leg1'].rotation.x = Math.sin(t * 12) * .6 * k; body.userData['leg-1'].rotation.x = -Math.sin(t * 12) * .6 * k; body.userData['arm1'].rotation.x = -Math.sin(t * 12) * .5 * k; body.userData['arm-1'].rotation.x = Math.sin(t * 12) * .5 * k; };
  body.userData.tail.rotation.z = Math.sin(t * 6) * .3; B.head.userData.jaw.rotation.x = Math.PI / 2 + .25 + (B.st === 'howl' ? .5 : Math.max(0, Math.sin(t * 3)) * .1);
  if (B.st === 'stalk') { B.inv = false; B.ang += dt * .8 * sp; const tg = P.p.clone().add(new V3(Math.cos(B.ang) * 8, 0, Math.sin(B.ang) * 8)), dir = tg.sub(g.position).setY(0), l = dir.length(); if (l > .2) { dir.normalize(); g.position.addScaledVector(dir, Math.min(l, 8.5 * sp * dt)); } g.position.y = lerp(g.position.y, gy, Math.min(1, dt * 8)); look(); walk(1); body.rotation.x = .25;
    if (dist < 3.6 && (B.swT = (B.swT || 0) - dt) <= 0) { B.st = 'slash'; B.t = 0; }
    else if (B.howlT <= 0) { B.st = 'howl'; B.t = 0; } else if (B.leapT <= 0) { B.st = 'crouch'; B.t = 0; } }
  else if (B.st === 'slash') { look(); const k = B.t / .45; body.userData['arm1'].rotation.x = k < 1 ? -2.2 * k : -2.2 + (k - 1) * 6; if (B.t > .45 && !B.swung) { B.swung = true; noiseHit(.25, 1800, .3); if (dist < 4.2 && P.p.y - gy < 4.5) hurt(16, g.position); } if (B.t > .9) { B.st = 'stalk'; B.t = 0; B.swung = false; B.swT = 1.2; body.userData['arm1'].rotation.x = 0; } }
  else if (B.st === 'howl') { look(); walk(0); body.rotation.x = lerp(body.rotation.x, -.35, Math.min(1, dt * 5)); B.head.rotation.x = -.6;
    if (!B.howled && B.t > .3) { B.howled = true; const c = SFX.c; if (c) { const o = c.createOscillator(), gg = c.createGain(), l = c.createOscillator(), lg = c.createGain(), t0 = c.currentTime; o.type = 'sawtooth'; o.frequency.setValueAtTime(260, t0); o.frequency.linearRampToValueAtTime(620, t0 + .7); o.frequency.linearRampToValueAtTime(420, t0 + 2); l.frequency.value = 6; lg.gain.value = 14; l.connect(lg); lg.connect(o.frequency); gg.gain.setValueAtTime(0, t0); gg.gain.linearRampToValueAtTime(.09, t0 + .2); gg.gain.exponentialRampToValueAtTime(.001, t0 + 2.1); o.connect(gg); gg.connect(SFX.m); o.start(t0); l.start(t0); o.stop(t0 + 2.2); l.stop(t0 + 2.2); }
      G.shake = .4; msg('Auuuuuu!', B.half ? 'Ele chamou os lobos de sombra!' : 'Voe da onda do uivo!', 1300); const ring = new T.Mesh(new T.TorusGeometry(1, .3, 6, 44), new T.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: .8, blending: T.AdditiveBlending })); ring.rotation.x = Math.PI / 2; ring.position.copy(g.position).setY(gy + .3); G.scene.add(ring); G.waves = G.waves || []; G.waves.push({ m: ring, r: 1, c: ring.position.clone(), hit: false });
      if (B.half && G.enemies.filter(e => !e.dead).length < 6) for (const s of [-1, 1]) spawnShadow(0, 0, g.position.clone().addScaledVector(C.S[B.li].r, s * 4).setY(gy + 1.2)); if (G.scene.fog) G.blizz = 2.5; }
    if (B.t > 2) { B.st = 'stalk'; B.t = 0; B.howled = false; B.head.rotation.x = 0; B.howlT = (8 + Math.random() * 3) / D.spd; } }
  else if (B.st === 'crouch') { look(); walk(0); body.position.y = -.5 * Math.min(1, B.t / .5); body.rotation.x = .6; B.eyes.forEach(e => e.scale.setScalar(1.2)); if (B.t > .7 / D.spd) { B.st = 'leap'; B.t = 0; B.from = g.position.clone(); B.to = P.p.clone().setY(0); B.inv = true; noiseHit(.4, 600, .3); } }
  else if (B.st === 'leap') { const k = Math.min(1, B.t / 1); g.position.x = lerp(B.from.x, B.to.x, k); g.position.z = lerp(B.from.z, B.to.z, k); const lo2 = locate(C, g.position, B.li); g.position.y = C.groundY(lo2.i, lo2.d) + Math.sin(k * Math.PI) * 7; body.position.y = 0; body.rotation.x = -.5 + k; walk(.3);
    if (k >= 1) { B.st = 'tired'; B.t = 0; B.inv = false; sBoom(); G.shake = .55; vib(100); burst(g.position.clone().setY(g.position.y + .5), '#ffffff', 40); const ring = new T.Mesh(new T.TorusGeometry(1, .3, 6, 44), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, blending: T.AdditiveBlending })); ring.rotation.x = Math.PI / 2; ring.position.copy(g.position).setY(g.position.y + .3); G.scene.add(ring); G.waves = G.waves || []; G.waves.push({ m: ring, r: 1, c: ring.position.clone(), hit: false });
      if (dist < 3) hurt(20, g.position); } }
  else if (B.st === 'tired') { walk(0); body.rotation.x = .7; body.position.y = -.4 + Math.sin(t * 10) * .05; B.eyes.forEach(e => e.scale.setScalar(.35)); if (B.t > 1.8) { B.st = 'stalk'; B.t = 0; body.position.y = 0; B.eyes.forEach(e => e.scale.setScalar(.6)); B.leapT = (5 + Math.random() * 2) / D.spd; } }
  if (B.st !== 'leap' && dist < 1.8 && (B.cd = (B.cd || 0) - dt) <= 0) { B.cd = 1; hurt(12, g.position); }
  bossFx(dt); const fk = B.hurt > 0 ? .9 : 0; B.skin.emissive.setRGB(fk, fk, fk); G.ui.querySelector('.boss .bar i').style.width = Math.max(0, B.hp / B.max * 100) + '%'; }
function lobisomemReset(dead) { const B = G.boss; if (!B) return; if (!dead) { B.st = 'stalk'; B.t = 0; B.inv = false; B.body.position.y = 0; B.g.position.copy(B.ctr); B.howlT = 5; B.leapT = 3; } }
function neveTick(dt) { const P = G.pl, t = G.t, C = G.C;
  if (G.W && !G.snowSet) { G.snowSet = 1; G.W.snowAcc = 1; }
  G.onIce = !P.wet && C.ices.some(l => Math.hypot(P.p.x - l.x, P.p.z - l.z) < l.r && P.p.y - 1.05 < l.y + .3);
  if (G.flakes) { const a = G.flakes.geometry.attributes.position, wind = G.W ? G.W.wind : .3, bz = (G.blizz || 0) > 0 ? 3 : 1; for (let k = 0; k < a.count; k++) { let y = a.getY(k) - dt * (1.2 + (k % 4) * .25) * bz, x = a.getX(k) + Math.sin(t * .8 + k) * dt * .5 + wind * dt * 2 * bz; if (y < 0) y = 22; if (x > 23) x -= 46; a.setXYZ(k, x, y, a.getZ(k)); } a.needsUpdate = true; G.flakes.position.set(P.p.x, P.p.y - 8, P.p.z); }
  if (G.blizz > 0) { G.blizz -= dt; if (G.scene.fog) G.scene.fog.density += .05 * Math.min(1, G.blizz); }
}

/* ================= missões secundárias e acessórios do Lume ================= */
const SM = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .6 }, o || {}));
const SIDE = {
  cave: { npc: 'tito', n: 3, it: 'pepita', its: 'pepitas de ouro', ace: 'capacete', col: '#ffd040', mk: () => { const m = new T.Mesh(new T.DodecahedronGeometry(.22, 0), SM('#ffcc40', { metalness: .9, roughness: .25, emissive: '#6a4a00', emissiveIntensity: .4 })); m.scale.set(1.2, .8, 1); return m; },
    offer: ['Ah, e antes que eu esqueça... deixei cair três pepitas de ouro pela caverna!', 'Se achar, me traga. Eu te dou o meu capacete de mineiro, com lanterninha e tudo.'], thanks: ['As minhas pepitas! Você é demais. Tome, o capacete agora é seu!'] },
  forest: { npc: 'capi', n: 3, it: 'ovinho', its: 'ovinhos do Pipoca', ace: 'flores', col: '#9fd8ff', mk: () => { const m = new T.Mesh(new T.SphereGeometry(.16, 12, 10), SM('#bfe6ff', { roughness: .5 })); m.scale.set(1, 1.3, 1); return m; },
    offer: ['Ah, mais uma coisa... o vento derrubou três ovinhos azuis do ninho do Pipoca!', 'Se você trouxer de volta, eu te faço uma coroa de flores bem bonita.'], thanks: ['Todos os ovinhos! O Pipoca está pulando de alegria. Aqui está a sua coroa de flores!'] },
  vila: { npc: 'gali', n: 5, it: 'pintinho', its: 'pintinhos', ace: 'palha', col: '#ffe060', mk: () => { const g = new T.Group(), y = SM('#ffe050', { roughness: .9 }); const b = new T.Mesh(new T.SphereGeometry(.18, 10, 8), y); g.add(b); const h = new T.Mesh(new T.SphereGeometry(.12, 10, 8), y); h.position.set(0, .2, .08); g.add(h); const bk = new T.Mesh(new T.ConeGeometry(.04, .08, 5), SM('#ff9020')); bk.rotation.x = Math.PI / 2; bk.position.set(0, .2, .22); g.add(bk); return g; },
    offer: ['E tem mais: cinco pintinhos meus fugiram com o susto do Saci!', 'Traga eles de volta e eu te dou um chapéu de palha de festa junina.'], thanks: ['Piu piu piu! Todos os meus pintinhos! Tome, o chapéu de palha é seu!'] },
  pantano: { npc: 'sapo', n: 4, it: 'flor de lótus', its: 'flores de lótus', ace: 'laco', col: '#ff9ad0', mk: () => { const g = new T.Group(); for (let k = 0; k < 6; k++) { const p = new T.Mesh(new T.SphereGeometry(.12, 8, 6), SM('#ffb0d8', { emissive: '#ff5aa8', emissiveIntensity: .3 })); p.scale.set(.5, .3, 1.2); p.position.set(Math.cos(k) * .1, .05, Math.sin(k) * .1); p.rotation.y = -k; p.rotation.x = -.6; g.add(p); } const c = new T.Mesh(new T.SphereGeometry(.06, 8, 6), SM('#ffe060')); c.position.y = .08; g.add(c); return g; },
    offer: ['Croac! Quer me ajudar com mais uma coisinha?', 'Quero dar quatro flores de lótus para a Dona Garça. Elas ficam espalhadas pelo pântano.', 'Me traga e eu te dou um laço de flor rosa.'], thanks: ['Que lindas! A Dona Garça vai adorar. Aqui está o seu laço!'] },
  vulcao: { npc: 'coru', n: 3, it: 'ovo de coruja', its: 'ovos de coruja', ace: 'oculos', col: '#fff0e0', mk: () => { const m = new T.Mesh(new T.SphereGeometry(.17, 12, 10), SM('#f8f0e4', { roughness: .4 })); m.scale.set(1, 1.25, 1); return m; },
    offer: ['Uhu... um favor, pequena chama? Os tremores do vulcão rolaram três ovos meus para longe!', 'Eles precisam de um ninho quentinho, não de lava! Me traga e eu te dou óculos de proteção.'], thanks: ['Meus ovinhos, sãos e salvos! Tome, esses óculos aguentam até o calor do vulcão.'] },
  neve: { npc: 'quati', n: 5, it: 'pinhão', its: 'pinhões', ace: 'gorro', col: '#c8803a', mk: () => { const m = new T.Mesh(new T.ConeGeometry(.08, .32, 8), SM('#a8602a', { roughness: .5 })); m.rotation.z = .4; return m; },
    offer: ['Ei, ei! Antes de ir... eu juntei cinco pinhões para o inverno e o vento espalhou tudo!', 'Me traga os pinhões e eu te dou um gorro de lã igual ao meu.'], thanks: ['Pinhões! Agora o inverno vai ser gostoso. Tome o gorro, ele é quentinho!'] } };
const ACES = { nada: ['Nenhum', '—'], capacete: ['Capacete de mineiro', '⛑️', 'Missão do Tito (caverna)'], flores: ['Coroa de flores', '🌸', 'Missão da Dona Capivara (floresta)'], palha: ['Chapéu de palha', '👒', 'Missão da Dona Galinha (vila)'], saci: ['Gorro do Saci', '🔴', 'Vença o Saci'],
  laco: ['Laço de flor', '🎀', 'Missão do Seu Cururu (pântano)'], oculos: ['Óculos de proteção', '🥽', 'Missão da Dona Coruja (vulcão)'], gorro: ['Gorro de lã', '🧶', 'Missão do Seu Quati (serra)'], coroa: ['Coroa da Luz', '👑', 'Termine todas as regiões'] };
function acesTem() { const s = sv(), l = ['nada'].concat(s.aces || []); if (s.vila && !l.includes('saci')) l.push('saci'); if ((s.neve || s.cerrado) && !l.includes('coroa')) l.push('coroa'); return l; }
function aceMesh(id) { const g = new T.Group();
  if (id === 'capacete') { const h = new T.Mesh(new T.SphereGeometry(.3, 18, 10, 0, 6.28, 0, Math.PI / 2), SM('#f0c020', { roughness: .35, metalness: .2 })); g.add(h); const br = new T.Mesh(new T.TorusGeometry(.3, .03, 6, 24), SM('#d0a010')); br.rotation.x = Math.PI / 2; g.add(br); const lp = new T.Mesh(new T.CylinderGeometry(.07, .08, .08, 12), SM('#ffffff', { emissive: '#fff0a0', emissiveIntensity: 1.5 })); lp.rotation.x = Math.PI / 2; lp.position.set(0, .16, .28); g.add(lp); const gl = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,240,170'), color: '#fff0a0', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); gl.scale.setScalar(.6); gl.position.copy(lp.position); g.add(gl); }
  else if (id === 'flores') { const r = new T.Mesh(new T.TorusGeometry(.26, .04, 6, 24), SM('#3a8a3a')); r.rotation.x = Math.PI / 2; g.add(r); ['#ff6aa8', '#ffe040', '#ffffff', '#b07aff', '#ff8a40', '#ff6aa8', '#ffe040'].forEach((c, k) => { const f = new T.Mesh(new T.SphereGeometry(.07, 8, 6), SM(c, { emissive: c, emissiveIntensity: .2 })); const a = k / 7 * 6.28; f.position.set(Math.cos(a) * .26, .03, Math.sin(a) * .26); g.add(f); }); }
  else if (id === 'palha') { const st = SM('#e8c870', { roughness: .9 }); const b = new T.Mesh(new T.CylinderGeometry(.55, .55, .03, 24), st); g.add(b); const c = new T.Mesh(new T.CylinderGeometry(.24, .28, .24, 18), st); c.position.y = .13; g.add(c); const bd = new T.Mesh(new T.CylinderGeometry(.285, .285, .06, 18), SM('#d02a2a')); bd.position.y = .05; g.add(bd); }
  else if (id === 'saci') { const c = new T.Mesh(new T.ConeGeometry(.26, .6, 16), SM('#d81e1e', { roughness: .7 })); c.position.set(0, .26, 0); c.rotation.z = -.35; g.add(c); }
  else if (id === 'laco') { const m = SM('#ff7ab8', { emissive: '#ff3a90', emissiveIntensity: .2 }); for (const s of [-1, 1]) { const w = new T.Mesh(new T.ConeGeometry(.14, .3, 10), m); w.rotation.z = s * Math.PI / 2; w.position.x = s * .15; g.add(w); } const k = new T.Mesh(new T.SphereGeometry(.07, 8, 6), m); g.add(k); g.position.y = .05; }
  else if (id === 'oculos') { const fr = SM('#2a2a30', { metalness: .6 }), ln = new T.MeshStandardMaterial({ color: '#ff9a30', emissive: '#ff6a10', emissiveIntensity: .4, transparent: true, opacity: .7, metalness: .5, roughness: .1 }); for (const s of [-1, 1]) { const r = new T.Mesh(new T.TorusGeometry(.11, .025, 6, 18), fr); r.position.set(s * .13, 0, 0); g.add(r); const l = new T.Mesh(new T.CircleGeometry(.1, 16), ln); l.position.set(s * .13, 0, .005); g.add(l); } const st = new T.Mesh(new T.BoxGeometry(.5, .04, .02), fr); st.position.z = -.02; g.add(st); g.userData.front = 1; }
  else if (id === 'gorro') { const c = new T.Mesh(new T.ConeGeometry(.27, .42, 18), SM('#3a6ad8', { roughness: .95 })); c.position.y = .2; g.add(c); const b = new T.Mesh(new T.TorusGeometry(.26, .06, 8, 24), SM('#f4f4f4', { roughness: 1 })); b.rotation.x = Math.PI / 2; b.position.y = .02; g.add(b); const p = new T.Mesh(new T.SphereGeometry(.09, 10, 8), SM('#ffffff', { roughness: 1 })); p.position.y = .44; g.add(p); }
  else if (id === 'coroa') { const gold = SM('#ffd24a', { metalness: .9, roughness: .2, emissive: '#6a4a00', emissiveIntensity: .3 }), b = new T.Mesh(new T.CylinderGeometry(.27, .27, .12, 20, 1, true), gold); b.material.side = T.DoubleSide; g.add(b); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28, s = new T.Mesh(new T.ConeGeometry(.06, .18, 5), gold); s.position.set(Math.cos(a) * .27, .14, Math.sin(a) * .27); g.add(s); const j = new T.Mesh(new T.SphereGeometry(.035, 8, 6), SM(['#4ad8ff', '#ff4a8a', '#7aff6a'][k % 3], { emissive: ['#4ad8ff', '#ff4a8a', '#7aff6a'][k % 3], emissiveIntensity: .8 })); j.position.set(Math.cos(a) * .28, .04, Math.sin(a) * .28); g.add(j); } }
  else if (id === 'couro') { const c = SM('#7a4a22', { roughness: .75 }), b = new T.Mesh(new T.CylinderGeometry(.5, .5, .03, 24), c); b.position.y = .02; g.add(b); const cr = new T.Mesh(new T.CylinderGeometry(.22, .28, .26, 16), c); cr.position.y = .15; g.add(cr); const fx = new T.Mesh(new T.TorusGeometry(.26, .025, 6, 20), SM('#3a2010')); fx.rotation.x = Math.PI / 2; fx.position.y = .07; g.add(fx); const st = new T.Mesh(new T.CircleGeometry(.07, 5), SM('#ffd24a', { metalness: .8, roughness: .3, side: T.DoubleSide })); st.position.set(0, .16, .25); g.add(st); }
  return g; }
function aceApply() { if (!G || !G.pl) return; const L = G.pl.lume; if (L.ace) { L.ace.parent && L.ace.parent.remove(L.ace); L.ace = null; } const id = sv().ace || 'nada'; if (id === 'nada' || !acesTem().includes(id)) return; const m = aceMesh(id); L.ace = m;
  if ((G.forma || 'lume') === 'lume') { if (m.userData.front) { m.position.set(0, .3, .5); m.scale.setScalar(1.25); } else m.position.y = .92; L.g.add(m); } else { m.scale.setScalar(1.6); if (m.userData.front) m.position.set(0, .1, .3); else m.position.y = .45; L.fl.add(m); } }
function sideInit(G) { const D = SIDE[G.reg]; G.side = null; if (!D) return; const st = (sv().side || {})[G.reg] || {}, C = G.C, got = st.got || [], seed = { cave: 7, forest: 17, vila: 27, pantano: 37, vulcao: 47, neve: 57 }[G.reg] || 3; G.side = { D, items: [] }; if (st.done) return;
  for (let k = 0; k < D.n; k++) { if (got.includes(k)) continue; let u = .06 + (k + .5) / D.n * .62 + (hsh(k + seed) - .5) * .05, sd = hsh(k + seed + 1) < .5 ? -1 : 1, i = Math.round(u * (C.N - 1)), s = C.S[i], d = sd * s.w * (.45 + hsh(k + seed + 2) * .35), p = place(C, u, d, k % 3 === 2 ? 3.6 : .6);
    for (const l of (C.lavas || [])) if (Math.hypot(p.x - l.x, p.z - l.z) < l.r + 1) { d = -d; p = place(C, u, d, k % 3 === 2 ? 3.6 : .6); }
    const w = waterAt(p); if (w && p.y < w.y + .5) p.y = w.y + .5;
    const g = new T.Group(), m = D.mk(); g.add(m); const gl = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: D.col, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .55 })); gl.scale.setScalar(1.3); g.add(gl); g.position.copy(p); G.scene.add(g); G.side.items.push({ k, g, m, gl, y0: p.y }); } }
function sideTick(dt) { const S = G.side; if (!S) return; const P = G.pl, t = G.t; S.items.forEach(it => { if (it.got) return; it.m.rotation.y = t * 1.5 + it.k; it.g.position.y = it.y0 + Math.sin(t * 2 + it.k) * .12; it.gl.material.opacity = .4 + .25 * Math.sin(t * 3 + it.k);
    if (S.D.it === 'pintinho' && (it.pip = (it.pip || 2 + it.k) - dt) <= 0) { it.pip = 3 + Math.random() * 4; if (it.g.position.distanceTo(P.p) < 16) { tone(2400, 2800, .07, .03, 'sine'); setTimeout(() => tone(2500, 2900, .06, .025, 'sine'), 120); } }
    if (it.g.position.distanceTo(P.p) < 1.7) { it.got = true; G.scene.remove(it.g); let n = 0, on = false; lsave(s => { s.side = s.side || {}; const r = s.side[G.reg] = s.side[G.reg] || {}; r.got = (r.got || []).concat(it.k); n = r.got.length; on = !!r.on; }); sChime(4); burst(it.g.position, S.D.col, 18); vib(30);
      const nm = SIDE[G.reg].its; toast('⭐ ' + nm.charAt(0).toUpperCase() + nm.slice(1) + ': ' + n + '/' + S.D.n + (n >= S.D.n ? ' — volte para falar com ' + (G.npcs.find(z => z.id === S.D.npc) || { n: 'o amigo' }).n : '')); questText(); } }); }
function sideLines(id, lines) { const D = SIDE[G.reg]; if (!D || D.npc !== id) return lines; const st = (sv().side || {})[G.reg] || {}; if (st.done) return lines; const n = (st.got || []).length;
  if (n >= D.n) { lsave(s => { s.side[G.reg].done = 1; s.side[G.reg].on = 1; s.aces = (s.aces || []).concat(D.ace); if (!s.ace || s.ace === 'nada') s.ace = D.ace; }); setTimeout(() => { aceApply(); msg('Novo acessório: ' + ACES[D.ace][0] + '!', 'Troque em Pausa → Lume', 2600); sChime(7); burst(G.pl.p, '#ffe080', 40); }, 300); diaryAdd('missao'); questText(); return lines.concat(D.thanks); }
  if (!st.on) { lsave(s => { s.side = s.side || {}; (s.side[G.reg] = s.side[G.reg] || {}).on = 1; }); setTimeout(questText, 100); return lines.concat(D.offer); }
  return lines.concat(['Ainda faltam ' + (D.n - n) + ' ' + D.its + '. Procure o brilho!']); }
function sideText() { const D = SIDE[G.reg]; if (!D) return ''; const st = (sv().side || {})[G.reg] || {}; if (!st.on || st.done) return ''; const n = (st.got || []).length; return n >= D.n ? '⭐ Leve as ' + D.its + ' de volta' : '⭐ ' + D.its.charAt(0).toUpperCase() + D.its.slice(1) + ': ' + n + '/' + D.n; }

DIARIO.push(['sombra', 'Sombra rastejante', 'A sombra mais comum. Antes de dar o bote, os olhos brilham e a boca se abre: é a hora de desviar ou acertar primeiro!'], ['morcego', 'Morcego de sombra', 'Voa em círculos lá no alto. Quando guincha e os olhos acendem, mergulha em linha reta. Saia da frente!'], ['bruto', 'Brutamontes', 'Sombra enorme e lenta. Levanta os braços e bate no chão: a onda só pega quem está no chão, então voe!']);
CONQ.push(['⚔️', 'Caçador de sombras', 'Derrote 50 sombras', s => (s.kills || 0) >= 50], ['🦇', 'Pega-morcego', 'Derrote 10 morcegos de sombra', s => (s.morcegos || 0) >= 10], ['🗿', 'Gigante no chão', 'Derrote um brutamontes', s => (s.brutos || 0) >= 1], ['💯', 'Luz incansável', 'Derrote 200 sombras', s => (s.kills || 0) >= 200]);
const SIDE_REG = ['cave', 'forest', 'vila', 'pantano', 'vulcao', 'neve'];
function missoesPanel() { const s = sv(), sd = s.side || {}; subPanel('Missões dos amigos', '<p>⭐ ' + SIDE_REG.filter(r => (sd[r] || {}).done).length + ' de ' + SIDE_REG.length + ' completas</p><div class="diary">' + SIDE_REG.map(r => { const D = SIDE[r], st = sd[r] || {}, n = (st.got || []).length, a = ACES[D.ace];
  return '<div' + (st.on ? '' : ' class="no"') + '><b>' + (st.done ? '✅ ' : st.on ? '⭐ ' : '❔ ') + REG[r].name + '</b><span>' + (st.done ? 'Completa! Ganhou: ' + a[1] + ' ' + a[0] : st.on ? 'Ache ' + D.n + ' ' + D.its + ' (' + n + '/' + D.n + '). Prêmio: ' + a[1] + ' ' + a[0] : 'Converse com os amigos da região para descobrir.') + '</span></div>'; }).join('') + '</div>'); }
const CREDITOS = [['LUME', 'Um jogo da Thunderhill Games'], ['Ideia, história e direção', 'Thunderhill Games'], ['Programação, efeitos e música gerada', 'Feito em three.js com a ajuda do Claude (Anthropic)'],
  ['Personagens e animais', 'Kit "A Última Luz" (Thunderhill Games) e formas feitas no próprio jogo'], ['Pedras e texturas da caverna', '"70 Stylized Rocks" por OndyRen — CC BY 4.0'],
  ['Árvores e natureza', '"Tree low poly lowpoly" por 00amza · "Maple tree" por atrodler · "Clovers" por Studio Lab · "Stylized log and plants" por Cyril43 — todos CC BY 4.0'], ['Pacote de árvores', '"Tree pack low poly" (Nilo AI)'],
  ['Peixes', '"The Fish Particle" por Loïc Norgeot — CC BY 4.0'], ['Texturas de chão, neve, lama e rocha', 'Poly Haven — CC0'], ['Lendas brasileiras', 'Curupira, Saci, Iara, Boitatá, Lobisomem e Mula sem Cabeça: histórias que o povo conta há séculos'],
  ['Obrigado por jogar!', 'A luz voltou para todas as regiões. Mas ainda tem pena dourada, pérola e acessório escondido por aí...']];
function creditos(fromPause) { const html = '<div class="rolo"><div>' + CREDITOS.map(([h, t]) => '<h3>' + h + '</h3><p>' + t + '</p>').join('') + '</div></div>';
  if (fromPause) return subPanel('Créditos', html); lsave(x => { x.fim = 1; }); const el = G.ui.querySelector('.panel'); el.hidden = false; el.innerHTML = '<div class="wide fim"><h2>Fim... por enquanto!</h2>' + html + '</div>';
  [['Voltar ao menu', () => quit(), 1], ['Continuar explorando', () => { quit(true); setTimeout(() => start(G0dif, 'cerrado'), 50); }]].forEach(([t, f, m]) => { const b = document.createElement('button'); b.textContent = t; if (m) b.className = 'main'; b.onclick = f; el.firstChild.appendChild(b); }); [0, 4, 7, 12].forEach((n, k) => setTimeout(() => sChime(n), k * 500)); }
Object.assign(TALK, {
  guara0: ['Ah... uma luz! Faz tanto tempo que eu não vejo uma chama quentinha.', 'Eu sou a Dona Guará, a loba-guará. Moro aqui na serra desde filhote.', 'A escuridão subiu a montanha e congelou os cristais. Um deles ficou preso dentro de um bloco de gelo!', 'Para derreter o gelo, use a Chama do Boitatá bem pertinho. Ou venha correndo como cavalo e quebre tudo!', 'E cuidado no lago congelado: o gelo é liso, você escorrega.'],
  guara1: ['Ainda tem cristal apagado. Um está no meio do lago gelado, outro no alto de uma pedra e outro dentro do bloco de gelo.', 'Quando sentir frio, descanse perto das fogueiras.'],
  guara2: ['A serra brilha de novo... e o Seu Lobato voltou para casa. Obrigada, pequena chama.'],
  quati0: ['Ei, ei! Uma luz! Eu sou o Seu Quati.', 'Lá em cima mora o Lobisomem. Mas sabe de uma coisa? Ele é o Seu Lobato, o lenhador da serra!', 'A escuridão pegou ele numa noite de lua cheia e ele ficou preso na forma de lobo.', 'Quando ele uivar, voe por cima da onda. Quando ele se agachar, ele vai pular em você: saia de baixo!', 'Depois do pulo ele fica cansado. É a hora de acertar!'],
  quati1: ['O portão de gelo abriu! Vá lá e devolva a luz para o Seu Lobato.'],
  quati2: ['O Seu Lobato voltou a ser gente! Ele até prometeu fazer pinhão na brasa para todo mundo.'] });
MUS.neve = { root: 330, sc: [0, 2, 3, 5, 7, 8, 10], bpm: 66, w: 'triangle' };
DIARIO.push(['guara', 'Dona Guará', 'Loba-guará de pernas compridas. Conhece todos os caminhos da serra.'], ['quati', 'Seu Quati', 'Quati falante de gorro de lã. Junta pinhões para o inverno.'], ['lobisomem', 'Lobisomem', 'Na verdade é o Seu Lobato, lenhador da serra, preso na forma de lobo pela escuridão.'],
  ['missao', 'Missões dos amigos', 'Os amigos de cada região pedem ajuda para achar coisas perdidas. Em troca, dão acessórios para o Lume.']);
CONQ.push(['🐺', 'Uivo silenciado', 'Termine a Serra Gelada do Lobisomem', s => !!s.neve], ['⭐', 'Bom vizinho', 'Complete 3 missões dos amigos', s => SIDE_REG.filter(r => ((s.side || {})[r] || {}).done).length >= 3],
  ['🌟', 'Amigo de todos', 'Complete todas as missões dos amigos', s => SIDE_REG.every(r => ((s.side || {})[r] || {}).done)], ['🎩', 'Estiloso', 'Ganhe 5 acessórios', () => acesTem().length - 1 >= 5], ['👑', 'A última luz', 'Veja o final do jogo', s => !!s.fim]);
ORDEM.push('neve');

/* ================= monstros de sombra realistas: sombra, morcego e brutamontes ================= */
const MU = { t: { value: 0 } };
const MSKIN = { cave: ['#120a1c', '#8a3aff', '#ff3355'], forest: ['#0c1608', '#6aff3a', '#ffcc22'], vila: ['#1a0c08', '#ff7a2a', '#ff3355'], pantano: ['#0a1610', '#3affb0', '#d4ff3a'], vulcao: ['#1a0804', '#ff5a10', '#ffd23a'], neve: ['#0c1420', '#9fdcff', '#7af0ff'] };
function mSkin() { return MSKIN[G && G.reg] || MSKIN.cave; }
function shadowMat(col, rim, lite) { const m = new T.MeshStandardMaterial({ color: col, roughness: .55, metalness: .25, emissive: '#000000' }); m.userData.rim = new T.Color(rim);
  if (!lite) { const u = { uRim: { value: m.userData.rim }, uT: MU.t }; m.userData.u = u; m.onBeforeCompile = sh => { sh.uniforms.uRim = u.uRim; sh.uniforms.uT = u.uT;
    sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normal * (sin(position.y * 7. + uT * 3.1 + position.x * 4.) * .055 + sin(position.z * 6. - uT * 2.3) * .045);');
    sh.fragmentShader = 'uniform vec3 uRim;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float rimK = pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.4); totalEmissiveRadiance += uRim * rimK * .7;'); }; m.customProgramCacheKey = () => 'sombraRim'; }
  return m; }
let BLOBT = null; function blobTex() { if (BLOBT) return BLOBT; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(.6, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); BLOBT = new T.CanvasTexture(c); return BLOBT; }
let SMOKT = null; function smokeTex() { if (SMOKT) return SMOKT; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); for (let k = 0; k < 9; k++) { const px = 20 + Math.random() * 24, py = 20 + Math.random() * 24, r = 10 + Math.random() * 14, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); } SMOKT = new T.CanvasTexture(c); return SMOKT; }
function tendril(mat, len, segs, thick) { const root = new T.Group(); let par = root; const parts = []; for (let k = 0; k < segs; k++) { const l = len / segs, r0 = thick * (1 - k / segs), r1 = thick * (1 - (k + 1) / segs) + .01, m = new T.Mesh(new T.CylinderGeometry(r1, r0, l, 6), mat); m.position.y = -l / 2; const j = new T.Group(); j.add(m); j.position.y = k ? -l : 0; par.add(j); parts.push(j); par = j; }
  const tip = new T.Group(); tip.position.y = -len / segs; par.add(tip); for (let c = 0; c < 3; c++) { const cl = new T.Mesh(new T.ConeGeometry(thick * .35, thick * 2.2, 4), mat); cl.rotation.set(Math.PI + (c - 1) * .45, 0, (c - 1) * .5); cl.position.set((c - 1) * thick * .5, -thick, 0); tip.add(cl); } return { root, parts }; }
function makeShadow(scale = 1, vr, kind = 'sombra') { const lite = G.q === 'low', [col, rim, eye] = mSkin(), g = new T.Group(), body = new T.Group(); g.add(body);
  const core = new T.Mesh(shadowGeo, shadowMat(col, vr ? '#6aff3a' : rim, lite)); body.add(core); core.userData.em = '#000000';
  if (!lite) { const veil = new T.Mesh(shadowGeo, new T.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: .32, side: T.BackSide, depthWrite: false })); veil.scale.setScalar(1.16); body.add(veil); }
  if (vr) { const tm = new T.MeshStandardMaterial({ color: '#3a2a12' }); for (let k = 0; k < 12; k++) { const t = new T.Mesh(new T.ConeGeometry(.08, .45, 5), tm), a = Math.random() * 6.28, b = .3 + Math.random() * 1.6; t.position.set(Math.sin(b) * Math.cos(a) * .8, Math.cos(b) * .85, Math.sin(b) * Math.sin(a) * .8); t.lookAt(t.position.clone().multiplyScalar(2)); t.rotateX(Math.PI / 2); body.add(t); } }
  if (G.reg === 'neve' || G.reg === 'vulcao') { const sm = new T.MeshStandardMaterial({ color: G.reg === 'neve' ? '#dff4ff' : '#2a1a14', emissive: G.reg === 'neve' ? '#4a8ab8' : '#ff4a10', emissiveIntensity: G.reg === 'neve' ? .2 : .6, roughness: .2, flatShading: true }); for (let k = 0; k < 9; k++) { const s = new T.Mesh(new T.ConeGeometry(.07, .5 + Math.random() * .3, 4), sm), a = k * 2.4, b = .4 + (k % 3) * .35; s.position.set(Math.sin(b) * Math.cos(a) * .78, Math.cos(b) * .8, Math.sin(b) * Math.sin(a) * .78 - .1); s.lookAt(s.position.clone().multiplyScalar(2)); s.rotateX(Math.PI / 2); body.add(s); } }
  // olhos com pupila em fenda e boca que se abre
  const eM = new T.MeshBasicMaterial({ color: eye }), pM = new T.MeshBasicMaterial({ color: '#000000' }), eyes = []; for (const s of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(.11, 10, 8), eM); e.scale.set(1.5, .75, .6); e.position.set(s * .27, .2, .7); e.rotation.z = s * -.35; body.add(e); const pu = new T.Mesh(new T.SphereGeometry(.05, 6, 5), pM); pu.scale.set(.35, 1.4, .5); pu.position.set(0, 0, .08); e.add(pu); eyes.push(e); }
  const maw = new T.Group(); maw.position.set(0, -.12, .7); body.add(maw); const mawIn = new T.Mesh(new T.SphereGeometry(.2, 10, 6, 0, 6.28, 0, Math.PI / 2), new T.MeshBasicMaterial({ color: eye, transparent: true, opacity: .55 })); mawIn.rotation.x = Math.PI; mawIn.scale.set(1.4, .35, .4); maw.add(mawIn);
  const tM = new T.MeshStandardMaterial({ color: '#e8e0d0', roughness: .3 }); for (let k = 0; k < 6; k++) { const t = new T.Mesh(new T.ConeGeometry(.025, .09, 4), tM); t.position.set((k - 2.5) * .085, -.02, .06); t.rotation.x = Math.PI; maw.add(t); }
  const gl = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: eye, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .55 })); gl.scale.set(2, 1.1, 1); gl.position.set(0, .2, .75); body.add(gl);
  // braços de tentáculo com garras
  const arms = []; const armM = shadowMat(col, rim, true), aL = kind === 'bruto' ? 1.5 : kind === 'morcego' ? .6 : 1.1; if (kind !== 'morcego' || !lite) for (const s of [-1, 1]) { const a = tendril(armM, aL, lite ? 2 : 3, kind === 'bruto' ? .2 : .12); a.root.position.set(s * .62, -.05, .25); a.root.rotation.z = s * .5; body.add(a.root); a.s = s; arms.push(a); }
  // asas do morcego
  const wings = []; if (kind === 'morcego') { const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(1.6, .5); sh.quadraticCurveTo(1.4, .1, 1.5, -.25); sh.quadraticCurveTo(1.1, -.05, 1.05, -.4); sh.quadraticCurveTo(.7, -.15, .6, -.45); sh.quadraticCurveTo(.35, -.15, 0, -.3); const wg = new T.ShapeGeometry(sh), wm = new T.MeshStandardMaterial({ color: col, emissive: rim, emissiveIntensity: .15, side: T.DoubleSide, transparent: true, opacity: .92, roughness: .7 });
    for (const s of [-1, 1]) { const w = new T.Mesh(wg, wm); w.scale.set(s * 1.1, 1.1, 1); w.position.set(s * .5, .25, -.1); const p = new T.Group(); p.add(w); p.position.set(0, 0, 0); body.add(p); p.s = s; wings.push(p); w.rotation.x = -.2; } core.scale.set(.7, .7, .8); }
  if (kind === 'bruto') { const hm = new T.MeshStandardMaterial({ color: '#1a1418', roughness: .35, metalness: .3, flatShading: true }); for (const s of [-1, 1]) { const h = new T.Mesh(new T.ConeGeometry(.16, .9, 5), hm); h.position.set(s * .5, .75, .2); h.rotation.set(-.4, 0, s * -.55); body.add(h); const sp = new T.Mesh(new T.ConeGeometry(.2, .6, 5), hm); sp.position.set(s * .7, .45, -.15); sp.rotation.z = s * -1; body.add(sp); } }
  const blob = new T.Mesh(new T.PlaneGeometry(2.4, 2.4), new T.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false })); blob.rotation.x = -Math.PI / 2; G.scene.add(blob);
  const smoke = []; const n = lite ? 2 : 6; for (let k = 0; k < n; k++) { const s = new T.Sprite(new T.SpriteMaterial({ map: smokeTex(), color: '#05030a', transparent: true, depthWrite: false, opacity: 0 })); G.scene.add(s); smoke.push({ s, t: k / n * 1.6 }); }
  g.scale.setScalar(scale); g.traverse(o => { if (o.isMesh) o.castShadow = !lite; }); return { g, body, core, eyes, maw, arms, wings, blob, smoke, gl, kind, sc: scale }; }
function spawnShadow(u, d, near, vr, kind) { const { C, D, scene } = G; if (!kind) { const r = Math.random(), f = G.reg === 'cave' ? 0 : 1; kind = near ? 'sombra' : r < .08 * f + .03 ? 'bruto' : r < .38 ? 'morcego' : 'sombra'; }
  const sc = kind === 'bruto' ? 1.75 : kind === 'morcego' ? .75 : .9 + Math.random() * .4, s = makeShadow(sc, vr, kind), p = near ? near.clone() : place(C, u, d, 1.4); s.g.position.copy(p); scene.add(s.g);
  G.enemies.push({ ...s, p: s.g.position, home: p.clone(), hp: (kind === 'bruto' ? 6 : kind === 'morcego' ? 2 : 3) * D.ehp, max: (kind === 'bruto' ? 6 : kind === 'morcego' ? 2 : 3) * D.ehp, st: 'idle', t: Math.random() * 3, cd: 1 + Math.random(), li: locate(C, p).i, hurt: 0, wob: Math.random() * 6, heavy: kind === 'bruto' }); const E = G.enemies[G.enemies.length - 1]; if (!near && kind === 'sombra' && Math.random() < .35) { E.st = 'hidden'; E.g.visible = false; E.peek = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: mSkin()[2], transparent: true, depthWrite: false, blending: T.AdditiveBlending })); E.peek.scale.set(.9, .3, 1); scene.add(E.peek); } }
function enemyTick(e, dt) { const P = G.pl, C = G.C, D = G.D; e.t += dt; e.cd -= dt; e.wob += dt * 3; e.st0 = (e.st0 || 0) + dt; rockPush(e.p, .7 * e.sc, e.p.y - 1.1); const lo2 = confine(C, e.p, .8, e.li); e.li = lo2.i; const gy = C.groundY(lo2.i, lo2.d), gyE = gy + 1.1 * Math.max(1, e.sc * .85);
  const toP = P.p.clone().sub(e.p), dist = toP.length(), flat = toP.clone().setY(0), fd = flat.length() || 1, sp = 3.4 * D.spd * (G.W ? G.W.fx.espd : 1) * (e.kind === 'bruto' ? .55 : e.kind === 'morcego' ? 1.25 : 1), see = dist < (G.W ? G.W.fx.det : 13) * (e.kind === 'morcego' ? 1.3 : 1) && !G.dead && Math.abs(P.li - e.li) < 60;
  const face = (dir, k = 8) => { const a = Math.atan2(dir.x, dir.z); e.g.rotation.y += Math.atan2(Math.sin(a - e.g.rotation.y), Math.cos(a - e.g.rotation.y)) * Math.min(1, dt * k); }, go = (st) => { e.st = st; e.st0 = 0; };
  let hy = gyE + Math.sin(e.wob) * .2, eyeK = 1, maw = .15, armUp = 0;
  if (e.st === 'hidden') { e.blob.position.set(e.p.x, gy + .04, e.p.z); e.blob.scale.setScalar(1.6 + Math.sin(e.t * 2) * .1); e.blob.material.opacity = .95; e.peek.position.set(e.p.x, gy + .25, e.p.z); e.peek.material.opacity = (e.t % 4) < .2 ? .1 : .8; e.smoke.forEach(m => m.s.material.opacity = 0);
    if (dist < 7 && !G.dead) { e.st = 'rise'; e.st0 = 0; e.g.visible = true; e.p.y = gy - 1; G.scene.remove(e.peek); burst(e.p.clone().setY(gy + .3), '#000000', 24); burst(e.p.clone().setY(gy + .3), mSkin()[1], 12); noiseHit(.5, 300, .25); tone(160, 60, .5, .12, 'sawtooth'); } return; }
  if (e.st === 'rise') { e.p.y = lerp(e.p.y, gyE + .4, Math.min(1, dt * 7)); face(flat, 10); e.body.rotation.x = -.3; shadowLive(e, dt, gy, 2, 1, 1); if (e.st0 > .6) { e.st = 'wind'; e.st0 = 0; e.body.rotation.x = 0; } return; }
  if (e.st === 'wind') { const T0 = (e.kind === 'bruto' ? .8 : e.kind === 'morcego' ? .55 : .5) / Math.max(.6, D.spd); eyeK = 1.8; maw = 1; armUp = 1; face(flat, 12); if (e.kind === 'morcego') hy = e.p.y + dt * 1.5; e.body.rotation.x = -.25;
    if (e.st0 > T0) { e.lock = (e.kind === 'morcego' ? toP.clone() : flat.clone()).normalize(); e.hit = false; go(e.kind === 'bruto' ? 'slam' : 'lunge'); if (e.kind !== 'bruto') tone(e.kind === 'morcego' ? 1400 : 300, e.kind === 'morcego' ? 600 : 120, .25, .07, 'sawtooth'); } }
  else if (e.st === 'lunge') { const v = e.kind === 'morcego' ? 15 : 13; e.p.addScaledVector(e.lock, v * dt); maw = 1; e.body.rotation.x = .35; if (e.kind === 'morcego') hy = e.p.y; if (!e.hit && dist < 1.6 * e.sc + .4) { e.hit = true; hurt(e.kind === 'morcego' ? 10 : 14, e.p); } if (e.st0 > (e.kind === 'morcego' ? .55 : .28)) { go('rec'); e.cd = (e.kind === 'morcego' ? 2.2 : 1.4) / D.spd; } }
  else if (e.st === 'slam') { armUp = -1; e.body.rotation.x = .4; if (!e.hit && e.st0 > .12) { e.hit = true; sBoom(); G.shake = Math.max(G.shake || 0, dist < 12 ? .35 : .1); vib(50); burst(e.p.clone().setY(gy + .3), mSkin()[1], 30); const ring = new T.Mesh(new T.TorusGeometry(1, .18, 6, 40), new T.MeshBasicMaterial({ color: mSkin()[1], transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false })); ring.rotation.x = Math.PI / 2; ring.position.set(e.p.x, gy + .25, e.p.z); G.scene.add(ring); G.fx.push({ m: ring, t: 0, T: .45, r: 5 });
      const pl = P.p.y - (C.groundY(P.li, locate(C, P.p, P.li).d) + 1.05) < 1.3; if (fd < 5 && pl) hurt(20, e.p); } if (e.st0 > .9) { go('rec'); e.cd = 2.6 / D.spd; } }
  else if (e.st === 'rec') { e.body.rotation.x *= Math.pow(.01, dt); if (e.kind === 'morcego') hy = e.p.y + dt * 3; if (e.st0 > .6) go('chase'); }
  else if (see) { e.st = 'chase'; face(flat); if (e.kind === 'morcego') { const ang = (e.orb = (e.orb || Math.random() * 6) + dt * .9), tgt = P.p.clone().add(new V3(Math.cos(ang) * 5.5, 0, Math.sin(ang) * 5.5)), dv = tgt.sub(e.p).setY(0); if (dv.length() > .3) e.p.addScaledVector(dv.normalize(), sp * dt); hy = Math.max(gy, P.p.y - 1) + 3.2 + Math.sin(e.wob) * .4; if (e.cd <= 0 && dist < 10) go('wind'); }
    else { const want = e.kind === 'bruto' ? 3.2 : 2.6; if (fd > want) e.p.addScaledVector(flat.normalize(), sp * dt); else { const side = new V3(-flat.z, 0, flat.x).normalize(); e.p.addScaledVector(side, Math.sin(e.t * .7) * sp * .35 * dt); } if (e.cd <= 0 && fd < (e.kind === 'bruto' ? 4.2 : 3.6)) go('wind'); } e.body.rotation.x *= Math.pow(.05, dt); }
  else { e.st = 'idle'; const h = e.home.clone().add(new V3(Math.sin(e.t * .5) * 3, 0, Math.cos(e.t * .4) * 3)), dir = h.sub(e.p).setY(0); if (dir.length() > .3) { dir.normalize(); e.p.addScaledVector(dir, sp * .4 * dt); face(dir, 4); } if (e.kind === 'morcego') hy = gy + 3 + Math.sin(e.wob) * .5; }
  if (e.kb) { e.p.addScaledVector(e.kb, dt * (e.heavy ? .3 : 1)); e.kb.multiplyScalar(Math.pow(.02, dt)); if (e.kb.length() < .1) e.kb = null; }
  if (e.st !== 'lunge' || e.kind !== 'morcego') e.p.y = lerp(e.p.y, e.kind === 'morcego' ? Math.max(hy, gy + .8) : hy, Math.min(1, dt * 6)); else e.p.y = Math.max(e.p.y, gy + .6);
  shadowLive(e, dt, gy, eyeK, maw, armUp); }
// corpo vivo: respira, olhos piscam, braços e asas
function shadowLive(e, dt, gy, eyeK = 1, maw = .15, armUp = 0) { e.wob = (e.wob || 0) + (e.dead ? 0 : 0); e.t = e.t || 0;
  const s = 1 + Math.sin(e.wob * 1.3) * .06; e.core.scale.set(s * (e.kind === 'morcego' ? .7 : 1), (e.kind === 'morcego' ? .7 : 1) / s, s * (e.kind === 'morcego' ? .8 : 1)); e.hurt -= dt;
  const bl = (e.t % 3.7) < .12 ? .1 : 1; e.eyes.forEach(o => o.scale.set(1.5 * eyeK, .75 * bl * Math.min(1.4, eyeK), .6)); e.gl.material.opacity = .12 + .22 * eyeK; e.maw.scale.y = lerp(e.maw.scale.y, .2 + maw, Math.min(1, dt * 10));
  e.core.material.emissive.setRGB(e.hurt > 0 ? 1 : 0, e.hurt > 0 ? 1 : 0, e.hurt > 0 ? 1 : 0); if (e.core.material.userData.u) e.core.material.userData.u.uRim.value = e.core.material.userData.rim;
  e.arms.forEach((a, k) => { a.root.rotation.x = -.3 - armUp * 1.7 + Math.sin(e.wob + k) * .25; a.parts.forEach((p, j) => { p.rotation.x = Math.sin(e.wob * 1.4 + j * .9 + k) * .35 + (armUp < 0 ? .3 : 0); p.rotation.z = a.s * Math.sin(e.wob + j) * .15; }); });
  e.wings.forEach(w => { w.rotation.z = w.s * (Math.sin(e.t * (e.st === 'lunge' ? 4 : 13)) * .7 + (e.st === 'lunge' ? -.6 : 0)); });
  e.blob.position.set(e.p.x, gy + .04, e.p.z); const hgt = Math.max(0, e.p.y - gy); e.blob.scale.setScalar(e.sc * (1.1 - Math.min(.6, hgt * .08))); e.blob.material.opacity = Math.max(.15, .8 - hgt * .1);
  e.smoke.forEach(m => { m.t += dt; if (m.t > 1.6) { m.t = 0; m.s.position.copy(e.p).add(new V3((Math.random() - .5) * .8 * e.sc, -.3 * e.sc, (Math.random() - .5) * .8 * e.sc)); m.v = Math.random() * .5; } const k = m.t / 1.6; m.s.position.y += dt * (.6 + (m.v || 0)); m.s.scale.setScalar(e.sc * (.6 + k * 1.4)); m.s.material.opacity = Math.sin(k * Math.PI) * .45; }); }
function enemyRemove(e) { if (e.peek) G.scene.remove(e.peek); G.scene.remove(e.blob); e.smoke.forEach(m => G.scene.remove(m.s)); }
function dyingTick(dt) { if (!G.dying) return; G.dying = G.dying.filter(e => { if (!e.dt) { e.core.material.emissive.setRGB(0, 0, 0); e.core.material.color.set('#000000'); } e.dt = (e.dt || 0) + dt; const k = e.dt / .8; e.g.scale.set(e.sc * (1 + k * .5), e.sc * (1 - k * .6), e.sc * (1 + k * .5)); e.g.position.y += dt * .8; e.g.rotation.y += dt * 4; e.g.traverse(o => { if (o.material) { o.material.transparent = true; o.material.opacity = Math.min(o.material.opacity, 1 - k); } }); e.smoke.forEach(m => { m.s.position.y += dt * 1.5; m.s.material.opacity = (1 - k) * .5; m.s.scale.setScalar(e.sc * (1 + k * 2)); }); e.blob.material.opacity = (1 - k) * .5;
  if (k >= 1) { G.scene.remove(e.g); enemyRemove(e); return false; } return true; }); }
const MON_NOME = { sombra: 'sombra', morcego: 'morcego', bruto: 'bruto' };
// texturas de relevo (pele, pelo, escamas) para chefões e amigos
const NRM = {}; function nrmTex(kind) { if (NRM[kind]) return NRM[kind]; const N = 128, h = new Float32Array(N * N), P2 = Math.PI * 2 / N;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; if (kind === 'pelo') { for (let k = 1; k <= 5; k++) v += Math.sin(x * P2 * (k * 7) + Math.sin(y * P2 * k * 2 + k) * 2 + k * 1.7) / k; v += Math.sin(y * P2 * 3 + x * P2) * .3; }
      else if (kind === 'escama') { const r = Math.floor(y / 16), xx = (x + (r % 2) * 8) % 16 - 8, yy = y % 16 - 4; v = Math.max(0, 1 - Math.hypot(xx, yy * 1.2) / 9) * 1.6 + Math.sin(x * P2 * 16) * .05; }
      else { for (let k = 1; k <= 4; k++) v += Math.sin(x * P2 * k * 5 + Math.cos(y * P2 * k * 3 + k) * 1.5) * Math.sin(y * P2 * k * 4 + k * 2.1) / k; } h[y * N + x] = v; }
  const d = new Uint8Array(N * N * 4), st = kind === 'escama' ? 2.2 : kind === 'pelo' ? 1.4 : 1.1; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = (h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N]) * st, dy = (h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]) * st, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4; d[i] = (-dx / l * .5 + .5) * 255; d[i + 1] = (-dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255; }
  const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(kind === 'pele' ? 5 : 3, kind === 'pele' ? 5 : 3); t.needsUpdate = true; NRM[kind] = t; return t; }
const NPC_PELE = { tito: 'pelo', capi: 'pelo', jabu: 'escama', gali: 'pelo', bode: 'pelo', sapo: 'pele', garca: 'pelo', teiu: 'escama', coru: 'pelo', guara: 'pelo', quati: 'pelo', vovo: 'pele', pisca: 'pele' };
function realismo(G) { if (G.q === 'low') return; const env = null, done = new Set();
  const apply = (root, kind) => root && root.traverse(o => { if (!o.isMesh || !o.material || done.has(o.material)) return; const m = o.material; if (!m.isMeshStandardMaterial || m.map || m.normalMap || m.transparent || m.blending === T.AdditiveBlending) return; done.add(m); m.normalMap = nrmTex(kind); { const ns = kind === 'escama' ? .9 : kind === 'pelo' ? .5 : .28; m.normalScale = new T.Vector2(ns, ns); } if (env && !m.envMap) { m.envMap = env; m.envMapIntensity = kind === 'escama' ? .5 : .22; } m.roughness = Math.min(1, m.roughness * (kind === 'escama' ? .7 : 1.05)); m.needsUpdate = true; o.receiveShadow = true; });
  if (G.boss) apply(G.boss.g, { lobisomem: 'pelo', boitata: 'escama', iara: 'escama' }[G.R.bossId] || 'pele'); (G.npcs || []).forEach(n => apply(n.g, NPC_PELE[n.id] || 'pelo')); }
// amigos viram o rosto para o Lume quando ele chega perto
function npcLook(dt) { const P = G.pl; (G.npcs || []).forEach(n => { if (!n.g) return; if (n.ry0 == null) n.ry0 = n.g.rotation.y; const d = n.p.distanceTo(P.p), want = d < 7 && !G.bossOn ? Math.atan2(P.p.x - n.p.x, P.p.z - n.p.z) + (n.id === 'tito' ? -Math.PI / 2 : 0) : n.ry0, df = Math.atan2(Math.sin(want - n.g.rotation.y), Math.cos(want - n.g.rotation.y)); n.g.rotation.y += df * Math.min(1, dt * 3); }); }
// rastro de faíscas quando o Lume voa rápido
function trailTick(dt) { if (G.q === 'low') return; const P = G.pl, v = Math.hypot(P.v.x, P.v.y, P.v.z); G.trail = G.trail || []; if (v > 7 && (G.forma || 'lume') === 'lume' && (G.trT = (G.trT || 0) - dt) <= 0) { G.trT = .03; const s = G.trail.length < 40 ? new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: '#9ff3ff', transparent: true, depthWrite: false, blending: T.AdditiveBlending })) : G.trail.shift().s; if (!s.parent) G.scene.add(s); s.position.copy(P.p).add(new V3((Math.random() - .5) * .3, -.1 + (Math.random() - .5) * .3, (Math.random() - .5) * .3)); try { s.material.color.setHSL(flameHue(G.t), 1, .7); } catch (e) { } G.trail.push({ s, t: 0 }); }
  G.trail.forEach(o => { o.t += dt; const k = Math.min(1, o.t / .6); o.s.scale.setScalar(.35 * (1 - k) + .02); o.s.material.opacity = 1 - k; o.s.position.y -= dt * .3; }); }

/* ================= impacto: números de dano, combo, barra de vida das sombras e avisos dos amigos ================= */
const _pv = new V3();
function scr(p) { _pv.copy(p).project(G.camera); return _pv.z < 1 ? { x: (_pv.x * .5 + .5) * innerWidth, y: (-_pv.y * .5 + .5) * innerHeight } : null; }
function dmgNum(p, txt, cls) { if (!G || !G.ui) return; const el = document.createElement('div'); el.className = 'dnum ' + (cls || ''); el.textContent = txt; G.ui.appendChild(el); (G.dnums = G.dnums || []).push({ el, p: p.clone().add(new V3((Math.random() - .5) * .8, .8, 0)), t: 0 }); }
function comboHit() { if (G.cmbF === G.t) return; G.cmbF = G.t; G.combo = (G.comboT > 0 ? G.combo || 0 : 0) + 1; G.comboT = 1.6; if (G.combo > (G.comboMax || 0)) G.comboMax = G.combo; const el = G.ui.querySelector('.combo'); if (G.combo >= 2) tone(520 * Math.pow(2, Math.min(G.combo, 12) / 12), 520 * Math.pow(2, Math.min(G.combo, 12) / 12), .12, .05, 'triangle'); if (G.combo >= 3) { el.textContent = G.combo + ' golpes!'; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); el.style.opacity = 1; if (G.combo === 10) { lsave(x => { x.combo10 = 1; }); sChime(9); } } }
let MARKT = {}; function markTex(ch, col) { const k = ch + col; if (MARKT[k]) return MARKT[k]; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = col; x.strokeStyle = '#3a2200'; x.lineWidth = 6; x.font = 'bold 54px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText(ch, 32, 34); x.fillText(ch, 32, 34); return MARKT[k] = new T.CanvasTexture(c); }
function npcMark(n) { const R = G.R, s = sv(), D = SIDE[G.reg], st = ((s.side || {})[G.reg]) || {};
  if (G.quest === 0 && n.id === R.first) return ['!', '#ffd84a']; if (D && D.npc === n.id && !st.done) { if (!st.on) return ['!', '#7af0ff']; if ((st.got || []).length >= D.n) return ['?', '#ffd84a']; } if (G.bossDead && !n.saw) return ['!', '#ffffff']; return null; }
function juiceTick(dt) { const ui = G.ui;
  // números
  G.dnums = (G.dnums || []).filter(d => { d.t += dt; d.p.y += dt * 1.6; const q = scr(d.p); if (q) { d.el.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-50%) scale(${1 + Math.max(0, .25 - d.t) * 2})`; d.el.style.opacity = Math.max(0, 1 - d.t / .9); } if (d.t > .9) { d.el.remove(); return false; } return true; });
  // combo
  if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) { G.combo = 0; ui.querySelector('.combo').style.opacity = 0; } }
  // barras de vida das sombras machucadas
  const bars = G.hpb = G.hpb || []; let n = 0; for (const e of G.enemies) { if (e.dead || !e.max || e.hp >= e.max) continue; const d = e.p.distanceTo(G.pl.p); if (d > 22) continue; const q = scr(e.p.clone().add(new V3(0, 1.3 * e.sc + .4, 0))); if (!q) continue; let b = bars[n]; if (!b) { b = document.createElement('div'); b.className = 'ehp'; b.innerHTML = '<i></i>'; ui.appendChild(b); bars.push(b); } b.style.display = 'block'; b.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-50%)`; b.firstChild.style.width = Math.max(0, e.hp / e.max * 100) + '%'; n++; }
  for (let k = n; k < bars.length; k++) bars[k].style.display = 'none';
  // aviso em cima dos amigos
  (G.npcs || []).forEach(nn => { if (G.dlg && G.dlg.n === nn.n) nn.saw = true; const m = npcMark(nn); if (!m) { if (nn.mk) nn.mk.visible = false; return; } if (!nn.mk) { nn.mk = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false })); nn.mk.scale.setScalar(1.1); G.scene.add(nn.mk); } nn.mk.material.map = markTex(m[0], m[1]); nn.mk.visible = true; const top = nn.top || (nn.top = (() => { try { const bb = new T.Box3().setFromObject(nn.g); return bb.max.y - nn.p.y; } catch (e) { return 3; } })()); nn.mk.position.set(nn.p.x, nn.p.y + top + .9 + Math.sin(G.t * 3) * .15, nn.p.z); }); }

CONQ.push(['🔥', 'Combo de luz', 'Acerte 10 golpes seguidos', s => !!s.combo10]);
/* ================= vida: amigos respiram, aviso de luz fraca, fúria dos chefões ================= */
function vidaTick(dt) { const P = G.pl, t = G.t;
  // amigos respiram (bem de leve)
  (G.npcs || []).forEach((n, k) => { if (!n.g) return; if (!n.sc0) n.sc0 = n.g.scale.clone(); const b = 1 + Math.sin(t * 2.1 + k * 1.7) * .018; n.g.scale.set(n.sc0.x * (2 - b) * .5 + n.sc0.x * .5, n.sc0.y * b, n.sc0.z); });
  // luz fraca: borda vermelha pulsando e coração batendo
  const low = P.hp > 0 && P.hp < P.max * .3, el = G.ui.querySelector('.fraca'); if (el) { el.style.opacity = low ? (.45 + .35 * Math.sin(t * 6)) : 0; }
  if (low && (G.beatT = (G.beatT || 0) - dt) <= 0) { G.beatT = .9; tone(70, 50, .12, .18, 'sine'); setTimeout(() => tone(62, 45, .14, .14, 'sine'), 160); }
  // fúria do chefão: aura pulsando depois da metade da vida
  const B = G.boss; if (B && G.bossOn && !G.bossDead && B.half && G.q !== 'low') { if (!B.aura) { B.aura = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,60,40'), color: '#ff4020', transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .5 })); G.scene.add(B.aura); }
    const bb = B.g.position; B.aura.position.set(bb.x, bb.y + (G.R.hitY || 1.5), bb.z); B.aura.scale.setScalar(7 + Math.sin(t * 5) * 1.2); B.aura.material.opacity = .25 + .15 * Math.sin(t * 5); B.aura.visible = B.g.visible !== false; } else if (B && B.aura) B.aura.visible = false; }

/* ================= sombra viva: chefões e amigos pretos, com contorno de luz, veias brilhando e olhos acesos ================= */
const SV_COR = { rei: ['#ff2060', '#ff6090'], curupira: ['#ff7a20', '#ffc040'], saci: ['#ff3030', '#ffe040'], iara: ['#30ffd0', '#b0fff4'], boitata: ['#ff9a30', '#fff0a0'], lobisomem: ['#7ab8ff', '#ffd040'], mula: ['#ff5a10', '#ffe080'] };
const SV_AMIGO = ['#ffc860', '#fff2b0'], SV_BOA = new T.Color('#ffd870');
function svOn() { return (sv().visual || 'sombra') === 'sombra'; }
function svMat(m, rim, lite) { if (m.userData.sv || m.userData.rim) return null; m.userData.sv = 1; const hsl = {}; m.color.getHSL(hsl); m.color.setHSL(hsl.h, hsl.s * .55, .02 + hsl.l * .07);
  m.roughness = Math.min(1, .35 + m.roughness * .35); m.metalness = Math.max(m.metalness || 0, .18);
  if (lite) { if (m.emissive && m.emissive.getHex() === 0) { m.emissive.set(rim); m.emissiveIntensity = .07; } m.needsUpdate = true; return null; }
  const u = { uRim: { value: new T.Color(rim) }, uT: MU.t, uV: { value: 1 } };
  m.onBeforeCompile = sh => { sh.uniforms.uRim = u.uRim; sh.uniforms.uT = u.uT; sh.uniforms.uV = u.uV;
    sh.vertexShader = 'varying vec3 vSvP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSvP = position;');
    sh.fragmentShader = 'uniform vec3 uRim; uniform float uT; uniform float uV; varying vec3 vSvP;\nfloat svN(vec3 p) { return sin(p.x + sin(p.y * .7)) * sin(p.y * 1.3 + sin(p.z * .8)) * sin(p.z * 1.1 + p.x * .4); }\n' +
      sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
 #ifdef FLAT_SHADED
 vec3 svNg = normal;
 #else
 vec3 svNg = normalize(vNormal);
 #endif
 float svRim = pow(1. - abs(dot(normalize(vViewPosition), svNg)), 3.);
 vec3 svQ = vSvP * 3.2;
 float svA = abs(svN(svQ) + .5 * svN(svQ * 2.3 + 3.1));
 float svVein = smoothstep(.06, .0, svA) * (.5 + .5 * sin(uT * 2.4 + vSvP.y * 6. + vSvP.x * 3.));
 float svDot = smoothstep(.93, 1., svN(svQ * 3.7 + 7.)) * .5;
 totalEmissiveRadiance += uRim * (svRim * 1.3 + (svVein * .32 + svDot * .25) * uV);`); };
  m.customProgramCacheKey = () => 'svivo'; m.needsUpdate = true; return u; }
function sombraViva(root, rim, eye, boss) { if (!root || root.userData.sv) return null; root.userData.sv = 1; const lite = G.q === 'low', maxR = new Map(), us = [], eyes = [];
  root.updateMatrixWorld(true); const ws = new V3();
  root.traverse(o => { if (!o.isMesh || !o.material || Array.isArray(o.material)) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); o.getWorldScale(ws); const r = o.geometry.boundingSphere.radius * Math.max(ws.x, ws.y, ws.z); maxR.set(o.material, Math.max(maxR.get(o.material) || 0, r)); });
  root.traverse(o => { if (!o.isMesh || !o.material || Array.isArray(o.material)) return; const m = o.material; if (m.blending === T.AdditiveBlending || m.userData.svDone) return; const r = maxR.get(m), hsl = {}; if (!m.color) return; m.color.getHSL(hsl);
    if (m.isMeshBasicMaterial) { if (r < .3 && !m.transparent) { m.userData.svDone = 1; m.color.set(eye); eyes.push(o); } return; }
    if (!m.isMeshStandardMaterial) return;
    if (r < .22 && hsl.l > .72) { m.userData.svDone = 1; if (m.emissive) { m.emissive.set(eye); m.emissiveIntensity = .35; } return; } // dentes, garras, chifres: ficam claros e brilham de leve
    m.userData.svDone = 1; const u = svMat(m, rim, lite); if (u) us.push(u); });
  const o = { g: root, us, boss, rim: new T.Color(rim), motes: null, smk: [] };
  if (!lite) { const bb = new T.Box3().setFromObject(root), sz = bb.getSize(new V3()), inv = 1 / (root.scale.x || 1), h = Math.max(1, sz.y) * inv, rr = Math.max(.6, Math.max(sz.x, sz.z) * .5) * inv;
    eyes.forEach(e => { if (!e.geometry.boundingSphere) e.geometry.computeBoundingSphere(); const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: eye, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .85 })); s.scale.setScalar(Math.max(.25, e.geometry.boundingSphere.radius * 7)); e.add(s); });
    const n = boss ? 40 : 18, g = new T.BufferGeometry(), p = new Float32Array(n * 3), sd = []; for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, d = rr * (.5 + Math.random() * .7); p[k * 3] = Math.cos(a) * d; p[k * 3 + 1] = Math.random() * h; p[k * 3 + 2] = Math.sin(a) * d; sd.push(.25 + Math.random() * .6); }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); const pm = new T.Points(g, new T.PointsMaterial({ size: boss ? .2 : .12, map: glowTex(), color: rim, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .8 })); pm.frustumCulled = false; root.add(pm); o.motes = { m: pm, h, sd };
    const sm = new T.SpriteMaterial({ map: smokeTex(), color: '#050308', transparent: true, depthWrite: false, opacity: .45 }); for (let k = 0; k < (boss ? 5 : 3); k++) { const s = new T.Sprite(sm); const a = k / (boss ? 5 : 3) * 6.28; s.position.set(Math.cos(a) * rr * .5, .25, Math.sin(a) * rr * .5); s.scale.setScalar(rr * 1.4); root.add(s); o.smk.push({ s, a, ph: Math.random() * 6 }); } }
  (G.svl = G.svl || []).push(o); return o; }
function svTick(dt) { if (G._svv == null) G._svv = svOn(); if (!G._svv) return; const t = G.t;
  (G.npcs || []).forEach(n => { if (n.g && !n.g.userData.sv) sombraViva(n.g, SV_AMIGO[0], SV_AMIGO[1], false); });
  const B = G.boss; if (B && B.g && !B.g.userData.sv) { const c = SV_COR[G.R.bossId] || SV_COR.rei; sombraViva(B.g, c[0], c[1], true); }
  (G.clones || []).forEach(c => { if (c.g && !c.g.userData.sv) { const k = SV_COR.curupira; sombraViva(c.g, k[0], k[1], true); } });
  (G.svl || []).forEach(o => { if (!o.g.parent) return; if (o.boss && B && o.g === B.g) { if (G.bossDead) o.us.forEach(u => u.uRim.value.lerp(SV_BOA, Math.min(1, dt * 1.5))); o.us.forEach(u => u.uV.value = B.half && !G.bossDead ? 1.6 + .8 * Math.sin(t * 9) : 1 + .3 * Math.sin(t * 2)); }
    if (o.motes && o.g.visible) { const a = o.motes.m.geometry.attributes.position, h = o.motes.h; for (let k = 0; k < a.count; k++) { let y = a.getY(k) + dt * o.motes.sd[k]; if (y > h * 1.15) y = 0; a.setY(k, y); } a.needsUpdate = true; o.motes.m.material.opacity = .5 + .3 * Math.sin(t * 3); if (o.boss && G.bossDead) o.motes.m.material.color.lerp(SV_BOA, Math.min(1, dt)); }
    o.smk.forEach(s => { s.ph += dt; s.s.material.rotation = s.ph * .3; s.s.material.opacity = (G.bossDead && o.boss ? .15 : .4) + .1 * Math.sin(s.ph); s.s.position.y = .25 + Math.sin(s.ph * .8) * .1; }); }); }

/* ================= região 7: o Cerrado da Mula sem Cabeça ================= */
function buildCerrado(q) {
  const N = 560, pts = [];
  for (let i = 0; i <= 12; i++) pts.push(new V3(Math.sin(i * .62) * 20 + Math.sin(i * 1.6) * 5, Math.sin(i * .45) * 3 + Math.sin(i * 1.2) * 1.2, -i * 27));
  const curve = new T.CatmullRomCurve3(pts, false, 'catmullrom', .5), S = [];
  for (let i = 0; i < N; i++) { const u = i / (N - 1), p = curve.getPointAt(u), t = curve.getTangentAt(u), r = new V3().crossVectors(new V3(t.x, 0, t.z).normalize(), new V3(0, 1, 0)).normalize();
    const arena = Math.exp(-Math.pow((u - .86) / .06, 2)), start = Math.exp(-Math.pow(u / .04, 2)), vereda = Math.exp(-Math.pow((u - .36) / .04, 2));
    const w = 12 + 2.5 * Math.sin(u * 17) + arena * 17 + start * 3 + vereda * 8;
    S.push({ u, p, t, r, w, H: 40, yb: p.y - 3, arena }); }
  const LK = mkLakes(S, N, [[.36, .45, 9, 2.6], [.58, -.6, 5, 1.6]]);
  const groundY = (i, d) => { const s = S[clamp(i | 0, 0, N - 1)]; return -lakeDep(LK, i, d) + s.yb + .45 * noise(i * .06, d * .22) + .2 * noise(i * .25, d * .7) + Math.max(0, Math.abs(d) - (s.w + 4)) * .3; };
  const ceilY = (i, d) => groundY(i, d) + 30;
  const K = 34, R = Math.floor(N / 2), pos = new Float32Array(R * K * 3), col = new Float32Array(R * K * 3), uv = new Float32Array(R * K * 2), idx = [];
  const cRed = new T.Color('#b0603a'), cGold = new T.Color('#c8a85a'), cGreen = new T.Color('#7a8a40'), cDry = new T.Color('#a88a50'), tmp = new T.Color();
  for (let j = 0; j < R; j++) { const i = Math.min(N - 1, j * 2), s = S[i], ext = s.w + 18;
    for (let k = 0; k < K; k++) { const d = lerp(ext, -ext, k / (K - 1)), y = groundY(i, d), trail = clamp(1 - Math.abs(d + Math.sin(i * .05) * 1.6) / 2.6, 0, 1), wet = clamp(lakeDep(LK, i, d) * 2 + lakeDep(LK.map(l => ({ ...l, R: l.R * 1.6 })), i, d) * .6, 0, 1);
      tmp.copy(cGold).lerp(cDry, clamp(noise(i * .09, d * .14) * 1.2, 0, 1)).lerp(cGreen, clamp(noise(i * .05 + 9, d * .1) - .2, 0, .7)).lerp(cGreen, wet).lerp(cRed, trail * .85);
      const P = s.p.clone().addScaledVector(s.r, d), o = (j * K + k) * 3; pos[o] = P.x; pos[o + 1] = y; pos[o + 2] = P.z; col[o] = tmp.r; col[o + 1] = tmp.g; col[o + 2] = tmp.b; uv[(j * K + k) * 2] = d / 5; uv[(j * K + k) * 2 + 1] = i * .11; }
    if (j < R - 1) for (let k = 0; k < K - 1; k++) { const a = j * K + k, b = a + 1, c2 = a + K, d2 = b + K; idx.push(a, c2, b, b, c2, d2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0, side: T.DoubleSide }); chaoTex(mat, 'arte/texturas/caverna/red_laterite_soil_stones_diff_1k.jpg');
  const mesh = new T.Mesh(g, mat); mesh.receiveShadow = q !== 'low';
  return lakeFin({ S, N, curve, groundY, ceilY, mesh, open: true }, LK); }
function chaoTex(mat, file, rough) { new T.TextureLoader().load(file, tx => { tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.encoding = T.sRGBEncoding; tx.anisotropy = 4; mat.map = tx; mat.needsUpdate = true; }, undefined, () => { });
  if (rough && G && G.q !== 'low') new T.TextureLoader().load(rough, tx => { tx.wrapS = tx.wrapT = T.RepeatWrapping; mat.roughnessMap = tx; mat.needsUpdate = true; }, undefined, () => { }); }
// árvore torta do cerrado (pequizeiro / ipê): tronco grosso de casca, galhos tortos e copa baixa
function tortaGeo(seed, ipe) { let a = seed * 71 + 5; const r = () => (a = (a * 16807) % 2147483647) / 2147483647, parts = [], br = [.12, .07, .04], lf = ipe ? [.85, .45, .01] : [.08, .17, .03], lf2 = ipe ? [.95, .6, .05] : [.12, .22, .04];
  let p = new V3(0, -.3, 0), dir = new V3((r() - .5) * .6, 1, (r() - .5) * .6).normalize(); const H = 2.2 + r() * 1.4;
  for (let k = 0; k < 3; k++) { const n = p.clone().addScaledVector(dir, H / 3); parts.push([...cylB(p, n, .34 - k * .07, .27 - k * .07, 7), br]); p = n; dir.add(new V3((r() - .5) * .8, .1, (r() - .5) * .8)).normalize(); }
  const nb = 4 + (r() * 3 | 0); for (let k = 0; k < nb; k++) { const an = k / nb * 6.28 + r(), L = 1.4 + r() * 1.4, mid = p.clone().add(new V3(Math.cos(an) * L * .5, .5 + r() * .5, Math.sin(an) * L * .5)), tip = p.clone().add(new V3(Math.cos(an) * L, .9 + r() * .9, Math.sin(an) * L));
    parts.push([...cylB(p, mid, .14, .1, 5), br]); parts.push([...cylB(mid, tip, .1, .05, 5), br]);
    for (let j = 0; j < 3; j++) { const c = new T.IcosahedronGeometry(.75 + r() * .5, 1); c.scale(1.2, .55, 1.2); parts.push([c, new T.Matrix4().makeTranslation(tip.x + (r() - .5) * .8, tip.y + (r() - .3) * .4, tip.z + (r() - .5) * .8), j % 2 ? lf : lf2]); } }
  return mergeG(parts, true); }
// buriti: palmeira alta das veredas
function buritiGeo(seed) { let a = seed * 37 + 3; const r = () => (a = (a * 16807) % 2147483647) / 2147483647, parts = [], H = 9 + r() * 4, br = [.16, .12, .08], gr = [.07, .17, .03];
  parts.push([...cylB(new V3(0, -.3, 0), new V3(0, H, 0), .4, .32, 8), br]);
  for (let k = 0; k < 11; k++) { const an = k / 11 * 6.28 + r() * .3, el = .2 + r() * .7, L = 3 + r(); const stem = new V3(Math.cos(an) * L * Math.cos(el), H + Math.sin(el) * L * .6, Math.sin(an) * L * Math.cos(el)); parts.push([...cylB(new V3(0, H, 0), stem, .06, .04, 4), gr]);
    const fan = new T.CircleGeometry(1.5, 10, -.9, 1.8); const m = new T.Matrix4().lookAt(stem, new V3(0, H, 0), new V3(0, 1, 0)); m.setPosition(stem); parts.push([fan, m, gr]); }
  for (let k = 0; k < 5; k++) { const c = new T.SphereGeometry(.18, 6, 5); parts.push([c, new T.Matrix4().makeTranslation(Math.cos(k) * .45, H - .4, Math.sin(k) * .45), [.45, .18, .08]]); }
  return mergeG(parts, true); }
function cupinzeiroGeo(seed) { let a = seed * 13 + 7; const r = () => (a = (a * 16807) % 2147483647) / 2147483647, parts = [], c = [.3, .1, .045];
  const m = new T.LatheGeometry([0, .2, .5, .75, .9, 1].map((y, k) => new T.Vector2((1 - y) * (1.3 + r() * .3) + .15 + Math.sin(y * 9 + seed) * .06, y * (2.2 + r() * 1.6))), 10); parts.push([m, null, c]);
  for (let k = 0; k < 3; k++) { const b = new T.ConeGeometry(.4 + r() * .3, 1 + r(), 7); parts.push([b, new T.Matrix4().makeTranslation((r() - .5) * 1.4, .5 + r() * .6, (r() - .5) * 1.4), [.26, .09, .04]]); } return mergeG(parts, true); }
function decorateCerrado(G) { const { C, scene, q } = G, lite = q === 'low', m4 = new T.Matrix4(), qt = new T.Quaternion(), sc = new V3(); let a = 89; const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647; G.cols = G.cols || [];
  const inLake = (P, m) => (C.lakes || []).some(l => Math.hypot(P.x - l.x, P.z - l.z) < l.r + (m || 1.5)), am = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
  const scatter = (geo, n, dMin, dMax, z0, z1, solid, mat, out) => { const im = new T.InstancedMesh(geo, mat || am, n); let c = 0; for (let k = 0; k < n * 4 && c < n; k++) { const u = .015 + rnd() * .97, i = Math.round(u * (C.N - 1)), s = C.S[i], d = (rnd() < .5 ? -1 : 1) * (s.w * dMin + rnd() * dMax), P = s.p.clone().addScaledVector(s.r, d); if (inLake(P) || Math.abs(u - .745) < .025 || (s.arena > .5 && Math.abs(d) < s.w * .8)) continue; P.y = C.groundY(i, d) - .15;
      qt.setFromEuler(new T.Euler(0, rnd() * 6.3, 0)); const z = z0 + rnd() * (z1 - z0); m4.compose(P, qt, sc.set(z, z, z)); im.setMatrixAt(c++, m4); if (solid && Math.abs(d) < s.w) G.cols.push({ x: P.x, z: P.z, r: solid * z, top: P.y + 3 * z }); if (out) out.push(P); }
    im.count = c; im.castShadow = !lite; im.receiveShadow = true; scene.add(im); return im; };
  [0, 1, 2].forEach(v => scatter(tortaGeo(v + 3, false), lite ? 10 : 22, .75, 16, .8, 1.3, .4));
  [0, 1].forEach(v => scatter(tortaGeo(v + 11, true), lite ? 5 : 10, .8, 14, .9, 1.3, .4));
  const tops = []; [0, 1].forEach(v => scatter(cupinzeiroGeo(v), lite ? 12 : 26, .5, 14, .7, 1.4, .9, null, tops));
  // buritis em volta das veredas
  { const geo = buritiGeo(2); (C.lakes || []).forEach(l => { const n = lite ? 4 : 9, im = new T.InstancedMesh(geo, am, n); for (let k = 0; k < n; k++) { const an = k / n * 6.28 + rnd() * .4, rr = l.r + 1.5 + rnd() * 4, P = new V3(l.x + Math.cos(an) * rr, 0, l.z + Math.sin(an) * rr), lo = locate(C, P, l.i0); P.y = C.groundY(lo.i, lo.d) - .2; qt.setFromEuler(new T.Euler((rnd() - .5) * .12, rnd() * 6.3, (rnd() - .5) * .12)); const z = .8 + rnd() * .4; m4.compose(P, qt, sc.set(z, z, z)); im.setMatrixAt(k, m4); G.cols.push({ x: P.x, z: P.z, r: .5, top: P.y + 10 }); } im.castShadow = !lite; scene.add(im); }); }
  // capim dourado e capim alto que balança
  { const bl = new T.PlaneGeometry(.08, 1, 1, 3); bl.translate(0, .5, 0); const parts = []; for (let k = 0; k < 7; k++) { const m = new T.Matrix4().makeRotationFromEuler(new T.Euler((Math.random() - .5) * .5, k * .9, (Math.random() - .5) * .5)); m.scale(new V3(1, .6 + Math.random() * .7, 1)); parts.push([bl, m, k % 3 ? [.5, .36, .1] : [.3, .3, .08]]); }
    const tg = mergeG(parts, true), gm = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .9 }); gm.onBeforeCompile = sh => { sh.uniforms.uT = MU.t; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float sw = position.y * position.y; vec4 wp = instanceMatrix * vec4(0.,0.,0.,1.); transformed.x += sin(uT * 1.7 + wp.x * .3 + wp.z * .2) * .18 * sw; transformed.z += cos(uT * 1.3 + wp.z * .3) * .1 * sw;'); }; gm.customProgramCacheKey = () => 'capim';
    scatter(tg, lite ? 260 : 900, 0, 1.25, .7, 1.4, 0, gm);
    // flor do capim dourado: bolinhas que brilham ao sol
    const fg = new T.SphereGeometry(.05, 5, 4), fm = new T.MeshStandardMaterial({ color: '#ffd84a', emissive: '#a07000', emissiveIntensity: .35, roughness: .4 }); scatter(fg, lite ? 120 : 420, 0, 1.2, .8, 1.6, 0, fm).position.y = 1; }
  // chapadas ao fundo (morros de topo reto)
  { const mm = new T.MeshBasicMaterial({ color: '#b06a48', fog: false }), tm = new T.MeshBasicMaterial({ color: '#6a7a3a', fog: false }); for (let k = 0; k < 8; k++) { const e = C.S[C.N - 1], an = (k - 3.5) * .34, dir = new V3(e.t.x, 0, e.t.z).normalize().applyAxisAngle(new V3(0, 1, 0), an), p = e.p.clone().addScaledVector(dir, 260 + hsh(k) * 140), H = 40 + hsh(k + 3) * 35, Rr = 50 + hsh(k + 5) * 60;
      const m = new T.Mesh(new T.CylinderGeometry(Rr * .8, Rr, H, 9), mm); m.position.copy(p).setY(e.p.y - 20 + H / 2); scene.add(m); const top = new T.Mesh(new T.CylinderGeometry(Rr * .8, Rr * .8, 2, 9), tm); top.position.copy(p).setY(e.p.y - 20 + H + 1); scene.add(top); } }
  // poeirinha dourada e vagalumes à noite
  { const n = lite ? 120 : 360, g = new T.BufferGeometry(), p = new Float32Array(n * 3); for (let k = 0; k < n; k++) { p[k * 3] = (rnd() - .5) * 50; p[k * 3 + 1] = rnd() * 8; p[k * 3 + 2] = (rnd() - .5) * 50; } g.setAttribute('position', new T.BufferAttribute(p, 3));
    G.dust = new T.Points(g, new T.PointsMaterial({ size: .1, map: glowTex('255,220,140'), color: '#ffd890', transparent: true, depthWrite: false, opacity: .6, blending: T.AdditiveBlending })); G.dust.frustumCulled = false; scene.add(G.dust); }
  mistInit(G, lite ? 5 : 10, '#f0d8b0', lite ? .08 : .1, 1.2);
  const eu = .985, ep = place(C, eu, 0, 3), es = C.S[Math.round(eu * (C.N - 1))], ex = new T.Mesh(new T.CircleGeometry(7, 32), new T.MeshBasicMaterial({ color: '#fff6d8', transparent: true, opacity: 0 })); ex.position.copy(ep); ex.lookAt(ep.clone().sub(es.t)); scene.add(ex); G.exit = { m: ex, p: ep, open: false }; G.cupins = tops; }
// amigos do cerrado
function makeTamandua() { const g = new T.Group(), f = new T.MeshStandardMaterial({ color: '#6a5a48', roughness: .95 }), k = new T.MeshStandardMaterial({ color: '#1a1612', roughness: .95 }), w = new T.MeshStandardMaterial({ color: '#e8e0d0', roughness: .9 }), e = new T.MeshBasicMaterial({ color: '#111' });
  const b = new T.Mesh(new T.SphereGeometry(.6, 16, 12), f); b.scale.set(.85, .85, 1.5); b.position.y = 1.1; g.add(b);
  const stripe = new T.Mesh(new T.TorusGeometry(.5, .12, 6, 20, 3.4), k); stripe.rotation.set(-.3, Math.PI / 2, 0); stripe.position.set(0, 1.25, .3); g.add(stripe); const st2 = new T.Mesh(new T.TorusGeometry(.5, .08, 6, 20, 3.2), w); st2.rotation.set(-.3, Math.PI / 2, 0); st2.position.set(0, 1.3, .42); g.add(st2);
  const nk = new T.Mesh(new T.CylinderGeometry(.18, .32, .8, 10), f); nk.rotation.x = 1.1; nk.position.set(0, 1.35, .95); g.add(nk); const sn = new T.Mesh(new T.CylinderGeometry(.05, .16, 1.1, 10), f); sn.rotation.x = 1.75; sn.position.set(0, 1.25, 1.75); g.add(sn); const no = new T.Mesh(new T.SphereGeometry(.05, 6, 5), k); no.position.set(0, 1.18, 2.3); g.add(no);
  for (const s of [-1, 1]) { const ey = new T.Mesh(new T.SphereGeometry(.04, 6, 5), e); ey.position.set(s * .11, 1.42, 1.35); g.add(ey); const ea = new T.Mesh(new T.SphereGeometry(.07, 6, 5), f); ea.position.set(s * .15, 1.55, 1.15); g.add(ea);
    for (const z of [.55, -.55]) { const lg = new T.Mesh(new T.CylinderGeometry(.12, .09, .8, 7), z > 0 ? w : f); lg.position.set(s * .3, .4, z); g.add(lg); const cl = new T.Mesh(new T.ConeGeometry(.04, .16, 4), w); cl.rotation.x = 1.4; cl.position.set(s * .3, .04, z + .12); g.add(cl); } }
  for (let k = 0; k < 12; k++) { const h = new T.Mesh(new T.ConeGeometry(.12, 1.2, 5), f); h.position.set((k % 3 - 1) * .12, 1.3 + (k % 4) * .08, -1 - k * .06); h.rotation.x = -1 - (k % 3) * .2; g.add(h); }
  // chapéu de couro de vaqueiro
  const hm = new T.MeshStandardMaterial({ color: '#7a4a22', roughness: .7 }), br = new T.Mesh(new T.CylinderGeometry(.42, .42, .03, 18), hm); br.position.set(0, 1.72, 1.1); br.rotation.x = -.35; g.add(br); const cr = new T.Mesh(new T.CylinderGeometry(.18, .24, .2, 14), hm); cr.position.set(0, 1.82, 1.07); cr.rotation.x = -.35; g.add(cr); return g; }
function makeSeriema() { const g = new T.Group(), f = new T.MeshStandardMaterial({ color: '#a89a80', roughness: .9 }), l = new T.MeshStandardMaterial({ color: '#e05a30' }), w = new T.MeshStandardMaterial({ color: '#f0e8dc' }), e = new T.MeshBasicMaterial({ color: '#111' });
  const b = new T.Mesh(new T.SphereGeometry(.45, 14, 10), f); b.scale.set(.8, .9, 1.4); b.position.y = 1.6; g.add(b); const nk = new T.Mesh(new T.CylinderGeometry(.1, .16, .9, 8), f); nk.position.set(0, 2.15, .4); nk.rotation.x = .3; g.add(nk);
  const h = new T.Mesh(new T.SphereGeometry(.18, 12, 10), w); h.position.set(0, 2.65, .55); g.add(h); const bk = new T.Mesh(new T.ConeGeometry(.06, .32, 6), l); bk.rotation.x = Math.PI / 2; bk.position.set(0, 2.62, .8); g.add(bk);
  for (let k = 0; k < 6; k++) { const c = new T.Mesh(new T.ConeGeometry(.03, .28, 4), f); c.position.set(0, 2.85, .5 - k * .04); c.rotation.x = -.3 - k * .12; g.add(c); }
  for (const s of [-1, 1]) { const ey = new T.Mesh(new T.SphereGeometry(.035, 6, 5), e); ey.position.set(s * .1, 2.7, .68); g.add(ey); const lg = new T.Mesh(new T.CylinderGeometry(.04, .03, 1.3, 6), l); lg.position.set(s * .14, .7, 0); g.add(lg); }
  const t = new T.Mesh(new T.ConeGeometry(.2, 1, 8), f); t.rotation.x = -2; t.position.set(0, 1.5, -.9); g.add(t); g.scale.setScalar(1.05); return g; }
// formas novas: onça-pintada e tatu-bola (bichos que o Lume pode aprender no Cerrado)
function makeOnca() { const r = new T.Group(), b = new T.Group(), c = new T.MeshStandardMaterial({ color: '#d89a40', roughness: .8 }), dk = new T.MeshStandardMaterial({ color: '#2a1a10', roughness: .9 }), wh = new T.MeshStandardMaterial({ color: '#f4ecd8' }), k = new T.MeshBasicMaterial({ color: '#111' });
  const sp = canvasTex(128, 128, (x) => { x.fillStyle = '#d89a40'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#e8b060'; x.fillRect(0, 70, 128, 58); for (let j = 0; j < 30; j++) { const px = Math.random() * 128, py = Math.random() * 128, rr = 5 + Math.random() * 5; x.strokeStyle = '#1a120a'; x.lineWidth = 3; x.beginPath(); x.arc(px, py, rr, 0, 6.28); x.stroke(); x.fillStyle = '#b06a20'; x.beginPath(); x.arc(px, py, rr * .6, 0, 6.28); x.fill(); } });
  c.map = sp; c.color.set('#ffffff');
  const bd = new T.Mesh(new T.SphereGeometry(.5, 16, 12), c); bd.scale.set(.9, .85, 1.9); bd.position.y = .95; b.add(bd); const ch = new T.Mesh(new T.SphereGeometry(.45, 14, 10), c); ch.position.set(0, 1, .6); b.add(ch);
  const h = new T.Mesh(new T.SphereGeometry(.38, 16, 12), c); h.scale.set(1.05, .9, 1); h.position.set(0, 1.25, 1.2); b.add(h); const mz = new T.Mesh(new T.SphereGeometry(.2, 12, 10), wh); mz.scale.set(1.1, .8, .9); mz.position.set(0, 1.13, 1.5); b.add(mz); const no = new T.Mesh(new T.SphereGeometry(.06, 8, 6), dk); no.position.set(0, 1.2, 1.67); b.add(no);
  for (const s of [-1, 1]) { const ey = new T.Mesh(new T.SphereGeometry(.05, 8, 6), new T.MeshBasicMaterial({ color: '#d8c040' })); ey.position.set(s * .15, 1.33, 1.5); b.add(ey); const pu = new T.Mesh(new T.SphereGeometry(.025, 6, 5), k); pu.position.set(s * .15, 1.33, 1.54); b.add(pu); const ea = new T.Mesh(new T.SphereGeometry(.1, 8, 6), c); ea.scale.set(1, 1, .5); ea.position.set(s * .25, 1.55, 1.1); b.add(ea); }
  const tl = new T.Mesh(new T.CylinderGeometry(.08, .05, 1.2, 6), c); tl.rotation.x = -.9; tl.position.set(0, 1.2, -1.3); b.add(tl);
  const legs = []; for (const [x, z] of [[-.28, .65], [.28, .65], [-.28, -.65], [.28, -.65]]) { const lg = new T.Group(); lg.position.set(x, .95, z); const l = new T.Mesh(new T.CylinderGeometry(.13, .1, .9, 8), c); l.position.y = -.45; lg.add(l); const p = new T.Mesh(new T.SphereGeometry(.13, 8, 6), c); p.scale.set(1, .6, 1.3); p.position.set(0, -.9, .05); lg.add(p); b.add(lg); legs.push(lg); }
  b.userData.legs = legs; r.add(b); return r; }
function makeTatuBola() { const r = new T.Group(), b = new T.Group(), sh = new T.MeshStandardMaterial({ color: '#8a7a62', roughness: .55, metalness: .1 }), sk = new T.MeshStandardMaterial({ color: '#c8a890', roughness: .8 }), k = new T.MeshBasicMaterial({ color: '#111' });
  for (let j = 0; j < 5; j++) { const band = new T.Mesh(new T.SphereGeometry(.5, 14, 8, 0, 6.28, 0, Math.PI / 2), sh); band.scale.set(1, .9, .32); band.position.set(0, .4, (j - 2) * .17); b.add(band); }
  const h = new T.Mesh(new T.ConeGeometry(.17, .42, 8), sk); h.rotation.x = Math.PI / 2 + .3; h.position.set(0, .4, .55); b.add(h); const hat = new T.Mesh(new T.SphereGeometry(.14, 8, 6, 0, 6.28, 0, 1.4), sh); hat.position.set(0, .5, .48); b.add(hat);
  for (const s of [-1, 1]) { const ey = new T.Mesh(new T.SphereGeometry(.03, 6, 5), k); ey.position.set(s * .08, .48, .62); b.add(ey); const ea = new T.Mesh(new T.ConeGeometry(.05, .13, 5), sk); ea.position.set(s * .1, .62, .45); b.add(ea); }
  const legs = []; for (const [x, z] of [[-.25, .25], [.25, .25], [-.25, -.25], [.25, -.25]]) { const lg = new T.Group(); lg.position.set(x, .25, z); const l = new T.Mesh(new T.CylinderGeometry(.06, .05, .25, 6), sk); l.position.y = -.12; lg.add(l); b.add(lg); legs.push(lg); }
  const tl = new T.Mesh(new T.ConeGeometry(.07, .3, 6), sh); tl.rotation.x = -2; tl.position.set(0, .3, -.5); b.add(tl); b.userData.legs = legs; r.add(b); return r; }
// a Mula sem Cabeça: corpo de mula preta, fogo saindo do pescoço, ferraduras de prata e correntes
function makeMula() { const g = new T.Group(), body = new T.Group(), skin = new T.MeshStandardMaterial({ color: '#1a1412', roughness: .75, emissive: '#000000' }), dk = new T.MeshStandardMaterial({ color: '#0a0808', roughness: .9 }), iron = new T.MeshStandardMaterial({ color: '#c8c8d0', metalness: .9, roughness: .25, emissive: '#ff6a20', emissiveIntensity: .25 }), lea = new T.MeshStandardMaterial({ color: '#4a2a18', roughness: .7 });
  const tor = new T.Mesh(new T.SphereGeometry(1, 20, 14), skin); tor.scale.set(.85, .85, 1.75); tor.position.y = 2.4; body.add(tor); const ch = new T.Mesh(new T.SphereGeometry(.8, 16, 12), skin); ch.position.set(0, 2.55, 1.15); body.add(ch); const rp = new T.Mesh(new T.SphereGeometry(.82, 16, 12), skin); rp.position.set(0, 2.55, -1.2); body.add(rp);
  const nk = new T.Mesh(new T.CylinderGeometry(.42, .62, 1.4, 14), skin); nk.position.set(0, 3.3, 1.75); nk.rotation.x = .75; body.add(nk); const stump = new T.Mesh(new T.CylinderGeometry(.44, .44, .12, 14), new T.MeshStandardMaterial({ color: '#ff8a30', emissive: '#ff5010', emissiveIntensity: 1.6 })); stump.position.set(0, 3.82, 2.2); stump.rotation.x = .75; body.add(stump);
  // sela e correntes
  const sela = new T.Mesh(new T.SphereGeometry(.7, 14, 8, 0, 6.28, 0, 1.1), lea); sela.scale.set(1.25, .5, 1.1); sela.position.set(0, 3.05, -.1); body.add(sela);
  for (const s of [-1, 1]) { for (let k = 0; k < 7; k++) { const lk = new T.Mesh(new T.TorusGeometry(.07, .022, 5, 10), iron); lk.position.set(s * .88, 2.7 - k * .14, .2 + Math.sin(k) * .05); lk.rotation.set(0, k % 2 ? Math.PI / 2 : 0, 0); body.add(lk); } }
  // fogo do pescoço e crina de fogo
  const fire = [], fm = (c) => new T.SpriteMaterial({ map: glowTex(c), color: '#ffffff', transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  for (let k = 0; k < 9; k++) { const s = new T.Sprite(fm(k % 3 ? '255,140,40' : '255,220,120')); s.position.set((Math.random() - .5) * .3, 4.1 + k * .22, 2.35 + k * .08); s.scale.setScalar(1.3 - k * .08); body.add(s); fire.push({ s, k, y0: s.position.y }); }
  for (let k = 0; k < 7; k++) { const s = new T.Sprite(fm('255,110,30')); s.position.set(0, 3.55 - k * .12, 1.5 - k * .28); s.scale.setScalar(.55); body.add(s); fire.push({ s, k: k + 3, y0: s.position.y, crina: 1 }); }
  const tail = []; for (let k = 0; k < 6; k++) { const s = new T.Sprite(fm('255,120,30')); s.position.set(0, 2.6 - k * .22, -2 - k * .12); s.scale.setScalar(.6 - k * .05); body.add(s); tail.push(s); }
  const L = new T.PointLight('#ff7a20', 2.2, 14, 1.6); L.position.set(0, 4.4, 2.3); body.add(L);
  const legs = []; for (const [x, z, f] of [[-.45, 1.1, 1], [.45, 1.1, 1], [-.45, -1.15, 0], [.45, -1.15, 0]]) { const lg = new T.Group(); lg.position.set(x, 2, z); const up = new T.Mesh(new T.CylinderGeometry(.24, .15, 1, 9), skin); up.position.y = -.4; lg.add(up); const lo = new T.Group(); lo.position.y = -.9; lg.add(lo); const l2 = new T.Mesh(new T.CylinderGeometry(.13, .11, .9, 8), skin); l2.position.y = -.45; lo.add(l2);
    const hoof = new T.Mesh(new T.CylinderGeometry(.15, .18, .2, 10), dk); hoof.position.y = -.98; lo.add(hoof); const shoe = new T.Mesh(new T.TorusGeometry(.15, .035, 5, 14, 4.4), iron); shoe.rotation.x = Math.PI / 2; shoe.rotation.z = 2.2; shoe.position.y = -1.08; lo.add(shoe); lg.userData.lo = lo; body.add(lg); legs.push(lg); }
  g.add(body); return { g, body, skin, fire, tail, legs, L, stump }; }
function setupCerrado(G) { const { C, scene, D } = G;
  [.02, .33, .68].forEach((u, k) => { const p = place(C, u, k ? (k % 2 ? 4 : -4) : 3.5), g = new T.Group(); for (let j = 0; j < 5; j++) { const lg = new T.Mesh(new T.CylinderGeometry(.08, .1, 1.1, 6), new T.MeshStandardMaterial({ color: '#4a3020' })); lg.rotation.z = 1.2; lg.rotation.y = j * 1.25; lg.position.y = .2; g.add(lg); }
    const f = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,180,90'), color: '#ffb060', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); f.scale.set(1.8, 2.4, 1); f.position.y = 1.2; g.add(f); const L = new T.PointLight('#ffa050', k === 0 ? 1.6 : .3, 12); L.position.y = 1.4; g.add(L);
    g.position.copy(p); scene.add(g); G.cps.push({ p, g, f, L, on: k === 0, u }); });
  // cristais de âmbar: um em cima do cupinzeiro gigante, um preso atrás de uma pedra, um na ilhota da vereda
  const col = '#ffb030', lk = C.lakes[0];
  [[.12, -1, 0], [.24, 1, 0, 'pedra'], ['vereda'], [.5, -1, 7], [.64, 1, 0]].forEach((it, k) => { const g = new T.Group(); let p;
    if (it[0] === 'vereda') { p = new V3(lk.x, lk.y + .4, lk.z); const il = new T.Mesh(new T.CylinderGeometry(1.8, 2.4, 3, 10), new T.MeshStandardMaterial({ color: '#7a6a40', roughness: .95 })); il.position.y = -1.3; g.add(il); const gr = new T.Mesh(new T.CircleGeometry(1.8, 12), new T.MeshStandardMaterial({ color: '#6a8a3a' })); gr.rotation.x = -Math.PI / 2; gr.position.y = .21; g.add(gr); G.cols.push({ x: p.x, z: p.z, r: 2, top: p.y + .2 }); }
    else { const [u, sd, up] = it, i = Math.round(u * (C.N - 1)), s = C.S[i], d = sd * s.w * .55; p = place(C, u, d, up);
      if (up) { const cp = new T.Mesh(cupinzeiroGeo(9), new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); cp.scale.set(2.2, (up + .6) / 3, 2.2); cp.position.y = -up - .3; g.add(cp); G.cols.push({ x: p.x, z: p.z, r: 1.6, top: p.y + .2 }); } }
    const Z = questCrystal(G, g, col, -.15, 2.4, k + 91, '#7a6a5a'); const L = new T.PointLight(col, 0, 16); L.position.y = 2; g.add(L); g.position.copy(p); scene.add(g);
    const c = { p: p.clone().setY(p.y + 1.2), g, c: Z.grp, m: Z.m, L, qz: Z, on: false }; if (it[3] === 'pedra') c.lock = boulder(G, p, 2); G.qc.push(c); });
  // porteira de aroeira com espinhos
  { const u = .745, i = Math.round(u * (C.N - 1)), s = C.S[i], g = new T.Group(), w = s.w * 2.2, h = 7, wood = new T.MeshStandardMaterial({ color: '#5a3a22', roughness: .9 }), thorn = new T.MeshStandardMaterial({ color: '#2a1a10', roughness: .8 });
    for (let k = 0; k < 16; k++) { const m = new T.Mesh(new T.CylinderGeometry(.28, .34, h * (.85 + hsh(k) * .3), 7), wood); m.position.set((k / 15 - .5) * w, h / 2 - 1, (hsh(k + 2) - .5) * .5); m.rotation.z = (hsh(k + 4) - .5) * .12; g.add(m); for (let j = 0; j < 4; j++) { const t = new T.Mesh(new T.ConeGeometry(.06, .45, 4), thorn); t.position.set(m.position.x + (hsh(k * 4 + j) - .5) * .5, 1 + j * 1.3, .3); t.rotation.x = Math.PI / 2; g.add(t); } }
    for (const y of [1.2, 3.6]) { const bar = new T.Mesh(new T.BoxGeometry(w, .25, .2), wood); bar.position.set(0, y, .35); g.add(bar); }
    const runes = []; for (let k = 0; k < 5; k++) { const r = new T.Mesh(new T.RingGeometry(.35, .55, 6), new T.MeshBasicMaterial({ color: '#3a2a18', side: T.DoubleSide })); r.position.set((k - 2) * 1.5, 5, .6); g.add(r); runes.push(r); }
    g.position.copy(place(C, u, 0)); g.lookAt(g.position.clone().add(new V3(s.t.x, 0, s.t.z))); scene.add(g); G.gate = { g, i, runes, open: 0, y0: g.position.y, h: h + 4 }; }
  { const v = makeTamandua(), p = place(C, .045, -4.5); v.position.copy(p); v.lookAt(place(C, .03, 0).setY(p.y)); scene.add(v); G.npcs.push({ id: 'tamandua', n: 'Seu Tamanduá', g: v, p, r: 3.8 }); }
  { const t = makeSeriema(), p = place(C, .715, 4.2); t.position.copy(p); t.lookAt(place(C, .7, 0).setY(p.y)); scene.add(t); G.npcs.push({ id: 'seriema', n: 'Dona Seriema', g: t, p, r: 3.6 }); }
  loadKit(G, ['boi', 'porco', 'passarinho', 'aguia', 'lua', 'cachorro'], K => { kitForest(G, K, true); cerradoBichos(G); });
  if (!T.GLTFLoader) cerradoBichos(G);
  [.07, .15, .2, .29, .4, .44, .52, .57, .61, .67, .7, .73].forEach((u, k) => spawnShadow(u, (k % 3 - 1) * 3));
  { const mb = makeMula(), ctr = place(C, .87, 0); mb.g.position.copy(ctr); mb.g.visible = false; scene.add(mb.g); G.boss = { ...mb, hp: 54 * D.ehp, max: 54 * D.ehp, st: 'trot', t: 0, chT: 3, kickT: 0, half: false, li: Math.round(.87 * (C.N - 1)), ang: 0, ctr }; }
  G.fogos = []; loadModels(G, true); }
function cerradoBichos(G) { if (G.bichosC) return; G.bichosC = 1; const C = G.C; G.animals = G.animals || [];
  [['onca', 2, makeOnca, { sp: 2.6, shy: 4 }], ['tatu', 3, makeTatuBola, { sp: 1.4, shy: 3 }]].forEach(([n, cnt, mk, o]) => { for (let k = 0; k < cnt; k++) { const g = mk(), u = .08 + (k + .5) / cnt * .6 + Math.random() * .05, i = Math.round(u * (C.N - 1)), d = (Math.random() - .5) * C.S[i].w, p = place(C, u, d); g.position.copy(p); g.rotation.y = Math.random() * 6.28; G.scene.add(g);
    G.animals.push(Object.assign({ n, g, li: i, home: u, tgt: null, wait: Math.random() * 3, sp: 1, ph: Math.random() * 6, snd: 6 + Math.random() * 12, shy: 0, fly: 0 }, o)); } }); }
function mulaTick(dt) { const B = G.boss, P = G.pl, C = G.C, D = G.D, g = B.g, t = G.t, body = B.body, sp = D.spd * (B.half ? 1.2 : 1); B.t += dt; B.hurt = (B.hurt || 0) - dt; B.chT -= dt;
  const lo = confine(C, g.position, 2.5, B.li); B.li = lo.i; const gy = C.groundY(lo.i, lo.d), toP = P.p.clone().sub(g.position).setY(0), dist = toP.length(), yawTo = Math.atan2(toP.x, toP.z), turn = (y, k) => { g.rotation.y += Math.atan2(Math.sin(y - g.rotation.y), Math.cos(y - g.rotation.y)) * Math.min(1, dt * k); };
  const gait = (f, a) => B.legs.forEach((lg, k) => { const ph = t * f + [0, Math.PI, Math.PI * .5, Math.PI * 1.5][k]; lg.rotation.x = Math.sin(ph) * a; lg.userData.lo.rotation.x = Math.max(0, -Math.sin(ph + .6)) * a * 1.4; });
  const fogo = (k) => B.fire.forEach(f => { f.s.position.y = f.y0 + (f.crina ? 0 : Math.sin(t * 9 + f.k) * .1); const s = (f.crina ? .55 : 1.3 - f.k * .08) * k * (1 + .2 * Math.sin(t * 17 + f.k * 2)); f.s.scale.set(s, s * (f.crina ? 1.2 : 1.5), 1); });
  B.tail.forEach((s, k) => { s.position.x = Math.sin(t * 5 - k * .6) * .25 * k / 3; s.material.opacity = .7 + .3 * Math.sin(t * 11 + k); }); B.L.intensity = (B.st === 'tired' ? .8 : 2.2) + Math.sin(t * 19) * .4;
  if (B.st === 'trot') { B.inv = false; B.ang += dt * .7 * sp; const tg = P.p.clone().add(new V3(Math.cos(B.ang) * 11, 0, Math.sin(B.ang) * 11)), dir = tg.sub(g.position).setY(0), l = dir.length(); if (l > .2) { dir.normalize(); g.position.addScaledVector(dir, Math.min(l, 9 * sp * dt)); turn(Math.atan2(dir.x, dir.z), 6); }
    g.position.y = lerp(g.position.y, gy, Math.min(1, dt * 8)); gait(10, .55); body.rotation.x = 0; body.position.y = Math.abs(Math.sin(t * 10)) * .12; fogo(1);
    const behind = Math.cos(yawTo - g.rotation.y) < -.5; if (dist < 4 && behind && (B.kickT -= dt) <= 0) { B.st = 'kick'; B.t = 0; } else if (B.chT <= 0) { B.st = 'rear'; B.t = 0; } else if (B.half && (B.brT = (B.brT || 4) - dt) <= 0) { B.st = 'breath'; B.t = 0; } }
  else if (B.st === 'rear') { turn(yawTo, 8); gait(0, 0); const k = Math.min(1, B.t / .5); body.rotation.x = -.7 * k; body.position.y = .9 * k; B.legs[0].rotation.x = -1.2 * k * (1 + .3 * Math.sin(t * 14)); B.legs[1].rotation.x = -1 * k * (1 + .3 * Math.cos(t * 14)); fogo(1.6);
    if (!B.neigh && B.t > .2) { B.neigh = 1; relincho(); G.shake = .3; msg('A Mula vai disparar!', 'Saia da frente ou voe!', 1100); }
    if (B.t > .85 / D.spd) { B.st = 'charge'; B.t = 0; B.neigh = 0; B.dir = toP.clone().normalize(); B.inv = true; body.rotation.x = 0; body.position.y = 0; } }
  else if (B.st === 'charge') { g.position.addScaledVector(B.dir, 24 * sp * dt); const lo2 = confine(C, g.position, 2.5, B.li); B.li = lo2.i; g.position.y = C.groundY(lo2.i, lo2.d); turn(Math.atan2(B.dir.x, B.dir.z), 12); gait(18, .8); body.rotation.x = .12; fogo(1.3);
    if ((B.ftT = (B.ftT || 0) - dt) <= 0) { B.ftT = .12; mulaFogo(g.position.clone().setY(g.position.y + .1), 5); } if ((B.stepT = (B.stepT || 0) - dt) <= 0) { B.stepT = .14; noiseHit(.08, 300, .25); G.shake = Math.max(G.shake || 0, .12); }
    if (dist < 2.6 && P.p.y - g.position.y < 4 && !B.hitP) { B.hitP = 1; hurt(18, g.position); }
    if (B.t > 1.3 || Math.abs(lo2.d) > C.S[lo2.i].w * 1.1) { B.st = 'tired'; B.t = 0; B.inv = false; B.hitP = 0; sBoom(); burst(g.position.clone().setY(g.position.y + 1), '#e8c090', 30); msg('A Mula cansou!', 'Agora: acerte a sua luz nela!', 1400); } }
  else if (B.st === 'tired') { gait(0, 0); body.rotation.x = .18; body.position.y = -.25 + Math.sin(t * 6) * .05; fogo(.45); if (B.t > 2.1) { B.st = 'trot'; B.t = 0; body.position.y = 0; B.chT = (5 + Math.random() * 2) / D.spd; } }
  else if (B.st === 'kick') { gait(0, 0); const k = B.t / .5; body.rotation.x = k < 1 ? .5 * k : .5 - (k - 1) * 1.2; B.legs[2].rotation.x = B.legs[3].rotation.x = k < 1 ? 1.2 * k : 1.2 - (k - 1) * 2;
    if (B.t > .5 && !B.kicked) { B.kicked = 1; noiseHit(.2, 1200, .4); burst(g.position.clone().addScaledVector(new V3(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y)), -2.4).setY(gy + 1), '#c8a080', 18); if (dist < 4.5 && Math.cos(yawTo - g.rotation.y) < -.3 && P.p.y - gy < 3.5) hurt(16, g.position); }
    if (B.t > 1.1) { B.st = 'trot'; B.t = 0; B.kicked = 0; B.kickT = 2.2; body.rotation.x = 0; } }
  else if (B.st === 'breath') { turn(yawTo, 6); gait(0, 0); body.rotation.x = -.25; fogo(2); if ((B.shT = (B.shT || 0) - dt) <= 0 && B.t > .4) { B.shT = .35; const o = g.position.clone().add(new V3(Math.sin(g.rotation.y) * 2.3, 4.2, Math.cos(g.rotation.y) * 2.3)), v = P.p.clone().sub(o).normalize().multiplyScalar(13 * D.spd);
      const m = new T.Sprite(new T.SpriteMaterial({ map: glowTex('255,150,40'), color: '#ffffff', transparent: true, depthWrite: false, blending: T.AdditiveBlending })); m.scale.setScalar(1.4); m.position.copy(o); G.scene.add(m); G.shots.push({ m, v, t: 0 }); tone(300, 120, .3, .12, 'sawtooth'); }
    if (B.t > 1.6) { B.st = 'trot'; B.t = 0; B.brT = 6 + Math.random() * 2; body.rotation.x = 0; } }
  if (B.st !== 'charge' && dist < 2 && (B.cd = (B.cd || 0) - dt) <= 0) { B.cd = 1; hurt(12, g.position); }
  mulaFogosTick(dt); bossFx(dt); const fk = B.hurt > 0 ? .9 : 0; B.skin.emissive.setRGB(fk, fk * .6, fk * .3); G.ui.querySelector('.boss .bar i').style.width = Math.max(0, B.hp / B.max * 100) + '%'; }
function relincho() { const c = SFX.c; if (!c) return; const o = c.createOscillator(), gg = c.createGain(), l = c.createOscillator(), lg = c.createGain(), t0 = c.currentTime; o.type = 'sawtooth'; o.frequency.setValueAtTime(700, t0); o.frequency.linearRampToValueAtTime(1100, t0 + .25); o.frequency.linearRampToValueAtTime(380, t0 + 1); l.frequency.value = 22; lg.gain.value = 60; l.connect(lg); lg.connect(o.frequency);
  gg.gain.setValueAtTime(0, t0); gg.gain.linearRampToValueAtTime(.07, t0 + .05); gg.gain.exponentialRampToValueAtTime(.001, t0 + 1.1); o.connect(gg); gg.connect(SFX.m); o.start(t0); l.start(t0); o.stop(t0 + 1.2); l.stop(t0 + 1.2); }
// capim pegando fogo atrás da Mula: queima quem está no chão
let FOGOM = null; function mulaFogo(p, life) { if (!FOGOM) FOGOM = new T.SpriteMaterial({ map: glowTex('255,120,30'), color: '#ffffff', transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  if (G.fogos.length > 40) { const o = G.fogos.shift(); G.scene.remove(o.s); } const s = new T.Sprite(FOGOM); s.position.copy(p).setY(p.y + .6); s.scale.set(1.4, 1.8, 1); G.scene.add(s); G.fogos.push({ s, p: p.clone(), t: 0, life }); }
function mulaFogosTick(dt) { const P = G.pl; if (!G.fogos) return; G.fogos = G.fogos.filter(f => { f.t += dt; const k = f.t / f.life, sc = (k < .1 ? k * 10 : k > .8 ? (1 - k) * 5 : 1) * (1 + .15 * Math.sin(G.t * 20 + f.p.x)); f.s.scale.set(1.4 * sc, 1.9 * sc, 1);
    if (!G.dead && Math.hypot(P.p.x - f.p.x, P.p.z - f.p.z) < 1.3 && P.p.y - f.p.y < 2.2 && (G.fogoCd = (G.fogoCd || 0) - dt) <= 0) { G.fogoCd = .7; hurt(8, f.p); }
    if (Math.random() < dt * 3) burst(f.p.clone().setY(f.p.y + 1), '#ffa040', 2); if (k >= 1) { G.scene.remove(f.s); return false; } return true; }); }
function mulaReset(dead) { (G.fogos || []).forEach(f => G.scene.remove(f.s)); G.fogos = []; const B = G.boss; if (!B) return; if (!dead) { B.st = 'trot'; B.t = 0; B.inv = false; B.body.position.y = 0; B.body.rotation.x = 0; B.g.position.copy(B.ctr); B.chT = 3; } }
function cerradoTick(dt) { const P = G.pl, t = G.t; if (G.dust) { const a = G.dust.geometry.attributes.position; for (let k = 0; k < a.count; k++) { let x = a.getX(k) + Math.sin(t * .3 + k) * dt * .4 + dt * .3, y = a.getY(k) + Math.sin(t * .7 + k * 1.3) * dt * .2; if (x > 25) x -= 50; a.setX(k, x); a.setY(k, y); } a.needsUpdate = true; G.dust.position.set(P.p.x, P.p.y - 3, P.p.z); }
  if (!G.bossOn && G.fogos && G.fogos.length) mulaFogosTick(dt); }

Object.assign(FORMAS, { onca: { n: 'Onça-pintada', i: '🐆', d: 'A rainha do cerrado: rápida, pula alto e a luz bate bem mais forte.', spd: 1.6, jump: 12, drain: 2.4, def: .85, atk: 1.7 },
  tatu: { n: 'Tatu-bola', i: '🛡️', d: 'Correndo, vira uma bola: rola, derruba sombras e quebra pedras. E leva pouco dano.', spd: 1.75, jump: 7, drain: 2.2, def: .4, atk: 1, charge: 1 } });
Object.assign(FSC, { tatu: 1.5, onca: 1 });
function tatuTick(dt) { const L = G.pl.lume; if (G.forma !== 'tatu' || !L.form) return; const b = L.form.userData.body.children[0], mv = Math.hypot(G.pl.v.x, G.pl.v.z), bola = mv > 5 && G.pl.gnd;
  b.userData.legs.forEach(l => l.visible = !bola); if (bola) { b.rotation.x += dt * mv * 1.6; b.position.y = .1; b.scale.set(1, 1.08, .9); } else { b.rotation.x = 0; b.position.y = 0; b.scale.set(1, 1, 1); } }
SIDE.cerrado = { npc: 'tamandua', n: 4, it: 'pequi', its: 'pequis', ace: 'couro', col: '#e8d040', mk: () => { const g = new T.Group(), m = new T.Mesh(new T.SphereGeometry(.2, 12, 10), SM('#7a9a30', { roughness: .6 })); g.add(m); const st = new T.Mesh(new T.CylinderGeometry(.02, .02, .12, 5), SM('#5a3a1a')); st.position.y = .22; g.add(st); return g; },
  offer: ['Ah, e tem mais uma coisa, pequena chama...', 'A Dona Seriema queria fazer arroz com pequi para a festa, mas a Mula assustou todo mundo e os pequis rolaram pelo cerrado.', 'Ache quatro pequis e eu te dou um chapéu de couro de vaqueiro igualzinho ao meu!'], thanks: ['Quatro pequis! Cuidado com o espinho de dentro, viu? Tome o seu chapéu de couro, vaqueiro!'] };
ACES.couro = ['Chapéu de couro', '🤠', 'Missão do Seu Tamanduá (cerrado)'];
SIDE_REG.push('cerrado');
Object.assign(TALK, {
  tamandua0: ['Hum? Uma luzinha azul... Boa tarde! Eu sou o Seu Tamanduá-bandeira.', 'Aqui é o Cerrado. De dia faz um calor danado, de noite o céu fica cheio de estrelas.', 'Mas agora toda noite passa galopando a Mula sem Cabeça, soltando fogo pelo pescoço e queimando o capim!', 'Os cristais de âmbar que iluminavam as veredas se apagaram. Um ficou em cima do cupinzeiro gigante, outro na ilhota da vereda e outro atrás de uma pedra.', 'Dizem que a onça-pintada e o tatu-bola andam por aí. Encoste neles e use a LUZ para aprender a forma deles!'],
  tamandua1: ['Ainda tem cristal de âmbar apagado. Olhe em cima do cupinzeiro grandão e lá no meio da vereda, perto dos buritis.', 'Se a pedra estiver no caminho, vire tatu-bola e role com tudo!'],
  tamandua2: ['O cerrado está brilhando de novo! Até os buritis parecem mais felizes.'],
  seriema0: ['Ká-ká-ká! Que susto! Sou a Dona Seriema.', 'A Mula sem Cabeça mora depois da porteira de aroeira. Ela corre como um raio!', 'Quando ela empinar e relinchar, saia da frente: ela dispara em linha reta e deixa o capim pegando fogo.', 'Depois da corrida ela fica cansada. É a hora de acertar! E nunca fique atrás dela: ela dá coice!'],
  seriema1: ['A porteira abriu! Vá lá e quebre a maldição da Mula. Ká-ká!'],
  seriema2: ['A maldição acabou! A Mula voltou a ser a Dona Rosa, que mora na fazenda lá embaixo. Ká-ká-ká!'] });
MUS.cerrado = { root: 294, sc: [0, 2, 4, 5, 7, 9, 10], bpm: 84, w: 'triangle' };
DIARIO.push(['tamandua', 'Seu Tamanduá', 'Tamanduá-bandeira de chapéu de couro. Come cupim e conhece cada vereda do cerrado.'], ['seriema', 'Dona Seriema', 'Corre muito e canta alto: ká-ká-ká! Avisa todo mundo quando vem perigo.'],
  ['mula', 'Mula sem Cabeça', 'Na verdade é a Dona Rosa, presa por uma maldição da escuridão. Corre com ferraduras de prata e fogo no lugar da cabeça.'],
  ['onca', 'Onça-pintada', 'O maior gato das Américas. Cada onça tem pintas diferentes, como uma impressão digital.'], ['tatu', 'Tatu-bola', 'Quando sente perigo, se fecha numa bola perfeita. Só existe no Brasil!'],
  ['sombraviva', 'Sombra viva', 'Quando a escuridão toca alguém, a pele fica preta e brilha por dentro. Nos amigos a luz é dourada: é a luz boa que ainda resiste.']);
CONQ.push(['🔥', 'Maldição quebrada', 'Termine o Cerrado da Mula sem Cabeça', s => !!s.cerrado], ['🐆', 'Pintada', 'Aprenda a forma de onça-pintada', s => (s.formas || []).includes('onca')], ['🛡️', 'Bola de tatu', 'Aprenda a forma de tatu-bola', s => (s.formas || []).includes('tatu')]);
CREDITOS.splice(CREDITOS.length - 1, 0, ['Cerrado', 'Ipês, buritis, cupinzeiros e o capim dourado: tudo feito no próprio jogo']);
ORDEM.push('cerrado'); MSKIN.cerrado = ['#1a0e06', '#ff8a2a', '#ffd23a'];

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

REG.vila.next = 'pantano'; REG.vila.done = ['Vila do Sol Poente concluída!', 'Você acendeu os lampiões e o Saci devolveu a luz. O Pântano da Iara espera por você!'];
REG.forest.crysEnv = REG.vila.crysEnv = ['#a8c8f0', '#4a5a40', [['#fff4d0', 5, 6, 2], ['#ffffff', -4, 5, -3]]];
REG.pantano = { name: 'Pântano da Iara', build: buildPantano, env: envPantano, decorate: decoratePantano, setup: setupPantano, first: 'sapo', tick: iaraTick, rockTint: '#6a6a58', runeOn: '#ff9ad0', amb: pantanoTick, reset: iaraReset,
  light: c => { qzLight(c); c.L.intensity = 2.4; burst(c.p, '#9fffe0', 40); }, itemMsg: n => 'Cristal d\'água aceso! ' + n + '/5', allMsg: ['A cerca de juncos se abriu!', 'Siga até a lagoa da Iara'],
  quest: () => G.lit >= 5 ? 'Passe a cerca e quebre o encanto da Iara' : G.quest === 0 ? 'Fale com o Seu Cururu' : 'Acenda os cristais d\'água: ' + G.lit + '/5',
  talkKey: id => { if (id === 'sapo') { const k = G.quest === 0 ? 'sapo0' : G.lit >= 5 ? 'sapo2' : 'sapo1'; if (G.quest === 0) G.quest = 1; return k; } return G.bossDead ? 'garca2' : G.lit >= 5 ? 'garca1' : 'garca0'; },
  bossName: 'IARA', bossIntro: ['IARA, A MÃE D\'ÁGUA', 'Acerte quando ela subir na pedra para cantar!'], bossDown: ['O encanto da Iara se quebrou!', 'Ela deixou um fragmento de luz'],
  onHalf: B => { msg('A Iara está furiosa!', 'Cuidado com o redemoinho no meio da lagoa', 2400); }, onAttack: iaraHit, hitY: 1.8,
  done: ['Pântano da Iara concluído!', 'Você acendeu os cristais d\'água e quebrou o encanto da Iara. O Vulcão do Boitatá espera por você!'], next: 'vulcao', bossId: 'iara', power: 'Mergulho (qualquer forma mergulha e nada no fundo dos lagos).',
  grade: { fog: '#5c6a52', k: .55, dens: .012, sky: ['#6a7884', '#a4a88a', '#4a5440'], sk: .45, hemi: .9, sun: .75 }, crysEnv: ['#9aa494', '#2a3020', [['#e8f0d0', 3, 6, 2], ['#9fffd8', -4, 1, -2]]], water: ['#46603e', '#0e2212', .8], uw: '#16301e' };
REG.vulcao = { name: 'Vulcão do Boitatá', build: buildVulcao, env: envForest, decorate: decorateVulcao, setup: setupVulcao, first: 'teiu', tick: boitataTick, rockTint: '#4a403c', runeOn: '#ffb040', amb: vulcaoTick, reset: boitataReset,
  light: c => { qzLight(c); c.L.intensity = 2.6; burst(c.p, '#ffc070', 40); }, itemMsg: n => 'Cristal de obsidiana aceso! ' + n + '/5', allMsg: ['O portão de basalto se abriu!', 'Siga até a cratera do Boitatá'],
  quest: () => G.lit >= 5 ? 'Passe o portão e acalme o Boitatá' : G.quest === 0 ? 'Fale com o Teiú' : 'Acenda os cristais de obsidiana: ' + G.lit + '/5',
  talkKey: id => { if (id === 'teiu') { const k = G.quest === 0 ? 'teiu0' : G.lit >= 5 ? 'teiu2' : 'teiu1'; if (G.quest === 0) G.quest = 1; return k; } return G.bossDead ? 'coru2' : G.lit >= 5 ? 'coru1' : 'coru0'; },
  bossName: 'BOITATÁ', bossIntro: ['BOITATÁ, A COBRA DE FOGO', 'Desvie da investida e acerte a cabeça!'], bossDown: ['Os olhos do Boitatá voltaram a brilhar com luz boa!', 'Ele deixou um fragmento de luz'],
  onHalf: B => { msg('O Boitatá ficou mais forte!', 'Agora ele mergulha na terra: voe!', 2400); B.burT = 2; }, hitY: 0,
  done: ['Vulcão do Boitatá concluído!', 'Você devolveu a luz aos olhos do Boitatá e as matas estão protegidas de novo. Obrigado por jogar até aqui, pequena chama!'], bossId: 'boitata', power: 'Chama do Boitatá (sua luz queima o dobro nas sombras).',
  grade: { fog: '#4a2c22', k: .9, dens: .012, sky: ['#241418', '#a8461e', '#3a1a12'], sk: .88, hemi: .8, sun: .65 }, crysEnv: ['#5a2a1c', '#1a0604', [['#ff8a30', 4, -1, 2], ['#ffc060', -3, 2, -4], ['#ff5010', 0, -3, 0]]] };
REG.vulcao.next = 'neve'; REG.vulcao.done = ['Vulcão do Boitatá concluído!', 'Você devolveu a luz aos olhos do Boitatá. Lá no alto, na Serra Gelada, um uivo triste ecoa...'];
REG.vulcao.tempoF = () => ['sol', 'nublado', 'neblina'][Math.floor(Math.random() * 3)];
REG.neve = { name: 'Serra Gelada do Lobisomem', build: buildNeve, env: envForest, decorate: decorateNeve, setup: setupNeve, first: 'guara', tick: lobisomemTick, rockTint: '#b8c4d4', runeOn: '#bfe8ff', amb: neveTick, reset: lobisomemReset,
  light: c => { qzLight(c); c.L.intensity = 2.4; burst(c.p, '#dff4ff', 40); }, itemMsg: n => 'Cristal de gelo aceso! ' + n + '/5', allMsg: ['O portão de gelo se abriu!', 'Suba até o topo da serra'],
  quest: () => G.lit >= 5 ? 'Passe o portão e liberte o Lobisomem' : G.quest === 0 ? 'Fale com a Dona Guará' : 'Acenda os cristais de gelo: ' + G.lit + '/5',
  talkKey: id => { if (id === 'guara') { const k = G.quest === 0 ? 'guara0' : G.lit >= 5 ? 'guara2' : 'guara1'; if (G.quest === 0) G.quest = 1; return k; } return G.bossDead ? 'quati2' : G.lit >= 5 ? 'quati1' : 'quati0'; },
  bossName: 'LOBISOMEM', bossIntro: ['LOBISOMEM', 'Voe do uivo, saia de baixo do pulo e acerte quando ele cansar!'], bossDown: ['O Lobisomem voltou a ser o Seu Lobato!', 'Ele deixou um fragmento de luz'],
  onHalf: B => { msg('O Lobisomem está furioso!', 'Agora o uivo chama lobos de sombra e nevasca', 2400); }, hitY: 2.2,
  done: ['Serra Gelada concluída!', 'Você libertou o Seu Lobato. Lá longe, no Cerrado, um relincho de fogo corta a noite...'], bossId: 'lobisomem', next: 'cerrado',
  tempoF: () => Math.random() < .75 ? 'neve' : 'nublado',
  grade: { fog: '#d4deea', k: .45, dens: .001, sky: ['#5a78a8', '#c8d8ee', '#e8eef4'], sk: .5, hemi: 1.1, sun: 1 }, crysEnv: ['#c8d8ee', '#8a98b0', [['#ffffff', 4, 6, 2], ['#9fdcff', -4, 2, -3]]], water: ['#8ab8d8', '#1a3a50', .7], uw: '#2a4a60' };
REG.cerrado = { name: 'Cerrado da Mula sem Cabeça', build: buildCerrado, env: envForest, decorate: decorateCerrado, setup: setupCerrado, first: 'tamandua', tick: mulaTick, rockTint: '#a06a48', runeOn: '#ffb030', amb: cerradoTick, reset: mulaReset,
  light: c => { qzLight(c); c.L.intensity = 2.5; burst(c.p, '#ffd080', 40); }, itemMsg: n => 'Cristal de âmbar aceso! ' + n + '/5', allMsg: ['A porteira de aroeira se abriu!', 'Siga até o campo da Mula'],
  quest: () => G.lit >= 5 ? 'Passe a porteira e quebre a maldição da Mula' : G.quest === 0 ? 'Fale com o Seu Tamanduá' : 'Acenda os cristais de âmbar: ' + G.lit + '/5',
  talkKey: id => { if (id === 'tamandua') { const k = G.quest === 0 ? 'tamandua0' : G.lit >= 5 ? 'tamandua2' : 'tamandua1'; if (G.quest === 0) G.quest = 1; return k; } return G.bossDead ? 'seriema2' : G.lit >= 5 ? 'seriema1' : 'seriema0'; },
  bossName: 'MULA SEM CABEÇA', bossIntro: ['MULA SEM CABEÇA', 'Saia da frente quando ela disparar e acerte quando ela cansar!'], bossDown: ['A maldição se quebrou! A Mula voltou a ser a Dona Rosa!', 'Ela deixou o último fragmento de luz'],
  onHalf: B => { msg('A Mula está furiosa!', 'Agora ela cospe bolas de fogo pelo pescoço', 2400); B.brT = 1; }, hitY: 2.4,
  done: ['Cerrado concluído!', 'Você quebrou a maldição da Mula sem Cabeça e juntou todos os fragmentos de luz. O mundo inteiro brilha de novo!'], bossId: 'mula', fim: true,
  tempoF: () => ['sol', 'sol', 'nublado', 'chuva'][Math.floor(Math.random() * 4)],
  grade: { fog: '#e0c8a0', k: .5, dens: .004, sky: ['#4a7ac8', '#f0c890', '#e8a060'], sk: .55, hemi: 1.05, sun: 1.15 }, crysEnv: ['#f0d0a0', '#6a5030', [['#fff0c0', 5, 6, 2], ['#ffb060', -4, 2, -3]]], water: ['#4a7a5a', '#10281a', .75], uw: '#18382a' };
window.LUME = { dbg: { talk, nextLine, SIDE, locate, aceApply, setForma, spawnShadow, place }, start: (d, reg) => { G0dif = d; if (!reg) { let s = {}; try { s = JSON.parse(localStorage.getItem('lume') || '{}'); } catch (e) { } reg = s.neve ? 'cerrado' : s.vulcao ? 'neve' : s.pantano ? 'vulcao' : s.vila ? 'pantano' : s.forest ? 'vila' : s.cave ? 'forest' : 'cave'; } start(d, reg); }, get G() { return G; } };
})();
