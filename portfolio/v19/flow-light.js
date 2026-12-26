/* V19 — Soft color advection with a focused cyan-blue pointer light.
   Original mathematical field, no contour extraction, no WebGL requirement.
   The pointer transports the field coordinates, creating repulsion and a short drag wake.
   Color pairs are interpolated across the actual scroll layout, not hard section boundaries. */
(()=>{
 const canvas=document.querySelector('#flow-light'),main=document.querySelector('main');
 if(!canvas||!main)return;
 const ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
 const themeMap=[
  ['.hero',[248,192,137],[247,169,203]],
  ['#diary',[251,202,137],[250,165,187]],
  ['.luna-story',[241,170,223],[162,185,246]],
  ['#motion',[251,205,139],[243,173,205]],
  ['#dream',[158,176,245],[226,174,234]],
  ['#love',[251,197,151],[249,164,201]]
 ];
 const base=[255,251,249],cursorBlue=[128,193,253];
 let layout=[],w=1,h=1,W=1,H=1,image=null,raf=0,last=0,drawAt=0,t=0,frames=0,dirty=true;
 let pointer={x:0,y:0,tx:0,ty:0,active:0,target:0,vx:0,vy:0,stamp:0,inside:false};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,f)=>a+(b-a)*f,smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 function measure(){
  const scroll=window.scrollY;
  layout=themeMap.map(([selector,one,two])=>{const rect=document.querySelector(selector).getBoundingClientRect();return {selector,one,two,top:rect.top+scroll,bottom:rect.bottom+scroll}});
  dirty=false;
 }
 function paletteAt(y){
  let index=layout.findIndex(r=>y<=r.bottom);
  if(index<0)index=layout.length-1;const a=layout[index];
  if(index>0){
   const prev=layout[index-1],boundary=a.top,range=Math.min(190,(prev.bottom-prev.top)*.28,(a.bottom-a.top)*.28);
   if(y<boundary+range){const k=smooth((y-boundary+range)/(2*range));return [a.one.map((v,j)=>mix(prev.one[j],v,k)),a.two.map((v,j)=>mix(prev.two[j],v,k))]}
  }
  if(index<layout.length-1){
   const next=layout[index+1],boundary=a.bottom,range=Math.min(190,(next.bottom-next.top)*.28,(a.bottom-a.top)*.28);
   if(y>boundary-range){const k=smooth((y-boundary+range)/(2*range));return [a.one.map((v,j)=>mix(v,next.one[j],k)),a.two.map((v,j)=>mix(v,next.two[j],k))]}
  }
  return [a.one,a.two];
 }
 function resize(){
  W=Math.max(1,document.documentElement.clientWidth);H=Math.max(1,innerHeight);
  // Soft gradients only need a small color grid. Cap CPU work on both desktop and phone.
  const scale=Math.min(1/7,220/Math.max(W,H),Math.sqrt(26000/(W*H)));
  w=Math.max(48,Math.round(W*scale));h=Math.max(48,Math.round(H*scale));
  canvas.width=w;canvas.height=h;image=ctx.createImageData(w,h);dirty=true;wake();
 }
 function shape(v,sec){
  // Compounded, non-commensurate drifts make broad color lobes stretch and migrate,
  // not regular vertical bands or periodic rings.
  return [
   .25+.25*Math.sin(v*2.65+sec*.43)+.09*Math.cos(v*5.37-sec*.19),
   .73+.24*Math.cos(v*2.15-sec*.38)-.10*Math.sin(v*4.27+sec*.27),
   .36+.64*(.5+.5*Math.cos(v*3.7+sec*.37)),
   .35+.65*(.5+.5*Math.sin(v*3.16-sec*.31)),
   .58+.27*Math.cos(v*3.12+sec*.29),
   .42+.28*Math.sin(v*3.68-sec*.34),
   .27+.075*Math.sin(v*2.42+sec*.31),
   .28+.08*Math.cos(v*2.92-sec*.27)
  ];
 }
 function paint(){
  if(dirty||!layout.length)measure();const data=image.data,scroll=window.scrollY;
  const active=pointer.active;
  const r=Math.min(285,Math.max(185,W*.19)),invR2=1/(r*r);
  const offX=clamp(pointer.vx*.10,-65,65),offY=clamp(pointer.vy*.10,-65,65);
  // Reference diameter is approximately 4.4% of the screenshot width.
  // A Gaussian core and skirt both decrease monotonically with distance.
  const glowCore=clamp(W*.0105,12,23),glowSkirt=clamp(W*.0175,19,36);
  const rowScale=H/h,colScale=W/w;let p=0;
  for(let j=0;j<h;j++){
   const sy=(j+.5)*rowScale,worldY=scroll+sy,pal=paletteAt(worldY);
   const v=worldY/820,plain=shape(v,t);
   for(let i=0;i<w;i++){
    const px=(i+.5)*colScale;let sx=px,wy=worldY,focus=0,params=plain;
    if(active>.001){
     const dx=px-pointer.x,dy=sy-pointer.y;
     focus=Math.exp(-(dx*dx+dy*dy)*invR2*1.52)*active;
     if(focus>.008){
      // Inverse domain warp: surrounding color samples move outwards from the pointer.
      // The velocity term adds a short, decaying lateral pull instead of a click ripple.
      sx-=dx*.92*focus+offX*focus;wy-=dy*.92*focus+offY*focus;
      params=shape(wy/820,t);
     }
    }
    const ux=sx/W,vy=wy/820;
    const u=ux+.105*Math.sin(vy*3.31+ux*5.2+t*.43)+.055*Math.sin(vy*5.73-ux*8.1-t*.59);
    const dA=(u-params[0])/params[6],dB=(u-params[1])/params[7];
    const a=params[2]*Math.exp(-dA*dA)+.36*Math.exp(-Math.pow((u-params[4])/.24,2));
    const b=params[3]*Math.exp(-dB*dB)+.34*Math.exp(-Math.pow((u-params[5])/.23,2));
    const sum=a+b;const blend=b/Math.max(sum,1e-6);
    // Clearing a little color locally makes the actual colored lobes part around the pointer,
    // with a continuously faded boundary. Diffuse sky-blue illumination is part of the field.
    const cover=.52*(1-Math.exp(-sum*1.00))*(1-.38*focus);
    const dx=px-pointer.x,dy=sy-pointer.y;
    // A compact saturated core and a softer outer skirt keep the light gathered
    // near the cursor; both are continuous, with no hard ring or separate layer.
    const distance2=dx*dx+dy*dy;
    const blue=active*(.39*Math.exp(-distance2/(glowCore*glowCore))+.10*Math.exp(-distance2/(glowSkirt*glowSkirt)));
    for(let k=0;k<3;k++)data[p++]=Math.round(mix(mix(base[k],mix(pal[0][k],pal[1][k],blend),cover),cursorBlue[k],blue));
    data[p++]=255;
   }
  }
  ctx.putImageData(image,0,0);
  if(!main.classList.contains('flow-light-ready'))main.classList.add('flow-light-ready');
  if(++frames%5===0||frames===1){canvas.dataset.frames=String(frames);canvas.dataset.phase=t.toFixed(3);canvas.dataset.push=active.toFixed(3)}
 }
 function wake(){if(!raf&&!reduced.matches&&!document.hidden)raf=requestAnimationFrame(frame)}
 function frame(now){
  raf=0;if(reduced.matches||document.hidden){last=0;return}
  let dt=last?Math.min((now-last)/1000,.06):1/60;last=now;t+=dt;
  const follow=1-Math.exp(-dt/.095),ease=1-Math.exp(-dt/.24);
  pointer.x+=(pointer.tx-pointer.x)*follow;pointer.y+=(pointer.ty-pointer.y)*follow;
  pointer.active+=(pointer.target-pointer.active)*ease;
  if(Math.abs(pointer.target-pointer.active)<.002)pointer.active=pointer.target;
  const decay=Math.exp(-dt/.24);pointer.vx*=decay;pointer.vy*=decay;
  if(image&&now-drawAt>=(fine.matches?38:60)){drawAt=now;paint()}
  wake();
 }
 function move(e){
  if(!fine.matches||reduced.matches||e.pointerType!=='mouse')return;
  const now=performance.now(),dt=Math.max(.009,(now-pointer.stamp)/1000);
  if(!pointer.inside){pointer.x=e.clientX;pointer.y=e.clientY;pointer.vx=pointer.vy=0;pointer.inside=true}
  else{pointer.vx=clamp(pointer.vx*.55+(e.clientX-pointer.tx)/dt*.45,-850,850);pointer.vy=clamp(pointer.vy*.55+(e.clientY-pointer.ty)/dt*.45,-850,850)}
  pointer.tx=e.clientX;pointer.ty=e.clientY;pointer.stamp=now;pointer.target=1;wake();
 }
 function leave(){pointer.inside=false;pointer.target=0;wake()}
 function manage(){
  cancelAnimationFrame(raf);raf=0;last=0;
  if(reduced.matches){main.classList.remove('flow-light-ready');return}
  if(!fine.matches)leave();
  if(!image)resize();wake();
 }
 document.addEventListener('pointermove',move,{passive:true});
 document.documentElement.addEventListener('pointerleave',leave,{passive:true});
 window.addEventListener('blur',leave);
 window.addEventListener('resize',resize,{passive:true});
 window.addEventListener('scroll',wake,{passive:true});
 const observer=new ResizeObserver(()=>{dirty=true;wake()});
 themeMap.forEach(([selector])=>{const el=document.querySelector(selector);if(el)observer.observe(el)});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){leave();cancelAnimationFrame(raf);raf=0;last=0}else manage()});
 fine.addEventListener('change',manage);reduced.addEventListener('change',manage);
 canvas.dataset.renderer='soft-color-field';
 manage();
})();
