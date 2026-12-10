(() => {
  'use strict';
  const photos = Array.from({ length: 20 }, (_, index) => ({
    src: `../assets/gallery/photo-${String(index + 1).padStart(2, '0')}.webp`,
    alt: `전윤호와 이수정의 웨딩 사진 ${index + 1}`,
  }));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toast = document.querySelector('.toast');
  let toastTimer;
  function notify(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }
  async function copyText(text) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch { /* Fall back for browsers with restricted clipboard access. */ }
    const field = document.createElement('textarea');
    field.value = text;
    field.readOnly = true;
    field.style.cssText = 'position:fixed;left:0;top:0;opacity:0;font-size:16px';
    document.body.append(field);
    field.select();
    field.setSelectionRange(0, text.length);
    let copied = false;
    try { copied = document.execCommand('copy'); } catch { /* Browser does not support copying. */ }
    field.remove();
    return copied;
  }
  document.querySelectorAll('[data-account-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const details = document.getElementById(button.getAttribute('aria-controls'));
      if (!details) return;
      const opening = details.hidden;
      details.hidden = !opening;
      button.setAttribute('aria-expanded', String(opening));
      button.textContent = opening ? '접기' : '계좌 보기';
    });
  });
  document.querySelectorAll('[data-copy-account]').forEach((button) => {
    button.addEventListener('click', async () => {
      const digits = button.dataset.copyAccount.replace(/\D/g, '');
      notify(await copyText(digits) ? '계좌번호 숫자만 복사했습니다.' : '복사하지 못했습니다. 계좌번호를 직접 확인해 주세요.');
      button.focus({ preventScroll: true });
    });
  });
  document.querySelector('[data-copy-address]')?.addEventListener('click', async () => {
    notify(await copyText('서울 성북구 종암로 13 고려대학교 교우회관 웨드유 웨딩') ? '주소를 복사했습니다.' : '주소를 복사하지 못했습니다.');
  });
  document.querySelector('[data-share]')?.addEventListener('click', async () => {
    const url = new URL(location.pathname, location.origin).href;
    try {
      if (navigator.share) await navigator.share({ title: '전윤호 ♥ 이수정 결혼합니다', text: '2027년 3월 6일 토요일 오후 3시, 결혼식에 초대합니다.', url });
      else notify(await copyText(url) ? '이 청첩장의 링크를 복사했습니다.' : '링크를 복사하지 못했습니다.');
    } catch (error) { if (error.name !== 'AbortError') notify('공유하지 못했습니다.'); }
  });

  const weddingTime = new Date('2027-03-06T15:00:00+09:00').getTime();
  function updateCountdown() {
    const total = Math.max(0, Math.floor((weddingTime - Date.now()) / 1000));
    const values = { days: Math.floor(total / 86400), hours: Math.floor(total / 3600) % 24, minutes: Math.floor(total / 60) % 60, seconds: total % 60 };
    Object.entries(values).forEach(([unit, value]) => {
      document.querySelectorAll(`[data-count="${unit}"]`).forEach((node) => { node.textContent = String(value).padStart(2, '0'); });
    });
    const days = document.querySelector('[data-countdown-days]');
    if (days) days.textContent = String(Math.ceil(Math.max(0, weddingTime - Date.now()) / 86400000));
    if (total === 0) document.querySelector('.countdown-note').textContent = '함께해 주셔서 감사합니다.';
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  const more = document.querySelector('[data-gallery-more]');
  more?.addEventListener('click', () => {
    const expanded = more.getAttribute('aria-expanded') !== 'true';
    document.querySelectorAll('[data-gallery-extra]').forEach((button) => {
      button.hidden = !expanded;
      const image = button.querySelector('img[data-src]');
      if (expanded && image) { image.src = image.dataset.src; delete image.dataset.src; }
    });
    more.setAttribute('aria-expanded', String(expanded));
    more.querySelector('span').textContent = expanded ? '사진 접기' : '사진 11장 더 보기';
    if (!expanded) document.getElementById('gallery').scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' });
  });

  let carouselIndex = 0;
  const carousel = document.querySelector('[data-carousel]');
  function showCarousel(index) {
    carouselIndex = (index + photos.length) % photos.length;
    const photo = photos[carouselIndex];
    const image = carousel.querySelector('[data-carousel-image]');
    image.src = photo.src;
    image.alt = photo.alt;
    const picture = carousel.querySelector('[data-gallery-open]');
    picture.dataset.galleryOpen = String(carouselIndex);
    picture.setAttribute('aria-label', `${carouselIndex + 1}번째 사진 크게 보기`);
    carousel.querySelector('[data-carousel-count]').textContent = `${carouselIndex + 1} / ${photos.length}`;
  }
  carousel?.querySelectorAll('[data-carousel-step]').forEach((button) => {
    button.addEventListener('click', () => showCarousel(carouselIndex + Number(button.dataset.carouselStep)));
  });

  const lightbox = document.getElementById('lightbox');
  const main = document.querySelector('main');
  const sectionNav = document.querySelector('.section-nav');
  let currentPhoto = 0;
  let opener = null;
  let suppressGalleryClickUntil = 0;
  function showPhoto(index) {
    currentPhoto = (index + photos.length) % photos.length;
    const photo = photos[currentPhoto];
    lightbox.querySelector('img').src = photo.src;
    lightbox.querySelector('img').alt = photo.alt;
    lightbox.querySelector('.lightbox-count').textContent = `${currentPhoto + 1} / ${photos.length}`;
    [-1, 1].forEach((step) => {
      const image = new Image();
      image.src = photos[(currentPhoto + step + photos.length) % photos.length].src;
    });
  }
  function openPhoto(index, button) {
    if (!Number.isInteger(index) || index < 0 || index >= photos.length) return;
    opener = button;
    showPhoto(index);
    lightbox.hidden = false;
    main.inert = true;
    if (sectionNav) sectionNav.inert = true;
    document.body.style.overflow = 'hidden';
    lightbox.querySelector('[data-lightbox-close]').focus();
    lightbox.requestFullscreen?.().catch(() => {});
  }
  function closePhoto() {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    main.inert = false;
    if (sectionNav) sectionNav.inert = false;
    document.body.style.overflow = '';
    lightbox.querySelector('img').removeAttribute('src');
    if (document.fullscreenElement === lightbox) document.exitFullscreen().catch(() => {});
    opener?.focus({ preventScroll: true });
  }
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-gallery-open]');
    if (button && Date.now() >= suppressGalleryClickUntil) openPhoto(Number(button.dataset.galleryOpen), button);
  });
  lightbox.addEventListener('click', (event) => {
    const step = event.target.closest('[data-lightbox-step]');
    if (step) showPhoto(currentPhoto + Number(step.dataset.lightboxStep));
    else if (event.target === lightbox || event.target.closest('[data-lightbox-close]')) closePhoto();
  });
  document.addEventListener('keydown', (event) => {
    if (lightbox.hidden) return;
    if (event.key === 'Escape') { event.preventDefault(); closePhoto(); }
    else if (event.key === 'ArrowLeft') { event.preventDefault(); showPhoto(currentPhoto - 1); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); showPhoto(currentPhoto + 1); }
    else if (event.key === 'Tab') {
      const buttons = [...lightbox.querySelectorAll('button')];
      const first = buttons[0], last = buttons.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && !lightbox.hidden) closePhoto(); });
  function enableSwipe(element, navigate) {
    let start = null;
    element.addEventListener('touchstart', (event) => {
      start = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
    }, { passive: true });
    element.addEventListener('touchend', (event) => {
      if (!start || event.changedTouches.length !== 1) return;
      const dx = event.changedTouches[0].clientX - start.x;
      const dy = event.changedTouches[0].clientY - start.y;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        suppressGalleryClickUntil = Date.now() + 400;
        navigate(dx < 0 ? 1 : -1);
      }
      start = null;
    }, { passive: true });
    element.addEventListener('touchcancel', () => { start = null; });
  }
  enableSwipe(lightbox, (step) => showPhoto(currentPhoto + step));
  if (carousel) enableSwipe(carousel, (step) => showCarousel(carouselIndex + step));
  lightbox.addEventListener('touchmove', (event) => event.preventDefault(), { passive: false });
  ['gesturestart', 'dblclick', 'contextmenu'].forEach((name) => lightbox.addEventListener(name, (event) => event.preventDefault()));

  if ('IntersectionObserver' in window && !reducedMotion) {
    document.documentElement.classList.add('js');
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }), { threshold: .06 });
    document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));
  }
  if (sectionNav) {
    let queued = false;
    const updateNav = () => {
      document.body.classList.toggle('has-scrolled', scrollY > 500);
      queued = false;
    };
    window.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(updateNav); } }, { passive: true });
    updateNav();
  }
  document.querySelector('.opening')?.addEventListener('animationend', (event) => event.currentTarget.remove(), { once: true });
})();
