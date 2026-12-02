/* ══════════════════════════════════════════════════════════════
   0. CSS THEME TOKEN HELPER & MINIMAL FIRST-SECTION LOADER (MAX 3s)
══════════════════════════════════════════════════════════════ */
function getCssVar(name, fallback) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

(function initPageLoader() {
  const loader = document.getElementById('page-loader');
  if (!loader) return;

  let finished = false;
  function dismiss() {
    if (finished) return;
    finished = true;
    loader.classList.add('is-done');
    setTimeout(() => loader.remove(), 420);
  }

  // Hard 3-second maximum cap
  const maxTimer = setTimeout(dismiss, 3000);

  const heroAssets = [
    'images/PaperTexture.webp',
    'images/Arch_Frame.svg',
    'images/CornerIcon.svg',
    'images/image_5462e9d4.webp',
    'images/couple-Images/coupleImages8.webp'
  ];

  Promise.all(
    heroAssets.map((src) => new Promise((resolve) => {
      const img = new Image();
      img.onload = resolve;
      img.onerror = resolve;
      img.src = src;
      if (img.complete) resolve();
    }))
  ).then(() => {
    clearTimeout(maxTimer);
    dismiss();
  });
})();

/* ══════════════════════════════════════════════════════════════
   1. SAFE VIEWPORT HEIGHT (--actual-vh) & SCROLL RESTORATION
══════════════════════════════════════════════════════════════ */
if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}
window.scrollTo(0, 0);

function setActualVh() {
  const vh = window.innerHeight * 0.01;
  document.documentElement.style.setProperty('--actual-vh', `${vh}px`);
}
setActualVh();
window.addEventListener('resize', setActualVh);

/* ══════════════════════════════════════════════════════════════
   2. INTRO ANIMATION, MUSIC FAB & SCROLL INDICATOR UNLOCK
══════════════════════════════════════════════════════════════ */
const introOverlay = document.getElementById('intro-overlay');
const musicFab = document.getElementById('music-fab');
const bgAudio = document.getElementById('bg-audio');
const iconSoundOn = document.getElementById('icon-sound-on');
const iconSoundOff = document.getElementById('icon-sound-off');
const scrollCue = document.getElementById('scroll-cue');

let introPlayed = false;
let isMusicPlaying = false;

/* Pluggable Opening Styles Registry:
   Switch active style via <div id="intro-overlay" data-opening="door|envelope|ribbon">
   or ?opening=door|envelope|ribbon in URL, or add new entries below. */
const OPENING_STYLES = {
  door: {
    unlockDelay: 1300,
    open(overlay) {
      overlay.classList.add('opened');
    },
    reset(overlay) {
      overlay.classList.remove('opened');
    }
  },
  envelope: {
    unlockDelay: 1650,
    open(overlay) {
      const wrapper = overlay.querySelector('.envelope-wrapper');
      if (wrapper) wrapper.classList.add('envelope-open');
      setTimeout(() => {
        overlay.classList.add('opened');
      }, 950);
    },
    reset(overlay) {
      const wrapper = overlay.querySelector('.envelope-wrapper');
      if (wrapper) wrapper.classList.remove('envelope-open');
      overlay.classList.remove('opened');
    }
  },
  ribbon: {
    unlockDelay: 1550,
    open(overlay) {
      const stage = overlay.querySelector('.ribbon-stage');
      if (stage) stage.classList.add('untied');
      setTimeout(() => {
        overlay.classList.add('opened');
      }, 900);
    },
    reset(overlay) {
      const stage = overlay.querySelector('.ribbon-stage');
      if (stage) stage.classList.remove('untied');
      overlay.classList.remove('opened');
    }
  }
};

function getOpeningStyleId() {
  const param = new URLSearchParams(window.location.search).get('opening');
  if (param && OPENING_STYLES[param]) return param;
  const attr = introOverlay?.dataset.opening;
  return attr && OPENING_STYLES[attr] ? attr : 'door';
}

function setOpeningStyle(styleId) {
  if (!introOverlay || !OPENING_STYLES[styleId]) return;
  introOverlay.dataset.opening = styleId;
  introOverlay.querySelectorAll('.opening-style').forEach((el) => {
    el.classList.toggle('is-active', el.dataset.openingId === styleId);
  });
}

setOpeningStyle(getOpeningStyleId());
window.setOpeningStyle = setOpeningStyle;

function updateAudioIcons(playing) {
  iconSoundOn.style.display = playing ? 'block' : 'none';
  iconSoundOff.style.display = playing ? 'none' : 'block';
}

function playBackgroundMusic() {
  if (!bgAudio) return;
  bgAudio.play().then(() => {
    isMusicPlaying = true;
    updateAudioIcons(true);
  }).catch(() => {
    isMusicPlaying = false;
    updateAudioIcons(false);
  });
}

function handleIntroTap() {
  if (introPlayed) return;
  introPlayed = true;

  const activeId = getOpeningStyleId();
  const styleHandler = OPENING_STYLES[activeId] || OPENING_STYLES.door;

  // Trigger selected opening animation
  styleHandler.open(introOverlay);

  // Start background music immediately on user tap gesture
  playBackgroundMusic();

  // After intro animation finishes, enable scroll & show FAB + scroll cue
  setTimeout(() => {
    document.body.classList.add('unlocked');
    musicFab.classList.add('visible');
    scrollCue.classList.add('visible');
    initScratchCard();
  }, styleHandler.unlockDelay);
}

introOverlay.addEventListener('click', handleIntroTap);
introOverlay.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') handleIntroTap();
});

musicFab.addEventListener('click', (e) => {
  e.stopPropagation();
  if (isMusicPlaying) {
    bgAudio.pause();
    isMusicPlaying = false;
    updateAudioIcons(false);
  } else {
    playBackgroundMusic();
  }
});

scrollCue.addEventListener('click', () => {
  document.getElementById('sec-families').scrollIntoView({ behavior: 'smooth' });
});

window.addEventListener('scroll', () => {
  if (window.scrollY > 40) {
    scrollCue.classList.add('hidden');
  } else if (introPlayed) {
    scrollCue.classList.remove('hidden');
  }
}, { passive: true });

/* ══════════════════════════════════════════════════════════════
   3. SINGLE GLOBAL MARIGOLD PETALS CANVAS
══════════════════════════════════════════════════════════════ */
(function initPetalsCanvas() {
  const canvas = document.getElementById('petals-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const particleRgb = getCssVar('--particle-rgb', '217, 119, 36');

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  const petals = Array.from({ length: 28 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: 1.5 + Math.random() * 2.5,
    vy: 0.4 + Math.random() * 0.9,
    vx: (Math.random() - 0.5) * 0.5,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.03,
    alpha: 0.25 + Math.random() * 0.45
  }));

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of petals) {
      p.y += p.vy;
      p.x += p.vx + Math.sin(p.angle) * 0.25;
      p.angle += p.spin;

      if (p.y > canvas.height + 10) {
        p.y = -10;
        p.x = Math.random() * canvas.width;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = `rgba(${particleRgb}, ${p.alpha})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r * 1.4, p.r * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    requestAnimationFrame(animate);
  }
  animate();
})();

/* ══════════════════════════════════════════════════════════════
   4. SINGLE-SWIPE SCRATCH CARD (THEME-SYNCED BRUSHED COPPER FOIL)
══════════════════════════════════════════════════════════════ */
let scratchCardInitialized = false;

function initScratchCard() {
  if (scratchCardInitialized) return;
  const canvas = document.getElementById('scratch-canvas');
  const box = document.getElementById('scratch-box');
  if (!canvas || !box) return;
  scratchCardInitialized = true;

  const ctx = canvas.getContext('2d');
  let isDrawing = false;
  let revealed = false;

  const foilStart = getCssVar('--foil-start', '#a86446');
  const foilMid = getCssVar('--foil-mid', '#e6b295');
  const foilEnd = getCssVar('--foil-end', '#b87354');
  const foilText = getCssVar('--foil-text', '#2e130c');

  function setupFoil() {
    if (revealed) return;
    const rect = box.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    canvas.width = rect.width;
    canvas.height = rect.height;

    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, foilStart);
    grad.addColorStop(0.38, foilMid);
    grad.addColorStop(0.62, foilEnd);
    grad.addColorStop(1, foilStart);

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle brushed copper-foil texture streaks
    ctx.strokeStyle = 'rgba(255, 245, 236, 0.16)';
    ctx.lineWidth = 1;
    for (let i = -canvas.height; i < canvas.width + canvas.height; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - canvas.height * 0.4, canvas.height);
      ctx.stroke();
    }

    ctx.fillStyle = foilText;
    ctx.font = `700 ${Math.round(canvas.width * 0.052)}px Cinzel, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✦ SCRATCH TO REVEAL ✦', canvas.width / 2, canvas.height / 2);
  }

  setupFoil();
  window.addEventListener('resize', setupFoil);

  function getCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const pt = e.touches ? e.touches[0] : e;
    return {
      x: pt.clientX - rect.left,
      y: pt.clientY - rect.top
    };
  }

  function scratch(e) {
    if (!isDrawing || revealed) return;
    e.preventDefault();
    const { x, y } = getCoords(e);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, canvas.width * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  function evaluateScratch() {
    if (revealed || !canvas.width || !canvas.height) return;
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    for (let i = 3; i < pixels.length; i += 16) {
      if (pixels[i] < 128) cleared++;
    }
    const ratio = cleared / (pixels.length / 16);
    if (ratio > 0.35) {
      revealed = true;
      box.classList.add('revealed');
      launchScratchConfetti(box);
      canvas.style.transition = 'opacity 0.6s ease';
      canvas.style.opacity = '0';
      setTimeout(() => { canvas.style.display = 'none'; }, 600);
    }
  }

  function launchScratchConfetti(targetEl) {
    const rect = targetEl.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;

    const confettiCanvas = document.createElement('canvas');
    confettiCanvas.style.position = 'fixed';
    confettiCanvas.style.inset = '0';
    confettiCanvas.style.width = '100%';
    confettiCanvas.style.height = '100%';
    confettiCanvas.style.pointerEvents = 'none';
    confettiCanvas.style.zIndex = '60';
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
    document.body.appendChild(confettiCanvas);

    const cctx = confettiCanvas.getContext('2d');
    const rawColors = getCssVar('--confetti-colors', '#7a2e2e, #d97724, #f2a65a, #fdfaf6, #c88a6b');
    const colors = rawColors.split(',').map((c) => c.trim()).filter(Boolean);
    const count = 90;

    const pieces = Array.from({ length: count }, () => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const speed = 4 + Math.random() * 8.5;
      return {
        x: originX + (Math.random() - 0.5) * rect.width * 0.6,
        y: originY + (Math.random() - 0.5) * rect.height * 0.4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        w: 5 + Math.random() * 6,
        h: 3 + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.22,
        flip: Math.random() * Math.PI * 2,
        flipSpeed: 0.08 + Math.random() * 0.12,
        isCircle: Math.random() < 0.25,
        alpha: 1
      };
    });

    const startTime = performance.now();
    const duration = 2600;

    function frame(now) {
      const elapsed = now - startTime;
      cctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

      const fadeProgress = Math.max(0, (elapsed - 1600) / (duration - 1600));
      let alive = false;

      for (const p of pieces) {
        p.vy += 0.22; // gravity
        p.vx *= 0.985; // air drag
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.rotSpeed;
        p.flip += p.flipSpeed;
        p.alpha = Math.max(0, 1 - fadeProgress);

        if (p.alpha > 0.01 && p.y < confettiCanvas.height + 30) {
          alive = true;
          cctx.save();
          cctx.globalAlpha = p.alpha;
          cctx.translate(p.x, p.y);
          cctx.rotate(p.rot);
          cctx.scale(1, Math.cos(p.flip));
          cctx.fillStyle = p.color;
          if (p.isCircle) {
            cctx.beginPath();
            cctx.arc(0, 0, p.w * 0.4, 0, Math.PI * 2);
            cctx.fill();
          } else {
            cctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          }
          cctx.restore();
        }
      }

      if (alive && elapsed < duration) {
        requestAnimationFrame(frame);
      } else {
        confettiCanvas.remove();
      }
    }

    requestAnimationFrame(frame);
  }

  canvas.addEventListener('mousedown', (e) => { isDrawing = true; scratch(e); });
  canvas.addEventListener('mousemove', scratch);
  window.addEventListener('mouseup', () => { if (isDrawing) { isDrawing = false; evaluateScratch(); } });

  canvas.addEventListener('touchstart', (e) => { isDrawing = true; scratch(e); }, { passive: false });
  canvas.addEventListener('touchmove', scratch, { passive: false });
  canvas.addEventListener('touchend', () => { isDrawing = false; evaluateScratch(); });
}

/* ══════════════════════════════════════════════════════════════
   5. AUTOPLAY + TOUCH & DRAG SWIPE CAROUSELS (EVENTS & GALLERY)
══════════════════════════════════════════════════════════════ */
function initCarousel(viewportId, trackId, dotsId, autoplayMs = 3500) {
  const viewport = document.getElementById(viewportId);
  const track = document.getElementById(trackId);
  const dotsWrap = document.getElementById(dotsId);
  if (!viewport || !track || !dotsWrap) return;

  const originalSlides = Array.from(track.children);
  const total = originalSlides.length;
  if (total === 0) return;

  // Build clickable pagination dots
  dotsWrap.innerHTML = '';
  const dots = originalSlides.map((_, idx) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-label', `Go to slide ${idx + 1}`);
    dot.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
    if (idx === 0) dot.classList.add('active');
    dot.addEventListener('click', () => {
      normalizeIfClone();
      goToTrackIndex(cloneCount + idx, true);
      resetAutoplay();
    });
    dotsWrap.appendChild(dot);
    return dot;
  });

  if (total === 1) {
    originalSlides[0].classList.add('is-active');
    return;
  }

  // Clone slides on both ends for seamless infinite looping & side peek
  const cloneCount = Math.min(2, total);
  const headClones = originalSlides.slice(-cloneCount).map((slide) => {
    const clone = slide.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.dataset.clone = 'true';
    return clone;
  });
  const tailClones = originalSlides.slice(0, cloneCount).map((slide) => {
    const clone = slide.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.dataset.clone = 'true';
    return clone;
  });

  headClones.reverse().forEach((c) => track.insertBefore(c, track.firstChild));
  tailClones.forEach((c) => track.appendChild(c));

  const allSlides = Array.from(track.children);
  let currentTrackIdx = cloneCount;
  let autoplayTimer = null;
  let snapFallbackTimer = null;
  let isInView = false;
  let isHovered = false;
  let isDragging = false;
  let gestureLocked = null; // null | 'x' | 'y'
  let startX = 0;
  let startY = 0;
  let startTime = 0;
  let dragDeltaX = 0;
  let baseTranslate = 0;

  function getMetrics() {
    const vpWidth = viewport.clientWidth;
    const slideWidth = allSlides[0].offsetWidth;
    const style = getComputedStyle(track);
    const gap = parseFloat(style.columnGap || style.gap) || 0;
    const step = slideWidth + gap;
    const centerOffset = (vpWidth - slideWidth) / 2;
    return { vpWidth, slideWidth, step, centerOffset };
  }

  function getTranslateForIndex(idx) {
    const { step, centerOffset } = getMetrics();
    return centerOffset - idx * step;
  }

  function setTranslate(x) {
    track.style.transform = `translate3d(${x}px, 0, 0)`;
  }

  function realIndexFromTrack(idx) {
    return ((idx - cloneCount) % total + total) % total;
  }

  function updateUI(trackIdx) {
    const realIdx = realIndexFromTrack(trackIdx);
    allSlides.forEach((s, i) => s.classList.toggle('is-active', i === trackIdx));
    dots.forEach((d, i) => {
      const active = i === realIdx;
      d.classList.toggle('active', active);
      d.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  function normalizeIfClone() {
    if (currentTrackIdx >= cloneCount + total || currentTrackIdx < cloneCount) {
      const realIdx = realIndexFromTrack(currentTrackIdx);
      currentTrackIdx = cloneCount + realIdx;
      track.classList.add('no-transition');
      setTranslate(getTranslateForIndex(currentTrackIdx));
      updateUI(currentTrackIdx);
      void track.offsetHeight;
      track.classList.remove('no-transition');
    }
  }

  function goToTrackIndex(idx, animate = true) {
    clearTimeout(snapFallbackTimer);
    currentTrackIdx = Math.max(0, Math.min(allSlides.length - 1, idx));
    if (!animate) {
      track.classList.add('no-transition');
      setTranslate(getTranslateForIndex(currentTrackIdx));
      updateUI(currentTrackIdx);
      void track.offsetHeight;
      track.classList.remove('no-transition');
      return;
    }

    setTranslate(getTranslateForIndex(currentTrackIdx));
    updateUI(currentTrackIdx);
    snapFallbackTimer = setTimeout(normalizeIfClone, 650);
  }

  track.addEventListener('transitionend', (e) => {
    if (e.target === track && e.propertyName === 'transform') {
      clearTimeout(snapFallbackTimer);
      normalizeIfClone();
    }
  });

  function finishDrag() {
    const { slideWidth } = getMetrics();
    const elapsed = Date.now() - startTime;
    const velocity = Math.abs(dragDeltaX) / Math.max(elapsed, 1);
    const threshold = slideWidth * 0.18;

    if (dragDeltaX < -threshold || (velocity > 0.35 && dragDeltaX < -20)) {
      goToTrackIndex(currentTrackIdx + 1, true);
    } else if (dragDeltaX > threshold || (velocity > 0.35 && dragDeltaX > 20)) {
      goToTrackIndex(currentTrackIdx - 1, true);
    } else {
      goToTrackIndex(currentTrackIdx, true);
    }
  }

  // Touch swipe (with vertical scroll lock protection)
  viewport.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    stopAutoplay();
    normalizeIfClone();
    baseTranslate = getTranslateForIndex(currentTrackIdx);
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    startTime = Date.now();
    dragDeltaX = 0;
    gestureLocked = null;
    isDragging = true;
  }, { passive: true });

  viewport.addEventListener('touchmove', (e) => {
    if (!isDragging || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - startX;
    const dy = e.touches[0].clientY - startY;

    if (gestureLocked === null) {
      if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
      gestureLocked = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      if (gestureLocked === 'x') {
        viewport.classList.add('is-dragging');
      }
    }

    if (gestureLocked === 'y') {
      isDragging = false;
      startAutoplay();
      return;
    }

    if (gestureLocked === 'x') {
      e.preventDefault();
      dragDeltaX = dx;
      setTranslate(baseTranslate + dragDeltaX);
    }
  }, { passive: false });

  function onTouchEnd() {
    if (!isDragging) return;
    isDragging = false;
    viewport.classList.remove('is-dragging');
    if (gestureLocked === 'x') {
      finishDrag();
    }
    gestureLocked = null;
    resetAutoplay();
  }

  viewport.addEventListener('touchend', onTouchEnd, { passive: true });
  viewport.addEventListener('touchcancel', onTouchEnd, { passive: true });

  // Desktop mouse drag
  let mouseDragging = false;
  viewport.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    stopAutoplay();
    normalizeIfClone();
    baseTranslate = getTranslateForIndex(currentTrackIdx);
    startX = e.clientX;
    startTime = Date.now();
    dragDeltaX = 0;
    mouseDragging = true;
    isDragging = true;
    viewport.classList.add('is-dragging');
  });

  window.addEventListener('mousemove', (e) => {
    if (!mouseDragging) return;
    dragDeltaX = e.clientX - startX;
    setTranslate(baseTranslate + dragDeltaX);
  });

  window.addEventListener('mouseup', () => {
    if (!mouseDragging) return;
    mouseDragging = false;
    isDragging = false;
    viewport.classList.remove('is-dragging');
    finishDrag();
    resetAutoplay();
  });

  // Pause autoplay on hover (desktop)
  viewport.addEventListener('mouseenter', () => {
    isHovered = true;
    stopAutoplay();
  });
  viewport.addEventListener('mouseleave', () => {
    isHovered = false;
    startAutoplay();
  });

  // Autoplay lifecycle
  function startAutoplay() {
    if (autoplayTimer || !isInView || isHovered || isDragging || document.hidden) return;
    autoplayTimer = setInterval(() => {
      normalizeIfClone();
      goToTrackIndex(currentTrackIdx + 1, true);
    }, autoplayMs);
  }

  function stopAutoplay() {
    if (autoplayTimer) {
      clearInterval(autoplayTimer);
      autoplayTimer = null;
    }
  }

  function resetAutoplay() {
    stopAutoplay();
    startAutoplay();
  }

  const visObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      isInView = entry.isIntersecting;
      if (isInView) {
        startAutoplay();
      } else {
        stopAutoplay();
      }
    });
  }, { threshold: 0.25 });
  visObserver.observe(viewport);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopAutoplay();
    } else {
      startAutoplay();
    }
  });

  // Keep centered on resize
  const recenter = () => {
    normalizeIfClone();
    goToTrackIndex(currentTrackIdx, false);
  };
  if ('ResizeObserver' in window) {
    new ResizeObserver(recenter).observe(viewport);
  } else {
    window.addEventListener('resize', recenter);
  }

  // Initial position
  goToTrackIndex(cloneCount, false);
}

initCarousel('events-viewport', 'events-carousel', 'events-dots', 3500);
initCarousel('gallery-viewport', 'gallery-carousel', 'gallery-dots', 3500);

/* ══════════════════════════════════════════════════════════════
   5B. LIGHTWEIGHT GALLERY LIGHTBOX (SWIPE, PINCH/DOUBLE-TAP ZOOM & PAN)
══════════════════════════════════════════════════════════════ */
(function initGalleryLightbox() {
  const track = document.getElementById('gallery-carousel');
  const lightbox = document.getElementById('gallery-lightbox');
  const mediaWrap = document.getElementById('lb-media-wrap');
  const lbImg = document.getElementById('lb-img');
  const lbCaption = document.getElementById('lb-caption');
  const lbCounter = document.getElementById('lb-counter');
  const btnClose = document.getElementById('lb-close');
  const btnZoom = document.getElementById('lb-zoom');
  const btnPrev = document.getElementById('lb-prev');
  const btnNext = document.getElementById('lb-next');
  if (!track || !lightbox || !lbImg || !mediaWrap) return;

  const items = Array.from(track.querySelectorAll('.gallery-slide:not([data-clone])')).map((slide) => {
    const svgImg = slide.querySelector('image');
    const htmlImg = slide.querySelector('img:not(.arch-frame-border):not(.arch-petal-left):not(.arch-petal-right)');
    const src = svgImg?.getAttribute('href') || svgImg?.getAttribute('xlink:href') || htmlImg?.getAttribute('src') || '';
    const caption = slide.querySelector('figcaption')?.textContent.trim() || '';
    return { src, caption };
  }).filter((item) => item.src);

  if (!items.length) return;
  let current = 0;
  let scale = 1;
  let panX = 0;
  let panY = 0;
  let swipeX = 0;
  let isDragging = false;
  let startX = 0;
  let startY = 0;
  let pinchStartDist = 0;
  let pinchStartScale = 1;
  let lastTapTime = 0;

  function applyTransform() {
    if (scale <= 1) {
      panX = 0;
      panY = 0;
    }
    const tx = scale > 1 ? panX : swipeX;
    const ty = scale > 1 ? panY : 0;
    lbImg.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`;
    mediaWrap.classList.toggle('is-zoomed', scale > 1);
    if (btnZoom) btnZoom.textContent = scale > 1 ? '−' : '+';
  }

  function resetZoom() {
    scale = 1;
    panX = 0;
    panY = 0;
    swipeX = 0;
    applyTransform();
  }

  function toggleZoom() {
    if (scale > 1) {
      resetZoom();
    } else {
      scale = 2.2;
      applyTransform();
    }
  }

  function render() {
    resetZoom();
    const item = items[current];
    lbImg.src = item.src;
    lbImg.alt = item.caption;
    lbCaption.textContent = item.caption;
    lbCounter.textContent = `${current + 1} / ${items.length}`;
  }

  function openAt(idx) {
    current = ((idx % items.length) + items.length) % items.length;
    render();
    lightbox.hidden = false;
    requestAnimationFrame(() => lightbox.classList.add('is-open'));
  }

  function close() {
    lightbox.classList.remove('is-open');
    setTimeout(() => {
      lightbox.hidden = true;
      resetZoom();
    }, 250);
  }

  let dragCheckX = 0;
  let dragCheckY = 0;
  let wasDragged = false;

  track.addEventListener('pointerdown', (e) => {
    dragCheckX = e.clientX;
    dragCheckY = e.clientY;
    wasDragged = false;
  }, { passive: true });

  track.addEventListener('pointermove', (e) => {
    if (Math.abs(e.clientX - dragCheckX) > 8 || Math.abs(e.clientY - dragCheckY) > 8) {
      wasDragged = true;
    }
  }, { passive: true });

  track.addEventListener('click', (e) => {
    if (wasDragged) {
      wasDragged = false;
      return;
    }
    const slide = e.target.closest('.gallery-slide');
    if (!slide) return;
    document.getElementById('gallery-tap-hint')?.classList.remove('is-visible');
    const svgImg = slide.querySelector('image');
    const src = svgImg?.getAttribute('href') || svgImg?.getAttribute('xlink:href') || '';
    const idx = items.findIndex((item) => item.src === src);
    openAt(idx >= 0 ? idx : 0);
  });

  // Show "Tap photo to view" hint for 5 seconds when #sec-gallery enters view
  const gallerySec = document.getElementById('sec-gallery');
  const tapHint = document.getElementById('gallery-tap-hint');
  if (gallerySec && tapHint) {
    const hintObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          tapHint.classList.add('is-visible');
          setTimeout(() => tapHint.classList.remove('is-visible'), 5000);
          hintObserver.unobserve(gallerySec);
        }
      });
    }, { threshold: 0.35 });
    hintObserver.observe(gallerySec);
  }

  btnClose?.addEventListener('click', close);
  btnZoom?.addEventListener('click', (e) => { e.stopPropagation(); toggleZoom(); });
  btnPrev?.addEventListener('click', (e) => { e.stopPropagation(); openAt(current - 1); });
  btnNext?.addEventListener('click', (e) => { e.stopPropagation(); openAt(current + 1); });
  lbImg.addEventListener('dblclick', (e) => { e.stopPropagation(); toggleZoom(); });

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) close();
  });

  // Touch: Pinch-to-zoom, Double-tap zoom, Pan (when zoomed), Swipe (when 1x)
  function getTouchDist(touches) {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  }

  mediaWrap.addEventListener('touchstart', (e) => {
    if (e.touches.length === 2) {
      pinchStartDist = getTouchDist(e.touches);
      pinchStartScale = scale;
      isDragging = false;
      mediaWrap.classList.add('is-dragging');
      return;
    }
    if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapTime < 280) {
        toggleZoom();
        lastTapTime = 0;
        return;
      }
      lastTapTime = now;
      isDragging = true;
      mediaWrap.classList.add('is-dragging');
      startX = e.touches[0].clientX - (scale > 1 ? panX : 0);
      startY = e.touches[0].clientY - (scale > 1 ? panY : 0);
    }
  }, { passive: true });

  mediaWrap.addEventListener('touchmove', (e) => {
    if (e.touches.length === 2 && pinchStartDist > 0) {
      e.preventDefault();
      const dist = getTouchDist(e.touches);
      scale = Math.min(3, Math.max(1, pinchStartScale * (dist / pinchStartDist)));
      applyTransform();
      return;
    }
    if (!isDragging || e.touches.length !== 1) return;
    e.preventDefault();
    const cx = e.touches[0].clientX;
    const cy = e.touches[0].clientY;
    if (scale > 1) {
      panX = cx - startX;
      panY = cy - startY;
    } else {
      swipeX = cx - startX;
    }
    applyTransform();
  }, { passive: false });

  function endTouch() {
    mediaWrap.classList.remove('is-dragging');
    pinchStartDist = 0;
    if (!isDragging) return;
    isDragging = false;
    if (scale === 1) {
      if (swipeX < -45) openAt(current + 1);
      else if (swipeX > 45) openAt(current - 1);
      else {
        swipeX = 0;
        applyTransform();
      }
    }
  }

  mediaWrap.addEventListener('touchend', endTouch, { passive: true });
  mediaWrap.addEventListener('touchcancel', endTouch, { passive: true });

  // Desktop mouse drag (pan when zoomed, swipe when 1x)
  mediaWrap.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    isDragging = true;
    mediaWrap.classList.add('is-dragging');
    startX = e.clientX - (scale > 1 ? panX : 0);
    startY = e.clientY - (scale > 1 ? panY : 0);
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    if (scale > 1) {
      panX = e.clientX - startX;
      panY = e.clientY - startY;
    } else {
      swipeX = e.clientX - startX;
    }
    applyTransform();
  });

  window.addEventListener('mouseup', () => {
    if (!isDragging) return;
    isDragging = false;
    mediaWrap.classList.remove('is-dragging');
    if (scale === 1) {
      if (swipeX < -45) openAt(current + 1);
      else if (swipeX > 45) openAt(current - 1);
      else {
        swipeX = 0;
        applyTransform();
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (lightbox.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') openAt(current - 1);
    else if (e.key === 'ArrowRight') openAt(current + 1);
  });
})();

/* ══════════════════════════════════════════════════════════════
   6. SCROLL REVEAL OBSERVER
══════════════════════════════════════════════════════════════ */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in-view');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

/* ══════════════════════════════════════════════════════════════
   7. INTERACTIVE WHATSAPP RSVP FORM
══════════════════════════════════════════════════════════════ */
const rsvpForm = document.getElementById('rsvp-form');
const rsvpName = document.getElementById('rsvp-name');
const rsvpPhone = document.getElementById('rsvp-phone');
const partyBlock = document.getElementById('party-block');
const eventsBlock = document.getElementById('events-block');
const emotionalBlock = document.getElementById('emotional-block');
const moodBlock = document.getElementById('mood-block');
const acceptOnlyBlocks = [partyBlock, eventsBlock, emotionalBlock, moodBlock];

function toggleAcceptBlocks(declined) {
  acceptOnlyBlocks.forEach((el) => {
    if (el) el.style.display = declined ? 'none' : 'flex';
  });
}

document.querySelectorAll('input[name="attending"]').forEach((radio) => {
  radio.addEventListener('change', (e) => {
    toggleAcceptBlocks(e.target.value === 'Regretfully Decline');
  });
});

function validateField(input, isValidFn) {
  const field = input.closest('.f-field');
  const valid = isValidFn(input.value.trim());
  input.classList.toggle('is-valid', valid);
  input.classList.toggle('is-invalid', !valid);
  if (field) field.classList.toggle('has-error', !valid);
  return valid;
}

function clearValidation() {
  [rsvpName, rsvpPhone].forEach((input) => {
    input.classList.remove('is-valid', 'is-invalid');
    input.closest('.f-field')?.classList.remove('has-error');
  });
}

const isValidName = (val) => val.length > 0;
const isValidPhone = (val) => val.replace(/\D/g, '').length >= 7;

rsvpName.addEventListener('input', () => validateField(rsvpName, isValidName));
rsvpPhone.addEventListener('input', () => validateField(rsvpPhone, isValidPhone));

rsvpForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const nameOk = validateField(rsvpName, isValidName);
  const phoneOk = validateField(rsvpPhone, isValidPhone);

  if (!nameOk || !phoneOk) {
    (!nameOk ? rsvpName : rsvpPhone).focus();
    return;
  }

  const name = rsvpName.value.trim();
  const phone = rsvpPhone.value.trim();

  const attending = document.querySelector('input[name="attending"]:checked').value;
  const guests = document.getElementById('rsvp-guests').value;
  const events = Array.from(document.querySelectorAll('input[name="events"]:checked'))
    .map((el) => el.value)
    .join(', ') || 'None';
  const emotional = document.querySelector('input[name="emotional"]:checked')?.value || 'Not sure';
  const mood = document.querySelector('input[name="mood"]:checked')?.value || 'All of it';
  const note = document.getElementById('rsvp-note').value.trim();
  const advice = document.getElementById('rsvp-advice').value.trim();

  let message = `\u{2728} *WEDDING RSVP* \u{2728}\n`;
  message += `\u{1F48D} _Sourabh & Tejaswini_ \u{1F48D}\n`;
  message += `\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\n\n`;
  message += `\u{1F464} *Name:* ${name}\n`;
  message += `\u{1F4DE} *Phone:* ${phone}\n`;
  message += `${attending === 'Joyfully Accept' ? '\u{1F389}' : '\u{1F490}'} *Status:* ${attending}\n`;

  if (attending === 'Joyfully Accept') {
    message += `\u{1F465} *Party Size:* ${guests}\n`;
    message += `\u{1F4C5} *Events:* ${events}\n`;
    message += `\u{1F60A} *Who cries first:* ${emotional}\n`;
    message += `\u{1F973} *Coming for:* ${mood}\n`;
  }
  if (note) message += `\n\u{1F4DD} *Note:* _${note}_\n`;
  if (advice) message += `\u{2728} *Advice:* _${advice}_\n`;

  message += `\n\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\u{2501}\n`;
  message += `\u{1F64F} _Sent with love via Wedding Invite_`;

  const hostPhone = '918200482291';
  window.open(`https://api.whatsapp.com/send?phone=${hostPhone}&text=${encodeURIComponent(message)}`, '_blank');
  rsvpForm.reset();
  clearValidation();
  toggleAcceptBlocks(false);
});
