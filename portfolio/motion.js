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

// Reveal each content group as it comes into view; no abrupt scroll snapping.
if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  document.body.classList.add('animated');
  const revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.remove('awaiting');
      entry.target.classList.add('flow-in');
      revealObserver.unobserve(entry.target);
    }
  }, {threshold: .08});
  document.querySelectorAll('.scene .reveal').forEach(el => {
    if (el.getBoundingClientRect().top >= innerHeight) {
      el.classList.add('awaiting');
      revealObserver.observe(el);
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

// Switch to the new real screenshots only after both assets are available.
// The previous screenshots remain functional while assets are being uploaded.
(async () => {
  const items = [
    {src:'assets/lunaxy-real-home.webp', label:'首页 · 最近播放与私人电台', alt:'Lunaxy Music 真实首页'},
    {src:'assets/lunaxy-real-player.webp', label:'播放页 · 星空黑胶', alt:'Lunaxy Music 真实黑胶播放页'}
  ];
  const loaded = await Promise.all(items.map(item => new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = item.src;
  })));
  if (loaded.some(image => !image)) return;
  document.querySelectorAll('.lunaxy-showcase .shot').forEach((shot, index) => {
    const item = items[index];
    if (!item) return;
    const img = shot.querySelector('img');
    img.src = item.src; img.alt = item.alt;
    img.width = loaded[index].naturalWidth; img.height = loaded[index].naturalHeight;
    shot.href = item.src;
    shot.querySelector('span').textContent = item.label;
  });
  const thumb = document.querySelector('.cover.music .thumb');
  if (!thumb) return;
  const pair = document.createElement('div');
  pair.className = 'real-cover-pair';
  for (const item of items) {
    const img = document.createElement('img');
    img.src = item.src; img.alt = item.alt;
    pair.append(img);
  }
  thumb.replaceChildren(pair);
})();
