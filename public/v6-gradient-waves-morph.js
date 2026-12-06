/* ieee-week runtime flags (shared by all parts) */
window.__v6Env = (function () {
  var mm = function (q) { try { return !!(window.matchMedia && window.matchMedia(q).matches); } catch (e) { return false; } };
  var KEY = 'ieeeWeekIntroSeen';
  return {
    reduced: mm('(prefers-reduced-motion: reduce)'),
    lowPower: mm('(pointer: coarse)') || window.innerWidth < 768,
    markIntroSeen: function () { try { sessionStorage.setItem(KEY, '1'); } catch (e) {} },
    shouldSkipIntro: function () {
      if (mm('(prefers-reduced-motion: reduce)')) return true;
      try {
        if (window.location.hash && window.location.hash.length > 1) return true;
        if (new URLSearchParams(window.location.search).get('skipintro') === '1') return true;
      } catch (e) {}
      try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return false; }
    }
  };
})();


// =========================================================================
// PART 1: EXACT ORIGINAL 3D CINEMATIC EXPERIENCE (SCENE 0 -> SCENE 4)
// =========================================================================
    (function () {
      'use strict';

      // ---------- MATH HELPERS ----------
      const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
      const lerp = (a, b, t) => a + (b - a) * t;
      const mapRange = (v, inMin, inMax, outMin, outMax) => {
        const t = clamp((v - inMin) / (inMax - inMin), 0, 1);
        return outMin + t * (outMax - outMin);
      };
      const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
      const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

      // ---------- SAFE MEDIA STORE (NO CIS ANYWHERE) ----------
      const MEDIA_STORE = {
        photos: {},
        logos: {},
        centerLogo: null,
        framing: {}
      };

      function defaultFraming(defaultBg) {
        return {
          zoom: 100,
          panX: 0,
          panY: 0,
          fit: 'contain',
          matBg: defaultBg || '#ffffff'
        };
      }

      function getFraming(key, fallbackBg) {
        if (!MEDIA_STORE.framing[key]) {
          MEDIA_STORE.framing[key] = defaultFraming(fallbackBg);
        }
        return MEDIA_STORE.framing[key];
      }

      function purgeLegacyKeys() {
        try {
          if (MEDIA_STORE.logos) {
            delete MEDIA_STORE.logos.cis;
            delete MEDIA_STORE.logos.CIS;
            delete MEDIA_STORE.logos.logo_7;
          }
          if (MEDIA_STORE.framing) {
            delete MEDIA_STORE.framing.cis;
            delete MEDIA_STORE.framing.CIS;
          }
        } catch (e) { }
      }

      // ---------- SAFE INDEXEDDB PERSISTENCE ----------
      const DB_NAME = 'bmsce_ieee_week_2026_v2';
      const STORE_NAME = 'assets';

      function openMediaDB() {
        return new Promise((resolve, reject) => {
          try {
            if (!window.indexedDB) return reject(new Error('No IndexedDB'));
            const req = window.indexedDB.open(DB_NAME, 1);
            req.onupgradeneeded = () => {
              if (!req.result.objectStoreNames.contains(STORE_NAME)) {
                req.result.createObjectStore(STORE_NAME);
              }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
          } catch (e) {
            reject(e);
          }
        });
      }

      async function saveMediaToDB() {
        purgeLegacyKeys();
        try {
          const db = await openMediaDB();
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(MEDIA_STORE, 'bundle');
        } catch (e) {
          // Graceful in-memory fallback when sandboxed
        }
      }

      async function loadMediaFromDB() {
        try {
          if (window.__EMBEDDED_MEDIA__) {
            Object.assign(MEDIA_STORE.photos, window.__EMBEDDED_MEDIA__.photos || {});
            Object.assign(MEDIA_STORE.logos, window.__EMBEDDED_MEDIA__.logos || {});
            Object.assign(MEDIA_STORE.framing, window.__EMBEDDED_MEDIA__.framing || {});
            MEDIA_STORE.centerLogo = window.__EMBEDDED_MEDIA__.centerLogo || null;
            purgeLegacyKeys();
            return true;
          }
        } catch (e) { }

        try {
          const db = await openMediaDB();
          return await new Promise((resolve) => {
            try {
              const tx = db.transaction(STORE_NAME, 'readonly');
              const req = tx.objectStore(STORE_NAME).get('bundle');
              req.onsuccess = () => {
                if (req.result) {
                  Object.assign(MEDIA_STORE.photos, req.result.photos || {});
                  Object.assign(MEDIA_STORE.logos, req.result.logos || {});
                  Object.assign(MEDIA_STORE.framing, req.result.framing || {});
                  MEDIA_STORE.centerLogo = req.result.centerLogo || null;
                  purgeLegacyKeys();
                  resolve(true);
                } else {
                  resolve(false);
                }
              };
              req.onerror = () => resolve(false);
            } catch (err) {
              resolve(false);
            }
          });
        } catch (e) {
          return false;
        }
      }

      async function clearMediaDB() {
        MEDIA_STORE.photos = {};
        MEDIA_STORE.logos = {};
        MEDIA_STORE.framing = {};
        MEDIA_STORE.centerLogo = null;
        window.__EMBEDDED_MEDIA__ = null;
        try {
          const db = await openMediaDB();
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).delete('bundle');
        } catch (e) { }
      }

      function buildImgStyle(key, fallbackBg) {
        const f = getFraming(key, fallbackBg);
        const scale = (Number(f.zoom || 100) / 100).toFixed(3);
        const px = Number(f.panX || 0);
        const py = Number(f.panY || 0);
        const fit = f.fit === 'cover' ? 'cover' : 'contain';
        return 'width:100%;height:100%;display:block;object-fit:' + fit + ';object-position:center center;transform:translate(' + px + '%,' + py + '%) scale(' + scale + ');';
      }

      function detectCornerBackground(dataUrl) {
        return new Promise((resolve) => {
          try {
            const img = new Image();
            img.onload = () => {
              try {
                const c = document.createElement('canvas');
                const w = Math.min(img.width || 64, 64);
                const h = Math.min(img.height || 64, 64);
                c.width = w;
                c.height = h;
                const ctx = c.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);
                const pts = [
                  ctx.getImageData(1, 1, 1, 1).data,
                  ctx.getImageData(Math.max(1, w - 2), 1, 1, 1).data,
                  ctx.getImageData(1, Math.max(1, h - 2), 1, 1).data,
                  ctx.getImageData(Math.max(1, w - 2), Math.max(1, h - 2), 1, 1).data
                ];
                if (pts.some((p) => p[3] < 200)) return resolve(null);
                const r = Math.round(pts.reduce((s, p) => s + p[0], 0) / 4);
                const g = Math.round(pts.reduce((s, p) => s + p[1], 0) / 4);
                const b = Math.round(pts.reduce((s, p) => s + p[2], 0) / 4);
                const toHex = (n) => n.toString(16).padStart(2, '0');
                resolve('#' + toHex(r) + toHex(g) + toHex(b));
              } catch (e) {
                resolve(null);
              }
            };
            img.onerror = () => resolve(null);
            img.src = dataUrl;
          } catch (e) {
            resolve(null);
          }
        });
      }

      // ---------- SCENE 0: 3D LAPTOP KEYBOARD INTRO ----------
      const KEYBOARD_ROWS = [
        ['ESC', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', 'BACK'],
        ['TAB', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']'],
        ['CAPS', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', 'ENT'],
        ['SHIFT', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'SHIFT'],
        ['CTRL', 'FN', 'ALT', 'SPACE', 'ALT', 'CTRL', '◀', '▲', '▶']
      ];

      const HOME_ROW_LOCK = [
        { col: 1, char: 'I' },
        { col: 2, char: 'E' },
        { col: 3, char: 'E' },
        { col: 4, char: 'E' },
        { col: 6, char: 'W' },
        { col: 7, char: 'E' },
        { col: 8, char: 'E' },
        { col: 9, char: 'K' }
      ];

      let homeRowEls = [];
      let allKeyEls = [];
      let introTimerIds = [];
      let introFinished = false;

      function buildLaptopKeyboard() {
        const ventContainer = document.getElementById('vent-slots-container');
        const well = document.getElementById('keyboard-well');
        if (!ventContainer || !well) return;

        ventContainer.innerHTML = '';
        for (let i = 0; i < 28; i++) {
          const slot = document.createElement('div');
          slot.className = 'vent-slot';
          ventContainer.appendChild(slot);
        }

        well.innerHTML = '';
        homeRowEls = [];
        allKeyEls = [];

        KEYBOARD_ROWS.forEach((row, rIdx) => {
          const rowEl = document.createElement('div');
          rowEl.className = 'kb-row';
          row.forEach((label) => {
            const keyEl = document.createElement('div');
            keyEl.className = 'keycap';
            keyEl.dataset.orig = label === 'SPACE' ? '' : label;
            if (label === 'SPACE') keyEl.style.flex = '4.5';
            else if (label === 'SHIFT' || label === 'BACK' || label === 'ENT') keyEl.style.flex = '1.8';
            else if (label === 'CAPS' || label === 'TAB') keyEl.style.flex = '1.4';
            keyEl.textContent = keyEl.dataset.orig;
            rowEl.appendChild(keyEl);
            allKeyEls.push(keyEl);
            if (rIdx === 2) homeRowEls.push(keyEl);
          });
          well.appendChild(rowEl);
        });
      }

      function clearIntroTimers() {
        introTimerIds.forEach((id) => clearTimeout(id));
        introTimerIds = [];
      }

      function finishIntroSequence(startCruise = true) {
        if (introFinished) return;
        introFinished = true;
        lastInputAt = performance.now();
        window.__v6Env.markIntroSeen();
        clearIntroTimers();

        const overlay = document.getElementById('intro-overlay');
        const bloom = document.getElementById('intro-bloom');
        const hud = document.getElementById('floating-hud');
        const rail = document.getElementById('chapter-rail');
        const cue = document.getElementById('scroll-cue');

        if (overlay) overlay.classList.add('zoom-out');
        if (bloom) bloom.style.opacity = '0.92';

        introTimerIds.push(setTimeout(() => {
          if (overlay) overlay.style.opacity = '0';
          if (bloom) bloom.style.opacity = '0';
          if (hud) hud.style.opacity = '1';
          if (rail) rail.style.opacity = '1';
          if (cue) cue.style.opacity = '1';
          if (startCruise && !modalOpen && targetProgress < 0.98) {
            autoCruiseActive = true;
            updateCruiseUI();
          }
        }, 280));

        introTimerIds.push(setTimeout(() => {
          if (overlay) overlay.style.display = 'none';
        }, 1080));
      }

      let cinematicPaused = false;
      let cinematicRafId = 0;
      window.__cinematicPause = function () {
        autoCruiseActive = false;
        cinematicPaused = true;
        if (cinematicRafId) {
          cancelAnimationFrame(cinematicRafId);
          cinematicRafId = 0;
        }
      };
      window.__cinematicReplay = function () {
        window.__v3TransitionStarted = false;
        targetProgress = 0;
        currentProgress = 0;
        cinematicPaused = false;
        lastFrameTime = 0;
        playIntroSequence();
        if (!cinematicRafId) cinematicRafId = requestAnimationFrame(animate);
      };
      // Re-enters the scroll scene without the keyboard boot; from here only the user's scrolling moves it.
      window.__cinematicReturn = function (startAt, cruise) {
        clearIntroTimers();
        introFinished = true;
        window.__v3TransitionStarted = false;
        autoCruiseActive = Boolean(cruise); // like the end of the intro: plays on until the first scroll/touch/key
        updateCruiseUI();
        const overlay = document.getElementById('intro-overlay');
        if (overlay) { overlay.style.display = 'none'; overlay.style.opacity = '0'; }
        ['floating-hud', 'chapter-rail', 'scroll-cue'].forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.style.opacity = '1';
        });
        lastInputAt = performance.now();
        // `startAt` 0 replays from the bushes rising; ~0.55 is the unfurled scroll just before the hand-off to the site.
        targetProgress = startAt || 0;
        currentProgress = startAt || 0;
        cinematicPaused = false;
        lastFrameTime = 0;
        if (!cinematicRafId) cinematicRafId = requestAnimationFrame(animate);
      };
      function playIntroSequence() {
        clearIntroTimers();
        introFinished = false;
        autoCruiseActive = false;
        updateCruiseUI();

        const overlay = document.getElementById('intro-overlay');
        const bloom = document.getElementById('intro-bloom');
        const hud = document.getElementById('floating-hud');
        const rail = document.getElementById('chapter-rail');
        const cue = document.getElementById('scroll-cue');
        const bar = document.getElementById('boot-bar');
        const pct = document.getElementById('boot-percent');
        const statusText = document.getElementById('boot-status-text');

        if (hud) hud.style.opacity = '0';
        if (rail) rail.style.opacity = '0';
        if (cue) cue.style.opacity = '0';

        if (overlay) {
          overlay.style.display = 'flex';
          overlay.style.opacity = '1';
          overlay.classList.remove('zoom-out');
        }
        if (bloom) bloom.style.opacity = '0';
        if (bar) bar.style.width = '0%';
        if (pct) pct.textContent = '0%';
        if (statusText) statusText.textContent = 'BOOTING IEEE WEEK 2026...';

        allKeyEls.forEach((k) => {
          k.classList.remove('shimmer', 'locked-word', 'pulse-hit');
          k.textContent = k.dataset.orig;
        });

        const startTime = performance.now();
        const duration = 5050;
        function updateProgress(now) {
          if (introFinished) return;
          const p = clamp((now - startTime) / duration, 0, 1);
          if (bar) bar.style.width = Math.round(p * 100) + '%';
          if (pct) pct.textContent = Math.round(p * 100) + '%';
          if (p < 1) requestAnimationFrame(updateProgress);
          else if (statusText) statusText.textContent = 'READY · LAUNCHING EXPERIENCE';
        }
        requestAnimationFrame(updateProgress);

        // Shimmer phase (~1.9s warm mechanical backlight sweep)
        for (let step = 0; step < 16; step++) {
          introTimerIds.push(setTimeout(() => {
            allKeyEls.forEach((k) => k.classList.remove('shimmer'));
            for (let j = 0; j < 8; j++) {
              const randKey = allKeyEls[Math.floor(Math.random() * allKeyEls.length)];
              if (randKey) randKey.classList.add('shimmer');
            }
          }, step * 115));
        }

        introTimerIds.push(setTimeout(() => {
          allKeyEls.forEach((k) => k.classList.remove('shimmer'));
        }, 1920));

        // Lock onto I E E E   W E E K deliberately key by key, then hold 1.35s before zoom-out
        HOME_ROW_LOCK.forEach((item, i) => {
          introTimerIds.push(setTimeout(() => {
            const el = homeRowEls[item.col];
            if (!el) return;
            el.textContent = item.char;
            el.classList.add('locked-word', 'pulse-hit');
            setTimeout(() => el.classList.remove('pulse-hit'), 190);
          }, 2050 + i * 295));
        });

        introTimerIds.push(setTimeout(() => {
          finishIntroSequence();
        }, 5500));
      }

      // ---------- SCENE 1: 12 MEMORY WALL PHOTOS ----------
      const MEMORY_SCENES = [
        { title: 'Breadboard Workshop', tag: 'HARDWARE', t: 2.0, crop: [0.015, 0.175, 0.185, 0.240], bg: 'linear-gradient(135deg,#2d221e,#523a2e)', svg: '<rect x="18" y="28" width="164" height="72" rx="6" fill="#0f4c3a" stroke="#f4c44e" stroke-width="2"/><path d="M35 48 H75 V68 H115 M55 82 H145 V55 H165" stroke="#4ade80" stroke-width="2.5" fill="none"/><circle cx="75" cy="68" r="5" fill="#f4c44e"/><circle cx="145" cy="55" r="5" fill="#f4c44e"/>' },
        { title: 'IEEE WEEK Stage Speaker', tag: 'KEYNOTE', t: 2.0, crop: [0.285, 0.165, 0.205, 0.250], bg: 'linear-gradient(135deg,#3b281e,#7c5840)', svg: '<rect x="30" y="14" width="140" height="58" rx="4" fill="#f8fafc"/><text x="100" y="45" text-anchor="middle" fill="#0f172a" font-family="serif" font-weight="bold" font-size="14">IEEE WEEK</text><circle cx="100" cy="74" r="9" fill="#1e293b"/>' },
        { title: 'Campus Pergola Students', tag: 'COMMUNITY', t: 2.0, crop: [0.555, 0.145, 0.210, 0.260], bg: 'linear-gradient(135deg,#1e3a5f,#60a5fa)', svg: '<rect x="0" y="72" width="200" height="48" fill="#d6d3d1"/><circle cx="65" cy="58" r="10" fill="#1e293b"/><circle cx="102" cy="54" r="11" fill="#0284c7"/><circle cx="138" cy="60" r="10" fill="#f59e0b"/>' },
        { title: 'Hardware & Reg Booth', tag: 'SHOWCASE', t: 2.0, crop: [0.825, 0.135, 0.165, 0.260], bg: 'linear-gradient(135deg,#431407,#9a3412)', svg: '<rect x="15" y="68" width="170" height="40" rx="4" fill="#78350f"/><rect x="35" y="48" width="42" height="24" rx="3" fill="#e2e8f0"/><circle cx="145" cy="44" r="11" fill="#fde68a"/>' },
        { title: 'Classroom Workshop Crowd', tag: 'WORKSHOP', t: 2.0, crop: [0.165, 0.565, 0.205, 0.260], bg: 'linear-gradient(135deg,#1e1b4b,#4c1d95)', svg: '<g fill="#fde68a"><circle cx="40" cy="45" r="7"/><circle cx="80" cy="45" r="7"/><circle cx="120" cy="45" r="7"/><circle cx="160" cy="45" r="7"/></g><rect x="15" y="74" width="170" height="28" rx="4" fill="#0f172a"/>' },
        { title: 'HACKTRAIL Podium Speaker', tag: 'HACKTRAIL', t: 2.0, crop: [0.435, 0.535, 0.205, 0.270], bg: 'linear-gradient(135deg,#0c4a6e,#38bdf8)', svg: '<rect x="20" y="16" width="160" height="64" rx="6" fill="rgba(255,255,255,0.16)"/><text x="100" y="50" text-anchor="middle" fill="#fff" font-family="sans-serif" font-weight="800" font-size="16">HACKTRAIL</text><circle cx="100" cy="78" r="11" fill="#0f172a"/>' },
        { title: 'Auditorium Group Photo', tag: 'BMSCE IEEE', t: 2.0, crop: [0.705, 0.515, 0.215, 0.270], bg: 'linear-gradient(135deg,#27272a,#52525b)', svg: '<rect x="25" y="18" width="150" height="24" rx="4" fill="#00629b"/><g fill="#fcd34d"><circle cx="45" cy="64" r="8"/><circle cx="80" cy="64" r="8"/><circle cx="115" cy="64" r="8"/><circle cx="150" cy="64" r="8"/></g>' },
        { title: 'Speaker Podium Talk', tag: 'TALK', t: 3.2, crop: [0.115, 0.155, 0.205, 0.250], bg: 'linear-gradient(135deg,#4a0b21,#831843)', svg: '<circle cx="100" cy="48" r="14" fill="#fde68a"/><path d="M74 96 C74 72 126 72 126 96" fill="#1e293b"/>' },
        { title: 'Campus Walkway Crowd', tag: 'CAMPUS', t: 3.2, crop: [0.395, 0.125, 0.235, 0.270], bg: 'linear-gradient(135deg,#14532d,#166534)', svg: '<circle cx="60" cy="54" r="10" fill="#fde68a"/><circle cx="100" cy="50" r="11" fill="#38bdf8"/><circle cx="140" cy="54" r="10" fill="#f4c44e"/>' },
        { title: 'Monitor CAD / Code Demo', tag: 'CODE LAB', t: 3.2, crop: [0.805, 0.495, 0.180, 0.270], bg: 'linear-gradient(135deg,#0f172a,#1e293b)', svg: '<rect x="24" y="22" width="152" height="64" rx="4" fill="#020617" stroke="#38bdf8" stroke-width="2"/><path d="M38 40 H120 M38 52 H150 M38 64 H95" stroke="#4ade80" stroke-width="3"/>' },
        { title: 'Showcase Booth Closeup', tag: 'EXPO', t: 3.2, crop: [0.615, 0.115, 0.245, 0.280], bg: 'linear-gradient(135deg,#713f12,#ca8a04)', svg: '<rect x="30" y="34" width="140" height="54" rx="6" fill="#451a03" stroke="#f4c44e" stroke-width="2"/><circle cx="100" cy="60" r="12" fill="#ffe28a"/>' },
        { title: 'Lecture Hall Students', tag: 'SEMINAR', t: 3.2, crop: [0.715, 0.835, 0.205, 0.155], bg: 'linear-gradient(135deg,#09203f,#1d4ed8)', svg: '<g fill="#38bdf8"><circle cx="45" cy="58" r="8"/><circle cx="85" cy="58" r="8"/><circle cx="125" cy="58" r="8"/><circle cx="165" cy="58" r="8"/></g>' }
      ];

      function buildMemoryWall() {
        const rows = [
          document.getElementById('memory-row-1'),
          document.getElementById('memory-row-2'),
          document.getElementById('memory-row-3')
        ];
        rows.forEach((r) => { if (r) r.innerHTML = ''; });

        for (let r = 0; r < 3; r++) {
          const rowEl = rows[r];
          if (!rowEl) continue;
          for (let c = 0; c < 4; c++) {
            const idx = r * 4 + c;
            const item = MEMORY_SCENES[idx];
            const realUrl = MEDIA_STORE.photos['photo_' + idx];

            const card = document.createElement('div');
            card.className = 'memory-card';
            card.innerHTML =
              '<div class="memory-card-inner" style="background:' + item.bg + '">' +
              (realUrl
                ? '<img src="' + realUrl + '" alt="' + item.title + '" class="w-full h-full object-cover block" />'
                : '<svg viewBox="0 0 200 120" class="w-full h-full block">' + item.svg + '</svg>' +
                '<div class="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[9px] font-hud font-bold tracking-wider text-amber-100/90 drop-shadow">' +
                '<span class="truncate">' + item.title + '</span>' +
                '<span class="px-1.5 py-0.5 rounded bg-black/45 text-[#ffe28a] shrink-0">' + item.tag + '</span>' +
                '</div>') +
              '</div>';
            rowEl.appendChild(card);
          }
        }
      }

      // ---------- SCENE 2: PROCEDURAL CIRCUIT-MANDALA & 13 CHAPTERS (NO CIS) ----------
      function buildCircuitMandala() {
        const svg = document.getElementById('circuit-mandala-svg');
        if (svg) {
          let html = '';
          // Outer golden circuit traces with terminal nodes
          const traceCount = 24;
          for (let i = 0; i < traceCount; i++) {
            const ang = (i * 360) / traceCount;
            const len = i % 2 === 0 ? 228 : 204;
            html +=
              '<g transform="rotate(' + ang + ')">' +
              '<path d="M0,-142 L0,-' + (len - 26) + ' L10,-' + (len - 14) + ' L10,-' + len + '" fill="none" stroke="#c48a1a" stroke-width="2.2" stroke-linecap="round"/>' +
              '<circle cx="10" cy="-' + len + '" r="4.5" fill="#f4c44e" stroke="#4a0b21" stroke-width="1.6"/>' +
              '</g>';
          }
          // Ornate deep maroon mandala ring
          html += '<circle cx="0" cy="0" r="144" fill="#4a0b21" stroke="#d49b27" stroke-width="4.5"/>';
          html += '<circle cx="0" cy="0" r="132" fill="none" stroke="#ffe28a" stroke-width="1.5" stroke-dasharray="5 5"/>';
          for (let p = 0; p < 16; p++) {
            const a = (p * 360) / 16;
            html +=
              '<g transform="rotate(' + a + ')">' +
              '<path d="M-12,-112 Q0,-136 12,-112 Q0,-102 -12,-112 Z" fill="#f4c44e" opacity="0.9"/>' +
              '<circle cx="0" cy="-118" r="3" fill="#4a0b21"/>' +
              '</g>';
          }
          html += '<circle cx="0" cy="0" r="102" fill="#f3ead8" stroke="#d49b27" stroke-width="3.5"/>';
          svg.innerHTML = html;
        }

        // Update Center BMSCE IEEE Medallion
        const badgeEl = document.getElementById('center-mandala-badge');
        const defEl = document.getElementById('center-badge-default');
        const wrapEl = document.getElementById('center-badge-real-wrap');
        const imgEl = document.getElementById('center-badge-real-img');
        if (badgeEl) {
          const cf = getFraming('center', '#fffdf7');
          badgeEl.style.background = cf.matBg || '#fffdf7';
        }
        if (MEDIA_STORE.centerLogo && imgEl && wrapEl && defEl) {
          imgEl.src = MEDIA_STORE.centerLogo;
          imgEl.setAttribute('style', buildImgStyle('center', '#fffdf7'));
          wrapEl.classList.remove('hidden');
          defEl.classList.add('hidden');
        } else if (wrapEl && defEl) {
          wrapEl.classList.add('hidden');
          defEl.classList.remove('hidden');
        }
      }

      // Exactly 13 Chapters (CIS completely removed)
      const SOCIETIES = [
        // Left Outer Column (3 tiles)
        { id: 'cs', col: 'left-outer-col', side: 'left', tilt: -3.5, cx: 0.090, cy: 0.190, cw: 0.105, ch: 0.180, name: 'IEEE Computer Society', short: 'IEEE CS', desc: 'Computing, AI & Software Engineering', bg: '#fffdf7', dark: false, icon: '<circle cx="20" cy="18" r="10" stroke="#EA580C" stroke-width="2.5" fill="none"/><rect x="15" y="13" width="10" height="10" fill="#EA580C"/>' },
        { id: 'comsoc', col: 'left-outer-col', side: 'left', tilt: 4.0, cx: 0.085, cy: 0.435, cw: 0.105, ch: 0.180, name: 'IEEE ComSoc', short: 'ComSoc', desc: 'Communications & Networking Systems', bg: '#ffffff', dark: false, icon: '<path d="M6 22 Q13 10 20 20 T34 18" stroke="#0284C7" stroke-width="3" fill="none"/><circle cx="20" cy="20" r="3" fill="#0284C7"/>' },
        { id: 'acm', col: 'left-outer-col', side: 'left', tilt: -4.0, cx: 0.090, cy: 0.680, cw: 0.105, ch: 0.180, name: 'BMSCE ACM / AI Club', short: 'ACM / AI', desc: 'Algorithms, Machine Learning & Systems', bg: '#0b1c3d', dark: true, icon: '<path d="M9 30V10L20 22L31 10V30" stroke="#f4c44e" stroke-width="3" fill="none" stroke-linejoin="round"/>' },

        // Left Inner Column (4 tiles)
        { id: 'codeio', col: 'left-inner-col', side: 'left', tilt: 4.0, cx: 0.250, cy: 0.140, cw: 0.105, ch: 0.180, name: 'CodeIO', short: 'CodeIO', desc: 'Competitive Coding & Open Source', bg: '#ffffff', dark: false, icon: '<polygon points="20,6 32,20 20,34 8,20" stroke="#18181B" stroke-width="2.8" fill="none"/><polygon points="20,12 26,20 20,28 14,20" fill="#18181B"/>' },
        { id: 'pels', col: 'left-inner-col', side: 'left', tilt: -3.5, cx: 0.242, cy: 0.400, cw: 0.105, ch: 0.180, name: 'BMSCE IEEE PELS & IES', short: 'PELS & IES', desc: 'Power Electronics & Industrial Tech', bg: '#ffffff', dark: false, icon: '<path d="M22 6L10 22H20L18 34L30 18H20L22 6Z" fill="#047857"/>' },
        { id: 'ssit', col: 'left-inner-col', side: 'left', tilt: 3.5, cx: 0.246, cy: 0.650, cw: 0.105, ch: 0.180, name: 'IEEE SSIT', short: 'IEEE SSIT', desc: 'Social Implications of Technology', bg: '#18181b', dark: true, icon: '<circle cx="20" cy="20" r="10" stroke="#fff" stroke-width="2" fill="none"/><path d="M10 20H30M20 10V30" stroke="#f4c44e" stroke-width="1.8"/>' },
        { id: 'rotaract', col: 'left-inner-col', side: 'left', tilt: -2.5, cx: 0.236, cy: 0.885, cw: 0.105, ch: 0.180, name: 'Rotaract Club of BMSCE', short: 'Rotaract', desc: 'Leadership & Community Service', bg: '#09090b', dark: true, icon: '<circle cx="20" cy="20" r="9" stroke="#E11D48" stroke-width="3" stroke-dasharray="4 3" fill="none"/><circle cx="20" cy="20" r="3" fill="#fff"/>' },

        // Right Inner Column (3 tiles — CIS removed, vertically centered evenly)
        { id: 'pes', col: 'right-inner-col', side: 'right', tilt: 2.5, cx: 0.758, cy: 0.390, cw: 0.105, ch: 0.180, name: 'BMSCE IEEE PES & Sensors Council', short: 'PES Council', desc: 'Power, Energy & Smart Sensors', bg: '#4a0b21', dark: true, icon: '<circle cx="20" cy="16" r="7" stroke="#ffe28a" stroke-width="2.2" fill="none"/><path d="M16 26H24M18 30H22" stroke="#ffe28a" stroke-width="2.2" stroke-linecap="round"/>' },
        { id: 'pentagram', col: 'right-inner-col', side: 'right', tilt: -3.5, cx: 0.753, cy: 0.648, cw: 0.105, ch: 0.180, name: 'Pentagram', short: 'Pentagram', desc: 'Mathematics & Analytical Society', bg: '#ffffff', dark: false, icon: '<polygon points="20,6 24,16 34,16 26,22 29,32 20,26 11,32 14,22 6,16 16,16" stroke="#1C1917" stroke-width="2" fill="none"/>' },
        { id: 'wie', col: 'right-inner-col', side: 'right', tilt: 2.5, cx: 0.764, cy: 0.885, cw: 0.105, ch: 0.180, name: 'BMSCE IEEE WIE', short: 'IEEE WIE', desc: 'Women in Engineering Affinity Group', bg: '#4a0b21', dark: true, icon: '<circle cx="20" cy="15" r="7" stroke="#F0ABFC" stroke-width="2.4" fill="none"/><path d="M20 22V33M15 28H25" stroke="#F0ABFC" stroke-width="2.4" stroke-linecap="round"/>' },

        // Right Outer Column (3 tiles)
        { id: 'embs', col: 'right-outer-col', side: 'right', tilt: 3.5, cx: 0.910, cy: 0.195, cw: 0.105, ch: 0.180, name: 'BMSCE IEEE EMBS', short: 'IEEE EMBS', desc: 'Engineering in Medicine & Biology', bg: '#ffffff', dark: false, icon: '<path d="M6 20H13L16 11L22 29L26 20H34" stroke="#1D4ED8" stroke-width="2.6" fill="none" stroke-linecap="round"/>' },
        { id: 'ras', col: 'right-outer-col', side: 'right', tilt: -4.0, cx: 0.916, cy: 0.445, cw: 0.105, ch: 0.180, name: 'BMSCE IEEE RAS', short: 'IEEE RAS', desc: 'Robotics & Automation Society', bg: '#ffffff', dark: false, icon: '<circle cx="20" cy="20" r="10" stroke="#18181B" stroke-width="2.4" fill="none"/><circle cx="20" cy="20" r="4" fill="#EA580C"/>' },
        { id: 'protocol', col: 'right-outer-col', side: 'right', tilt: 4.0, cx: 0.912, cy: 0.695, cw: 0.105, ch: 0.180, name: 'Protocol', short: 'Protocol', desc: 'BMSCE CSE Technical Club', bg: '#4a0b21', dark: true, icon: '<path d="M13 13L7 20L13 27M27 13L33 20L27 27M22 10L18 30" stroke="#ffe28a" stroke-width="2.4" fill="none" stroke-linecap="round"/>' }
      ];

      let societyTileEls = [];

      function buildSocietyTiles() {
        ['left-outer-col', 'left-inner-col', 'right-inner-col', 'right-outer-col'].forEach((id) => {
          const col = document.getElementById(id);
          if (col) col.innerHTML = '';
        });
        societyTileEls = [];

        const tooltip = document.getElementById('society-tooltip');
        const tName = document.getElementById('tooltip-name');
        const tDesc = document.getElementById('tooltip-desc');

        SOCIETIES.forEach((item, idx) => {
          const tile = document.createElement('div');
          tile.className = 'society-tile';
          tile.dataset.side = item.side;
          tile.dataset.idx = String(idx);
          tile.dataset.tilt = String(item.tilt);

          const realUrl = MEDIA_STORE.logos[item.id];
          const f = getFraming(item.id, item.bg);
          const matBg = f.matBg || item.bg;
          const textColor = item.dark ? '#fff8e7' : '#1c1917';

          tile.innerHTML =
            '<span class="rivet tl"></span><span class="rivet tr"></span>' +
            '<span class="rivet bl"></span><span class="rivet br"></span>' +
            '<div class="tile-mat" style="background:' + matBg + ';color:' + textColor + ';">' +
            (realUrl
              ? '<div class="tile-mat-img-wrap"><img src="' + realUrl + '" alt="' + item.name + '" class="tile-logo-img" style="' + buildImgStyle(item.id, item.bg) + '" /></div>'
              : '<div class="flex flex-col items-center justify-center w-full h-full text-center">' +
              '<svg viewBox="0 0 40 40" class="w-7 h-7 sm:w-9 sm:h-9 mb-0.5">' + item.icon + '</svg>' +
              '<div class="font-hud text-[8px] sm:text-[9.5px] font-bold leading-tight tracking-tight">' + item.short + '</div>' +
              '</div>') +
            '</div>';

          tile.addEventListener('mouseenter', () => {
            if (tName) tName.textContent = item.name;
            if (tDesc) tDesc.textContent = item.desc;
            if (tooltip) tooltip.style.opacity = '1';
          });
          tile.addEventListener('mouseleave', () => {
            if (tooltip) tooltip.style.opacity = '0';
          });

          const colEl = document.getElementById(item.col);
          if (colEl) colEl.appendChild(tile);
          societyTileEls.push(tile);
        });
      }

      // ---------- SCENE 3: GPU-ACCELERATED 5-LAYER EMERALD BUSHES & GOLDEN CLOUDS ----------
      const WAVE_CONFIGS = [
        { fill: '#073b27', stroke: '#d49b27', cloudFill: '#d49b27', yBase: 140, mobCount: 5, deskCount: 10, mobClouds: 3, deskClouds: 6 },
        { fill: '#0b5d3b', stroke: '#f4c44e', cloudFill: '#f4c44e', yBase: 185, mobCount: 4, deskCount: 9, mobClouds: 3, deskClouds: 6 },
        { fill: '#0e6b45', stroke: '#ffe28a', cloudFill: '#ffe28a', yBase: 230, mobCount: 5, deskCount: 11, mobClouds: 3, deskClouds: 6 },
        { fill: '#094e32', stroke: '#f4c44e', cloudFill: '#f4c44e', yBase: 280, mobCount: 4, deskCount: 8, mobClouds: 3, deskClouds: 6 },
        { fill: '#073b27', stroke: '#ffe28a', cloudFill: '#ffe28a', yBase: 335, mobCount: 5, deskCount: 10, mobClouds: 3, deskClouds: 6 }
      ];
      const BUSH_SPRITE_SIZE = 220;
      const BUSH_SPRITE_HALF = BUSH_SPRITE_SIZE * 0.5;
      const BUSH_SPRITE_R = 96;
      const CLOUD_SPRITE_W = 200;
      const CLOUD_SPRITE_H = 104;
      const CLOUD_ANCHOR_X = 94;
      const CLOUD_ANCHOR_Y = 58;

      const waveCanvas = document.getElementById('wave-canvas');
      const waveCtx = waveCanvas ? waveCanvas.getContext('2d', { alpha: true }) : null;
      let waveDpr = 1;
      let waveClouds = [];
      let waveBushes = [];
      let waveBushesByLayer = [[], [], [], [], []];
      let waveCloudsByLayer = [[], [], [], [], []];
      let bushSprites = [];
      let bushGlowSprites = [];
      let cloudSprites = [];
      let cloudGlowSprites = [];
      let waveViewBoxW = 1440;
      let waveIsMobile = window.innerWidth < 768;
      let scrollMaxW = 640;
      const waveLayerMeta = [
        { currentY: 82, swayX: 0 },
        { currentY: 85, swayX: 0 },
        { currentY: 88, swayX: 0 },
        { currentY: 91, swayX: 0 },
        { currentY: 94, swayX: 0 }
      ];

      const topCloudStates = {
        left: { dx: 0, dy: 0, vx: 0, vy: 0, rot: 0, glow: 0, phase: 0.4, lastTransform: '', lastGlow: '' },
        right: { dx: 0, dy: 0, vx: 0, vy: 0, rot: 0, glow: 0, phase: 2.3, lastTransform: '', lastGlow: '' }
      };

      function getWaveLayerGeometry(w, h) {
        const layerHFactor = waveIsMobile ? 0.76 : 1.25;
        return {
          vbW: waveViewBoxW,
          layerH: h * layerHFactor,
          containerW: w + 136,
          baseLeftPx: -68,
          baseTopPx: 28 + (1 - layerHFactor) * h
        };
      }

      function createOffscreenSprite(w, h, dpr, paintFn) {
        const c = document.createElement('canvas');
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.scale(dpr, dpr);
          paintFn(ctx);
        }
        return c;
      }

      function traceWaveCloudPath(ctx) {
        ctx.beginPath();
        ctx.moveTo(-55, 18);
        ctx.bezierCurveTo(-70, 18, -72, -4, -52, -8);
        ctx.bezierCurveTo(-48, -28, -22, -36, -4, -22);
        ctx.bezierCurveTo(10, -42, 46, -40, 58, -18);
        ctx.bezierCurveTo(76, -22, 92, -2, 80, 16);
        ctx.bezierCurveTo(64, 24, -30, 24, -55, 18);
        ctx.closePath();
      }

      function buildWaveSprites() {
        const sDpr = Math.min(window.devicePixelRatio || 1, 1.5);
        bushSprites = WAVE_CONFIGS.map((cfg) => createOffscreenSprite(BUSH_SPRITE_SIZE, BUSH_SPRITE_SIZE, sDpr, (ctx) => {
          ctx.translate(BUSH_SPRITE_HALF, BUSH_SPRITE_HALF);
          ctx.beginPath();
          ctx.arc(0, 0, BUSH_SPRITE_R, 0, Math.PI * 2);
          ctx.fillStyle = cfg.fill;
          ctx.fill();
          ctx.strokeStyle = cfg.stroke;
          ctx.lineWidth = 4.6;
          ctx.stroke();

          ctx.globalAlpha = 0.55;
          ctx.beginPath();
          ctx.arc(0, 0, BUSH_SPRITE_R * 0.78, 0, Math.PI * 2);
          ctx.lineWidth = 1.9;
          ctx.stroke();

          ctx.globalAlpha = 0.4;
          ctx.beginPath();
          ctx.arc(0, 0, BUSH_SPRITE_R * 0.56, 0, Math.PI * 2);
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }));

        bushGlowSprites = WAVE_CONFIGS.map((cfg) => createOffscreenSprite(BUSH_SPRITE_SIZE, BUSH_SPRITE_SIZE, sDpr, (ctx) => {
          ctx.translate(BUSH_SPRITE_HALF, BUSH_SPRITE_HALF);
          ctx.beginPath();
          ctx.arc(0, 0, BUSH_SPRITE_R, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 232, 160, 0.22)';
          ctx.fill();
          ctx.strokeStyle = '#fff5c8';
          ctx.lineWidth = 5.4;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, BUSH_SPRITE_R * 0.78, 0, Math.PI * 2);
          ctx.strokeStyle = cfg.stroke;
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }));

        cloudSprites = WAVE_CONFIGS.map((cfg) => createOffscreenSprite(CLOUD_SPRITE_W, CLOUD_SPRITE_H, sDpr, (ctx) => {
          ctx.translate(CLOUD_ANCHOR_X, CLOUD_ANCHOR_Y);
          traceWaveCloudPath(ctx);
          ctx.fillStyle = cfg.cloudFill;
          ctx.fill();
          ctx.strokeStyle = '#3d1a08';
          ctx.lineWidth = 3.2;
          ctx.lineJoin = 'round';
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(-32, 6);
          ctx.bezierCurveTo(-18, -6, 4, -4, 14, 6);
          ctx.moveTo(24, -2);
          ctx.bezierCurveTo(36, -12, 52, -10, 60, 0);
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.stroke();
        }));

        cloudGlowSprites = WAVE_CONFIGS.map(() => createOffscreenSprite(CLOUD_SPRITE_W, CLOUD_SPRITE_H, sDpr, (ctx) => {
          ctx.translate(CLOUD_ANCHOR_X, CLOUD_ANCHOR_Y);
          traceWaveCloudPath(ctx);
          ctx.fillStyle = 'rgba(255, 250, 224, 0.45)';
          ctx.fill();
          ctx.strokeStyle = '#fff7d1';
          ctx.lineWidth = 4.2;
          ctx.lineJoin = 'round';
          ctx.stroke();
        }));
      }

      function buildWaveLayers() {
        waveIsMobile = window.innerWidth < 768;
        waveViewBoxW = waveIsMobile ? 640 : 1440;
        const vbW = waveViewBoxW;
        const halfVb = vbW * 0.5;
        const valleyOffset = (x) => {
          const edgeDist = clamp(Math.abs(x - halfVb) / halfVb, 0, 1);
          return (1 - Math.pow(edgeDist, 1.65)) * 96;
        };

        waveClouds = [];
        waveBushes = [];
        waveBushesByLayer = [[], [], [], [], []];
        waveCloudsByLayer = [[], [], [], [], []];

        WAVE_CONFIGS.forEach((cfg, layerIdx) => {
          const count = waveIsMobile ? cfg.mobCount : cfg.deskCount;
          const cloudCount = waveIsMobile ? cfg.mobClouds : cfg.deskClouds;
          const step = vbW / count;

          for (let i = -2, idx = 0; i <= count + 2; i++, idx++) {
            const cx = i * step + (layerIdx % 2 === 0 ? 0 : step * 0.45);
            const cy = cfg.yBase + valleyOffset(cx) + Math.sin(i * 1.4 + layerIdx) * 18;
            const r = step * 0.62;
            const bushY = cy + r * 0.55;
            const bush = {
              layerIdx,
              baseCx: cx,
              baseCy: bushY,
              r,
              phase: idx * 0.73 + layerIdx * 1.15,
              dx: 0,
              dy: 0,
              vx: 0,
              vy: 0,
              rot: 0,
              sx: 1,
              sy: 1,
              glow: 0
            };
            waveBushes.push(bush);
            waveBushesByLayer[layerIdx].push(bush);
          }

          const cloudSpan = (vbW - 140) / Math.max(1, cloudCount - 1);
          for (let c = 0; c < cloudCount; c++) {
            const cx = 70 + c * cloudSpan + (layerIdx % 2 === 0 ? 14 : -18);
            const cy = cfg.yBase + valleyOffset(cx) + 32 + (c % 2 === 0 ? -12 : 16);
            const scale = (waveIsMobile ? 0.68 : 0.82) + layerIdx * 0.05;
            const cloud = {
              layerIdx,
              baseCx: cx,
              baseCy: cy,
              scale,
              phase: c * 1.1 + layerIdx * 0.85,
              dx: 0,
              dy: 0,
              vx: 0,
              vy: 0,
              rot: 0,
              glow: 0
            };
            waveClouds.push(cloud);
            waveCloudsByLayer[layerIdx].push(cloud);
          }
        });

        buildWaveSprites();
      }

      // ---------- CACHED DOM REFERENCES (ZERO PER-FRAME QUERY THRASH) ----------
      const DOM = {};
      const sceneStateCache = {
        pctStr: '',
        activeChapter: -1,
        cueOpacity: '',
        openOpacity: '',
        openVis: '',
        openTransform: '',
        cloudsOpacity: '',
        s4Opacity: '',
        s4Vis: '',
        s4Clip: '',
        s4RollerL: '',
        s4RollerR: '',
        s4Shadow: '',
        s4Orns: '',
        s4SheenOpacity: '',
        s4SheenTransform: '',
        s4TitleOpacity: '',
        s4TitleTransform: '',
        s4AsmTransform: '',
        s5Opacity: '',
        s5Vis: '',
        s5Transform: '',
        rigTransform: ''
      };

      function updateScrollGeometry() {
        scrollMaxW = Math.min(window.innerWidth * (waveIsMobile ? 0.76 : 0.72), 640);
        const wStr = scrollMaxW.toFixed(1) + 'px';
        if (DOM.scrollCanvas) DOM.scrollCanvas.style.width = wStr;
        if (DOM.scrollParch) DOM.scrollParch.style.width = wStr;
      }

      function cacheDOMRefs() {
        DOM.cameraRig = document.getElementById('camera-rig');
        DOM.railFill = document.getElementById('rail-progress-fill');
        DOM.railFillMob = document.getElementById('rail-progress-fill-mobile');
        DOM.chapterDots = Array.from(document.querySelectorAll('.chapter-dot'));
        DOM.scrollCue = document.getElementById('scroll-cue');
        DOM.sOpen = document.getElementById('scene-opening');
        DOM.openingContent = document.getElementById('opening-content');
        DOM.royalBg = document.getElementById('royal-backdrop');
        DOM.cloudLeftWrap = document.getElementById('cloud-top-left-wrap');
        DOM.cloudLeft = document.getElementById('cloud-top-left');
        DOM.cloudLeftGlow = document.getElementById('cloud-top-left-glow');
        DOM.cloudRightWrap = document.getElementById('cloud-top-right-wrap');
        DOM.cloudRight = document.getElementById('cloud-top-right');
        DOM.cloudRightGlow = document.getElementById('cloud-top-right-glow');
        DOM.s4 = document.getElementById('scene-4');
        DOM.scrollAsm = document.getElementById('scroll-assembly');
        DOM.scrollAmbientShadow = document.getElementById('scroll-ambient-shadow');
        DOM.scrollParch = document.getElementById('scroll-parchment');
        DOM.scrollCanvas = document.getElementById('scroll-canvas');
        DOM.scrollRollerL = document.getElementById('scroll-roller-left');
        DOM.scrollRollerR = document.getElementById('scroll-roller-right');
        DOM.scrollOrns = document.getElementById('scroll-ornaments');
        DOM.scrollSheen = document.getElementById('scroll-sheen');
        DOM.scrollTitleBlock = document.getElementById('scroll-title-block');
        DOM.s5 = document.getElementById('scene-5');
        DOM.finaleContent = document.getElementById('finale-content');
        if (DOM.royalBg) {
          DOM.royalBg.style.opacity = '1';
          DOM.royalBg.style.visibility = 'visible';
        }
        updateScrollGeometry();
      }

      function updateInteractiveWaves(time, dt) {
        const w = Math.max(1, window.innerWidth);
        const h = Math.max(1, window.innerHeight);
        const t = time * 0.001;

        // Top floating outline clouds — gentle JS breeze + SVG stroke glow (zero CSS filter!)
        const topSpecs = [
          { key: 'left', wrap: DOM.cloudLeftWrap, glowEl: DOM.cloudLeftGlow, ax: w * 0.14, ay: h * 0.15, dir: 1 },
          { key: 'right', wrap: DOM.cloudRightWrap, glowEl: DOM.cloudRightGlow, ax: w * 0.86, ay: h * 0.17, dir: -1 }
        ];
        for (let idx = 0; idx < topSpecs.length; idx++) {
          const spec = topSpecs[idx];
          if (!spec.wrap) continue;
          const st = topCloudStates[spec.key];
          let tx = mouseCurrentX * 18 + Math.sin(t * 0.85 + st.phase) * 6 * spec.dir;
          let ty = mouseCurrentY * 13 + Math.cos(t * 0.7 + st.phase) * 4.5;
          let tGlow = 0;

          if (pointerActive) {
            const dx = spec.ax + st.dx - pointerX;
            const dy = spec.ay + st.dy - pointerY;
            const dist = Math.hypot(dx, dy);
            const radius = waveIsMobile ? 190 : 290;
            if (dist < radius && dist > 0.1) {
              const f = Math.pow(1 - dist / radius, 1.35);
              tx += (dx / dist) * f * 48 + clamp(pointerVX * 0.04, -26, 26) * f;
              ty += (dy / dist) * f * 32 + clamp(pointerVY * 0.03, -18, 18) * f;
              tGlow = f;
            }
          }

          st.vx += ((tx - st.dx) * 24 - st.vx * 5.2) * dt;
          st.vy += ((ty - st.dy) * 24 - st.vy * 5.2) * dt;
          st.dx += st.vx * dt;
          st.dy += st.vy * dt;
          st.rot = lerp(st.rot, clamp(st.vx * 0.075, -10, 10), 1 - Math.exp(-8 * dt));
          st.glow = lerp(st.glow, tGlow, 1 - Math.exp(-8 * dt));

          const tr = 'translate3d(' + st.dx.toFixed(1) + 'px, ' + st.dy.toFixed(1) + 'px, 0) rotate(' + st.rot.toFixed(2) + 'deg)';
          if (tr !== st.lastTransform) {
            spec.wrap.style.transform = tr;
            st.lastTransform = tr;
          }
          if (spec.glowEl) {
            const gOp = st.glow > 0.03 ? (st.glow * 0.55).toFixed(2) : '0';
            if (gOp !== st.lastGlow) {
              spec.glowEl.setAttribute('opacity', gOp);
              st.lastGlow = gOp;
            }
          }
        }

        if (!waveCtx || !waveCanvas) return;

        const geom = getWaveLayerGeometry(w, h);
        const scaleX = geom.containerW / geom.vbW;
        const scaleY = geom.layerH / 720;
        const halfVb = geom.vbW * 0.5;
        const bushRadius = waveIsMobile ? 165 : 245;
        const cloudRadius = waveIsMobile ? 160 : 240;
        const dampAlpha = 1 - Math.exp(-10 * dt);
        const cloudDampAlpha = 1 - Math.exp(-9 * dt);
        const glowAlpha = 1 - Math.exp(-9 * dt);

        waveCtx.setTransform(waveDpr, 0, 0, waveDpr, 0, 0);
        waveCtx.clearRect(0, 0, w + 48, h + 48);

        for (let layerIdx = 0; layerIdx < WAVE_CONFIGS.length; layerIdx++) {
          const cfg = WAVE_CONFIGS[layerIdx];
          const meta = waveLayerMeta[layerIdx];
          const layerLeftPx = geom.baseLeftPx + meta.swayX;
          const layerTopPx = geom.baseTopPx + meta.currentY * 0.01 * h;

          waveCtx.setTransform(waveDpr, 0, 0, waveDpr, waveDpr * 24, waveDpr * 24);
          // Curved emerald U-valley backing fill
          const yEdge = layerTopPx + (cfg.yBase + 115) * scaleY;
          const yMid = layerTopPx + (cfg.yBase + 165) * scaleY;
          if (yEdge < h + 60 || yMid < h + 60) {
            const xL = layerLeftPx - 180 * scaleX;
            const xMid = layerLeftPx + halfVb * scaleX;
            const xR = layerLeftPx + (geom.vbW + 180) * scaleX;
            waveCtx.fillStyle = cfg.fill;
            waveCtx.beginPath();
            waveCtx.moveTo(xL, h + 96);
            waveCtx.lineTo(xL, yEdge);
            waveCtx.quadraticCurveTo(xMid, yMid, xR, yEdge);
            waveCtx.lineTo(xR, h + 96);
            waveCtx.closePath();
            waveCtx.fill();
          }

          // Interactive green oval bushes
          const bushes = waveBushesByLayer[layerIdx];
          const bSprite = bushSprites[layerIdx];
          const bGlowSprite = bushGlowSprites[layerIdx];
          const depthFactor = 0.78 + layerIdx * 0.14;

          for (let i = 0; i < bushes.length; i++) {
            const b = bushes[i];
            const baseScreenX = layerLeftPx + b.baseCx * scaleX;
            const hitScreenY = layerTopPx + (b.baseCy - b.r * 0.42) * scaleY;

            const idleBob = Math.sin(t * 1.15 + b.phase) * 2.2;
            const idleRot = Math.cos(t * 0.9 + b.phase) * 0.65;
            let tx = 0;
            let ty = idleBob;
            let tRot = idleRot;
            let tSx = 1;
            let tSy = 1;
            let tGlow = 0;

            if (pointerActive) {
              const dx = baseScreenX - pointerX;
              const dy = hitScreenY - pointerY;
              const dist = Math.hypot(dx, dy);
              if (dist < bushRadius && dist > 0.1) {
                const f = Math.pow(1 - dist / bushRadius, 1.32);
                tx += (dx / dist) * f * 38 * depthFactor + clamp(pointerVX * 0.032, -22, 22) * f;
                ty += f * 20 * depthFactor + (dy / dist) * f * 12;
                tRot += clamp((dx / bushRadius) * f * 14 + clamp(pointerVX * 0.012, -8, 8) * f, -14, 14);
                tSx = 1 + f * 0.075;
                tSy = 1 - f * 0.085;
                tGlow = f;
              }
            }

            b.vx += ((tx - b.dx) * 36 - b.vx * 5.2) * dt;
            b.vy += ((ty - b.dy) * 36 - b.vy * 5.2) * dt;
            b.dx += b.vx * dt;
            b.dy += b.vy * dt;
            b.rot = lerp(b.rot, tRot, dampAlpha);
            b.sx = lerp(b.sx, tSx, dampAlpha);
            b.sy = lerp(b.sy, tSy, dampAlpha);
            b.glow = lerp(b.glow, tGlow, glowAlpha);

            const drawX = layerLeftPx + (b.baseCx + b.dx) * scaleX;
            const drawY = layerTopPx + (b.baseCy + b.dy) * scaleY;
            const rx = b.r * scaleX;
            const ry = b.r * scaleY;
            if (drawY - ry * 1.15 > h + 20 || drawX + rx < -40 || drawX - rx > w + 40) continue;

            const sxFit = (rx * b.sx) / BUSH_SPRITE_R;
            const syFit = (ry * b.sy) / BUSH_SPRITE_R;
            const cxDraw = drawX + 24;
            const cyDraw = drawY + 24;
            if (Math.abs(b.rot) > 0.03) {
              const rad = b.rot * 0.0174533;
              const cosR = Math.cos(rad);
              const sinR = Math.sin(rad);
              waveCtx.setTransform(
                waveDpr * cosR * sxFit,
                waveDpr * sinR * sxFit,
                -waveDpr * sinR * syFit,
                waveDpr * cosR * syFit,
                waveDpr * cxDraw,
                waveDpr * cyDraw
              );
            } else {
              waveCtx.setTransform(waveDpr * sxFit, 0, 0, waveDpr * syFit, waveDpr * cxDraw, waveDpr * cyDraw);
            }
            waveCtx.drawImage(bSprite, -BUSH_SPRITE_HALF, -BUSH_SPRITE_HALF, BUSH_SPRITE_SIZE, BUSH_SPRITE_SIZE);
            if (b.glow > 0.04 && bGlowSprite) {
              waveCtx.globalAlpha = b.glow * 0.72;
              waveCtx.drawImage(bGlowSprite, -BUSH_SPRITE_HALF, -BUSH_SPRITE_HALF, BUSH_SPRITE_SIZE, BUSH_SPRITE_SIZE);
              waveCtx.globalAlpha = 1;
            }
          }

          // Foreground golden wave clouds
          const clouds = waveCloudsByLayer[layerIdx];
          const cSprite = cloudSprites[layerIdx];
          const cGlowSprite = cloudGlowSprites[layerIdx];

          for (let i = 0; i < clouds.length; i++) {
            const c = clouds[i];
            const baseScreenX = layerLeftPx + c.baseCx * scaleX;
            const baseScreenY = layerTopPx + c.baseCy * scaleY;

            let tx = Math.sin(t * 0.85 + c.phase) * 3.5;
            let ty = Math.cos(t * 1.1 + c.phase) * 2.5;
            let tRot = Math.sin(t * 0.7 + c.phase) * 1.2;
            let tGlow = 0;

            if (pointerActive) {
              const dx = baseScreenX - pointerX;
              const dy = baseScreenY - pointerY;
              const dist = Math.hypot(dx, dy);
              if (dist < cloudRadius && dist > 0.1) {
                const f = Math.pow(1 - dist / cloudRadius, 1.35);
                tx += (dx / dist) * f * 66 + clamp(pointerVX * 0.045, -30, 30) * f;
                ty += (dy / dist) * f * 38 - f * 24;
                tRot += clamp((dx / cloudRadius) * f * 16 + clamp(pointerVX * 0.014, -9, 9) * f, -16, 16);
                tGlow = f;
              }
            }

            c.vx += ((tx - c.dx) * 30 - c.vx * 4.8) * dt;
            c.vy += ((ty - c.dy) * 30 - c.vy * 4.8) * dt;
            c.dx += c.vx * dt;
            c.dy += c.vy * dt;
            c.rot = lerp(c.rot, tRot, cloudDampAlpha);
            c.glow = lerp(c.glow, tGlow, glowAlpha);

            const drawX = layerLeftPx + (c.baseCx + c.dx) * scaleX;
            const drawY = layerTopPx + (c.baseCy + c.dy) * scaleY;
            const cw = 90 * c.scale * scaleX;
            const ch = 48 * c.scale * scaleY;
            if (drawY - ch > h + 20 || drawX + cw < -40 || drawX - cw > w + 40) continue;

            const cxFit = c.scale * scaleX;
            const cyFit = c.scale * scaleY;
            const ccxDraw = drawX + 24;
            const ccyDraw = drawY + 24;
            if (Math.abs(c.rot) > 0.03) {
              const rad = c.rot * 0.0174533;
              const cosR = Math.cos(rad);
              const sinR = Math.sin(rad);
              waveCtx.setTransform(
                waveDpr * cosR * cxFit,
                waveDpr * sinR * cxFit,
                -waveDpr * sinR * cyFit,
                waveDpr * cosR * cyFit,
                waveDpr * ccxDraw,
                waveDpr * ccyDraw
              );
            } else {
              waveCtx.setTransform(waveDpr * cxFit, 0, 0, waveDpr * cyFit, waveDpr * ccxDraw, waveDpr * ccyDraw);
            }
            waveCtx.drawImage(cSprite, -CLOUD_ANCHOR_X, -CLOUD_ANCHOR_Y, CLOUD_SPRITE_W, CLOUD_SPRITE_H);
            if (c.glow > 0.04 && cGlowSprite) {
              waveCtx.globalAlpha = c.glow * 0.7;
              waveCtx.drawImage(cGlowSprite, -CLOUD_ANCHOR_X, -CLOUD_ANCHOR_Y, CLOUD_SPRITE_W, CLOUD_SPRITE_H);
              waveCtx.globalAlpha = 1;
            }
          }
          waveCtx.setTransform(waveDpr, 0, 0, waveDpr, 0, 0);
        }
      }

      // ---------- INTERACTIVE LEVITATING GOLD-SPARK CANVAS ----------
      const sparkCanvas = document.getElementById('spark-canvas');
      const sparkCtx = sparkCanvas ? sparkCanvas.getContext('2d') : null;
      let sparks = [];
      let auraSprite = null;
      let auraRadiusPx = 170;

      function buildAuraSprite() {
        auraRadiusPx = window.innerWidth < 640 ? 110 : 170;
        const size = auraRadiusPx * 2;
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const ctx = c.getContext('2d');
        if (ctx) {
          const grad = ctx.createRadialGradient(auraRadiusPx, auraRadiusPx, 0, auraRadiusPx, auraRadiusPx, auraRadiusPx);
          grad.addColorStop(0, 'rgba(255, 226, 138, 0.085)');
          grad.addColorStop(0.5, 'rgba(244, 196, 78, 0.03)');
          grad.addColorStop(1, 'rgba(244, 196, 78, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, size, size);
        }
        auraSprite = c;
      }

      function resizeSparkCanvas() {
        const w = Math.max(1, window.innerWidth);
        const h = Math.max(1, window.innerHeight);
        waveDpr = Math.min(Math.min(window.devicePixelRatio||1,1.5), 1.5);
        if (waveCanvas) {
          waveCanvas.width = Math.round((w + 48) * waveDpr);
          waveCanvas.height = Math.round((h + 48) * waveDpr);
        }
        const nextIsMobile = w < 768;
        if (nextIsMobile !== waveIsMobile) {
          buildWaveLayers();
        }
        if (sparkCanvas) {
          sparkCanvas.width = w;
          sparkCanvas.height = h;
        }
        buildAuraSprite();
        updateScrollGeometry();
        if (seasonalActive) resizeSeasonalCanvas();
      }

      function initSparks() {
        resizeSparkCanvas();
        sparks = [];
        const count = window.innerWidth < 768 ? 14 : 24;
        for (let i = 0; i < count; i++) {
          const depth = 0.45 + Math.random() * 0.95;
          sparks.push({
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            r: (Math.random() * 2.0 + 0.85) * (0.7 + depth * 0.35),
            baseVx: (Math.random() - 0.5) * 14,
            baseVy: -(11 + Math.random() * 20) * depth,
            alpha: Math.random() * 0.5 + 0.3,
            phase: Math.random() * Math.PI * 2
          });
        }
      }

      function renderSparks(time, dt) {
        if (!sparkCtx || !sparkCanvas) return;
        const w = sparkCanvas.width;
        const h = sparkCanvas.height;
        sparkCtx.clearRect(0, 0, w, h);

        for (let i = 0; i < sparks.length; i++) {
          const s = sparks[i];
          const wanderX = Math.sin(time * 0.0012 + s.phase) * 9;
          s.x += (s.baseVx + wanderX) * dt;
          s.y += s.baseVy * dt;

          if (s.y < -14) { s.y = h + 14; s.x = Math.random() * w; }
          if (s.y > h + 14) { s.y = -14; s.x = Math.random() * w; }
          if (s.x < -14) s.x = w + 14;
          if (s.x > w + 14) s.x = -14;

          const twinkle = 0.58 + 0.42 * Math.sin(time * 0.0022 + s.phase);
          const alpha = clamp(s.alpha * twinkle, 0, 1);

          sparkCtx.beginPath();
          sparkCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          sparkCtx.fillStyle = 'rgba(255, 232, 160, ' + alpha.toFixed(2) + ')';
          sparkCtx.fill();
        }
      }

      // ---------- VIRTUAL INERTIAL SCROLL ENGINE ----------
      let targetProgress = 0;
      let currentProgress = 0;
      let mouseTargetX = 0, mouseTargetY = 0, mouseCurrentX = 0, mouseCurrentY = 0;
      let pointerX = window.innerWidth * 0.5;
      let pointerY = window.innerHeight * 0.5;
      let pointerPrevX = pointerX;
      let pointerPrevY = pointerY;
      let pointerVX = 0;
      let pointerVY = 0;
      let pointerActive = false;
      let pointerLastMove = 0;
      let autoCruiseActive = false;
      let modalOpen = false;
      let lastFrameTime = 0;
      let warmedBehindIntro = false;
      let lastInputAt = 0;
      let touchHeld = false;
      const CHAPTER_TARGETS = [0.00, 0.48, 0.96];

      function updateCruiseUI() {
        const dot = document.getElementById('cruise-dot');
        const label = document.getElementById('cruise-label');
        if (dot) dot.className = autoCruiseActive ? 'w-2 h-2 rounded-full bg-amber-400 animate-ping' : 'w-2 h-2 rounded-full bg-emerald-400';
        if (label) label.textContent = autoCruiseActive ? 'Cruising...' : 'Auto-Cruise';
      }

      function scrollToChapter(idx) {
        autoCruiseActive = false;
        lastInputAt = performance.now();
        updateCruiseUI();
        targetProgress = clamp(CHAPTER_TARGETS[idx] !== undefined ? CHAPTER_TARGETS[idx] : 0, 0, 1);
      }

      function updateScenes(p) {
        const pctStr = (p * 100).toFixed(2) + '%';
        if (pctStr !== sceneStateCache.pctStr) {
          if (DOM.railFill) DOM.railFill.style.height = pctStr;
          if (DOM.railFillMob) DOM.railFillMob.style.width = pctStr;
          sceneStateCache.pctStr = pctStr;
        }

        const activeChapter = p < 0.24 ? 0 : p < 0.68 ? 1 : 2;
        if (activeChapter !== sceneStateCache.activeChapter && DOM.chapterDots) {
          sceneStateCache.activeChapter = activeChapter;
          for (let idx = 0; idx < DOM.chapterDots.length; idx++) {
            const dot = DOM.chapterDots[idx];
            const active = idx === activeChapter;
            dot.style.background = active ? '#f4c44e' : '#1c1917';
            dot.style.transform = active ? 'scale(1.35)' : 'scale(1)';
            dot.style.boxShadow = active ? '0 0 12px #f4c44e' : 'none';
          }
        }

        if (DOM.scrollCue && introFinished) {
          const cueOp = p < 0.80 ? '0.92' : '0';
          if (cueOp !== sceneStateCache.cueOpacity) {
            DOM.scrollCue.style.opacity = cueOp;
            sceneStateCache.cueOpacity = cueOp;
          }
        }

        // OPENING INVOCATION (0.00 -> 0.22)
        if (DOM.sOpen) {
          const openExit = easeInOutCubic(mapRange(p, 0.08, 0.22, 0, 1));
          const openOpacity = 1 - openExit;
          const opStr = openOpacity.toFixed(3);
          const visStr = openOpacity <= 0.01 ? 'hidden' : 'visible';
          if (opStr !== sceneStateCache.openOpacity) {
            DOM.sOpen.style.opacity = opStr;
            sceneStateCache.openOpacity = opStr;
          }
          if (visStr !== sceneStateCache.openVis) {
            DOM.sOpen.style.visibility = visStr;
            sceneStateCache.openVis = visStr;
          }
          if (openOpacity > 0.01 && DOM.openingContent) {
            const tr = 'translate3d(0, ' + (-openExit * 36).toFixed(1) + 'px, ' + (60 - openExit * 45).toFixed(1) + 'px) scale(' + (1 - openExit * 0.08).toFixed(3) + ')';
            if (tr !== sceneStateCache.openTransform) {
              DOM.openingContent.style.transform = tr;
              sceneStateCache.openTransform = tr;
            }
          }
        }

        // EMERALD WAVE META (rendered smoothly by wave-canvas sprites)
        const waveSurge = p <= 0.17
          ? easeInOutCubic(mapRange(p, 0.03, 0.17, 0, 1))
          : 1 - easeInOutCubic(mapRange(p, 0.17, 0.34, 0, 1));
        for (let i = 0; i < WAVE_CONFIGS.length; i++) {
          const peakY = (waveIsMobile ? -22 : 8) + i * 4.5;
          const settleY = (waveIsMobile ? 36 : 82) + i * 3.0;
          waveLayerMeta[i].currentY = lerp(settleY, peakY, waveSurge) + mouseCurrentY * (0.45 + i * 0.36);
          waveLayerMeta[i].swayX = Math.sin(p * 12 + i * 1.1) * (8 + i * 3) + mouseCurrentX * (7 + i * 6.5);
        }

        const cloudsOpacityStr = (0.65 + easeOutCubic(mapRange(p, 0.0, 0.16, 0, 1)) * 0.27).toFixed(3);
        if (cloudsOpacityStr !== sceneStateCache.cloudsOpacity) {
          if (DOM.cloudLeft) DOM.cloudLeft.style.opacity = cloudsOpacityStr;
          if (DOM.cloudRight) DOM.cloudRight.style.opacity = cloudsOpacityStr;
          sceneStateCache.cloudsOpacity = cloudsOpacityStr;
        }

        // ROYAL SCROLL (0.18 -> 0.72) — GPU clip-path + roller translation (ZERO layout reflow!)
        if (DOM.s4) {
          const s4Enter = easeOutCubic(mapRange(p, 0.18, 0.30, 0, 1));
          const s4Unfurl = easeInOutCubic(mapRange(p, 0.24, 0.44, 0, 1));
          const s4OrnReveal = easeOutCubic(mapRange(s4Unfurl, 0.25, 0.72, 0, 1));
          const s4TextReveal = easeOutCubic(mapRange(s4Unfurl, 0.42, 0.92, 0, 1));
          const s4Exit = 0;
          if (p >= 0.56 && !window.__v3TransitionStarted && typeof window.__triggerV3HeroTransition === "function") {
            window.__triggerV3HeroTransition();
          }
          const s4Opacity = s4Enter * (1 - s4Exit);
          const s4OpStr = s4Opacity.toFixed(3);
          const s4VisStr = s4Opacity <= 0.01 ? 'hidden' : 'visible';

          if (s4OpStr !== sceneStateCache.s4Opacity) {
            DOM.s4.style.opacity = s4OpStr;
            sceneStateCache.s4Opacity = s4OpStr;
          }
          if (s4VisStr !== sceneStateCache.s4Vis) {
            DOM.s4.style.visibility = s4VisStr;
            sceneStateCache.s4Vis = s4VisStr;
          }

          if (s4Opacity > 0.01) {
            const halfClipPct = ((1 - s4Unfurl) * 50).toFixed(2);
            const clipVal = s4Unfurl >= 0.999 ? 'none' : 'inset(0 ' + halfClipPct + '% 0 ' + halfClipPct + '%)';
            if (DOM.scrollParch && clipVal !== sceneStateCache.s4Clip) {
              DOM.scrollParch.style.clipPath = clipVal;
              sceneStateCache.s4Clip = clipVal;
            }

            const shiftPx = ((1 - s4Unfurl) * scrollMaxW * 0.5).toFixed(1);
            const rLeftTr = 'translate3d(' + shiftPx + 'px, 0, 0)';
            const rRightTr = 'translate3d(-' + shiftPx + 'px, 0, 0)';
            if (DOM.scrollRollerL && rLeftTr !== sceneStateCache.s4RollerL) {
              DOM.scrollRollerL.style.transform = rLeftTr;
              sceneStateCache.s4RollerL = rLeftTr;
            }
            if (DOM.scrollRollerR && rRightTr !== sceneStateCache.s4RollerR) {
              DOM.scrollRollerR.style.transform = rRightTr;
              sceneStateCache.s4RollerR = rRightTr;
            }
            if (DOM.scrollAmbientShadow) {
              const shTr = 'translateY(14px) scaleX(' + Math.max(0.24, s4Unfurl).toFixed(3) + ')';
              if (shTr !== sceneStateCache.s4Shadow) {
                DOM.scrollAmbientShadow.style.transform = shTr;
                sceneStateCache.s4Shadow = shTr;
              }
            }

            const ornOp = s4OrnReveal.toFixed(3);
            if (DOM.scrollOrns && ornOp !== sceneStateCache.s4Orns) {
              DOM.scrollOrns.style.opacity = ornOp;
              sceneStateCache.s4Orns = ornOp;
            }

            if (DOM.scrollSheen) {
              const sheenPos = lerp(-120, 130, clamp((s4TextReveal - 0.1) / 0.9, 0, 1));
              const shOp = (Math.sin(s4TextReveal * Math.PI) * 0.85).toFixed(3);
              const shPosStr = 'translateX(' + sheenPos.toFixed(1) + '%)';
              if (shOp !== sceneStateCache.s4SheenOpacity) {
                DOM.scrollSheen.style.opacity = shOp;
                sceneStateCache.s4SheenOpacity = shOp;
              }
              if (shPosStr !== sceneStateCache.s4SheenTransform) {
                DOM.scrollSheen.style.transform = shPosStr;
                sceneStateCache.s4SheenTransform = shPosStr;
              }
            }

            if (DOM.scrollTitleBlock) {
              const tOp = s4TextReveal.toFixed(3);
              const tTr = 'scale(' + (0.94 + s4TextReveal * 0.06).toFixed(3) + ')';
              if (tOp !== sceneStateCache.s4TitleOpacity) {
                DOM.scrollTitleBlock.style.opacity = tOp;
                sceneStateCache.s4TitleOpacity = tOp;
              }
              if (tTr !== sceneStateCache.s4TitleTransform) {
                DOM.scrollTitleBlock.style.transform = tTr;
                sceneStateCache.s4TitleTransform = tTr;
              }
            }

            const riseY = (1 - s4Enter) * 75 - s4Exit * 115;
            const rotX = (1 - s4Enter) * 14 - s4Exit * 14 - mouseCurrentY * 4.5;
            const rotY = mouseCurrentX * 6.5;
            const asmTr = 'translate3d(0, ' + riseY.toFixed(1) + 'px, 64px) rotateX(' + rotX.toFixed(1) + 'deg) rotateY(' + rotY.toFixed(1) + 'deg) scale(' + (0.90 + s4Enter * 0.10 - s4Exit * 0.08).toFixed(3) + ')';
            if (DOM.scrollAsm && asmTr !== sceneStateCache.s4AsmTransform) {
              DOM.scrollAsm.style.transform = asmTr;
              sceneStateCache.s4AsmTransform = asmTr;
            }
          }
        }

        // GRAND FINALE (0.63 -> 1.00)
        if (DOM.s5) {
          const s5Enter = easeOutCubic(mapRange(p, 0.63, 0.86, 0, 1));
          const s5OpStr = s5Enter.toFixed(3);
          const s5VisStr = s5Enter <= 0.01 ? 'hidden' : 'visible';
          if (s5OpStr !== sceneStateCache.s5Opacity) {
            DOM.s5.style.opacity = s5OpStr;
            sceneStateCache.s5Opacity = s5OpStr;
          }
          if (s5VisStr !== sceneStateCache.s5Vis) {
            DOM.s5.style.visibility = s5VisStr;
            sceneStateCache.s5Vis = s5VisStr;
          }
          if (s5Enter > 0.01 && DOM.finaleContent) {
            const fcTr = 'translate3d(0, ' + ((1 - s5Enter) * 44).toFixed(1) + 'px, 80px) scale(' + (0.94 + s5Enter * 0.06).toFixed(3) + ')';
            if (fcTr !== sceneStateCache.s5Transform) {
              DOM.finaleContent.style.transform = fcTr;
              sceneStateCache.s5Transform = fcTr;
            }
          }
        }
      }

      function animate(time) {
        if (cinematicPaused || document.hidden) {
          cinematicRafId = 0;
          return;
        }
        const elapsed = lastFrameTime ? Math.max((time - lastFrameTime) / 1000, 0.001) : 0.016;
        const dt = Math.min(elapsed, 0.05);
        lastFrameTime = time;

        // Paint scene frame 1 behind opaque intro overlay once, then dedicate intro frames cleanly to keyboard boot
        if (!introFinished) {
          if (!warmedBehindIntro) {
            warmedBehindIntro = true;
            updateScenes(0);
            updateInteractiveWaves(time, dt);
            renderSparks(time, dt);
          }
          cinematicRafId = requestAnimationFrame(animate);
          return;
        }

        // Auto-cruise only runs from the end of the intro until the first scroll/touch/key; after that only the user moves it.

        if (autoCruiseActive && !modalOpen) {
          if (targetProgress < 0.999) {
            // Same pacing as the standalone cinematic page, slow enough to see the bushes rise and the scroll unfurl
            const rate =
              targetProgress < 0.18 ? 0.068 :
                targetProgress < 0.34 ? 0.128 :
                  targetProgress < 0.58 ? 0.082 :
                    targetProgress < 0.88 ? 0.13 : 0.095;
            targetProgress = clamp(targetProgress + rate * Math.min(elapsed, 0.15), 0, 1);
          } else {
            autoCruiseActive = false;
            updateCruiseUI();
          }
        }

        const progAlpha = 1 - Math.exp(-12.0 * dt);
        currentProgress = lerp(currentProgress, targetProgress, progAlpha);

        // Smoothed cursor and pointer velocity drive the bushes' and clouds' parallax and push-away physics
        const mouseAlpha = 1 - Math.exp(-6.0 * dt);
        mouseCurrentX = lerp(mouseCurrentX, mouseTargetX, mouseAlpha);
        mouseCurrentY = lerp(mouseCurrentY, mouseTargetY, mouseAlpha);
        const instVx = (pointerX - pointerPrevX) / Math.max(dt, 0.004);
        const instVy = (pointerY - pointerPrevY) / Math.max(dt, 0.004);
        pointerVX = lerp(pointerVX, instVx, 1 - Math.exp(-12 * dt));
        pointerVY = lerp(pointerVY, instVy, 1 - Math.exp(-12 * dt));
        pointerPrevX = pointerX;
        pointerPrevY = pointerY;
        if (pointerActive && time - pointerLastMove > 2600) {
          pointerVX *= 0.92;
          pointerVY *= 0.92;
        }

        updateScenes(clamp(currentProgress, 0, 1));
        updateInteractiveWaves(time, dt);
        if (seasonalActive) renderSeasonalScene(time, dt);
        cinematicRafId = requestAnimationFrame(animate);
      }

      // ---------- PRIVATE SEASONAL OVERLAY (LAZY ALLOCATED ON UNLOCK ONLY) ----------
      let seasonalActive = false;
      let seasonalCanvas = null;
      let seasonalCtx = null;
      let seasonalBadge = null;
      let seasonalTreeSprite = null;
      let seasonalMoonSprite = null;
      let snowSoftSprite = null;
      let goldGlowSprite = null;
      let bokehOverlay = null;
      let seasonalDpr = 1;
      let snowflakes = [];
      let sleighTrail = [];
      let skyStars = [];
      let treeLights = [];
      let sleighX = -260;
      let sleighBoost = 0;
      let shoutLife = 0;
      let sleighCycle = 0;
      let shoutLastCycle = -1;

      function buildSeasonalSprites() {

        // Soft ambient moonlight + twilight atmosphere wash
        bokehOverlay = createOffscreenSprite(320, 180, 1, (ctx) => {
          const gL = ctx.createRadialGradient(72, 28, 4, 72, 28, 120);
          gL.addColorStop(0, 'rgba(224, 242, 254, 0.08)');
          gL.addColorStop(0.5, 'rgba(186, 230, 253, 0.03)');
          gL.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = gL;
          ctx.fillRect(0, 0, 320, 180);

          const gR = ctx.createRadialGradient(275, 160, 8, 275, 160, 95);
          gR.addColorStop(0, 'rgba(244, 196, 78, 0.11)');
          gR.addColorStop(0.55, 'rgba(244, 196, 78, 0.03)');
          gR.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = gR;
          ctx.fillRect(0, 0, 320, 180);
        });

        // Pre-rendered feathered radial snow & golden lens-glow sprites
        snowSoftSprite = createOffscreenSprite(64, 64, 1, (ctx) => {
          const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
          g.addColorStop(0, 'rgba(248, 250, 252, 1)');
          g.addColorStop(0.38, 'rgba(241, 245, 249, 0.72)');
          g.addColorStop(0.75, 'rgba(226, 232, 240, 0.18)');
          g.addColorStop(1, 'rgba(226, 232, 240, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, 64, 64);
        });

        goldGlowSprite = createOffscreenSprite(64, 64, 1, (ctx) => {
          const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
          g.addColorStop(0, 'rgba(255, 248, 220, 1)');
          g.addColorStop(0.28, 'rgba(255, 218, 125, 0.65)');
          g.addColorStop(0.65, 'rgba(244, 180, 60, 0.16)');
          g.addColorStop(1, 'rgba(244, 180, 60, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, 64, 64);
        });

        // Isolated offscreen crescent moon silhouette (no main-canvas cutout seam!)
        const ms = 140;
        const mCut = createOffscreenSprite(ms, ms, seasonalDpr, (ctx) => {
          const cx = ms * 0.5;
          const cy = ms * 0.5;
          const moonGrad = ctx.createRadialGradient(cx - 8, cy - 6, 4, cx, cy, 28);
          moonGrad.addColorStop(0, '#fffdf4');
          moonGrad.addColorStop(0.75, '#fde68a');
          moonGrad.addColorStop(1, '#e2c078');
          ctx.fillStyle = moonGrad;
          ctx.beginPath();
          ctx.arc(cx, cy, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalCompositeOperation = 'destination-out';
          ctx.beginPath();
          ctx.arc(cx + 10.5, cy - 6, 21.5, 0, Math.PI * 2);
          ctx.fill();
        });
        seasonalMoonSprite = createOffscreenSprite(ms, ms, seasonalDpr, (ctx) => {
          const cx = ms * 0.5;
          const cy = ms * 0.5;
          const halo = ctx.createRadialGradient(cx - 6, cy, 6, cx, cy, 66);
          halo.addColorStop(0, 'rgba(255, 247, 214, 0.34)');
          halo.addColorStop(0.45, 'rgba(224, 242, 254, 0.10)');
          halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = halo;
          ctx.fillRect(0, 0, ms, ms);
          ctx.drawImage(mCut, 0, 0, ms, ms);
        });

        // Painterly Moonlit Pine Tree + Velvet Gifts (deep forest shadows + warm candlelight)
        const tw = 280;
        const th = 360;
        seasonalTreeSprite = createOffscreenSprite(tw, th, seasonalDpr, (ctx) => {
          const cx = tw * 0.5;

          // Deep ground shadow + soft ambient snow haze nestled seamlessly into the waves
          const baseHaze = ctx.createRadialGradient(cx, 322, 12, cx, 324, 118);
          baseHaze.addColorStop(0, 'rgba(2, 18, 12, 0.85)');
          baseHaze.addColorStop(0.55, 'rgba(5, 36, 24, 0.48)');
          baseHaze.addColorStop(1, 'rgba(5, 36, 24, 0)');
          ctx.fillStyle = baseHaze;
          ctx.beginPath();
          ctx.ellipse(cx, 326, 116, 22, 0, 0, Math.PI * 2);
          ctx.fill();

          // Dark oak trunk in shadow
          const trunk = ctx.createLinearGradient(cx - 11, 270, cx + 11, 270);
          trunk.addColorStop(0, '#2e1508');
          trunk.addColorStop(0.5, '#4b2612');
          trunk.addColorStop(1, '#1d0b03');
          ctx.fillStyle = trunk;
          ctx.fillRect(cx - 10, 274, 20, 48);

          // Lush painterly asymmetric conifer boughs (layered dark-to-moonlit pine strokes)
          const layers = [
            { yTop: 224, yBot: 294, spread: 102, needles: 22, lit: '#0d4e34', mid: '#063322', dark: '#021a11' },
            { yTop: 178, yBot: 254, spread: 86, needles: 19, lit: '#0f5c3e', mid: '#073b27', dark: '#031e14' },
            { yTop: 132, yBot: 210, spread: 68, needles: 16, lit: '#126b48', mid: '#08452d', dark: '#032216' },
            { yTop: 88, yBot: 164, spread: 50, needles: 13, lit: '#147751', mid: '#094e34', dark: '#042719' },
            { yTop: 46, yBot: 118, spread: 34, needles: 10, lit: '#17855b', mid: '#0b5d3b', dark: '#052d1d' }
          ];

          for (let l = 0; l < layers.length; l++) {
            const ly = layers[l];
            // Deep velvet conifer core wedge
            const coreG = ctx.createLinearGradient(cx - ly.spread * 0.6, ly.yTop, cx + ly.spread * 0.5, ly.yBot);
            coreG.addColorStop(0, ly.lit);
            coreG.addColorStop(0.55, ly.mid);
            coreG.addColorStop(1, ly.dark);
            ctx.fillStyle = coreG;
            ctx.beginPath();
            ctx.moveTo(cx, ly.yTop);
            ctx.bezierCurveTo(cx - ly.spread * 0.45, ly.yTop + 26, cx - ly.spread * 0.85, ly.yBot - 16, cx - ly.spread, ly.yBot);
            ctx.quadraticCurveTo(cx, ly.yBot + 14, cx + ly.spread, ly.yBot);
            ctx.bezierCurveTo(cx + ly.spread * 0.85, ly.yBot - 16, cx + ly.spread * 0.45, ly.yTop + 26, cx, ly.yTop);
            ctx.closePath();
            ctx.fill();

            // Feathered individual pine bough clusters & delicate moonlight frost tips
            for (let n = 0; n < ly.needles; n++) {
              const frac = (n / (ly.needles - 1)) * 2 - 1; // -1..+1
              const bx = cx + frac * ly.spread * 0.9;
              const by = ly.yBot - (1 - Math.abs(frac)) * 4 + Math.sin(n * 2.1 + l) * 6;
              const angle = frac * 0.48 + Math.PI * 0.5;
              const bLen = 14 + (1 - Math.abs(frac)) * 10;

              ctx.save();
              ctx.translate(bx, by - 12);
              ctx.rotate(angle - Math.PI * 0.5);
              ctx.fillStyle = frac < 0.1 ? ly.lit : ly.dark;
              ctx.beginPath();
              ctx.moveTo(-4, 0);
              ctx.quadraticCurveTo(0, bLen * 1.15, 4, 0);
              ctx.closePath();
              ctx.fill();
              // Soft moonlight silver-sage frost dusting along upper-left pine needle tips
              if ((n + l) % 2 === 0 && frac < 0.65) {
                ctx.fillStyle = 'rgba(226, 232, 240, 0.28)';
                ctx.beginPath();
                ctx.arc(0, bLen * 0.58, 2.2, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.restore();
            }
          }

          // Fine metallic gold filament garlands draping organically
          ctx.strokeStyle = 'rgba(244, 196, 78, 0.58)';
          ctx.lineWidth = 1.35;
          [
            [cx - 24, 104, cx + 22, 114, 10],
            [cx - 42, 148, cx + 40, 162, 14],
            [cx - 60, 194, cx + 58, 210, 16],
            [cx - 78, 242, cx + 76, 260, 18]
          ].forEach((sw) => {
            ctx.beginPath();
            ctx.moveTo(sw[0], sw[1]);
            ctx.quadraticCurveTo(cx, Math.max(sw[1], sw[3]) + sw[4], sw[2], sw[3]);
            ctx.stroke();
          });

          // Velvet Crimson, Gold & Satin Forest Wrapped Gifts nestled naturally at trunk base
          const gifts = [
            { x: cx - 54, y: 292, w: 30, h: 24, c0: '#7f1d1d', c1: '#450a0a', rib: '#f4c44e' },
            { x: cx - 18, y: 298, w: 26, h: 19, c0: '#b45309', c1: '#78350f', rib: '#fde68a' },
            { x: cx + 18, y: 290, w: 32, h: 26, c0: '#064e3b', c1: '#022c22', rib: '#f4c44e' }
          ];
          gifts.forEach((gf) => {
            const boxG = ctx.createLinearGradient(gf.x, gf.y, gf.x + gf.w, gf.y + gf.h);
            boxG.addColorStop(0, gf.c0);
            boxG.addColorStop(1, gf.c1);
            ctx.fillStyle = boxG;
            ctx.fillRect(gf.x, gf.y, gf.w, gf.h);
            ctx.strokeStyle = 'rgba(255, 226, 138, 0.24)';
            ctx.lineWidth = 0.8;
            ctx.strokeRect(gf.x, gf.y, gf.w, gf.h);
            ctx.fillStyle = gf.rib;
            ctx.fillRect(gf.x + gf.w * 0.5 - 1.6, gf.y, 3.2, gf.h);
            ctx.fillRect(gf.x, gf.y + gf.h * 0.45 - 1.4, gf.w, 2.8);
            ctx.beginPath();
            ctx.ellipse(gf.x + gf.w * 0.5 - 4.2, gf.y - 1.5, 4.2, 2.2, -0.35, 0, Math.PI * 2);
            ctx.ellipse(gf.x + gf.w * 0.5 + 4.2, gf.y - 1.5, 4.2, 2.2, 0.35, 0, Math.PI * 2);
            ctx.fill();
          });
        });

        // Subtle warm champagne & candlelight bulb coordinates nestled in boughs
        treeLights = [];
        const palette = [
          { core: '#fffbeb', halo: 'rgba(255, 226, 138, 0.55)' },
          { core: '#fef3c7', halo: 'rgba(245, 158, 11, 0.45)' },
          { core: '#ffe4e6', halo: 'rgba(244, 63, 94, 0.42)' }
        ];
        const pts = [
          [-16, 94], [14, 102], [-28, 136], [2, 148], [30, 140],
          [-48, 184], [-14, 198], [20, 194], [48, 188],
          [-64, 232], [-26, 246], [10, 248], [42, 244], [66, 236],
          [-78, 274], [-34, 282], [28, 280], [74, 274]
        ];
        pts.forEach((pt, idx) => {
          const p = palette[idx % palette.length];
          treeLights.push({ dx: pt[0], dy: pt[1] - 328, core: p.core, halo: p.halo, phase: idx * 0.85, r: idx % 3 === 0 ? 15 : 11 });
        });
      }

      function resizeSeasonalCanvas() {
        const w = Math.max(1, window.innerWidth);
        const h = Math.max(1, window.innerHeight);
        seasonalDpr = Math.min(Math.min(window.devicePixelRatio||1,1.5), 1.5);
        if (seasonalCanvas) {
          seasonalCanvas.width = Math.round(w * seasonalDpr);
          seasonalCanvas.height = Math.round(h * seasonalDpr);
        }
        buildSeasonalSprites();
      }

      function spawnSnowBurst(cx, cy, count) {
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 35 + Math.random() * 125;
          snowflakes.push({
            x: cx,
            y: cy,
            r: 2.2 + Math.random() * 4.0,
            depth: 0.7 + Math.random() * 0.5,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 30,
            baseVy: 26 + Math.random() * 38,
            alpha: 0.85,
            phase: Math.random() * Math.PI * 2,
            bokeh: Math.random() > 0.78,
            temp: true
          });
        }
        if (snowflakes.length > 180) snowflakes.splice(0, snowflakes.length - 180);
      }

      function initSeasonalParticles() {
        const w = Math.max(1, window.innerWidth);
        const h = Math.max(1, window.innerHeight);
        const mob = w < 768;
        const snowCount = mob ? 52 : 98;
        snowflakes = [];
        for (let i = 0; i < snowCount; i++) {
          // 10% shallow-DOF large blurred foreground lens bokeh, 30% midground crisp, 60% distant mist snow
          const bokeh = i % 10 === 0;
          const depth = bokeh ? 1.25 : 0.35 + Math.random() * 0.75;
          snowflakes.push({
            x: Math.random() * w,
            y: Math.random() * h,
            r: bokeh ? (14 + Math.random() * 14) : (1.8 + depth * 3.0),
            depth,
            vx: 0,
            vy: (18 + depth * 34),
            baseVy: (18 + depth * 34),
            alpha: bokeh ? (0.055 + Math.random() * 0.055) : (0.28 + depth * 0.52),
            phase: Math.random() * Math.PI * 2,
            bokeh,
            temp: false
          });
        }
        skyStars = [];
        const starCount = mob ? 14 : 26;
        for (let i = 0; i < starCount; i++) {
          skyStars.push({
            x: Math.random() * w,
            y: h * (0.04 + Math.random() * 0.44),
            r: 1.6 + Math.random() * 3.0,
            phase: Math.random() * Math.PI * 2
          });
        }
        sleighTrail = [];
        sleighX = mob ? -195 : -295;
        sleighCycle = 0;
        shoutLastCycle = -1;
        shoutLife = 0;
      }

      function setSeasonalMode(enabled) {
        if (enabled === seasonalActive) return;
        seasonalActive = enabled;

        if (enabled) {
          if (!seasonalCanvas) {
            seasonalCanvas = document.createElement('canvas');
            seasonalCanvas.id = 'seasonal-canvas';
            seasonalCanvas.className = 'fixed inset-0 w-full h-full pointer-events-none';
            seasonalCanvas.style.zIndex = '35';
            seasonalCanvas.style.opacity = '0';
            seasonalCanvas.style.transition = 'opacity 0.65s ease';
            const hudEl = document.getElementById('floating-hud');
            if (hudEl && hudEl.parentNode) hudEl.parentNode.insertBefore(seasonalCanvas, hudEl);
            else document.body.appendChild(seasonalCanvas);
            seasonalCtx = seasonalCanvas.getContext('2d');
          }
          resizeSeasonalCanvas();
          initSeasonalParticles();
          if (!introFinished) finishIntroSequence(true);

          if (!seasonalBadge) {
            seasonalBadge = document.createElement('button');
            seasonalBadge.type = 'button';
            seasonalBadge.setAttribute('aria-label', 'Close holiday overlay');
            seasonalBadge.className = 'fixed bottom-4 left-4 z-40 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#07261a]/85 hover:bg-[#0b3d29] border border-[#f4c44e]/45 text-[#ffe28a] font-hud text-[10px] sm:text-xs tracking-[0.16em] uppercase backdrop-blur-sm shadow-lg cursor-pointer transition';
            seasonalBadge.innerHTML = '<span>❄</span><span>Exit</span><span class="opacity-70">×</span>';
            seasonalBadge.addEventListener('click', (ev) => {
              ev.stopPropagation();
              setSeasonalMode(false);
            });
            document.body.appendChild(seasonalBadge);
          }
          requestAnimationFrame(() => {
            if (seasonalCanvas) seasonalCanvas.style.opacity = '1';
          });
        } else {
          if (seasonalCanvas && seasonalCanvas.parentNode) seasonalCanvas.parentNode.removeChild(seasonalCanvas);
          if (seasonalBadge && seasonalBadge.parentNode) seasonalBadge.parentNode.removeChild(seasonalBadge);
          seasonalCanvas = null;
          seasonalCtx = null;
          seasonalBadge = null;
          snowflakes = [];
          sleighTrail = [];
        }
      }

      function drawFlareStar(ctx, cx, cy, r, alpha) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#fff9df';
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.quadraticCurveTo(cx + r * 0.14, cy - r * 0.14, cx + r, cy);
        ctx.quadraticCurveTo(cx + r * 0.14, cy + r * 0.14, cx, cy + r);
        ctx.quadraticCurveTo(cx - r * 0.14, cy + r * 0.14, cx - r, cy);
        ctx.quadraticCurveTo(cx - r * 0.14, cy - r * 0.14, cx, cy - r);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      function drawReindeerLimb(ctx, hipX, hipY, kneeX, kneeY, hoofX, hoofY, upperW, midW, fillColor, rimColor) {
        ctx.fillStyle = fillColor;
        ctx.beginPath();
        ctx.moveTo(hipX - upperW * 0.55, hipY);
        ctx.quadraticCurveTo(kneeX - midW * 0.6, kneeY - 0.5, hoofX - 1.1, hoofY);
        ctx.lineTo(hoofX + 1.5, hoofY + 0.6);
        ctx.quadraticCurveTo(kneeX + midW * 0.65, kneeY + 0.5, hipX + upperW * 0.6, hipY);
        ctx.closePath();
        ctx.fill();

        // Sculpted cloven hoof & subtle leading-edge rim highlight
        ctx.fillStyle = '#120604';
        ctx.beginPath();
        ctx.moveTo(hoofX - 1.4, hoofY - 0.4);
        ctx.lineTo(hoofX + 2.3, hoofY + 0.6);
        ctx.lineTo(hoofX + 0.9, hoofY + 2.3);
        ctx.lineTo(hoofX - 1.7, hoofY + 1.9);
        ctx.closePath();
        ctx.fill();

        if (rimColor) {
          ctx.strokeStyle = rimColor;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(hipX + upperW * 0.45, hipY + 0.5);
          ctx.quadraticCurveTo(kneeX + midW * 0.45, kneeY, hoofX + 0.8, hoofY - 0.5);
          ctx.stroke();
        }
      }

      function drawSculptedReindeer(ctx, rx, ry, stride, t, isLead) {
        const pitch = Math.sin(stride) * 0.11;
        const fA = Math.sin(stride);
        const fB = Math.sin(stride + 0.55);
        const bA = Math.sin(stride + Math.PI);
        const bB = Math.sin(stride + Math.PI + 0.55);

        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(pitch);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // 1. Far-side hind & fore limbs in recessed depth shadow
        drawReindeerLimb(
          ctx, -11.5, 2.5,
          -16.5 + bB * 5.2, 8.2,
          -22 + bB * 9.2, 14.4 - Math.max(0, -bB) * 3.2,
          3.4, 1.7, '#220b06', null
        );
        drawReindeerLimb(
          ctx, 9.5, 2.5,
          14.8 + fB * 5.8, 7.6,
          20.5 + fB * 9.2, 13.4 - Math.max(0, fB) * 3.6,
          3.0, 1.5, '#290e08', null
        );

        // 2. Far-side antler & ear
        ctx.strokeStyle = 'rgba(205, 162, 92, 0.52)';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(16.5, -16);
        ctx.bezierCurveTo(15, -24, 12, -28.5, 9.5, -32.5);
        ctx.moveTo(14, -22.5);
        ctx.lineTo(19.5, -26);
        ctx.moveTo(12, -27);
        ctx.lineTo(15.5, -31.5);
        ctx.stroke();

        ctx.fillStyle = '#331209';
        ctx.beginPath();
        ctx.moveTo(15, -16);
        ctx.quadraticCurveTo(11.5, -20.5, 10.5, -21);
        ctx.quadraticCurveTo(13, -18, 16.2, -16.5);
        ctx.closePath();
        ctx.fill();

        // 3. Fluffed white-cream tail
        const tailWag = Math.sin(stride * 1.8) * 1.1;
        ctx.fillStyle = '#efe5cf';
        ctx.beginPath();
        ctx.moveTo(-15, -1);
        ctx.quadraticCurveTo(-20.5, -4 + tailWag, -19, -6.5 + tailWag);
        ctx.quadraticCurveTo(-15.5, -5.5, -14, -2.5);
        ctx.closePath();
        ctx.fill();

        // 4. Sculpted warm chestnut-russet coat silhouette (contrasts clearly against burgundy sky)
        const bodyG = ctx.createLinearGradient(-15, -21, 18, 10);
        bodyG.addColorStop(0, '#8a411c');
        bodyG.addColorStop(0.5, '#59230e');
        bodyG.addColorStop(1, '#260c06');
        ctx.fillStyle = bodyG;
        ctx.beginPath();
        ctx.moveTo(-15.5, -1);
        ctx.bezierCurveTo(-16.5, -6.5, -8, -7.2, 4.5, -5.2);
        ctx.quadraticCurveTo(9.5, -11.5, 14, -17);
        ctx.quadraticCurveTo(17.5, -18.2, 20.5, -15.6);
        ctx.quadraticCurveTo(24.5, -14, 26.2, -11.2); // nose bridge & tip
        ctx.quadraticCurveTo(25.2, -8.5, 20.2, -8.2); // soft chin
        ctx.quadraticCurveTo(16.8, -7.8, 15.8, -3.5);
        ctx.quadraticCurveTo(15.2, 1.5, 12.2, 4);     // proud chest
        ctx.bezierCurveTo(6.5, 6.2, -5.5, 5.2, -11.5, 3.8);
        ctx.quadraticCurveTo(-15.5, 3.2, -15.5, -1);
        ctx.closePath();
        ctx.fill();

        // Pale cream chest ruff & soft underbelly accent
        ctx.fillStyle = 'rgba(239, 222, 192, 0.72)';
        ctx.beginPath();
        ctx.moveTo(15.2, -5.8);
        ctx.quadraticCurveTo(17.2, -1.5, 13.8, 3.1);
        ctx.quadraticCurveTo(11.4, 0.2, 12.6, -5.4);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(232, 210, 174, 0.42)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-10, 3.5);
        ctx.quadraticCurveTo(-2, 4.6, 8, 4.1);
        ctx.stroke();

        // Royal emerald & gold-trimmed saddle blanket + crimson sleigh-bell collar
        ctx.fillStyle = '#0c4a32';
        ctx.beginPath();
        ctx.moveTo(-8.5, -6.2);
        ctx.lineTo(3.2, -5.2);
        ctx.quadraticCurveTo(3.8, 0.5, 0.8, 1.8);
        ctx.lineTo(-9.2, 0.8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f4c44e';
        ctx.lineWidth = 0.85;
        ctx.stroke();

        ctx.strokeStyle = '#991b1b';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(9.8, -7.2);
        ctx.quadraticCurveTo(12.2, -2.5, 14.4, 2.2);
        ctx.stroke();
        ctx.strokeStyle = '#f4c44e';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(10.5, -7);
        ctx.quadraticCurveTo(12.8, -2.4, 15, 2.1);
        ctx.stroke();

        // 3 gleaming brass sleigh bells + harness trace ring
        for (let b = 0; b < 3; b++) {
          const bx = 11.2 + b * 1.45;
          const by = -5.2 + b * 2.85;
          ctx.fillStyle = '#f4c44e';
          ctx.beginPath();
          ctx.arc(bx, by, 1.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fffbeb';
          ctx.beginPath();
          ctx.arc(bx - 0.3, by - 0.35, 0.42, 0, Math.PI * 2);
          ctx.fill();
        }

        // Subtle headstall & leather bridle
        ctx.strokeStyle = 'rgba(244, 196, 78, 0.68)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(17.5, -14.8);
        ctx.lineTo(22.2, -10.8);
        ctx.moveTo(20.6, -14.5);
        ctx.lineTo(19.6, -9);
        ctx.stroke();

        // Crisp near ear, glossy eye & catchlight
        ctx.fillStyle = '#5e250f';
        ctx.beginPath();
        ctx.moveTo(13.8, -16.2);
        ctx.quadraticCurveTo(10.2, -20.8, 9.2, -21.6);
        ctx.quadraticCurveTo(11.6, -18.5, 14.8, -16.8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#e7c69e';
        ctx.beginPath();
        ctx.moveTo(13.2, -16.8);
        ctx.lineTo(10.7, -20.1);
        ctx.lineTo(13.8, -17.3);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#120705';
        ctx.beginPath();
        ctx.arc(19.4, -13.8, 1.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff9df';
        ctx.beginPath();
        ctx.arc(19.75, -14.1, 0.42, 0, Math.PI * 2);
        ctx.fill();

        // Moonlit spine, brow & muzzle rim highlight
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.68)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(-14.2, -2.5);
        ctx.bezierCurveTo(-5, -6.5, 4.5, -4.8, 14, -16.6);
        ctx.quadraticCurveTo(18.5, -17.8, 25.2, -11.8);
        ctx.stroke();

        // Near-side multi-tined champagne-gold antlers
        ctx.strokeStyle = '#efd08a';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(15.2, -17.2);
        ctx.bezierCurveTo(13.2, -24.5, 10, -29.5, 6.8, -33.5);
        ctx.moveTo(14, -21.5);
        ctx.quadraticCurveTo(17.5, -22, 18.8, -20.5); // brow tine
        ctx.moveTo(12.2, -24.8);
        ctx.quadraticCurveTo(16.8, -26.5, 19.2, -25.8); // bez tine
        ctx.moveTo(10.3, -28.6);
        ctx.quadraticCurveTo(13.5, -31.2, 14.8, -33.8); // crown tine
        ctx.moveTo(9.4, -27.5);
        ctx.lineTo(4.8, -28.8);
        ctx.stroke();

        // Near-side articulated hind & fore limbs
        drawReindeerLimb(
          ctx, -10.2, 1.2,
          -15.6 + bA * 6.0, 8.4,
          -20.8 + bA * 10.2, 14.6 - Math.max(0, -bA) * 3.8,
          4.0, 2.0, '#5a2410', 'rgba(253, 224, 138, 0.42)'
        );
        drawReindeerLimb(
          ctx, 10.4, 1.5,
          17.0 + fA * 7.0, 7.6,
          23.2 + fA * 10.4, 13.4 - Math.max(0, fA) * 4.2,
          3.4, 1.7, '#6b2c13', 'rgba(253, 224, 138, 0.48)'
        );

        // Nose detail (or glowing Rudolph atmospheric beacon)
        if (isLead) {
          ctx.fillStyle = '#fb7185';
          ctx.beginPath();
          ctx.arc(25.8, -11.1, 1.85, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fff1f2';
          ctx.beginPath();
          ctx.arc(26.1, -11.5, 0.65, 0, Math.PI * 2);
          ctx.fill();
          if (goldGlowSprite) {
            const pulse = 0.8 + 0.2 * Math.sin(t * 7);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const halo = ctx.createRadialGradient(25.8, -11.1, 0, 25.8, -11.1, 17 * pulse);
            halo.addColorStop(0, 'rgba(255, 228, 232, 0.96)');
            halo.addColorStop(0.24, 'rgba(244, 63, 94, 0.68)');
            halo.addColorStop(0.68, 'rgba(225, 29, 72, 0.16)');
            halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(25.8, -11.1, 17 * pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        } else {
          ctx.fillStyle = '#180906';
          ctx.beginPath();
          ctx.arc(25.7, -11.2, 1.35, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      function drawSleighTeam(ctx, baseX, baseY, tiltRad, scale, t, boost) {
        ctx.save();
        ctx.translate(baseX, baseY);
        ctx.rotate(tiltRad);
        ctx.scale(scale, scale);

        const flutter = Math.sin(t * 7.8 + boost * 4.2) * 3.4;

        // 1. Far-side sleigh runner & deeper trace lines
        ctx.strokeStyle = 'rgba(202, 150, 54, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-45, 11);
        ctx.bezierCurveTo(-15, 14, 21, 13, 44, 10);
        ctx.bezierCurveTo(53, 8, 56, 1, 50, -1);
        ctx.stroke();

        // Far-side braided rein across left of harness
        ctx.strokeStyle = 'rgba(244, 196, 78, 0.36)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(4, -20.5);
        ctx.quadraticCurveTo(64, -10, 98, -11);
        ctx.quadraticCurveTo(160, -14, 254, -12.5);
        ctx.stroke();

        // 2. Overflowing Velvet Toy Sack & Tied Gift Parcels resting inside sleigh bay
        const sackG = ctx.createLinearGradient(-36, -30, -14, -6);
        sackG.addColorStop(0, '#78350f');
        sackG.addColorStop(0.5, '#451a03');
        sackG.addColorStop(1, '#270e02');
        ctx.fillStyle = sackG;
        ctx.beginPath();
        ctx.moveTo(-36, -9);
        ctx.bezierCurveTo(-40, -18, -36, -26, -29, -27);
        ctx.lineTo(-27.5, -30.5);
        ctx.lineTo(-24, -28.5);
        ctx.lineTo(-22.5, -31);
        ctx.bezierCurveTo(-18, -28, -14, -20, -16, -9);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#f4c44e';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(-29.5, -26.5);
        ctx.lineTo(-22, -26);
        ctx.stroke();

        // Emerald & Sapphire ribboned parcels tucked next to Santa's toy sack
        ctx.save();
        ctx.translate(-30, -21);
        ctx.rotate(-0.24);
        ctx.fillStyle = '#0f6a46';
        ctx.fillRect(-5, -5, 10, 10);
        ctx.fillStyle = '#f4c44e';
        ctx.fillRect(-0.9, -5, 1.8, 10);
        ctx.fillRect(-5, -0.9, 10, 1.8);
        ctx.restore();

        ctx.save();
        ctx.translate(-19, -20);
        ctx.rotate(0.18);
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(-4.5, -4.5, 9, 9);
        ctx.fillStyle = '#ffe28a';
        ctx.fillRect(-0.8, -4.5, 1.6, 9);
        ctx.fillRect(-4.5, -0.8, 9, 1.6);
        ctx.restore();

        // 3. Detailed Santa Claus Seated in Cockpit
        // Trailing crimson-velvet cloak/cape billowing behind shoulders
        ctx.fillStyle = '#6b0f22';
        ctx.beginPath();
        ctx.moveTo(-10, -22);
        ctx.quadraticCurveTo(-26, -20 + flutter, -39, -12 + flutter * 0.75);
        ctx.quadraticCurveTo(-26, -8 + flutter * 0.4, -14, -7);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.5)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(-10, -22);
        ctx.quadraticCurveTo(-26, -20 + flutter, -39, -12 + flutter * 0.75);
        ctx.stroke();

        // Plush Crimson Velvet Santa Coat Torso + Cream Fur Trim & Buckled Belt
        const santaCoatG = ctx.createLinearGradient(-15, -34, 4, -8);
        santaCoatG.addColorStop(0, '#dc2626');
        santaCoatG.addColorStop(0.52, '#991b1b');
        santaCoatG.addColorStop(1, '#450a18');
        ctx.fillStyle = santaCoatG;
        ctx.beginPath();
        ctx.ellipse(-6.5, -14.5, 10.5, 11.5, -0.1, 0, Math.PI * 2);
        ctx.fill();

        // Crisp dark-leather waist belt & rectangular gold buckle
        ctx.strokeStyle = '#1c0b07';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-15.5, -12.5);
        ctx.quadraticCurveTo(-6, -10.5, 3, -12.5);
        ctx.stroke();
        ctx.strokeStyle = '#f4c44e';
        ctx.lineWidth = 1.1;
        ctx.strokeRect(-2.6, -14, 3.6, 3.2);

        // Santa Head Profile: rosy complexion, nose, eye twinkle, glasses & rosy cheek
        ctx.fillStyle = '#f3c1a8';
        ctx.beginPath();
        ctx.arc(-3.2, -27.2, 5.4, 0, Math.PI * 2);
        ctx.fill();
        // Rounded gentle nose & cheek highlight
        ctx.fillStyle = '#e58e7c';
        ctx.beginPath();
        ctx.arc(2.5, -26.8, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
        ctx.beginPath();
        ctx.arc(-0.4, -25.4, 1.4, 0, Math.PI * 2);
        ctx.fill();
        // Twinkling eye & subtle gold glasses rim
        ctx.fillStyle = '#1f2937';
        ctx.beginPath();
        ctx.arc(-0.1, -28.1, 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.78)';
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.arc(0, -28.0, 1.55, 0, Math.PI * 2);
        ctx.stroke();

        // Expressive White Eyebrow, Swept Mustache & Cascading Full Curly Beard
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(-0.3, -29.8, 1.8, 0.65, 0.12, 0, Math.PI * 2);
        ctx.fill();

        const beardG = ctx.createLinearGradient(-6, -26, 2, -13);
        beardG.addColorStop(0, '#ffffff');
        beardG.addColorStop(1, '#dbe4f0');
        ctx.fillStyle = beardG;
        ctx.beginPath();
        ctx.moveTo(2.4, -25.2);
        ctx.quadraticCurveTo(4.2, -21.2, 1.8, -17.6);
        ctx.quadraticCurveTo(0.2, -13.6, -3.5, -14.8);
        ctx.quadraticCurveTo(-7.2, -15.6, -7.8, -20.2);
        ctx.quadraticCurveTo(-8.2, -24.5, -4.6, -25.8);
        ctx.quadraticCurveTo(-1.2, -24.6, 2.4, -25.2);
        ctx.closePath();
        ctx.fill();

        // Swirling wind-swept mustache curls
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(2.4, -25.6);
        ctx.quadraticCurveTo(5.6, -26.4, 5.2, -24.4);
        ctx.quadraticCurveTo(2.2, -23.2, -0.5, -24.4);
        ctx.closePath();
        ctx.fill();

        // Tailored Velvet Santa Cap, Fur Brim Band & Fluttering Snowy Pom-Pom
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.moveTo(-8.8, -29.2);
        ctx.lineTo(1.8, -30.5);
        ctx.quadraticCurveTo(-3.8, -38.8, -17.8, -36.4 + flutter * 0.45);
        ctx.quadraticCurveTo(-13, -32.2, -8.8, -29.2);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(-3.5, -30.1, 5.9, 1.9, -0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-18.2, -36.2 + flutter * 0.45, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Golden moonlit rim along Santa's cap & shoulder
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(-17, -36.3 + flutter * 0.45);
        ctx.quadraticCurveTo(-4, -36.5, 1.5, -30.5);
        ctx.stroke();

        // 4. Sculpted Ornate Victorian Sleigh Carriage + Emerald Seat Cushion + Gold Scrollwork
        // Cushioned emerald backrest peeking behind Santa
        ctx.fillStyle = '#064e3b';
        ctx.beginPath();
        ctx.ellipse(-18.5, -13.5, 4.2, 6.2, -0.32, 0, Math.PI * 2);
        ctx.fill();

        const sleighG = ctx.createLinearGradient(-48, -18, 42, 10);
        sleighG.addColorStop(0, '#881337');
        sleighG.addColorStop(0.45, '#b91c1c');
        sleighG.addColorStop(1, '#450a18');
        ctx.fillStyle = sleighG;
        ctx.strokeStyle = '#ffe28a';
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(-50, -12.5);
        ctx.bezierCurveTo(-44, 7.5, -20, 8.5, 24, 6.5);
        ctx.bezierCurveTo(40, 5.5, 44, -4.8, 38, -12.2);
        ctx.quadraticCurveTo(26, -4.5, 15, -7.8);
        ctx.quadraticCurveTo(2, -1.2, -18, -13);
        ctx.bezierCurveTo(-32, -20, -45, -17.5, -50, -12.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Embossed gold side filigree scroll & decorative carriage border studs
        ctx.strokeStyle = 'rgba(253, 224, 138, 0.78)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(-36, -6.5);
        ctx.bezierCurveTo(-24, 2.5, -6, 3.2, 18, 1.5);
        ctx.bezierCurveTo(27, 0.8, 33, -2.5, 30, -5.5);
        ctx.bezierCurveTo(28, -7, 25, -4, 27, -2.5);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-40, -11);
        ctx.bezierCurveTo(-43, -6, -34, -2, -29, -6.5);
        ctx.stroke();

        // Near-side Victorian Gold Runners + 3 S-Curved Stanchion Braces
        ctx.strokeStyle = '#f4c44e';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-52, 14);
        ctx.bezierCurveTo(-20, 17, 20, 16, 45, 13);
        ctx.bezierCurveTo(55, 11, 58, 3.2, 51, 0);
        ctx.bezierCurveTo(46.5, -1.5, 45.5, 4.2, 49.8, 4.4);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 249, 223, 0.72)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-50, 13);
        ctx.bezierCurveTo(-18, 16, 21, 15, 44.5, 12.2);
        ctx.stroke();

        ctx.strokeStyle = '#f4c44e';
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.moveTo(-31, 14.8);
        ctx.quadraticCurveTo(-29, 9.5, -24.5, 5.8);
        ctx.moveTo(-4, 15.6);
        ctx.quadraticCurveTo(-2, 10, 0, 6.8);
        ctx.moveTo(22, 14.6);
        ctx.quadraticCurveTo(23.5, 9.5, 22.5, 5.5);
        ctx.stroke();

        // 5. Santa's Foreground Extended Sleeve, Fur Cuff & Gloved Hand Holding Reins
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.moveTo(-4, -20.5);
        ctx.quadraticCurveTo(2, -17.5, 6.2, -19.5);
        ctx.lineTo(5.6, -16.4);
        ctx.quadraticCurveTo(0, -14.2, -6.5, -16.2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(5.8, -18.0, 1.35, 2.1, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#290d09';
        ctx.beginPath();
        ctx.arc(8.1, -18.2, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // 6. Dual Golden Harness Reins & Lower Trace Straps Linking Sleigh Bow to Team
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.78)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(8.8, -18.2);
        ctx.quadraticCurveTo(56, -7.5, 102, -10.5);
        ctx.quadraticCurveTo(156, -13.5, 206, -10.5);
        ctx.quadraticCurveTo(234, -12, 260, -11.5);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(244, 196, 78, 0.5)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(39, -2.5);
        ctx.quadraticCurveTo(64, 0.5, 98, -3.5);
        ctx.lineTo(254, -4.5);
        ctx.stroke();

        // 7. Hanging Brass Bow Lantern casting warm gold candle sheen
        ctx.strokeStyle = '#f4c44e';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(38, -11.5);
        ctx.quadraticCurveTo(43.5, -14.2, 43.5, -9.8);
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(42, -9.6, 3.0, 4.2);
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(42, -9.6, 3.0, 4.2);
        if (goldGlowSprite) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.52;
          ctx.drawImage(goldGlowSprite, 29, -21, 30, 30);
          ctx.restore();
        }

        // 8. 4 Detailed Galloping Reindeer in Tandem (spaced with crisp clearance)
        const speedMul = 7.8 + boost * 4.5;
        for (let r = 0; r < 4; r++) {
          const rx = 86 + r * 52;
          const stride = t * speedMul + r * 1.15;
          const ry = -6 + Math.sin(stride) * 4.6;
          drawSculptedReindeer(ctx, rx, ry, stride, t, r === 3);
        }

        ctx.restore();
      }

      function renderSeasonalScene(time, dt) {
        if (!seasonalCtx || !seasonalCanvas) return;
        const w = Math.max(1, window.innerWidth);
        const h = Math.max(1, window.innerHeight);
        const t = time * 0.001;
        const mob = w < 768;

        seasonalCtx.setTransform(seasonalDpr, 0, 0, seasonalDpr, 0, 0);
        seasonalCtx.clearRect(0, 0, w, h);

        // Soft ambient aurora-frost & golden hearth atmosphere
        if (bokehOverlay) {
          seasonalCtx.drawImage(bokehOverlay, 0, 0, w, h);
        }

        // Delicate 4-point northern star glints
        for (let i = 0; i < skyStars.length; i++) {
          const st = skyStars[i];
          const tw = 0.22 + 0.78 * Math.max(0, Math.sin(t * 2.0 + st.phase));
          drawFlareStar(seasonalCtx, st.x, st.y, st.r * (1.1 + tw * 0.8), 0.72 * tw);
        }

        // Seamless Frosted Crescent Moon Sprite (zero jagged cutout seam)
        if (seasonalMoonSprite) {
          const mx = w * (mob ? 0.24 : 0.22);
          const my = h * (mob ? 0.14 : 0.16);
          const ms = mob ? 98 : 140;
          seasonalCtx.drawImage(seasonalMoonSprite, mx - ms * 0.5, my - ms * 0.5, ms, ms);
        }

        // Painterly Moonlit Pine Tree + Additive Candlelight Bokeh on Bottom-Right
        if (seasonalTreeSprite) {
          const treeScale = mob ? 0.54 : Math.min(0.95, h / 900);
          const treeBaseX = w * (mob ? 0.82 : 0.87);
          const treeBaseY = h * (mob ? 0.90 : 0.92);
          seasonalCtx.save();
          seasonalCtx.translate(treeBaseX, treeBaseY);
          seasonalCtx.scale(treeScale, treeScale);
          seasonalCtx.drawImage(seasonalTreeSprite, -140, -328, 280, 360);

          // Additive warm 50mm fairy-light bokeh halos
          seasonalCtx.globalCompositeOperation = 'lighter';
          if (goldGlowSprite) {
            for (let i = 0; i < treeLights.length; i++) {
              const lg = treeLights[i];
              const tw = 0.52 + 0.48 * Math.sin(t * 2.6 + lg.phase);
              seasonalCtx.globalAlpha = 0.28 + tw * 0.52;
              const s = lg.r * (0.9 + tw * 0.25);
              seasonalCtx.drawImage(goldGlowSprite, lg.dx - s, lg.dy - s, s * 2, s * 2);
              seasonalCtx.fillStyle = lg.core;
              seasonalCtx.beginPath();
              seasonalCtx.arc(lg.dx, lg.dy, 1.5, 0, Math.PI * 2);
              seasonalCtx.fill();
            }

            // Crown Star + delicate vertical/horizontal anamorphic glimmer rays
            const starPulse = 1 + 0.12 * Math.sin(t * 2.8);
            seasonalCtx.globalAlpha = 0.75;
            seasonalCtx.drawImage(goldGlowSprite, -30 * starPulse, -284 - 30 * starPulse, 60 * starPulse, 60 * starPulse);
            seasonalCtx.globalAlpha = 0.42;
            const flareGrad = seasonalCtx.createLinearGradient(-46 * starPulse, -284, 46 * starPulse, -284);
            flareGrad.addColorStop(0, 'rgba(255, 248, 220, 0)');
            flareGrad.addColorStop(0.5, 'rgba(255, 248, 220, 0.95)');
            flareGrad.addColorStop(1, 'rgba(255, 248, 220, 0)');
            seasonalCtx.fillStyle = flareGrad;
            seasonalCtx.fillRect(-46 * starPulse, -284.7, 92 * starPulse, 1.4);
          }
          drawFlareStar(seasonalCtx, 0, -284, 15 * (1 + 0.1 * Math.sin(t * 2.8)), 0.96);
          seasonalCtx.restore();
        }

        // Santa's Sculpted Sleigh & Reindeer across Twilight Sky + Additive Stardust Comet Trail
        sleighBoost = Math.max(0, sleighBoost - dt * 1.4);
        const speed = (mob ? 82 : 116) * (1 + sleighBoost * 1.75);
        sleighX += speed * dt;
        const sScale = mob ? 0.68 : 1.12;
        if (sleighX > w + 160) {
          sleighX = mob ? -210 : -320;
          sleighTrail = [];
          sleighCycle++;
        }
        const skyBaseY = h * (mob ? 0.21 : 0.19);
        const skyAmp = mob ? 14 : 24;
        const sleighY = skyBaseY + Math.sin(sleighX * 0.0052) * skyAmp;
        const slope = Math.cos(sleighX * 0.0052) * skyAmp * 0.0052;
        const tiltRad = Math.atan2(slope, 1);

        if (shoutLastCycle !== sleighCycle && sleighX > w * 0.24 && sleighX < w * 0.65) {
          shoutLastCycle = sleighCycle;
          shoutLife = 1;
        }

        // Emit soft radial stardust stream behind golden runners
        if (Math.random() < 0.85) {
          sleighTrail.push({
            x: sleighX - 42 * sScale + (Math.random() - 0.5) * 8,
            y: sleighY + 11 * sScale + (Math.random() - 0.5) * 6,
            vx: -24 - Math.random() * 26,
            vy: (Math.random() - 0.5) * 14,
            life: 1,
            r: 4.5 + Math.random() * 6.5
          });
        }
        if (goldGlowSprite) {
          seasonalCtx.save();
          seasonalCtx.globalCompositeOperation = 'lighter';
          for (let i = sleighTrail.length - 1; i >= 0; i--) {
            const p = sleighTrail[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt * 1.05;
            if (p.life <= 0) {
              sleighTrail.splice(i, 1);
              continue;
            }
            const sz = p.r * (0.4 + p.life * 0.8);
            seasonalCtx.globalAlpha = p.life * p.life * 0.65;
            seasonalCtx.drawImage(goldGlowSprite, p.x - sz, p.y - sz, sz * 2, sz * 2);
          }
          seasonalCtx.restore();
        }

        drawSleighTeam(seasonalCtx, sleighX, sleighY, tiltRad, sScale, t, sleighBoost);

        // Luminous golden "Ho Ho Ho!" calligraphic whisper gliding above Santa
        if (shoutLife > 0.01) {
          shoutLife = Math.max(0, shoutLife - dt * 0.42);
          const fade = Math.sin(shoutLife * Math.PI);
          const drift = (1 - shoutLife) * (mob ? 18 : 26);
          const tx = clamp(sleighX - 22 * sScale, 28, w - 125);
          const ty = sleighY - 46 * sScale - drift;
          seasonalCtx.save();
          seasonalCtx.font = 'italic 700 ' + (mob ? 13 : 18) + "px 'Playfair Display', Georgia, serif";
          if (goldGlowSprite) {
            seasonalCtx.globalCompositeOperation = 'lighter';
            seasonalCtx.globalAlpha = fade * 0.25;
            seasonalCtx.drawImage(goldGlowSprite, tx - 14, ty - 28, 108, 42);
          }
          seasonalCtx.globalCompositeOperation = 'source-over';
          seasonalCtx.globalAlpha = fade * 0.94;
          seasonalCtx.fillStyle = '#fff3c4';
          seasonalCtx.fillText('Ho Ho Ho!', tx, ty);
          seasonalCtx.restore();
        }

        // Filmic Multi-Depth Soft-Bokeh Snowfall
        const snowRadius = mob ? 115 : 175;
        if (snowSoftSprite) {
          for (let i = snowflakes.length - 1; i >= 0; i--) {
            const sf = snowflakes[i];
            let windX = Math.sin(t * 1.15 + sf.phase) * (14 * sf.depth) + mouseCurrentX * (22 * sf.depth);
            if (pointerActive) {
              const dx = sf.x - pointerX;
              const dy = sf.y - pointerY;
              const d = Math.hypot(dx, dy);
              if (d < snowRadius && d > 0.5) {
                const f = 1 - d / snowRadius;
                windX += (dx / d) * f * 105 + clamp(pointerVX * 0.18, -75, 75) * f;
                sf.vy = lerp(sf.vy, sf.baseVy + (dy / d) * f * 75, 1 - Math.exp(-6 * dt));
              } else {
                sf.vy = lerp(sf.vy, sf.baseVy, 1 - Math.exp(-3 * dt));
              }
            } else {
              sf.vy = lerp(sf.vy, sf.baseVy, 1 - Math.exp(-3 * dt));
            }
            sf.vx = lerp(sf.vx, windX, 1 - Math.exp(-4.5 * dt));
            sf.x += sf.vx * dt;
            sf.y += sf.vy * dt;

            if (sf.temp && (sf.y > h + 24 || sf.x < -30 || sf.x > w + 30)) {
              snowflakes.splice(i, 1);
              continue;
            }
            if (sf.y > h + 24) { sf.y = -24; sf.x = Math.random() * w; }
            if (sf.x < -28) sf.x = w + 28;
            if (sf.x > w + 28) sf.x = -28;

            seasonalCtx.globalAlpha = sf.alpha;
            seasonalCtx.drawImage(snowSoftSprite, sf.x - sf.r, sf.y - sf.r, sf.r * 2, sf.r * 2);
          }
          seasonalCtx.globalAlpha = 1;
        }
      }

      // ---------- MEDIA STUDIO: EXTRACT & LIVE FRAMING ----------
      let currentVideoFile = null;
      let pendingSlotTarget = null;

      function seekVideo(video, timeSec) {
        return new Promise((resolve, reject) => {
          const onSeeked = () => {
            video.removeEventListener('seeked', onSeeked);
            video.removeEventListener('error', onErr);
            resolve();
          };
          const onErr = (e) => {
            video.removeEventListener('seeked', onSeeked);
            video.removeEventListener('error', onErr);
            reject(e);
          };
          video.addEventListener('seeked', onSeeked);
          video.addEventListener('error', onErr);
          video.currentTime = clamp(timeSec, 0, Math.max(0, (video.duration || 15) - 0.05));
        });
      }

      function cropFromVideo(video, rect, maxW) {
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        const sx = Math.round(rect[0] * vw);
        const sy = Math.round(rect[1] * vh);
        const sw = Math.max(1, Math.round(rect[2] * vw));
        const sh = Math.max(1, Math.round(rect[3] * vh));
        const scale = Math.min(1, (maxW || 480) / sw);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(sw * scale));
        canvas.height = Math.max(1, Math.round(sh * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/jpeg', 0.9);
      }

      function cropCenterBoxFromVideo(video, cxNorm, cyNorm, wNorm, hNorm, outSize) {
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        const sw = Math.max(1, Math.round(wNorm * vw * 0.88));
        const sh = Math.max(1, Math.round(hNorm * vh * 0.88));
        const sx = clamp(Math.round(cxNorm * vw - sw / 2), 0, Math.max(0, vw - sw));
        const sy = clamp(Math.round(cyNorm * vh - sh / 2), 0, Math.max(0, vh - sh));
        const canvas = document.createElement('canvas');
        canvas.width = outSize || 320;
        canvas.height = outSize || 320;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/jpeg', 0.92);
      }

      async function extractFromVideoFile(file) {
        currentVideoFile = file;
        const reBtn = document.getElementById('re-extract-btn');
        if (reBtn) reBtn.disabled = false;

        const progWrap = document.getElementById('extract-progress-wrap');
        const statusEl = document.getElementById('extract-status-text');
        const pctEl = document.getElementById('extract-pct-text');
        const barEl = document.getElementById('extract-bar');
        if (progWrap) progWrap.classList.remove('hidden');

        const setProg = (pct, msg) => {
          if (barEl) barEl.style.width = pct + '%';
          if (pctEl) pctEl.textContent = pct + '%';
          if (statusEl) statusEl.textContent = msg;
        };

        setProg(10, 'Loading ' + file.name + '...');
        const url = URL.createObjectURL(file);
        const video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.preload = 'auto';
        video.src = url;

        try {
          await new Promise((res, rej) => {
            video.onloadedmetadata = res;
            video.onerror = rej;
          });

          const nudge = parseFloat((document.getElementById('nudge-slider') || {}).value) || 0;
          const memTimes = [2.0, 3.2];

          for (let i = 0; i < memTimes.length; i++) {
            const baseT = memTimes[i];
            setProg(22 + i * 25, 'Extracting Memory Wall photos @ ' + (baseT + nudge).toFixed(2) + 's...');
            await seekVideo(video, baseT + nudge);
            MEMORY_SCENES.forEach((m, idx) => {
              if (m.t === baseT) {
                MEDIA_STORE.photos['photo_' + idx] = cropFromVideo(video, m.crop, 500);
              }
            });
          }

          setProg(76, 'Extracting Center Emblem & 13 Chapter Logos @ ' + (6.45 + nudge).toFixed(2) + 's...');
          await seekVideo(video, 6.45 + nudge);

          MEDIA_STORE.centerLogo = cropCenterBoxFromVideo(video, 0.498, 0.495, 0.19, 0.32, 340);
          for (let i = 0; i < SOCIETIES.length; i++) {
            const soc = SOCIETIES[i];
            const dataUrl = cropCenterBoxFromVideo(video, soc.cx, soc.cy, soc.cw, soc.ch, 320);
            MEDIA_STORE.logos[soc.id] = dataUrl;
            const autoColor = await detectCornerBackground(dataUrl);
            if (autoColor) getFraming(soc.id, soc.bg).matBg = autoColor;
          }

          setProg(100, '✓ Extracted 12 photos, center emblem & 13 logos!');
          await saveMediaToDB();
          refreshAllVisuals();
        } catch (err) {
          setProg(0, 'Could not decode video in this browser. Use the "Logos, Photos & Live Framing" tab to upload images directly.');
        } finally {
          try { URL.revokeObjectURL(url); } catch (e) { }
        }
      }

      function renderExtractedPreviews() {
        const sec = document.getElementById('extracted-preview-section');
        const lGrid = document.getElementById('extracted-logos-grid');
        const pGrid = document.getElementById('extracted-photos-grid');
        if (!sec || !lGrid || !pGrid) return;

        const hasAny = Object.keys(MEDIA_STORE.logos).length > 0 || Object.keys(MEDIA_STORE.photos).length > 0 || !!MEDIA_STORE.centerLogo;
        if (!hasAny) {
          sec.classList.add('hidden');
          return;
        }

        sec.classList.remove('hidden');
        lGrid.innerHTML = '';
        if (MEDIA_STORE.centerLogo) {
          lGrid.innerHTML += '<div class="aspect-square rounded-full overflow-hidden border-2 border-[#f4c44e] p-1 bg-[#fffdf7]"><img src="' + MEDIA_STORE.centerLogo + '" class="w-full h-full object-contain" /></div>';
        }
        SOCIETIES.forEach((s) => {
          const u = MEDIA_STORE.logos[s.id];
          if (u) {
            const f = getFraming(s.id, s.bg);
            lGrid.innerHTML += '<div class="aspect-square rounded-lg overflow-hidden border border-[#f4c44e]/70 p-1" style="background:' + (f.matBg || s.bg) + '"><img src="' + u + '" class="w-full h-full object-contain" /></div>';
          }
        });

        pGrid.innerHTML = '';
        MEMORY_SCENES.forEach((m, i) => {
          const u = MEDIA_STORE.photos['photo_' + i];
          if (u) {
            pGrid.innerHTML += '<div class="aspect-video rounded-lg overflow-hidden border border-white/20"><img src="' + u + '" class="w-full h-full object-cover" /></div>';
          }
        });
      }

      function createLogoFramingCard(key, label, defaultBg, imgUrl, isCircle) {
        const f = getFraming(key, defaultBg);
        const card = document.createElement('div');
        card.className = 'p-3.5 rounded-xl bg-white/[0.04] border border-white/15 flex gap-3.5 items-center';

        const shapeCls = isCircle ? 'rounded-full' : 'rounded-xl';
        const innerShapeCls = isCircle ? 'rounded-full' : 'rounded-lg';

        card.innerHTML =
          '<div class="shrink-0 flex flex-col items-center gap-1.5">' +
          '<button type="button" class="upload-trigger relative w-20 h-20 ' + shapeCls + ' p-1 cursor-pointer group" style="background:linear-gradient(135deg,#fff3b0,#d99b26,#8f5b09,#f7d154);">' +
          '<div class="preview-mat w-full h-full ' + innerShapeCls + ' p-[12%] flex items-center justify-center overflow-hidden" style="background:' + (f.matBg || defaultBg) + '">' +
          (imgUrl
            ? '<img src="' + imgUrl + '" class="preview-img tile-logo-img" style="' + buildImgStyle(key, defaultBg) + '" />'
            : '<span class="text-[10px] font-hud text-amber-500 font-bold text-center leading-tight">Upload<br/>Logo</span>') +
          '</div>' +
          '<div class="absolute inset-0 ' + shapeCls + ' bg-black/55 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-[10px] font-bold text-white">Replace</div>' +
          '</button>' +
          '<button type="button" class="reset-one-btn text-[10px] text-amber-300/80 hover:text-white underline cursor-pointer">Reset</button>' +
          '</div>' +
          '<div class="flex-1 min-w-0 space-y-2 text-[11px]">' +
          '<div class="flex items-center justify-between gap-2">' +
          '<div class="font-hud font-bold text-[#ffe28a] truncate">' + label + '</div>' +
          '<select class="fit-select bg-[#280b17] border border-amber-400/30 rounded px-1.5 py-0.5 text-[10px] text-amber-100">' +
          '<option value="contain"' + (f.fit !== 'cover' ? ' selected' : '') + '>Contain</option>' +
          '<option value="cover"' + (f.fit === 'cover' ? ' selected' : '') + '>Cover</option>' +
          '</select>' +
          '</div>' +
          '<div class="grid grid-cols-3 gap-2">' +
          '<label class="block"><span class="text-[10px] text-amber-200/75">Zoom <b class="z-val">' + f.zoom + '%</b></span><input type="range" min="50" max="140" value="' + f.zoom + '" class="zoom-slider w-full accent-[#f4c44e]" /></label>' +
          '<label class="block"><span class="text-[10px] text-amber-200/75">Pan X <b class="x-val">' + f.panX + '%</b></span><input type="range" min="-35" max="35" value="' + f.panX + '" class="panx-slider w-full accent-[#f4c44e]" /></label>' +
          '<label class="block"><span class="text-[10px] text-amber-200/75">Pan Y <b class="y-val">' + f.panY + '%</b></span><input type="range" min="-35" max="35" value="' + f.panY + '" class="pany-slider w-full accent-[#f4c44e]" /></label>' +
          '</div>' +
          '<div class="flex items-center gap-2 flex-wrap">' +
          '<label class="flex items-center gap-1.5 text-[10px] text-amber-200/80">Mat Color: <input type="color" value="' + (f.matBg && f.matBg.startsWith('#') ? f.matBg : defaultBg) + '" class="mat-color-picker w-6 h-5 rounded border border-white/20 bg-transparent cursor-pointer" /></label>' +
          '<button type="button" class="auto-edge-btn px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] text-[#ffe28a] border border-amber-400/30 cursor-pointer">Auto Match Edge</button>' +
          '</div>' +
          '</div>';

        const applyLive = () => {
          buildCircuitMandala();
          buildSocietyTiles();
          saveMediaToDB();
        };

        const previewImg = card.querySelector('.preview-img');
        const previewMat = card.querySelector('.preview-mat');
        const colorInput = card.querySelector('.mat-color-picker');

        card.querySelector('.upload-trigger').addEventListener('click', () => {
          pendingSlotTarget = isCircle ? { type: 'center' } : { type: 'logo', id: key, defaultBg: defaultBg };
          const inp = document.getElementById('single-slot-file-input');
          if (inp) inp.click();
        });

        card.querySelector('.zoom-slider').addEventListener('input', (e) => {
          f.zoom = Number(e.target.value);
          card.querySelector('.z-val').textContent = f.zoom + '%';
          if (previewImg) previewImg.setAttribute('style', buildImgStyle(key, defaultBg));
          applyLive();
        });
        card.querySelector('.panx-slider').addEventListener('input', (e) => {
          f.panX = Number(e.target.value);
          card.querySelector('.x-val').textContent = f.panX + '%';
          if (previewImg) previewImg.setAttribute('style', buildImgStyle(key, defaultBg));
          applyLive();
        });
        card.querySelector('.pany-slider').addEventListener('input', (e) => {
          f.panY = Number(e.target.value);
          card.querySelector('.y-val').textContent = f.panY + '%';
          if (previewImg) previewImg.setAttribute('style', buildImgStyle(key, defaultBg));
          applyLive();
        });
        card.querySelector('.fit-select').addEventListener('change', (e) => {
          f.fit = e.target.value;
          if (previewImg) previewImg.setAttribute('style', buildImgStyle(key, defaultBg));
          applyLive();
        });
        colorInput.addEventListener('input', (e) => {
          f.matBg = e.target.value;
          if (previewMat) previewMat.style.background = f.matBg;
          applyLive();
        });
        card.querySelector('.auto-edge-btn').addEventListener('click', async () => {
          const src = isCircle ? MEDIA_STORE.centerLogo : MEDIA_STORE.logos[key];
          if (!src) return;
          const sampled = await detectCornerBackground(src);
          if (sampled) {
            f.matBg = sampled;
            if (previewMat) previewMat.style.background = sampled;
            if (colorInput) colorInput.value = sampled;
            applyLive();
          }
        });
        card.querySelector('.reset-one-btn').addEventListener('click', () => {
          MEDIA_STORE.framing[key] = defaultFraming(defaultBg);
          applyLive();
          renderManualGrids();
        });

        return card;
      }

      function renderManualGrids() {
        const lGrid = document.getElementById('manual-logos-grid');
        const pGrid = document.getElementById('manual-photos-grid');
        if (!lGrid || !pGrid) return;

        lGrid.innerHTML = '';
        pGrid.innerHTML = '';

        lGrid.appendChild(createLogoFramingCard('center', 'Center · BMSCE IEEE Medallion', '#fffdf7', MEDIA_STORE.centerLogo, true));
        SOCIETIES.forEach((s) => {
          lGrid.appendChild(createLogoFramingCard(s.id, s.name, s.bg, MEDIA_STORE.logos[s.id], false));
        });

        MEMORY_SCENES.forEach((m, i) => {
          const u = MEDIA_STORE.photos['photo_' + i];
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-left cursor-pointer space-y-1';
          btn.innerHTML =
            '<div class="w-full aspect-video rounded-lg overflow-hidden bg-white/10 flex items-center justify-center">' +
            (u ? '<img src="' + u + '" class="w-full h-full object-cover" />' : '<span class="text-[10px] text-amber-200/70">Photo ' + (i + 1) + '</span>') +
            '</div>' +
            '<div class="text-[10px] font-hud text-amber-100/90 truncate">' + m.title + '</div>';
          btn.addEventListener('click', () => {
            pendingSlotTarget = { type: 'photo', idx: i };
            const inp = document.getElementById('single-slot-file-input');
            if (inp) inp.click();
          });
          pGrid.appendChild(btn);
        });
      }

      function refreshAllVisuals() {
        buildMemoryWall();
        buildCircuitMandala();
        buildSocietyTiles();
        renderManualGrids();
        renderExtractedPreviews();

        const hasReal = Object.keys(MEDIA_STORE.logos).length > 0 || Object.keys(MEDIA_STORE.photos).length > 0 || !!MEDIA_STORE.centerLogo;
        const lbl = document.getElementById('media-btn-label');
        if (lbl) lbl.textContent = hasReal ? 'Media & Logos ✓' : 'Media & Logos';
      }

      function exportStandaloneHTML() {
        try {
          const payload = JSON.stringify(MEDIA_STORE).replace(/<\/script/gi, '<\\/script');
          const docClone = document.documentElement.cloneNode(true);
          const scriptEl = docClone.querySelector('#embedded-media-script');
          if (scriptEl) {
            scriptEl.textContent = 'window.__EMBEDDED_MEDIA__ = ' + payload + ';';
          }
          const htmlString = '<!DOCTYPE html>\n' + docClone.outerHTML;
          const blob = new Blob([htmlString], { type: 'text/html;charset=utf-8' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'BMSCE-IEEE-WEEK-2026-Standalone.html';
          a.click();
          setTimeout(() => { try { URL.revokeObjectURL(a.href); } catch (e) { } }, 1500);

          const toast = document.getElementById('studio-toast');
          if (toast) {
            toast.textContent = '✓ Downloaded standalone HTML!';
            toast.classList.remove('hidden');
            setTimeout(() => toast.classList.add('hidden'), 3000);
          }
        } catch (e) { }
      }

      // ---------- EVENT BINDINGS ----------
      function bindInteractions() {
        // Cursor tracking for parallax, clouds, grass & levitating points
        const updatePointer = (cx, cy) => {
          pointerX = cx;
          pointerY = cy;
          pointerActive = true;
          pointerLastMove = performance.now();
          mouseTargetX = (cx / Math.max(1, window.innerWidth) - 0.5) * 2;
          mouseTargetY = (cy / Math.max(1, window.innerHeight) - 0.5) * 2;
        };
        window.addEventListener('mousemove', (e) => updatePointer(e.clientX, e.clientY), { passive: true });
        document.addEventListener('mouseleave', () => { pointerActive = false; });
        let seasonalKeyBuf = '';
        let seasonalTapTimes = [];
        const burstAt = (e) => {
          // Hidden multi-tap unlock on top-left cloud contour
          if (DOM.cloudLeftWrap) {
            const cr = DOM.cloudLeftWrap.getBoundingClientRect();
            if (e.clientX >= cr.left - 10 && e.clientX <= cr.right + 10 && e.clientY >= cr.top - 10 && e.clientY <= cr.bottom + 10) {
              const now = performance.now();
              seasonalTapTimes = seasonalTapTimes.filter((ts) => now - ts < 2200);
              seasonalTapTimes.push(now);
              if (seasonalTapTimes.length >= 5) {
                seasonalTapTimes = [];
                setSeasonalMode(!seasonalActive);
              }
            }
          }
          if (seasonalActive) {
            spawnSnowBurst(e.clientX, e.clientY, 16);
            sleighBoost = 1;
            shoutLife = 1;
          }
          // Gentle spark, bush & cloud ripple on click/tap
          for (let i = 0; i < sparks.length; i++) {
            const s = sparks[i];
            const dx = s.x - e.clientX;
            const dy = s.y - e.clientY;
            const dist = Math.hypot(dx, dy);
            if (dist < 200 && dist > 0.5) {
              const burst = (1 - dist / 200) * 260;
              s.vx += (dx / dist) * burst;
              s.vy += (dy / dist) * burst;
              s.glow = Math.max(s.glow, 0.9);
            }
          }
          const w = Math.max(1, window.innerWidth);
          const h = Math.max(1, window.innerHeight);
          const geom = getWaveLayerGeometry(w, h);
          const scaleX = geom.containerW / geom.vbW;
          const scaleY = geom.layerH / 720;
          for (let i = 0; i < waveBushes.length; i++) {
            const b = waveBushes[i];
            const meta = waveLayerMeta[b.layerIdx] || waveLayerMeta[0];
            const sx = geom.baseLeftPx + meta.swayX + b.baseCx * scaleX;
            const sy = geom.baseTopPx + meta.currentY * 0.01 * h + (b.baseCy - b.r * 0.42) * scaleY;
            const dx = sx - e.clientX;
            const dy = sy - e.clientY;
            const dist = Math.hypot(dx, dy);
            if (dist < 280 && dist > 0.5) {
              const f = 1 - dist / 280;
              b.vx += (dx / dist) * f * 210;
              b.vy += 65 * f;
              b.glow = Math.max(b.glow, f * 0.9);
            }
          }
          for (let i = 0; i < waveClouds.length; i++) {
            const c = waveClouds[i];
            const meta = waveLayerMeta[c.layerIdx] || waveLayerMeta[0];
            const sx = geom.baseLeftPx + meta.swayX + c.baseCx * scaleX;
            const sy = geom.baseTopPx + meta.currentY * 0.01 * h + c.baseCy * scaleY;
            const dx = sx - e.clientX;
            const dy = sy - e.clientY;
            const dist = Math.hypot(dx, dy);
            if (dist < 260 && dist > 0.5) {
              const f = 1 - dist / 260;
              c.vx += (dx / dist) * f * 230;
              c.vy -= 85 * f;
              c.glow = Math.max(c.glow, f * 0.9);
            }
          }
        };

        // Mouse reacts on press; touch only on a real tap, never on the start of a swipe
        let tapStart = null;
        window.addEventListener('pointerdown', (e) => {
          updatePointer(e.clientX, e.clientY);
          // Touching or clicking the scene hands it to you: the intro's auto-play stops (a swipe alone was needed before)
          if (introFinished && autoCruiseActive) { autoCruiseActive = false; updateCruiseUI(); }
          if (e.pointerType === 'mouse') burstAt(e);
          else tapStart = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
        }, { passive: true });
        window.addEventListener('pointerup', (e) => {
          if (!tapStart || tapStart.id !== e.pointerId) return;
          const isTap = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) < 10 && performance.now() - tapStart.t < 500;
          tapStart = null;
          if (isTap) burstAt(e);
        }, { passive: true });
        window.addEventListener('pointercancel', () => { tapStart = null; }, { passive: true });

        // Wheel / Trackpad smooth scroll
        window.addEventListener('wheel', (e) => {
          if (modalOpen) return;
          if (!introFinished) {
            finishIntroSequence(false);
            return;
          }
          if (autoCruiseActive) { autoCruiseActive = false; updateCruiseUI(); }
          lastInputAt = performance.now();
          targetProgress = clamp(targetProgress + e.deltaY * 0.00023, 0, 1);
        }, { passive: true });

        // Touch drag smooth scroll
        let lastTouchY = null;
        window.addEventListener('touchstart', (e) => {
          if (modalOpen) return;
          if (e.touches && e.touches[0]) {
            touchHeld = true;
            lastTouchY = e.touches[0].clientY;
            updatePointer(e.touches[0].clientX, e.touches[0].clientY);
          }
        }, { passive: true });

        window.addEventListener('touchmove', (e) => {
          if (modalOpen || lastTouchY === null || window.__v3TransitionStarted) return;
          if (!introFinished) {
            finishIntroSequence(false);
            lastTouchY = null;
            return;
          }
          if (autoCruiseActive) { autoCruiseActive = false; updateCruiseUI(); }
          const curY = e.touches[0].clientY;
          updatePointer(e.touches[0].clientX, curY);
          const dy = lastTouchY - curY;
          lastTouchY = curY;
          lastInputAt = performance.now();
          targetProgress = clamp(targetProgress + dy * 0.0014, 0, 1);
        }, { passive: true });

        const onTouchDone = () => { lastTouchY = null; touchHeld = false; };
        window.addEventListener('touchend', onTouchDone, { passive: true });
        window.addEventListener('touchcancel', onTouchDone, { passive: true });

        // Keyboard navigation + stealth code listener
        window.addEventListener('keydown', (e) => {
          const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
          if (e.key === 'Escape' && seasonalActive) {
            setSeasonalMode(false);
            return;
          }
          if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key && e.key.length === 1) {
            seasonalKeyBuf = (seasonalKeyBuf + e.key.toLowerCase()).slice(-8);
            if (seasonalKeyBuf.endsWith('dec25')) {
              seasonalKeyBuf = '';
              setSeasonalMode(!seasonalActive);
              return;
            }
          }
          if (modalOpen) return;
          if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Space', ' '].includes(e.key)) {
            if (!introFinished) { finishIntroSequence(false); return; }
            if (autoCruiseActive) { autoCruiseActive = false; updateCruiseUI(); }
            lastInputAt = performance.now();
            if (e.key === 'ArrowDown' || e.key === ' ' || e.key === 'Space') targetProgress = clamp(targetProgress + 0.038, 0, 1);
            else if (e.key === 'ArrowUp') targetProgress = clamp(targetProgress - 0.038, 0, 1);
            else if (e.key === 'PageDown') targetProgress = clamp(targetProgress + 0.13, 0, 1);
            else if (e.key === 'PageUp') targetProgress = clamp(targetProgress - 0.13, 0, 1);
          }
        });

        // Intro & HUD buttons
        const skipBtn = document.getElementById('skip-intro-btn');
        if (skipBtn) skipBtn.addEventListener('click', () => finishIntroSequence(true));

        const replayBtn = document.getElementById('replay-intro-btn');
        if (replayBtn) replayBtn.addEventListener('click', () => {
          targetProgress = 0;
          currentProgress = 0;
          playIntroSequence();
        });

        const homeBtn = document.getElementById('hud-home-btn');
        if (homeBtn) homeBtn.addEventListener('click', () => scrollToChapter(0));

        const cruiseBtn = document.getElementById('auto-cruise-btn');
        if (cruiseBtn) cruiseBtn.addEventListener('click', () => {
          autoCruiseActive = !autoCruiseActive;
          if (autoCruiseActive && targetProgress >= 0.98) targetProgress = 0;
          updateCruiseUI();
        });

        document.querySelectorAll('.chapter-dot').forEach((dot) => {
          dot.addEventListener('click', () => scrollToChapter(Number(dot.dataset.chapter)));
        });

        // Media Studio Modal
        const studioModal = document.getElementById('media-studio-modal');
        const openStudio = () => { modalOpen = true; studioModal.classList.remove('hidden'); studioModal.classList.add('flex'); };
        const closeStudio = () => { modalOpen = false; studioModal.classList.add('hidden'); studioModal.classList.remove('flex'); };

        const openStudioBtn = document.getElementById('open-media-studio-btn');
        if (openStudioBtn) openStudioBtn.addEventListener('click', openStudio);
        const closeStudioBtn = document.getElementById('close-media-studio');
        if (closeStudioBtn) closeStudioBtn.addEventListener('click', closeStudio);
        if (studioModal) studioModal.addEventListener('click', (e) => { if (e.target === studioModal) closeStudio(); });

        const tabExt = document.getElementById('tab-extract');
        const tabFrm = document.getElementById('tab-framing');
        const panExt = document.getElementById('panel-extract');
        const panFrm = document.getElementById('panel-framing');
        const activeCls = 'px-4 py-2 text-xs font-hud font-bold rounded-t-lg bg-[#f4c44e] text-[#2a1405] cursor-pointer';
        const idleCls = 'px-4 py-2 text-xs font-hud font-semibold rounded-t-lg bg-white/5 text-amber-200/80 hover:bg-white/10 cursor-pointer';

        tabExt.addEventListener('click', () => {
          panExt.classList.remove('hidden'); panFrm.classList.add('hidden');
          tabExt.className = activeCls; tabFrm.className = idleCls;
        });
        tabFrm.addEventListener('click', () => {
          panFrm.classList.remove('hidden'); panExt.classList.add('hidden');
          tabFrm.className = activeCls; tabExt.className = idleCls;
        });

        // Video file input & drag/drop
        const vidInput = document.getElementById('video-file-input');
        const dropzone = document.getElementById('video-dropzone');
        vidInput.addEventListener('change', (e) => {
          if (e.target.files && e.target.files[0]) extractFromVideoFile(e.target.files[0]);
        });
        dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('bg-white/10'); });
        dropzone.addEventListener('dragleave', () => dropzone.classList.remove('bg-white/10'));
        dropzone.addEventListener('drop', (e) => {
          e.preventDefault(); dropzone.classList.remove('bg-white/10');
          if (e.dataTransfer.files && e.dataTransfer.files[0]) extractFromVideoFile(e.dataTransfer.files[0]);
        });

        const nudgeSlider = document.getElementById('nudge-slider');
        nudgeSlider.addEventListener('input', (e) => {
          document.getElementById('nudge-val').textContent = parseFloat(e.target.value).toFixed(2) + 's';
        });
        document.getElementById('re-extract-btn').addEventListener('click', () => {
          if (currentVideoFile) extractFromVideoFile(currentVideoFile);
        });

        // Single slot image upload
        document.getElementById('single-slot-file-input').addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file || !pendingSlotTarget) return;
          const reader = new FileReader();
          reader.onload = async () => {
            if (pendingSlotTarget.type === 'center') {
              MEDIA_STORE.centerLogo = reader.result;
            } else if (pendingSlotTarget.type === 'logo') {
              MEDIA_STORE.logos[pendingSlotTarget.id] = reader.result;
              const autoColor = await detectCornerBackground(reader.result);
              if (autoColor) getFraming(pendingSlotTarget.id, pendingSlotTarget.defaultBg).matBg = autoColor;
            } else if (pendingSlotTarget.type === 'photo') {
              MEDIA_STORE.photos['photo_' + pendingSlotTarget.idx] = reader.result;
            }
            await saveMediaToDB();
            refreshAllVisuals();
          };
          reader.readAsDataURL(file);
          e.target.value = '';
        });

        document.getElementById('reset-media-btn').addEventListener('click', async () => {
          await clearMediaDB();
          refreshAllVisuals();
        });
        document.getElementById('export-standalone-btn').addEventListener('click', exportStandaloneHTML);

        // Registration Slide-Out Drawer
        const setModalLock = (locked) => {
          document.documentElement.classList.toggle('modal-open', locked);
          document.body.classList.toggle('modal-open', locked);
        };
        const regModal = document.getElementById('register-modal');
        const regBackdrop = document.getElementById('reg-drawer-backdrop');
        const openReg = (preselect) => {
          modalOpen = true;
          setModalLock(true);
          if (regBackdrop) {
            regBackdrop.classList.add('active');
            regBackdrop.setAttribute('aria-hidden', 'false');
          }
          if (regModal) {
            regModal.classList.add('active');
            regModal.setAttribute('aria-hidden', 'false');
          }
          window.dispatchEvent(new CustomEvent('v6:open-reg', { detail: preselect || null }));
        };
        const closeReg = () => {
          modalOpen = false;
          setModalLock(false);
          if (regBackdrop) {
            regBackdrop.classList.remove('active');
            regBackdrop.setAttribute('aria-hidden', 'true');
          }
          if (regModal) {
            regModal.classList.remove('active');
            regModal.setAttribute('aria-hidden', 'true');
          }
        };
        window.__openRegisterModal = openReg;

        // Register / Schedule go to the real schedule on the main page, where every event has its Register button
        // (the static drawers in the markup hold placeholder content and no working form).
        const goToSchedule = () => {
          if (typeof window.__triggerV3HeroTransition === 'function') window.__triggerV3HeroTransition(true, 'ieee-schedule');
        };

        document.getElementById('hud-register-btn').addEventListener('click', goToSchedule);
        document.getElementById('finale-register-btn').addEventListener('click', goToSchedule);
        document.getElementById('close-reg-modal').addEventListener('click', closeReg);
        if (regBackdrop) regBackdrop.addEventListener('click', closeReg);

        // Schedule Drawer
        const schedDrawer = document.getElementById('schedule-drawer');
        const closeSched = () => { modalOpen = false; setModalLock(false); schedDrawer.classList.add('hidden'); schedDrawer.classList.remove('flex'); };

        document.getElementById('hud-schedule-btn').addEventListener('click', goToSchedule);
        document.getElementById('finale-schedule-btn').addEventListener('click', goToSchedule);
        document.getElementById('close-schedule-drawer').addEventListener('click', closeSched);
        schedDrawer.addEventListener('click', (e) => { if (e.target === schedDrawer) closeSched(); });
        document.getElementById('drawer-to-register-btn').addEventListener('click', () => { closeSched(); goToSchedule(); });

        document.addEventListener('keydown', (e) => {
          if (e.key !== 'Escape') return;
          if (regModal && regModal.classList.contains('active')) closeReg();
          else if (!schedDrawer.classList.contains('hidden')) closeSched();
          else if (studioModal && !studioModal.classList.contains('hidden')) closeStudio();
        });

        window.addEventListener('resize', resizeSparkCanvas);
      }

      // ---------- IMMEDIATE BOOT (NO BLOCKING ON FONTS OR DB) ----------
      function boot() {
        cacheDOMRefs();
        buildLaptopKeyboard();
        buildWaveLayers();
        refreshAllVisuals();
        initSparks();
        bindInteractions();
        if (window.__v6Env.shouldSkipIntro()) {
          // Already seen this session (or hash / ?skipintro=1 / reduced motion): go straight to the main page
          introFinished = true;
          const introOverlay = document.getElementById('intro-overlay');
          if (introOverlay) { introOverlay.style.display = 'none'; introOverlay.style.opacity = '0'; }
          setTimeout(() => {
            if (typeof window.__triggerV3HeroTransition === 'function') window.__triggerV3HeroTransition(true);
          }, 0);
        } else {
          playIntroSequence();
        }
        cinematicRafId = requestAnimationFrame(animate);
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden && !cinematicPaused && !cinematicRafId) {
            lastFrameTime = 0;
            cinematicRafId = requestAnimationFrame(animate);
          }
        });

        // Hydrate any saved media asynchronously without blocking initial render
        loadMediaFromDB().then((loaded) => {
          if (loaded) refreshAllVisuals();
        }).catch(() => { });
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
      } else {
        boot();
      }
    })();

// =========================================================================
// PART 2: SCROLL -> V3 HERO MORPH + VOLUMETRIC MIST + WEBGL2 + EVENTS
// =========================================================================
(() => {
  const cinematicRoot = document.getElementById("cinematic-experience");
  const v3Root = document.getElementById("v3-experience");
  const morphTitle = document.getElementById("scroll-morph-title");
  const scrollTitleBlock = document.getElementById("scroll-title-block");
  const scrollIeeeText = document.getElementById("scroll-ieee-text");
  const pageWrapper = document.querySelector(".page-wrapper");

  const measureCanvas = document.createElement("canvas");
  const measureCtx = measureCanvas.getContext("2d");

  // Hero wordmark layout. Portrait phones stack "IEEE" over "WEEK" so the lockup fills the screen.
  // The WebGL text texture, its shader box and the DOM fly-in bridge all read this so they line up.
  // aspect = box height / width; mainY, subY = line centres as a fraction of box height;
  // lineGap = distance between the two stacked line centres (fraction of box height).
  function heroWordmarkLayout() {
    const stacked = window.innerWidth < 768 && window.innerHeight > window.innerWidth;
    return stacked
      ? { stacked, aspect: 0.95, fit: "WEEK", fitWidth: 0.84, mainY: 0.43, lineGap: 0.3, subY: 0.85 }
      : { stacked, aspect: 0.42, fit: "IEEE WEEK", fitWidth: 0.76, mainY: 0.42, lineGap: 0, subY: 0.74 };
  }

  let transitionTimers = [];
  let wordmarkAlpha = 0.0;
  let wordmarkAlphaAnim = null;

  function clearTransitionTimers() {
    transitionTimers.forEach((id) => clearTimeout(id));
    transitionTimers = [];
    if (wordmarkAlphaAnim !== null) {
      cancelAnimationFrame(wordmarkAlphaAnim);
      wordmarkAlphaAnim = null;
    }
  }

  function syncMorphTitleToWebGLTarget() {
    const heroCanvas = document.getElementById("hero-canvas");
    if (!morphTitle || !heroCanvas || !measureCtx) return null;

    const rect = heroCanvas.getBoundingClientRect();
    const cssW = rect.width || window.innerWidth;
    const cssH = rect.height || window.innerHeight;
    const layout = heroWordmarkLayout();
    const boxH = cssW * layout.aspect;

    const dpr = Math.min(window.devicePixelRatio||1,1.5);
    const texW = Math.max(512, Math.min(2048, window.innerWidth * dpr));
    const scaleToCss = cssW / texW;

    let texFontSize = texW * 0.16;
    measureCtx.font = `800 ${texFontSize}px "Cinzel", serif`;
    const measured = measureCtx.measureText(layout.fit).width || 1;
    texFontSize = texFontSize * ((texW * layout.fitWidth) / measured);

    const mainFontPx = texFontSize * scaleToCss;
    const texSubSize = Math.max(14, texFontSize * 0.22);
    const subFontPx = texSubSize * scaleToCss;
    const lineGapPx = texSubSize * 0.85 * scaleToCss;
    const lineLenPx = texSubSize * 2.2 * scaleToCss;
    const lineWidthPx = Math.max(1.5, texSubSize * 0.08) * scaleToCss;

    const centerX = rect.left + cssW * 0.5;
    const centerY = rect.top + cssH * 0.5;

    morphTitle.style.left = `${centerX}px`;
    morphTitle.style.top = `${centerY}px`;
    morphTitle.style.width = `${cssW}px`;
    morphTitle.style.height = `${boxH}px`;

    const mainEl = morphTitle.querySelector(".morph-main");
    const subRowEl = morphTitle.querySelector(".morph-sub-row");
    const subEl = morphTitle.querySelector(".morph-sub");
    const lineEls = morphTitle.querySelectorAll(".morph-sub-line");

    if (mainEl) {
      mainEl.style.fontSize = `${mainFontPx}px`;
      mainEl.innerHTML = layout.stacked ? "IEEE<br>WEEK" : "IEEE WEEK";
      mainEl.style.top = `${layout.mainY * 100}%`;
      // The canvas centres its text on the font's "middle" baseline; a CSS line box sits ~7.5% of the font size lower.
      // Without this lift the flying wordmark lands 8-20px below the WebGL one and visibly jumps when they swap.
      mainEl.style.marginTop = `${(-0.075 * mainFontPx).toFixed(2)}px`;
      mainEl.style.textAlign = "center";
      mainEl.style.lineHeight = layout.stacked ? `${(layout.lineGap * boxH) / mainFontPx}` : "";
    }
    if (subRowEl) {
      subRowEl.style.gap = `${lineGapPx}px`;
      subRowEl.style.top = `${layout.subY * 100}%`;
    }
    if (subEl) {
      subEl.style.fontSize = `${subFontPx}px`;
      // Same line-box vs canvas-"middle" difference as the main wordmark (the rules beside it stay put)
      subEl.style.position = "relative";
      subEl.style.top = `${(-0.082 * subFontPx).toFixed(2)}px`;
    }
    lineEls.forEach((line) => {
      line.style.width = `${lineLenPx}px`;
      line.style.height = `${lineWidthPx}px`;
    });

    return {
      centerX,
      mainCenterY: centerY + (layout.mainY - 0.5) * boxH,
      mainWidth: cssW * layout.fitWidth,
    };
  }

  function animateWordmarkAlpha(fromVal, toVal, durationMs) {
    if (wordmarkAlphaAnim !== null) {
      cancelAnimationFrame(wordmarkAlphaAnim);
      wordmarkAlphaAnim = null;
    }
    const start = performance.now();
    function tick(now) {
      const t = Math.min(Math.max((now - start) / durationMs, 0), 1);
      const eased = 1 - Math.pow(1 - t, 3.2);
      wordmarkAlpha = fromVal + (toVal - fromVal) * eased;
      if (t < 1) {
        wordmarkAlphaAnim = requestAnimationFrame(tick);
      } else {
        wordmarkAlpha = toVal;
        wordmarkAlphaAnim = null;
      }
    }
    wordmarkAlphaAnim = requestAnimationFrame(tick);
  }

  // `sectionId` (instant only): land on that section of the main page instead of the hero.
  window.__triggerV3HeroTransition = function (instant, sectionId) {
    if (window.__v3TransitionStarted) return;
    window.__v3TransitionStarted = true;
    if (window.__v6Env) window.__v6Env.markIntroSeen();
    clearTransitionTimers();
    if (typeof window.__cinematicPause === "function") window.__cinematicPause();

    wordmarkAlpha = 0.0;

    // Make v3 root measurable (still behind or fading in) before computing rect
    if (v3Root) v3Root.setAttribute("aria-hidden", "false");
    document.documentElement.classList.add("v3-active");
    document.body.classList.add("v3-active");
    // A canvas/GPU error here must not stop the timers below that reveal the page
    let target = null;
    try {
      if (typeof window.__onV3MorphEnter === "function") window.__onV3MorphEnter();
      if (typeof window.__resizeV3Canvases === "function") window.__resizeV3Canvases();
      target = syncMorphTitleToWebGLTarget();
    } catch (err) {
      console.error(err);
    }

    // Intro already seen / skipped: land straight on the finished hero, no fly-in from a standing start.
    if (instant === true) {
      if (scrollTitleBlock) scrollTitleBlock.style.opacity = "0";
      if (pageWrapper) pageWrapper.setAttribute("data-loader", "done");
      document.body.classList.add("is-ready");
      if (cinematicRoot) { cinematicRoot.classList.add("fade-out"); cinematicRoot.style.display = "none"; }
      if (morphTitle) morphTitle.style.display = "none";
      wordmarkAlpha = 1.0;
      try {
        const h = window.location.hash;
        const id = sectionId || (h && h.length > 1 ? decodeURIComponent(h.slice(1)) : "");
        const el = id ? document.getElementById(id) : null;
        if (el) el.scrollIntoView({ behavior: "auto", block: "start" });
      } catch (err) { /* ignore */ }
      return;
    }

    let dx = 0;
    let dy = 0;
    let startScale = 0.36;

    if (target && scrollIeeeText) {
      const textRect = scrollIeeeText.getBoundingClientRect();
      if (textRect.width > 10 && textRect.height > 4) {
        const textCenterX = textRect.left + textRect.width * 0.5;
        const textCenterY = textRect.top + textRect.height * 0.5;
        dx = textCenterX - target.centerX;
        dy = textCenterY - target.mainCenterY;
        startScale = Math.min(0.92, Math.max(0.18, textRect.width / Math.max(target.mainWidth, 1)));
      }
    }

    if (morphTitle) {
      morphTitle.style.display = "block";
      morphTitle.classList.remove("is-flying", "is-settled", "is-dissolving");
      morphTitle.style.transition = "none";
      morphTitle.style.opacity = "1";
      morphTitle.style.filter = "blur(0px)";
      morphTitle.style.transform = `translate(-50%, -50%) translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${startScale.toFixed(4)})`;
      void morphTitle.offsetWidth;
      morphTitle.style.transition = "";
    }

    if (scrollTitleBlock) {
      scrollTitleBlock.style.transition = "opacity 0.24s ease";
      scrollTitleBlock.style.opacity = "0";
    }

    requestAnimationFrame(() => {
      if (cinematicRoot) cinematicRoot.classList.add("is-morphing-to-v3");
      if (morphTitle) {
        morphTitle.style.opacity = "";
        morphTitle.style.filter = "";
        morphTitle.style.transform = "";
        morphTitle.classList.add("is-flying");
      }
    });

    // Reveal v3 editorial frame + volumetric mist haze behind flying wordmark (zero ghosting while wordmarkAlpha = 0)
    transitionTimers.push(
      setTimeout(() => {
        if (pageWrapper) pageWrapper.setAttribute("data-loader", "done");
        document.body.classList.add("is-ready");
      }, 420)
    );

    // Phase 2: Lock & emit refined champagne-gold glow pulse at exact resting coordinates (~300ms settle)
    transitionTimers.push(
      setTimeout(() => {
        try { syncMorphTitleToWebGLTarget(); } catch (err) { console.error(err); }
        if (morphTitle) {
          morphTitle.classList.remove("is-flying");
          morphTitle.classList.add("is-settled");
        }
      }, 860)
    );

    // Phase 3: Cross-dissolve bridge wordmark into live WebGL2 wordmark (~550ms)
    transitionTimers.push(
      setTimeout(() => {
        if (morphTitle) {
          morphTitle.classList.remove("is-settled");
          morphTitle.classList.add("is-dissolving");
        }
        animateWordmarkAlpha(0.0, 1.0, 550);
      }, 1160)
    );

    // Phase 4: Clean up cinematic overlay & bridge element
    transitionTimers.push(
      setTimeout(() => {
        if (cinematicRoot) {
          cinematicRoot.classList.add("fade-out");
          cinematicRoot.style.display = "none";
        }
        if (morphTitle) morphTitle.style.display = "none";
        wordmarkAlpha = 1.0;
        // Deep link (#events etc.): land on the requested section once the page is unlocked
        try {
          const h = window.location.hash;
          const el = h && h.length > 1 ? document.getElementById(decodeURIComponent(h.slice(1))) : null;
          if (el) el.scrollIntoView({ behavior: "auto", block: "start" });
        } catch (err) { /* ignore */ }
      }, 1750)
    );
  };

  const skipToV3Btn = document.getElementById("skip-to-v3-btn");
  if (skipToV3Btn) {
    skipToV3Btn.addEventListener("click", () => {
      window.__triggerV3HeroTransition();
    });
  }

  // Leaves the site view and re-enters the cinematic: from the keyboard boot ("replay") or at the scroll scene ("scroll").
  const returnToCinematic = (mode) => {
    clearTransitionTimers();
    window.scrollTo({ top: 0, behavior: "instant" });
    wordmarkAlpha = 0.0;
    document.documentElement.classList.remove("v3-active");
    document.body.classList.remove("v3-active", "is-ready");
    if (pageWrapper) pageWrapper.setAttribute("data-loader", "loading");
    if (v3Root) v3Root.setAttribute("aria-hidden", "true");
    if (morphTitle) {
      morphTitle.style.display = "none";
      morphTitle.classList.remove("is-flying", "is-settled", "is-dissolving");
    }
    if (scrollTitleBlock) scrollTitleBlock.style.transition = "";
    if (cinematicRoot) {
      cinematicRoot.style.display = "block";
      cinematicRoot.classList.remove("is-morphing-to-v3", "fade-out");
    }
    if (typeof window.__onV3MorphReplay === "function") window.__onV3MorphReplay();
    if (mode === "scroll" && typeof window.__cinematicReturn === "function") window.__cinematicReturn(0, true);
    else if (mode === "rewind" && typeof window.__cinematicReturn === "function") window.__cinematicReturn(0.55);
    else if (typeof window.__cinematicReplay === "function") window.__cinematicReplay();
  };

  const replayScrollBtn = document.getElementById("replay-scroll-btn");
  if (replayScrollBtn) replayScrollBtn.addEventListener("click", () => returnToCinematic("replay"));

  const returnScrollBtn = document.getElementById("return-scroll-btn");
  if (returnScrollBtn) returnScrollBtn.addEventListener("click", () => returnToCinematic("scroll"));

  // Scrolling up past the very top of the site rewinds into the scroll scene, which you then control (deliberate scroll only:
  // the page must already be at the top, and it takes a sustained upward push, so trackpad momentum doesn't trigger it).
  let topPush = 0;
  let atTopSince = 0;
  window.addEventListener("scroll", () => {
    if (window.scrollY > 2) { atTopSince = 0; topPush = 0; }
    else if (!atTopSince) atTopSince = performance.now();
  }, { passive: true });
  window.addEventListener("wheel", (e) => {
    // Not while the registration drawer is open (scrolling up inside it must not swap the page underneath)
    const drawerOpen = document.documentElement.classList.contains("iw-drawer-open");
    if (!document.body.classList.contains("v3-active") || window.scrollY > 2 || document.body.classList.contains("modal-open") || drawerOpen) { topPush = 0; return; }
    if (e.deltaY >= 0) { topPush = 0; return; }
    if (!atTopSince) atTopSince = performance.now();
    if (performance.now() - atTopSince < 700) return;
    topPush += -e.deltaY;
    if (topPush > 320) { topPush = 0; atTopSince = 0; returnToCinematic("rewind"); }
  }, { passive: true });

  const brandWordmarkLink = document.querySelector(".start-project a[href='#hero']");
  if (brandWordmarkLink) {
    brandWordmarkLink.addEventListener("click", (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // =========================================================================
  // 2. GRADIENT WAVES BACKGROUND (V6)
  // =========================================================================
  let v3Active = false;
  let v3HeroVisible = true;
  let wavesRafId = 0;
  let heroRafId = 0;
  let pointerNormX = 0;
  let pointerNormY = 0;
  let heroStaticFrames = 0;
  let lastTime = performance.now();

  // --- Lush Silk Gradient Waves Background (WebGL2 + Canvas2D fallback) ---
  const wavesCanvas = document.getElementById("gradient-waves-canvas");
  const wavesGl = wavesCanvas
    ? wavesCanvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" })
    : null;

  let wavesProg = null;
  let wavesQuadBuf = null;
  let wavesResLoc = null;
  let wavesTimeLoc = null;
  let wavesPointerLoc = null;
  let wavesFallbackCtx = null;

  if (wavesGl) {
    const wavesVS = `#version 300 es
      in vec2 a_pos;
      out vec2 v_uv;
      void main() {
        v_uv = a_pos * 0.5 + 0.5;
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;

    const wavesFS = `#version 300 es
      precision highp float;
      in vec2 v_uv;
      out vec4 outColor;

      uniform vec2 u_res;
      uniform float u_time;
      uniform vec2 u_pointer;

      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.82, 0.57, -0.57, 0.82);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = rot * p * 1.95;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 uv = v_uv;
        float aspect = u_res.x / max(u_res.y, 1.0);
        vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
        p += u_pointer * vec2(-0.07, 0.05);

        float t = u_time * 0.22;

        // Domain-warped silk wave coordinates
        float warpA = fbm(p * 1.45 + vec2(t * 0.45, -t * 0.25));
        float warpB = fbm(p * 2.15 + vec2(-t * 0.30, t * 0.38) + warpA * 0.9);

        // Multi-layered undulating silk ribbons
        float w1 = sin(p.x * 2.3 + p.y * 1.4 + t * 1.1 + warpA * 3.1);
        float w2 = sin(p.x * 3.4 - p.y * 2.1 - t * 0.85 + warpB * 2.6);
        float w3 = cos(p.x * 1.6 + p.y * 2.8 + t * 0.65 + (warpA - warpB) * 2.2);
        float silk = (w1 * 0.46 + w2 * 0.34 + w3 * 0.20) * 0.5 + 0.5;

        // Palette: Royal Maroon (#4a0b21 / #1c040d), Burgundy (#731736), Emerald (#0b5d3b), Warm Gold (#f4c44e)
        vec3 colDarkMaroon = vec3(0.110, 0.016, 0.051); // #1c040d
        vec3 colMaroon     = vec3(0.290, 0.043, 0.129); // #4a0b21
        vec3 colBurgundy   = vec3(0.451, 0.090, 0.212); // #731736
        vec3 colEmerald    = vec3(0.043, 0.365, 0.231); // #0b5d3b
        vec3 colGold       = vec3(0.957, 0.769, 0.306); // #f4c44e
        vec3 colGoldBright = vec3(1.000, 0.886, 0.541); // #ffe28a

        vec3 col = mix(colDarkMaroon, colMaroon, smoothstep(0.08, 0.55, silk));
        col = mix(col, colBurgundy, smoothstep(0.42, 0.84, silk) * 0.88);

        // Lush emerald silk fold weaving across diagonal wave crests
        float emeraldBand = smoothstep(0.15, 0.75, sin(p.x * 1.8 - p.y * 1.5 + t * 0.5 + warpA * 2.4) * 0.5 + 0.5);
        float emeraldCrest = smoothstep(0.45, 0.88, silk) * emeraldBand;
        col = mix(col, colEmerald, emeraldCrest * 0.78);

        // Warm gold specular silk rim highlights along wave ridges
        float ridge1 = exp(-pow((w1 + 0.15) * 4.2, 2.0));
        float ridge2 = exp(-pow((w2 - 0.25) * 5.2, 2.0));
        float goldSheen = clamp(ridge1 * 0.55 + ridge2 * 0.45, 0.0, 1.0) * smoothstep(0.38, 0.92, silk);
        col += mix(colGold, colGoldBright, ridge2) * goldSheen * 0.48;

        // Soft radial vignette to keep center wordmark legible
        float vig = smoothstep(1.15, 0.15, length(p));
        col *= mix(0.62, 1.08, vig);

        // Subtle film grain to prevent gradient banding
        float grain = (hash(gl_FragCoord.xy + fract(u_time) * 60.0) - 0.5) * 0.025;
        col += grain;

        outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `;

    function compileWaveShader(type, src) {
      const s = wavesGl.createShader(type);
      wavesGl.shaderSource(s, src);
      wavesGl.compileShader(s);
      if (!wavesGl.getShaderParameter(s, wavesGl.COMPILE_STATUS)) {
        console.error(wavesGl.getShaderInfoLog(s));
        return null;
      }
      return s;
    }

    const vs = compileWaveShader(wavesGl.VERTEX_SHADER, wavesVS);
    const fs = compileWaveShader(wavesGl.FRAGMENT_SHADER, wavesFS);
    if (vs && fs) {
      wavesProg = wavesGl.createProgram();
      wavesGl.attachShader(wavesProg, vs);
      wavesGl.attachShader(wavesProg, fs);
      wavesGl.linkProgram(wavesProg);

      wavesQuadBuf = wavesGl.createBuffer();
      wavesGl.bindBuffer(wavesGl.ARRAY_BUFFER, wavesQuadBuf);
      wavesGl.bufferData(wavesGl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), wavesGl.STATIC_DRAW);

      wavesResLoc = wavesGl.getUniformLocation(wavesProg, "u_res");
      wavesTimeLoc = wavesGl.getUniformLocation(wavesProg, "u_time");
      wavesPointerLoc = wavesGl.getUniformLocation(wavesProg, "u_pointer");
    }
  } else if (wavesCanvas) {
    wavesFallbackCtx = wavesCanvas.getContext("2d");
  }

  function resizeGradientWaves() {
    if (!wavesCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.0);
    wavesCanvas.width = Math.floor(window.innerWidth * dpr);
    wavesCanvas.height = Math.floor(window.innerHeight * dpr);
  }

  const V6_ENV = window.__v6Env || { reduced: false, lowPower: false };
  let wavesLastDraw = 0;
  let wavesStaticFrames = 0;
  function renderGradientWaves(now) {
    if (!v3Active || document.hidden || (wavesCanvas && !wavesCanvas.isConnected)) {
      wavesRafId = 0;
      return;
    }
    // Phones: ~30fps. Reduced motion: paint a couple of frames, then hold still.
    if (V6_ENV.lowPower && now - wavesLastDraw < 32) {
      wavesRafId = requestAnimationFrame(renderGradientWaves);
      return;
    }
    wavesLastDraw = now;
    if (wavesGl && wavesProg && wavesCanvas) {
      wavesGl.viewport(0, 0, wavesCanvas.width, wavesCanvas.height);
      wavesGl.useProgram(wavesProg);
      wavesGl.bindBuffer(wavesGl.ARRAY_BUFFER, wavesQuadBuf);
      const posLoc = wavesGl.getAttribLocation(wavesProg, "a_pos");
      wavesGl.enableVertexAttribArray(posLoc);
      wavesGl.vertexAttribPointer(posLoc, 2, wavesGl.FLOAT, false, 0, 0);
      wavesGl.uniform2f(wavesResLoc, wavesCanvas.width, wavesCanvas.height);
      wavesGl.uniform1f(wavesTimeLoc, now * 0.001);
      wavesGl.uniform2f(wavesPointerLoc, pointerNormX, pointerNormY);
      wavesGl.drawArrays(wavesGl.TRIANGLE_STRIP, 0, 4);
    } else if (wavesFallbackCtx && wavesCanvas) {
      const w = wavesCanvas.width;
      const h = wavesCanvas.height;
      const t = now * 0.0004;
      const grad = wavesFallbackCtx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "#1c040d");
      grad.addColorStop(0.4 + Math.sin(t) * 0.08, "#4a0b21");
      grad.addColorStop(0.72 + Math.cos(t * 0.8) * 0.08, "#0b5d3b");
      grad.addColorStop(1, "#731736");
      wavesFallbackCtx.fillStyle = grad;
      wavesFallbackCtx.fillRect(0, 0, w, h);
    }
    if (V6_ENV.reduced && ++wavesStaticFrames > 3) {
      wavesRafId = 0;
      return;
    }
    wavesRafId = requestAnimationFrame(renderGradientWaves);
  }

  // Restart paused loops (tab visible again / canvas resized in reduced-motion mode)
  function resumeV3Loops() {
    if (!v3Active || document.hidden) return;
    wavesStaticFrames = 0;
    heroStaticFrames = 0;
    if (!wavesRafId) wavesRafId = requestAnimationFrame(renderGradientWaves);
    if (v3HeroVisible && !heroRafId) {
      lastTime = performance.now();
      heroRafId = requestAnimationFrame(render);
    }
  }
  document.addEventListener("visibilitychange", resumeV3Loops);

  resizeGradientWaves();

  // =========================================================================
  // 3. WEBGL2 2D FLUID SIMULATION + ORDERED DITHER + IEEE WEEK WORDMARK
  // =========================================================================
  const canvas = document.getElementById("hero-canvas");
  if (!canvas) return;

  const gl = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    powerPreference: "high-performance",
  });

  if (!gl) {
    console.warn("WebGL2 not supported.");
    return;
  }

  const extFloat = gl.getExtension("EXT_color_buffer_float");
  const linearFilter = gl.getExtension("OES_texture_float_linear") ? gl.LINEAR : gl.NEAREST;

  const baseVS = `#version 300 es
    in vec2 a_pos;
    out vec2 v_uv;
    void main() {
      v_uv = a_pos * 0.5 + 0.5;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const splatFS = `#version 300 es
    precision highp float;
    in vec2 v_uv;
    out vec4 outColor;
    uniform sampler2D u_target;
    uniform float u_aspect;
    uniform vec2 u_point;
    uniform vec3 u_value;
    uniform float u_radius;

    void main() {
      vec2 p = v_uv - u_point;
      p.x *= u_aspect;
      float splat = exp(-dot(p, p) / u_radius);
      vec3 base = texture(u_target, v_uv).xyz;
      outColor = vec4(base + splat * u_value, 1.0);
    }
  `;

  const advectFS = `#version 300 es
    precision highp float;
    in vec2 v_uv;
    out vec4 outColor;
    uniform sampler2D u_velocity;
    uniform sampler2D u_source;
    uniform vec2 u_texelSize;
    uniform float u_dt;
    uniform float u_dissipation;

    void main() {
      vec2 vel = texture(u_velocity, v_uv).xy;
      vec2 coord = v_uv - u_dt * vel * u_texelSize;
      vec4 result = texture(u_source, clamp(coord, 0.001, 0.999));
      outColor = vec4(result.xyz * u_dissipation, 1.0);
    }
  `;

  const divergenceFS = `#version 300 es
    precision highp float;
    in vec2 v_uv;
    out vec4 outColor;
    uniform sampler2D u_velocity;
    uniform vec2 u_texelSize;

    void main() {
      float L = texture(u_velocity, v_uv - vec2(u_texelSize.x, 0.0)).x;
      float R = texture(u_velocity, v_uv + vec2(u_texelSize.x, 0.0)).x;
      float T = texture(u_velocity, v_uv + vec2(0.0, u_texelSize.y)).y;
      float B = texture(u_velocity, v_uv - vec2(0.0, u_texelSize.y)).y;
      float div = 0.5 * (R - L + T - B);
      outColor = vec4(div, 0.0, 0.0, 1.0);
    }
  `;

  const pressureFS = `#version 300 es
    precision highp float;
    in vec2 v_uv;
    out vec4 outColor;
    uniform sampler2D u_pressure;
    uniform sampler2D u_divergence;
    uniform vec2 u_texelSize;

    void main() {
      float L = texture(u_pressure, v_uv - vec2(u_texelSize.x, 0.0)).x;
      float R = texture(u_pressure, v_uv + vec2(u_texelSize.x, 0.0)).x;
      float T = texture(u_pressure, v_uv + vec2(0.0, u_texelSize.y)).x;
      float B = texture(u_pressure, v_uv - vec2(0.0, u_texelSize.y)).x;
      float div = texture(u_divergence, v_uv).x;
      float p = (L + R + T + B - div) * 0.25;
      outColor = vec4(p, 0.0, 0.0, 1.0);
    }
  `;

  const gradSubtractFS = `#version 300 es
    precision highp float;
    in vec2 v_uv;
    out vec4 outColor;
    uniform sampler2D u_pressure;
    uniform sampler2D u_velocity;
    uniform vec2 u_texelSize;

    void main() {
      float L = texture(u_pressure, v_uv - vec2(u_texelSize.x, 0.0)).x;
      float R = texture(u_pressure, v_uv + vec2(u_texelSize.x, 0.0)).x;
      float T = texture(u_pressure, v_uv + vec2(0.0, u_texelSize.y)).x;
      float B = texture(u_pressure, v_uv - vec2(0.0, u_texelSize.y)).x;
      vec2 vel = texture(u_velocity, v_uv).xy;
      vel -= 0.5 * vec2(R - L, T - B);
      outColor = vec4(vel, 0.0, 1.0);
    }
  `;

  const displayFS = `#version 300 es
    precision highp float;
    in vec2 v_uv;
    out vec4 outColor;

    uniform vec2 u_res;
    uniform float u_time;
    uniform sampler2D u_velocity;
    uniform sampler2D u_disp;
    uniform sampler2D u_textTex;
    uniform float u_wordmarkAlpha;
    uniform float u_textAspect;

    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
        f.y
      );
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = rot * p * 2.02;
        a *= 0.5;
      }
      return v;
    }

    float bayer4(vec2 pos) {
      int x = int(mod(pos.x, 4.0));
      int y = int(mod(pos.y, 4.0));
      int idx = y * 4 + x;
      float m[16] = float[16](
         0.0,  8.0,  2.0, 10.0,
        12.0,  4.0, 14.0,  6.0,
         3.0, 11.0,  1.0,  9.0,
        15.0,  7.0, 13.0,  5.0
      );
      return (m[idx] + 0.5) / 16.0;
    }

    void main() {
      vec2 uv = v_uv;
      vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);

      vec2 disp = texture(u_disp, uv).xy;
      vec2 vel = texture(u_velocity, uv).xy;
      vec2 advUv = uv - disp * 0.085;

      vec2 p = (advUv - 0.5) * aspect;
      float t = u_time * 0.14;
      float n1 = fbm(p * 1.35 + vec2(t * 0.55, -t * 0.35));
      float n2 = fbm(p * 2.2 - vec2(t * 0.3, t * 0.45) + n1 * 1.15);
      float curl = (n1 - n2) * 0.85;

      float diag = (p.x * 0.65 - p.y * 0.85) + (n1 - 0.5) * 1.45 + (n2 - 0.5) * 0.75 + curl * 0.28;
      float field = smoothstep(-0.38, 0.40, diag);
      field = clamp(field + length(vel) * 0.014, 0.0, 1.0);

      vec2 ditherCoord = floor(gl_FragCoord.xy / 1.5);
      float threshold = bayer4(ditherCoord);
      float fineGrain = hash(gl_FragCoord.xy + fract(u_time) * 17.0);

      // Center "IEEE WEEK" + "2026" lockup with powdery dithered edges + granular particle push
      float textAspect = u_textAspect;
      float scatterAmt = 0.035 + fineGrain * 0.075;
      vec2 textUv = uv - disp * scatterAmt;
      vec2 tUv = vec2(textUv.x, (textUv.y - 0.5) / (textAspect * aspect.x) + 0.5);
      float textMask = 0.0;
      float shear = length(disp) * 2.6 + length(vel) * 0.14;
      if (tUv.x >= 0.0 && tUv.x <= 1.0 && tUv.y >= 0.0 && tUv.y <= 1.0) {
        float rawAlpha = texture(u_textTex, tUv).a;
        float powderNoise = mix(threshold, fineGrain, 0.65) - 0.5;
        float erode = clamp(shear * 0.35, 0.0, 0.55);
        textMask = step(0.45 + erode, rawAlpha + powderNoise * (0.30 + erode * 0.95));
      }

      vec3 colIvory = vec3(0.980, 0.941, 0.843);
      vec3 colGold  = vec3(0.957, 0.769, 0.306);
      vec3 wordCol  = mix(colIvory, colGold, clamp(shear * 0.45, 0.0, 0.6));
      float alpha   = clamp(textMask * u_wordmarkAlpha, 0.0, 1.0);
      outColor = vec4(wordCol * alpha, alpha);
    }
  `;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  }

  function createProgram(fsSrc) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, baseVS));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(p);
    return p;
  }

  const splatProg = createProgram(splatFS);
  const advectProg = createProgram(advectFS);
  const divProg = createProgram(divergenceFS);
  const pressProg = createProgram(pressureFS);
  const gradProg = createProgram(gradSubtractFS);
  const displayProg = createProgram(displayFS);

  const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
  const quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

  function blit(targetFBO, width, height) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, targetFBO);
    gl.viewport(0, 0, width, height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function createFBO(w, h) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, linearFilter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, linearFilter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const internalFmt = extFloat ? gl.RGBA16F : gl.RGBA8;
    const type = extFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFmt, w, h, 0, gl.RGBA, type, null);

    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fbo, w, h };
  }

  function createDoubleFBO(w, h) {
    let f1 = createFBO(w, h);
    let f2 = createFBO(w, h);
    return {
      get read() { return f1; },
      get write() { return f2; },
      swap() { const tmp = f1; f1 = f2; f2 = tmp; },
    };
  }

  const SIM_W = 192;
  const SIM_H = 192;
  const velocity = createDoubleFBO(SIM_W, SIM_H);
  const disp = createDoubleFBO(SIM_W, SIM_H);
  const pressure = createDoubleFBO(SIM_W, SIM_H);
  const divergence = createFBO(SIM_W, SIM_H);

  const textCanvas = document.createElement("canvas");
  const textCtx = textCanvas.getContext("2d");
  const textTexture = gl.createTexture();
  let heroTextAspect = 0.42;

  function updateTextTexture() {
    const layout = heroWordmarkLayout();
    const w = Math.max(512, Math.min(2048, window.innerWidth * window.devicePixelRatio));
    const h = Math.max(256, Math.min(2048, Math.round(w * layout.aspect)));
    heroTextAspect = h / w;
    textCanvas.width = w;
    textCanvas.height = h;

    textCtx.clearRect(0, 0, w, h);
    textCtx.fillStyle = "#ffffff";
    textCtx.strokeStyle = "#ffffff";
    textCtx.textAlign = "center";
    textCtx.textBaseline = "middle";

    let fontSize = w * 0.16;
    textCtx.font = `800 ${fontSize}px "Cinzel", serif`;
    const measured = textCtx.measureText(layout.fit).width;
    fontSize = fontSize * ((w * layout.fitWidth) / measured);
    textCtx.font = `800 ${fontSize}px "Cinzel", serif`;
    if (layout.stacked) {
      textCtx.fillText("IEEE", w / 2, h * (layout.mainY - layout.lineGap / 2));
      textCtx.fillText("WEEK", w / 2, h * (layout.mainY + layout.lineGap / 2));
    } else {
      textCtx.fillText("IEEE WEEK", w / 2, h * layout.mainY);
    }

    const subSize = Math.max(14, fontSize * 0.22);
    textCtx.font = `700 ${subSize}px "Space Grotesk", sans-serif`;
    const subText = "2  0  2  6";
    const subY = h * layout.subY;
    textCtx.fillText(subText, w / 2, subY);

    const subWidth = textCtx.measureText(subText).width;
    const lineGap = subSize * 0.85;
    const lineLen = subSize * 2.2;
    textCtx.lineWidth = Math.max(1.5, subSize * 0.08);
    textCtx.beginPath();
    textCtx.moveTo(w / 2 - subWidth / 2 - lineGap - lineLen, subY);
    textCtx.lineTo(w / 2 - subWidth / 2 - lineGap, subY);
    textCtx.moveTo(w / 2 + subWidth / 2 + lineGap, subY);
    textCtx.lineTo(w / 2 + subWidth / 2 + lineGap + lineLen, subY);
    textCtx.stroke();

    gl.bindTexture(gl.TEXTURE_2D, textTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textCanvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  }

  function resize() {
    const dpr = V6_ENV.lowPower ? 1 : Math.min(Math.min(window.devicePixelRatio||1,1.5), 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    resizeGradientWaves();
    updateTextTexture();
    syncMorphTitleToWebGLTarget();
    if (V6_ENV.reduced) resumeV3Loops();
  }

  let sizedW = window.innerWidth;
  let sizedH = window.innerHeight;
  window.addEventListener("resize", () => {
    const toolbarOnly =
      window.matchMedia("(pointer: coarse)").matches &&
      window.innerWidth === sizedW &&
      Math.abs(window.innerHeight - sizedH) < 160;
    if (toolbarOnly) return;
    sizedW = window.innerWidth;
    sizedH = window.innerHeight;
    resize();
  });
  resize();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      updateTextTexture();
      syncMorphTitleToWebGLTarget();
    });
  }

  let lastX = null;
  let lastY = null;
  const splatQueue = [];

  window.addEventListener("pointermove", (e) => {
    if (!v3Active || e.pointerType === "touch" || V6_ENV.reduced) return;
    const x = e.clientX / window.innerWidth;
    const y = 1.0 - e.clientY / window.innerHeight;
    pointerNormX = x - 0.5;
    pointerNormY = (e.clientY / window.innerHeight) - 0.5;

    if (v3HeroVisible && lastX !== null) {
      const dx = (x - lastX) * 28.0;
      const dy = (y - lastY) * 28.0;
      if (Math.abs(dx) + Math.abs(dy) > 0.001) {
        splatQueue.push({ x, y, dx, dy });
      }
    }
    lastX = x;
    lastY = y;

    document.documentElement.style.setProperty("--px", pointerNormX.toFixed(4));
    document.documentElement.style.setProperty("--py", pointerNormY.toFixed(4));
  }, { passive: true });

  // Finger drag on phones stirs the wordmark just like a mouse does on desktop.
  const touchPoint = (e) => {
    const t = e.touches && e.touches[0];
    if (!t || !v3Active || V6_ENV.reduced) return null;
    return { x: t.clientX / window.innerWidth, y: 1.0 - t.clientY / window.innerHeight };
  };
  window.addEventListener("touchstart", (e) => {
    const p = touchPoint(e);
    if (p) { lastX = p.x; lastY = p.y; }
  }, { passive: true });
  window.addEventListener("touchmove", (e) => {
    const p = touchPoint(e);
    if (!p) return;
    if (v3HeroVisible && lastX !== null) {
      const dx = (p.x - lastX) * 28.0;
      const dy = (p.y - lastY) * 28.0;
      if (Math.abs(dx) + Math.abs(dy) > 0.001) splatQueue.push({ x: p.x, y: p.y, dx, dy });
    }
    lastX = p.x;
    lastY = p.y;
  }, { passive: true });
  const touchEnd = () => { lastX = null; lastY = null; };
  window.addEventListener("touchend", touchEnd, { passive: true });
  window.addEventListener("touchcancel", touchEnd, { passive: true });

  window.__resizeV3Canvases = resize;
  window.__onV3MorphEnter = function () {
    v3Active = true;
    v3HeroVisible = true;
    if (!wavesRafId) wavesRafId = requestAnimationFrame(renderGradientWaves);
    if (!heroRafId) {
      lastTime = performance.now();
      heroRafId = requestAnimationFrame(render);
    }
  };
  window.__onV3MorphReplay = function () {
    v3Active = false;
    v3HeroVisible = true;
    if (wavesRafId) {
      cancelAnimationFrame(wavesRafId);
      wavesRafId = 0;
    }
    if (heroRafId) {
      cancelAnimationFrame(heroRafId);
      heroRafId = 0;
    }
  };
  window.__setV3HeroVisible = function (visible) {
    const next = Boolean(visible);
    if (next === v3HeroVisible) return;
    v3HeroVisible = next;
    try { window.dispatchEvent(new CustomEvent("v6:herovisible", { detail: { visible: next } })); } catch (err) { /* ignore */ }
    if (v3Active && v3HeroVisible && !heroRafId && !document.hidden) {
      lastTime = performance.now();
      heroRafId = requestAnimationFrame(render);
    }
  };

  // Custom Cursor Dot & Ring
  const cursorDot = document.querySelector(".cursor-dot");
  const cursorRing = document.querySelector(".cursor-ring");
  if (cursorDot && cursorRing && window.matchMedia("(hover: hover)").matches) {
    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let cursorRafPaused = false;
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && cursorRafPaused) { cursorRafPaused = false; requestAnimationFrame(tickCursor); }
    });

    window.addEventListener("pointermove", (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      document.body.classList.add("cursor-active");
      cursorDot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%)`;
    });

    document.addEventListener("mouseleave", () => {
      document.body.classList.remove("cursor-active");
    });

    document.addEventListener("mouseover", (e) => {
      if (e.target.closest("a, button, [role='button']")) {
        document.body.classList.add("cursor-hover");
      } else {
        document.body.classList.remove("cursor-hover");
      }
    });

    function tickCursor() {
      if (document.hidden) { cursorRafPaused = true; return; }
      ringX += (targetX - ringX) * 0.18;
      ringY += (targetY - ringY) * 0.18;
      cursorRing.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      requestAnimationFrame(tickCursor);
    }
    requestAnimationFrame(tickCursor);
  }

  function bindQuad(prog) {
    gl.useProgram(prog);
    const loc = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  }

  function applySplat(x, y, dx, dy) {
    const aspect = canvas.width / Math.max(canvas.height, 1);
    bindQuad(splatProg);
    gl.uniform1f(gl.getUniformLocation(splatProg, "u_aspect"), aspect);
    gl.uniform2f(gl.getUniformLocation(splatProg, "u_point"), x, y);
    gl.uniform1f(gl.getUniformLocation(splatProg, "u_radius"), 0.0045);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, velocity.read.tex);
    gl.uniform1i(gl.getUniformLocation(splatProg, "u_target"), 0);
    gl.uniform3f(gl.getUniformLocation(splatProg, "u_value"), dx, dy, 0.0);
    blit(velocity.write.fbo, SIM_W, SIM_H);
    velocity.swap();

    gl.bindTexture(gl.TEXTURE_2D, disp.read.tex);
    gl.uniform3f(gl.getUniformLocation(splatProg, "u_value"), dx * 0.35, dy * 0.35, 0.0);
    blit(disp.write.fbo, SIM_W, SIM_H);
    disp.swap();
  }

  function render(now) {
    if (!v3Active || !v3HeroVisible || document.hidden) {
      heroRafId = 0;
      return;
    }
    const dt = Math.min((now - lastTime) * 0.001, 0.033);
    lastTime = now;

    while (splatQueue.length > 0) {
      const s = splatQueue.shift();
      applySplat(s.x, s.y, s.dx, s.dy);
    }

    const texelX = 1.0 / SIM_W;
    const texelY = 1.0 / SIM_H;

    bindQuad(advectProg);
    gl.uniform2f(gl.getUniformLocation(advectProg, "u_texelSize"), texelX, texelY);
    gl.uniform1f(gl.getUniformLocation(advectProg, "u_dt"), dt * 18.0);
    gl.uniform1f(gl.getUniformLocation(advectProg, "u_dissipation"), 0.91);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, velocity.read.tex);
    gl.uniform1i(gl.getUniformLocation(advectProg, "u_velocity"), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, velocity.read.tex);
    gl.uniform1i(gl.getUniformLocation(advectProg, "u_source"), 1);
    blit(velocity.write.fbo, SIM_W, SIM_H);
    velocity.swap();

    bindQuad(divProg);
    gl.uniform2f(gl.getUniformLocation(divProg, "u_texelSize"), texelX, texelY);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, velocity.read.tex);
    gl.uniform1i(gl.getUniformLocation(divProg, "u_velocity"), 0);
    blit(divergence.fbo, SIM_W, SIM_H);

    bindQuad(pressProg);
    gl.uniform2f(gl.getUniformLocation(pressProg, "u_texelSize"), texelX, texelY);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, divergence.tex);
    gl.uniform1i(gl.getUniformLocation(pressProg, "u_divergence"), 1);
    for (let i = 0; i < 12; i++) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, pressure.read.tex);
      gl.uniform1i(gl.getUniformLocation(pressProg, "u_pressure"), 0);
      blit(pressure.write.fbo, SIM_W, SIM_H);
      pressure.swap();
    }

    bindQuad(gradProg);
    gl.uniform2f(gl.getUniformLocation(gradProg, "u_texelSize"), texelX, texelY);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, pressure.read.tex);
    gl.uniform1i(gl.getUniformLocation(gradProg, "u_pressure"), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, velocity.read.tex);
    gl.uniform1i(gl.getUniformLocation(gradProg, "u_velocity"), 1);
    blit(velocity.write.fbo, SIM_W, SIM_H);
    velocity.swap();

    bindQuad(advectProg);
    gl.uniform2f(gl.getUniformLocation(advectProg, "u_texelSize"), texelX, texelY);
    gl.uniform1f(gl.getUniformLocation(advectProg, "u_dt"), dt * 18.0);
    gl.uniform1f(gl.getUniformLocation(advectProg, "u_dissipation"), 0.86);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, velocity.read.tex);
    gl.uniform1i(gl.getUniformLocation(advectProg, "u_velocity"), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, disp.read.tex);
    gl.uniform1i(gl.getUniformLocation(advectProg, "u_source"), 1);
    blit(disp.write.fbo, SIM_W, SIM_H);
    disp.swap();

    bindQuad(displayProg);
    gl.uniform2f(gl.getUniformLocation(displayProg, "u_res"), canvas.width, canvas.height);
    gl.uniform1f(gl.getUniformLocation(displayProg, "u_time"), now * 0.001);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, velocity.read.tex);
    gl.uniform1i(gl.getUniformLocation(displayProg, "u_velocity"), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, disp.read.tex);
    gl.uniform1i(gl.getUniformLocation(displayProg, "u_disp"), 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, textTexture);
    gl.uniform1i(gl.getUniformLocation(displayProg, "u_textTex"), 2);
    gl.uniform1f(gl.getUniformLocation(displayProg, "u_wordmarkAlpha"), wordmarkAlpha);
    gl.uniform1f(gl.getUniformLocation(displayProg, "u_textAspect"), heroTextAspect);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.0, 0.0, 0.0, 0.0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (V6_ENV.reduced && wordmarkAlpha >= 1 && ++heroStaticFrames > 4) {
      heroRafId = 0;
      return;
    }
    if (V6_ENV.lowPower) {
      // ~30fps on phones
      const t0 = now;
      const wait = (t) => {
        if (t - t0 < 30) heroRafId = requestAnimationFrame(wait);
        else heroRafId = requestAnimationFrame(render);
      };
      heroRafId = requestAnimationFrame(wait);
      return;
    }
    heroRafId = requestAnimationFrame(render);
  }
})();
