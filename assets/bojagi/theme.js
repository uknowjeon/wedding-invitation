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
  const nav = document.querySelector('.section-nav'), links = [...nav.querySelectorAll('a')];
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  let queued = false, active = null;
  function updateNav() {
    queued = false;
    nav.classList.toggle('is-visible', document.querySelector('.cover').getBoundingClientRect().bottom < 40);
    let index = 0;
    sections.forEach((section,i) => {if (section.getBoundingClientRect().top <= innerHeight*.35) index = i;});
    if (active !== index) {
      active = index;
      links.forEach((link,i) => {if(i===index)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});
      const link = links[index];nav.scrollTo({left:link.offsetLeft-(nav.clientWidth-link.offsetWidth)/2,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
  }
  addEventListener('scroll', () => {if (!queued) {queued=true;requestAnimationFrame(updateNav);}}, {passive:true});
  addEventListener('resize', updateNav);updateNav();
})();
