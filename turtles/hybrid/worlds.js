/* Hybrid: stable, living engraved worlds, nested through their shells. */
(()=>{'use strict';
const canvas=document.querySelector('#world'),stage=document.querySelector('#stage'),ctx=canvas.getContext('2d',{alpha:false});
const motion=matchMedia('(prefers-reduced-motion: reduce)'),TAU=2*Math.PI,mod=(x,n)=>((x%n)+n)%n,lerp=(a,b,p)=>a+(b-a)*p;
const images={},settlements=new Map(),cloudStamps=[],words=['hello','world','again','why','home','time','within','below','above','dream','return','wonder','still','here','us','form'];
const shapes=['spiral','tree','fish','star','eye','moon','wave','flower','turtle'];
const cacheLimit=24,thumbs=[],proofs=new Map(),diskCache=new WeakMap();
let W=1,H=1,D=1,frame=0,last=0,clock=0,timer=0,transition=null,paused=false,hidden=false,auto=false,autoAt=0,autoStep=0,hover=null,ready=false;
let shellPlate=null,smallPlate=null,world=null,root=null,depthMin=0,depthMax=0,scrollAt=0,resizeTimer=0,sequence=1;
const depthEl=document.querySelector('#depth'),formEl=document.querySelector('#form'),status=document.querySelector('#status'),zoomIn=document.querySelector('#zoom-in'),zoomOut=document.querySelector('#zoom-out'),wander=document.querySelector('#wander'),pauseButton=document.querySelector('#pause');
const surface=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;};
const rng=(a,b)=>hash(a|0,b|0);
function setStatus(s){status.textContent=s;}
const forms=['within','turtle','world','spiral','tree','again','fish','home','eye','wave','flower','time','wonder','moon','here'];
function template(depth,slot){let k=mod(depth*3+slot,forms.length);return {form:forms[k],seed:1021+k*7919,desert:mod(depth+slot,5)===2||mod(depth+slot,5)===3};}
function newWorld(depth,seed,kind='formation',form='hello',desert=false){
 return {id:sequence++,depth,seed:seed|0,kind,form,desert,parent:null,parentKey:null,children:new Map(),points:[],free:[],layout:null,thumb:null};
}
function rootWorld(){return newWorld(0,1021,'formation','hello',false);}
function slotFor(key){return key==='center'?0:mod(Number(String(key).replace(/^s/,''))||0,forms.length);}
function childOf(parent,key){
 key=String(key);if(parent.children.has(key))return parent.children.get(key);
 const slot=slotFor(key),a=template(parent.depth+1,slot);
 const n=newWorld(parent.depth+1,(a.seed^Math.imul(parent.seed,31)^Math.imul(slot+1,7919))|0,'formation',a.form,a.desert);
 n.parent=parent;n.parentKey=key;parent.children.set(key,n);return n;
}
function ancestorOf(n){
 if(n.parent)return n.parent;
 const depth=n.depth-1,kind=mod(-depth,4)===1?'macro':mod(-depth,4)===3?'snake':'formation';
 const a=template(depth,0),p=newWorld(depth,a.seed,kind,kind==='formation'?'turtle':kind==='macro'?'turtle':'ouroboros',mod(-depth,4)===2);
 prepare(p);const key=kind==='formation'?String(centerIndex(p)):'center';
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
 const pad=Math.max(45,n.size*2),span=W+2*pad,x=mod(a.u*span+t*(4+a.speed*5)+pad,span)-pad;
 const y=H*(.09+.82*a.v)+Math.sin(t*.12+a.phase)*H*.038;
 return {x,y,angle:.36*Math.cos(t*.10+a.phase)+.16*Math.sin(t*.16+a.phase),s:n.size*a.scale*1.12,frame:Math.floor(mod(t*.64*a.speed+a.phase/TAU,1)*16),ink:a.ink,alpha:a.alpha};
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
function portalPose(n,key,t){
 if(String(key).startsWith('s'))return snakePiece(n,Number(String(key).slice(1)));
 if(key==='center')return {x:W*.5,y:H*.49,r:Math.min(W,H)*(n.kind==='snake'?.293:.275),angle:0,kind:n.kind};
 let i=Math.max(0,Math.min(n.points.length+n.free.length-1,Number(key)||0)),a=pose(n,i,t);return {x:a.x,y:a.y,r:Math.max(3,a.s*329/910),angle:a.angle+Math.PI/2,kind:'turtle'};
}
function chooseKey(n,x,y,t){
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
function largeTurtle(q,p,im,desert=false,detail=true){
 q.save();q.translate(p.x,p.y);
 if(!detail&&im){let c=diskCache.get(im);if(!c){c=surface(96,96);let x=c.getContext('2d');x.translate(48,48);disk(x,im,48,desert);diskCache.set(im,c);}q.drawImage(c,-p.r,-p.r,2*p.r,2*p.r);}else disk(q,im,p.r,desert);
 q.rotate(p.angle||0);let s=p.r/329;q.scale(s,s);q.drawImage(detail?shellPlate:smallPlate,-455,-472,910,904);q.restore();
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
function paintWorld(q,n,t,previewDepth=1,skip=null,override=null){
 prepare(n);
 paintWater(q,n,t);paintScenery(q,n,t);
 for(let i=n.points.length;i<n.points.length+n.free.length;i++)if(String(i)!==skip)drawTurtle(q,n,i,t);
 if(n.kind==='formation'){
  for(let i=0;i<n.points.length;i++)if(String(i)!==skip)drawTurtle(q,n,i,t);
 }else if(skip!=='center'){
  const p=portalPose(n,'center',t),child=childOf(n,'center'),im=override||(previewDepth>0?livePreview(child,t,previewDepth-1):child.thumb)||proofFor(n,'center');
  if(n.kind==='snake')drawSnake(q,p,im,n);else largeTurtle(q,p,im,child.desert);
 }
}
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
 if(c.time!==t||c.depth!==depth){
  const q=c.getContext('2d');q.setTransform(c.width/W,0,0,c.height/H,0,0);
  prepare(child);paintWater(q,child,t);
  if(!c.margin)c.margin=surface(c.width,c.height);c.margin.getContext('2d').drawImage(c,0,0);
  paintObjects(q,child,t,depth);c.time=t;c.depth=depth;
 }
 return c;
}
function shot(n,t,preview=true,skip=null){let c=surface(canvas.width,canvas.height);c.captureMargin=true;render(n,t,c,preview,skip);return c;}
function preparePreview(n){if(n.kind==='formation')return;const child=childOf(n,'center');if(!child.thumb)setThumb(child,shot(child,clock,false));}
function enter(n){world=n;prepare(n);depthMin=Math.min(depthMin,n.depth);depthMax=Math.max(depthMax,n.depth);depthEl.textContent=(n.depth>0?'+':'')+n.depth;formEl.textContent=n.kind==='snake'?'ouroboros':n.kind==='macro'?'turtle':n.form;document.querySelector('#medium').textContent=n.desert?'desert':'ocean';hover=null;setStatus('');}
function transitionPortal(parent,key,t){
 const p=portalPose(parent,key,t);
 if(key==='center')return p;
 const sprite=pose(parent,Number(key),t);
 return {...p,x:sprite.x-Math.cos(sprite.angle)*sprite.s*.055,y:sprite.y-Math.sin(sprite.angle)*sprite.s*.055,r:sprite.s*.245,sprite};
}
function paintPortal(a,q,p,scale,childImage){
 if(!p.sprite){
  if(p.kind==='snake')drawSnake(q,p,childImage,a.parent);
  else largeTurtle(q,p,childImage,a.child.desert,true);
  return;
 }
 const b=p.sprite,im=images[b.ink];
 // Retain the real swimmer. Its flippers and head stay in place, and only
 // the interior of its shell opens up as the camera approaches.
 q.save();q.translate(b.x,b.y);q.rotate(b.angle);q.globalAlpha=b.alpha;
 q.drawImage(im,b.frame*128,0,128,128,-b.s/2,-b.s/2,b.s,b.s);q.restore();
 const screenRadius=p.r*scale;
 const alpha=smooth((screenRadius-p.r)/Math.max(20,46-p.r));
 if(alpha>0){
  q.save();q.translate(p.x,p.y);q.globalAlpha=alpha;
  disk(q,childImage,p.r,a.child.desert);q.restore();
  // A fine shell rim rather than a second competing icon.
  q.save();q.strokeStyle='rgba(230,197,149,'+(alpha*.72)+')';q.lineWidth=Math.min(.5,1.4/scale);
  q.beginPath();q.arc(p.x,p.y,p.r,0,TAU);q.stroke();q.restore();
 }
}
function begin(parent,child,key,direction){
 if(transition||!ready)return;
 prepare(parent);prepare(child);
 if(motion.matches){enter(direction==='in'?child:parent);updateControls();render(world,clock,canvas,true);return;}
 // Warm the actual child render target before the first animated frame.
 livePreview(child,clock,2,true);
 const initial=transitionPortal(parent,key,clock);
 transition={parent,child,key,direction,initial,started:performance.now(),duration:800};
 setStatus('');hover=null;updateControls();stop();drawTransition(transition.started);schedule();
}
function goIn(x=W*.5,y=H*.49){if(!ready||transition)return;const key=chooseKey(world,x,y,clock);begin(world,childOf(world,key),key,'in');}
function goOut(){if(!ready||transition)return;const parent=ancestorOf(world);begin(parent,world,world.parentKey,'out');}
function finishTransition(){
 if(!transition)return;const a=transition;transition=null;enter(a.direction==='in'?a.child:a.parent);updateControls();render(world,clock,canvas,true);autoAt=performance.now()+6500;
 // Full-size portal targets are temporary, not an unbounded texture cache.
 a.child.full=null;
}
function cameraFor(p,amount){
 const k=smooth(amount),maxScale=1/portalScale(p.r),scale=Math.exp(Math.log(maxScale)*k);
 // Translate in screen-space as a function of scale. The frame never travels
 // beyond the source world, and the last image is precisely the child viewport.
 const blend=(scale-1)/(maxScale-1);
 const cx=clamp(W*.5+(p.x-W*.5)*blend,W/(2*scale),W-W/(2*scale));
 const cy=clamp(H*.5+(p.y-H*.5)*blend,H/(2*scale),H-H/(2*scale));
 return {scale,cx,cy};
}
function drawTransition(now){
 const a=transition;if(!a)return;const elapsed=clamp((now-a.started)/a.duration,0,1);
 if(elapsed>=1){finishTransition();return;}
 const amount=a.direction==='in'?elapsed:1-elapsed;
 const p=transitionPortal(a.parent,a.key,clock),cam=cameraFor(p,amount);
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

function updateControls(){zoomIn.disabled=zoomOut.disabled=!ready||!!transition;wander.setAttribute('aria-pressed',String(auto));wander.textContent=auto?'Stop wandering':'Wander';pauseButton.setAttribute('aria-pressed',String(paused));pauseButton.textContent=paused?'Resume':'Pause';}
function drawHover(){if(!hover||transition||world.kind!=='formation')return;const p=pose(world,Number(hover),clock);if(!p)return;ctx.setTransform(D,0,0,D,0,0);ctx.beginPath();ctx.arc(p.x,p.y,p.s*.67,0,TAU);ctx.strokeStyle='rgba(240,202,143,.65)';ctx.lineWidth=1;ctx.stroke();}
function resize(){
 let r=stage.getBoundingClientRect();W=Math.max(1,Math.round(r.width));H=Math.max(1,Math.round(r.height));D=Math.min(1.35,devicePixelRatio||1,1600/W,1000/H);canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);const ratio=Math.min(.5,960/W,540/H);water.width=Math.max(1,Math.round(W*ratio));water.height=Math.max(1,Math.round(H*ratio));
 if(transition)finishTransition();
 proofs.clear();for(const n of thumbs)n.thumb=null;thumbs.length=0;if(world){prepare(world);preparePreview(world);render(world,clock,canvas,true);}
}
function canRun(){return ready&&!hidden&&!document.hidden&&(!paused||!!transition)&&(!motion.matches||!!transition);}
function schedule(){if(!canRun()||timer)return;timer=setTimeout(tick,transition?16:40);}
function stop(){clearTimeout(timer);timer=0;last=0;}
function tick(){
 timer=0;if(!canRun()){last=0;return;}let now=performance.now(),dt=last?Math.min(.1,(now-last)/1000):.05;last=now;if(!paused)clock+=dt*.9;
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
window.turtles={get scenery(){return world?sceneryLayout(world).islands.map(o=>({x:o.x,y:o.y,w:o.w,h:o.h})):[]},get portalLive(){return !!transition&&!!transition.child.full},get depth(){return world?.depth},get form(){return world?.form},get kind(){return world?.kind},get running(){return !!timer},get frames(){return frame},get renderer(){return program?'WebGL wash + Canvas sprites':'Canvas fallback'},get count(){return world?world.points.length+world.free.length:0},get transition(){return !!transition},zoomIn:goIn,zoomOut:goOut};
updateControls();resize();initGL();setStatus('Loading the engraved plates…');
Promise.all(Object.keys(ART_ASSETS).map(load)).then(()=>{buildScenery();makeShellPlate();snakeArt=makeSnake();root=rootWorld();enter(root);ready=true;updateControls();render(world,clock,canvas,true);schedule();}).catch(e=>{console.error(e);setStatus('The artwork could not be loaded. Refresh to try again.');});
})();