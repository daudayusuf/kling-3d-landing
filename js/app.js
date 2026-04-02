/* ══════════════════════════════════════════════════════
   KLING — app.js
   Lenis + GSAP scroll-driven canvas page
══════════════════════════════════════════════════════ */

/* ── Constants ─────────────────────────────────────── */
const FRAME_COUNT  = 192;
const FRAME_SPEED  = 2.0;   // animation finishes at 50% scroll
const IMAGE_SCALE  = 0.87;  // padded cover — edges feather to black
const PRELOAD_FAST = 10;    // frames loaded before hiding loader placeholder

/* ── DOM References ────────────────────────────────── */
const loader       = document.getElementById('loader');
const loaderFill   = document.getElementById('loader-fill');
const loaderPct    = document.getElementById('loader-percent');
const canvasWrap   = document.getElementById('canvas-wrap');
const canvas       = document.getElementById('canvas');
const ctx          = canvas.getContext('2d');
const overlay      = document.getElementById('dark-overlay');
const marqueeWrap  = document.getElementById('marquee-wrap');
const marqueeText  = document.getElementById('marquee-text');
const heroSection  = document.querySelector('.hero-standalone');
const scrollCont   = document.getElementById('scroll-container');
const sections     = document.querySelectorAll('.scroll-section');

/* ── State ─────────────────────────────────────────── */
const frames    = new Array(FRAME_COUNT).fill(null);
let currentFrame = 0;
let bgColor      = '#000000';
let dpr          = Math.min(window.devicePixelRatio || 1, 2);
let rafPending   = false;

/* ══════════════════════════════════════════════════════
   1. LENIS SMOOTH SCROLL
══════════════════════════════════════════════════════ */
const lenis = new Lenis({
  duration:    1.2,
  easing:      (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
});

lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

/* ══════════════════════════════════════════════════════
   2. CANVAS RESIZE
══════════════════════════════════════════════════════ */
function resizeCanvas() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width  = canvasWrap.clientWidth  * dpr;
  canvas.height = canvasWrap.clientHeight * dpr;
  ctx.scale(dpr, dpr);
  if (frames[currentFrame]) drawFrame(currentFrame);
}

window.addEventListener('resize', resizeCanvas);

/* ══════════════════════════════════════════════════════
   3. CANVAS DRAW
══════════════════════════════════════════════════════ */
function drawFrame(index) {
  const img = frames[index];
  if (!img || !img.complete || img.naturalWidth === 0) return;

  const cw = canvasWrap.clientWidth;
  const ch = canvasWrap.clientHeight;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;

  // Padded cover: fill but slightly smaller than full cover
  const scale = Math.max(cw / iw, ch / ih) * IMAGE_SCALE;
  const dw    = iw * scale;
  const dh    = ih * scale;
  const dx    = (cw - dw) / 2;
  const dy    = (ch - dh) / 2;

  // Fill background with sampled color
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, cw, ch);

  // Draw frame
  ctx.drawImage(img, dx, dy, dw, dh);

  // Feather left edge (blend into black left panel)
  const fw = 140;
  const leftGrad = ctx.createLinearGradient(0, 0, fw, 0);
  leftGrad.addColorStop(0, 'rgba(0,0,0,1)');
  leftGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = leftGrad;
  ctx.fillRect(0, 0, fw, ch);

  // Feather top edge
  const fh = 90;
  const topGrad = ctx.createLinearGradient(0, 0, 0, fh);
  topGrad.addColorStop(0, 'rgba(0,0,0,1)');
  topGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, cw, fh);

  // Feather bottom edge
  const botGrad = ctx.createLinearGradient(0, ch - fh, 0, ch);
  botGrad.addColorStop(0, 'rgba(0,0,0,0)');
  botGrad.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, ch - fh, cw, fh);
}

/* ══════════════════════════════════════════════════════
   4. FRAME PRELOADER
══════════════════════════════════════════════════════ */
function loadFrames() {
  return new Promise((resolve) => {
    let loaded = 0;

    function updateLoader() {
      const pct = Math.round((loaded / FRAME_COUNT) * 100);
      loaderFill.style.width = pct + '%';
      loaderPct.textContent  = pct + '%';
    }

    function onLoad() {
      loaded++;
      updateLoader();
      if (loaded === FRAME_COUNT) resolve();
    }

    // Phase 1: load first PRELOAD_FAST frames immediately
    for (let i = 1; i <= PRELOAD_FAST; i++) {
      const img = new Image();
      img.onload  = onLoad;
      img.onerror = onLoad;
      img.src     = `frames/frame_${String(i).padStart(4, '0')}.webp`;
      frames[i - 1] = img;
    }

    // Phase 2: load remaining frames in background
    for (let i = PRELOAD_FAST + 1; i <= FRAME_COUNT; i++) {
      (function(idx) {
        const img = new Image();
        img.onload  = onLoad;
        img.onerror = onLoad;
        img.src     = `frames/frame_${String(idx).padStart(4, '0')}.webp`;
        frames[idx - 1] = img;
      })(i);
    }
  });
}

/* ══════════════════════════════════════════════════════
   5. HERO ENTRANCE (word split on load)
══════════════════════════════════════════════════════ */
function animateHeroEntrance() {
  const words   = document.querySelectorAll('.hero-heading .word');
  const label   = document.querySelector('.hero-label');
  const tagline = document.querySelector('.hero-tagline');
  const scroll  = document.querySelector('.scroll-indicator');

  gsap.set([label, tagline, scroll], { opacity: 0, y: 20 });
  gsap.set(words, { opacity: 0, y: 70 });

  const tl = gsap.timeline({ delay: 0.2 });
  tl.to(words, {
    opacity:  1,
    y:        0,
    stagger:  0.14,
    duration: 1.1,
    ease:     'power4.out',
  })
  .to(label, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, '-=0.4')
  .to(tagline, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, '-=0.5')
  .to(scroll, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }, '-=0.4');
}

/* ══════════════════════════════════════════════════════
   6. HERO FADE + CANVAS CIRCLE-WIPE
══════════════════════════════════════════════════════ */
function initHeroTransition() {
  // Fade hero as it exits viewport
  ScrollTrigger.create({
    trigger: heroSection,
    start:   'top top',
    end:     'bottom top',
    scrub:   true,
    onUpdate: (self) => {
      heroSection.style.opacity = Math.max(0, 1 - self.progress * 1.4);
    },
  });

  // Canvas circle-wipe as scroll container enters
  ScrollTrigger.create({
    trigger: scrollCont,
    start:   'top top',
    end:     'bottom bottom',
    scrub:   true,
    onUpdate: (self) => {
      const p = self.progress;
      // Circle expands from 0% to 75% over first 8% of scroll
      const wipe   = Math.min(1, Math.max(0, (p - 0.005) / 0.07));
      const radius = wipe * 78;
      canvasWrap.style.clipPath = `circle(${radius}% at 50% 50%)`;
    },
  });
}

/* ══════════════════════════════════════════════════════
   7. FRAME → SCROLL BINDING
══════════════════════════════════════════════════════ */
function initFrameScroll() {
  ScrollTrigger.create({
    trigger: scrollCont,
    start:   'top top',
    end:     'bottom bottom',
    scrub:   true,
    onUpdate: (self) => {
      const accelerated = Math.min(self.progress * FRAME_SPEED, 1);
      const idx = Math.min(Math.floor(accelerated * FRAME_COUNT), FRAME_COUNT - 1);
      if (idx !== currentFrame) {
        currentFrame = idx;
        if (!rafPending) {
          rafPending = true;
          requestAnimationFrame(() => {
            drawFrame(currentFrame);
            rafPending = false;
          });
        }
      }
    },
  });
}

/* ══════════════════════════════════════════════════════
   8. SECTION ANIMATION SYSTEM
══════════════════════════════════════════════════════ */
function buildTimeline(section, type) {
  const children = section.querySelectorAll(
    '.section-label, .section-heading, .stats-title, .section-body, .cta-button, .stat'
  );
  const tl = gsap.timeline({ paused: true });

  switch (type) {
    case 'fade-up':
      tl.from(children, {
        y: 50, opacity: 0, stagger: 0.12, duration: 0.9, ease: 'power3.out',
      });
      break;
    case 'slide-left':
      tl.from(children, {
        x: -70, opacity: 0, stagger: 0.14, duration: 0.9, ease: 'power3.out',
      });
      break;
    case 'slide-right':
      tl.from(children, {
        x: 70, opacity: 0, stagger: 0.14, duration: 0.9, ease: 'power3.out',
      });
      break;
    case 'scale-up':
      tl.from(children, {
        scale: 0.88, opacity: 0, stagger: 0.12, duration: 1.0, ease: 'power2.out',
      });
      break;
    case 'rotate-in':
      tl.from(children, {
        y: 40, rotation: 3, opacity: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out',
      });
      break;
    case 'stagger-up':
      tl.from(children, {
        y: 60, opacity: 0, stagger: 0.15, duration: 0.8, ease: 'power3.out',
      });
      break;
    case 'clip-reveal':
      tl.from(children, {
        clipPath: 'inset(100% 0 0 0)',
        opacity: 0,
        stagger: 0.15,
        duration: 1.2,
        ease: 'power4.inOut',
      });
      break;
    default:
      tl.from(children, {
        y: 40, opacity: 0, stagger: 0.12, duration: 0.9, ease: 'power3.out',
      });
  }

  return tl;
}

function initSectionAnimations() {
  sections.forEach((section) => {
    const type    = section.dataset.animation || 'fade-up';
    const persist = section.dataset.persist === 'true';
    const enter   = parseFloat(section.dataset.enter) / 100;
    const leave   = parseFloat(section.dataset.leave) / 100;
    const tl      = buildTimeline(section, type);

    let lastState = null;

    ScrollTrigger.create({
      trigger: scrollCont,
      start:   'top top',
      end:     'bottom bottom',
      scrub:   true,
      onUpdate: (self) => {
        const p     = self.progress;
        const inRange = p >= enter && (persist || p <= leave);
        const state   = inRange ? 'in' : 'out';

        if (state === lastState) return;
        lastState = state;

        if (state === 'in') {
          section.style.opacity    = '1';
          section.style.visibility = 'visible';
          tl.restart();

          // Trigger counters when stats section enters
          if (section.classList.contains('section-stats')) {
            triggerCounters(section);
          }
        } else if (!persist) {
          gsap.to(section, {
            opacity:    0,
            duration:   0.3,
            onComplete: () => { section.style.visibility = 'hidden'; },
          });
        }
      },
    });
  });
}

/* ══════════════════════════════════════════════════════
   9. COUNTER ANIMATIONS
══════════════════════════════════════════════════════ */
function triggerCounters(statsSection) {
  statsSection.querySelectorAll('.stat-number').forEach((el) => {
    const target   = parseFloat(el.dataset.value);
    const decimals = parseInt(el.dataset.decimals || '0');
    const obj      = { val: 0 };

    gsap.to(obj, {
      val:      target,
      duration: 2.2,
      ease:     'power1.out',
      onUpdate: function() {
        if (decimals === 0) {
          el.textContent = Math.round(obj.val).toLocaleString();
        } else {
          el.textContent = obj.val.toFixed(decimals);
        }
      },
    });
  });
}

/* ══════════════════════════════════════════════════════
   10. HORIZONTAL MARQUEE
══════════════════════════════════════════════════════ */
function initMarquee() {
  // Slide the marquee text as user scrolls
  gsap.to(marqueeText, {
    xPercent: -30,
    ease:     'none',
    scrollTrigger: {
      trigger: scrollCont,
      start:   'top top',
      end:     'bottom bottom',
      scrub:   true,
    },
  });

  // Show/hide marquee based on scroll range (50% - 78%)
  ScrollTrigger.create({
    trigger: scrollCont,
    start:   'top top',
    end:     'bottom bottom',
    scrub:   true,
    onUpdate: (self) => {
      const p = self.progress;
      const fadeRange = 0.03;
      const mEnter = 0.50, mLeave = 0.78;
      let opacity = 0;

      if (p >= mEnter - fadeRange && p <= mEnter) {
        opacity = (p - (mEnter - fadeRange)) / fadeRange;
      } else if (p > mEnter && p < mLeave) {
        opacity = 1;
      } else if (p >= mLeave && p <= mLeave + fadeRange) {
        opacity = 1 - (p - mLeave) / fadeRange;
      }

      marqueeWrap.style.opacity = opacity;
    },
  });
}

/* ══════════════════════════════════════════════════════
   11. DARK OVERLAY (for stats section)
══════════════════════════════════════════════════════ */
function initDarkOverlay(oEnter, oLeave) {
  const fadeRange = 0.04;

  ScrollTrigger.create({
    trigger: scrollCont,
    start:   'top top',
    end:     'bottom bottom',
    scrub:   true,
    onUpdate: (self) => {
      const p = self.progress;
      let opacity = 0;

      if (p >= oEnter - fadeRange && p <= oEnter) {
        opacity = ((p - (oEnter - fadeRange)) / fadeRange) * 0.88;
      } else if (p > oEnter && p < oLeave) {
        opacity = 0.88;
      } else if (p >= oLeave && p <= oLeave + fadeRange) {
        opacity = 0.88 * (1 - (p - oLeave) / fadeRange);
      }

      overlay.style.opacity = opacity;
    },
  });
}

/* ══════════════════════════════════════════════════════
   12. INIT
══════════════════════════════════════════════════════ */
async function init() {
  resizeCanvas();
  drawFrame(0);

  // Load all frames, show loader progress
  await loadFrames();

  // Hide loader
  loader.classList.add('hidden');

  // Hero entrance animation
  animateHeroEntrance();

  // ScrollTrigger setup
  ScrollTrigger.refresh();

  initHeroTransition();
  initFrameScroll();
  initSectionAnimations();
  initMarquee();
  initDarkOverlay(0.58, 0.74);

  // Draw first frame after everything initializes
  drawFrame(0);
}

init();
