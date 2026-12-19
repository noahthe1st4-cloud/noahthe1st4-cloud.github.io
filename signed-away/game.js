const $=id=>document.getElementById(id),cv=$('view'),gl=cv.getContext('webgl',{antialias:true}),pi=Math.PI,{sin,cos,abs,hypot,min,max}=Math,clamp=(v,a,b)=>min(b,max(a,v)),touch=matchMedia('(pointer:coarse)').matches
let mode='menu',saveKey='mercer-v2',s,keys={},walls=[],signs=[],models=[],camera=[],t=0,last=0,departure=0,started=false
function reset(){s={x:0,y:-16,a:pi/2,p:-.16,c:0,b:3,h:0,v:0,dr:false,i:0,called:false};departure=0}
reset()
try{let v=JSON.parse(localStorage.getItem(saveKey));if(v&&v.i>=0&&v.i<7){s=v;started=true}}catch{}
function save(){try{localStorage.setItem(saveKey,JSON.stringify({...s,v:0}))}catch{}}
const goals=[[0,-13.1],[100,3],[100,16],[100,16],[151,16],[156,16],[180,5.1]],tasks=['Pick up the envelope','Drive to Army Recruiting','Meet Sgt. Ellis','Review the 11B application','Check in at Mercer MEPS','Visit the enlistment desk','Board the Fort Benning bus']
const words=[['A NOTE FROM MOM','I put gas in the car. Your paperwork is in the envelope. Call me before you leave, okay?','Take envelope'],[],['SGT. ELLIS','Have a seat. You can take your time here. You still have a physical and a final decision ahead of you.','Review options'],['11B   /   INFANTRY','Take your application down the street to MEPS. You can still change your mind.','Take application'],['MEDICAL   /   LATER THAT DAY','Your screening is complete. Take your folder to the next desk.','Collect folder'],['ENLISTMENT   /   11B','Ready to sign and take the oath? The next stop is Fort Benning.','Sign and take oath'],['DRIVER   /   FORT BENNING','Last call. Bags go underneath. Take any seat.','Board bus']]
const sounds={}
function sound(n){let a=sounds[n];if(a){a.currentTime=0;a.play().catch(()=>{})}}
function shader(type,src){let q=gl.createShader(type);gl.shaderSource(q,src);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(q));return q}
let program,loc={}
function setup(){
program=gl.createProgram()
gl.attachShader(program,shader(gl.VERTEX_SHADER,`attribute vec3 pos,col;uniform vec3 eye,origin;uniform vec2 yaw,pitch,rot,scale;varying vec3 c;varying float d;
void main(){vec3 w=vec3(pos.x*rot.x-pos.y*rot.y,pos.x*rot.y+pos.y*rot.x,pos.z)+origin-eye;float f=dot(w.xy,yaw);d=f*pitch.x+w.z*pitch.y;gl_Position=vec4(dot(w.xy,vec2(-yaw.y,yaw.x))*scale.x,(w.z*pitch.x-f*pitch.y)*scale.y,d*1.0002-.075,d);c=col;}`))
gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 c;varying float d;void main(){float n=fract(sin(dot(mod(gl_FragCoord.xy,100.),vec2(12.98,78.23)))*455.3);gl_FragColor=vec4(mix(c,vec3(.85,.81,.73),smoothstep(8.,190.,d)*.88)+.016*(n-.5),1.);}`))
gl.linkProgram(program);gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.clearColor(.62,.77,.84,1)
for(let n of ['eye','origin','yaw','pitch','rot','scale'])loc[n]=gl.getUniformLocation(program,n)
for(let n of ['pos','col']){loc[n]=gl.getAttribLocation(program,n);gl.enableVertexAttribArray(loc[n])}
}
function mesh(buf){
let dv=new DataView(buf),at=0,arr=new Float32Array((buf.byteLength-20)/75*18),j=0
function float(){let v=dv.getFloat32(at,true);at+=4;return v}
for(let k=0;k<5;k++){let count=dv.getUint32(at,true);at+=4
while(count--){let nx=float(),ny=float(),nz=float(),light=.73+.38*max(0,nx*.55-ny*.6+nz*.58)+.1*nz
let r=(dv.getUint8(at++)/255)**.45*light,g=(dv.getUint8(at++)/255)**.45*light*.96,b=(dv.getUint8(at++)/255)**.45*light*.89
for(let v=0;v<3;v++){arr[j++]=float();arr[j++]=float();arr[j++]=float();at+=8;arr[j++]=r;arr[j++]=g;arr[j++]=b}}}
let buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);return [buffer,j/6]}
function draw(i,x,y,a){let [b,n]=models[i];gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.vertexAttribPointer(loc.pos,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(loc.col,3,gl.FLOAT,false,24,12);gl.uniform3f(loc.origin,x,y,0);gl.uniform2f(loc.rot,cos(a),sin(a));gl.drawArrays(gl.TRIANGLES,0,n)}
function render(){
let W=innerWidth,H=innerHeight,r=min(1.5,devicePixelRatio,1800/W)
if(cv.width!==Math.floor(W*r)||cv.height!==Math.floor(H*r)){cv.width=W*r;cv.height=H*r;gl.viewport(0,0,cv.width,cv.height)}
let [x,y,z,a,p]=camera,sc=max(1.2,H/W*.95),f=H*sc/2
gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform3f(loc.eye,x,y,z);gl.uniform2f(loc.yaw,cos(a),sin(a));gl.uniform2f(loc.pitch,cos(p),sin(p));gl.uniform2f(loc.scale,sc*H/W,sc)
draw(0,0,0,0);draw(1,s.c,s.b,s.h);draw(2,176+min(32,departure*departure*.8),3.14,0)
for(let [X,Y,Z,h,sz,el] of signs){let u=X-x,v=Y-y,q=u*cos(a)+v*sin(a),d=q*cos(p)+(Z-z)*sin(p),side=v*cos(a)-u*sin(a)
el.hidden=d<.4||d>30||v*h>=0||(Y>13&&y<11)||(Y<0&&y>-11);if(el.hidden)continue
el.style.cssText='left:'+(W/2+f*side/d)+'px;top:'+(H/2-f*((Z-z)*cos(p)-q*sin(p))/d)+'px;font-size:'+min(64,sz*f/d*.89)+'px;transform:translate(-50%,-50%) scaleX('+max(.25,abs(v)/hypot(u,v))+') rotate('+(side*sin(p)/d)+'rad)'}
}
function clear(x,y,r){return x>-42+r&&x<219-r&&abs(y)<29-r&&!walls.some(([u,v,w,h])=>abs(x-u)<w/2+r&&abs(y-v)<h/2+r)}
function walk(x,y){let u=x-s.c,v=y-s.b;return clear(x,y,.31)&&(abs(u*cos(s.h)+v*sin(s.h))>2.55||abs(v*cos(s.h)-u*sin(s.h))>1.28)}
function move(dt){let m=(keys.w||0)-(keys.s||0),l=(keys.d||0)-(keys.a||0)
if(s.dr){let want=keys[' ']?0:m<0?-4:m*14,inc=dt*(keys[' ']?15:m*s.v<0?9:m?5:5)
s.v+=clamp(want-s.v,-inc,inc);let h=s.h+l*dt*1.2*clamp(s.v/3,-1,1),x=s.c+s.v*dt*cos(h),y=s.b+s.v*dt*sin(h)
if([0,1.37,-1.37].every(d=>abs(y+d*sin(h))<4.04&&clear(x+d*cos(h),y+d*sin(h),1))){s.c=x;s.b=y;s.a+=h-s.h;s.h=h}else s.v=0
if(s.i===1&&abs(s.c-100)<12){s.i=2;save()};return}
let speed=dt*(keys.shift||touch?5.6:3.3)/max(1,hypot(l,m)),x=s.x+speed*(m*cos(s.a)-l*sin(s.a)),y=s.y+speed*(m*sin(s.a)+l*cos(s.a));if(walk(x,s.y))s.x=x;if(walk(s.x,y))s.y=y}
function goal(){let [x,y]=s.i===1&&!s.dr?[s.c,s.b]:goals[s.i];return [x-(s.dr?s.c:s.x),y-(s.dr?s.b:s.y)]}
function hint(){if(s.dr)return abs(s.v)>.6?'Brake':'Exit car'
if(s.i!==1&&hypot(...goal())<2.65)return tasks[s.i]
if(s.i&&hypot(s.x-s.c,s.y-s.b)<3.35)return 'Enter car'
return ''}
let hadLock=false
function lockUI(){
 const active=document.pointerLockElement===cv
 $('capture').hidden=mode!=='play'||active||touch
 $('lockstate').hidden=!active||mode!=='play'
 $('quit').hidden=active
 if(active)$('reason').textContent=''
}
function denied(){
 if(mode!=='play'||document.pointerLockElement===cv)return
 $('reason').textContent='Mouse lock unavailable. Open this page directly in Chrome or Edge, or drag to look.'
 lockUI()
}
function lockMouse(){
 if(mode!=='play'||touch||document.pointerLockElement===cv)return
 if(!cv.requestPointerLock){denied();return}
 $('reason').textContent=''
 try{cv.requestPointerLock()?.catch(denied)}catch{denied()}
}
$('lock').onclick=lockMouse
document.addEventListener('pointerlockerror',denied)
document.addEventListener('pointerlockchange',()=>{
 const active=document.pointerLockElement===cv, lost=hadLock&&!active
 hadLock=active;drag=null
 if(active&&mode!=='play'){document.exitPointerLock();return}
 if(lost&&mode==='play'){save();change('menu')}
 lockUI()
})
function change(m){mode=m;drag=null;lockUI();keys={};$('menu').hidden=m!=='menu';$('hud').hidden=m!=='play';$('dialog').hidden=m!=='talk';$('full').hidden=m==='talk'
if(m!=='play'){hadLock=false;if(document.pointerLockElement===cv)document.exitPointerLock()}
if(m==='menu'){$('start').textContent=started?'RESUME':'START CHAPTER';$('fresh').hidden=!started;sounds.Air.pause()}
if(m==='play'){sounds.Air.play().catch(()=>{});lockMouse()}
if(m!=='play')sounds.Motor.pause()}
let call=false
function say(phone=false){call=phone;let [a,b,c]=phone?['MOM','Your brother wants your room. I told him to ask you himself when you get back. Love you.','Hang up']:words[s.i]
$('speaker').textContent=a;$('line').textContent=b;$('next').textContent=c;$('back').hidden=phone;change('talk')}
function use(){
if(mode==='talk'){sound('Click');if(call)s.called=true;else s.i++
if(s.i===7){try{localStorage.removeItem(saveKey)}catch{};change('end');departure=0;sound('Motor');return}
save();change('play');return}
if(mode!=='play')return
let h=hint();if(!h)return;sound('Click')
if(h==='Brake'){s.v=0;return}
if(s.dr){for(let a of [-pi/2,pi/2,pi,0]){let d=abs(a)===pi/2?1.85:2.95,x=s.c+d*cos(a+s.h),y=s.b+d*sin(a+s.h);if(walk(x,y)){Object.assign(s,{x,y,a:s.h+pi/2,p:-.04,dr:false,v:0});break}}}
else if(h==='Enter car'){Object.assign(s,{dr:true,a:s.h,p:-.085,v:0})}else say()
save()}
function recover(){if(!s.i)return;Object.assign(s,{dr:true,c:s.i>=4?145:s.i>=2?96:0,b:3,h:0,a:0,v:0,p:-.08});save()}
$('start').onclick=()=>{started=true;change('play')};$('fresh').onclick=()=>{reset();save();change('play')}
$('next').onclick=$('prompt').onclick=use;$('back').onclick=()=>change('play');$('quit').onclick=()=>{save();change('menu')}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{})
if(!document.fullscreenEnabled)$('full').style.display='none'
onkeydown=e=>{let k=e.key.toLowerCase();if(mode==='menu'||mode==='end')return;e.preventDefault();if(e.repeat)return;keys[k]=1
if(k==='l')lockMouse();else if(k==='e'||k==='enter')use();else if(k==='q'||k==='escape'||k==='p'){if(mode==='talk')change('play');else $('quit').click()}
else if(mode==='play'&&k==='r')recover();else if(mode==='play'&&k==='c'&&s.i&&!s.dr)say(true)}
onkeyup=e=>keys[e.key.toLowerCase()]=0
onblur=()=>{keys={};if(mode==='play'){save();change('menu')}}
for(let b of document.querySelectorAll('[data-k]')){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[b.dataset.k]=1;if(b.dataset.k==='r')recover()};b.onpointercancel=b.onpointerup=()=>keys[b.dataset.k]=0}
let drag=null
cv.onpointerdown=e=>{if(document.pointerLockElement===cv)return;if(e.pointerType==='mouse'&&!$('reason').textContent)lockMouse();drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)}
cv.onpointerup=cv.onpointercancel=()=>drag=null
function look(dx,dy){s.a+=dx;s.p=clamp(s.p-dy,-1.26,1.28);if(s.dr)s.a=clamp(s.a,s.h-1.9,s.h+1.9)}
document.onmousemove=e=>{if(mode==='play'&&document.pointerLockElement)look(e.movementX*.0027,e.movementY*.0027)}
cv.onpointermove=e=>{if(mode==='play'&&drag&&!document.pointerLockElement){look((e.clientX-drag[0])*.006,(e.clientY-drag[1])*.006);drag=[e.clientX,e.clientY]}}
let stepAt=0
function loop(now){let dt=min(.08,(now-last)/1000);last=now;t+=dt
if(mode==='menu')camera=[93+sin(t*.17)*.6,1.4,1.72,innerWidth<innerHeight?1.03:1.29,.054]
else if(mode==='end'){departure+=dt;camera=[189+min(16,departure*departure*.4),10,2+departure*.5,-2.63+departure*.09,-.14];if(departure>5){$('place').textContent='CHAPTER 01 COMPLETE   /   FORT BENNING';$('help').textContent=s.called?'Mom saved your last voicemail.':'One missed call from home.';reset();started=false;change('menu');$('start').textContent='PLAY AGAIN'}}
else{
if(mode==='play'){
look(((keys.arrowright||0)-(keys.arrowleft||0))*dt*1.95,((keys.arrowdown||0)-(keys.arrowup||0))*dt*1.4)
for(let remaining=dt;remaining>0;remaining-=.01)move(min(remaining,.01))
if(s.dr){if(sounds.Motor.paused)sounds.Motor.play().catch(()=>{});sounds.Motor.playbackRate=.8+abs(s.v)*.05}else{sounds.Motor.pause();if(t>stepAt&&(keys.w||keys.s||keys.d||keys.a)){sound('Step');stepAt=t+.36}}
let [x,y]=goal(),d=Math.atan2(y,x)-s.a,angle=Math.atan2(sin(d),cos(d)),label=s.i===1&&!s.dr?'Get in your car':tasks[s.i]
$('task').textContent=label;$('dist').textContent=(angle<-.4?'‹ LEFT':angle>.4?'RIGHT ›':'AHEAD')+'   '+Math.round(hypot(x,y))+' m'+(s.dr?'    /    '+Math.round(abs(s.v)*2.237)+' mph':'')
let h=hint();$('prompt').textContent=h?(touch?'':'E   ')+h:''
$('controls').textContent=s.dr?'W S   Gas / reverse     A D   Steer     SPACE   Brake     R   Recover     P   Pause':'WASD   Move     SHIFT   Run     E   Interact     C   Call home     P   Pause'}
camera=s.dr?[s.c+.4*sin(s.h),s.b-.4*cos(s.h),1.27,s.a,s.p]:[s.x,s.y,1.67,s.a,s.p]}
render();requestAnimationFrame(loop)}
async function boot(){
if(!gl)throw Error('Enable hardware acceleration or open in a browser with WebGL.')
setup()
for(let n of ['Air','Step','Motor','Click']){let a=sounds[n]=new Audio(n+'.wav');a.loop=n==='Air'||n==='Motor';a.volume=.25}
async function get(name,bin=false){let r=await fetch(name);if(!r.ok)throw Error(name);return bin?r.arrayBuffer():r.text()}
walls=(await get('Blocks.txt')).trim().split('\n').map(l=>l.split(' ').map(Number));walls.push([176,3.14,10,2.72])
for(let line of (await get('Signs.txt')).trim().split('\n')){let parts=line.split(' '),b=document.createElement('b');signs.push([...parts.splice(0,5).map(Number),b]);b.textContent=parts.join(' ');$('labels').appendChild(b)}
models=await Promise.all(['Mercer','Sedan','Coach'].map(async n=>mesh(await get(n+'.bin',true))))
$('help').textContent=touch?'Drag to look around. Use the arrows to move.':'WASD to move  /  E to interact  /  Esc to pause and release mouse'
$('start').disabled=false;change('menu');requestAnimationFrame(loop)}
boot().catch(e=>{$('help').textContent=e.message;$('start').textContent='RETRY';$('start').disabled=false;$('start').onclick=()=>location.reload()})
