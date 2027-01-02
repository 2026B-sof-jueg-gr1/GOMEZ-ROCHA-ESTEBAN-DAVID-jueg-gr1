/* ==========================================================================
   EL ÚLTIMO CHULLA — Interacciones de la landing (JavaScript nativo)
   - Menú móvil accesible.
   - Revelado suave al hacer scroll (respeta prefers-reduced-motion).
   - Demostración de carriles D F J K con Web Audio (sin archivos externos).
   ========================================================================== */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  var reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------- Música de fondo (landing) --------------------- */
  var bgm = document.getElementById('bg-music');
  var bgmBtn = document.getElementById('bgm-toggle');
  if (bgm && bgmBtn) {
    bgm.volume = 0.42;
    var bgmLabel = bgmBtn.querySelector('.bgm-label');
    var bgmIco = bgmBtn.querySelector('.bgm-ico');
    var userPaused = false;

    var syncBgmUi = function () {
      var on = !bgm.paused && !bgm.muted;
      bgmBtn.classList.toggle('is-playing', on);
      bgmBtn.setAttribute('aria-pressed', String(on));
      bgmBtn.setAttribute('aria-label', on ? 'Pausar música de fondo' : 'Activar música de fondo');
      if (bgmIco) bgmIco.textContent = on ? '♫' : '♪';
      if (bgmLabel) bgmLabel.textContent = on ? 'SONANDO' : 'MÚSICA';
    };

    var tryPlay = function () {
      if (userPaused || !bgm.paused) return;
      var p = bgm.play();
      if (p && p.then) {
        p.then(syncBgmUi).catch(function () {
          // autoplay bloqueado: arranca en el primer gesto del usuario
          syncBgmUi();
        });
      } else {
        syncBgmUi();
      }
    };

    bgmBtn.addEventListener('click', function () {
      if (bgm.paused) {
        userPaused = false;
        bgm.muted = false;
        tryPlay();
      } else {
        userPaused = true;
        bgm.pause();
        syncBgmUi();
      }
    });

    bgm.addEventListener('play', syncBgmUi);
    bgm.addEventListener('pause', syncBgmUi);

    // Intento inmediato + respaldo en la primera interacción
    tryPlay();
    var onFirstGesture = function (e) {
      if (e && e.target && e.target.closest && e.target.closest('#bgm-toggle')) return;
      tryPlay();
      document.removeEventListener('pointerdown', onFirstGesture);
      document.removeEventListener('keydown', onFirstGesture);
    };
    document.addEventListener('pointerdown', onFirstGesture, { passive: true });
    document.addEventListener('keydown', onFirstGesture, { passive: true });
  }

  /* ----------------------------- Menú móvil ----------------------------- */
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    var label = toggle.querySelector('.sr-only');

    var closeMenu = function () {
      toggle.setAttribute('aria-expanded', 'false');
      nav.classList.remove('is-open');
      if (label) label.textContent = 'Abrir menú';
    };

    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('is-open', !open);
      if (label) label.textContent = open ? 'Abrir menú' : 'Cerrar menú';
    });

    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });

    document.addEventListener('click', function (e) {
      if (!nav.classList.contains('is-open')) return;
      if (e.target.closest('#site-nav') || e.target.closest('.menu-toggle')) return;
      closeMenu();
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 900) closeMenu();
    });
  }

  /* --------------------------- Revelado al scroll --------------------------- */
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var targets = document.querySelectorAll(
      '.section-head, .card, .step, .feat, .rating-card, .rating-note, .honor-card, ' +
      '.team-card, .quote, .specs, .play-grid'
    );
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    var idx = 0;
    targets.forEach(function (el) {
      // Solo animamos lo que está por debajo del primer pantallazo
      if (el.getBoundingClientRect().top > window.innerHeight * 0.92) {
        el.classList.add('reveal');
        el.style.transitionDelay = ((idx % 3) * 70) + 'ms';
        observer.observe(el);
        idx++;
      }
    });
  }

  /* ------------------------ Demostración de carriles ------------------------ */
  var pads = Array.prototype.slice.call(document.querySelectorAll('.demo-pad'));
  if (!pads.length) return;

  var audioCtx = null;
  var FREQS = [523.25, 587.33, 659.25, 783.99]; // C5 · D5 · E5 · G5

  function getCtx() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playNote(col) {
    var ctx = getCtx();
    if (!ctx) return;
    var t = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(FREQS[col] || 523.25, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.22, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.36);
  }

  function press(col) {
    var pad = pads[col];
    if (!pad) return;
    pad.classList.add('active');
    playNote(col);
  }

  function release(col) {
    var pad = pads[col];
    if (pad) pad.classList.remove('active');
  }

  pads.forEach(function (pad, col) {
    pad.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      pad.setPointerCapture && pad.setPointerCapture(e.pointerId);
      press(col);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (evt) {
      pad.addEventListener(evt, function () { release(col); });
    });
    pad.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        press(col);
      }
    });
    pad.addEventListener('keyup', function (e) {
      if (e.key === 'Enter' || e.key === ' ') release(col);
    });
    pad.addEventListener('blur', function () { release(col); });
  });

  var KEYMAP = { D: 0, F: 1, J: 2, K: 3 };
  document.addEventListener('keydown', function (e) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
    var col = KEYMAP[String(e.key).toUpperCase()];
    if (col !== undefined) press(col);
  });

  document.addEventListener('keyup', function (e) {
    var col = KEYMAP[String(e.key).toUpperCase()];
    if (col !== undefined) release(col);
  });
})();
