/* Turtles all the way down. Each shell is a navigable child world. */
(()=>{'use strict';
const canvas=document.querySelector('#world'),stage=document.querySelector('#stage'),ctx=canvas.getContext('2d',{alpha:false});
const motion=matchMedia('(prefers-reduced-motion: reduce)'),TAU=2*Math.PI,mod=(x,n)=>((x%n)+n)%n,lerp=(a,b,p)=>a+(b-a)*p;
const images={},settlements=new Map(),cloudStamps=[],words=['hello','world','again','why','home','time','within','below','above','dream','return','wonder','still','here','us','form'];
const shapes=['spiral','tree','fish','star','eye','moon','wave','flower'];
const cacheLimit=18,thumbs=[];
let W=1,H=1,D=1,frame=0,last=0,clock=0,timer=0,transition=null,paused=false,hidden=false,auto=false,autoAt=0,autoStep=0,hover=null,ready=false;
let world=null,root=null,depthMin=0,depthMax=0,scrollAt=0,resizeTimer=0,sequence=1;
const depthEl=document.querySelector('#depth'),formEl=document.querySelector('#form'),status=document.querySelector('#status'),zoomIn=document.querySelector('#zoom-in'),zoomOut=document.querySelector('#zoom-out'),wander=document.querySelector('#wander'),pauseButton=document.querySelector('#pause');
const surface=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;};
const rng=(a,b)=>hash(a|0,b|0);
function setStatus(s){status.textContent=s;}
function newWorld(depth,seed,kind,form){
 const id=sequence++;let r=rng(seed,37);
 if(!kind)kind=(depth!==0&&mod(depth,5)===4)?'snake':(depth!==0&&mod(depth,5)===3)?'macro':'formation';
 if(!form)form=r<.56?words[Math.floor(rng(seed,91)*words.length)]:shapes[Math.floor(rng(seed,93)*shapes.length)];
 return {id,depth,seed:seed|0,kind,form,desert:rng(seed,49)>.59,parent:null,parentKey:null,children:new Map(),points:[],free:[],layout:null,thumb:null};
}
function rootWorld(){const n=newWorld(0,19,'formation','hello');n.desert=false;return n;}
function childOf(parent,key){
 key=String(key);if(parent.children.has(key))return parent.children.get(key);
 let h=key==='center'?91:parseInt(key,10)+113;
 let seed=Math.floor(rng(parent.seed,h)*2147483000)|0;
 const n=newWorld(parent.depth+1,seed);
 n.parent=parent;n.parentKey=key;parent.children.set(key,n);
 return n;
}
function ancestorOf(n){
 if(n.parent)return n.parent;
 const depth=n.depth-1,seed=Math.floor(rng(n.seed,761)*2147483000)|0;
 const kind=mod(-depth,4)===1?'snake':mod(-depth,4)===2?'macro':'formation';
 const p=newWorld(depth,seed,kind,kind==='formation'?(mod(-depth,2)?'again':'spiral'):undefined);
 if(depth===-1)p.desert=false;if(depth===-2)p.desert=true;
 prepare(p);
 const key=kind==='formation'?String(centerIndex(p)):'center';
 p.children.set(key,n);n.parent=p;n.parentKey=key;return p;
}
function setThumb(n,shot){
 const c=surface(320,320*H/W),q=c.getContext('2d');q.drawImage(shot,0,0,c.width,c.height);n.thumb=c;
 const i=thumbs.indexOf(n);if(i>=0)thumbs.splice(i,1);thumbs.push(n);
 while(thumbs.length>cacheLimit){const old=thumbs.shift();old.thumb=null;}
}
function load(k){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{images[k]=im;resolve();};im.onerror=()=>reject(Error('Artwork failed: '+k));im.src=ART_ASSETS[k];});}
// One low-resolution GPU wash. The original ordered print texture and copper light
// are retained; no numerical wave solver or per-frame image-data operations.
const water=surface(1,1);let gl=null,program=null,uniforms=null;
function compile(type,src){let shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));return shader;}
function initGL(){
 try{gl=water.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true,powerPreference:'low-power'});
 if(!gl)return;
 let v=compile(gl.VERTEX_SHADER,ART_VERTEX),f=compile(gl.FRAGMENT_SHADER,ART_FRAGMENT);program=gl.createProgram();gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);gl.deleteShader(v);gl.deleteShader(f);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const loc=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 uniforms=Object.fromEntries(['resolution','viewport','time','desert'].map(k=>[k,gl.getUniformLocation(program,k)]));
 }catch(e){console.warn('Using Canvas water fallback',e);program=null;}
}
water.addEventListener('webglcontextlost',e=>{e.preventDefault();program=null;});
water.addEventListener('webglcontextrestored',()=>{initGL();});
function paintWater(q,n,t){
 if(gl&&program&&!gl.isContextLost()){gl.viewport(0,0,water.width,water.height);gl.useProgram(program);gl.uniform2f(uniforms.resolution,water.width,water.height);gl.uniform2f(uniforms.viewport,W,H);gl.uniform1f(uniforms.time,t*.75+n.seed%37*.4);gl.uniform1f(uniforms.desert,n.desert?1:0);gl.drawArrays(gl.TRIANGLES,0,3);q.drawImage(water,0,0,W,H);return;}
 const g=q.createRadialGradient(W*.38,H*.36,0,W*.55,H*.52,Math.hypot(W,H)*.72);g.addColorStop(0,n.desert?'#93602e':'#61402a');g.addColorStop(.6,n.desert?'#60411f':'#3d2b1e');g.addColorStop(1,'#251b14');q.fillStyle=g;q.fillRect(0,0,W,H);
 q.fillStyle='rgba(222,178,120,.13)';for(let y=0;y<H;y+=7)for(let x=0;x<W;x+=7)if(rng(x,y+n.seed)<.14+.12*Math.sin(x*.015+y*.021+t*.16))q.fillRect(x,y,2,2);
}
// Original engraved clouds and the four distinct village plates are cached once.
function buildScenery(){
 for(let k of [2,4,7,9])settlements.set(k,makeSettlement(k));
 for(let k of [11,13])cloudStamps.push(makeRelief(k,true).im);
}
function paintScenery(q,n,t){
 const mobile=W<650,base=Math.min(W,H),scale=n.kind==='formation'?1:.77;
 const arr=mobile?[[.07,.2,2],[.91,.81,7]]:[[.11,.22,2],[.88,.16,4],[.12,.85,7],[.87,.81,9]];
 for(let i=0;i<arr.length;i++){let [u,v,k]=arr[i],plate=settlements.get(k);if(!plate)continue;
 const r=base*(.078+.014*rng(n.seed,i+8))*scale,w=3.6*r,h=2.2*r,x=W*u-w/2,y=H*v-h/2;
 q.save();q.globalAlpha=n.desert?.74:.86;
 const rim=plate.shore,cx=210,cy=135;
 for(let b=0;b<2;b++){q.strokeStyle='rgba(218,171,111,'+(.18-b*.055)+')';q.lineWidth=.8;q.beginPath();let f=1.06+b*.08;
 for(let j=0;j<rim.length;j++){if(rng(j,k+b*5)<.23)continue;let p=rim[j],a=rim[(j+1)%rim.length];q.moveTo(x+(cx+(p[0]-cx)*f)*w/420,y+(cy+(p[1]-cy)*f)*h/250);q.lineTo(x+(cx+(a[0]-cx)*f)*w/420,y+(cy+(a[1]-cy)*f)*h/250);}q.stroke();}
 q.drawImage(plate.im,x,y,w,h);q.restore();}
 if(!cloudStamps.length)return;
 for(let i=0;i<(mobile?3:5);i++){const u=rng(n.seed,i+13),v=[.10,.29,.76,.91,.46][i],w=clamp(W*(.15+.08*rng(n.seed,i+43))*scale,100,300),h=w*134/252;
 let x=mod(u*W+t*(3.3+i*.36)+w,W+2*w)-w,y=v*H+9*Math.sin(t*.12+i*2);q.globalAlpha=(.35+.24*rng(n.seed,i+23))*(n.kind==='formation'?1:.75);q.drawImage(cloudStamps[i%2],x,y-h*.5,w,h);}
 q.globalAlpha=1;
}
// A mask is sampled only on entering a world or changing viewport dimensions.
function maskShape(q,form){
 const s=Math.min(W*.75,H*.76),x=W*.5,y=H*.49;
 q.save();q.translate(x,y);q.scale(s,s);q.fillStyle='white';q.strokeStyle='white';q.lineCap='round';q.lineJoin='round';q.lineWidth=.075;
 const stroke=(f)=>{q.beginPath();f();q.stroke();};
 const line=(a,b)=>{q.moveTo(...a);q.lineTo(...b);};
 if(form==='spiral'){q.lineWidth=.075;stroke(()=>{for(let i=0;i<=260;i++){let a=i/260*TAU*2.4,r=.015+.43*i/260,x=Math.cos(a)*r,y=Math.sin(a)*r;i?q.lineTo(x,y):q.moveTo(x,y);}});}
 else if(form==='tree'){function branch(x,y,a,l,d){let xx=x+l*Math.cos(a),yy=y+l*Math.sin(a);q.lineWidth=.024+d*.011;stroke(()=>line([x,y],[xx,yy]));if(d){branch(xx,yy,a-.45,l*.72,d-1);branch(xx,yy,a+.45,l*.72,d-1);if(d>2)branch(xx,yy,a+.05,l*.60,d-1);}}branch(0,.44,-Math.PI/2,.31,4);}
 else if(form==='fish'){q.beginPath();q.ellipse(-.06,0,.29,.18,0,0,TAU);q.fill();q.beginPath();q.moveTo(.18,0);q.lineTo(.46,-.24);q.lineTo(.46,.24);q.closePath();q.fill();q.globalCompositeOperation='destination-out';q.beginPath();q.arc(-.20,-.045,.04,0,TAU);q.fill();}
 else if(form==='star'){q.beginPath();for(let i=0;i<10;i++){let a=-Math.PI/2+i*Math.PI/5,r=i%2?.18:.44;let px=Math.cos(a)*r,py=Math.sin(a)*r;i?q.lineTo(px,py):q.moveTo(px,py);}q.closePath();q.fill();}
 else if(form==='eye'){q.lineWidth=.075;stroke(()=>{q.moveTo(-.46,0);q.quadraticCurveTo(0,-.49,.46,0);q.quadraticCurveTo(0,.49,-.46,0);});q.beginPath();q.arc(0,0,.17,0,TAU);q.fill();q.globalCompositeOperation='destination-out';q.beginPath();q.arc(.055,-.05,.055,0,TAU);q.fill();}
 else if(form==='moon'){q.beginPath();q.arc(0,0,.38,0,TAU);q.fill();q.globalCompositeOperation='destination-out';q.beginPath();q.arc(.18,-.15,.32,0,TAU);q.fill();}
 else if(form==='wave'){for(let j=0;j<3;j++){q.lineWidth=.065;stroke(()=>{for(let i=0;i<=80;i++){let x=-.49+i/80*.98,y=(j-1)*.19+.10*Math.sin(x*TAU*1.7+j*.5);i?q.lineTo(x,y):q.moveTo(x,y);}});}}
 else if(form==='flower'){for(let i=0;i<7;i++){let a=i*TAU/7;q.save();q.rotate(a);q.beginPath();q.ellipse(0,-.235,.105,.20,0,0,TAU);q.fill();q.restore();}q.beginPath();q.arc(0,0,.10,0,TAU);q.fill();}
 q.restore();
}
function prepare(n){
 if(n.layout===W+'x'+H)return;
 n.layout=W+'x'+H;n.points=[];n.free=[];
 if(n.kind==='formation'){
  const m=surface(W,H),q=m.getContext('2d',{willReadFrequently:true});
  if(shapes.includes(n.form))maskShape(q,n.form);
  else{let font=Math.min(H*.64,W*.54);q.font='bold '+font+'px Georgia';font*=Math.min(1,W*.83/Math.max(1,q.measureText(n.form).width));q.font='bold '+font+'px Georgia';q.fillStyle='white';q.textAlign='center';q.textBaseline='middle';q.fillText(n.form,W*.5,H*.49);}
  const pixels=q.getImageData(0,0,m.width,m.height).data;let spacing=clamp(W/47,12,24),pts;
  for(let attempt=0;attempt<6;attempt++){
   pts=[];for(let y=spacing*.6,row=0;y<H;y+=spacing*.87,row++)for(let x=spacing*.5+(row%2)*spacing*.5;x<W;x+=spacing){let ix=Math.min(m.width-1,Math.floor(x)),iy=Math.min(m.height-1,Math.floor(y));if(pixels[(iy*m.width+ix)*4+3]>145)pts.push([x,y]);}
   if(pts.length<=420)break;spacing*=1.15;
  }
  n.size=spacing*1.10;
  n.points=pts.map(([x,y],i)=>({x:x+(rng(i,n.seed)-.5)*spacing*.11,y:y+(rng(i+7,n.seed)-.5)*spacing*.11,phase:rng(i,n.seed+3)*TAU,angle:rng(i,n.seed+17)*TAU,speed:.7+rng(i,n.seed+41)*.6,scale:.9+rng(i,n.seed+51)*.2,ink:rng(i,n.seed+61)>.88?'copper':'ivory',alpha:.83+rng(i,n.seed+79)*.15}));
  if(!n.points.length)n.points=[{x:W*.5,y:H*.5,phase:0,angle:0,speed:1,scale:1,ink:'ivory',alpha:.95}];
 }else n.size=clamp(W/42,15,25);
 for(let i=0;i<(n.kind==='formation'?Math.round(clamp(W*H/45000,8,25)):12);i++)n.free.push({u:rng(n.seed,i+111),v:rng(n.seed,i+211),phase:rng(n.seed,i+311)*TAU,scale:.8+rng(n.seed,i+411)*.48,ink:rng(n.seed,i+511)>.68?'ivory':'copper',alpha:.58+rng(n.seed,i+611)*.2,speed:.7+rng(n.seed,i+711)*.6});
}
function pose(n,i,t){
 if(i<n.points.length){let a=n.points[i],p=a.phase,d=n.size*.15;return {x:a.x+d*Math.sin(t*.65*a.speed+p),y:a.y+d*Math.cos(t*.54*a.speed+p*1.4),angle:a.angle+.27*Math.sin(t*.2+p),s:n.size*a.scale,frame:Math.floor(mod(t*.65*a.speed+p/TAU,1)*16),ink:a.ink,alpha:a.alpha};}
 const a=n.free[i-n.points.length];if(!a)return null;
 const pad=32,span=W+2*pad,x=mod(a.u*W+t*(5+a.speed*5)+pad,span)-pad;
 const y=mod(a.v*H+Math.sin(t*.10+a.phase)*H*.045+H,H);
 return {x,y,angle:.36*Math.cos(t*.10+a.phase)+.16*Math.sin(t*.16+a.phase),s:n.size*a.scale*1.12,frame:Math.floor(mod(t*.64*a.speed+a.phase/TAU,1)*16),ink:a.ink,alpha:a.alpha};
}
function centerIndex(n){let i=0,d=Infinity;for(let j=0;j<n.points.length;j++){let a=n.points[j],v=Math.hypot(a.x-W*.5,a.y-H*.49);if(v<d){d=v;i=j;}}return i;}
function drawTurtle(q,a){let im=images[a.ink];if(!im)return;q.save();q.translate(a.x,a.y);q.rotate(a.angle);q.globalAlpha=a.alpha;q.drawImage(im,a.frame*128,0,128,128,-a.s/2,-a.s/2,a.s,a.s);q.restore();}
function portalPose(n,key,t){
 if(n.kind!=='formation')return {x:W*.5,y:H*.49,r:Math.min(W,H)*(n.kind==='snake'?.293:.275),angle:0,kind:n.kind};
 let i=Math.max(0,Math.min(n.points.length+n.free.length-1,Number(key)||0)),a=pose(n,i,t);return {x:a.x,y:a.y,r:Math.max(3,a.s*.315),angle:a.angle+Math.PI/2,kind:'turtle'};
}
function chooseKey(n,x,y,t){if(n.kind!=='formation')return 'center';let min=Infinity,idx=0;for(let i=0;i<n.points.length+n.free.length;i++){let a=pose(n,i,t),d=Math.hypot(a.x-x,a.y-y);if(d<min){min=d;idx=i;}}return String(idx);}
function disk(q,im,r){
 if(!im)return;
 q.save();q.beginPath();q.arc(0,0,r,0,TAU);q.clip();
 // The complete child viewport sits inside the circle, with its own water
 // extended to fill the margins. The final zoom therefore matches the child.
 q.drawImage(im,-r,-r,2*r,2*r);
 let s=2*r/Math.hypot(W,H);q.drawImage(im,-W*s/2,-H*s/2,W*s,H*s);
 q.restore();
 q.strokeStyle='rgba(231,184,123,.72)';q.lineWidth=Math.max(.4,r*.006);q.beginPath();q.arc(0,0,r,0,TAU);q.stroke();
}
function largeTurtle(q,p,im){
 const art=images['reveal-composite'];if(!art)return;
 q.save();q.translate(p.x,p.y);q.rotate(p.angle||0);let s=p.r/329;q.scale(s,s);q.drawImage(art,-455,-472,910,904);q.restore();
 if(im){q.save();q.translate(p.x,p.y);disk(q,im,p.r*.985);q.restore();}
}
// An original engraved ouroboros, drawn once as a textured copper plate.
function makeSnake(){
 const c=surface(900,900),q=c.getContext('2d'),R=313,from=-Math.PI/2+.105,to=from+TAU-.21;
 const C=a=>[450+Math.cos(a)*(R+4*Math.sin(a*3+.4)),450+Math.sin(a)*(R+4*Math.sin(a*3+.4))];
 const width=a=>{let p=(a-from)/(to-from);return 8+39*smooth(p/.20)+3*Math.sin(p*TAU*3)+8*smooth((p-.83)/.17);};
 const edge=(a,k)=>{const [x,y]=C(a),w=width(a)*k;return [x+Math.cos(a)*w,y+Math.sin(a)*w];};
 q.save();q.beginPath();for(let i=0;i<=320;i++){let p=edge(lerp(from,to,i/320),1);i?q.lineTo(...p):q.moveTo(...p);}for(let i=320;i>=0;i--)q.lineTo(...edge(lerp(from,to,i/320),-1));q.closePath();
 const g=q.createRadialGradient(450,450,240,450,450,370);g.addColorStop(0,'#4c3220');g.addColorStop(.46,'#8c6139');g.addColorStop(.73,'#b7864f');g.addColorStop(1,'#5f3d25');q.fillStyle=g;q.fill();q.lineWidth=2.7;q.strokeStyle='#e2b781';q.stroke();q.clip();
 // Overlapping scale rows; curved nib marks follow the body instead of a flat pattern.
 for(let i=0;i<136;i++){
  let a=lerp(from+.012,to-.018,i/135),w=width(a);
  for(let j=-2;j<=2;j++){
   const b=a+j%2*.016,[x,y]=C(b),nx=Math.cos(b),ny=Math.sin(b),tx=-ny,ty=nx,off=j*w*.36;
   let xx=x+nx*off,yy=y+ny*off,len=11+2*rng(i,j+13),h=Math.max(2,w*.205);
   q.beginPath();q.moveTo(xx-tx*len,yy-ty*len);q.quadraticCurveTo(xx+nx*h,yy+ny*h,xx+tx*len,yy+ty*len);q.quadraticCurveTo(xx-nx*h,yy-ny*h,xx-tx*len,yy-ty*len);
   q.fillStyle='rgba(241,204,147,'+(.035+.12*rng(i,j+71))+')';q.fill();
   q.strokeStyle='rgba(229,188,129,'+(.27+.42*rng(i,j+31))+')';q.lineWidth=.75+ .5*rng(i,j+81);q.stroke();
   if(rng(i,j+61)>.37){q.beginPath();q.moveTo(xx-tx*4,yy-ty*4);q.lineTo(xx+tx*5,yy+ty*5);q.strokeStyle='rgba(55,34,20,.65)';q.lineWidth=.7;q.stroke();}
  }
 }
 for(let i=0;i<2500;i++){let a=lerp(from,to,rng(i,31)),w=width(a),p=edge(a,(rng(i,37)-.5)*1.96);if(rng(i,45)>.46){q.fillStyle='rgba(237,195,130,'+(.06+.17*rng(i,51))+')';q.fillRect(p[0],p[1],1.3,1.3);}}
 q.restore();
 // Gold edge and engraved lateral line.
 for(let k of [-.83,.80]){q.beginPath();for(let i=0;i<=300;i++){let p=edge(lerp(from,to,i/300),k);i?q.lineTo(...p):q.moveTo(...p);}q.strokeStyle=k>0?'rgba(244,207,154,.72)':'rgba(66,40,24,.9)';q.lineWidth=1.5;q.stroke();}
 // Tangential head. The narrow tail enters its mouth at the top of the ring.
 const [hx,hy]=C(to);q.save();q.translate(hx,hy);q.rotate(to+Math.PI/2);
 q.beginPath();q.moveTo(-47,-38);q.bezierCurveTo(-10,-49,19,-40,35,-32);q.bezierCurveTo(68,-23,82,-13,94,-3);q.quadraticCurveTo(97,0,91,8);q.bezierCurveTo(68,24,25,37,-10,39);q.quadraticCurveTo(-38,41,-52,30);q.closePath();let hg=q.createLinearGradient(0,-44,0,44);hg.addColorStop(0,'#c09259');hg.addColorStop(.53,'#8b603a');hg.addColorStop(1,'#563820');q.fillStyle=hg;q.fill();q.strokeStyle='#e9c18b';q.lineWidth=2.5;q.stroke();
 q.save();q.clip();for(let i=0;i<40;i++){let x=-45+i*3.4;q.beginPath();q.moveTo(x,-43);q.quadraticCurveTo(x+14,0,x+3,42);q.strokeStyle='rgba(233,193,133,'+(.13+.15*rng(i,77))+')';q.lineWidth=.7;q.stroke();}q.restore();
 q.strokeStyle='#352317';q.lineWidth=2;q.beginPath();q.moveTo(38,19);q.quadraticCurveTo(72,14,93,2);q.stroke();q.beginPath();q.moveTo(70,-6);q.lineTo(90,-2);q.stroke();
 for(const y of [-22,22]){q.beginPath();q.ellipse(30,y,10,7,y>0?.25:-.25,0,TAU);q.fillStyle='#e8bc7c';q.fill();q.strokeStyle='#473020';q.lineWidth=1.5;q.stroke();q.beginPath();q.ellipse(32,y,2.5,5.5,0,0,TAU);q.fillStyle='#2b1c13';q.fill();}
 q.beginPath();q.arc(78,-11,1.7,0,TAU);q.fillStyle='#3c2718';q.fill();q.restore();
 return c;
}
let snakeArt=null;
function drawSnake(q,p,im){if(!snakeArt)return;q.save();q.translate(p.x,p.y);let s=p.r/251;q.drawImage(snakeArt,-450*s,-450*s,900*s,900*s);if(im)disk(q,im,p.r);q.restore();}
function render(n,t,target,withPreview=true){
 prepare(n);const q=target.getContext('2d');q.setTransform(D,0,0,D,0,0);paintWater(q,n,t);paintScenery(q,n,t);
 for(let i=n.points.length;i<n.points.length+n.free.length;i++)drawTurtle(q,pose(n,i,t));
 if(n.kind==='formation'){
  for(let i=0;i<n.points.length;i++)drawTurtle(q,pose(n,i,t));
 }else{
  const p=portalPose(n,'center',t),child=n.children.get('center'),im=withPreview?child?.thumb:null;
  if(n.kind==='snake')drawSnake(q,p,im);else largeTurtle(q,p,im);
 }
}
function shot(n,t,preview=true){let c=surface(canvas.width,canvas.height);render(n,t,c,preview);return c;}
function preparePreview(n){if(n.kind==='formation')return;const child=childOf(n,'center');if(!child.thumb)setThumb(child,shot(child,clock,false));}
function enter(n){world=n;prepare(n);preparePreview(n);depthMin=Math.min(depthMin,n.depth);depthMax=Math.max(depthMax,n.depth);depthEl.textContent=(n.depth>0?'+':'')+n.depth;formEl.textContent=n.kind==='snake'?'ouroboros':n.kind==='macro'?'turtle':n.form;document.querySelector('#medium').textContent=n.desert?'desert':'ocean';hover=null;setStatus('');}
function begin(parent,child,key,direction){
 if(transition||!ready)return;
 prepare(parent);prepare(child);preparePreview(child);
 const childShot=shot(child,clock,true);setThumb(child,childShot);
 if(parent.kind!=='formation'&&key==='center')parent.children.set('center',child);
 const parentShot=shot(parent,clock,true);setThumb(parent,parentShot);
 const p=portalPose(parent,key,clock);
 transition={parent,child,key,direction,parentShot,childShot,p,started:performance.now(),duration:motion.matches?0:1700};
 setStatus(direction==='in'?'Into the shell':'Pulling back');updateControls();
 if(motion.matches)finishTransition();else schedule();
}
function goIn(x=W*.5,y=H*.49){if(!ready||transition)return;const key=chooseKey(world,x,y,clock);begin(world,childOf(world,key),key,'in');}
function goOut(){if(!ready||transition)return;const parent=ancestorOf(world);begin(parent,world,world.parentKey,'out');}
function finishTransition(){
 if(!transition)return;const a=transition;transition=null;enter(a.direction==='in'?a.child:a.parent);updateControls();render(world,clock,canvas,true);autoAt=performance.now()+6500;
}
function drawTransition(now){
 const a=transition;if(!a)return;let v=clamp((now-a.started)/Math.max(1,a.duration),0,1),p=a.direction==='in'?v:1-v;
 if(v>=1){finishTransition();return;}
 const k=smooth(p),maxScale=Math.hypot(W,H)/(2*a.p.r)*1.035,scale=Math.exp(Math.log(maxScale)*k),cx=lerp(W*.5,a.p.x,smooth(Math.min(1,p*1.9))),cy=lerp(H*.5,a.p.y,smooth(Math.min(1,p*1.9)));
 ctx.setTransform(D,0,0,D,0,0);ctx.fillStyle='#2c2017';ctx.fillRect(0,0,W,H);
 ctx.save();ctx.translate(W*.5,H*.5);ctx.scale(scale,scale);ctx.translate(-cx,-cy);ctx.drawImage(a.parentShot,0,0,W,H);
 // Replace the enlarged sprite by the original full-resolution engraving.
 if(a.p.kind==='turtle'){let alpha=smooth((scale-1.4)/3.4);ctx.globalAlpha=alpha;largeTurtle(ctx,a.p,a.childShot);ctx.globalAlpha=1;}
 else{ctx.save();ctx.translate(a.p.x,a.p.y);disk(ctx,a.childShot,a.p.r);ctx.restore();}
 ctx.restore();
 // Match the complete child viewport exactly at the end of the continuous zoom.
 const fade=smooth((p-.85)/.15);if(fade>0){ctx.globalAlpha=fade;ctx.drawImage(a.childShot,0,0,W,H);ctx.globalAlpha=1;}
}
function updateControls(){zoomIn.disabled=zoomOut.disabled=!ready||!!transition;wander.setAttribute('aria-pressed',String(auto));wander.textContent=auto?'Stop wandering':'Wander';pauseButton.setAttribute('aria-pressed',String(paused));pauseButton.textContent=paused?'Resume':'Pause';}
function drawHover(){if(!hover||transition||world.kind!=='formation')return;const p=pose(world,Number(hover),clock);if(!p)return;ctx.setTransform(D,0,0,D,0,0);ctx.beginPath();ctx.arc(p.x,p.y,p.s*.67,0,TAU);ctx.strokeStyle='rgba(240,202,143,.65)';ctx.lineWidth=1;ctx.stroke();}
function resize(){
 let r=stage.getBoundingClientRect();W=Math.max(1,Math.round(r.width));H=Math.max(1,Math.round(r.height));D=Math.min(1.35,devicePixelRatio||1,1600/W,1000/H);canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);const ratio=Math.min(.5,960/W,540/H);water.width=Math.max(1,Math.round(W*ratio));water.height=Math.max(1,Math.round(H*ratio));
 if(transition)finishTransition();
 if(world){prepare(world);preparePreview(world);render(world,clock,canvas,true);}
}
function canRun(){return ready&&!hidden&&!document.hidden&&(!paused||!!transition)&&(!motion.matches||!!transition);}
function schedule(){if(!canRun()||timer)return;timer=setTimeout(tick,50);}
function stop(){clearTimeout(timer);timer=0;last=0;}
function tick(){
 timer=0;if(!canRun()){last=0;return;}let now=performance.now(),dt=last?Math.min(.1,(now-last)/1000):.05;last=now;clock+=dt*.9;
 if(transition)drawTransition(now);else{render(world,clock,canvas,true);drawHover();if(auto&&!paused&&now>=autoAt){const pattern=['out','out','in','in','in','out','in','out'];let dir=pattern[autoStep++%pattern.length];if(dir==='out')goOut();else{let a=rng(world.seed,autoStep+700);goIn(W*(.25+.50*a),H*.49);}}}
 frame++;schedule();
}
function point(e){let r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
canvas.addEventListener('click',e=>{if(e.button===0)goIn(...point(e));});
canvas.addEventListener('pointermove',e=>{if(!ready||transition||world.kind!=='formation')return;let [x,y]=point(e),k=chooseKey(world,x,y,clock),a=pose(world,Number(k),clock);hover=Math.hypot(a.x-x,a.y-y)<a.s*1.35?k:null;canvas.style.cursor=hover?'zoom-in':'default';});
canvas.addEventListener('pointerleave',()=>{hover=null;});
stage.addEventListener('wheel',e=>{e.preventDefault();if(!ready||transition||Math.abs(e.deltaY)<1)return;const now=performance.now();if(now-scrollAt<500)return;scrollAt=now;if(e.deltaY>0)goOut();else goIn(...point(e));},{passive:false});
let pinch=null;stage.addEventListener('touchstart',e=>{if(e.touches.length===2){const [a,b]=e.touches;pinch=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);}}, {passive:true});
stage.addEventListener('touchmove',e=>{if(e.touches.length!==2||pinch===null)return;e.preventDefault();const [a,b]=e.touches,d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(Math.abs(d-pinch)>40&&!transition){let r=canvas.getBoundingClientRect();if(d>pinch)goIn((a.clientX+b.clientX)/2-r.left,(a.clientY+b.clientY)/2-r.top);else goOut();pinch=null;}},{passive:false});
stage.addEventListener('touchend',()=>{pinch=null;});
zoomIn.addEventListener('click',()=>goIn());zoomOut.addEventListener('click',goOut);
wander.addEventListener('click',()=>{auto=!auto;if(auto){paused=false;autoStep=0;autoAt=performance.now()+150;if(motion.matches){auto=false;setStatus('Automatic travel is off in reduced-motion mode.');}}updateControls();schedule();});
pauseButton.addEventListener('click',()=>{paused=!paused;if(paused)auto=false;updateControls();if(paused&&!transition)stop();else schedule();});
document.querySelector('#reset').addEventListener('click',()=>{transition=null;auto=false;paused=false;enter(root);render(world,clock,canvas,true);updateControls();schedule();});
document.querySelector('#fullscreen').addEventListener('click',()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>setStatus('Fullscreen is unavailable in this browser.'));});
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||/INPUT|BUTTON|TEXTAREA|SELECT/.test(e.target.tagName))return;if(['+','=','ArrowUp','Enter'].includes(e.key)){e.preventDefault();goIn();}else if(['-','_','ArrowDown','Backspace'].includes(e.key)){e.preventDefault();goOut();}else if(e.key===' '){e.preventDefault();pauseButton.click();}else if(e.key==='0'){e.preventDefault();document.querySelector('#reset').click();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else{if(transition)transition.started=performance.now();schedule();}});
addEventListener('pagehide',()=>{hidden=true;stop();});addEventListener('pageshow',()=>{hidden=false;schedule();});
motion.addEventListener('change',()=>{if(motion.matches){auto=false;if(transition)finishTransition();stop();updateControls();}else schedule();});
new ResizeObserver(()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(resize,120);}).observe(stage);
window.turtles={get depth(){return world?.depth},get form(){return world?.form},get kind(){return world?.kind},get running(){return !!timer},get frames(){return frame},get renderer(){return program?'WebGL wash + Canvas sprites':'Canvas fallback'},get count(){return world?world.points.length+world.free.length:0},get transition(){return !!transition},zoomIn:goIn,zoomOut:goOut};
updateControls();resize();initGL();setStatus('Loading the engraved plates…');
Promise.all(Object.keys(ART_ASSETS).map(load)).then(()=>{buildScenery();snakeArt=makeSnake();root=rootWorld();enter(root);ready=true;updateControls();render(world,clock,canvas,true);schedule();}).catch(e=>{console.error(e);setStatus('The artwork could not be loaded. Refresh to try again.');});
})();