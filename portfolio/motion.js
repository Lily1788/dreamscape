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

// Original chapter-level reveal, with a tiny varied liquid finish.
if ('IntersectionObserver' in window) {
  const scenes = [...document.querySelectorAll('.scene')];
  const variants = [[1.005,.997,-.28],[.997,1.006,.24],[1.006,.998,.20],[.998,1.005,-.23],[1.004,.996,.30],[.996,1.004,-.20]];
  const previous = new WeakMap();
  function vary(el) {
    const choices = variants.map((_,i)=>i).filter(i=>i!==previous.get(el));
    const pick = choices[Math.floor(Math.random()*choices.length)];
    previous.set(el,pick);
    const [sx,sy,angle] = variants[pick];
    const strength = el.matches('.reveal') ? 1 : .65;
    const dx = (sx-1)*strength, dy = (sy-1)*strength, tilt = angle*strength;
    el.style.setProperty('--fluid-stretch', `${1+dx} ${1+dy}`);
    el.style.setProperty('--fluid-tilt', `${tilt}deg`);
    el.style.setProperty('--fluid-recoil', `${1-dx*.42} ${1-dy*.42}`);
    el.style.setProperty('--fluid-reverse', `${-tilt*.42}deg`);
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const scene = entry.target;
      if (!entry.isIntersecting || entry.intersectionRatio === 0) {
        scene.classList.remove('visible');
        continue;
      }
      if (scene.classList.contains('visible')) continue;
      scene.querySelectorAll('.reveal, .scrapbook .shot, .feature-grid article, .filmstrip .shot, .love-gallery .shot, .lunaxy-showcase .shot, .love-preview .shot, .love-preview figure').forEach(vary);
      scene.classList.add('visible');
    }
  }, {threshold: [0,.16]});
  document.body.classList.add('animated');
  scenes.forEach(scene=>observer.observe(scene));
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
