(() => {
  'use strict';
  const canonical = 'https://uknowjeon.github.io/wedding-invitation/';
  const toast = document.querySelector('.toast');
  let toastTimer;
  function notify(message) {
    clearTimeout(toastTimer);toast.textContent = message;toast.classList.add('is-visible');
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2400);
  }
  async function copy(text, message) {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else {
        const field = document.createElement('textarea');field.value = text;field.style.cssText = 'position:fixed;opacity:0;pointer-events:none';document.body.append(field);field.select();
        const ok = document.execCommand('copy');field.remove();if (!ok) throw new Error('copy');
      }
      notify(message);
    } catch { notify('복사하지 못했습니다. 번호를 길게 눌러 복사해 주세요.'); }
  }
  document.querySelectorAll('[data-group-toggle],[data-account-toggle]').forEach(button => {
    button.addEventListener('click', () => {
      const panel = document.getElementById(button.getAttribute('aria-controls'));
      const expanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!expanded));panel.hidden = expanded;
      if (button.hasAttribute('data-account-toggle')) button.textContent = expanded ? '계좌 보기' : '계좌 닫기';
    });
  });
  document.querySelectorAll('[data-copy-account]').forEach(button => button.addEventListener('click', () => copy(button.dataset.copyAccount.replace(/\D/g, ''), '계좌번호가 복사되었습니다.')));
  document.querySelector('[data-copy-address]')?.addEventListener('click', () => copy('서울 성북구 종암로 13 고려대학교 교우회관', '주소가 복사되었습니다.'));
  document.querySelector('[data-copy-link]')?.addEventListener('click', () => copy(canonical, '청첩장 링크가 복사되었습니다.'));
  document.querySelector('[data-share]')?.addEventListener('click', async () => {
    if (navigator.share) {
      try { await navigator.share({title:'전윤호 ♥ 이수정 결혼합니다',text:'2027년 3월 6일 토요일 오후 3시 · 고려대학교 교우회관 웨드유 웨딩',url:canonical}); }
      catch (error) { if (error.name !== 'AbortError') await copy(canonical, '청첩장 링크가 복사되었습니다.'); }
    } else await copy(canonical, '청첩장 링크가 복사되었습니다.');
  });
  const wedding = new Date('2027-03-06T15:00:00+09:00').getTime();
  const units = ['days','hours','minutes','seconds'];
  function updateCountdown() {
    let left = Math.max(0, Math.floor((wedding - Date.now())/1000));
    const values = [Math.floor(left/86400),Math.floor(left%86400/3600),Math.floor(left%3600/60),left%60];
    units.forEach((unit,index) => {
      const target = document.querySelector(`[data-count="${unit}"]`), value = String(values[index]).padStart(2,'0');
      if (target.dataset.value !== value) { target.replaceChildren(...[...value].map(digit => {const span = document.createElement('span');span.textContent = digit;return span;}));target.dataset.value = value; }
      target.setAttribute('aria-label',`${values[index]}${['일','시간','분','초'][index]}`);
    });
    document.querySelector('[data-countdown-days]').textContent = String(Math.ceil(Math.max(0,wedding-Date.now())/86400000));
  }
  updateCountdown();setInterval(updateCountdown,1000);

  function initScrollReveal() {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    if (preference.matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
    const animations = new Map();
    let observer;
    function finish(element) {
      observer?.unobserve(element);
      const animation = animations.get(element);
      animations.delete(element);
      animation?.cancel();
      element.dataset.scrollReveal = 'done';
    }
    function showEverything() {
      observer?.disconnect();
      [...animations.keys()].forEach(finish);
    }
    try {
      const selectors = [
        '.cover-info h1', '.cover-info > p', '.letter-line', '.letter-family > p',
        '.sec-title', '.calendar-date', '.calendar-month', '.calendar', '.countdown', '.countdown-note',
        '.venue-name', '.venue-address', '.navigation-label', '.map-links',
        '.account-intro', '.account-group', '.share-buttons', '.footer-names', '.footer-date'
      ];
      const targets = [...document.querySelectorAll(selectors.join(','))].filter(element => element.getClientRects().length);
      const delays = new WeakMap();
      document.querySelectorAll('.letter-copy > p,.letter-family,.cover-info').forEach(group => {
        const children = [...group.children].filter(element => targets.includes(element));
        children.forEach((element,index) => delays.set(element,index * 100));
      });
      observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          const animation = animations.get(entry.target);
          if (!animation) return;
          entry.target.dataset.scrollReveal = 'playing';
          animation.play();
        });
      }, {threshold:0.12,rootMargin:'0px 0px -5% 0px'});
      targets.forEach(element => {
        // Already passed content stays readable when opening a direct section link.
        if (element.getBoundingClientRect().bottom <= 0) {
          element.dataset.scrollReveal = 'done';
          return;
        }
        const animation = element.animate([
          {opacity:0,transform:'translateY(24px)'},
          {opacity:1,transform:'translateY(0)'}
        ], {duration:900,delay:delays.get(element) || 0,easing:'cubic-bezier(.22,.61,.36,1)',fill:'backwards'});
        animation.pause();
        animations.set(element,animation);
        element.dataset.scrollReveal = 'pending';
        animation.onfinish = () => finish(element);
        observer.observe(element);
      });
      document.addEventListener('focusin', event => {
        const element = event.target.closest?.('[data-scroll-reveal]');
        if (element && animations.has(element)) finish(element);
      });
      const onPreferenceChange = event => { if (event.matches) showEverything(); };
      if (preference.addEventListener) preference.addEventListener('change',onPreferenceChange);
      else preference.addListener(onPreferenceChange);
      addEventListener('beforeprint',showEverything);
      addEventListener('pagehide',showEverything,{once:true});
    } catch {
      // Animation is optional: a failure must never leave invitation text hidden.
      showEverything();
    }
  }
  initScrollReveal();
})();
