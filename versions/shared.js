(() => {
  'use strict';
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

  if ('IntersectionObserver' in window && !reducedMotion) {
    document.documentElement.classList.add('js');
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }), { threshold: .06 });
    document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));
  }
  const sectionNav = document.querySelector('.section-nav');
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
