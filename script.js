(function () {
  const zaloModal = document.getElementById('zaloModal');
  const quickMsg = document.getElementById('quickMsg');
  const copyMsgBtn = document.getElementById('copyMsgBtn');
  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');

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

  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');

  function openZaloModal(presetText) {
    if (presetText && quickMsg) {
      quickMsg.value = presetText;
    }
    zaloModal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeZaloModal() {
    zaloModal.hidden = true;
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-open-zalo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openZaloModal(btn.getAttribute('data-preset'));
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeZaloModal);
  });

  if (zaloModal) {
    zaloModal.addEventListener('click', (e) => {
      if (e.target === zaloModal) closeZaloModal();
    });
  }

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
        copyMsgBtn.textContent = 'Đã sao chép tin nhắn mẫu!';
      }
    });
  }

  // Quick preset chips in Zalo modal
  const chips = document.querySelectorAll('[data-chip]');
  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      chips.forEach((c) => c.classList.remove('is-active'));
      chip.classList.add('is-active');
      if (quickMsg) {
        quickMsg.value = chip.getAttribute('data-chip') || '';
      }
    });
  });

  // Auto-copy message when clicking a Zalo open button inside modal
  document.querySelectorAll('.zalo-open-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (quickMsg && navigator.clipboard) {
        navigator.clipboard.writeText(quickMsg.value.trim()).catch(() => {});
      }
    });
  });

  // Hide floating dock when the Contact/Footer area is visible so it never overlaps footer links
  const floatingDock = document.querySelector('.floating-dock');
  const contactSection = document.getElementById('lien-he');
  const siteFooter = document.querySelector('.site-footer');
  if (floatingDock && 'IntersectionObserver' in window) {
    const visibleTargets = new Set();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleTargets.add(entry.target);
          } else {
            visibleTargets.delete(entry.target);
          }
        });
        floatingDock.classList.toggle('is-hidden', visibleTargets.size > 0);
      },
      { threshold: 0.1 }
    );
    if (contactSection) observer.observe(contactSection);
    if (siteFooter) observer.observe(siteFooter);
  }

  // Lightbox for real photos
  function openLightbox(src, caption) {
    lightboxImg.src = src;
    lightboxImg.alt = caption || 'Ảnh thật Bếp Mẹ Hạnh';
    lightboxCaption.textContent = caption || '';
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.hidden = true;
    lightboxImg.src = '';
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-lightbox]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openLightbox(btn.getAttribute('data-lightbox'), btn.getAttribute('data-caption'));
    });
  });

  document.querySelectorAll('[data-close-lightbox]').forEach((btn) => {
    btn.addEventListener('click', closeLightbox);
  });

  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (zaloModal && !zaloModal.hidden) closeZaloModal();
      if (lightbox && !lightbox.hidden) closeLightbox();
    }
  });
})();
