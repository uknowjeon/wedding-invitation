(() => {
  'use strict';
  const gallery = document.querySelector('[data-wedding-gallery]');
  const viewer = document.querySelector('[data-photo-viewer]');
  if (!gallery || !viewer) return;
  const mainButton = gallery.querySelector('[data-gallery-stage]');
  const mainImage = mainButton.querySelector('img');
  const track = gallery.querySelector('[data-gallery-track]');
  const thumbnails = [...track.querySelectorAll('[data-photo-index]')];
  const pauseButton = gallery.querySelector('[data-gallery-pause]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const photos = thumbnails.map((button,index) => ({ src:button.querySelector('img').getAttribute('src').replace(/-thumb(?=\.webp(?:[?#]|$))/,''),alt:`전윤호와 이수정의 웨딩 사진 ${index+1}`,position:button.dataset.photoPosition||'50% 50%' }));
  const main = document.querySelector('main');
  const nav = document.querySelector('.section-nav');
  let current = 0, timer, request = 0, inView = false, paused = reducedMotion, gesture = null, ignoreClickUntil = 0, opener = null;
  function stop() { clearTimeout(timer); }
  function schedule() {
    stop();
    if (paused || !inView || document.hidden || !viewer.hidden || gesture) return;
    timer = setTimeout(() => select(current+1),3000);
  }
  function centerThumbnail(animate=true) {
    const button = thumbnails[current];
    track.scrollTo({ left:button.offsetLeft - (track.clientWidth-button.clientWidth)/2,behavior:animate&&!reducedMotion?'smooth':'instant' });
  }
  function select(index) {
    current = (index+photos.length)%photos.length;
    const photo = photos[current], ownRequest = ++request;
    thumbnails.forEach((button,i) => { button.classList.toggle('is-active',i===current);button.setAttribute('aria-pressed',String(i===current)); });
    centerThumbnail();
    const image = new Image();
    image.onload = () => {
      if (ownRequest !== request) return;
      mainImage.src = photo.src;mainImage.alt = photo.alt;mainImage.style.objectPosition=photo.position;
      if (!reducedMotion) mainImage.animate([{opacity:.45},{opacity:1}],{duration:350,easing:'ease-out'});
    };
    image.src = photo.src;
    if (!viewer.hidden) { viewer.querySelector('img').src=photo.src;viewer.querySelector('img').alt=photo.alt; }
    const next = new Image();next.src=photos[(current+1)%photos.length].src;
    schedule();
  }
  thumbnails.forEach((button,index) => button.addEventListener('click',()=>select(index)));
  pauseButton.setAttribute('aria-pressed',String(paused));
  pauseButton.textContent=paused?'자동 넘김 시작':'자동 넘김 일시정지';
  pauseButton.addEventListener('click',()=>{paused=!paused;pauseButton.setAttribute('aria-pressed',String(paused));pauseButton.textContent=paused?'자동 넘김 시작':'자동 넘김 일시정지';schedule();});
  if ('IntersectionObserver' in window) new IntersectionObserver((entries)=>{inView=entries[0].isIntersecting;schedule();},{threshold:.2}).observe(gallery);
  else { inView=true;schedule(); }
  document.addEventListener('visibilitychange',schedule);
  function open() {
    if (Date.now()<ignoreClickUntil) return;
    opener=document.activeElement;stop();viewer.hidden=false;
    viewer.querySelector('img').src=photos[current].src;viewer.querySelector('img').alt=photos[current].alt;
    main.inert=true;if(nav)nav.inert=true;document.body.style.overflow='hidden';
    viewer.querySelector('[data-viewer-close]').focus();viewer.requestFullscreen?.().catch(()=>{});
  }
  function close() {
    if(viewer.hidden)return;
    viewer.hidden=true;main.inert=false;if(nav)nav.inert=false;document.body.style.overflow='';
    viewer.querySelector('img').removeAttribute('src');
    if(document.fullscreenElement===viewer)document.exitFullscreen().catch(()=>{});
    opener?.focus({preventScroll:true});schedule();
  }
  mainButton.addEventListener('click',open);
  viewer.addEventListener('click',(event)=>{const button=event.target.closest('[data-viewer-step]');if(button)select(current+Number(button.dataset.viewerStep));else if(event.target===viewer||event.target.closest('[data-viewer-close]'))close();});
  document.addEventListener('keydown',(event)=>{
    if(viewer.hidden)return;
    if(event.key==='Escape'){event.preventDefault();close();}
    else if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();select(current+(event.key==='ArrowRight'?1:-1));}
    else if(event.key==='Tab'){const buttons=[...viewer.querySelectorAll('button')],first=buttons[0],last=buttons.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}
  });
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&!viewer.hidden)close();});
  for(const surface of [mainButton,viewer]){
    surface.addEventListener('touchstart',(event)=>{stop();gesture=event.touches.length===1?{x:event.touches[0].clientX,y:event.touches[0].clientY}:null;},{passive:true});
    surface.addEventListener('touchend',(event)=>{if(gesture&&event.changedTouches.length===1){const dx=event.changedTouches[0].clientX-gesture.x,dy=event.changedTouches[0].clientY-gesture.y;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.2){ignoreClickUntil=Date.now()+400;select(current+(dx<0?1:-1));}}gesture=null;schedule();},{passive:true});
    surface.addEventListener('touchcancel',()=>{gesture=null;schedule();});
  }
  track.addEventListener('touchstart',stop,{passive:true});track.addEventListener('touchend',schedule,{passive:true});
  viewer.addEventListener('touchmove',(event)=>event.preventDefault(),{passive:false});
  for(const eventName of ['dblclick','gesturestart','contextmenu'])viewer.addEventListener(eventName,(event)=>event.preventDefault());
  window.addEventListener('resize',()=>centerThumbnail(false));
})();
