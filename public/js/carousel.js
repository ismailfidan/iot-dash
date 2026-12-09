/**
 * Ana Modül Carousel Yöneticisi (Sınırlı 1 ↔ 2 ↔ 3 Geçiş)
 * - Üst çubuk hap butonları, alt nokta göstergeleri, dokunmatik/fare yatay kaydırma ve klavye okları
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
  slides = ['spaces', 'cameras', 'server'],
  initialIndex = 0,
  isBlocked = () => false,
  onChange = () => {},
}) {
  const total = slides.length;
  let activeIndex = Math.max(0, Math.min(total - 1, initialIndex));
  let suppressClickUntil = 0;

  // Sürükleme durumu
  let dragState = null;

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

  function syncIndicators() {
    const activeId = slides[activeIndex];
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
      trackEl.querySelectorAll('[data-carousel-slide]').forEach((slideEl, idx) => {
        slideEl.classList.toggle('is-active', idx === activeIndex);
      });
    }
  }

  function goTo(target, { silent = false, animate = true } = {}) {
    let nextIndex = activeIndex;
    if (typeof target === 'number') {
      nextIndex = Math.max(0, Math.min(total - 1, target));
    } else if (typeof target === 'string') {
      const found = slides.indexOf(target);
      if (found !== -1) nextIndex = found;
    }

    const prevIndex = activeIndex;
    activeIndex = nextIndex;
    applyPosition(0, animate);
    syncIndicators();

    if (!silent && prevIndex !== activeIndex) {
      onChange({
        index: activeIndex,
        id: slides[activeIndex],
        prevIndex,
        prevId: slides[prevIndex],
      });
    }
  }

  function hasBlockingOverlay() {
    const authOverlay = document.getElementById('auth-overlay');
    const sceneBackdrop = document.getElementById('scene-exec-backdrop');
    const camBackdrop = document.getElementById('camera-preview-backdrop');
    const settingsPopover = document.getElementById('device-settings-popover');

    if (authOverlay && !authOverlay.classList.contains('hidden')) return true;
    if (sceneBackdrop && !sceneBackdrop.classList.contains('hidden')) return true;
    if (camBackdrop && !camBackdrop.classList.contains('hidden')) return true;
    if (settingsPopover && !settingsPopover.classList.contains('hidden')) return true;
    return false;
  }

  function canStartSwipe(target) {
    if (document.body.classList.contains('is-edit-mode')) return false;
    if (hasBlockingOverlay()) return false;
    if (isBlocked()) return false;
    if (target && target.closest(INTERACTIVE_SWIPE_BLOCK_SELECTOR)) return false;
    return true;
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

  // Dokunmatik & Fare Yatay Kaydırma (Pointer Events)
  viewportEl?.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!canStartSwipe(e.target)) return;

    dragState = {
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      startTime: performance.now(),
      axis: null, // 'x' | 'y' | null
      dx: 0,
    };
  });

  viewportEl?.addEventListener('pointermove', (e) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;

    const dx = e.clientX - dragState.startX;
    const dy = e.clientY - dragState.startY;
    dragState.lastX = e.clientX;

    if (!dragState.axis) {
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      if (absX < 12 && absY < 12) return;

      if (absX > absY * 1.25) {
        dragState.axis = 'x';
        try {
          viewportEl.setPointerCapture(e.pointerId);
        } catch {
          // Capture desteklenmiyorsa sessizce devam et
        }
      } else {
        dragState.axis = 'y';
        dragState = null;
        return;
      }
    }

    if (dragState.axis === 'x') {
      // Sınırlı geçiş: uç noktalarda hafif direnç (0.26x)
      let visualDx = dx;
      if ((activeIndex === 0 && dx > 0) || (activeIndex === total - 1 && dx < 0)) {
        visualDx = dx * 0.26;
      }
      dragState.dx = dx;
      applyPosition(visualDx, false);
    }
  });

  function finishDrag(e) {
    if (!dragState || (e && e.pointerId !== dragState.pointerId)) return;

    const { axis, dx, startTime } = dragState;
    dragState = null;

    if (axis !== 'x') return;

    const width = viewportEl?.clientWidth || window.innerWidth || 1;
    const elapsed = Math.max(16, performance.now() - startTime);
    const velocity = Math.abs(dx) / elapsed; // px/ms

    const passedDistance = Math.abs(dx) > width * 0.2;
    const passedFlick = Math.abs(dx) > 42 && velocity > 0.36;

    if (Math.abs(dx) > 14) {
      suppressClickUntil = performance.now() + 220;
    }

    if ((passedDistance || passedFlick) && dx < 0 && activeIndex < total - 1) {
      goTo(activeIndex + 1);
    } else if ((passedDistance || passedFlick) && dx > 0 && activeIndex > 0) {
      goTo(activeIndex - 1);
    } else {
      applyPosition(0, true);
    }
  }

  viewportEl?.addEventListener('pointerup', finishDrag);
  viewportEl?.addEventListener('pointercancel', finishDrag);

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

  // İlk durum senkronizasyonu (Her açılışta Sayfa 1: Akıllı Alanlar)
  applyPosition(0, false);
  syncIndicators();

  return {
    goTo,
    next: () => goTo(activeIndex + 1),
    prev: () => goTo(activeIndex - 1),
    getActiveIndex: () => activeIndex,
    getActiveId: () => slides[activeIndex],
  };
}
