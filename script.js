/* B·Lo · Blob Morph — 波で揺れるブロブ。触れた方へ伸び、listening / thinking / speaking で形・色・速さが変わる。
   会話（data-chat）は状態を動かす見本で、無くてもブロブだけで動く */

(() => {
  const TAU = Math.PI * 2;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const STATES = {
    //           揺れの幅    速さ        大きさ      芯の大きさ   声の脈
    listening: { amp: 1.0,  speed: 1.0, size: 1.0,  core: 1.0,  voice: 0 },
    thinking:  { amp: 1.55, speed: 2.4, size: 0.96, core: 1.0,  voice: 0 },
    speaking:  { amp: 1.28, speed: 1.7, size: 1.07, core: 1.16, voice: 1 },
  };

  // 画面に入った・出た（頁が裏へ回ったときも）ときだけ知らせる
  function whenSeen(el, tell) {
    let inView = false, was;
    const check = () => {
      const on = inView && !document.hidden;
      if (on !== was) tell(was = on);
    };
    new IntersectionObserver((list) => { inView = list.at(-1).isIntersecting; check(); }).observe(el);
    document.addEventListener('visibilitychange', check);
  }

  // 波 3 つの重なり。山の数を 1・2・3 の整数にして、制御点がいくつでも 1 周でぴったり閉じる
  function wave(th, t, seed) {
    return Math.sin(th + t * 0.55 + seed * 1.05) * 0.56
         + Math.sin(th * 2 - t * 1.27 + 1.3 + seed * 1.92) * 0.33
         + Math.sin(th * 3 + t * 2.55 + 0.7 + seed * 2.51) * 0.11;
  }

  // Catmull-Rom → 3 次ベジェの閉じた線
  function closedPath(p) {
    const n = p.length, f = (v) => v.toFixed(2);
    let d = `M${f(p[0][0])},${f(p[0][1])}`;
    for (let i = 0; i < n; i++) {
      const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n];
      d += `C${f(b[0] + (c[0] - a[0]) / 6)},${f(b[1] + (c[1] - a[1]) / 6)}`
         + ` ${f(c[0] - (e[0] - b[0]) / 6)},${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])},${f(c[1])}`;
    }
    return d + 'Z';
  }

  function spring(s, to, k, damp, dt) {
    s.v += ((to - s.at) * k - s.v * damp) * dt;
    s.at += s.v * dt;
  }

  // ════════════ BlobMorph ════════════
  function initBlob(root, nth) {
    const num = (key, fallback, min, max) => {
      const v = parseFloat(root.dataset[key]);
      return Number.isNaN(v) ? fallback : Math.min(max, Math.max(min, v));
    };
    const points = Math.round(num('blobPoints', 12, 4, 32));
    const radius = num('blobRadius', 120, 50, 200);
    const amp    = num('blobAmp', 22, 0, 100);
    const reach  = num('blobCursor', 56, 0, 200);

    const layers = Array.from(root.querySelectorAll('[data-blob-path]'), (path, i) => {
      const paint = path.ownerSVGElement.querySelector('radialGradient');
      if (nth && paint) {   // 同じ頁の 2 つ目からは id に番号を足す（id が重なると、1 つ目の色が映る）
        paint.id += `-${nth}`;
        path.setAttribute('fill', `url(#${paint.id})`);
      }
      return { path, paint, core: path.dataset.blobRole === 'inner', seed: 7.13 + i * 41.9, phase: 3 + nth * 2, breath: i * 2 };
    });
    if (!layers.length) return;
    const host = root.querySelector('[data-blob-host]') || root;

    const now = { ...STATES.listening };
    let mode = 'listening', goal = STATES.listening;
    const aim = { x: 0, y: 0 };                                       // 伸びる先
    const px = { at: 0, v: 0 }, py = { at: 0, v: 0 }, puff = { at: 0, v: 0 };   // 伸びと膨らみ（ばね）
    let beat = 0, clock = 0;
    let hello = 2.2;                                                  // 初めて見えたときの、1 回だけの見本の残り秒

    function step(dt) {
      const ease = 1 - Math.exp(-4.5 * dt);
      for (const key in now) now[key] += (goal[key] - now[key]) * ease;
      for (const l of layers) {
        l.phase += dt * now.speed * (l.core ? 1.18 : 0.72);           // 速さが変わっても形が飛ばないよう、進んだ分だけ足す
        l.breath += dt * 0.45;
      }
      if (hello > 0) {                                                // 指でなでられたように、左から上を通って右へ伸びて見せる
        hello -= dt;
        const on = hello > 0 && hello < 1.4, a = hello * 2.4;
        aim.x = on ? Math.cos(a) * reach : 0;
        aim.y = on ? -Math.sin(a) * reach : 0;
      }
      clock += dt;
      beat = Math.max(0, beat - dt * 3);
      const voice = now.voice * Math.abs(Math.sin(clock * 9) * Math.sin(clock * 3.7));
      spring(px, aim.x, 170, 8, dt);
      spring(py, aim.y, 170, 8, dt);
      spring(puff, beat * 26 + voice * 16, 300, 18, dt);
    }

    function draw() {
      const x0 = px.at, y0 = py.at, len = Math.hypot(x0, y0) || 1;
      for (const l of layers) {
        const r = radius * now.size * (1 + Math.sin(l.breath) * 0.025) * (l.core ? 0.46 * now.core : 1) + puff.at * (l.core ? 0.5 : 1);
        const a = amp * now.amp * (l.core ? 0.5 : 1);
        const pts = [];
        for (let i = 0; i < points; i++) {
          const th = (i / points) * TAU;
          const d = r + wave(th, l.phase, l.seed) * a;
          const at = th + wave(th, l.phase * 0.78, l.seed + 17.7) * 0.08;
          const x = Math.cos(at), y = Math.sin(at);
          // 触れた方を向いた点ほど大きく寄る。芯は形を保ったまま、まるごと寄る
          const w = l.core ? 0.6 : ((1 + (x * x0 + y * y0) / len) / 2) ** 2;
          pts.push([x * d + x0 * w, y * d + y0 * w]);
        }
        l.path.setAttribute('d', closedPath(pts));
        if (!l.core) l.paint?.setAttribute('gradientTransform', `rotate(${(l.phase * 8).toFixed(1)} .5 .5)`);
      }
    }

    // ── 描く輪。見えていて、止められておらず、動きを減らす設定でもないときだけ回す
    let raf = 0, last = 0, hostSeen = false, rootSeen = false, held = false;
    function tick(t) {
      raf = requestAnimationFrame(tick);
      if (t - last < 11) return;                                      // 120Hz の画面でも、描くのは 1 秒に 60 回まで
      step(Math.min(0.05, (t - last) / 1000));
      last = t;
      draw();
    }
    function sync() {
      root.classList.toggle('is-still', !rootSeen || held);           // CSS の繰り返しはこの印で止める
      if (hostSeen && !held && !calm.matches) {
        if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
        return;
      }
      cancelAnimationFrame(raf);
      raf = 0;
      if (calm.matches) { Object.assign(now, goal); draw(); }
    }
    whenSeen(host, (on) => { hostSeen = on; sync(); });
    whenSeen(root, (on) => { rootSeen = on; sync(); });
    calm.addEventListener('change', sync);

    // ── カーソルと指。位置は、入ったときと、頁が流れた・大きさが変わったあとにだけ測る
    let box = null;
    const forget = () => { box = null; };
    const release = () => { aim.x = aim.y = 0; };
    const follow = (e) => {
      box ||= host.getBoundingClientRect();
      const unit = 400 / box.width;                                   // px → viewBox
      const x = (e.clientX - box.left - box.width / 2) * unit;
      const y = (e.clientY - box.top - box.height / 2) * unit;
      const k = reach / Math.max(radius, Math.hypot(x, y));           // 中心では 0、ふちから先でいちばん伸びる
      aim.x = x * k;
      aim.y = y * k;
      hello = 0;
    };
    host.addEventListener('pointerenter', forget);
    host.addEventListener('pointerdown', (e) => { follow(e); root._blob.beat(); });
    host.addEventListener('pointermove', follow);
    host.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') release(); });
    host.addEventListener('pointercancel', release);                  // 指で縦に流し始めたとき
    host.addEventListener('pointerleave', release);
    addEventListener('scroll', forget, { passive: true, capture: true });
    addEventListener('resize', forget);

    root._blob = {
      get mode() { return mode; },
      setState(next) {
        if (!STATES[next]) return;
        mode = next;
        goal = STATES[next];
        root.dataset.blobState = next;
        sync();
      },
      beat() {
        beat = 1;
        if (calm.matches || held) return;
        host.animate({ scale: [0.6, 1], opacity: [0.9, 0] }, { duration: 900, easing: 'ease-out', pseudoElement: '::after' });
      },
      pause() { held = true; sync(); },
      play() { held = false; sync(); },
    };
    root._blob.setState('listening');
    draw();
  }

  // ════════════ SYNCH の会話（状態を動かす見本。無くてもブロブは動く） ════════════
  function initChat(root) {
    const blob = root._blob, chat = root.querySelector('[data-chat]');
    const turns = Array.from(root.querySelectorAll('[data-turn]'));
    if (!blob || !chat || !turns.length) return;

    const find = (name) => root.querySelector(`[data-${name}]`);
    const write = (name, text) => { const el = find(name); if (el) el.textContent = text; };
    const onClick = (name, fn) => find(name)?.addEventListener('click', fn);
    const pad = (n) => String(n).padStart(2, '0');
    const roll = (from, n) => from + Math.floor(Math.random() * n);
    const bar = find('chat-progress')?.firstElementChild;
    const askText = find('chat-ask-text')?.textContent;

    const DETAIL = {
      listening: (part) => (part ? 'idle' : 'live'),
      thinking: () => `0.${roll(28, 18)}s`,
      speaking: () => `${roll(18, 11)} tk/s`,
    };
    // 状態、会話をどこまで見せるか（0 聞く → 1 考える → 2 答える）、長さ
    const STEPS = [['listening', 0, 1600], ['thinking', 1, 1200], ['speaking', 2, 3200], ['listening', 2, 2000]];
    const TURN_MS = STEPS.reduce((sum, s) => sum + s[2], 0);

    let at = 0, timer = 0, progress = null, auto = true, asked = false, seen = false;

    function show(mode, part) {
      blob.setState(mode);
      chat.dataset.say = part;
      write('state-label', `${mode.toUpperCase()} · ${DETAIL[mode](part)}`);
      write('statepill-text', mode);
      write('chat-ask-text', asked ? `${mode.toUpperCase()}…` : askText);
      root.classList.toggle('is-asked', asked);
    }
    function stop() {
      clearTimeout(timer);
      progress?.cancel();
    }
    function rest() {       // 止めるときは途中の姿を残さず、返事まで見せておく
      stop();
      asked = false;
      show('listening', 2);
    }
    function run(k) {
      if (k === STEPS.length) {
        if (auto && !calm.matches) play(at + 1);
        return;
      }
      const [mode, part, ms] = STEPS[k];
      if (k === STEPS.length - 1) asked = false;
      show(mode, part);
      if (mode === 'speaking') {
        blob.beat();
        if (asked) write('chat-status', turns[at].querySelector('.msg--ai .msg-text')?.textContent ?? '');   // 押した人にだけ、返事を 1 回読み上げる
      }
      timer = setTimeout(run, ms, k + 1);
    }
    function play(n, byHand = false) {
      stop();
      at = n % turns.length;
      asked = byHand;
      turns.forEach((t, i) => t.classList.toggle('is-active', i === at));
      write('chat-counter', `${pad(at + 1)} / ${pad(turns.length)}`);
      if (!calm.matches) progress = bar?.animate({ scale: ['0 1', '1 1'] }, TURN_MS);
      run(0);
    }
    function hold(off) {
      auto = !off;
      if (off) blob.pause(); else blob.play();
      write('chat-pause', off ? 'PLAY' : 'PAUSE');
    }
    function ask() {
      hold(false);
      blob.beat();
      play(at + 1, true);
    }
    onClick('chat-ask', ask);
    onClick('chat-skip', ask);
    onClick('blob-host', ask);
    onClick('chat-pause', () => {
      hold(auto);
      if (auto) play(at + 1); else rest();
    });

    const wake = () => { if (seen && auto && !calm.matches) play(at); else rest(); };
    whenSeen(root, (on) => { seen = on; wake(); });
    calm.addEventListener('change', wake);
    chat.classList.add('is-live');   // ここで初めて、出番でない会話を隠す（JS が動かなければ 4 つとも並ぶ）
    rest();
  }

  function boot() {
    document.querySelectorAll('[data-blob]').forEach((root, nth) => {
      initBlob(root, nth);
      initChat(root);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
