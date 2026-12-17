/* Ocean, nested shells, and a single infinitely winding engraved serpent. */
(()=>{'use strict';
const canvas=document.querySelector('#world'),stage=document.querySelector('#stage'),ctx=canvas.getContext('2d',{alpha:false});
const motion=matchMedia('(prefers-reduced-motion: reduce)'),TAU=2*Math.PI,mod=(x,n)=>((x%n)+n)%n,lerp=(a,b,p)=>a+(b-a)*p;
const images={},settlements=new Map(),cloudStamps=[],words=['hello','world','again','why','home','time','within','below','above','dream','return','wonder','still','here','us','form'];
const shapes=['spiral','tree','fish','star','eye','moon','wave','flower','turtle'];
const cacheLimit=16,thumbs=[],proofs=new Map(),diskCache=new WeakMap();const L=2.72,TURN=Math.PI/5,WIND=TAU+TURN,scalePoints=[];let spiralPlate=null,scaleMove=null,scaleDraws=0,scaleFigures=0,inkBuffers=null;
let W=1,H=1,D=1,frame=0,last=0,clock=0,timer=0,transition=null,paused=false,hidden=false,auto=false,autoAt=0,autoStep=0,hover=null,ready=false;
let shellPlate=null,smallPlate=null,world=null,root=null,depthMin=0,depthMax=0,scrollAt=0,resizeTimer=0,sequence=1;
const depthEl=document.querySelector('#depth'),formEl=document.querySelector('#form'),status=document.querySelector('#status'),zoomIn=document.querySelector('#zoom-in'),zoomOut=document.querySelector('#zoom-out'),wander=document.querySelector('#wander'),pauseButton=document.querySelector('#pause');
const surface=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;};
const rng=(a,b)=>hash(a|0,b|0);
function setStatus(s){status.textContent=s;}
const forms=['within','turtle','world','spiral','tree','again','fish','home','eye','wave','flower','time','wonder','moon','here'];
function template(depth,slot){let k=mod(depth*3+slot,forms.length);return {form:forms[k],seed:1021+k*7919,desert:mod(depth+slot,5)===2||mod(depth+slot,5)===3};}
function newWorld(depth,seed,kind='formation',form='hello',desert=false){
 return {id:sequence++,depth,seed:seed|0,kind,form,desert,parent:null,parentKey:null,children:new Map(),points:[],free:[],layout:null,thumb:null,scaleValue:0,scaleTarget:0,entry:null};
}
function rootWorld(){return newWorld(0,1021,'formation','hello',false);}
function slotFor(key){if(key==='center')return 0;const str=String(key);if(str.startsWith('r:')){let h=0;for(let i=0;i<str.length;i++)h=Math.imul(h,31)+str.charCodeAt(i)|0;return mod(h,forms.length);}return mod(Number(str.replace(/^s/,''))||0,forms.length);}
function childOf(parent,key){
 key=String(key);if(parent.children.has(key))return parent.children.get(key);
 const slot=slotFor(key),a=template(parent.depth+1,slot);
 const depth=parent.depth+1,kind=depth>0&&mod(depth,3)===2?'scale':'formation';
 const n=newWorld(depth,(a.seed^Math.imul(parent.seed,31)^Math.imul(slot+1,7919))|0,kind,kind==='scale'?'the winding serpent':a.form,a.desert);
 n.parent=parent;n.parentKey=key;parent.children.set(key,n);return n;
}
function ancestorOf(n){
 if(n.parent)return n.parent;
 const depth=n.depth-1,kind=mod(-depth,4)===1?'macro':mod(-depth,4)===2?'scale':mod(-depth,4)===3?'snake':'formation';
 const a=template(depth,0),p=newWorld(depth,a.seed,kind,kind==='scale'?'the winding serpent':kind==='snake'?'ouroboros':'turtle',mod(-depth,4)===2);
 prepare(p);const key=kind==='scale'?chooseScaleKey(p,W*.5,H*.49,clock):kind==='formation'?String(centerIndex(p)):'center';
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
// Original moving pixel-bloom technique, baked into four reusable ink plates.
let t=0;
function prepareRelief(im,k){
 const gw=84,gh=Math.round(gw*im.height/im.width),mask=document.createElement('canvas'),mc=mask.getContext('2d');mask.width=gw;mask.height=gh;
 // Average RGBA per tile once, so the dither actually depicts the local ink, including the buildings.
 mc.drawImage(im,0,0,gw,gh);let pixels=mc.getImageData(0,0,gw,gh).data,cells=[];
 for(let j=0;j<gh;j++)for(let i=0;i<gw;i++){let n=(j*gw+i)*4,alpha=pixels[n+3]/255;if(alpha<.035)continue;let l=(pixels[n]*.30+pixels[n+1]*.59+pixels[n+2]*.11)/255;cells.push({i,j,u:(i+.5)/gw,v:(j+.5)/gh,rank:hash(i+k*137,j+k*31),a:alpha,l});}
 const tile=document.createElement('canvas');tile.width=im.width;tile.height=im.height;
 return {im,cells,gw,gh,mask,mc,maskData:mc.createImageData(gw,gh),tile,tc:tile.getContext('2d'),last:-100};
}
function litRelief(o,x,y,w,h,alpha,phase,ctx,refresh=true){
 if(!o.tile)Object.assign(o,prepareRelief(o.im,Math.floor(phase*100)));
 // A smoothly changing two-dimensional bloom field, not a left/right wipe or a checkerboard.
 if(refresh&&t-o.last>.065){o.last=t;let {im,cells,gw,gh,mask,mc,maskData,tile,tc}=o;let clock=t*.43+phase;let data=maskData.data;data.fill(0);
 let cx1=.50+.34*Math.sin(clock*.71),cy1=.49+.30*Math.cos(clock*.92),cx2=.52+.32*Math.cos(clock*.53+2.2),cy2=.46+.31*Math.sin(clock*.80+1.8);
 let spread=.13+.095*(.5+.5*Math.sin(clock*.87+1.4)),spread2=spread*spread,bloomWidth2=(.14+.045*Math.cos(clock))**2;let waveLocal=0.30*Math.sin(t*.43+phase),warmLocal=0.22*(.5+.5*Math.sin(t*.36+phase)),waveBloom=.10*Math.tanh(waveLocal),waveLight=.23*Math.max(0,waveLocal);
 for(let cell of cells){let {i,j,u,v,rank,a,l}=cell;let g1=Math.exp(-((u-cx1)**2+(v-cy1)**2*.70)/spread2);let g2=Math.exp(-((u-cx2)**2+(v-cy2)**2*.65)/bloomWidth2);let curl=.5+.5*Math.sin(u*12+v*8+clock+1.5*Math.sin(v*7-clock*.4));let bloom=smooth((Math.max(g1,g2*.88)+.13*curl+waveBloom+.13*warmLocal-.25)/.52);cell.bloom=bloom;let id=(j*gw+i)*4;data[id+3]=Math.round(255*bloom*.84);}
 mc.putImageData(maskData,0,0);tc.clearRect(0,0,tile.width,tile.height);tc.globalCompositeOperation='source-over';tc.globalAlpha=1;tc.drawImage(im,0,0);tc.globalCompositeOperation='destination-out';tc.imageSmoothingEnabled=true;tc.drawImage(mask,0,0,tile.width,tile.height);tc.globalCompositeOperation='source-over';
 let cw=tile.width/gw,ch=tile.height/gh;for(let cell of cells){let {i,j,u,v,rank,a,l,bloom}=cell;if(bloom<.08)continue;let light=clamp(.30+.37*l+waveLight+.25*warmLocal+.17*Math.sin(clock+u*8-v*7),0,1);let density=a*(.16+.46*l+.22*light)*bloom;if(rank>density)continue;tc.globalAlpha=clamp((.27+.48*l+.18*light)*bloom,0,.88);tc.fillStyle=o.shore?(light>.62?'#d7b17e':'#b78653'):(light>.58?'#e5cfaa':'#d59a65');let x0=Math.round(i*cw),y0=Math.round(j*ch);tc.fillRect(x0,y0,Math.round((i+1)*cw)-x0,Math.round((j+1)*ch)-y0);}tc.globalAlpha=1;
 }
 ctx.globalAlpha=alpha;ctx.drawImage(o.tile,x,y,w,h);ctx.globalAlpha=1;
}

function inkPlates(o,k){
 const frames=[];for(let i=0;i<4;i++){
 t=i*4.2;o.last=-100;let c=surface(o.im.width,o.im.height),q=c.getContext('2d');litRelief(o,0,0,c.width,c.height,1,k*.19,q,true);frames.push(c);
 }return frames;
}
function paintInk(q,plates,x,y,w,h,opacity,clock){
 let p=mod(clock*.065,plates.length),i=Math.floor(p),a=smooth(p-i);
 q.globalAlpha=opacity*(1-a);q.drawImage(plates[i],x,y,w,h);
 q.globalAlpha=opacity*a;q.drawImage(plates[(i+1)%plates.length],x,y,w,h);q.globalAlpha=1;
}

function buildScenery(){
 for(let k of [2,4,7,9]){let o=makeSettlement(k);o.plates=inkPlates(o,k);settlements.set(k,o);}
 for(let k of [11,13]){let o=makeRelief(k,true);cloudStamps.push(inkPlates(o,k));}
}
function sceneryLayout(n){
 if(n.scenery&&n.scenery.key===W+'x'+H)return n.scenery;
 const mobile=W<650,base=Math.min(W,H),arr=mobile?[[.075,.22,2],[.925,.78,7]]:[[.125,.23,2],[.875,.19,4],[.13,.82,7],[.88,.80,9]];
 const islands=arr.map(([u,v,k],i)=>{
  const w=base*(.31+.045*rng(n.seed,i+8)),h=w*250/420;
  return {k,w,h,x:W*(u+(rng(n.seed,i+70)-.5)*.035)-w/2,y:H*(v+(rng(n.seed,i+90)-.5)*.045)-h/2};
 });
 const clouds=Array.from({length:mobile?3:5},(_,i)=>{
  const w=clamp(W*(mobile?.37:.21+.045*rng(n.seed,i+43)),130,350);
  return {w,h:w*134/252,u:mod(.16+i*.22+(rng(n.seed,i+13)-.5)*.09,1),v:[.12,.32,.73,.89,.49][i],speed:2.4+i*.32,opacity:.68+.15*rng(n.seed,i+23),index:i%2};
 });
 n.scenery={key:W+'x'+H,islands,clouds};return n.scenery;
}
function paintScenery(q,n,t){
 const layout=sceneryLayout(n);
 // Fixed world coordinates. Only the clouds translate, slowly and continuously.
 for(let i=0;i<layout.islands.length;i++){
  const {k,w,h,x,y}=layout.islands[i],plate=settlements.get(k);if(!plate)continue;
  const rim=plate.shore,cx=210,cy=135;
  q.save();for(let b=0;b<3;b++){q.strokeStyle='rgba(218,171,111,'+(.21-b*.045)+')';q.lineWidth=.8;q.beginPath();let f=1.045+b*.075;
   for(let j=0;j<rim.length;j++){if(rng(j,k+b*5)<.23)continue;let p=rim[j],a=rim[(j+1)%rim.length];q.moveTo(x+(cx+(p[0]-cx)*f)*w/420,y+(cy+(p[1]-cy)*f)*h/250);q.lineTo(x+(cx+(a[0]-cx)*f)*w/420,y+(cy+(a[1]-cy)*f)*h/250);}q.stroke();}
  paintInk(q,plate.plates,x,y,w,h,n.desert?.82:.94,t*.65+i*2);q.restore();
 }
 if(!cloudStamps.length)return;
 for(let i=0;i<layout.clouds.length;i++){
  const c=layout.clouds[i],span=W+2*c.w;
  const x=mod(c.u*span+c.w+t*c.speed,span)-c.w,y=c.v*H-c.h/2;
  paintInk(q,cloudStamps[c.index],x,y,c.w,c.h,c.opacity,t*.65+i*3);
 }
 q.globalAlpha=1;
}
// A mask is sampled only on entering a world or changing viewport dimensions.
function maskShape(q,form){
 const s=Math.min(W*.75,H*.76),x=W*.5,y=H*.49;
 q.save();q.translate(x,y);q.scale(s,s);q.fillStyle='white';q.strokeStyle='white';q.lineCap='round';q.lineJoin='round';q.lineWidth=.075;
 const stroke=(f)=>{q.beginPath();f();q.stroke();};
 const line=(a,b)=>{q.moveTo(...a);q.lineTo(...b);};
 if(form==='turtle'){q.lineWidth=.065;stroke(()=>{q.ellipse(0,.02,.34,.35,0,0,TAU);});q.beginPath();q.ellipse(0,-.405,.075,.075,0,0,TAU);q.fill();for(let side of [-1,1]){q.save();q.translate(side*.36,-.18);q.rotate(side*.53);q.beginPath();q.ellipse(0,0,.10,.055,0,0,TAU);q.fill();q.restore();q.save();q.translate(side*.30,.29);q.rotate(-side*.45);q.beginPath();q.ellipse(0,0,.075,.045,0,0,TAU);q.fill();q.restore();}q.beginPath();q.moveTo(-.04,.37);q.lineTo(.04,.37);q.lineTo(0,.45);q.closePath();q.fill();q.lineWidth=.036;stroke(()=>{for(let i=0;i<6;i++){let a=i*TAU/6;q.moveTo(Math.cos(a)*.09,Math.sin(a)*.09+.02);q.lineTo(Math.cos(a)*.30,Math.sin(a)*.30+.02);}q.ellipse(0,.02,.13,.13,0,0,TAU);});}
 else if(form==='spiral'){q.lineWidth=.075;stroke(()=>{for(let i=0;i<=260;i++){let a=i/260*TAU*2.4,r=.015+.43*i/260,x=Math.cos(a)*r,y=Math.sin(a)*r;i?q.lineTo(x,y):q.moveTo(x,y);}});}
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
  if(n.form==='turtle'){const dim=Math.min(W*.73,H*.72);q.drawImage(images.ivory,0,0,128,128,(W-dim)/2,(H-dim)/2,dim,dim);}else if(shapes.includes(n.form))maskShape(q,n.form);
  else{let font=Math.min(H*.77,W*.70);q.font='bold '+font+'px Georgia';font*=Math.min(1,W*.83/Math.max(1,q.measureText(n.form).width));q.font='bold '+font+'px Georgia';q.fillStyle='white';q.textAlign='center';q.textBaseline='middle';q.fillText(n.form,W*.5,H*.49);}
  const pixels=q.getImageData(0,0,m.width,m.height).data;let spacing=clamp(W/47,12,24),pts;
  for(let attempt=0;attempt<6;attempt++){
   pts=[];for(let y=spacing*.6,row=0;y<H;y+=spacing*.87,row++)for(let x=spacing*.5+(row%2)*spacing*.5;x<W;x+=spacing){let ix=Math.min(m.width-1,Math.floor(x)),iy=Math.min(m.height-1,Math.floor(y));{const k=(iy*m.width+ix)*4;if(pixels[k+3]>145&&(n.form!=='turtle'||pixels[k]*.30+pixels[k+1]*.59+pixels[k+2]*.11>150))pts.push([x,y]);}}
   if(pts.length<=480)break;spacing*=1.15;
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
 // A closed, gently curved path never teleports at the viewport boundary.
 // The portal remains reachable even after a long visit to its child world.
 const mx=Math.min(W*.16,Math.max(n.size*1.5,W*.065)),my=Math.min(H*.16,Math.max(n.size*1.5,H*.065));
 const cx=mx+(W-2*mx)*a.u,cy=my+(H-2*my)*a.v;
 const rx=Math.min(W*.095,cx-n.size*.6,W-cx-n.size*.6),ry=Math.min(H*.065,cy-n.size*.6,H-cy-n.size*.6);
 const p=t*(.045+.026*a.speed)+a.phase;
 const x=cx+rx*Math.cos(p),y=cy+ry*Math.sin(p);
 const angle=Math.atan2(ry*Math.cos(p),-rx*Math.sin(p));
 return {x,y,angle,s:n.size*a.scale*1.12,frame:Math.floor(mod(t*.64*a.speed+a.phase/TAU,1)*16),ink:a.ink,alpha:a.alpha};
}
function centerIndex(n){let i=0,d=Infinity;for(let j=0;j<n.points.length;j++){let a=n.points[j],v=Math.hypot(a.x-W*.5,a.y-H*.49);if(v<d){d=v;i=j;}}return i;}
function makeShellPlate(){
 // The identical original engraving is used at all scales. Remove only its
 // old L-system insert; the real descendant occupies that opening.
 const c=surface(910,904),q=c.getContext('2d');q.filter='brightness(1.16)';q.drawImage(images['reveal-composite'],0,0);q.filter='none';
 q.globalCompositeOperation='destination-out';q.beginPath();q.arc(455,472,330,0,TAU);q.fill();q.globalCompositeOperation='source-over';
 // Reinforce the fine original rim so the same engraving reads at small scales.
 for(const [radius,width,alpha] of [[363,8,.88],[330,5,.76],[348,1.8,.55]]){q.beginPath();q.arc(455,472,radius,0,TAU);q.lineWidth=width;q.strokeStyle='rgba(239,206,155,'+alpha+')';q.stroke();}shellPlate=c;
 smallPlate=surface(128,127);smallPlate.getContext('2d').drawImage(c,0,0,128,127);
}
function buildScaleFigure(){
 // Sample the actual original engraved turtle instead of approximating its
 // silhouette with unrelated circles. The lighter ink becomes smaller turtles.
 const mask=surface(128,128),m=mask.getContext('2d',{willReadFrequently:true});
 m.drawImage(images.ivory,0,0,128,128,0,0,128,128);
 const pixels=m.getImageData(0,0,128,128).data;
 function strength(x,y){if(x<0||x>127||y<0||y>127)return 0;const i=(y*128+x)*4;return pixels[i+3]/255*clamp((pixels[i]*.30+pixels[i+1]*.59+pixels[i+2]*.11-85)/110,0,1);}
 for(let row=0,y=4;y<125;y+=6,row++)for(let x=4+(row%2)*3;x<125;x+=6){
  let mass=0,dx=0,dy=0;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const v=strength(x+i,y+j);mass+=v;dx+=i*v;dy+=j*v;}
  if(mass<5.5)continue;const px=x+dx/mass,py=y+dy/mass;
  const angle=Math.atan2(strength(x,y+3)-strength(x,y-3),strength(x+3,y)-strength(x-3,y))+Math.PI/2;
  scalePoints.push({x:(px-64)/128,y:(py-64)/128,a:angle,weight:.90+.12*hash(x,y)});
 }
 if(!scalePoints.length){for(let i=0;i<32;i++){let a=i*TAU/32;scalePoints.push({x:.29*Math.cos(a),y:.26*Math.sin(a),a:a+Math.PI/2,weight:1});}for(let i=0;i<10;i++){let a=i*TAU/10;scalePoints.push({x:.35+.08*Math.cos(a),y:.07*Math.sin(a),a,weight:.9});}}

}

// The Escher coordinate system is retained: one unit of zoom = a similarity
// of ratio 2.72 and rotation 36 degrees. WIND adds a full turn so the
// previous separate spiral arms are now one continuous serpent.
function spiralPoint(u,k=0){
 const r=Math.pow(L,u),a=WIND*u,angle=a+Math.atan2(WIND,Math.log(L));
 const w=r*(.103+.008*Math.cos(TAU*u));
 return {x:r*Math.cos(a)-Math.sin(angle)*w*k,y:r*Math.sin(a)+Math.cos(angle)*w*k,r,w,angle};
}
function makeSpiralPlate(){
 const R=228,C=760,c=surface(2*C,2*C),q=c.getContext('2d');q.translate(C,C);q.scale(R,R);
 const path=(k,reverse=false)=>{for(let j=0;j<=300;j++){const u=lerp(-.003,1.003,(reverse?300-j:j)/300),p=spiralPoint(u,k);if(j===0&&!reverse)q.moveTo(p.x,p.y);else q.lineTo(p.x,p.y);}};
 function line(k,col,lw){q.beginPath();path(k);q.strokeStyle=col;q.lineWidth=lw;q.stroke();}
 q.save();q.beginPath();path(-1);path(1,true);q.closePath();q.fillStyle='#33241a';q.fill();q.clip();
 // Copperplate cross-hatching follows the actual curvature of the snake.
 for(let j=0;j<29;j++){
  let k=-.97+1.94*j/28,light=Math.exp(-(((k+.2)/.55)**2));
  line(k,'rgba(239,204,151,'+(.07+.29*light)+')',.0026);
 }
 for(let i=0;i<96;i++){
  let u=(i+.5)/96,p=spiralPoint(u);
  q.beginPath();let a=spiralPoint(u-.008,-.95),b=spiralPoint(u+.006,.95);
  q.moveTo(a.x,a.y);q.quadraticCurveTo(p.x+.018*p.r*Math.cos(p.angle),p.y+.018*p.r*Math.sin(p.angle),b.x,b.y);
  q.strokeStyle='rgba(221,182,131,'+(.10+.11*hash(i,42))+')';q.lineWidth=.0028*p.r;q.stroke();
  // Each scale cell is a small engraved lozenge, the turtle lives inside it.
  for(let j=0;j<3;j++){
   let v=u+(j%2)*.004,k=(j-1)*.57,m=spiralPoint(v,k),len=.035*m.r,h=.030*m.r;
   const co=Math.cos(m.angle),si=Math.sin(m.angle),P=(x,y)=>[m.x+x*co-y*si,m.y+x*si+y*co];
   q.beginPath();q.moveTo(...P(-len,0));q.quadraticCurveTo(...P(0,-h*1.2),...P(len,0));q.quadraticCurveTo(...P(0,h*1.2),...P(-len,0));q.closePath();
   q.fillStyle='rgba(31,21,14,.42)';q.fill();q.strokeStyle='rgba(230,192,137,.40)';q.lineWidth=.0024*m.r;q.stroke();
  }
 }
 // Dense fixed ordered stipple, not a screen wipe or animated glitter.
 const rank=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
 for(let i=0;i<380;i++)for(let j=0;j<16;j++){
  const u=(i+.5)/380,k=-.95+1.9*(j+.5)/16,p=spiralPoint(u,k);
  const light=.16+.31*Math.exp(-(((k+.24)/.52)**2));
  if(rank[(i%4)*4+j%4]/16>light)continue;
  q.fillStyle='rgba(238,194,132,.48)';q.fillRect(p.x,p.y,.0044*p.r,.0044*p.r);
 }
 q.restore();
 line(-.995,'#d9b583',.005);line(.995,'#a77a50',.005);
 line(-.86,'rgba(246,216,166,.55)',.0028);line(.86,'rgba(211,165,111,.40)',.0028);
 // A recurring profile head along the coil. It is part of the same plate
 // as the body, and its neck follows the spiral into the next scale.
 const m=spiralPoint(.78);q.save();q.translate(m.x,m.y);q.rotate(m.angle);q.scale(m.r*.13,m.r*.13);
 function head(){q.beginPath();q.moveTo(-1.22,-.76);q.bezierCurveTo(-.62,-1.03,.24,-1.05,.82,-.75);q.bezierCurveTo(1.35,-.49,1.92,-.31,2.17,-.06);q.quadraticCurveTo(2.28,.09,1.96,.18);q.lineTo(1.39,.20);q.quadraticCurveTo(1.73,.43,2.05,.39);q.quadraticCurveTo(2.13,.56,1.83,.66);q.bezierCurveTo(.9,.98,-.29,.94,-1.22,.72);q.closePath();}
 head();q.fillStyle='#3b281b';q.fill();q.strokeStyle='#e5c79b';q.lineWidth=.035;q.stroke();q.save();head();q.clip();
 for(let j=0;j<29;j++){let y=-.94+j*.067;q.beginPath();q.moveTo(-1.28,y);q.bezierCurveTo(-.25,y+.17,.65,y-.09,2.2,y+.1);q.strokeStyle='rgba(226,190,140,'+(.12+.18*Math.exp(-(((y+.25)/.55)**2)))+')';q.lineWidth=.013;q.stroke();}
 for(let j=0;j<7;j++){let x=-1.10+j*.30;q.beginPath();q.moveTo(x,-.9);q.quadraticCurveTo(x+.23,0,x-.07,.90);q.strokeStyle='rgba(229,192,140,.35)';q.lineWidth=.016;q.stroke();}q.restore();
 q.beginPath();q.ellipse(.85,-.33,.26,.19,-.13,0,TAU);q.fillStyle='#21150e';q.fill();q.strokeStyle='#edcf9f';q.lineWidth=.037;q.stroke();
 q.beginPath();q.ellipse(.88,-.33,.105,.139,0,0,TAU);q.fillStyle='#caa06b';q.fill();q.beginPath();q.ellipse(.9,-.33,.033,.103,0,0,TAU);q.fillStyle='#291a10';q.fill();q.fillStyle='#f5deb6';q.fillRect(.82,-.39,.038,.038);
 q.beginPath();q.ellipse(1.91,-.11,.065,.038,-.3,0,TAU);q.fillStyle='#1c140d';q.fill();
 q.beginPath();q.moveTo(.95,.30);q.quadraticCurveTo(1.55,.31,2.14,.16);q.strokeStyle='#d8b17e';q.lineWidth=.024;q.stroke();q.restore();
 return c;
}
function scaleBands(n,visit,value=n.scaleValue){
 const phase=mod(value,1),base=Math.min(W,H)*.48,extent=Math.hypot(W,H)/2;
 for(let b=-10;b<=6;b++){
  const e=b+phase,r=base*Math.pow(L,e),a=-.48+e*TURN;
  const alpha=smooth((r*L-2)/7);
  if(alpha<.001||r>extent*1.55)continue;
  visit({r,a,alpha,id:b-Math.floor(value)});
 }
}
function scaleSprites(n,t,visit,value=n.scaleValue){
 const cx=W*.5,cy=H*.49;let figs=0;
 function emit(x,y,s,a,ink,phase,alpha,key){
  alpha*=smooth((s-1.1)/2.1);
  if(alpha<.002||x+s<0||x-s>W||y+s<0||y-s>H)return;
  visit({x,y,s,angle:a,ink,alpha,frame:Math.floor(mod(t*.65+phase,1)*16),key});
 }
 function figure(x,y,s,a,ink,phase,depth,alpha,key){
  if(s<1.1||x+s*.59<0||x-s*.59>W||y+s*.59<0||y-s*.59>H)return;
  const detail=depth>=3?0:smooth((s-58)/72);
  if(detail<1)emit(x,y,s,a,ink,phase,alpha*(1-detail),key+'/body');
  if(detail<=0)return;figs++;
  const co=Math.cos(a),si=Math.sin(a);
  for(let i=0;i<scalePoints.length;i++){
   const p=scalePoints[i],px=p.x*s,py=p.y*s,xx=x+co*px-si*py,yy=y+si*px+co*py,ss=s*.047*p.weight;
   const aa=a+p.a+.10*Math.sin(t*.55+i*.72),color=hash(i,19)>.88?'copper':ink;
   if(ss>58&&depth<3)figure(xx,yy,ss,aa,color,hash(i,19),depth+1,alpha*detail,key+'/'+i);
   else emit(xx,yy,ss,aa,color,hash(i,19),alpha*detail,key+'/'+i+'/body');
  }
 }
 scaleBands(n,({r,a,alpha,id})=>{
  const co=Math.cos(a),si=Math.sin(a);
  // Three staggered rows fit the engraved body, and larger scales are
  // themselves made from smaller swimmers. No unrelated floating icons.
  for(let i=0;i<76;i++)for(let j=0;j<3;j++){
   const u=(i+.5+(j%2)*.36)/76;
   const gap=Math.abs(u-.78);if(gap<.045&&j!==2)continue;
   // Every tenth scale is a full-width turtle, like a larger shell in a
   // repeating print. Reserve its neighbors to avoid layered icon clutter.
   const motif=mod(i,10),large=motif===5&&gap>.055;
   if(gap>.055&&(motif===4||motif===6||large&&j!==1))continue;
   const p=spiralPoint(u,(j-1)*.58),x=cx+r*(p.x*co-p.y*si),y=cy+r*(p.x*si+p.y*co);
   const size=r*p.r*(large?.225:j===1?.112:.087);
   const ink=j===2?'copper':'ivory',angle=p.angle+a+.11*Math.sin(t*.6+i*.37+j);
   figure(x,y,size,angle,ink,hash(i,j+17),0,alpha*(j===1?.96:.78),'r:'+id+':'+i+':'+j);
  }
 },value);
 return figs;
}
function paintScale(q,n,t,skip=null,value=n.scaleValue){
 const cx=W*.5,cy=H*.49;let count=0;
 // Ink plate and turtles use exactly the same spiral coordinates.
 scaleBands(n,({r,a,alpha})=>{
  q.save();q.translate(cx,cy);q.rotate(a);q.globalAlpha=alpha;
  const size=spiralPlate.width*r/228;
  q.drawImage(spiralPlate,-size/2,-size/2,size,size);q.restore();
 },value);
 const figs=scaleSprites(n,t,a=>{
  if(a.key===skip)return;
  q.save();q.translate(a.x,a.y);q.rotate(a.angle);q.globalAlpha=a.alpha;
  q.drawImage(images[a.ink],a.frame*128,0,128,128,-a.s/2,-a.s/2,a.s,a.s);q.restore();count++;
 },value);
 scaleDraws=count;scaleFigures=figs;
}
function chooseScaleKey(n,x,y,t){
 let best=null,d=Infinity;
 scaleSprites(n,t,a=>{
  if(a.alpha<.30||a.s<6||a.s>150||a.x<a.s*.5||a.y<a.s*.5||a.x>W-a.s*.5||a.y>H-a.s*.5)return;
  const v=Math.hypot(x-a.x,y-a.y);if(v<d){d=v;best=a.key;}
 });
 if(best===null)scaleSprites(n,t,a=>{if(a.alpha>.1&&a.s>3&&a.x>0&&a.x<W&&a.y>0&&a.y<H){const v=Math.hypot(x-a.x,y-a.y);if(v<d){d=v;best=a.key;}}});
 return best;
}
function scalePose(n,key,t){let result=null;scaleSprites(n,t,a=>{if(a.key===key)result=a;});return result;}

function portalPose(n,key,t){
 if(n.kind==='scale'){const a=scalePose(n,key,t);if(!a)return null;return {x:a.x,y:a.y,r:a.s*.165,angle:a.angle,kind:'turtle',sprite:a};}
 if(String(key).startsWith('s'))return snakePiece(n,Number(String(key).slice(1)));
 if(key==='center')return {x:W*.5,y:H*.49,r:Math.min(W,H)*(n.kind==='snake'?.293:.185),angle:0,kind:n.kind};
 let i=Math.max(0,Math.min(n.points.length+n.free.length-1,Number(key)||0)),a=pose(n,i,t);return {x:a.x,y:a.y,r:Math.max(1.3,a.s*.165),angle:a.angle,kind:'turtle'};
}
function chooseKey(n,x,y,t){
 if(n.kind==='scale')return chooseScaleKey(n,x,y,t);
 if(n.kind==='macro'||n.kind==='snake')return 'center';
 let min=Infinity,idx=0;for(let i=0;i<n.points.length+n.free.length;i++){let a=pose(n,i,t);if(a.x<a.s*.5||a.y<a.s*.5||a.x>W-a.s*.5||a.y>H-a.s*.5)continue;let d=Math.hypot(a.x-x,a.y-y);if(d<min){min=d;idx=i;}}return String(idx);
}
function portalScale(r){return 2*r*.965/Math.hypot(W,H);}
function disk(q,im,r,desert=false){
 q.save();q.beginPath();q.arc(0,0,r,0,TAU);q.clip();
 const g=q.createRadialGradient(-r*.28,-r*.25,0,0,0,r*1.3);g.addColorStop(0,desert?'#976437':'#66452c');g.addColorStop(1,desert?'#55391e':'#332319');q.fillStyle=g;q.fillRect(-r,-r,2*r,2*r);
 if(im){
  const s=portalScale(r),w=W*s,h=H*s,margin=im.margin;
  if(margin)for(let j=-Math.ceil(r/h);j<=Math.ceil(r/h);j++)for(let i=-Math.ceil(r/w);i<=Math.ceil(r/w);i++){
   if(i===0&&j===0)continue;q.save();q.translate(i*w,j*h);q.scale(i%2?-1:1,j%2?-1:1);q.drawImage(margin,-w/2,-h/2,w,h);q.restore();
  }
  q.drawImage(im,-w/2,-h/2,w,h);
 }
 q.restore();
}

// One anatomical drawing from the original 128px swimming atlas, at every
// scale. The child occupies only the *inner scutes* of that same shell.
// Coordinates are in the original turtle's image space (head to the right).
// The original little swimmer is the reference drawing. No replacement body
// is ever drawn ON TOP of it. At high magnification one cohesive engraved
// version replaces the raster image; every child lives inside its inner shell.
function turtleShellCenter(b){
 const offset=-4*b.s/128,c=Math.cos(b.angle),d=Math.sin(b.angle);
 return {x:b.x+c*offset,y:b.y+d*offset};
}
function drawTurtleBase(q,b,alpha=1){
 const im=images[b.ink||'ivory'];if(!im||alpha<=0)return;
 q.save();q.translate(b.x,b.y);q.rotate(b.angle);q.globalAlpha=(b.alpha??1)*alpha;
 q.drawImage(im,mod(b.frame||0,16)*128,0,128,128,-b.s/2,-b.s/2,b.s,b.s);q.restore();
}
function shellWorld(q,b,worldImage,r,alpha){
 if(!worldImage||alpha<.001)return;
 const c=turtleShellCenter(b),unit=portalScale(r),w=W*unit,h=H*unit;
 q.save();q.globalAlpha=alpha*(b.alpha??1);
 // The portal follows the INNER shell, not an unrelated circular disc.
 q.translate(b.x,b.y);q.rotate(b.angle);q.beginPath();
 q.ellipse(-4*b.s/128,0,b.s*.215,b.s*.19,0,0,TAU);q.clip();
 q.rotate(-b.angle);q.translate(-b.x,-b.y);
 const margin=worldImage.margin;
 q.fillStyle='#3c2a1c';q.fillRect(c.x-b.s*.28,c.y-b.s*.28,b.s*.56,b.s*.56);
 if(margin){
  const cols=Math.min(5,Math.ceil(b.s*.27/Math.max(w,1))),rows=Math.min(5,Math.ceil(b.s*.27/Math.max(h,1)));
  for(let j=-rows;j<=rows;j++)for(let i=-cols;i<=cols;i++){
   if(i===0&&j===0)continue;
   q.save();q.translate(c.x+i*w,c.y+j*h);q.scale(i%2?-1:1,j%2?-1:1);
   q.drawImage(margin,-w/2,-h/2,w,h);q.restore();
  }
 }
 q.drawImage(worldImage,c.x-w/2,c.y-h/2,w,h);q.restore();
}
// All strokes have controlled physical width. Unlike the old renderer, a
// 700px turtle does not produce 25px outlines or duplicate limbs.
function drawEngravedTurtle(q,b,screen,childImage=null,portalAlpha=0,portalRadius=0){
 const ink=b.ink==='copper'?'#d99e70':'#ead0a5',bright=b.ink==='copper'?'#ecb781':'#f2dfbb';
 const dark='#37271c',shade='#553b2a',line=px=>128*px/Math.max(screen,1);
 q.save();q.translate(b.x,b.y);q.rotate(b.angle);q.scale(b.s/128,b.s/128);
 q.globalAlpha=b.alpha??1;q.lineJoin='round';q.lineCap='round';
 const fin=(back,up)=>{
  const k=up?-1:1,anchor=back?-25:24;
  q.beginPath();
  if(back){
   q.moveTo(anchor,16*k);
   q.bezierCurveTo(-31,22*k,-42,37*k,-50,39*k);
   q.quadraticCurveTo(-57,37*k,-52,30*k);
   q.bezierCurveTo(-48,24*k,-42,13*k,-32,14*k);
  }else{
   q.moveTo(anchor,14*k);
   q.bezierCurveTo(20,20*k,25,32*k,28,39*k);
   q.quadraticCurveTo(27,47*k,19,42*k);
   q.bezierCurveTo(12,35*k,7,22*k,12,16*k);
  }
  q.closePath();q.fillStyle=dark;q.fill();q.strokeStyle=ink;q.lineWidth=line(2.0);q.stroke();
  q.strokeStyle='rgba(211,168,114,.54)';q.lineWidth=line(.8);q.beginPath();
  if(back){q.moveTo(-32,19*k);q.quadraticCurveTo(-40,28*k,-48,35*k);}
  else{q.moveTo(19,19*k);q.quadraticCurveTo(20,29*k,24,38*k);}
  q.stroke();
 };
 fin(true,true);fin(true,false);fin(false,true);fin(false,false);
 q.beginPath();q.moveTo(-35,-4);q.lineTo(-53,0);q.lineTo(-35,4);q.closePath();
 q.fillStyle=dark;q.fill();q.strokeStyle=ink;q.lineWidth=line(1.5);q.stroke();
 // A single dark shell connects the four fins.
 q.beginPath();q.ellipse(-4,0,38,31,0,0,TAU);
 q.fillStyle=dark;q.fill();q.strokeStyle=ink;q.lineWidth=line(2.6);q.stroke();
 q.restore();
 if(portalAlpha>.001&&portalRadius>0)shellWorld(q,b,childImage,portalRadius,portalAlpha);
 q.save();q.translate(b.x,b.y);q.rotate(b.angle);q.scale(b.s/128,b.s/128);
 q.globalAlpha=b.alpha??1;q.lineJoin='round';q.lineCap='round';
 // Hairline scutes are transparent over the live ocean. The shell remains a
 // shell without placing a huge ivory hexagon on top of a tiny child picture.
 q.strokeStyle=bright;q.lineWidth=line(1.35);
 q.beginPath();q.ellipse(-4,0,32,26,0,0,TAU);q.stroke();
 q.strokeStyle='rgba(235,196,141,.44)';q.lineWidth=line(.85);
 q.beginPath();
 q.moveTo(-26,-13);q.lineTo(-15,-22);q.lineTo(7,-22);q.lineTo(18,-12);
 q.moveTo(-26,13);q.lineTo(-15,22);q.lineTo(7,22);q.lineTo(18,12);
 q.moveTo(-26,-13);q.lineTo(-19,0);q.lineTo(-26,13);
 q.moveTo(18,-12);q.lineTo(24,0);q.lineTo(18,12);
 q.moveTo(-15,-22);q.lineTo(-10,-10);q.lineTo(5,-10);q.lineTo(7,-22);
 q.moveTo(-15,22);q.lineTo(-10,10);q.lineTo(5,10);q.lineTo(7,22);
 q.moveTo(-10,-10);q.lineTo(-16,0);q.lineTo(-10,10);q.lineTo(5,10);q.lineTo(13,0);q.lineTo(5,-10);q.closePath();q.stroke();
 // Slight engraved line direction and pinpricks appear only up close.
 const stipple=smooth((screen-160)/320);
 if(stipple>.01){
  q.globalAlpha=(b.alpha??1)*stipple*.28;
  q.strokeStyle=bright;q.lineWidth=line(.6);
  for(let i=0;i<35;i++){
   const xx=-27+i*1.4,edge=Math.sqrt(Math.max(0,1-((xx+4)/30)**2)),y=22*edge;
   q.beginPath();q.moveTo(xx,-y*.91);q.lineTo(xx+1.35,-y*.75);
   q.moveTo(xx,y*.91);q.lineTo(xx+1.35,y*.75);q.stroke();
  }
  q.globalAlpha=b.alpha??1;
 }
 // The head remains small and attached, as in the original swimming sprite.
 q.beginPath();q.ellipse(43,0,11,11.5,0,0,TAU);q.fillStyle=dark;q.fill();
 q.strokeStyle=ink;q.lineWidth=line(2.1);q.stroke();
 q.beginPath();q.arc(49,-2,1.7,0,TAU);q.fillStyle=bright;q.fill();
 q.beginPath();q.arc(49,-2,.72,0,TAU);q.fillStyle=dark;q.fill();
 q.restore();
}
function renderTurtle(q,b,cameraScale=1,childImage=null,portalAlpha=0,portalRadius=0){
 const screen=b.s*cameraScale;
 const engraving=smooth((screen-88)/145);
 // The sprite and engraving are ALTERNATIVES, never overlapping at full
 // strength. The body and shell use identical coordinates in both regimes.
 if(engraving<.999)drawTurtleBase(q,b,1-engraving);
 if(engraving>.001){
  q.save();q.globalAlpha=(q.globalAlpha??1)*engraving;
  drawEngravedTurtle(q,b,screen,childImage,portalAlpha,portalRadius);
  q.restore();
 }else if(portalAlpha>.001&&childImage){
  shellWorld(q,b,childImage,portalRadius,portalAlpha);
 }
}
function largeTurtle(q,p,im,desert=false,detail=true){
 const s=p.r/.165,theta=p.angle||0;
 const b={x:p.x+Math.cos(theta)*s*.03125,y:p.y+Math.sin(theta)*s*.03125,s,
  angle:theta,frame:Math.floor(mod(clock*.64,1)*16),ink:'ivory',alpha:1};
 renderTurtle(q,b,1,im,1,p.r);
}
function proofFor(n,key){
 const attached=n.children.get(String(key));if(attached?.thumb)return attached.thumb;
 const t=attached||template(n.depth+1,slotFor(key)),id=t.kind+'|'+t.form+'|'+t.desert+'|'+W+'x'+H;
 if(proofs.has(id))return proofs.get(id);
 // A reduced proof of the same formation and palette, not a replacement icon.
 const model=attached||newWorld(n.depth+1,t.seed,'formation',t.form,t.desert);prepare(model);
 const c=surface(160,160*H/W),q=c.getContext('2d');q.scale(c.width/W,c.height/H);
 const g=q.createRadialGradient(W*.45,H*.4,0,W*.5,H*.5,Math.hypot(W,H)*.7);
 g.addColorStop(0,t.desert?'#a46d3a':'#725039');g.addColorStop(1,t.desert?'#51341e':'#302219');q.fillStyle=g;q.fillRect(0,0,W,H);
 for(let i=0;i<model.points.length;i++){let a=model.points[i];q.fillStyle='#e4c18e';q.beginPath();q.arc(a.x,a.y,model.size*.39,0,TAU);q.fill();}
 proofs.set(id,c);return c;
}
function drawTurtle(q,n,i,t){
 const a=pose(n,i,t);if(!a)return;const im=images[a.ink];if(!im)return;
 q.save();q.translate(a.x,a.y);q.rotate(a.angle);q.globalAlpha=a.alpha;
 q.drawImage(im,a.frame*128,0,128,128,-a.s/2,-a.s/2,a.s,a.s);q.restore();
}
// An original engraved ouroboros, drawn once as a textured copper plate.
// Intaglio ouroboros, with tapered body, curvature-following hatch,
// overlapping scales and a profile head biting the narrow end of its tail.
const snakeGeometry={
 from:-Math.PI/2+.115,to:-Math.PI/2+TAU-.245,
 center(a){const r=316+7*Math.sin(2*a+.3)+3*Math.sin(3*a-.8);return [450+Math.cos(a)*r,450+Math.sin(a)*r];},
 width(a){const p=clamp((a-this.from)/(this.to-this.from),0,1);return 5+43*smooth(p/.23)+5*Math.sin(p*Math.PI)+4*smooth((p-.82)/.18);},
 edge(a,k){const [x,y]=this.center(a),w=this.width(a)*k;return [x+Math.cos(a)*w,y+Math.sin(a)*w];}
};
function makeSnake(){
 const c=surface(1350,1350),q=c.getContext('2d'),g=snakeGeometry,{from,to}=g;q.scale(1.5,1.5);
 const path=()=>{q.beginPath();for(let i=0;i<=480;i++){let p=g.edge(lerp(from,to,i/480),1);i?q.lineTo(...p):q.moveTo(...p);}for(let i=480;i>=0;i--)q.lineTo(...g.edge(lerp(from,to,i/480),-1));q.closePath();};
 const line=(pts,color,width)=>{if(!pts.length)return;q.beginPath();q.moveTo(...pts[0]);for(let p of pts.slice(1))q.lineTo(...p);q.strokeStyle=color;q.lineWidth=width;q.stroke();};
 q.save();path();q.fillStyle='#302318';q.fill();q.strokeStyle='#e3c59a';q.lineWidth=1.8;q.stroke();q.clip();
 for(let j=0;j<39;j++){
  const k=-.96+j*1.92/38,pts=[];for(let i=0;i<=480;i++)pts.push(g.edge(lerp(from,to,i/480),k+.009*Math.sin(i*.17+j*.69)));
  const light=Math.exp(-(((k+.22)/.54)**2));line(pts,'rgba(231,197,148,'+(.10+.34*light)+')',.55+.31*light);
 }
 for(let i=0;i<148;i++){
  const a=lerp(from+.02,to-.012,i/147),w=g.width(a);if(w<11)continue;
  const rows=w>38?6:w>24?4:2;
  for(let j=0;j<rows;j++){
   const b=a+(j%2)*.020,[x,y]=g.center(b),nx=Math.cos(b),ny=Math.sin(b),tx=-ny,ty=nx,k=(j+.5)/rows*1.70-.85;
   const off=k*w,xx=x+nx*off,yy=y+ny*off,L=10.4,h=w*.83/rows,light=Math.exp(-(((k+.20)/.63)**2));
   const P=(u,v)=>[xx+tx*u+nx*v,yy+ty*u+ny*v];
   q.beginPath();q.moveTo(...P(-L,0));q.quadraticCurveTo(...P(-L*.45,-h),...P(1,-h));q.quadraticCurveTo(...P(L*.50,-h*.8),...P(L,0));q.quadraticCurveTo(...P(L*.50,h*.8),...P(1,h));q.quadraticCurveTo(...P(-L*.45,h),...P(-L,0));q.closePath();
   q.fillStyle='rgba(42,28,17,'+(.23+.22*(1-light))+')';q.fill();q.strokeStyle='rgba(228,193,143,'+(.25+.48*light)+')';q.lineWidth=.68;q.stroke();
   for(let z=-2;z<=2;z++){let v=z*h*.24;line([P(-L*.68,v*.65),P(-L*.20,v),P(L*.42,v*.83)],'rgba(233,205,161,'+(.12+.25*light)+')',.44);}
  }
 }
 for(let i=0;i<5500;i++){let a=lerp(from,to,rng(i,31)),k=(rng(i,37)-.5)*1.93,p=g.edge(a,k),light=Math.exp(-(((k+.20)/.55)**2));if(rng(i,45)>.55-light*.24){q.fillStyle='rgba(239,206,154,'+(.05+.24*light*rng(i,51))+')';q.fillRect(p[0],p[1],.8,1);}}
 q.restore();
 for(const [k,col,lw] of [[-.98,'#ead4af',1.35],[.98,'#b68c60',1.55],[-.88,'rgba(230,200,154,.61)',.8],[.88,'rgba(231,199,149,.4)',.9]]){let pts=[];for(let i=0;i<=480;i++)pts.push(g.edge(lerp(from,to,i/480),k));line(pts,col,lw);}
 // Small turtle motifs are engraved into the scale field, not placed over its outline.
 for(let i=0;i<164;i++){
  const a=lerp(from+.28,to-.10,Math.floor(i/2)/81),k=i%2?.33:-.33,[x,y]=g.edge(a,k);
  const size=Math.min(16,g.width(a)*.40);q.save();q.translate(x,y);q.rotate(a+Math.PI/2);q.globalAlpha=.27;
  q.drawImage(images.copper,0,0,128,128,-size/2,-size/2,size,size);q.restore();
 }
 const [hx,hy]=g.center(to),[tx,ty]=g.center(from);q.save();q.translate(hx,hy);q.rotate(Math.atan2(ty-hy,tx-hx)-.065);
 function head(){q.beginPath();q.moveTo(-48,-38);q.bezierCurveTo(-15,-47,18,-45,43,-33);q.bezierCurveTo(69,-29,91,-16,118,-7);q.quadraticCurveTo(123,-1,112,3);q.lineTo(74,5);q.quadraticCurveTo(94,16,116,13);q.quadraticCurveTo(121,21,111,27);q.bezierCurveTo(81,36,50,38,20,40);q.bezierCurveTo(-5,43,-32,45,-49,32);q.closePath();}
 head();q.fillStyle='#33251a';q.fill();q.strokeStyle='#ead3ab';q.lineWidth=1.9;q.stroke();q.save();head();q.clip();
 for(let i=0;i<44;i++){let y=-43+i*2;let pts=[];for(let j=0;j<=35;j++){let x=-55+j*5.2;pts.push([x,y+3*Math.sin(x*.048+i*.15)+2*Math.exp(-(((x-23)/40)**2))*Math.sin(i*.1)]);}line(pts,'rgba(232,201,154,'+(.12+.26*Math.exp(-(((y+14)/25)**2)))+')',.65);}
 for(let i=0;i<7;i++)for(let j=0;j<3;j++){let x=-34+i*14,y=-28+j*22+(i%2)*4;q.beginPath();q.moveTo(x-7,y);q.quadraticCurveTo(x,y-8,x+8,y);q.quadraticCurveTo(x,y+9,x-7,y);q.strokeStyle='rgba(234,200,154,.49)';q.lineWidth=.9;q.stroke();}q.restore();
 q.beginPath();q.ellipse(39,-18,13,10,-.12,0,TAU);q.fillStyle='#1b140e';q.fill();q.strokeStyle='#ecd1a2';q.lineWidth=1.7;q.stroke();
 q.beginPath();q.ellipse(41,-18,6.2,7.3,0,0,TAU);q.fillStyle='#c99b60';q.fill();q.beginPath();q.ellipse(42,-18,1.8,5.7,0,0,TAU);q.fillStyle='#21170f';q.fill();q.fillStyle='#f4dfb8';q.fillRect(37,-22,2,2);
 line([[20,-29],[33,-33],[51,-29],[61,-23]],'#e7c59a',1.15);
 q.beginPath();q.ellipse(92,-8,3.7,2,-.22,0,TAU);q.fillStyle='#17110c';q.fill();q.strokeStyle='#d3ac7b';q.lineWidth=.7;q.stroke();
 q.beginPath();q.moveTo(51,9);q.quadraticCurveTo(81,9,111,4);q.strokeStyle='#eed2a6';q.lineWidth=1.05;q.stroke();q.beginPath();q.moveTo(113,3);q.quadraticCurveTo(95,4,76,7);q.quadraticCurveTo(94,10,115,12);q.strokeStyle='#be9566';q.lineWidth=1.2;q.stroke();q.restore();return c;
}
let snakeArt=null;
function snakePiece(n,i){
 const p={x:W*.5,y:H*.49,r:Math.min(W,H)*.293},g=snakeGeometry,s=p.r/251;
 const a=lerp(g.from+.28,g.to-.10,Math.floor(i/2)/81),k=i%2?.33:-.33,[x,y]=g.edge(a,k);
 return {x:p.x+(x-450)*s,y:p.y+(y-450)*s,r:Math.max(1,Math.min(8,g.width(a)*.20)*s),angle:a+Math.PI,kind:'turtle'};
}
function drawSnake(q,p,im,n,skip=null){
 if(!snakeArt)return;q.save();q.translate(p.x,p.y);disk(q,im,p.r,n.desert);
 let s=p.r/251;q.drawImage(snakeArt,-450*s,-450*s,900*s,900*s);q.restore();
}
// Shared scene renderer. The same objects and clock are used in the main
// view and in every portal, so the child is already alive before we arrive.
function render(n,t,target,withPreview=true,skip=null,override=null){
 prepare(n);const q=target.getContext('2d');q.setTransform(target.width/W,0,0,target.height/H,0,0);
 paintWater(q,n,t);
 if(target.captureMargin){
  if(!target.margin||target.margin.width!==target.width||target.margin.height!==target.height)target.margin=surface(target.width,target.height);
  target.margin.getContext('2d').drawImage(target,0,0);
 }
 // The water has already been drawn. Share object drawing with camera render.
 paintObjects(q,n,t,withPreview?2:0,skip,override);
}
function paintObjects(q,n,t,previewDepth,skip=null,override=null){
 paintScenery(q,n,t);
 if(n.kind==='scale'){paintScale(q,n,t,skip);return;}
 for(let i=n.points.length;i<n.points.length+n.free.length;i++)if(String(i)!==skip)drawTurtle(q,n,i,t);
 if(n.kind==='formation'){
  for(let i=0;i<n.points.length;i++)if(String(i)!==skip)drawTurtle(q,n,i,t);
 }else if(skip!=='center'){
  const p=portalPose(n,'center',t),child=childOf(n,'center'),im=override||(previewDepth>0?livePreview(child,t,previewDepth-1):child.thumb)||proofFor(n,'center');
  if(n.kind==='snake')drawSnake(q,p,im,n);else largeTurtle(q,p,im,child.desert);
 }
}
function livePreview(child,t,depth=1,full=false){
 const width=full?canvas.width:Math.min(768,canvas.width),height=full?canvas.height:Math.max(1,Math.round(width*H/W));
 let c=full?child.full:child.live;
 if(!c||c.width!==width||c.height!==height){c=surface(width,height);c.captureMargin=true;if(full)child.full=c;else child.live=c;}
 if(c.time!==t||c.depth!==depth||c.scaleValue!==child.scaleValue){
  const q=c.getContext('2d');q.setTransform(c.width/W,0,0,c.height/H,0,0);
  prepare(child);paintWater(q,child,t);
  if(!c.margin)c.margin=surface(c.width,c.height);c.margin.getContext('2d').drawImage(c,0,0);
  paintObjects(q,child,t,depth);c.time=t;c.depth=depth;c.scaleValue=child.scaleValue;
 }
 return c;
}
function shot(n,t,preview=true,skip=null){let c=surface(canvas.width,canvas.height);c.captureMargin=true;render(n,t,c,preview,skip);return c;}
function preparePreview(n){if(n.kind==='formation'||n.kind==='scale')return;const child=childOf(n,'center');if(!child.thumb)setThumb(child,shot(child,clock,false));}
function enter(n){world=n;scaleMove=null;prepare(n);depthMin=Math.min(depthMin,n.depth);depthMax=Math.max(depthMax,n.depth);depthEl.textContent=(n.depth>0?'+':'')+n.depth;formEl.textContent=n.kind==='snake'?'ouroboros':n.kind==='macro'?'turtle':n.form;document.querySelector('#medium').textContent=n.desert?'desert':'ocean';hover=null;setStatus('');}
function transitionPortal(parent,key,t){
 const p=portalPose(parent,key,t);
 if(key==='center')return p;
 const sprite=parent.kind==='scale'?p?.sprite:pose(parent,Number(key),t);
 if(!sprite)return null;
 return {...p,x:sprite.x-Math.cos(sprite.angle)*sprite.s*.032,y:sprite.y-Math.sin(sprite.angle)*sprite.s*.032,r:sprite.s*.165,sprite};
}
function paintPortal(a,q,p,scale,childImage){
 if(!p.sprite){
  if(p.kind==='snake')drawSnake(q,p,childImage,a.parent);
  else largeTurtle(q,p,childImage,a.child.desert,true);
  return;
 }
 const b=p.sprite,screen=b.s*scale;
 const alpha=smooth((screen-b.s)/Math.max(70,155-b.s));
 renderTurtle(q,b,scale,childImage,alpha,p.r);
}
function begin(parent,child,key,direction){
 if(transition||!ready||key===null)return;
 prepare(parent);prepare(child);scaleMove=null;parent.scaleTarget=parent.scaleValue;child.scaleTarget=child.scaleValue;
 if(motion.matches){enter(direction==='in'?child:parent);updateControls();render(world,clock,canvas,true);return;}
 // Warm the actual child render target before the first animated frame.
 livePreview(child,clock,2,true);
 const initial=transitionPortal(parent,key,clock);if(!initial)return;
 transition={parent,child,key,direction,initial,started:performance.now(),duration:700};
 setStatus('');hover=null;updateControls();stop();drawTransition(transition.started);schedule();
}
function changeScale(delta,dither=false){
 if(world.kind!=='scale'||transition)return;
 const target=world.scaleTarget+delta;
 world.scaleTarget=target;
 if(motion.matches){world.scaleValue=target;scaleMove=null;render(world,clock,canvas,true);return;}
 scaleMove={n:world,from:world.scaleValue,to:target,start:performance.now(),duration:dither?460:340,dither};
 schedule();
}
function goIn(x,y){
 if(!ready||transition)return;
 if(world.kind==='scale'&&x===undefined){changeScale(.83);return;}
 x=x??W*.5;y=y??H*.49;
 const key=chooseKey(world,x,y,clock);if(key===null)return;
 begin(world,childOf(world,key),key,'in');
}
function goOut(){
 if(!ready||transition)return;
 if(world.kind==='scale'){changeScale(-.83);return;}
 const parent=ancestorOf(world);
 begin(parent,world,world.parentKey,'out');
}
function returnThroughShell(){
 if(!world||transition)return;
 const e=world.entry;
 if(e){
  // A return from the spiral restores the exact shell and camera phase.
  if(e.parent.kind==='scale'){
   if(e.parent===world&&!motion.matches){
    const destination=world.scaleValue+mod(e.phase-world.scaleValue+.5,1)-.5;
    const finish=()=>{e.parent.scaleValue=e.parent.scaleTarget=e.phase;begin(e.parent,e.child,e.key,'in');};
    if(Math.abs(destination-world.scaleValue)>.008){world.scaleTarget=destination;scaleMove={n:world,from:world.scaleValue,to:destination,start:performance.now(),duration:310,finish};schedule();return;}
    e.parent.scaleValue=e.parent.scaleTarget=e.phase;
   }else e.parent.scaleValue=e.parent.scaleTarget=e.phase;
  }
  if(e.direction==='in')begin(e.parent,world,e.key,'out');
  else begin(world,e.child,e.key,'in');
 }else if(world.parent)begin(world.parent,world,world.parentKey,'out');
 else goOut();
}
function finishTransition(){
 if(!transition)return;const a=transition;transition=null;const dest=a.direction==='in'?a.child:a.parent;const src=a.direction==='in'?a.parent:a.child;
 if(dest.entry?.parent===a.parent&&dest.entry?.child===a.child){/* keep the previous return address */}else if(src.entry?.parent!==a.parent||src.entry?.child!==a.child){dest.entry={parent:a.parent,child:a.child,key:a.key,direction:a.direction,phase:a.parent.scaleValue};}
 enter(dest);updateControls();render(world,clock,canvas,true);autoAt=performance.now()+6500;
 // Full-size portal targets are temporary, not an unbounded texture cache.
 a.child.full=null;
}
function cameraFor(p,amount){
 const k=smooth(amount),maxScale=1/portalScale(p.r),scale=Math.exp(Math.log(maxScale)*k);
 // Translate in screen-space as a function of scale. The frame never travels
 // beyond the source world, and the last image is precisely the child viewport.
 const blend=(scale-1)/Math.max(.00001,maxScale-1);
 const cx=W*.5+(p.x-W*.5)*blend;
 const cy=H*.5+(p.y-H*.5)*blend;
 return {scale,cx,cy};
}
function drawTransition(now){
 const a=transition;if(!a)return;const elapsed=clamp((now-a.started)/a.duration,0,1);
 if(elapsed>=1){finishTransition();return;}
 // Keep the landing page's quick 700ms pullback rhythm, but apply it to
 // one continuous camera through the real shell instead of swapping images.
 const cameraEase=v=>{if(v<.11)return .025*smooth(v/.11);if(v<.54)return .025+.71*smooth((v-.11)/.43);if(v<.75)return .735+.185*smooth((v-.54)/.21);return .92+.08*smooth((v-.75)/.25);};
 const amount=cameraEase(a.direction==='in'?elapsed:1-elapsed);
 const p=a.initial,cam=cameraFor(p,amount);
 // Render the living child first, then the parent. No screenshot magnification,
 // global crossfade, screen wipe, or animation pause during the move.
 const childImage=livePreview(a.child,clock,2,true);
 ctx.setTransform(D,0,0,D,0,0);ctx.globalAlpha=1;
 if(amount>=.99999){ctx.drawImage(childImage,0,0,W,H);return;}
 ctx.save();ctx.translate(W*.5,H*.5);ctx.scale(cam.scale,cam.scale);ctx.translate(-cam.cx,-cam.cy);
 paintWater(ctx,a.parent,clock);
 paintObjects(ctx,a.parent,clock,1,a.key);
 paintPortal(a,ctx,p,cam.scale,childImage);
 ctx.restore();
}

function updateControls(){zoomIn.disabled=zoomOut.disabled=!ready||!!transition;const isScale=world?.kind==='scale';document.querySelector('#dither-out').disabled=!ready||!!transition||!isScale;document.querySelector('#outer-shell').hidden=!isScale;document.querySelector('#outer-shell').disabled=!ready||!!transition;document.querySelector('#return-shell').disabled=!ready||!!transition||!world?.entry;document.querySelector('#scale-hint').textContent=isScale?'Scroll for infinite zoom · click a scale turtle to enter its shell':'Click a turtle to enter · pull back twice to find the serpent';wander.setAttribute('aria-pressed',String(auto));wander.textContent=auto?'Stop wandering':'Wander';pauseButton.setAttribute('aria-pressed',String(paused));pauseButton.textContent=paused?'Resume':'Pause';}
function drawHover(){if(!hover||transition||world.kind!=='formation')return;const p=pose(world,Number(hover),clock);if(!p)return;ctx.setTransform(D,0,0,D,0,0);ctx.beginPath();ctx.arc(p.x,p.y,p.s*.67,0,TAU);ctx.strokeStyle='rgba(240,202,143,.65)';ctx.lineWidth=1;ctx.stroke();}
function resize(){
 let r=stage.getBoundingClientRect();W=Math.max(1,Math.round(r.width));H=Math.max(1,Math.round(r.height));D=Math.min(1.35,devicePixelRatio||1,1600/W,1000/H);canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);const ratio=Math.min(.5,960/W,540/H);water.width=Math.max(1,Math.round(W*ratio));water.height=Math.max(1,Math.round(H*ratio));
 if(transition)finishTransition();
 proofs.clear();for(const n of thumbs)n.thumb=null;thumbs.length=0;if(world){prepare(world);preparePreview(world);render(world,clock,canvas,true);}
}
function canRun(){return ready&&!hidden&&!document.hidden&&(!paused||!!transition||!!scaleMove)&&(!motion.matches||!!transition||!!scaleMove);}
function schedule(){if(!canRun()||timer)return;timer=setTimeout(tick,transition||scaleMove?16:40);}
function stop(){clearTimeout(timer);timer=0;last=0;}

function paintDitherStep(n,t,m,p){
 // Discrete, ordered print steps affect the serpent ink only. The original
 // water, islands and clouds remain stationary; there is no fullscreen wipe.
 const w=canvas.width,h=canvas.height,gw=Math.ceil(w/4),gh=Math.ceil(h/4);
 if(!inkBuffers||inkBuffers.w!==w||inkBuffers.h!==h){
  const a=surface(w,h),b=surface(w,h),mask=surface(gw,gh);
  inkBuffers={w,h,a,b,mask,pixels:mask.getContext('2d').createImageData(gw,gh)};
 }
 const {a,b,mask,pixels}=inkBuffers,aq=a.getContext('2d'),bq=b.getContext('2d'),mq=mask.getContext('2d');
 const steps=5,step=Math.min(steps-1,Math.floor(p*steps)),f=p*steps-step;
 const v0=lerp(m.from,m.to,step/steps),v1=lerp(m.from,m.to,(step+1)/steps);
 for(let [q,v] of [[aq,v0],[bq,v1]]){q.setTransform(w/W,0,0,h/H,0,0);q.clearRect(0,0,W,H);paintScale(q,n,t,null,v);}
 const ranks=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],data=pixels.data;
 for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)data[(y*gw+x)*4+3]=(ranks[(y%4)*4+x%4]+.5)/16<f?255:0;
 mq.putImageData(pixels,0,0);
 aq.setTransform(1,0,0,1,0,0);bq.setTransform(1,0,0,1,0,0);
 aq.globalCompositeOperation='destination-out';aq.imageSmoothingEnabled=false;aq.drawImage(mask,0,0,w,h);aq.globalCompositeOperation='source-over';
 bq.globalCompositeOperation='destination-in';bq.imageSmoothingEnabled=false;bq.drawImage(mask,0,0,w,h);bq.globalCompositeOperation='source-over';
 ctx.setTransform(D,0,0,D,0,0);paintWater(ctx,n,t);paintScenery(ctx,n,t);ctx.drawImage(a,0,0,W,H);ctx.drawImage(b,0,0,W,H);
}
function advanceScale(now){
 const m=scaleMove;if(!m||m.n!==world){scaleMove=null;return false;}
 const p=clamp((now-m.start)/m.duration,0,1);world.scaleValue=lerp(m.from,m.to,smooth(p));
 if(p>=1){world.scaleValue=m.to;scaleMove=null;if(m.finish){m.finish();return true;}return false;}
 if(m.dither){paintDitherStep(world,clock,m,p);return true;}return false;
}

function tick(){
 timer=0;if(!canRun()){last=0;return;}let now=performance.now(),dt=last?Math.min(.1,(now-last)/1000):.05;last=now;if(!paused)clock+=dt*.9;
 if(transition)drawTransition(now);else{const dithered=scaleMove?advanceScale(now):false;if(!dithered)render(world,clock,canvas,true);drawHover();if(auto&&!paused&&now>=autoAt){const pattern=['out','out','in','in','in','out','in','out'];let dir=pattern[autoStep++%pattern.length];if(world.kind==='scale'){changeScale(.83);autoAt=now+2200;}else if(dir==='out')goOut();else{let a=rng(world.seed,autoStep+700);goIn(W*(.25+.50*a),H*.49);}}}
 frame++;schedule();
}
function point(e){let r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
canvas.addEventListener('click',e=>{if(e.button===0)goIn(...point(e));});
canvas.addEventListener('pointermove',e=>{if(!ready||transition||world.kind!=='formation')return;let [x,y]=point(e),k=chooseKey(world,x,y,clock),a=pose(world,Number(k),clock);hover=Math.hypot(a.x-x,a.y-y)<a.s*1.35?k:null;canvas.style.cursor=hover?'zoom-in':'default';});
canvas.addEventListener('pointerleave',()=>{hover=null;});
stage.addEventListener('wheel',e=>{e.preventDefault();if(!ready||transition||Math.abs(e.deltaY)<1)return;const now=performance.now();if(now-scrollAt<500)return;scrollAt=now;if(world.kind==='scale'){scrollAt=now-500;changeScale(clamp(-e.deltaY*.004,-.8,.8));}else if(e.deltaY>0)goOut();else goIn(...point(e));},{passive:false});
let pinch=null;stage.addEventListener('touchstart',e=>{if(e.touches.length===2){const [a,b]=e.touches;pinch=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);}}, {passive:true});
stage.addEventListener('touchmove',e=>{if(e.touches.length!==2||pinch===null)return;e.preventDefault();const [a,b]=e.touches,d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(Math.abs(d-pinch)>40&&!transition){let r=canvas.getBoundingClientRect();if(world.kind==='scale')changeScale(Math.log(d/pinch)/Math.log(L));else if(d>pinch)goIn((a.clientX+b.clientX)/2-r.left,(a.clientY+b.clientY)/2-r.top);else goOut();pinch=null;}},{passive:false});
stage.addEventListener('touchend',()=>{pinch=null;});
zoomIn.addEventListener('click',()=>goIn());zoomOut.addEventListener('click',goOut);document.querySelector('#dither-out').addEventListener('click',()=>changeScale(-.83,true));document.querySelector('#return-shell').addEventListener('click',returnThroughShell);document.querySelector('#outer-shell').addEventListener('click',()=>{if(!ready||transition||world.kind!=='scale')return;const parent=ancestorOf(world);begin(parent,world,world.parentKey,'out');});
wander.addEventListener('click',()=>{auto=!auto;if(auto){paused=false;autoStep=0;autoAt=performance.now()+150;if(motion.matches){auto=false;setStatus('Automatic travel is off in reduced-motion mode.');}}updateControls();schedule();});
pauseButton.addEventListener('click',()=>{paused=!paused;if(paused)auto=false;updateControls();if(paused&&!transition)stop();else schedule();});
document.querySelector('#reset').addEventListener('click',()=>{transition=null;scaleMove=null;auto=false;paused=false;enter(root);render(world,clock,canvas,true);updateControls();schedule();});
document.querySelector('#fullscreen').addEventListener('click',()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>setStatus('Fullscreen is unavailable in this browser.'));});
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||/INPUT|BUTTON|TEXTAREA|SELECT/.test(e.target.tagName))return;if(['+','=','ArrowUp','Enter'].includes(e.key)){e.preventDefault();goIn();}else if(['-','_','ArrowDown','Backspace'].includes(e.key)){e.preventDefault();goOut();}else if(e.key===' '){e.preventDefault();pauseButton.click();}else if(e.key==='0'){e.preventDefault();document.querySelector('#reset').click();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else{if(transition)transition.started=performance.now();schedule();}});
addEventListener('pagehide',()=>{hidden=true;stop();});addEventListener('pageshow',()=>{hidden=false;schedule();});
motion.addEventListener('change',()=>{if(motion.matches){auto=false;if(transition)finishTransition();stop();updateControls();}else schedule();});
new ResizeObserver(()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(resize,120);}).observe(stage);
window.turtles={get scale(){return world?.scaleValue},outerShell(){if(ready&&!transition&&world.kind==='scale'){const p=ancestorOf(world);begin(p,world,world.parentKey,'out');}},get scaleCount(){return scaleDraws},get recursiveFigures(){return scaleFigures},get scaleMoving(){return !!scaleMove},get scaleConstituents(){return scalePoints.length},setScale(v){if(world?.kind==='scale'){world.scaleValue=world.scaleTarget=v;scaleMove=null;render(world,clock,canvas,true);}},ditherOut:()=>changeScale(-.83,true),returnShell:returnThroughShell,get scenery(){return world?sceneryLayout(world).islands.map(o=>({x:o.x,y:o.y,w:o.w,h:o.h})):[]},get portalLive(){return !!transition&&!!transition.child.full},get depth(){return world?.depth},get form(){return world?.form},get kind(){return world?.kind},get running(){return !!timer},get frames(){return frame},get renderer(){return program?'WebGL wash + Canvas sprites':'Canvas fallback'},get count(){return world?world.points.length+world.free.length:0},get transition(){return !!transition},zoomIn:goIn,zoomOut:goOut};
updateControls();resize();initGL();setStatus('Loading the engraved plates…');
Promise.all(Object.keys(ART_ASSETS).map(load)).then(()=>{buildScenery();makeShellPlate();snakeArt=makeSnake();buildScaleFigure();spiralPlate=makeSpiralPlate();root=rootWorld();enter(root);ready=true;updateControls();render(world,clock,canvas,true);schedule();}).catch(e=>{console.error(e);setStatus('The artwork could not be loaded. Refresh to try again.');});
})();