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

// Repeat the original upward reveal on every genuine viewport re-entry.
// A second, wider observer rearms each group only after it has left the
// viewport by a safe margin, so elastic movement cannot retrigger itself.
if ('IntersectionObserver' in window && typeof Element.prototype.animate === 'function') {
  const groups = [...document.querySelectorAll('.hero .intro, .hero .pet, .hero .covers, .scene .reveal')];
  const states = new Map(groups.map((el, index) => [el, {
    armed: true, animation: null, lastVariant: -1, index
  }]));
  const variants = [
    {x: -7, tilt: -1.35, sx: 1.033, sy: .979},
    {x: 6, tilt: 1.15, sx: .975, sy: 1.045},
    {x: 5, tilt: -1.10, sx: 1.039, sy: .981},
    {x: -5, tilt: 1.45, sx: .980, sy: 1.038},
    {x: 8, tilt: .85, sx: 1.024, sy: .972},
    {x: -6, tilt: -.95, sx: .974, sy: 1.040}
  ];
  function replay(el) {
    const state = states.get(el);
    if (!state.armed || reducedMotion.matches) return;
    state.armed = false;
    if (state.animation) state.animation.cancel();
    const candidates = variants.map((_, i) => i).filter(i => i !== state.lastVariant);
    const variant = candidates[Math.floor(Math.random() * candidates.length)];
    state.lastVariant = variant;
    const {x, tilt, sx, sy} = variants[variant];
    const frame = (offset, opacity, tx, ty, rotation, scaleX, scaleY, easing) => ({
      offset, opacity, easing,
      transform: `translate3d(${tx}px,${ty}px,0) rotate(${rotation}deg) scale(${scaleX},${scaleY})`
    });
    state.animation = el.animate([
      frame(0, .20, 0, 54, 0, .97, .97, 'cubic-bezier(.18,.67,.25,1)'),
      frame(.37, 1, x*.20, 3, tilt*.12, .998, 1.008, 'ease-out'),
      frame(.54, 1, x, -6, tilt, sx, sy, 'ease-in-out'),
      frame(.69, 1, -x*.52, 3, -tilt*.55, 1-(sx-1)*.52, 1-(sy-1)*.52, 'ease-in-out'),
      frame(.82, 1, x*.24, -1.6, tilt*.25, 1+(sx-1)*.25, 1+(sy-1)*.25, 'ease-in-out'),
      frame(.92, 1, -x*.08, .5, -tilt*.09, 1-(sx-1)*.08, 1-(sy-1)*.08, 'ease-out'),
      frame(1, 1, 0, 0, 0, 1, 1, 'linear')
    ], {
      duration: 1050 + (state.index % 3)*55,
      delay: (state.index % 3)*45,
      fill: 'backwards'
    });
  }
  const entryObserver = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) replay(entry.target);
  }, {threshold: 0});
  const rearmObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) continue;
      const state = states.get(entry.target);
      state.armed = true;
      if (state.animation) { state.animation.cancel(); state.animation = null; }
    }
  }, {rootMargin: '80px 0px 80px 0px', threshold: 0});
  groups.forEach(el => {
    entryObserver.observe(el);
    rearmObserver.observe(el);
  });
  reducedMotion.addEventListener('change', () => {
    for (const state of states.values()) {
      if (state.animation) state.animation.cancel();
      state.animation = null;
      state.armed = true;
    }
  });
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
