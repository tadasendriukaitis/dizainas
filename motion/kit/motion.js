/* Motion Kit: UI and scroll animation, no dependencies. MIT.
   <script src="motion.js" defer></script> starts by itself. For content added later call MotionKit.init(node).
   In a single-page app call MotionKit.destroy() when the view goes away. */
(function () {
  'use strict';
  const root = document.documentElement;
  const mq = (q) => window.matchMedia(q);
  const reducedQ = mq('(prefers-reduced-motion: reduce)');
  const pinQ = mq('(hover: hover) and (pointer: fine) and (min-width: 800px)');
  const reduced = () => reducedQ.matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const OUT = 'cubic-bezier(.23, 1, .32, 1)';

  let ctl = new AbortController();
  let items = [];
  let observers = [];
  let done = new WeakSet();
  let frame = 0, last = 0, uid = 0;

  const on = (t, type, fn, opt) => t.addEventListener(type, fn, Object.assign({ signal: ctl.signal }, opt));
  const each = (scope, sel, fn) => {
    const list = [...scope.querySelectorAll(sel)];
    if (scope.matches && scope.matches(sel)) list.unshift(scope);
    list.forEach((el) => {
      const key = el.__mk || (el.__mk = {});
      if (key[sel] === ctl) return;
      key[sel] = ctl;
      fn(el);
    });
  };

  /* ---- Scroll engine: one frame loop, all reads before all writes, asleep when nothing moves ---- */

  function progressOf(item, vh) {
    const r = item.el.getBoundingClientRect();
    if (item.mode === 'pin') return clamp(-r.top / Math.max(1, r.height - vh));
    if (item.mode === 'enter') return clamp((vh - r.top) / (vh * .65));
    if (item.mode === 'page') return clamp(window.scrollY / Math.max(1, root.scrollHeight - vh));
    return clamp((vh - r.top) / (vh + r.height));
  }

  function tick(now) {
    frame = 0;
    const dt = Math.min(64, now - last || 16);
    last = now;
    const vh = window.innerHeight;
    let again = false;
    items = items.filter((i) => i.el.isConnected);
    const targets = items.map((i) => (i.read ? i.read(vh) : progressOf(i, vh)));
    items.forEach((i, n) => {
      const target = targets[n];
      let p = target;
      if (i.smooth && i.p !== undefined && !reduced()) {
        p = i.p + (target - i.p) * (1 - Math.exp(-dt / 80));
        if (Math.abs(target - p) < .0005) p = target; else again = true;
      }
      if (p === i.p) return;
      i.p = p;
      i.write(p);
    });
    if (again) wake();
  }
  const wake = () => { if (!frame) { if (!last || performance.now() - last > 100) last = performance.now() - 16; frame = requestAnimationFrame(tick); } };

  function track(el, mode, write, extra) {
    items.push(Object.assign({ el, mode, write }, extra));
    wake();
  }

  /* Run fn(p) with the scroll progress of el. mode: through | enter | pin | page */
  function onProgress(el, fn, mode) { track(el, mode || el.dataset.mkScroll || 'through', fn, { smooth: 'mkSmooth' in el.dataset }); }

  /* ---- Text splitting: walks text nodes, so <em> and links inside survive ---- */

  function words(el) {
    const out = [...el.querySelectorAll('.mk-w > span')];
    if (out.length) return out;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const frag = document.createDocumentFragment();
      node.data.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) return frag.append(part);
        const w = document.createElement('span');
        w.className = 'mk-w';
        const inner = document.createElement('span');
        inner.textContent = part;
        inner.style.setProperty('--i', out.length);
        w.append(inner);
        frag.append(w);
        out.push(inner);
      });
      node.replaceWith(frag);
    });
    return out;
  }

  /* ---- Scroll recipes ---- */

  function scroll(scope) {
    const seen = new IntersectionObserver((entries, _o, turn = new Map()) => entries.forEach((e) => {
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
      seen.unobserve(e.target);
      /* Stagger counts only what arrives together, so a late row never waits for the ones above it. */
      const group = e.target.parentElement;
      if (group && group.hasAttribute('data-mk-stagger')) {
        const n = turn.get(group) || 0;
        turn.set(group, n + 1);
        e.target.style.setProperty('--mk-delay', Math.min(n * Math.min(120, +group.dataset.mkStagger || 60), 240) + 'ms');
      }
      e.target.classList.add('is-in');
      if (e.target.hasAttribute('data-mk-count')) count(e.target);
    }), { rootMargin: '0px 0px -6% 0px' });
    observers.push(seen);

    each(scope, '[data-mk-split]', (el) => { words(el); seen.observe(el); });
    each(scope, '[data-mk-reveal]', (el) => seen.observe(el));
    each(scope, '[data-mk-count]', (el) => seen.observe(el));

    each(scope, '[data-mk-scroll]', (el) => {
      const steps = [...el.querySelectorAll('[data-mk-step]')];
      let current = -1;
      onProgress(el, (p) => {
        el.style.setProperty('--p', p.toFixed(4));
        if (!steps.length) return;
        const n = Math.min(steps.length - 1, Math.floor(p * steps.length));
        if (n === current) return;
        current = n;
        el.dataset.mkAt = n;
        steps.forEach((s, i) => s.classList.toggle('is-active', i === n));
      });
    });

    each(scope, '[data-mk-scrub]', (el) => {
      const list = words(el);
      const show = (p) => list.forEach((w, i) => {
        const o = reduced() ? 1 : .22 + .78 * clamp(p * (list.length + 4) - i, 0, 4) / 4;
        w.style.opacity = o.toFixed(2);
      });
      track(el, '', show, { read: (vh) => { const r = el.getBoundingClientRect(); return clamp((vh * .85 - r.top) / (vh * .45 + r.height)); } });
    });

    each(scope, '[data-mk-stack]', (box) => {
      const cards = [...box.children];
      cards.forEach((card, i) => {
        card.style.setProperty('--i', i);
        const next = cards[i + 1];
        if (!next) return;
        track(card, '', (p) => card.style.setProperty('--cover', p.toFixed(4)), {
          read: (vh) => { const top = parseFloat(getComputedStyle(next).top) || 0; return clamp((vh - next.getBoundingClientRect().top) / (vh - top)); }
        });
      });
    });

    each(scope, '[data-mk-horizontal]', horizontal);

    each(scope, '[data-mk-header]', (el) => {
      let y = window.scrollY;
      on(window, 'scroll', () => {
        const now = window.scrollY;
        if (Math.abs(now - y) < 8) return;
        el.classList.toggle('is-away', now > y && now > 120 && !el.contains(document.activeElement));
        y = now;
      }, { passive: true });
      on(el, 'focusin', () => el.classList.remove('is-away'));
    });

    const tones = [...scope.querySelectorAll('[data-mk-tone]')];
    if (tones.length) {
      const mid = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) root.dataset.mkTone = e.target.dataset.mkTone; }), { rootMargin: '-50% 0px -50% 0px' });
      tones.forEach((t) => mid.observe(t));
      observers.push(mid);
    }

    each(scope, '[data-mk-rail]', (box) => {
      const rail = box.querySelector('.mk-rail');
      const prev = box.querySelector('[data-mk-prev]'), next = box.querySelector('[data-mk-next]');
      const step = () => (rail.children[1] ? rail.children[1].offsetLeft - rail.children[0].offsetLeft : rail.clientWidth);
      const go = (d) => rail.scrollBy({ left: d * step(), behavior: reduced() ? 'auto' : 'smooth' });
      const sync = () => {
        if (prev) prev.disabled = rail.scrollLeft < 4;
        if (next) next.disabled = rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 4;
      };
      if (prev) on(prev, 'click', () => go(-1));
      if (next) on(next, 'click', () => go(1));
      on(rail, 'scroll', sync, { passive: true });
      on(window, 'resize', sync);
      sync();
    });
  }

  function horizontal(sec) {
    const stage = sec.querySelector('.mk-h-stage'), line = sec.querySelector('.mk-h-track');
    let travel = 0;
    const measure = () => {
      const pin = pinQ.matches && !reduced();
      sec.classList.toggle('is-pinned', pin);
      line.style.transform = '';
      sec.style.height = '';
      travel = pin ? Math.max(0, line.scrollWidth - stage.clientWidth) : 0;
      if (pin) sec.style.height = stage.offsetHeight + travel + 'px';
      const item = items.find((i) => i.el === sec);
      if (item) item.p = undefined;
      wake();
    };
    const ro = new ResizeObserver(measure);
    ro.observe(line);
    observers.push(ro);
    [pinQ, reducedQ].forEach((q) => on(q, 'change', measure));
    on(window, 'resize', measure);
    track(sec, 'pin', (p) => { if (travel) line.style.transform = 'translate3d(' + (-p * travel).toFixed(1) + 'px, 0, 0)'; });
    /* Tabbing to a card that is off to the side brings it into view. */
    on(line, 'focusin', (e) => {
      if (!travel) return;
      const card = [...line.children].find((c) => c.contains(e.target));
      const r = card.getBoundingClientRect();
      if (r.left >= 0 && r.right <= stage.clientWidth) return;
      const at = clamp((card.offsetLeft - line.offsetLeft - 24) / travel);
      window.scrollTo({ top: window.scrollY + sec.getBoundingClientRect().top + at * travel });
    });
    measure();
  }

  function count(el) {
    const end = parseFloat(el.dataset.mkCount);
    if (reduced() || !isFinite(end)) return;
    const final = el.textContent;
    const digits = (el.dataset.mkCount.split('.')[1] || '').length;
    const fmt = new Intl.NumberFormat(root.lang || undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    const start = performance.now();
    el.style.display = 'inline-block';
    el.style.minWidth = el.offsetWidth + 'px';
    el.style.fontVariantNumeric = 'tabular-nums';
    (function step(now) {
      const t = clamp((now - start) / 900);
      if (t === 1 || !el.isConnected) { el.textContent = final; el.style.minWidth = ''; return; }
      el.textContent = fmt.format(end * (1 - Math.pow(1 - t, 4)));
      requestAnimationFrame(step);
    })(start);
  }

  /* Image sequence or drawn frames, scrubbed by the nearest [data-mk-scroll].
     opts: { frames, src: (i) => url } or { frames, draw: (ctx, i, w, h) => void } */
  function sequence(canvas, opts) {
    const ctx = canvas.getContext('2d');
    const host = canvas.closest('[data-mk-scroll]');
    const imgs = [];
    let at = 0, w = 0, h = 0;
    const paint = () => {
      if (!w) return;
      if (opts.draw) { ctx.clearRect(0, 0, w, h); return opts.draw(ctx, at, w, h); }
      let i = at;
      while (i > 0 && !(imgs[i] && imgs[i].naturalWidth)) i--;
      const im = imgs[i];
      if (!im || !im.naturalWidth) return;
      const s = Math.max(w / im.naturalWidth, h / im.naturalHeight);
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(im, (w - im.naturalWidth * s) / 2, (h - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s);
    };
    const ro = new ResizeObserver(() => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint();
    });
    ro.observe(canvas);
    observers.push(ro);
    if (opts.src) {
      const load = (i) => { const im = new Image(); im.onload = () => { if (i <= at) paint(); }; im.src = opts.src(i); imgs[i] = im; };
      load(0);
      const near = new IntersectionObserver((es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        near.disconnect();
        for (let i = 1; i < opts.frames; i++) load(i);
      }, { rootMargin: '100% 0px' });
      near.observe(host);
      observers.push(near);
    }
    onProgress(host, (p) => { const n = Math.round(p * (opts.frames - 1)); if (n !== at) { at = n; paint(); } });
  }

  /* ---- UI recipes ---- */

  function ui(scope) {
    each(scope, '[data-mk-open]', (b) => on(b, 'click', () => {
      const d = document.querySelector(b.dataset.mkOpen);
      if (!d || d.open) return;
      d.style.removeProperty('--drag');
      d.showModal();
      /* The browser focuses the first button. In a long sheet that can be at the very end, so start at the top instead. */
      const box = d.matches('.mk-sheet') ? d.lastElementChild : d;
      if (box && box.scrollTop > 0 && !d.querySelector('[autofocus]')) { d.tabIndex = -1; d.focus({ preventScroll: true }); box.scrollTop = 0; }
    }));
    each(scope, '.mk-dialog, .mk-sheet', (d) => {
      on(d, 'click', (e) => {
        if (e.target.closest('[data-mk-close]')) return d.close();
        if (e.target !== d) return;
        const r = d.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
      });
      const grip = d.querySelector('.mk-handle');
      if (grip) dragSheet(d, grip);
    });
    each(scope, '[data-mk-menu]', menu);
    each(scope, '[data-mk-tabs]', tabs);
    each(scope, '[data-mk-accordion] button[aria-expanded]', (b) => on(b, 'click', () => b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true')));
    each(scope, '[data-mk-tip]', tip);
    each(scope, '.mk-hold', hold);
    each(scope, '[data-mk-tilt]', (el) => {
      const max = +el.dataset.mkTilt || 7;
      on(el, 'pointermove', (e) => {
        if (e.pointerType !== 'mouse' || reduced()) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 2 * max + 'deg');
        el.style.setProperty('--rx', ((e.clientY - r.top) / r.height - .5) * -2 * max + 'deg');
      });
      on(el, 'pointerleave', () => { el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); });
    });
  }

  function dragSheet(d, grip) {
    let y0 = 0, dy = 0, t0 = 0, id = null;
    on(grip, 'pointerdown', (e) => {
      if (id !== null) return;
      id = e.pointerId; t0 = e.timeStamp; dy = 0;
      /* Catch the sheet where it is, even halfway through opening. */
      const now = new DOMMatrix(getComputedStyle(d).transform).m42;
      y0 = e.clientY - now;
      d.classList.add('is-dragging');
      d.style.setProperty('--drag', now + 'px');
      grip.setPointerCapture(id);
    });
    on(grip, 'pointermove', (e) => {
      if (e.pointerId !== id) return;
      dy = e.clientY - y0;
      d.style.setProperty('--drag', (dy > 0 ? dy : -Math.sqrt(-dy) * 1.6) + 'px');
    });
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      const fast = dy / Math.max(1, e.timeStamp - t0) > .45;
      d.classList.remove('is-dragging');
      if (e.type === 'pointerup' && dy > 0 && (fast || dy > d.offsetHeight * .3)) d.close();
      else d.style.setProperty('--drag', '0px');
    };
    on(grip, 'pointerup', end);
    on(grip, 'pointercancel', end);
  }

  function menu(box) {
    const btn = box.querySelector('button'), panel = box.querySelector('.mk-menu');
    const options = () => [...panel.querySelectorAll('[role="menuitem"]:not([disabled])')];
    const set = (open, instant) => {
      panel.toggleAttribute('data-instant', !!instant);
      panel.toggleAttribute('data-open', open);
      btn.setAttribute('aria-expanded', open);
    };
    btn.setAttribute('aria-haspopup', 'menu');
    set(false, true);
    on(btn, 'click', (e) => {
      const open = !panel.hasAttribute('data-open'), byKey = e.detail === 0;
      set(open, byKey);
      if (open && byKey) options()[0].focus();
    });
    on(panel, 'click', (e) => { if (e.target.closest('[role="menuitem"]')) { set(false); btn.focus({ preventScroll: true }); } });
    on(document, 'pointerdown', (e) => { if (!box.contains(e.target) && panel.hasAttribute('data-open')) set(false); });
    on(box, 'focusout', (e) => { if (e.relatedTarget && !box.contains(e.relatedTarget)) set(false); });
    on(box, 'keydown', (e) => {
      if (!panel.hasAttribute('data-open')) {
        if (e.key === 'ArrowDown' && e.target === btn) { e.preventDefault(); set(true, true); options()[0].focus(); }
        return;
      }
      const list = options(), i = list.indexOf(document.activeElement);
      const to = { ArrowDown: i + 1, ArrowUp: i < 0 ? list.length - 1 : i - 1, Home: 0, End: list.length - 1 }[e.key];
      if (e.key === 'Escape') { e.stopPropagation(); set(false, true); btn.focus(); }
      else if (to !== undefined) { e.preventDefault(); list[(to + list.length) % list.length].focus(); }
    });
  }

  function tabs(box) {
    const bar = box.querySelector('.mk-tabs'), pill = bar.querySelector('.mk-pill');
    const list = [...bar.querySelectorAll('[role="tab"]')];
    const place = () => {
      const t = list.find((x) => x.getAttribute('aria-selected') === 'true') || list[0];
      pill.style.setProperty('--x', t.offsetLeft + 'px');
      pill.style.setProperty('--w', t.offsetWidth + 'px');
    };
    const pick = (t, focus) => {
      list.forEach((x) => {
        const sel = x === t;
        x.setAttribute('aria-selected', sel);
        x.tabIndex = sel ? 0 : -1;
        const p = document.getElementById(x.getAttribute('aria-controls'));
        if (p) p.hidden = !sel;
      });
      place();
      if (focus) t.focus();
    };
    list.forEach((t, i) => {
      on(t, 'click', () => pick(t));
      on(t, 'keydown', (e) => {
        const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: list.length - 1 }[e.key];
        if (to !== undefined) { e.preventDefault(); pick(list[(to + list.length) % list.length], true); }
      });
    });
    pick(list.find((x) => x.getAttribute('aria-selected') === 'true') || list[0]);
    requestAnimationFrame(() => requestAnimationFrame(() => pill.classList.add('is-ready')));
    const ro = new ResizeObserver(place);
    ro.observe(bar);
    observers.push(ro);
  }

  let tipEl, tipTimer, tipWarm = 0, tipFor;
  function hideTip() {
    clearTimeout(tipTimer);
    if (!tipEl || !tipEl.hasAttribute('data-open')) return;
    tipEl.removeAttribute('data-instant');
    tipEl.removeAttribute('data-open');
    tipWarm = performance.now();
    if (tipFor) tipFor.removeAttribute('aria-describedby');
  }
  function tip(el) {
    const show = (instant) => {
      if (!tipEl) {
        tipEl = Object.assign(document.createElement('div'), { className: 'mk-tip', id: 'mk-tip' });
        tipEl.setAttribute('role', 'tooltip');
      }
      (el.closest('dialog[open]') || document.body).append(tipEl);
      tipFor = el;
      el.setAttribute('aria-describedby', 'mk-tip');
      tipEl.textContent = el.dataset.mkTip;
      tipEl.toggleAttribute('data-instant', instant);
      const r = el.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight;
      const above = r.top > h + 14;
      const x = clamp(r.left + r.width / 2 - w / 2, 8, window.innerWidth - w - 8);
      tipEl.style.transform = 'translate(' + Math.round(x) + 'px, ' + Math.round(above ? r.top - h - 8 : r.bottom + 8) + 'px)';
      tipEl.style.transformOrigin = '50% ' + (above ? '100%' : '0');
      tipEl.setAttribute('data-open', '');
    };
    on(el, 'pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      const warm = performance.now() - tipWarm < 300;
      clearTimeout(tipTimer);
      tipTimer = setTimeout(show, warm ? 0 : 400, warm);
    });
    on(el, 'focus', () => { if (el.matches(':focus-visible')) show(true); });
    ['pointerleave', 'blur', 'pointerdown'].forEach((t) => on(el, t, hideTip));
    on(el, 'keydown', (e) => { if (e.key === 'Escape') hideTip(); });
  }

  /* Hold to confirm. Fires "mk:hold" on the button. Works with Space and Enter too. */
  function hold(btn) {
    const ms = +btn.dataset.mkHold || 1200;
    let timer = 0;
    btn.style.setProperty('--mk-hold', ms + 'ms');
    const start = () => {
      if (timer || btn.disabled) return;
      btn.classList.add('is-holding');
      timer = setTimeout(() => { stop(); btn.dispatchEvent(new CustomEvent('mk:hold', { bubbles: true })); }, ms);
    };
    const stop = () => { clearTimeout(timer); timer = 0; btn.classList.remove('is-holding'); };
    on(btn, 'pointerdown', (e) => { if (e.button === 0) start(); });
    ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((t) => on(btn, t, stop));
    on(btn, 'contextmenu', (e) => { if (timer) e.preventDefault(); });
    on(btn, 'keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) start(); } });
    on(btn, 'keyup', stop);
  }

  /* Button that shows loading, then the real outcome. The width never changes. */
  async function busy(btn, promise, say) {
    if (btn.getAttribute('aria-busy') === 'true') return;
    clearTimeout(btn.__mkBusy);
    if (!btn.querySelector('.mk-status')) {
      const label = document.createElement('span');
      label.className = 'mk-label';
      label.append(...btn.childNodes);
      const status = document.createElement('span');
      status.className = 'mk-status';
      status.setAttribute('aria-hidden', 'true');
      status.innerHTML = '<svg class="mk-spin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" stroke-dasharray="34 60"/></svg>' +
        '<svg class="mk-check" viewBox="0 0 24 24"><path pathLength="1" d="M5 12.5l4.5 4.5L19 7.5"/></svg>' +
        '<svg class="mk-cross" viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>';
      btn.append(label, status);
      btn.classList.add('mk-busy');
    }
    btn.setAttribute('aria-busy', 'true');
    /* Fast answers skip the spinner, so it never flashes. */
    const spin = setTimeout(() => { btn.dataset.state = 'loading'; }, 150);
    let ok = true, value;
    try { value = await promise; } catch (err) { ok = false; value = err; }
    clearTimeout(spin);
    btn.dataset.state = ok ? 'done' : 'error';
    btn.removeAttribute('aria-busy');
    announce(ok ? (say && say.done) || 'Done' : (say && say.error) || 'Something went wrong');
    btn.__mkBusy = setTimeout(() => btn.removeAttribute('data-state'), 1400);
    if (!ok) throw value;
    return value;
  }

  let live;
  function announce(text) {
    if (!live) {
      live = document.createElement('div');
      live.setAttribute('role', 'status');
      live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
      document.body.append(live);
    }
    live.textContent = '';
    setTimeout(() => { live.textContent = text; }, 30);
  }

  function shake(el) {
    if (reduced()) return;
    el.animate([0, -6, 5, -3, 2, 0].map((x) => ({ transform: 'translateX(' + x + 'px)' })), { duration: 320, easing: 'ease-out' });
  }

  /* FLIP: change the list inside mutate(), everything still there glides to its new place. */
  function flip(box, mutate) {
    const kids = [...box.children];
    const before = new Map(kids.map((k) => [k, k.getBoundingClientRect()]));
    kids.forEach((k) => { if (k.__mkFlip) k.__mkFlip.cancel(); });
    mutate();
    if (reduced()) return;
    [...box.children].forEach((k) => {
      if (k.__mkGone) return;
      const a = before.get(k), b = k.getBoundingClientRect();
      if (!a) { k.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: OUT }); return; }
      const dx = a.left - b.left, dy = a.top - b.top;
      if (Math.abs(dx) < .5 && Math.abs(dy) < .5) return;
      k.__mkFlip = k.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 260, easing: OUT });
    });
  }

  /* Take one item out: it fades where it stands while the others close the gap. */
  function remove(el) {
    if (el.__mkGone) return Promise.resolve();
    const box = el.parentElement;
    if (reduced() || !box) { el.remove(); return Promise.resolve(); }
    if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
    const s = { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight };
    flip(box, () => {
      el.__mkGone = true;
      el.inert = true;
      Object.assign(el.style, { position: 'absolute', margin: 0, boxSizing: 'border-box' });
      Object.keys(s).forEach((k) => { el.style[k] = s[k] + 'px'; });
    });
    return el.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.96)' }], { duration: 160, easing: 'ease-out', fill: 'forwards' }).finished.then(() => el.remove(), () => el.remove());
  }

  /* toast('Saved') or toast('Deleted', { action: 'Undo', onAction: fn, ms: 5000 }) */
  let region;
  function toast(text, opts) {
    const o = Object.assign({ ms: 4000 }, opts);
    if (!region || !region.isConnected) {
      region = Object.assign(document.createElement('ol'), { className: 'mk-toasts' });
      region.setAttribute('aria-live', 'polite');
      region.setAttribute('aria-relevant', 'additions');
      document.body.append(region);
    }
    const li = Object.assign(document.createElement('li'), { className: 'mk-toast' });
    li.append(Object.assign(document.createElement('span'), { textContent: text }));
    let timer, started, left = o.ms, gone = false;
    const close = (how) => {
      if (gone) return;
      gone = true;
      clearTimeout(timer);
      li.setAttribute('data-out', how || '');
      setTimeout(() => flip(region, () => li.remove()), reduced() ? 0 : 180);
    };
    const run = () => { clearTimeout(timer); started = performance.now(); timer = setTimeout(close, left); };
    const pause = () => { clearTimeout(timer); left = Math.max(800, left - (performance.now() - started)); };
    if (o.action) {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: o.action });
      b.addEventListener('click', () => { if (o.onAction) o.onAction(); close(); });
      li.append(b);
    }
    li.addEventListener('pointerenter', pause);
    li.addEventListener('pointerleave', () => { if (!gone) run(); });
    li.addEventListener('focusin', pause);
    li.addEventListener('focusout', run);
    let x0 = null, t0 = 0, dx = 0;
    li.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; x0 = e.clientX; t0 = e.timeStamp; dx = 0; li.setPointerCapture(e.pointerId); li.classList.add('is-dragging'); });
    li.addEventListener('pointermove', (e) => { if (x0 === null) return; dx = e.clientX - x0; li.style.setProperty('--x', dx + 'px'); });
    const drop = (e) => {
      if (x0 === null) return;
      x0 = null;
      li.classList.remove('is-dragging');
      if (e.type === 'pointerup' && (Math.abs(dx) > 90 || Math.abs(dx) / Math.max(1, e.timeStamp - t0) > .3)) close('swipe');
      else li.style.setProperty('--x', '0px');
    };
    li.addEventListener('pointerup', drop);
    li.addEventListener('pointercancel', drop);
    flip(region, () => region.append(li));
    [...region.querySelectorAll('.mk-toast:not([data-out])')].slice(0, -3).forEach((old) => old.__mkClose && old.__mkClose());
    li.__mkClose = close;
    run();
    return close;
  }

  /* Change the page inside fn, matching elements morph (give them the same view-transition-name). */
  function view(fn) {
    if (!document.startViewTransition || reduced()) { fn(); return Promise.resolve(); }
    return document.startViewTransition(fn).finished;
  }

  function init(scope) {
    scope = scope || document;
    root.classList.add('mk-on');
    if (!done.has(ctl)) {
      done.add(ctl);
      on(window, 'scroll', () => { wake(); hideTip(); }, { passive: true });
      on(window, 'resize', wake);
      on(window, 'load', wake);
    }
    scroll(scope);
    ui(scope);
    root.dataset.mkReady = '';
  }

  function destroy() {
    ctl.abort();
    ctl = new AbortController();
    observers.forEach((o) => o.disconnect());
    observers = [];
    items = [];
    cancelAnimationFrame(frame);
    frame = 0;
    hideTip();
  }

  window.MotionKit = { init, destroy, onProgress, sequence, toast, busy, shake, flip, remove, view, announce };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init());
  else init();
})();
