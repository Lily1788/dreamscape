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



// V3: special cover opening plus V2 individual viewport-triggered reveals.
if (typeof Element.prototype.animate === 'function') {
  // Never animate a parent and its children together: long mobile chapters
  // keep their lower cards armed until those cards individually enter view.
  const selector = '.hero header, .hero .intro, .hero .pet, .scene .copy, .scene .browser-shot, .scene .shot, .scene .feature-grid article, .scene .gesture-guide';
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
    // V3 cover opening: objects converge from distinct directions, no rotation or scaling.
    if (el.closest('.hero')) {
      const hx = narrow ? 30 : 52;
      const hy = narrow ? 38 : 58;
      if (el.matches('header')) return [0,-(narrow ? 12 : 18)];
      if (el.matches('.intro')) return [-hx,hy*.55];
      if (el.matches('.pet')) return [hx,-hy*.60];
      if (el.matches('.cover.diary')) return [-hx,0];
      if (el.matches('.cover.music')) return [hx,0];
      if (el.matches('.cover.motion')) return [-hx*.80,hy*.80];
      if (el.matches('.cover.dream')) return [hx*.80,hy*.80];
      if (el.matches('.cover.love')) return [0,hy];
    }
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
    const opening = !!el.closest('.hero');
    const duration = opening ? (el.matches('header') ? 850 : el.matches('.cover') ? 1150 : 1200) : el.classList.contains('copy') ? 1250 : 1150;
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
    // Only items visible in this scan are staged. Cards further below the fold
    // remain hidden and armed until the visitor scrolls to them.
    const openingIntro = entering.some(({el})=>el.matches('.hero .intro,.hero .pet'));
    const openingCards = entering.filter(({el})=>el.matches('.hero .cover'));
    for (const {el} of entering) {
      const parent=el.parentElement;
      const index=batches.get(parent)||0;
      batches.set(parent,index+1);
      // Only stagger items already visible together; never start unseen cards.
      if (el.matches('.hero header')) reveal(el,0);
      else if (el.matches('.hero .intro')) reveal(el,90);
      else if (el.matches('.hero .pet')) reveal(el,180);
      else if (el.matches('.hero .cover')) {
        const n=openingCards.findIndex(item=>item.el===el);
        reveal(el,(openingIntro?350:0)+Math.min(n*(mobile.matches?110:130),520));
      } else reveal(el,Math.min(index*145,290));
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

// V4 - normal browsers download directly. Embedded browsers get real OS/browser guidance.
// Browser pages cannot force an external app or bypass an OS download restriction.
const downloadHelp = document.querySelector('#download-help');
const downloadContinue = document.querySelector('#download-continue');
const downloadMessage = document.querySelector('#download-message');
const downloadStatus = document.querySelector('#download-status');
const embeddedBrowser = /MicroMessenger|QQ\/|Weibo|AlipayClient|DingTalk|Lark|BytedanceWebview/i.test(navigator.userAgent);
document.addEventListener('click', event => {
  const link = event.target.closest('.download-action'); if (!link) return;
  if (!embeddedBrowser) return;
  event.preventDefault();
  downloadHelp.querySelector('#download-title').textContent=link.dataset.project;
  downloadMessage.textContent='当前可能是应用内浏览器。请从右上角菜单选择「在浏览器打开」，再点击下载图标；也可复制下载链接，到系统浏览器打开。文件类型：'+link.dataset.format+'。';
  downloadContinue.href=link.href;
  if(link.hasAttribute('download')) downloadContinue.setAttribute('download',''); else downloadContinue.removeAttribute('download');
  downloadStatus.textContent='';
  downloadHelp.showModal();
});
downloadHelp.querySelector('.close').addEventListener('click',()=>downloadHelp.close());
downloadHelp.addEventListener('click',e=>{if(e.target===downloadHelp)downloadHelp.close()});
document.querySelector('#download-copy').addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(downloadContinue.href);downloadStatus.textContent='链接已复制。'}
  catch{downloadStatus.textContent='请长按「继续下载」复制链接。'}
});

// V5 physical carousel: cyclic angle (unbounded position), spring velocity, direct manipulation.
// Card transforms never reset during interruption. 5 persistent DOM objects rotate through 360 deg.
(()=>{
const stage=document.querySelector('#fan-stage'), stack=document.querySelector('#fan-stack');
const cards=[...stack.querySelectorAll('.fan-card')], count=cards.length, tau=Math.PI*2;
const metadata=[
 {id:'diary',name:'朝夕日记',kind:'Android · 双人日记',description:'把两个人的心情，记进同一本日历。',link:'#diary'},
 {id:'music',name:'Lunaxy Music',kind:'Android · 音乐播放器',description:'听歌的时候，少打断一点。',link:'#music'},
 {id:'motion',name:'FMV 动效库',kind:'Web · 交互动效',description:'把用过的动效，做成能复用的组件。',link:'https://c666249.github.io/FMV/'},
 {id:'dream',name:'Dreamscape AR',kind:'Web · 实时手势',description:'伸出手，让镜头里的世界跟着变。',link:'https://lily1788.github.io/dreamscape/?v=0.5.5'},
 {id:'love',name:'互动情书',kind:'Web · 实时手势',description:'一封可以用手指读出来的情书。',link:'https://lily1788.github.io/dreamscape/love-letter/?v=9404305'}
];
const title=document.querySelector('#fan-title'),kind=document.querySelector('#fan-kind'),desc=document.querySelector('#fan-description'),actions=document.querySelector('#fan-actions'),dots=document.querySelector('#fan-dots'),announce=document.querySelector('#fan-announcement'),rotationToggle=document.querySelector('#rotation-toggle'),diaryInfo=document.querySelector('#diary-info');
let position=0,target=0,velocity=0,last=0,raf=0,active=-1,visible=true,paused=reducedMotion.matches,autotimer=0;
let drag=null, suppressUntil=0;
const mod=n=>((n%count)+count)%count;
const dims={width:stage.clientWidth,height:stage.clientHeight,step:120};
function typeText(node,text){node.replaceChildren();node.setAttribute('aria-label',text);for(const [i,char] of Array.from(text).entries()){let s=document.createElement('span');s.className='fan-type-char';s.style.animationDelay=Math.min(i*20,240)+'ms';s.setAttribute('aria-hidden','true');s.textContent=char===' '?'\u00a0':char;node.append(s)}}
function updateCaption(index,manual=false){
 if(index===active)return;active=index;const m=metadata[index];stage.dataset.active=m.id;
 typeText(title,m.name);typeText(kind,m.kind);typeText(desc,m.description);
 actions.replaceChildren(document.querySelector('#'+m.id+' .project-actions').cloneNode(true));
 [...dots.children].forEach((b,i)=>{if(i===index)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
 cards.forEach((c,i)=>{c.setAttribute('aria-pressed',String(i===index));c.tabIndex=i===index?0:-1});
 if(manual)announce.textContent=m.name;
}
function render(){
 const w=dims.width,h=dims.height;
 const amp=Math.min(w*.32,340),lift=Math.min(h*.16,65);
 cards.forEach((card,i)=>{
  const angle=(i-position)*tau/count,front=(1+Math.cos(angle))/2,side=Math.sin(angle);
  const x=side*amp, y=(1-front)*lift+Math.sin(angle*2)*2;
  const scale=.64+.36*front, z=(front-1)*150;
  const rz=side*13 + Math.sin(angle*2)*2.5, ry=-side*17;
  card.style.transform='translate(-50%,-50%) translate3d('+x.toFixed(3)+'px,'+y.toFixed(3)+'px,'+z.toFixed(3)+'px) rotateZ('+rz.toFixed(3)+'deg) rotateY('+ry.toFixed(3)+'deg) scale('+scale.toFixed(4)+')';
  card.style.opacity=String(.42+.58*front);
  card.style.zIndex=String(Math.round(front*100));
  card.style.filter='brightness('+(.87+.13*front).toFixed(3)+')';
 });
 // The rounded front card owns the title and actions. No mid-animation index rebuild.
 updateCaption(mod(Math.round(position)));
}
function size(){dims.width=stage.clientWidth;dims.height=stage.clientHeight;dims.step=Math.max(85,Math.min(dims.width*.32,245));render()}
new ResizeObserver(size).observe(stage);size();
function tick(t){
 if(!last)last=t;const dt=Math.min(.032,(t-last)/1000||.016);last=t;
 if(!drag){
  const displacement=target-position;
  velocity+=(displacement*180-velocity*25)*dt;
  position+=velocity*dt;
  if(Math.abs(displacement)<.001&&Math.abs(velocity)<.009){position=target;velocity=0;render();raf=0;last=0;return;}
 }
 render();raf=requestAnimationFrame(tick);
}
function animate(){if(reducedMotion.matches){position=target;velocity=0;render();return}if(!raf){last=0;raf=requestAnimationFrame(tick)}}
function schedule(){clearTimeout(autotimer);if(paused||!visible||document.hidden||drag||profile.open||reducedMotion.matches)return;autotimer=setTimeout(()=>{if(!drag&&!paused&&!document.hidden&&visible&&!profile.open)step(1,false)},1500)}
function step(n,manual=true){if(drag)return;target=Math.round(target)+n; if(manual)announce.textContent=metadata[mod(target)].name;animate();schedule()}
function select(index){const at=Math.round(position),delta=mod(index-mod(at)+Math.floor(count/2))-Math.floor(count/2);target=at+delta;announce.textContent=metadata[index].name;animate();schedule()}
metadata.forEach((m,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','查看 '+m.name);b.onclick=()=>select(i);dots.append(b)});
active=-1;updateCaption(0);render();
function setPaused(v){paused=v;rotationToggle.setAttribute('aria-label',v?'开启自动轮播':'暂停自动轮播');rotationToggle.title=v?'开启自动轮播':'暂停自动轮播';rotationToggle.innerHTML=v?'<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M8 5l11 7-11 7Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>':'<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M9 5v14m6-14v14" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>';schedule()}
rotationToggle.addEventListener('click',()=>setPaused(!paused));
stage.querySelector('.fan-prev').onclick=()=>step(-1);
stage.querySelector('.fan-next').onclick=()=>step(1);
stage.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}else if(e.key==='Home'||e.key==='End'){e.preventDefault();select(e.key==='Home'?0:count-1)}});
let wheelAcc=0,wheelAt=0;stage.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY)||e.shiftKey){e.preventDefault();if(performance.now()-wheelAt>300)wheelAcc=0;wheelAt=performance.now();wheelAcc+=e.shiftKey?e.deltaY:e.deltaX;if(Math.abs(wheelAcc)>=45){step(Math.sign(wheelAcc));wheelAcc=0}}},{passive:false});
stage.addEventListener('pointerdown',e=>{
 if(e.button!==0||e.target.closest('.fan-arrow'))return;
 clearTimeout(autotimer);drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:position,prev:e.clientX,t:e.timeStamp,v:0,moved:false};
 velocity=0;target=position;
});
stage.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const x=e.clientX-drag.x,y=e.clientY-drag.y;
 if(!drag.moved){if(Math.abs(x)<6&&Math.abs(y)<6)return;if(e.pointerType==='touch'&&Math.abs(y)>Math.abs(x)*1.12){drag=null;schedule();return}drag.moved=true;try{stage.setPointerCapture(e.pointerId)}catch{}}
 const dt=Math.max(9,e.timeStamp-drag.t),instant=-(e.clientX-drag.prev)/dims.step/(dt/1000);
 drag.v=drag.v*.35+instant*.65;drag.prev=e.clientX;drag.t=e.timeStamp;
 position=drag.start-x/dims.step;target=position;render();e.preventDefault();
},{passive:false});
function end(e,cancel=false){if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;if(d.moved){suppressUntil=performance.now()+350;const v=cancel||e.timeStamp-d.t>100?0:Math.max(-10,Math.min(10,d.v));target=Math.round(position+v*.19);velocity=v*.55;}else target=Math.round(position);animate();schedule()}
stage.addEventListener('pointerup',e=>end(e));stage.addEventListener('pointercancel',e=>end(e,true));
stage.addEventListener('lostpointercapture',e=>end(e,true));
window.addEventListener('pointerup',e=>end(e));window.addEventListener('pointercancel',e=>end(e,true));stage.addEventListener('pointerleave',e=>{if(drag&&!drag.moved)end(e,true)});window.addEventListener('blur',()=>{if(drag){drag=null;target=Math.round(position);velocity=0;animate();schedule()}});
cards.forEach((card,index)=>card.addEventListener('click',e=>{
 if(performance.now()<suppressUntil){e.preventDefault();return}
 if(active!==index){select(index);return}
 const url=metadata[index].link;
 if(url[0]==='#'){document.querySelector(url)?.scrollIntoView({behavior:reducedMotion.matches?'instant':'smooth'});clearTimeout(autotimer)}
 else window.open(url,'_blank','noopener,noreferrer');
}));
document.addEventListener('click',e=>{if(e.target.closest('.diary-pending'))diaryInfo.showModal()});
diaryInfo.querySelector('.close').onclick=()=>diaryInfo.close();
diaryInfo.addEventListener('click',e=>{if(e.target===diaryInfo)diaryInfo.close()});
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()},{threshold:.12}).observe(stage);
document.addEventListener('visibilitychange',schedule);profile.addEventListener('close',schedule);
reducedMotion.addEventListener('change',()=>{setPaused(reducedMotion.matches);target=Math.round(position);animate()});
setPaused(reducedMotion.matches);

// Character animation. Rig coordinates match the idle image's original 294×630 pixels.
// Eyes are separately clipped animated pupil layers; props travel from the hands toward the face.
const eye=document.querySelector('#pet-eyes'), pupils=[...eye.querySelectorAll('.pupil')], glasses=document.querySelector('#pet-glasses'),book=document.querySelector('#pet-book'),petFrame=document.querySelector('#pet-frame'),letters=[...pet.querySelectorAll('.pet-caption b')];
let petVisible=true,petBusy=false,cycle=0,pulseTimer=0;
new IntersectionObserver(([entry])=>{petVisible=entry.isIntersecting}).observe(pet);
function gazeTo(n,y=2.8){eye.style.opacity='1';const x=(n-(letters.length-1)/2)*1.35;pupils.forEach(p=>p.style.transform='translate('+x.toFixed(2)+'px,'+y+'px)')}
function resetGaze(){pupils.forEach(p=>p.style.transform='translate(0,0)');eye.style.opacity='0'}
function playLabel(){
 if(!petVisible||document.hidden||profile.open||reducedMotion.matches)return;
 letters.forEach((letter,i)=>{
  setTimeout(()=>{if(!petVisible||document.hidden||reducedMotion.matches)return;gazeTo(i,2.6);letter.animate([{transform:'translateY(0) scale(1)'},{transform:'translateY(-6px) scale(1.1,.9)',offset:.24},{transform:'translateY(-10px) scale(.96,1.06)',offset:.44},{transform:'translateY(1px) scale(1.05,.92)',offset:.76},{transform:'translateY(0) scale(1)'}],{duration:480,easing:'cubic-bezier(.32,.1,.3,1)'})},i*95)
 });
 setTimeout(()=>{if(!petBusy)resetGaze()},letters.length*95+620)
}
function study(){
 if(petBusy||!petVisible||document.hidden||profile.open||reducedMotion.matches)return;
 petBusy=true;glasses.getAnimations().forEach(a=>a.cancel());book.getAnimations().forEach(a=>a.cancel());gazeTo(2,3.4);
 const opts={duration:620,easing:'cubic-bezier(.2,.75,.25,1)',fill:'forwards'};
 glasses.animate([{opacity:0,transform:'translate(0,245px) scale(.45) rotate(-24deg)'},{opacity:1,transform:'translate(-8px,100px) scale(.77) rotate(-12deg)',offset:.42},{opacity:1,transform:'translate(0,0) scale(1) rotate(0deg)'}],opts);
 book.animate([{opacity:0,transform:'translateY(14px) scale(.6)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:440,delay:470,easing:'cubic-bezier(.25,.8,.25,1)',fill:'forwards'});
 petFrame.animate([{transform:'rotate(0)'},{transform:'rotate(-1.7deg) translateY(-2px)'},{transform:'rotate(0)'}],{duration:650,easing:'ease-in-out'});
 setTimeout(()=>{if(petVisible){glasses.animate([{opacity:1,transform:'translate(0,0) scale(1)'},{opacity:0,transform:'translate(0,245px) scale(.45) rotate(14deg)'}],{duration:560,easing:'cubic-bezier(.4,0,.8,.25)',fill:'forwards'});book.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'translateY(14px) scale(.6)'}],{duration:470,fill:'forwards'})}else{glasses.getAnimations().forEach(a=>a.cancel());book.getAnimations().forEach(a=>a.cancel())}
 setTimeout(()=>{glasses.getAnimations().forEach(a=>a.cancel());book.getAnimations().forEach(a=>a.cancel());petBusy=false;resetGaze()},620)},2600);
}
const poseImg=document.querySelector('#sprite-pose');let poseNumber=0;
function playfulPose(){
 if(petBusy||!petVisible||document.hidden||profile.open||reducedMotion.matches)return;
 petBusy=true;resetGaze();const ids=[27,25,29,28];poseImg.src='assets/lily-'+ids[poseNumber++%ids.length]+'.webp';
 const inOpts={duration:170,easing:'ease-out',fill:'forwards'};poseImg.animate([{opacity:0,transform:'translateY(2px)'},{opacity:1,transform:'translateY(0)'}],inOpts);sprite.animate([{opacity:1},{opacity:0}],inOpts);
 petFrame.animate([{transform:'translateY(0) rotate(0)'},{transform:'translateY(-5px) rotate(-2deg)'},{transform:'translateY(0) rotate(0)'}],{duration:660,easing:'cubic-bezier(.2,.74,.25,1)'});
 setTimeout(()=>{poseImg.animate([{opacity:1},{opacity:0}],{duration:200,fill:'forwards'});sprite.animate([{opacity:0},{opacity:1}],{duration:200,fill:'forwards'});setTimeout(()=>{poseImg.getAnimations().forEach(a=>a.cancel());sprite.getAnimations().forEach(a=>a.cancel());petBusy=false},220)},800)
}
function petTick(){if(reducedMotion.matches)return;if(petVisible&&!document.hidden&&!profile.open){cycle++;if(cycle%4===2)study();else if(cycle%4===0)playfulPose();else playLabel()}pulseTimer=setTimeout(petTick,4300)}
pulseTimer=setTimeout(petTick,1600);
pet.addEventListener('pointerenter',()=>{if(!petBusy)playLabel()});
pet.addEventListener('pointermove',e=>{if(petBusy||reducedMotion.matches)return;const r=petFrame.getBoundingClientRect(),dx=Math.max(-2.4,Math.min(2.4,(e.clientX-r.x-r.width/2)/r.width*6)),dy=Math.max(-1.8,Math.min(2.8,(e.clientY-r.y-r.height*.28)/r.height*7));eye.style.opacity='1';pupils.forEach(p=>p.style.transform='translate('+dx+'px,'+dy+'px)')});
pet.addEventListener('pointerleave',()=>{if(!petBusy)resetGaze()});
reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches){clearTimeout(pulseTimer);resetGaze();glasses.getAnimations().forEach(a=>a.cancel());book.getAnimations().forEach(a=>a.cancel());petBusy=false}else{clearTimeout(pulseTimer);pulseTimer=setTimeout(petTick,1600)}});
})();
