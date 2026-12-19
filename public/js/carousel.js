/**
 * Ana Modül Carousel Yöneticisi (Sınırlı 1 ↔ 2 ↔ 3 ↔ 4 Geçiş)
 * - Üst çubuk hap butonları, alt nokta göstergeleri, dokunmatik (touch) + fare (mouse) sürükleme,
 *   yatay trackpad kaydırma ve klavye okları
 * - Slider/dimmer (.has-surface-slider) ve düzenleme modu (is-edit-mode) sırasında kaydırma koruması
 */

const INTERACTIVE_SWIPE_BLOCK_SELECTOR = [
  '.has-surface-slider',
  'input',
  'textarea',
  'select',
  '[data-no-swipe]',
  '.device-slider-wrap',
  '.slider-bar-wrap',
  '.widget-clock-controls',
  '.device-settings-popover',
  '.scene-exec-modal',
  '.camera-preview-modal',
].join(', ');

export function createModuleCarousel({
  appShellEl,
  viewportEl,
  trackEl,
  navEl,
  dotsEl,
  slides = ['spaces', 'cameras', 'server', 'deck'],
  initialIndex = 0,
  isBlocked = () => false,
  onChange = () => {},
}) {
  let slideOrder = [...slides];
  const total = slideOrder.length;
  let activeIndex = Math.max(0, Math.min(total - 1, initialIndex));
  let suppressClickUntil = 0;
  let lastWheelAt = 0;

  let touchDrag = null;
  let mouseDrag = null;

  function applyPosition(offsetPx = 0, animate = true) {
    if (!trackEl) return;
    trackEl.classList.toggle('is-dragging', !animate);
    const basePercent = -activeIndex * 100;
    if (offsetPx === 0) {
      trackEl.style.transform = `translate3d(${basePercent}%, 0, 0)`;
    } else {
      trackEl.style.transform = `translate3d(calc(${basePercent}% + ${offsetPx.toFixed(1)}px), 0, 0)`;
    }
  }

  function applyOrderToDom() {
    if (navEl) {
      slideOrder.forEach((modId, idx) => {
        const btn = navEl.querySelector(`[data-module-id="${modId}"]`);
        if (btn) {
          btn.dataset.carouselGo = String(idx);
          navEl.appendChild(btn);
        }
      });
    }
    if (trackEl) {
      slideOrder.forEach((modId) => {
        const slideEl = trackEl.querySelector(`[data-carousel-slide="${modId}"]`);
        if (slideEl) {
          trackEl.appendChild(slideEl);
        }
      });
    }
    if (dotsEl) {
      slideOrder.forEach((modId, idx) => {
        const dot = dotsEl.querySelector(`[data-module-id="${modId}"]`);
        if (dot) {
          dot.dataset.carouselDot = String(idx);
          dotsEl.appendChild(dot);
        }
      });
    }
  }

  function syncIndicators() {
    const activeId = slideOrder[activeIndex];
    if (appShellEl) {
      appShellEl.dataset.activeModule = activeId;
    }

    if (navEl) {
      navEl.querySelectorAll('[data-carousel-go]').forEach((btn) => {
        const idx = Number(btn.dataset.carouselGo);
        const isActive = idx === activeIndex;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
      });
    }

    if (dotsEl) {
      dotsEl.querySelectorAll('[data-carousel-dot]').forEach((dot) => {
        const idx = Number(dot.dataset.carouselDot);
        dot.classList.toggle('is-active', idx === activeIndex);
      });
    }

    if (trackEl) {
      trackEl.querySelectorAll('[data-carousel-slide]').forEach((slideEl) => {
        slideEl.classList.toggle('is-active', slideEl.dataset.carouselSlide === activeId);
      });
    }
  }

  function goTo(target, { silent = false, animate = true } = {}) {
    let nextIndex = activeIndex;
    if (typeof target === 'number') {
      nextIndex = Math.max(0, Math.min(total - 1, target));
    } else if (typeof target === 'string') {
      const found = slideOrder.indexOf(target);
      if (found !== -1) nextIndex = found;
    }

    const prevIndex = activeIndex;
    activeIndex = nextIndex;
    applyPosition(0, animate);
    syncIndicators();

    if (!silent && prevIndex !== activeIndex) {
      onChange({
        index: activeIndex,
        id: slideOrder[activeIndex],
        prevIndex,
        prevId: slideOrder[prevIndex],
      });
    }
  }

  function setOrder(nextOrder, { keepActive = true } = {}) {
    if (!Array.isArray(nextOrder) || nextOrder.length !== total) return;
    const currentId = slideOrder[activeIndex];
    slideOrder = [...nextOrder];
    applyOrderToDom();
    if (keepActive && currentId) {
      const nextIdx = slideOrder.indexOf(currentId);
      if (nextIdx !== -1) activeIndex = nextIdx;
    } else {
      activeIndex = 0;
    }
    applyPosition(0, false);
    syncIndicators();
  }

  function hasBlockingOverlay() {
    const authOverlay = document.getElementById('auth-overlay');
    const sceneBackdrop = document.getElementById('scene-exec-backdrop');
    const camBackdrop = document.getElementById('camera-preview-backdrop');
    const deckPcBackdrop = document.getElementById('deck-pc-modal-backdrop');
    const settingsPopover = document.getElementById('device-settings-popover');

    if (authOverlay && !authOverlay.classList.contains('hidden')) return true;
    if (sceneBackdrop && !sceneBackdrop.classList.contains('hidden')) return true;
    if (camBackdrop && !camBackdrop.classList.contains('hidden')) return true;
    if (deckPcBackdrop && !deckPcBackdrop.classList.contains('hidden')) return true;
    if (settingsPopover && !settingsPopover.classList.contains('hidden')) return true;
    return false;
  }

  function canStartSwipe(target) {
    if (document.body.classList.contains('is-edit-mode')) return false;
    if (document.body.classList.contains('is-deck-edit-mode')) return false;
    if (document.body.classList.contains('is-reordering')) return false;
    if (hasBlockingOverlay()) return false;
    if (isBlocked()) return false;
    if (target && target.closest(INTERACTIVE_SWIPE_BLOCK_SELECTOR)) return false;
    return true;
  }

  function computeVisualDx(dx) {
    if ((activeIndex === 0 && dx > 0) || (activeIndex === total - 1 && dx < 0)) {
      return dx * 0.25;
    }
    return dx;
  }

  function commitDrag(dx, startTime) {
    const width = viewportEl?.clientWidth || window.innerWidth || 1;
    const elapsed = Math.max(16, performance.now() - startTime);
    const velocity = Math.abs(dx) / elapsed; // px/ms

    const distThreshold = Math.min(width * 0.16, 140);
    const passedDistance = Math.abs(dx) >= distThreshold;
    const passedFlick = Math.abs(dx) >= 32 && velocity >= 0.26;

    if (Math.abs(dx) > 10) {
      suppressClickUntil = performance.now() + 260;
    }

    if ((passedDistance || passedFlick) && dx < 0 && activeIndex < total - 1) {
      goTo(activeIndex + 1);
    } else if ((passedDistance || passedFlick) && dx > 0 && activeIndex > 0) {
      goTo(activeIndex - 1);
    } else {
      applyPosition(0, true);
    }
  }

  // Üst çubuk hap tıklamaları
  navEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-carousel-go]');
    if (!btn) return;
    goTo(Number(btn.dataset.carouselGo));
  });

  // Alt nokta göstergesi tıklamaları
  dotsEl?.addEventListener('click', (e) => {
    const dot = e.target.closest('[data-carousel-dot]');
    if (!dot) return;
    goTo(Number(dot.dataset.carouselDot));
  });

  // --- 1. DOKUNMATİK (TOUCH) KAYDIRMA (Android / iOS Tablet & Telefonlarda %100 Güvenilir) ---
  viewportEl?.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      if (!canStartSwipe(e.target)) return;
      const t = e.touches[0];
      touchDrag = {
        id: t.identifier,
        startX: t.clientX,
        startY: t.clientY,
        startTime: performance.now(),
        axis: null,
        dx: 0,
      };
    },
    { passive: true }
  );

  viewportEl?.addEventListener(
    'touchmove',
    (e) => {
      if (!touchDrag) return;
      const t = [...e.touches].find((item) => item.identifier === touchDrag.id);
      if (!t) return;

      const dx = t.clientX - touchDrag.startX;
      const dy = t.clientY - touchDrag.startY;

      if (!touchDrag.axis) {
        const absX = Math.abs(dx);
        const absY = Math.abs(dy);
        if (absX < 8 && absY < 8) return;

        if (absX > absY * 1.1) {
          touchDrag.axis = 'x';
        } else {
          touchDrag.axis = 'y';
          touchDrag = null;
          return;
        }
      }

      if (touchDrag.axis === 'x') {
        if (e.cancelable) e.preventDefault();
        touchDrag.dx = dx;
        applyPosition(computeVisualDx(dx), false);
      }
    },
    { passive: false }
  );

  function finishTouch() {
    if (!touchDrag) return;
    const { axis, dx, startTime } = touchDrag;
    touchDrag = null;
    if (axis !== 'x') return;
    commitDrag(dx, startTime);
  }

  viewportEl?.addEventListener('touchend', finishTouch, { passive: true });
  viewportEl?.addEventListener('touchcancel', finishTouch, { passive: true });

  // --- 2. FARE (MOUSE) SÜRÜKLEME (Masaüstü / Kiosk Tarayıcı) ---
  viewportEl?.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    if (!canStartSwipe(e.target)) return;

    mouseDrag = {
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      axis: null,
      dx: 0,
    };
  });

  window.addEventListener('mousemove', (e) => {
    if (!mouseDrag) return;
    if ((e.buttons & 1) === 0) {
      const { axis, dx, startTime } = mouseDrag;
      mouseDrag = null;
      if (axis === 'x') commitDrag(dx, startTime);
      return;
    }

    const dx = e.clientX - mouseDrag.startX;
    const dy = e.clientY - mouseDrag.startY;

    if (!mouseDrag.axis) {
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      if (absX < 8 && absY < 8) return;

      if (absX > absY * 1.1) {
        mouseDrag.axis = 'x';
      } else {
        mouseDrag.axis = 'y';
        mouseDrag = null;
        return;
      }
    }

    if (mouseDrag.axis === 'x') {
      e.preventDefault();
      mouseDrag.dx = dx;
      applyPosition(computeVisualDx(dx), false);
    }
  });

  window.addEventListener('mouseup', () => {
    if (!mouseDrag) return;
    const { axis, dx, startTime } = mouseDrag;
    mouseDrag = null;
    if (axis !== 'x') return;
    commitDrag(dx, startTime);
  });

  // Düzenleme modu dışındayken native görsel/buton sürüklemeyi engelle ki fare kaydırma kesilmesin
  viewportEl?.addEventListener('dragstart', (e) => {
    if (!document.body.classList.contains('is-edit-mode')) {
      e.preventDefault();
    }
  });

  // --- 3. YATAY TRACKPAD / FARE TEKERLEĞİ KAYDIRMA ---
  viewportEl?.addEventListener(
    'wheel',
    (e) => {
      if (!canStartSwipe(e.target)) return;
      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);
      if (absX < 28 || absX < absY * 1.8) return;

      const now = performance.now();
      if (now - lastWheelAt < 450) return;
      lastWheelAt = now;

      if (e.deltaX > 0 && activeIndex < total - 1) {
        goTo(activeIndex + 1);
      } else if (e.deltaX < 0 && activeIndex > 0) {
        goTo(activeIndex - 1);
      }
    },
    { passive: true }
  );

  // Yatay sürükleme sonrası istem dışı kart/buton tıklamasını engelle
  viewportEl?.addEventListener(
    'click',
    (e) => {
      if (performance.now() < suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true
  );

  // Klavye sol/sağ ok tuşları ile sayfa geçişi
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (document.body.classList.contains('is-edit-mode')) return;
    if (hasBlockingOverlay()) return;
    if (isBlocked()) return;

    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.key === 'ArrowRight' && activeIndex < total - 1) {
      goTo(activeIndex + 1);
    } else if (e.key === 'ArrowLeft' && activeIndex > 0) {
      goTo(activeIndex - 1);
    }
  });

  // İlk durum senkronizasyonu (Cihaza özgü sekme sırasını uygula)
  applyOrderToDom();
  applyPosition(0, false);
  syncIndicators();

  return {
    goTo,
    setOrder,
    next: () => goTo(activeIndex + 1),
    prev: () => goTo(activeIndex - 1),
    getActiveIndex: () => activeIndex,
    getActiveId: () => slideOrder[activeIndex],
    getOrder: () => [...slideOrder],
  };
}
