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

  // Enhanced Lightbox (Gallery list + Prev/Next + Counter + Thumbnails + Swipe)
  const galleryItems = Array.from(document.querySelectorAll('[data-lightbox]')).map((el) => {
    const thumbImg = el.querySelector('img');
    return {
      el,
      src: el.getAttribute('data-lightbox'),
      thumb: thumbImg ? (thumbImg.currentSrc || thumbImg.getAttribute('src')) : el.getAttribute('data-lightbox'),
      caption: el.getAttribute('data-caption') || '',
    };
  });

  let currentIdx = 0;

  function renderLightboxThumbs() {
    if (!lightboxThumbs) return;
    lightboxThumbs.innerHTML = '';
    galleryItems.forEach((item, idx) => {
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
    if (!galleryItems.length) return;
    currentIdx = (idx + galleryItems.length) % galleryItems.length;
    const item = galleryItems[currentIdx];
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
      lightboxCounter.textContent = `${currentIdx + 1} / ${galleryItems.length}`;
    }
    if (lightboxThumbs) {
      lightboxThumbs.querySelectorAll('.lightbox-thumb').forEach((t, i) => {
        t.classList.toggle('is-active', i === currentIdx);
      });
    }
  }

  galleryItems.forEach((item, idx) => {
    item.el.addEventListener('click', () => {
      currentIdx = idx;
      renderLightboxThumbs();
      lightboxImg.src = item.src;
      lightboxImg.alt = item.caption || 'Ảnh thật Bếp Mẹ Hạnh';
      lightboxCaption.textContent = item.caption;
      if (lightboxCounter) {
        lightboxCounter.textContent = `${currentIdx + 1} / ${galleryItems.length}`;
      }
      openDialog(lightbox, item.el);
    });
  });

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
