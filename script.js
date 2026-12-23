// ลิงก์จริงบน GitHub Pages: QR และลิงก์ที่คัดลอกจะชี้มาที่นี่เสมอ (ไม่ใช่ localhost)
const BASE_URL = 'https://sentzaeatpara.github.io/utcc-congrat/';

// Google Apps Script Web App (เก็บคำด่าจากนัทลง Google Sheet ให้ทุกเครื่องเห็นตรงกัน)
const SHEET_API_URL = 'https://script.google.com/macros/s/AKfycbzFQnQDPi2Mtrs25irnUY9YITmVhGAi3z_N2LbYY6jkJZCEvrLXG9ZU_0jVbPqA_-Llyg/exec';
const INSULT_STORAGE_KEY = 'nat_insult_to_art';

const params = new URLSearchParams(window.location.search);
const currentId = params.get('id');
// โหมดแอดมิน/ทดสอบ: เปิดหน้ารวมรายชื่อได้ และมีปุ่มย้อนกลับในหน้าการ์ด
const isAdmin = params.get('admin') === 'true';

const welcomeView = document.getElementById('welcome-view');
const directoryView = document.getElementById('directory-view');
const quizView = document.getElementById('quiz-view');
const cardView = document.getElementById('card-view');
const toastEl = document.getElementById('toast');

let toastTimer;

function showToast(msg, type = 'default') {
  toastEl.textContent = msg;
  toastEl.className = `toast show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('show');
  }, 2600);
}

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let confettiRun = 0;

// พลุกระดาษ: ระเบิดออกจากจุด (originX, originY) + โปรยจากด้านบน
function launchConfetti(originX, originY) {
  const canvas = document.getElementById('confetti-canvas');
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  // ปรับขนาด canvas เฉพาะตอนขนาดจอเปลี่ยน (ตั้ง width/height = จองหน่วยความจำใหม่ทั้งผืน → กระตุก)
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const ox = originX ?? W / 2;
  const oy = originY ?? H / 2;
  const colors = ['#f5b700', '#ffd34d', '#4aa3df', '#1d63b8', '#ff6b6b', '#ffffff'];
  const pick = () => colors[Math.floor(Math.random() * colors.length)];
  const burstCount = prefersReducedMotion ? 40 : 110;
  const rainCount = prefersReducedMotion ? 0 : 60;
  const pieces = [];

  for (let i = 0; i < burstCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 5 + Math.random() * 11;
    pieces.push({
      x: ox, y: oy,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 5,
      w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
      color: pick(), rot: Math.random() * 360, vr: -12 + Math.random() * 24,
      flip: Math.random() * Math.PI, round: Math.random() < 0.25
    });
  }
  for (let i = 0; i < rainCount; i++) {
    pieces.push({
      x: Math.random() * W, y: -20 - Math.random() * H * 0.6,
      vx: -1.5 + Math.random() * 3, vy: 2 + Math.random() * 3,
      w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
      color: pick(), rot: Math.random() * 360, vr: -8 + Math.random() * 16,
      flip: Math.random() * Math.PI, round: false
    });
  }

  const run = ++confettiRun;
  let frame = 0;
  const startT = performance.now();
  let prev = 0;
  function update(now) {
    if (run !== confettiRun) return; // มีพลุชุดใหม่มาแทนแล้ว
    // คิดตามเวลาจริง (s = จำนวน "เฟรม 60fps" ที่ผ่านไป) มือถือที่เฟรมตกพลุจะไม่ช้าลงเป็นสโลว์โมชัน
    const s = prev ? Math.min(3, (now - prev) / 16.67) : 1;
    prev = now;
    const drag = Math.pow(0.985, s);
    ctx.clearRect(0, 0, W, H);
    let alive = 0;
    for (const p of pieces) {
      p.vx *= drag;
      p.vy = p.vy * drag + 0.22 * s;
      p.x += p.vx * s;
      p.y += p.vy * s;
      p.rot += p.vr * s;
      p.flip += 0.12 * s;
      if (p.y > H + 30) continue;
      alive++;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rot * Math.PI) / 180);
      ctx.scale(1, Math.cos(p.flip)); // พลิกไปมาเหมือนกระดาษ
      ctx.fillStyle = p.color;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    }
    frame++;
    if (alive > 0 && frame < 300 * 1.5 && performance.now() - startT < 5000) {
      requestAnimationFrame(update);
    } else {
      ctx.clearRect(0, 0, W, H);
    }
  }
  update();
}

// ประกายทอง/โบเก้ลอยช้าๆ บนพื้นหลัง (canvas เดียว, pointer-events: none)
function initSparkles() {
  const canvas = document.getElementById('sparkle-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  // วาด sprite ไว้ล่วงหน้าครั้งเดียว แล้วใช้ drawImage (เร็วกว่าวาด gradient ทุกเฟรม)
  function makeSprite(inner, outer, star) {
    const s = document.createElement('canvas');
    s.width = s.height = 64;
    const c = s.getContext('2d');
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, inner);
    g.addColorStop(0.35, outer);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    if (star) {
      c.fillStyle = 'rgba(255,245,200,0.9)';
      c.beginPath();
      c.moveTo(32, 6); c.lineTo(35, 29); c.lineTo(58, 32); c.lineTo(35, 35);
      c.lineTo(32, 58); c.lineTo(29, 35); c.lineTo(6, 32); c.lineTo(29, 29);
      c.closePath();
      c.fill();
    }
    return s;
  }
  const sprites = [
    makeSprite('rgba(255,236,170,1)', 'rgba(245,183,0,0.35)', true),   // ประกายดาวทอง
    makeSprite('rgba(255,220,120,0.9)', 'rgba(245,183,0,0.18)', false), // โบเก้ทอง
    makeSprite('rgba(170,210,255,0.8)', 'rgba(74,163,223,0.15)', false) // โบเก้ฟ้า
  ];

  let W = 0, H = 0, parts = [];

  function spawn(randomY) {
    const kind = Math.random() < 0.35 ? 0 : (Math.random() < 0.6 ? 1 : 2);
    return {
      sprite: sprites[kind],
      x: Math.random() * W,
      y: randomY ? Math.random() * H : H + 30,
      size: kind === 0 ? 10 + Math.random() * 14 : 14 + Math.random() * 30,
      vy: -(0.12 + Math.random() * 0.35),
      sway: 0.2 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2,
      tw: 0.6 + Math.random() * 1.6,
      alpha: kind === 0 ? 0.55 + Math.random() * 0.4 : 0.18 + Math.random() * 0.3
    };
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(46, Math.max(18, (W * H) / 16000)));
    parts = Array.from({ length: count }, () => spawn(true));
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    const s = t / 1000;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (!prefersReducedMotion) {
        p.y += p.vy;
        p.x += Math.sin(s * 0.5 + p.phase) * p.sway * 0.3;
        if (p.y < -40) parts[i] = spawn(false);
      }
      ctx.globalAlpha = p.alpha * (0.55 + 0.45 * Math.sin(s * p.tw + p.phase));
      ctx.drawImage(p.sprite, p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (!prefersReducedMotion) requestAnimationFrame(draw);
  }

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resize();
      if (prefersReducedMotion) draw(0);
    }, 150);
  });

  resize();
  requestAnimationFrame(draw);
}

// ประกายทอง/ละอองลอยบนหน้าการ์ด: สุ่มวางเฉพาะขอบซ้าย-ขวาและช่วงล่าง
// ไม่วางกลางบน (โซนใบหน้าตัวละคร) และลอยขึ้นแค่ระยะสั้น จึงไม่บังหน้า
function spawnCardParticles(container) {
  if (!container || prefersReducedMotion) return;
  container.textContent = '';
  const rand = (a, b) => a + Math.random() * (b - a);
  const zones = [
    () => [rand(5, 24), rand(22, 88)],   // ขอบซ้าย
    () => [rand(76, 95), rand(22, 88)],  // ขอบขวา
    () => [rand(14, 86), rand(66, 86)]   // ช่วงล่าง (ตัว/ชุดครุย) เหนือแบนเนอร์
  ];
  const count = window.innerWidth < 480 ? 12 : 16;

  for (let i = 0; i < count; i++) {
    const [x, y] = zones[i % zones.length]();
    const glint = Math.random() < 0.45;
    const d = rand(5, 9);
    const delay = -rand(0, d); // เริ่มกลางรอบ ไม่โผล่พร้อมกันหมด
    const p = document.createElement('span');
    p.className = `fx-p ${glint ? 'glint' : 'dot'}`;
    p.style.cssText = [
      `--x:${x.toFixed(1)}%`,
      `--y:${y.toFixed(1)}%`,
      `--s:${(glint ? rand(9, 15) : rand(5, 9)).toFixed(1)}px`,
      `--d:${d.toFixed(2)}s`,
      `--delay:${delay.toFixed(2)}s`
    ].join(';');
    container.appendChild(p);

    // ลอยขึ้น-จางหาย ด้วยตัวเลขจริง (ไม่ใช้ var ใน keyframes) → เบราว์เซอร์ส่งให้ GPU ทำได้ทั้งหมด
    const o = glint ? rand(0.7, 1) : rand(0.5, 0.8);
    const end = `translate3d(${rand(-12, 12).toFixed(0)}px, ${(-rand(28, 64)).toFixed(0)}px, 0) scale(1)`;
    p.animate([
      { opacity: 0, transform: 'translate3d(0, 0, 0) scale(0.6)', offset: 0 },
      { opacity: o, offset: 0.2 },
      { opacity: o, offset: 0.8 },
      { opacity: 0, transform: end, offset: 1 }
    ], { duration: d * 1000, delay: delay * 1000, iterations: Infinity, easing: 'ease-in-out' });
  }
}

/* ==========================================================
   SoundFX: เสียงสังเคราะห์ด้วย Web Audio API (ไม่ใช้ไฟล์ MP3)
   เบราว์เซอร์ยอมให้เล่นเสียงได้หลังผู้ใช้แตะครั้งแรกเท่านั้น → เรียก unlock() ในจังหวะที่ผู้ใช้แตะ
   ========================================================== */
const SOUND_MUTE_KEY = 'utcc_sound_muted';
const SoundFX = (() => {
  let ctx = null;
  let master = null;
  let noiseBuf = null;
  let muted = localStorage.getItem(SOUND_MUTE_KEY) === '1';
  const VOLUME = 0.55;

  function unlock() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : VOLUME;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      if (!noiseBuf) noise(); // เตรียม noise ไว้ก่อน ไม่ให้ไปสร้างตอนฉีกพอดี
    } catch (e) { /* ไม่มีเสียงก็ใช้งานต่อได้ */ }
  }

  const ready = () => ctx && master && !muted && ctx.state === 'running';

  function noise() {
    if (!noiseBuf) {
      const len = Math.floor(ctx.sampleRate * 0.6);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    return src;
  }

  // เสียงระฆังใสๆ หนึ่งโน้ต
  function bell(freq, start, dur, vol, type = 'sine') {
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o2.type = 'triangle';
    o.frequency.value = freq;
    o2.frequency.value = freq * 1.004; // detune นิดๆ ให้ดูมีประกาย
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g);
    o2.connect(g);
    g.connect(master);
    o.start(start);
    o2.start(start);
    o.stop(start + dur + 0.05);
    o2.stop(start + dur + 0.05);
  }

  // ฉีกซองฟอยล์: noise ผ่าน band-pass ที่กวาดความถี่ขึ้น + ความดังกระตุกๆ เหมือนเสียงฉีก
  function tear() {
    if (!ready()) return;
    const t = ctx.currentTime;
    const src = noise();
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 0.9;
    bp.frequency.setValueAtTime(900, t);
    bp.frequency.exponentialRampToValueAtTime(5200, t + 0.32);
    const g = ctx.createGain();
    const n = 48;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      curve[i] = Math.pow(1 - i / n, 1.4) * (0.35 + Math.random() * 0.65) * 0.9;
    }
    g.gain.setValueCurveAtTime(curve, t, 0.38);
    src.connect(bp).connect(g).connect(master);
    src.start(t);
    src.stop(t + 0.4);

    // เสียงวูบต่ำๆ ตามหลัง
    const s2 = noise();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(500, t);
    lp.frequency.exponentialRampToValueAtTime(2400, t + 0.3);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.exponentialRampToValueAtTime(0.45, t + 0.06);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    s2.connect(lp).connect(g2).connect(master);
    s2.start(t);
    s2.stop(t + 0.36);
  }

  // การ์ด SSR โผล่: คอร์ดไล่ขึ้น C-E-G-C + ประกายเสียงสูง
  function chime() {
    if (!ready()) return;
    const t = ctx.currentTime + 0.02;
    [1046.5, 1318.5, 1568, 2093].forEach((f, i) => {
      bell(f, t + i * 0.075, 1.4, 0.16);
      bell(f * 2.01, t + i * 0.075, 0.6, 0.04);
    });
    bell(523.25, t, 1.6, 0.06);
    bell(784, t + 0.05, 1.6, 0.05);
    for (let k = 0; k < 6; k++) {
      bell(3000 + Math.random() * 2500, t + 0.3 + k * 0.06, 0.25, 0.025);
    }
  }

  // พลิกการ์ด: วูบสั้นๆ + คลิกเบาๆ
  function flip() {
    if (!ready()) return;
    const t = ctx.currentTime;
    const src = noise();
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(2600, t);
    bp.frequency.exponentialRampToValueAtTime(700, t + 0.16);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.32, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    src.connect(bp).connect(g).connect(master);
    src.start(t);
    src.stop(t + 0.2);
    bell(2200, t + 0.005, 0.04, 0.05);
  }

  function setMuted(m) {
    muted = m;
    localStorage.setItem(SOUND_MUTE_KEY, m ? '1' : '0');
    if (master) master.gain.setTargetAtTime(m ? 0 : VOLUME, ctx.currentTime, 0.02);
  }

  return { unlock, tear, chime, flip, setMuted, isMuted: () => muted };
})();

// สั่นเบาๆ (Android ส่วนใหญ่รองรับ, iOS Safari ไม่รองรับ → ข้ามเงียบๆ)
function haptic(ms = 25) {
  try {
    if (navigator.vibrate) navigator.vibrate(ms);
  } catch (e) { /* ignore */ }
}

function initSoundToggle() {
  const btn = document.getElementById('sound-toggle');
  if (!btn) return;
  const render = () => {
    const m = SoundFX.isMuted();
    btn.textContent = m ? '🔇' : '🔊';
    btn.setAttribute('aria-label', m ? 'เปิดเสียง' : 'ปิดเสียง');
    btn.setAttribute('aria-pressed', String(m));
  };
  btn.addEventListener('click', e => {
    e.stopPropagation();
    SoundFX.unlock();
    SoundFX.setMuted(!SoundFX.isMuted());
    render();
  });
  render();
}

/* ==========================================================
   Gyro: เอียง/หมุนมือถือแล้วการ์ดขยับตาม
   หลัก: devicemotion.rotationRate (ความเร็วการหมุนรอบแกนของตัวเครื่อง)
     → ได้ผลเหมือนกันไม่ว่าจะถือเครื่องตั้งตรง เอน หรือวางราบ
       (deviceorientation อย่างเดียว: ถือเครื่องตั้งตรงแล้วหมุนซ้าย-ขวา ค่า gamma แทบไม่เปลี่ยน → การ์ดไม่ขยับ)
   สำรอง: deviceorientation (beta/gamma) สำหรับเครื่องที่ไม่ส่ง rotationRate
   iOS 13+ ต้องขอสิทธิ์ภายในจังหวะที่ผู้ใช้แตะ → request() เรียกตอนแตะซอง/พลิกการ์ด
   ========================================================== */
const Gyro = (() => {
  const state = { x: 0, y: 0, last: 0 };
  let listening = false;
  let asking = false;
  let base = null;
  let motion = { x: 0, y: 0, t: 0, last: 0 };
  const DECAY_S = 1.8;   // ถือนิ่งๆ การ์ดค่อยๆ กลับมาตรงใน ~2 วิ
  const GAIN = 1.25;     // หมุนเครื่อง 12° → การ์ดเอียง ~15°

  const screenAngle = () => {
    const a = (screen.orientation && typeof screen.orientation.angle === 'number')
      ? screen.orientation.angle
      : (window.orientation || 0);
    return ((a % 360) + 360) % 360;
  };

  // แปลงค่ารอบแกนเครื่อง (รอบแกนตั้ง g, รอบแกนนอน b) → แกนของหน้าจอตามการหมุนจอ
  function toScreen(g, b) {
    switch (screenAngle()) {
      case 90: return [b, -g];
      case 180: return [-g, -b];
      case 270: return [-b, g];
      default: return [g, b];
    }
  }

  function onMotion(e) {
    const rr = e.rotationRate;
    if (!rr || rr.beta == null || rr.gamma == null) return;
    const now = performance.now();
    const dt = motion.t ? Math.min(0.1, (now - motion.t) / 1000) : 0;
    motion.t = now;
    if (!dt) return;
    const dead = v => (Math.abs(v) < 0.6 ? 0 : v); // ตัด noise ตอนถือนิ่ง
    const [xr, yr] = toScreen(dead(rr.gamma), dead(rr.beta));
    const f = Math.exp(-dt / DECAY_S);
    motion.x = (motion.x + xr * dt) * f;
    motion.y = (motion.y + yr * dt) * f;
    motion.last = now;
    state.x = motion.x * GAIN;
    state.y = motion.y * GAIN;
    state.last = now;
    debugShow('motion', rr.gamma, rr.beta);
  }

  function onOrient(e) {
    if (e.beta == null || e.gamma == null) return; // desktop ส่วนใหญ่ส่งค่า null
    if (performance.now() - motion.last < 500) return; // มี rotationRate อยู่แล้ว ใช้อันนั้น
    const [x, y] = toScreen(e.gamma, e.beta);
    debugShow('orient', e.gamma, e.beta);
    if (!base) base = { x, y };
    // ค่อยๆ ปรับจุดศูนย์กลางตามท่าถือ (~4 วิ) ถือเอียงค้างไว้ การ์ดจะค่อยๆ กลับมาตรง
    base.x += (x - base.x) * 0.004;
    base.y += (y - base.y) * 0.004;
    state.x = x - base.x;
    state.y = y - base.y;
    state.last = performance.now();
  }

  function listen() {
    if (listening) return;
    listening = true;
    window.addEventListener('devicemotion', onMotion);
    window.addEventListener('deviceorientation', onOrient);
  }

  const hasSensors = () => 'DeviceMotionEvent' in window || 'DeviceOrientationEvent' in window;
  const permFns = () => [window.DeviceMotionEvent, window.DeviceOrientationEvent]
    .filter(C => C && typeof C.requestPermission === 'function');
  const needsPermission = () => permFns().length > 0;

  // อุปกรณ์ที่ไม่ต้องขอสิทธิ์ (Android ฯลฯ): เริ่มฟังได้ทันที
  function listenIfAllowed() {
    if (hasSensors() && !needsPermission()) listen();
  }

  // ต้องเรียกภายใน event ที่ผู้ใช้แตะเท่านั้น (click / touchend / keydown)
  // iOS: ขอทั้ง motion และ orientation ในจังหวะแตะเดียวกัน (ขึ้นหน้าต่างขออนุญาตครั้งเดียว)
  function request() {
    if (listening || asking) return;
    if (!needsPermission()) {
      listenIfAllowed();
      return;
    }
    asking = true;
    Promise.all(permFns().map(C => C.requestPermission().catch(() => 'denied')))
      .then(res => {
        debugShow('perm:' + res.join('/'));
        if (res.includes('granted')) listen();
      })
      .finally(() => { asking = false; });
  }

  // เปิด ?debug=gyro เพื่อดูค่าเซนเซอร์บนมือถือจริง
  const debugEl = new URLSearchParams(location.search).get('debug') === 'gyro'
    ? Object.assign(document.createElement('div'), { className: 'gyro-debug' })
    : null;
  if (debugEl) {
    const attach = () => document.body.appendChild(debugEl);
    if (document.body) attach();
    else document.addEventListener('DOMContentLoaded', attach);
  }
  function debugShow(src, a, b) {
    if (!debugEl) return;
    debugEl.textContent = `${src} ${a != null ? a.toFixed(1) : ''} ${b != null ? b.toFixed(1) : ''}` +
      ` → x ${state.x.toFixed(1)} y ${state.y.toFixed(1)}`;
  }

  return { state, request, listenIfAllowed, isLive: () => performance.now() - state.last < 600 };
})();

/* ==========================================================
   ซองกาชา: แตะ หรือ ปาดตามรอยฉีกด้านบน เพื่อฉีกซองแล้วเผยการ์ด
   ========================================================== */
function startGachaPack(member, onReveal) {
  const gacha = document.getElementById('gacha');
  const pack = document.getElementById('pack');
  const strip = document.getElementById('pack-top');
  const skipBtn = document.getElementById('gacha-skip');
  const flash = document.getElementById('gacha-flash');

  document.getElementById('pack-name').textContent = member.name;
  document.getElementById('pack-group').textContent = member.group;
  cardView.classList.add('pack-mode');
  gacha.classList.remove('hidden');
  if (isAdmin) skipBtn.classList.remove('hidden'); // แอดมินดูตัวอย่างบ่อย มีปุ่มข้าม

  let opened = false;
  let start = null;
  let peel = 0;
  let dir = 1;

  // ถอดรหัสรูปการ์ด (ใหญ่ ~1752×2336) ล่วงหน้าระหว่างที่ซองยังโชว์อยู่
  // เดิมรูปถูกถอดรหัสตอนการ์ดโผล่พอดี → เฟรมค้าง (กระตุก) ตรงจังหวะสำคัญที่สุด
  const img = document.getElementById('card-image');
  const imgReady = (img && img.decode && img.getAttribute('src'))
    ? img.decode().catch(() => {})
    : Promise.resolve();

  // รอยฉีกหยักแบบฟอยล์จริง (สุ่มฟันเลื่อย) ตรงแนวเส้นประ
  const body = pack.querySelector('.pack-body');
  const jagged = () => {
    const pts = ['-30% 140%', '-30% 12%'];
    const teeth = 18;
    for (let i = 0; i <= teeth; i++) {
      const x = (i / teeth) * 100;
      const y = (i % 2 ? 10.2 : 13.2) + (Math.random() - 0.5) * 1.6;
      pts.push(`${x.toFixed(1)}% ${y.toFixed(1)}%`);
    }
    pts.push('130% 12%', '130% 140%');
    return `polygon(${pts.join(',')})`;
  };

  // จังหวะที่ผู้ใช้แตะจริง: ปลดล็อกเสียง + ขอสิทธิ์ไจโร (iOS)
  const prime = () => {
    SoundFX.unlock();
    Gyro.request();
  };
  pack.addEventListener('touchend', prime, { passive: true });
  pack.addEventListener('click', prime);

  const setPeel = (p, d) => {
    peel = p;
    strip.style.setProperty('--peel', p.toFixed(3));
    strip.style.setProperty('--peel-dir', d);
  };

  const wait = ms => new Promise(r => setTimeout(r, ms));

  // เผยการ์ด: ซองยุบ-จางหายไปพร้อมกับที่การ์ดเด้งขึ้นมา (ไม่ตัดฉับ)
  const finish = () => {
    cardView.classList.remove('pack-mode');
    gacha.classList.add('done');
    onReveal();
    SoundFX.chime();
    setTimeout(() => {
      gacha.classList.add('hidden');
      gacha.classList.remove('opening', 'charging', 'done');
    }, 480);
  };

  // ลำดับ: ฉีก (แถบปลิว + รอยหยัก + ลำแสงพุ่ง + รัศมีหมุน) → สะสมพลัง (สั่น/สว่างขึ้น) → แฟลช → การ์ดโผล่
  const open = async direction => {
    if (opened) return;
    opened = true;
    // ขอสิทธิ์ไจโรเฉพาะใน touchend/click/keydown (iOS นับเป็นการแตะจริง) ที่นี่ปลดล็อกแค่เสียง
    SoundFX.unlock();
    strip.classList.remove('dragging');
    setPeel(Math.max(peel, 0.4), direction);
    strip.style.setProperty('--fly', direction);
    strip.classList.add('torn');
    body.style.clipPath = jagged();
    gacha.classList.add('opening');
    SoundFX.tear();
    haptic(25);

    if (prefersReducedMotion) {
      await Promise.race([imgReady, wait(800)]);
      finish();
      return;
    }
    await wait(380);
    gacha.classList.add('charging');
    haptic(15);
    // รอรูปถอดรหัสเสร็จก่อนแฟลช (ปกติเสร็จไปนานแล้ว; เน็ตช้าจะสะสมพลังนานขึ้นอีกนิด ไม่เกิน 1.6 วิ)
    await Promise.all([wait(420), Promise.race([imgReady, wait(1600)])]);
    flash.classList.add('go');
    await wait(150); // จังหวะแฟลชใกล้สว่างสุด → สลับเป็นการ์ดตอนจอขาว ไม่เห็นรอยต่อ
    finish();
    setTimeout(() => flash.classList.remove('go'), 1000);
  };

  pack.addEventListener('pointerdown', e => {
    if (opened) return;
    SoundFX.unlock(); // สร้าง AudioContext ตั้งแต่ตอนนิ้วแตะ (แยกงานหนักออกจากจังหวะฉีก)
    const r = pack.getBoundingClientRect();
    start = { x: e.clientX, y: e.clientY, w: r.width, inTop: e.clientY - r.top < r.height * 0.4 };
    if (start.inTop) strip.classList.add('dragging');
    try { pack.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });

  pack.addEventListener('pointermove', e => {
    if (!start || opened || !start.inTop) return;
    const dx = e.clientX - start.x;
    dir = dx >= 0 ? 1 : -1;
    setPeel(Math.min(1, Math.abs(dx) / (start.w * 0.55)), dir);
  });

  pack.addEventListener('pointerup', e => {
    if (!start || opened) return;
    const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    start = null;
    strip.classList.remove('dragging'); // ปล่อยนิ้ว → ให้ดีดกลับแบบนุ่ม
    if (moved < 10 || peel >= 0.5) {
      open(moved < 10 ? 1 : dir); // แตะเฉยๆ หรือปาดเกินครึ่ง → ฉีก
    } else {
      setPeel(0, dir);            // ปาดไม่สุด → ดีดกลับ
    }
  });

  pack.addEventListener('pointercancel', () => {
    start = null;
    strip.classList.remove('dragging');
    if (!opened) setPeel(0, dir);
  });

  pack.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      prime();
      open(1);
    }
  });

  skipBtn.addEventListener('click', () => {
    if (opened) return;
    opened = true;
    prime();
    finish();
  });
}

// เอียงการ์ด 3D ตามเมาส์ (desktop) / ลากนิ้ว (มือถือ) + ขยับฟอยล์โฮโลแกรม
// คืนค่า consumeDrag(): true ถ้าเพิ่งลากการ์ด (ใช้กันไม่ให้การลากนับเป็นการแตะพลิก)
function initCardTilt(scene, tiltEl, flipCard) {
  const MAX = 14;          // องศาสูงสุดตอนเห็นด้านหน้า
  const MAX_BACK = 4;      // ด้านหลังเอียงนิดเดียว จะได้อ่านง่าย
  const GYRO_MAX = 15;     // จำกัดมุมจากไจโรสโคป ±15°
  const DRAG_PX = 8;
  let tx = 0, ty = 0;      // มุมเป้าหมาย
  let cx = 0, cy = 0;      // มุมปัจจุบัน (ค่อยๆ ไหลไปหาเป้าหมาย)
  let active = false;
  let lastInteract = 0;
  let down = null;
  let dragged = false;

  const isBack = () => flipCard.classList.contains('is-flipped');

  function aim(clientX, clientY) {
    const r = scene.getBoundingClientRect();
    const px = Math.min(Math.max((clientX - r.left) / r.width, 0), 1) - 0.5;
    const py = Math.min(Math.max((clientY - r.top) / r.height, 0), 1) - 0.5;
    const amp = isBack() ? MAX_BACK : MAX;
    ty = px * 2 * amp;
    tx = -py * 2 * amp;
    lastInteract = performance.now();
  }

  function release() {
    active = false;
    tx = 0;
    ty = 0;
    lastInteract = performance.now();
  }

  scene.addEventListener('pointerdown', e => {
    down = { x: e.clientX, y: e.clientY };
    dragged = false;
    if (e.pointerType !== 'mouse' && !isBack()) {
      active = true;
      aim(e.clientX, e.clientY);
    }
  });

  scene.addEventListener('pointermove', e => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > DRAG_PX) {
      dragged = true;
    }
    if (e.pointerType === 'mouse') {
      active = true;
      aim(e.clientX, e.clientY);
    } else if (down && !isBack()) {
      aim(e.clientX, e.clientY);
    }
  });

  scene.addEventListener('pointerup', e => {
    down = null;
    if (e.pointerType !== 'mouse') release();
  });
  scene.addEventListener('pointercancel', () => {
    down = null;
    release();
  });
  scene.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse') {
      down = null;
      release();
    }
  });

  const clamp = (v, m) => Math.max(-m, Math.min(m, v));

  // เขียนค่าเฉพาะชั้นที่ใช้จริง (ฟอยล์ + ประกาย) ไม่ใช่ทั้งการ์ด
  // เดิมตั้ง CSS variable ที่ scene ทุกเฟรม → เบราว์เซอร์ต้องคำนวณสไตล์ใหม่ทั้งการ์ดทุกเฟรม (ต้นเหตุกระตุก)
  const glare = scene.querySelector('.holo-glare');
  const fx = scene.querySelector('.card-fx');
  const view = document.getElementById('card-view');
  let lastKey = '';

  function loop(t) {
    requestAnimationFrame(loop);
    // ระหว่างยังเป็นซองกาชา / สลับแท็บอยู่: ไม่ต้องคำนวณการ์ด ให้ CPU ไปทำแอนิเมชันซองเต็มที่
    if (document.hidden || view.classList.contains('pack-mode')) return;
    // ลำดับความสำคัญ: นิ้ว/เมาส์ > ไจโรสโคป (เอียงมือถือ) > แกว่งเองตอนว่าง
    const gyroLive = !active && Gyro.isLive();
    if (gyroLive) {
      const amp = isBack() ? MAX_BACK : GYRO_MAX;
      ty = clamp(Gyro.state.x * 0.9, amp);
      tx = clamp(-Gyro.state.y * 0.9, amp);
    } else if (!active && !prefersReducedMotion && !isBack() && t - lastInteract > 1200) {
      // ไม่มีใครแตะ: แกว่งเบาๆ เองให้ฟอยล์ยังวิบวับอยู่ (เฉพาะด้านหน้า)
      const s = t / 1000;
      ty = Math.sin(s * 0.8) * 6;
      tx = Math.cos(s * 0.6) * 4;
    } else if (!active && isBack()) {
      tx = 0;
      ty = 0;
    }
    const k = active ? 0.14 : (gyroLive ? 0.12 : 0.06);
    cx += (tx - cx) * k;
    cy += (ty - cy) * k;
    const key = cx.toFixed(2) + ',' + cy.toFixed(2);
    if (key === lastKey) return; // ไม่ขยับ → ไม่ต้องเขียนอะไร
    lastKey = key;
    tiltEl.style.transform = `rotateX(${cx.toFixed(2)}deg) rotateY(${cy.toFixed(2)}deg)`;
    const nx = cy / MAX;
    const ny = -cx / MAX;
    if (glare) {
      glare.style.setProperty('--nx', nx.toFixed(3));
      glare.style.setProperty('--ny', ny.toFixed(3));
      glare.style.setProperty('--holo', Math.min(1, 0.25 + (Math.hypot(cx, cy) / MAX) * 1.2).toFixed(3));
    }
    if (fx) fx.style.translate = `${(nx * 14).toFixed(1)}px ${(ny * 14).toFixed(1)}px`;
  }
  requestAnimationFrame(loop);

  return {
    consumeDrag() {
      const d = dragged;
      dragged = false;
      return d;
    }
  };
}

function renderDirectory() {
  directoryView.classList.remove('hidden');
  const g807 = document.getElementById('group-807');
  const gGrad = document.getElementById('group-grad');

  // โหลดไลบรารี QR รอไว้ล่วงหน้า (เฉพาะหน้าแอดมิน)
  loadQrLib().catch(() => {});

  MEMBERS.forEach(m => {
    const el = document.createElement('div');
    el.className = 'member-item';
    const url = memberUrl(m);
    el.innerHTML = `
      <strong>${m.name} <small class="member-pin">PIN ${m.pin}</small></strong>
      <div class="member-actions">
        <a href="?id=${m.id}&admin=true">เปิดการ์ด</a>
        <button type="button" class="copy-btn" data-url="${url}">คัดลอก QR</button>
        <button type="button" class="print-btn">🖨️ ปริ้นการ์ด</button>
      </div>
    `;
    el.querySelector('.copy-btn').addEventListener('click', () => {
      navigator.clipboard.writeText(url);
      showToast(`คัดลอกลิงก์ของ ${m.name} แล้ว!`, 'success');
    });
    el.querySelector('.print-btn').addEventListener('click', () => openPhotocardModal(m));
    if (m.groupType === '807') g807.appendChild(el);
    else gGrad.appendChild(el);
  });

  renderSenInbox();
  document.getElementById('sen-refresh').addEventListener('click', renderSenInbox);
}

/* ==========================================================
   โฟโต้การ์ด (เฉพาะ ?admin=true)
   วาดด้วย <canvas> โดยตรงที่ 1100 × 1700 px (55 × 85 มม. ≈ 508 DPI)
   ========================================================== */
const PC_W = 1100;
const PC_H = 1700;
const PC_RADIUS = 56;
const QR_LIB_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';

function memberUrl(member) {
  return `${BASE_URL}?id=${encodeURIComponent(member.id)}`;
}

let qrLibPromise = null;
function loadQrLib() {
  if (window.QRCode) return Promise.resolve();
  if (!qrLibPromise) {
    qrLibPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = QR_LIB_SRC;
      s.async = true;
      s.onload = resolve;
      s.onerror = () => {
        qrLibPromise = null; // ให้ลองใหม่ได้ครั้งหน้า
        reject(new Error('โหลดไลบรารี QR ไม่สำเร็จ'));
      };
      document.head.appendChild(s);
    });
  }
  return qrLibPromise;
}

// ได้ตาราง QR เป็น boolean[][] เพื่อนำไปวาดเองให้คมทุกขนาด
function getQrMatrix(text) {
  const holder = document.createElement('div');
  const qr = new QRCode(holder, {
    text,
    width: 256,
    height: 256,
    correctLevel: QRCode.CorrectLevel.M
  });
  const model = qr._oQRCode;
  if (model && typeof model.getModuleCount === 'function') {
    const n = model.getModuleCount();
    return Array.from({ length: n }, (_, r) =>
      Array.from({ length: n }, (_, c) => model.isDark(r, c)));
  }
  // สำรอง: ใช้ canvas ที่ไลบรารีวาดให้
  return { fallbackCanvas: holder.querySelector('canvas') };
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStar4(ctx, x, y, r, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

// ลายมุม: เส้นฉากสองชั้น + ประกายสี่แฉกที่มุม + จุดปลายเส้น (สะท้อนให้ครบ 4 มุม)
function drawCornerOrnaments(ctx, x, y, w, h) {
  const L = 92;   // ความยาวแขนเส้นนอก
  const L2 = 54;  // ความยาวแขนเส้นใน
  const gap = 14; // ระยะห่างเส้นใน
  [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(([cx, cy, sx, sy]) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    ctx.strokeStyle = 'rgba(245, 183, 0, 0.85)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(L, 0);
    ctx.lineTo(18, 0);
    ctx.moveTo(0, 18);
    ctx.lineTo(0, L);
    ctx.stroke();
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gap + L2, gap);
    ctx.lineTo(gap, gap);
    ctx.lineTo(gap, gap + L2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f5b700';
    [[L + 9, 0], [0, L + 9]].forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
    drawStar4(ctx, cx, cy, 13, '#ffd34d', 0.95);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`โหลดรูปไม่ได้: ${src}`));
    img.src = src;
  });
}

async function ensureCanvasFonts() {
  if (!document.fonts || !document.fonts.load) return;
  try {
    await Promise.all([
      document.fonts.load('700 120px Kanit'),
      document.fonts.load('600 40px Kanit'),
      document.fonts.load('400 40px Kanit')
    ]);
  } catch (e) { /* ใช้ฟอนต์สำรองแทน */ }
}

function newCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// พื้นหลังกรมท่าไล่สี + แสงฟ้า/ทองจางๆ (ใช้ร่วมกันทั้งด้านหน้าและด้านหลัง)
function paintNavyBackground(ctx) {
  const bg = ctx.createLinearGradient(0, 0, PC_W, PC_H);
  bg.addColorStop(0, '#06152b');
  bg.addColorStop(0.5, '#0b2545');
  bg.addColorStop(1, '#123a6e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, PC_W, PC_H);
  const glow1 = ctx.createRadialGradient(220, 260, 0, 220, 260, 700);
  glow1.addColorStop(0, 'rgba(29, 99, 184, 0.45)');
  glow1.addColorStop(1, 'rgba(29, 99, 184, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, PC_W, PC_H);
  const glow2 = ctx.createRadialGradient(900, 1450, 0, 900, 1450, 650);
  glow2.addColorStop(0, 'rgba(245, 183, 0, 0.16)');
  glow2.addColorStop(1, 'rgba(245, 183, 0, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, PC_W, PC_H);
}

// ด้านหน้า: รูปการ์ดแบบ object-fit: contain (เห็นกรอบและไอคอนมุมครบ 100%)
// บนพื้นกรมท่า + กรอบทองบางด้านใน เติมช่องว่างบน-ล่างให้กลมกลืน
async function renderPhotocardFront(member) {
  const c = newCanvas(PC_W, PC_H);
  const ctx = c.getContext('2d');
  roundRectPath(ctx, 0, 0, PC_W, PC_H, PC_RADIUS);
  ctx.clip();
  paintNavyBackground(ctx);

  // กรอบทองบางด้านใน
  ctx.strokeStyle = 'rgba(245, 183, 0, 0.85)';
  ctx.lineWidth = 4;
  roundRectPath(ctx, 22, 22, PC_W - 44, PC_H - 44, 40);
  ctx.stroke();

  // พื้นที่วางรูป (เว้นจากกรอบทอง) ลดขอบลงเล็กน้อยให้รูปใหญ่ขึ้น
  const pad = 38;
  const boxW = PC_W - pad * 2;
  const boxH = PC_H - pad * 2;

  try {
    const img = await loadImage(member.image);
    const scale = Math.min(boxW / img.naturalWidth, boxH / img.naturalHeight);
    const dw = Math.round(img.naturalWidth * scale);
    const dh = Math.round(img.naturalHeight * scale);
    const dx = Math.round((PC_W - dw) / 2);
    const dy = Math.round((PC_H - dh) / 2);

    // ประกายทองเล็กๆ ในช่องว่างบน-ล่าง (มีเฉพาะเมื่อเหลือที่)
    const bandTop = dy - pad;
    if (bandTop > 50) {
      [-1, 0, 1].forEach(i => {
        drawStar4(ctx, PC_W / 2 + i * 46, pad + bandTop / 2, i === 0 ? 14 : 9, '#ffd34d', i === 0 ? 0.9 : 0.6);
        drawStar4(ctx, PC_W / 2 + i * 46, PC_H - pad - bandTop / 2, i === 0 ? 14 : 9, '#ffd34d', i === 0 ? 0.9 : 0.6);
      });
    }

    // แสงเรืองทองนุ่มๆ รอบกรอบรูป (วาด 2 ชั้น: ฟุ้งกว้าง + ใกล้ขอบ) ให้รูปเด่นจากพื้นกรมท่า
    ctx.save();
    ctx.fillStyle = '#0b2545';
    ctx.shadowColor = 'rgba(245, 183, 0, 0.42)';
    ctx.shadowBlur = 70;
    roundRectPath(ctx, dx, dy, dw, dh, 28);
    ctx.fill();
    ctx.shadowColor = 'rgba(255, 214, 102, 0.55)';
    ctx.shadowBlur = 22;
    roundRectPath(ctx, dx, dy, dw, dh, 28);
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, dx, dy, dw, dh, 28);
    ctx.clip();
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
  } catch (e) {
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 140px Kanit, sans-serif';
    ctx.fillText(member.name, PC_W / 2, PC_H / 2);
  }
  return c;
}

// ด้านหลัง: ธีม UTCC กรมท่า-ทอง + QR จริง
function renderPhotocardBack(member, qr) {
  const c = newCanvas(PC_W, PC_H);
  const ctx = c.getContext('2d');
  const cxm = PC_W / 2;

  roundRectPath(ctx, 0, 0, PC_W, PC_H, PC_RADIUS);
  ctx.clip();

  paintNavyBackground(ctx);

  // ประกายดาวตกแต่ง (ตำแหน่งคงที่ ทุกใบเหมือนกัน)
  [[150, 420, 18, 0.7], [960, 330, 14, 0.6], [120, 1180, 12, 0.5], [985, 1080, 20, 0.7],
   [200, 1560, 10, 0.45], [905, 1600, 13, 0.55], [880, 560, 8, 0.4], [250, 760, 9, 0.4]]
    .forEach(([x, y, r, a]) => drawStar4(ctx, x, y, r, '#ffd34d', a));

  // กรอบทองด้านใน (เส้นหลัก + เส้นบาง)
  ctx.strokeStyle = '#f5b700';
  ctx.lineWidth = 5;
  roundRectPath(ctx, 44, 44, PC_W - 88, PC_H - 88, 38);
  ctx.stroke();
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = 2;
  roundRectPath(ctx, 62, 62, PC_W - 124, PC_H - 124, 28);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // ลายมุมทองแบบมินิมอล ด้านในกรอบเส้นบาง (4 มุม)
  drawCornerOrnaments(ctx, 84, 84, PC_W - 168, PC_H - 168);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // ป้าย UTCC TRIBUTE
  ctx.font = '700 40px Kanit, sans-serif';
  const badgeText = 'UTCC TRIBUTE';
  const bw = ctx.measureText(badgeText).width + 90;
  roundRectPath(ctx, cxm - bw / 2, 140, bw, 78, 39);
  ctx.fillStyle = '#f5b700';
  ctx.fill();
  ctx.fillStyle = '#0b2545';
  ctx.fillText(badgeText, cxm, 181);

  // ชื่อกลุ่ม
  ctx.font = '600 46px Kanit, sans-serif';
  ctx.fillStyle = '#ffd34d';
  ctx.fillText(member.group, cxm, 300);

  // ชื่อสมาชิก (ย่อขนาดอัตโนมัติถ้ายาว)
  let size = 180;
  ctx.font = `700 ${size}px Kanit, sans-serif`;
  while (ctx.measureText(member.name).width > 880 && size > 80) {
    size -= 6;
    ctx.font = `700 ${size}px Kanit, sans-serif`;
  }
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(245, 183, 0, 0.35)';
  ctx.shadowBlur = 30;
  ctx.fillText(member.name, cxm, 455);
  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';

  // เส้นคั่นทอง + เพชรกลาง
  ctx.strokeStyle = 'rgba(245, 183, 0, 0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cxm - 220, 575);
  ctx.lineTo(cxm - 26, 575);
  ctx.moveTo(cxm + 26, 575);
  ctx.lineTo(cxm + 220, 575);
  ctx.stroke();
  drawStar4(ctx, cxm, 575, 16, '#f5b700', 1);

  // กล่องขาวมุมโค้ง + QR
  const box = 620;
  const bx = cxm - box / 2;
  const by = 650;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  roundRectPath(ctx, bx, by, box, box, 48);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  const area = box - 110; // เผื่อขอบว่าง (quiet zone)
  if (Array.isArray(qr)) {
    const n = qr.length;
    const mod = Math.floor(area / n); // จำนวนเต็ม → ขอบคมไม่เบลอ
    const qrSize = mod * n;
    const qx = Math.round(cxm - qrSize / 2);
    const qy = Math.round(by + box / 2 - qrSize / 2);
    ctx.fillStyle = '#0b2545';
    for (let r = 0; r < n; r++) {
      for (let col = 0; col < n; col++) {
        if (qr[r][col]) ctx.fillRect(qx + col * mod, qy + r * mod, mod, mod);
      }
    }
  } else if (qr && qr.fallbackCanvas) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qr.fallbackCanvas, cxm - area / 2, by + (box - area) / 2, area, area);
  }

  // คำบรรยายใต้ QR
  ctx.font = '400 44px Kanit, sans-serif';
  ctx.fillStyle = '#dbeafe';
  ctx.fillText('สแกนเพื่อเปิดการ์ดความทรงจำของเธอ', cxm, 1375);

  ctx.font = '600 34px Kanit, sans-serif';
  ctx.fillStyle = 'rgba(245, 183, 0, 0.85)';
  ctx.fillText('✦  ✦  ✦', cxm, 1470);

  return c;
}

// แผ่นปริ้น: หน้า-หลังเว้นช่องขาวตรงกลาง + เส้นประพับ/ตัดจางๆ
// ช่องว่างสมมาตรรอบเส้นประ → พับตรงเส้นประแล้วหน้า-หลังซ้อนตรงกันพอดี จากนั้นตัดตามเส้นมุมทีเดียว
function renderPhotocardSheet(front, back, member) {
  const margin = 140;          // ขอบกระดาษรอบนอก
  const GAP = 64;              // ช่องขาวระหว่างหน้า-หลัง
  const W = margin * 2 + PC_W * 2 + GAP;
  const H = margin * 2 + PC_H;
  const c = newCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  const fxL = margin;                    // ซ้ายของด้านหน้า
  const bxL = margin + PC_W + GAP;       // ซ้ายของด้านหลัง
  const y0 = margin;
  const y1 = margin + PC_H;
  ctx.drawImage(front, fxL, y0);
  ctx.drawImage(back, bxL, y0);

  // เครื่องหมายตัดที่มุมของแต่ละใบ (เว้นระยะจากขอบการ์ดเล็กน้อย ไม่ทับงาน)
  const L = 56;
  const off = 16;
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  [[fxL, fxL + PC_W], [bxL, bxL + PC_W]].forEach(([left, right], i) => {
    [[left, -1], [right, 1]].forEach(([x, sx]) => {
      [[y0, -1], [y1, 1]].forEach(([y, sy]) => {
        // เส้นตั้ง: ยื่นขึ้น/ลงไปในขอบกระดาษ
        ctx.moveTo(x, y + sy * off);
        ctx.lineTo(x, y + sy * (off + L));
        // เส้นนอน: เฉพาะด้านนอกสุด (ไม่ยื่นเข้าไปในช่องกลาง)
        const outer = (i === 0 && sx === -1) || (i === 1 && sx === 1);
        if (outer) {
          ctx.moveTo(x + sx * off, y);
          ctx.lineTo(x + sx * (off + L), y);
        }
      });
    });
  });
  ctx.stroke();

  // เส้นประจางๆ กลางช่องว่าง (เส้นพับ/เส้นตัดแยก) ยาวตลอดแผ่น
  const foldX = margin + PC_W + GAP / 2;
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.moveTo(foldX, 24);
  ctx.lineTo(foldX, H - 24);
  ctx.stroke();
  ctx.setLineDash([]);

  // ป้ายเล็กๆ บอกด้าน + วิธีตัด
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 28px Kanit, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText('ด้านหน้า', fxL + PC_W / 2, margin / 2);
  ctx.fillText('ด้านหลัง (QR)', bxL + PC_W / 2, margin / 2);

  ctx.fillStyle = '#64748b';
  ctx.font = '400 30px Kanit, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${member.name} • โฟโต้การ์ด 55 × 85 มม.`, fxL, H - margin / 2);
  ctx.textAlign = 'right';
  ctx.fillText('พับครึ่งตรงเส้นประ แล้วตัดตามเส้นมุม ✂', bxL + PC_W, H - margin / 2);
  return c;
}

function downloadCanvas(canvas, filename) {
  try {
    canvas.toBlob(blob => {
      if (!blob) {
        showToast('สร้างไฟล์ไม่สำเร็จ ลองใหม่อีกครั้ง', 'error');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }, 'image/png');
  } catch (e) {
    // เปิดไฟล์ตรงๆ (file://) เบราว์เซอร์จะไม่ยอมให้บันทึก canvas ที่มีรูป
    showToast('ดาวน์โหลดไม่ได้: กรุณาเปิดผ่าน Live Server หรือ GitHub Pages', 'error');
  }
}

let pcModal = null;
let pcRenderToken = 0;

function buildPhotocardModal() {
  const wrap = document.createElement('div');
  wrap.className = 'pc-modal hidden';
  wrap.setAttribute('role', 'dialog');
  wrap.setAttribute('aria-modal', 'true');
  wrap.innerHTML = `
    <div class="pc-dialog">
      <button type="button" class="pc-close" aria-label="ปิด">×</button>
      <h3>โฟโต้การ์ด: <span class="pc-name"></span></h3>
      <p class="pc-sub">ขนาดมาตรฐาน 55 × 85 มม. • ไฟล์ 1100 × 1700 px</p>
      <div class="pc-previews">
        <figure>
          <div class="pc-slot" data-side="front"></div>
          <figcaption>ด้านหน้า</figcaption>
        </figure>
        <figure>
          <div class="pc-slot" data-side="back"></div>
          <figcaption>ด้านหลัง (QR)</figcaption>
        </figure>
      </div>
      <p class="pc-url"></p>
      <div class="pc-actions">
        <button type="button" class="btn-secondary" data-dl="front" disabled>ดาวน์โหลดด้านหน้า (.png)</button>
        <button type="button" class="btn-secondary" data-dl="back" disabled>ดาวน์โหลดด้านหลัง (.png)</button>
        <button type="button" class="btn-primary" data-dl="sheet" disabled>ดาวน์โหลดหน้า-หลังคู่กัน (.png)</button>
      </div>
    </div>
  `;
  document.body.appendChild(wrap);

  const close = () => {
    wrap.classList.add('hidden');
    document.body.style.overflow = '';
    pcRenderToken++;
  };
  wrap.querySelector('.pc-close').addEventListener('click', close);
  wrap.addEventListener('click', e => { if (e.target === wrap) close(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !wrap.classList.contains('hidden')) close();
  });

  wrap.querySelectorAll('[data-dl]').forEach(btn => {
    btn.addEventListener('click', () => {
      const st = wrap._state;
      if (!st) return;
      const id = st.member.id;
      if (btn.dataset.dl === 'front') downloadCanvas(st.front, `${id}-photocard-front.png`);
      if (btn.dataset.dl === 'back') downloadCanvas(st.back, `${id}-photocard-back.png`);
      if (btn.dataset.dl === 'sheet') {
        st.sheet = st.sheet || renderPhotocardSheet(st.front, st.back, st.member);
        downloadCanvas(st.sheet, `${id}-photocard-print.png`);
      }
    });
  });
  return wrap;
}

async function openPhotocardModal(member) {
  if (!pcModal) pcModal = buildPhotocardModal();
  const token = ++pcRenderToken;
  const slots = {
    front: pcModal.querySelector('[data-side="front"]'),
    back: pcModal.querySelector('[data-side="back"]')
  };
  const dlBtns = pcModal.querySelectorAll('[data-dl]');

  pcModal._state = null;
  pcModal.querySelector('.pc-name').textContent = member.name;
  pcModal.querySelector('.pc-url').textContent = memberUrl(member);
  slots.front.innerHTML = slots.back.innerHTML = '<span class="pc-loading">กำลังสร้าง...</span>';
  dlBtns.forEach(b => { b.disabled = true; });
  pcModal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';

  try {
    await Promise.all([loadQrLib(), ensureCanvasFonts()]);
    const front = await renderPhotocardFront(member);
    const back = renderPhotocardBack(member, getQrMatrix(memberUrl(member)));
    if (token !== pcRenderToken) return; // ปิดหรือเปิดคนอื่นไปแล้ว

    slots.front.innerHTML = '';
    slots.back.innerHTML = '';
    slots.front.appendChild(front);
    slots.back.appendChild(back);
    pcModal._state = { member, front, back, sheet: null };
    dlBtns.forEach(b => { b.disabled = false; });
  } catch (e) {
    if (token !== pcRenderToken) return;
    slots.back.innerHTML = '<span class="pc-loading">สร้าง QR ไม่ได้ (ตรวจสอบอินเทอร์เน็ต)</span>';
    showToast(e.message || 'สร้างโฟโต้การ์ดไม่สำเร็จ', 'error');
  }
}

/* ==========================================================
   ข้อความ (คำด่าจากนัท / ฝากถึงเซ้น / ถึงเพื่อนด้วย PIN) → Google Sheet ผ่าน Apps Script Web App
   ========================================================== */
async function fetchWithTimeout(url, options = {}, ms = 12000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

// ส่งเป็น text/plain เพื่อไม่ให้เบราว์เซอร์ส่ง CORS preflight (Apps Script ตอบ preflight ไม่ได้)
async function sendMessageToSheet(payload) {
  const res = await fetchWithTimeout(SHEET_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'save failed');
  return data;
}

// ดึงข้อความทั้งหมดที่ส่งถึง <to> (รองรับ Apps Script เวอร์ชันเก่าที่ตอบแค่ { message } ด้วย)
async function fetchMessagesTo(to) {
  const res = await fetchWithTimeout(`${SHEET_API_URL}?to=${encodeURIComponent(to)}`);
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'load failed');
  if (Array.isArray(data.messages)) return data.messages;
  return data.message ? [{ from: 'nat', to, message: data.message, kind: 'quiz' }] : [];
}

/* ----- คำด่าจากนัท (หน้าคำถามของนัท) ----- */
// คำด่าจากหน้าคำถาม = ข้อความ nat → art ที่ไม่ได้ส่งผ่าน PIN (แถวเก่าไม่มี kind ก็นับ)
const isNatQuizMsg = m => m.from === 'nat' && m.to === 'art' && m.kind !== 'peer';

async function sendInsultToSheet(message) {
  return sendMessageToSheet({ from: 'nat', to: 'art', message, name: 'นัท', kind: 'quiz' });
}

async function fetchInsultFromSheet() {
  const quiz = (await fetchMessagesTo('art')).filter(isNatQuizMsg);
  return quiz.length ? quiz[quiz.length - 1].message : null;
}

/* ----- กล่องขาออก: ส่งไม่สำเร็จเก็บไว้ในเครื่อง แล้วลองส่งใหม่ตอนเปิดเว็บครั้งถัดไป ----- */
const OUTBOX_KEY = 'msg_outbox';
const LAST_SENT_KEY = 'msg_last_sent';   // ข้อความล่าสุดที่ส่ง (กันส่งซ้ำ + คูลดาวน์)
const SEND_COOLDOWN_MS = 5000;

function readOutbox() {
  try { return JSON.parse(localStorage.getItem(OUTBOX_KEY)) || []; } catch (e) { return []; }
}

function writeOutbox(list) {
  try { localStorage.setItem(OUTBOX_KEY, JSON.stringify(list)); } catch (e) { /* เต็ม/ถูกปิด */ }
}

async function flushOutbox() {
  const pending = readOutbox();
  if (!pending.length) return;
  const left = [];
  for (const msg of pending) {
    try { await sendMessageToSheet(msg); } catch (e) { left.push(msg); }
  }
  writeOutbox(left);
}

// ส่งข้อความ: สำเร็จ → true, ล้มเหลว → เก็บเข้ากล่องขาออกแล้วคืน false
async function deliverMessage(payload) {
  const msg = { ...payload, timestamp: new Date().toISOString() };
  try {
    await sendMessageToSheet(msg);
    return true;
  } catch (e) {
    writeOutbox([...readOutbox(), msg]);
    return false;
  }
}

/* ----- แสดงข้อความ ----- */
function memberById(id) {
  return MEMBERS.find(m => m.id === id);
}

function senderName(msg) {
  return (msg.name && String(msg.name).trim())
    || (memberById(msg.from) || {}).name
    || (msg.from && msg.from !== 'anon' ? msg.from : '')
    || 'ไม่ระบุชื่อ';
}

function formatThaiTime(ts) {
  const d = new Date(ts);
  if (!ts || isNaN(d)) return '';
  return d.toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
}

function makeNote(label, text) {
  const note = document.createElement('div');
  note.className = 'pink-note';
  const l = document.createElement('div');
  l.className = 'sticker-label';
  l.textContent = label;
  const t = document.createElement('div');
  t.className = 'sticker-text';
  t.textContent = `"${text}"`;
  note.append(l, t);
  return note;
}

// หลังการ์ด: โน้ตสีชมพูทุกข้อความที่ส่งถึงคนนี้ (คำด่าจากนัทล่าสุดอยู่บนสุด ตามด้วยข้อความใหม่ → เก่า)
async function renderCardNotes(member) {
  const wrap = document.getElementById('card-notes');
  let messages = [];
  try {
    messages = await fetchMessagesTo(member.id);
  } catch (e) {
    messages = [];
  }
  // ข้อความที่ยังค้างในกล่องขาออกของเครื่องนี้ (ยังส่งไม่ขึ้น) ก็แสดงด้วย
  const seen = new Set(messages.map(m => `${m.from}|${m.message}`));
  messages = messages.concat(readOutbox().filter(m => m.to === member.id && !seen.has(`${m.from}|${m.message}`)));

  const notes = [];
  if (member.id === 'art') {
    const quiz = messages.filter(isNatQuizMsg);
    const insult = quiz.length ? quiz[quiz.length - 1].message : localStorage.getItem(INSULT_STORAGE_KEY);
    if (insult) notes.push(makeNote('💌 ข้อความฝากด่าจากนัท:', insult));
  }
  messages
    .filter(m => m.message && !isNatQuizMsg(m))
    .reverse()
    .forEach(m => notes.push(makeNote(`💌 จาก ${senderName(m)}:`, m.message)));

  wrap.replaceChildren(...notes);
}

/* ----- ป๊อปอัปฝากข้อความ (ส่งถึงเซ้น / ส่งถึงเพื่อนด้วย PIN) ----- */
function initMessageModal(member) {
  const modal = document.getElementById('msg-modal');
  const openBtn = document.getElementById('msg-open-btn');
  const tabs = modal.querySelectorAll('.msg-tab');
  const panes = modal.querySelectorAll('.msg-pane');
  const senForm = document.getElementById('msg-form-sen');
  const senText = document.getElementById('sen-text');
  const peerForm = document.getElementById('msg-form-peer');
  const pinInput = document.getElementById('peer-pin');
  const targetEl = document.getElementById('peer-target');
  const compose = document.getElementById('peer-compose');
  const peerText = document.getElementById('peer-text');
  let target = null;

  document.getElementById('sen-from').textContent = member.name;

  const setTab = name => {
    tabs.forEach(t => {
      const on = t.dataset.tab === name;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on);
    });
    panes.forEach(p => p.classList.toggle('hidden', p.dataset.pane !== name));
  };
  tabs.forEach(t => t.addEventListener('click', () => setTab(t.dataset.tab)));

  const open = () => {
    modal.classList.remove('hidden');
    refreshSendBtns();
    haptic(15);
  };
  const close = () => modal.classList.add('hidden');
  openBtn.addEventListener('click', open);
  document.getElementById('msg-close').addEventListener('click', close);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  // ตัวนับตัวอักษร
  modal.querySelectorAll('[data-count-for]').forEach(counter => {
    const ta = document.getElementById(counter.dataset.countFor);
    ta.addEventListener('input', () => { counter.textContent = ta.value.length; });
  });
  const resetText = ta => {
    ta.value = '';
    ta.dispatchEvent(new Event('input'));
  };

  // PIN: พิมพ์ครบ 4 หลักแล้วหาเพื่อนทันที
  pinInput.addEventListener('input', () => {
    pinInput.value = pinInput.value.replace(/\D/g, '').slice(0, 4);
    target = null;
    compose.classList.add('hidden');
    targetEl.className = 'msg-target';
    targetEl.textContent = '';
    if (pinInput.value.length < 4) return;

    const found = MEMBERS.find(m => m.pin === pinInput.value);
    if (!found) {
      targetEl.textContent = 'ไม่พบ PIN นี้ ลองเช็กกับเพื่อนอีกที';
      targetEl.classList.add('is-error');
    } else if (found.id === member.id) {
      targetEl.textContent = 'นี่ PIN ของตัวเองนะ 😆 ใส่ PIN ของเพื่อนสิ';
      targetEl.classList.add('is-error');
    } else {
      target = found;
      targetEl.textContent = `กำลังเขียนถึง: ${found.name}`;
      targetEl.classList.add('is-ok');
      compose.classList.remove('hidden');
      peerText.focus();
    }
  });

  // ----- กันกดรัว / ส่งซ้ำ -----
  // ใช้ร่วมกันทั้ง 2 แท็บ: ส่งได้ทีละข้อความ, เว้น 5 วิหลังส่ง, ห้ามส่งข้อความเดิมถึงคนเดิมซ้ำติดกัน
  // เก็บ "ข้อความล่าสุด" + เวลาส่งไว้ใน localStorage เพื่อให้รีเฟรชหน้าแล้วก็ยังกันได้
  const sendBtns = modal.querySelectorAll('.msg-send');
  sendBtns.forEach(b => { b.dataset.label = b.textContent; });
  let sending = false;
  let cooldownTimer = 0;

  const normalize = text => text.trim().replace(/\s+/g, ' ');
  const readLastSent = () => {
    try { return JSON.parse(localStorage.getItem(LAST_SENT_KEY)) || null; } catch (e) { return null; }
  };
  const cooldownLeft = () => {
    const last = readLastSent();
    return last ? Math.max(0, last.at + SEND_COOLDOWN_MS - Date.now()) : 0;
  };

  // ระหว่างคูลดาวน์: ปุ่มส่งทั้งสองแท็บกดไม่ได้ และนับถอยหลังให้เห็น
  const refreshSendBtns = () => {
    clearTimeout(cooldownTimer);
    if (sending) return;
    const left = cooldownLeft();
    sendBtns.forEach(b => {
      b.disabled = left > 0;
      b.textContent = left > 0 ? `รอ ${Math.ceil(left / 1000)} วิ...` : b.dataset.label;
    });
    if (left > 0) cooldownTimer = setTimeout(refreshSendBtns, Math.min(left, 250));
  };

  const submit = async (form, payload, textEl, onDone) => {
    if (sending || cooldownLeft() > 0) return;
    if (!payload.message) {
      showToast('พิมพ์ข้อความก่อนน้า', 'error');
      textEl.focus();
      return;
    }
    const last = readLastSent();
    if (last && last.to === payload.to && last.text === normalize(payload.message)) {
      showToast('ข้อความนี้ส่งไปแล้วนะ ลองเขียนอย่างอื่นดู 😉', 'error');
      textEl.focus();
      return;
    }

    // ล็อกทันทีก่อนรอเน็ต: กดซ้ำ / กด Enter รัวๆ ก็ไม่ส่งซ้ำ
    sending = true;
    const btn = form.querySelector('.msg-send');
    sendBtns.forEach(b => { b.disabled = true; });
    btn.textContent = 'กำลังส่ง... ⏳';

    const ok = await deliverMessage(payload);
    // ส่งสำเร็จหรือเก็บเข้ากล่องขาออกแล้ว (จะส่งให้ทีหลัง) ก็นับว่าส่งแล้ว → เริ่มคูลดาวน์ + จำข้อความไว้กันซ้ำ
    try {
      localStorage.setItem(LAST_SENT_KEY, JSON.stringify({ to: payload.to, text: normalize(payload.message), at: Date.now() }));
    } catch (e) { /* localStorage ใช้ไม่ได้: ยังมีคูลดาวน์ในหน้านี้จาก sending */ }
    sending = false;
    refreshSendBtns();

    showToast(ok ? 'ส่งข้อความเรียบร้อย 💌' : 'ส่งขึ้นระบบไม่สำเร็จ เก็บไว้ในเครื่องแล้ว จะลองส่งใหม่ให้', ok ? 'success' : 'error');
    resetText(textEl);
    onDone();
    close();
  };

  senForm.addEventListener('submit', e => {
    e.preventDefault();
    submit(senForm, {
      from: member.id,
      to: 'sen',
      name: member.name,
      message: senText.value.trim().slice(0, 300),
      kind: 'sen'
    }, senText, () => {});
  });

  peerForm.addEventListener('submit', e => {
    e.preventDefault();
    if (!target) return;
    submit(peerForm, {
      from: member.id,
      to: target.id,
      name: member.name,
      message: peerText.value.trim().slice(0, 300),
      kind: 'peer'
    }, peerText, () => {
      pinInput.value = '';
      pinInput.dispatchEvent(new Event('input'));
    });
  });
}

/* ----- แอดมิน: กล่องข้อความถึงเซ้น ----- */
async function renderSenInbox() {
  const box = document.getElementById('sen-inbox');
  box.innerHTML = '<p class="sen-empty">กำลังโหลด... ⏳</p>';
  let messages;
  try {
    messages = await fetchMessagesTo('sen');
  } catch (e) {
    box.innerHTML = '<p class="sen-empty">โหลดไม่สำเร็จ ลองกด ↻ อีกครั้ง</p>';
    return;
  }
  if (!messages.length) {
    box.innerHTML = '<p class="sen-empty">ยังไม่มีข้อความ</p>';
    return;
  }
  const items = messages.slice().reverse().map(m => {
    const item = document.createElement('article');
    item.className = 'sen-msg';
    const head = document.createElement('div');
    head.className = 'sen-msg-head';
    const who = document.createElement('strong');
    who.textContent = senderName(m);
    const when = document.createElement('time');
    when.textContent = formatThaiTime(m.timestamp);
    head.append(who, when);
    const body = document.createElement('p');
    body.textContent = m.message;
    item.append(head, body);
    return item;
  });
  box.replaceChildren(...items);
}

function renderQuiz(member) {
  quizView.classList.remove('hidden');
  document.getElementById('quiz-group-badge').textContent = member.group;
  document.getElementById('quiz-title').textContent = `ถึงคิวของ "${member.name}"`;
  document.getElementById('quiz-question').textContent = member.question;

  const optionsWrap = document.getElementById('quiz-options');
  const inputWrap = document.getElementById('quiz-input-wrap');
  const quizBox = document.getElementById('quiz-box');

  if (member.isCustomInput) {
    optionsWrap.classList.add('hidden');
    const savedWrap = document.getElementById('nat-saved-wrap');
    const savedText = document.getElementById('nat-saved-text');
    const natInput = document.getElementById('nat-input');
    const submitBtn = document.getElementById('nat-submit-btn');
    const cancelEditBtn = document.getElementById('nat-cancel-edit-btn');
    const submitLabel = submitBtn.textContent;
    let failCount = 0;
    let savedMsg = null;   // ข้อความล่าสุดที่เคยส่ง (จาก Sheet หรือเครื่องนี้)
    let editing = false;   // นัทกด "แก้ข้อความ" อยู่หรือไม่

    // โหมด "เคยส่งแล้ว": โชว์ข้อความเดิม + ปุ่มใช้ต่อ / แก้
    const showSaved = msg => {
      savedMsg = msg;
      savedText.textContent = `"${msg}"`;
      savedWrap.classList.remove('hidden');
      inputWrap.classList.add('hidden');
      editing = false;
    };
    // โหมดพิมพ์ (ครั้งแรก หรือกดแก้ข้อความ)
    const showInput = prefill => {
      savedWrap.classList.add('hidden');
      inputWrap.classList.remove('hidden');
      cancelEditBtn.classList.toggle('hidden', !savedMsg);
      if (prefill != null) natInput.value = prefill;
      natInput.focus();
    };

    // แสดงจากเครื่องนี้ทันที (ไม่ต้องรอเน็ต) แล้วค่อยยืนยันกับ Sheet
    const localMsg = localStorage.getItem(INSULT_STORAGE_KEY);
    if (localMsg) showSaved(localMsg);
    else {
      inputWrap.classList.remove('hidden');
      cancelEditBtn.classList.add('hidden');
    }

    let sheetLatest;       // undefined = ยังไม่รู้ว่า Sheet มีอะไร
    fetchInsultFromSheet().then(sheetMsg => {
      sheetLatest = sheetMsg;
      if (!sheetMsg || editing) return;
      // ถ้านัทเริ่มพิมพ์ข้อความใหม่ไปแล้ว ไม่สลับหน้าจอใส่
      if (!savedMsg && natInput.value.trim()) return;
      localStorage.setItem(INSULT_STORAGE_KEY, sheetMsg);
      showSaved(sheetMsg);
    }).catch(() => { /* ใช้ข้อมูลในเครื่องต่อ */ });

    const reuseBtn = document.getElementById('nat-reuse-btn');
    reuseBtn.addEventListener('click', async () => {
      if (reuseBtn.disabled) return;
      // ข้อความเดิมมาจากเครื่องนี้ แต่ใน Sheet ไม่มี (เช่น แถวถูกลบ) → ส่งขึ้นไปใหม่ให้การ์ดอาทเห็น
      if (sheetLatest !== savedMsg) {
        reuseBtn.disabled = true;
        reuseBtn.textContent = 'กำลังส่ง... ⏳';
        try { await sendInsultToSheet(savedMsg); } catch (e) { /* เปิดการ์ดต่อได้ */ }
      }
      showToast('เปิดการ์ดด้วยข้อความเดิม 😂', 'success');
      openCard(member);
    });
    document.getElementById('nat-edit-btn').addEventListener('click', () => {
      editing = true;
      showInput(savedMsg);
    });
    cancelEditBtn.addEventListener('click', () => {
      if (savedMsg) showSaved(savedMsg);
    });

    submitBtn.addEventListener('click', async () => {
      const val = natInput.value.trim();
      if (!val) {
        showToast('พิมพ์คำด่าก่อนดิวะนัท 555', 'error');
        return;
      }
      if (submitBtn.disabled) return;

      // ข้อความเหมือนเดิมเป๊ะ และ Sheet มีอยู่แล้ว: ไม่ต้องส่งซ้ำ เปิดการ์ดเลย
      if (val === savedMsg && sheetLatest === savedMsg) {
        openCard(member);
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'กำลังส่ง... ⏳';
      localStorage.setItem(INSULT_STORAGE_KEY, val); // สำรองไว้ในเครื่องเสมอ

      try {
        await sendInsultToSheet(val);
        showToast('ส่งคำด่าไปแปะบนการ์ดอาทเรียบร้อย! 😂', 'success');
        openCard(member);
      } catch (e) {
        failCount++;
        submitBtn.disabled = false;
        if (failCount >= 2) {
          // ล้มเหลวซ้ำ: ไม่ให้นัทติดอยู่หน้านี้ เปิดการ์ดต่อเลย (ข้อความอยู่ในเครื่องนี้เท่านั้น)
          submitBtn.textContent = submitLabel;
          showToast('ส่งขึ้นระบบไม่สำเร็จ บันทึกไว้ในเครื่องนี้แทน', 'error');
          openCard(member);
        } else {
          submitBtn.textContent = 'ส่งไม่สำเร็จ ลองอีกครั้ง 🔄';
          showToast('ส่งไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วกดอีกครั้งนะ', 'error');
        }
      }
    });
    return;
  }

  shuffle(member.options).forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.textContent = opt.text;
    btn.addEventListener('click', () => {
      if (opt.correct) {
        showToast(opt.successMsg || 'เก่งมากเพื่อน! ปลดล็อกการ์ดแล้ว 🎉', 'success');
        openCard(member);
      } else {
        quizBox.classList.remove('shake');
        void quizBox.offsetWidth;
        quizBox.classList.add('shake');
        showToast(member.wrongMsg || 'ตอบผิด! เอาใหม่ๆ', 'error');
      }
    });
    optionsWrap.appendChild(btn);
  });
}

function openCard(member) {
  quizView.classList.add('hidden');
  cardView.classList.remove('hidden');
  document.body.classList.add('card-mode'); // ล็อกหน้าให้พอดี 1 จอ ไม่มีที่ว่างให้เลื่อน
  Gyro.listenIfAllowed(); // Android/อื่นๆ ไม่ต้องขอสิทธิ์ เริ่มฟังไจโรได้เลย (iOS จะขอตอนแตะซอง)

  const imgEl = document.getElementById('card-image');
  const fallbackEl = document.getElementById('image-fallback');
  const downloadBtn = document.getElementById('download-btn');

  imgEl.src = member.image;
  downloadBtn.href = member.image;
  document.getElementById('fallback-name').textContent = member.name;
  document.getElementById('fallback-path').textContent = member.image;

  imgEl.onerror = () => {
    imgEl.classList.add('hidden');
    fallbackEl.classList.remove('hidden');
  };

  document.getElementById('card-group').textContent = member.group;
  document.getElementById('card-name').textContent = member.name;
  document.getElementById('card-message').textContent = member.message;

  document.getElementById('card-pin').textContent = member.pin ? `PIN: ${member.pin}` : '';
  renderCardNotes(member);
  initMessageModal(member);

  const flipCard = document.getElementById('flip-card');
  const flipScene = document.getElementById('flip-scene');
  const tapPill = document.getElementById('tap-pill');

  // โหลดฟอนต์ไทยทุกน้ำหนักที่ด้านหลังใช้ไว้ก่อน ไม่ให้ตัวหนังสือเปลี่ยนฟอนต์ (กระพริบ) ตอนพลิกครั้งแรก
  if (document.fonts && document.fonts.load) {
    ['400', '500', '600', '700'].forEach(w => document.fonts.load(`${w} 16px Kanit`, 'กขคไทย').catch(() => {}));
  }

  let flipTimer = 0;
  const toggleFlip = () => {
    SoundFX.unlock();
    Gyro.request(); // เผื่อแอดมินกดข้ามซอง หรือ iOS ยังไม่ได้อนุญาต → ขอตอนแตะพลิก
    SoundFX.flip();
    haptic(25);
    // ระหว่างพลิก ปิดเอฟเฟกต์ชั้นบน (ดู CSS .is-flipping) แล้วเปิดคืนเมื่อพลิกเสร็จ
    flipCard.classList.add('is-flipping');
    clearTimeout(flipTimer);
    flipTimer = setTimeout(() => flipCard.classList.remove('is-flipping'), 720);
    const back = flipCard.classList.toggle('is-flipped');
    flipScene.classList.toggle('is-back', back);
    tapPill.textContent = back
      ? '↻ แตะการ์ดอีกครั้งเพื่อดูรูปด้านหน้า'
      : '✨ แตะการ์ดเพื่ออ่านข้อความด้านหลัง';
  };

  spawnCardParticles(document.getElementById('card-fx'));

  const tilt = initCardTilt(flipScene, document.getElementById('card-tilt'), flipCard);

  flipScene.addEventListener('click', () => {
    if (tilt.consumeDrag()) return; // เพิ่งลากเอียงการ์ด ไม่ใช่การแตะ
    toggleFlip();
  });
  document.getElementById('toggle-flip-btn').addEventListener('click', toggleFlip);

  initSoundToggle();

  // เปิดซองกาชาก่อน → ฉีกแล้วค่อยเผยการ์ด (เด้งขึ้น + พลุ)
  // วัดตำแหน่งการ์ดไว้ก่อน (ตอนนี้ยังไม่มีแอนิเมชัน) ไม่ไปวัดตอนการ์ดกำลังเด้ง
  const sceneRect = flipScene.getBoundingClientRect();
  startGachaPack(member, () => {
    cardView.classList.add('is-entering');
    setTimeout(() => {
      cardView.classList.remove('is-entering');
      flipCard.classList.add('gpu'); // การ์ดขนาดเต็มแล้ว → ล็อกเลเยอร์ที่ความละเอียดเต็ม
    }, 1400);
    // พลุระเบิดออกจากกลางการ์ดพร้อมแฟลช (เริ่มใต้แสงขาว ไม่เห็นจังหวะเริ่ม)
    requestAnimationFrame(() => {
      launchConfetti(sceneRect.left + sceneRect.width / 2, sceneRect.top + sceneRect.height / 2);
    });
  });

  // ปุ่มย้อนกลับ: แสดงเฉพาะโหมดแอดมิน, คนสแกน QR (?id=... อย่างเดียว) จะถูกลบปุ่มทิ้งไปเลย
  const backBtn = document.getElementById('back-btn');
  if (isAdmin) {
    backBtn.href = `${window.location.pathname}?admin=true`;
    backBtn.classList.remove('hidden');
    document.getElementById('card-header-bar').classList.add('has-back');
  } else {
    backBtn.remove();
  }
}

// เริ่มทำงาน
// ?id=<id ที่มีจริง> → คำถามลับ + การ์ดของคนนั้น
// ?admin=true        → หน้ารวมรายชื่อ (ไว้คัดลอกลิงก์ทำ QR)
// อื่นๆ ทั้งหมด        → หน้าต้อนรับ ให้สแกน QR
initSparkles();
flushOutbox(); // ข้อความที่เคยส่งไม่สำเร็จ ลองส่งใหม่เงียบๆ
const selectedMember = MEMBERS.find(m => m.id === currentId);
if (selectedMember) {
  renderQuiz(selectedMember);
} else if (isAdmin) {
  renderDirectory();
} else {
  welcomeView.classList.remove('hidden');
}