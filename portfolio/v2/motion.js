const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const pet = document.querySelector('#pet');
const sprite = document.querySelector('#sprite');
const profile = document.querySelector('#profile');

pet.addEventListener('click', () => profile.showModal());
profile.querySelector('.close').addEventListener('click', () => profile.close());
profile.addEventListener('click', event => {
  if (event.target !== profile) return;
  const rect = profile.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) profile.close();
});

const frames = [
  { id: 27, duration: 950, movement: [0, -9, 0] },
  { id: 28, duration: 820, movement: [0, -4, 0] },
  { id: 29, duration: 900, movement: [-14, -23, 0] },
  { id: 25, duration: 850, movement: [0, -5, 0] }
];
const idle = 'assets/lily-26.webp';
const poses = frames.map(frame => {
  const image = new Image();
  image.src = `assets/lily-${frame.id}.webp`;
  return { ...frame, image };
});
let poseIndex = 0;
let heroVisible = true;
new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting;
}).observe(pet);
setInterval(() => {
  if (reducedMotion.matches || !heroVisible || document.hidden || profile.open) return;
  const pose = poses[poseIndex];
  poseIndex = (poseIndex + 1) % poses.length;
  if (!pose.image.complete || !pose.image.naturalWidth) return;
  sprite.src = pose.image.src;
  sprite.animate(pose.movement.map(y => ({ transform: `translateY(${y}px)` })),
    { duration: pose.duration, easing: 'ease-in-out' });
  setTimeout(() => { sprite.src = idle; }, pose.duration);
}, 3200);

// V2: each content block reveals when it actually reaches the visible screen.
if (typeof Element.prototype.animate === 'function') {
  // Never animate a parent and its children together: long mobile chapters
  // keep their lower cards armed until those cards individually enter view.
  const selector = '.scene .copy, .scene .browser-shot, .scene .shot, .scene .feature-grid article, .scene .gesture-guide';
  const targets = [...document.querySelectorAll(selector)];
  const states = new Map(targets.map(el => [el, {phase:'waiting', animation:null}]));
  const mobile = matchMedia('(max-width:760px)');
  let scheduled = false;
  function viewport() {
    const vv = window.visualViewport;
    const top = vv ? vv.offsetTop : 0;
    const height = vv ? vv.height : window.innerHeight;
    return {top, bottom:top+height, height};
  }
  function enoughVisible(rect, view) {
    const overlap = Math.max(0, Math.min(rect.bottom, view.bottom) - Math.max(rect.top, view.top));
    return overlap >= Math.min(rect.height*.18, view.height*.12, 72);
  }
  function direction(el) {
    const siblings = [...el.parentElement.children].filter(node => states.has(node));
    const index = Math.max(0, siblings.indexOf(el));
    const narrow = mobile.matches;
    const horizontal = narrow ? 18 : 38;
    const vertical = narrow ? 36 : 54;
    if (el.classList.contains('copy')) return [el.closest('.music,.love') && !narrow ? 0 : -horizontal, el.closest('.music,.love') && !narrow ? vertical : 0];
    if (el.classList.contains('browser-shot')) return [horizontal,0];
    if (el.matches('.feature-grid article')) {
      return index%3===0 ? [0,vertical] : [index%3===1 ? -horizontal : horizontal,0];
    }
    if (el.classList.contains('gesture-guide')) return [0,vertical];
    return index%2===0 ? [-horizontal,0] : [horizontal,0];
  }
  function reveal(el, delay=0) {
    const state = states.get(el);
    if (state.phase !== 'waiting') return;
    state.phase = 'shown';
    el.classList.remove('is-waiting');
    if (reducedMotion.matches) return;
    const [x,y] = direction(el);
    const duration = el.classList.contains('copy') ? 1250 : 1150;
    // Independent translate preserves static image tilts and press feedback.
    // No animated scaling, rotation, or liquid distortion.
    state.animation = el.animate([
      {opacity:0,translate:x+'px '+y+'px'},
      {opacity:1,translate:'0px 0px'}
    ], {duration, delay, easing:'cubic-bezier(.21,.74,.25,1)', fill:'backwards'});
    const animation = state.animation;
    animation.onfinish = () => { if (state.animation===animation) state.animation=null; };
  }
  function scan() {
    scheduled=false;
    if (reducedMotion.matches) return;
    const view=viewport();
    const entering=[];
    for (const el of targets) {
      const state=states.get(el);
      const rect=el.getBoundingClientRect();
      if (!rect.height || !rect.width) continue;
      // Hysteresis: only rearm after a genuine exit, not a minor scroll bounce.
      if (state.phase==='shown' && (rect.bottom < view.top-40 || rect.top > view.bottom+40)) {
        if (state.animation) state.animation.cancel();
        state.animation=null;
        state.phase='waiting';
        el.classList.add('is-waiting');
      }
      if (state.phase==='waiting' && enoughVisible(rect,view)) entering.push({el,rect});
    }
    entering.sort((a,b)=>Math.abs(a.rect.top-b.rect.top)<12 ? a.rect.left-b.rect.left : a.rect.top-b.rect.top);
    const batches=new Map();
    for (const {el} of entering) {
      const parent=el.parentElement;
      const index=batches.get(parent)||0;
      batches.set(parent,index+1);
      // Only stagger items already visible together; never start unseen cards.
      reveal(el,Math.min(index*145,290));
    }
  }
  function schedule() {
    if (!scheduled) { scheduled=true; requestAnimationFrame(scan); }
  }
  function configure() {
    document.body.classList.toggle('viewport-reveal',!reducedMotion.matches);
    for (const [el,state] of states) {
      if (state.animation) state.animation.cancel();
      state.animation=null;
      state.phase=reducedMotion.matches?'shown':'waiting';
      el.classList.toggle('is-waiting',!reducedMotion.matches);
    }
    scan();
  }
  targets.forEach(el=>el.setAttribute('data-scroll-reveal',''));
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  window.visualViewport?.addEventListener('resize',schedule,{passive:true});
  window.visualViewport?.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('pageshow',schedule);
  document.addEventListener('load',schedule,true);
  if ('ResizeObserver' in window) {
    const resizeObserver=new ResizeObserver(schedule);
    targets.forEach(el=>resizeObserver.observe(el));
  }
  document.addEventListener('focusin',event=>{
    const target=event.target.closest('[data-scroll-reveal]');
    if(target && states.has(target)) reveal(target);
  });
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change',configure);
  else if (reducedMotion.addListener) reducedMotion.addListener(configure);
  configure();
}

const tabs = document.querySelectorAll('.tabs button');
tabs.forEach(button => button.addEventListener('click', () => {
  tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab === button)));
}));

const gallery = document.querySelector('#gallery');
const galleryImage = gallery.querySelector('img');
const galleryCaption = gallery.querySelector('p');

document.querySelectorAll('.shot').forEach(link => {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const label = link.querySelector('img').alt;
    galleryImage.src = link.href;
    galleryImage.alt = label;
    galleryCaption.textContent = label;
    gallery.showModal();
  });
});
gallery.querySelector('.close').addEventListener('click', () => gallery.close());
gallery.addEventListener('click', event => {
  if (event.target === gallery) gallery.close();
});
