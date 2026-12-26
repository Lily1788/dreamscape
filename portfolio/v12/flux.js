/* V12 · Local Flux Field
   Original lightweight shader based on the mathematical ideas of value-noise
   contours, local Gaussian deformation and exponential damping. No React dependency.
   Inspiration: https://www.reactbits.dev/backgrounds/flux-lines */
(()=>{
 const canvas=document.querySelector('#flux-field'),halo=document.querySelector('#pointer-glow');
 const fine=matchMedia('(hover:hover) and (pointer:fine)'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 if(!canvas||!halo)return;
 const vertex=`#version 300 es
 in vec2 a; void main(){gl_Position=vec4(a,0.,1.);}`;
 const fragment=`#version 300 es
 precision highp float;
 uniform vec2 res; uniform vec2 pointer; uniform float time; uniform float active; uniform vec3 tint;
 out vec4 color;
 float rnd(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){
   vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
   return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),f.x),mix(rnd(i+vec2(0.,1.)),rnd(i+1.),f.x),f.y);
 }
 float softmin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
 void main(){
   vec2 uv=gl_FragCoord.xy/res; vec2 aspect=vec2(res.x/res.y,1.);
   vec2 d=(uv-pointer)*aspect;
   float focus=exp(-dot(d,d)/.030)*active;
   float theta=.48*focus; float cs=cos(theta),sn=sin(theta);
   vec2 rotated=mat2(cs,-sn,sn,cs)*d;
   vec2 q=(uv-.5)*aspect+(rotated-d);
   q*=4.5;
   vec2 drift=vec2(.10,.18)*time;
   float first=n(q+vec2(n(q*.67-drift),n(q*.67+drift))*.92+drift);
   float second=n(q*.81-drift*.72+vec2(9.4,21.));
   float field=softmin(first,second,.15)+.12*n(q*1.75-drift*.31);
   float iso=field*8.0;
   float dist=abs(fract(iso+.5)-.5);
   float aa=max(fwidth(iso),.001);
   float thread=1.-smoothstep(.36*aa,1.28*aa+.001,dist);
   float edge=clamp(length((uv-.5)*vec2(1.6,1.0)),0.,1.);
   float base=.006+.016*edge;
   float intensity=thread*(base+.31*focus);
   // Light backgrounds need translucent colored ink, not additive white.
   color=vec4(tint,clamp(intensity,0.,.32));
 }`;
 let gl=null,program=null,buffer=null,vao=null,uni=null,status='fallback';
 let x=0,y=0,tx=0,ty=0,active=0,target=0,last=0,drawAt=0,raf=0,t=0;
 let tint=[.74,.45,.19],tintTarget=tint.slice(),hasPointer=false,frameCount=0;
 const warm=[.76,.48,.20],cool=[.53,.39,.76];
 function compile(type,source){let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);return null}return s}
 function init(){
   try{
     gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
     if(!gl)return;
     const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);
     if(!vs||!fs){if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);return}
     program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.bindAttribLocation(program,0,'a');gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
     if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);program=null;return}
     vao=gl.createVertexArray();gl.bindVertexArray(vao);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
     gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
     uni=Object.fromEntries(['res','pointer','time','active','tint'].map(k=>[k,gl.getUniformLocation(program,k)]));
     status='webgl2';canvas.dataset.renderer=status;
   }catch{status='fallback';canvas.dataset.renderer=status}
 }
 function resize(){
   if(!gl||!program)return;
   const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
   const ratio=Math.min(devicePixelRatio||1,1.25,Math.sqrt(1500000/(w*h)));
   canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));
   gl.viewport(0,0,canvas.width,canvas.height);wake();
 }
 function enabled(){return fine.matches&&!reduce.matches&&!document.hidden}
 function wake(){if(!raf&&enabled())raf=requestAnimationFrame(frame)}
 function hide(){hasPointer=false;target=0;halo.classList.remove('is-active');wake()}
 function samplePalette(){
   const el=document.elementFromPoint(tx,ty);
   const section=el?.closest('.scene,.hero');
   tintTarget=section?.matches('.music,.dream')?cool:warm;
 }
 function frame(now){
   raf=0;if(!enabled()){last=0;return}
   const dt=last?Math.min((now-last)/1000,.05):1/60;last=now;t+=dt;
   const follow=1-Math.exp(-dt/.105),fade=1-Math.exp(-dt/.17);
   x+=(tx-x)*follow;y+=(ty-y)*follow;active+=(target-active)*fade;
   tint=tint.map((v,j)=>v+(tintTarget[j]-v)*fade);
   if(Math.abs(target-active)<.002)active=target;
   if(Math.abs(tx-x)+Math.abs(ty-y)<.2){x=tx;y=ty}
   halo.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0)';
   halo.style.setProperty('--flux-rgb',tint.map(c=>Math.round(c*255)).join(','));
   if(gl&&program&&now-drawAt>=(active>.02?22:40)){
     drawAt=now;gl.useProgram(program);gl.bindVertexArray(vao);
     gl.uniform2f(uni.res,canvas.width,canvas.height);gl.uniform2f(uni.pointer,x/Math.max(1,innerWidth),1-y/Math.max(1,innerHeight));
     gl.uniform1f(uni.time,t);gl.uniform1f(uni.active,active);gl.uniform3fv(uni.tint,tint);
     gl.drawArrays(gl.TRIANGLES,0,3);canvas.dataset.frames=String(++frameCount);
   }
   if(program||hasPointer||active>.002||x!==tx||y!==ty)wake();else last=0;
 }
 function move(e){
   if(!enabled()||e.pointerType!=='mouse')return;
   tx=e.clientX;ty=e.clientY;
   if(!hasPointer){x=tx;y=ty;hasPointer=true;samplePalette();tint=tintTarget.slice()}
   samplePalette();target=1;halo.classList.add('is-active');wake();
 }
 function manage(){
   cancelAnimationFrame(raf);raf=0;last=0;
   if(!enabled()){hide();return}
   if(!gl&&!program){init();canvas.dataset.renderer=status;resize()}
   wake();
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();program=null;status='fallback';canvas.dataset.renderer=status});
 canvas.addEventListener('webglcontextrestored',()=>{gl=null;program=null;init();resize()});
 document.addEventListener('pointermove',move,{passive:true});
 document.documentElement.addEventListener('pointerleave',hide,{passive:true});
 window.addEventListener('blur',hide);
 window.addEventListener('scroll',()=>{if(hasPointer){samplePalette();wake()}},{passive:true});
 window.addEventListener('resize',resize,{passive:true});
 document.addEventListener('visibilitychange',manage);
 fine.addEventListener('change',manage);reduce.addEventListener('change',manage);
 manage();
})();
