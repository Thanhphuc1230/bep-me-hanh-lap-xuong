(function () {
  const FOCUSABLE = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

  const zaloModal = document.getElementById('zaloModal');
  const quickMsg = document.getElementById('quickMsg');
  const copyMsgBtn = document.getElementById('copyMsgBtn');
  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');

  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxCounter = document.getElementById('lightboxCounter');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');
  const lightboxThumbs = document.getElementById('lightboxThumbs');

  const scrollTopBtn = document.getElementById('scrollTopBtn');
  const floatZaloGroup = document.getElementById('floatZaloGroup');

  let activeDialog = null;
  let lastTrigger = null;

  // Mobile/Tablet hamburger menu
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => {
      const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!expanded));
      mainNav.classList.toggle('is-open', !expanded);
    });

    mainNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        menuToggle.setAttribute('aria-expanded', 'false');
        mainNav.classList.remove('is-open');
      });
    });
  }

  // Collapsible sections ("Xem thêm" / "Thu gọn")
  document.querySelectorAll('[data-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-toggle');
      const target = document.getElementById(targetId);
      if (!target) return;
      const willOpen = target.hidden;
      target.hidden = !willOpen;
      btn.setAttribute('aria-expanded', String(willOpen));
      btn.textContent = willOpen
        ? btn.getAttribute('data-label-open') || 'Thu gọn'
        : btn.getAttribute('data-label-closed') || 'Xem thêm';
    });
  });

  // Focus trap helper for accessible modals (supports position: fixed controls)
  function trapFocus(e) {
    if (!activeDialog || e.key !== 'Tab') return;
    const focusables = Array.from(activeDialog.querySelectorAll(FOCUSABLE)).filter(
      (el) => el.getClientRects().length > 0
    );
    if (!focusables.length) {
      e.preventDefault();
      return;
    }
    if (focusables.length === 1) {
      e.preventDefault();
      focusables[0].focus();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && (document.activeElement === first || !activeDialog.contains(document.activeElement))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (document.activeElement === last || !activeDialog.contains(document.activeElement))) {
      e.preventDefault();
      first.focus();
    }
  }

  function openDialog(dialog, triggerEl) {
    lastTrigger = triggerEl || document.activeElement;
    activeDialog = dialog;
    dialog.hidden = false;
    document.body.style.overflow = 'hidden';
    const firstFocusable = dialog.querySelector(FOCUSABLE);
    if (firstFocusable) firstFocusable.focus();
  }

  function closeDialog(dialog) {
    if (!dialog || dialog.hidden) return;
    dialog.hidden = true;
    if (dialog === lightbox) lightboxImg.src = '';
    document.body.style.overflow = '';
    activeDialog = null;
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
    lastTrigger = null;
  }

  // Zalo modal triggers
  document.querySelectorAll('[data-open-zalo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = btn.getAttribute('data-preset');
      if (preset && quickMsg) quickMsg.value = preset;
      openDialog(zaloModal, btn);
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeDialog(zaloModal));
  });

  if (zaloModal) {
    zaloModal.addEventListener('click', (e) => {
      if (e.target === zaloModal) closeDialog(zaloModal);
    });
  }

  // Quick message copy & chips
  if (copyMsgBtn && quickMsg) {
    copyMsgBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(quickMsg.value.trim());
        const original = copyMsgBtn.textContent;
        copyMsgBtn.textContent = 'Đã sao chép — mở Zalo dán là gửi ngay!';
        setTimeout(() => {
          copyMsgBtn.textContent = original;
        }, 2200);
      } catch {
        quickMsg.select();
        document.execCommand('copy');
        copyMsgBtn.textContent = 'Đã sao chép tin nhắn!';
      }
    });
  }

  const chips = document.querySelectorAll('[data-chip]');
  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      chips.forEach((c) => c.classList.remove('is-active'));
      chip.classList.add('is-active');
      if (quickMsg) quickMsg.value = chip.getAttribute('data-chip') || '';
    });
  });

  document.querySelectorAll('.zalo-open-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (quickMsg && navigator.clipboard) {
        navigator.clipboard.writeText(quickMsg.value.trim()).catch(() => {});
      }
    });
  });

  // Enhanced Lightbox (supports separate groups: gallery vs feedback)
  const allLightboxEls = Array.from(document.querySelectorAll('[data-lightbox]'));
  const lightboxGroups = {};
  allLightboxEls.forEach((el) => {
    const group = el.getAttribute('data-lightbox-group') || 'gallery';
    if (!lightboxGroups[group]) lightboxGroups[group] = [];
    const thumbImg = el.querySelector('img');
    lightboxGroups[group].push({
      el,
      src: el.getAttribute('data-lightbox'),
      thumb: thumbImg ? (thumbImg.currentSrc || thumbImg.getAttribute('src')) : el.getAttribute('data-lightbox'),
      caption: el.getAttribute('data-caption') || '',
    });
  });

  let activeGroupItems = lightboxGroups.gallery || [];
  let currentIdx = 0;

  function renderLightboxThumbs() {
    if (!lightboxThumbs) return;
    lightboxThumbs.innerHTML = '';
    activeGroupItems.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lightbox-thumb' + (idx === currentIdx ? ' is-active' : '');
      btn.setAttribute('aria-label', `Xem ảnh ${idx + 1}: ${item.caption}`);
      const img = document.createElement('img');
      img.src = item.thumb;
      img.alt = '';
      btn.appendChild(img);
      btn.addEventListener('click', () => showSlide(idx));
      lightboxThumbs.appendChild(btn);
    });
  }

  function showSlide(idx) {
    if (!activeGroupItems.length) return;
    currentIdx = (idx + activeGroupItems.length) % activeGroupItems.length;
    const item = activeGroupItems[currentIdx];
    lightboxImg.classList.add('is-switching');
    const nextImg = new Image();
    nextImg.onload = () => {
      lightboxImg.src = item.src;
      lightboxImg.alt = item.caption || 'Ảnh thật Bếp Mẹ Hạnh';
      lightboxImg.classList.remove('is-switching');
    };
    nextImg.onerror = () => {
      lightboxImg.src = item.src;
      lightboxImg.classList.remove('is-switching');
    };
    nextImg.src = item.src;
    lightboxCaption.textContent = item.caption;
    if (lightboxCounter) {
      lightboxCounter.textContent = `${currentIdx + 1} / ${activeGroupItems.length}`;
    }
    if (lightboxThumbs) {
      lightboxThumbs.querySelectorAll('.lightbox-thumb').forEach((t, i) => {
        t.classList.toggle('is-active', i === currentIdx);
      });
    }
  }

  Object.values(lightboxGroups).forEach((items) => {
    items.forEach((item, idx) => {
      item.el.addEventListener('click', () => {
        activeGroupItems = items;
        currentIdx = idx;
        renderLightboxThumbs();
        lightboxImg.src = item.src;
        lightboxImg.alt = item.caption || 'Ảnh thật Bếp Mẹ Hạnh';
        lightboxCaption.textContent = item.caption;
        if (lightboxCounter) {
          lightboxCounter.textContent = `${currentIdx + 1} / ${activeGroupItems.length}`;
        }
        openDialog(lightbox, item.el);
      });
    });
  });

  // Feedback Carousel (3 laptop / 2 tablet / 1 mobile + auto-play + swipe)
  const fbCarousel = document.getElementById('fbCarousel');
  const fbTrack = document.getElementById('fbTrack');
  const fbPrev = document.getElementById('fbPrev');
  const fbNext = document.getElementById('fbNext');
  const fbDots = document.getElementById('fbDots');

  if (fbCarousel && fbTrack) {
    const slides = Array.from(fbTrack.querySelectorAll('.fb-slide'));
    let fbIndex = 0;
    let fbTimer = null;

    function getPerView() {
      if (window.innerWidth <= 640) return 1;
      if (window.innerWidth <= 960) return 2;
      return 3;
    }

    function getMaxIndex() {
      return Math.max(0, slides.length - getPerView());
    }

    function renderDots() {
      if (!fbDots) return;
      const total = getMaxIndex() + 1;
      fbDots.innerHTML = '';
      for (let i = 0; i < total; i++) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'fb-dot' + (i === fbIndex ? ' is-active' : '');
        dot.setAttribute('aria-label', `Trang nhận xét ${i + 1}`);
        dot.addEventListener('click', () => {
          goToFeedback(i);
          restartAutoPlay();
        });
        fbDots.appendChild(dot);
      }
    }

    function goToFeedback(nextIdx) {
      const maxIdx = getMaxIndex();
      if (nextIdx > maxIdx) fbIndex = 0;
      else if (nextIdx < 0) fbIndex = maxIdx;
      else fbIndex = nextIdx;

      const gap = 16;
      const slideW = slides[0] ? slides[0].getBoundingClientRect().width : 0;
      fbTrack.style.transform = `translate3d(-${fbIndex * (slideW + gap)}px, 0, 0)`;

      if (fbDots) {
        fbDots.querySelectorAll('.fb-dot').forEach((d, i) => {
          d.classList.toggle('is-active', i === fbIndex);
        });
      }
    }

    function startAutoPlay() {
      stopAutoPlay();
      fbTimer = setInterval(() => {
        if (activeDialog === null) {
          goToFeedback(fbIndex + 1);
        }
      }, 4500);
    }

    function stopAutoPlay() {
      if (fbTimer) {
        clearInterval(fbTimer);
        fbTimer = null;
      }
    }

    function restartAutoPlay() {
      startAutoPlay();
    }

    if (fbPrev) {
      fbPrev.addEventListener('click', () => {
        goToFeedback(fbIndex - 1);
        restartAutoPlay();
      });
    }
    if (fbNext) {
      fbNext.addEventListener('click', () => {
        goToFeedback(fbIndex + 1);
        restartAutoPlay();
      });
    }

    fbCarousel.addEventListener('mouseenter', stopAutoPlay);
    fbCarousel.addEventListener('mouseleave', startAutoPlay);
    fbCarousel.addEventListener('focusin', stopAutoPlay);
    fbCarousel.addEventListener('focusout', startAutoPlay);

    let fbTouchX = 0;
    fbCarousel.addEventListener('touchstart', (e) => {
      fbTouchX = e.changedTouches[0].screenX;
      stopAutoPlay();
    }, { passive: true });
    fbCarousel.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].screenX - fbTouchX;
      if (Math.abs(dx) > 40) {
        goToFeedback(dx < 0 ? fbIndex + 1 : fbIndex - 1);
      }
      startAutoPlay();
    }, { passive: true });

    window.addEventListener('resize', () => {
      const maxIdx = getMaxIndex();
      if (fbIndex > maxIdx) fbIndex = maxIdx;
      renderDots();
      goToFeedback(fbIndex);
    });

    renderDots();
    goToFeedback(0);
    startAutoPlay();
  }

  if (lightboxPrev) {
    lightboxPrev.addEventListener('click', () => showSlide(currentIdx - 1));
  }
  if (lightboxNext) {
    lightboxNext.addEventListener('click', () => showSlide(currentIdx + 1));
  }

  document.querySelectorAll('[data-close-lightbox]').forEach((btn) => {
    btn.addEventListener('click', () => closeDialog(lightbox));
  });

  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeDialog(lightbox);
    });

    let touchStartX = 0;
    lightbox.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    lightbox.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].screenX - touchStartX;
      if (Math.abs(dx) > 45) {
        showSlide(dx < 0 ? currentIdx + 1 : currentIdx - 1);
      }
    }, { passive: true });
  }

  // Global keyboard: Escape closes, Tab traps, Left/Right browses lightbox
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeDialog) {
      closeDialog(activeDialog);
    } else if (e.key === 'Tab' && activeDialog) {
      trapFocus(e);
    } else if (activeDialog === lightbox && e.key === 'ArrowLeft') {
      showSlide(currentIdx - 1);
    } else if (activeDialog === lightbox && e.key === 'ArrowRight') {
      showSlide(currentIdx + 1);
    }
  });

  // Move-to-top button visibility & smooth scroll
  if (scrollTopBtn) {
    const toggleTopBtn = () => {
      scrollTopBtn.classList.toggle('is-visible', window.scrollY > 320);
    };
    window.addEventListener('scroll', toggleTopBtn, { passive: true });
    toggleTopBtn();
    scrollTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Hide only the 2 floating Zalo buttons when Contact/Footer is in view
  const contactSection = document.getElementById('lien-he');
  const siteFooter = document.querySelector('.site-footer');
  if (floatZaloGroup && 'IntersectionObserver' in window) {
    const visibleTargets = new Set();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) visibleTargets.add(entry.target);
          else visibleTargets.delete(entry.target);
        });
        floatZaloGroup.classList.toggle('is-hidden', visibleTargets.size > 0);
      },
      { threshold: 0.1 }
    );
    if (contactSection) observer.observe(contactSection);
    if (siteFooter) observer.observe(siteFooter);
  }
})();
