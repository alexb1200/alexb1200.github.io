(()=>{'use strict';
const C=document.querySelector('#world'),stage=document.querySelector('#stage'),q=C.getContext('2d',{alpha:false}),loading=document.querySelector('#loading'),where=document.querySelector('#where'),scaleLabel=document.querySelector('#scale'),hint=document.querySelector('#hint');
const TAU=Math.PI*2,L=2.72,TURN=Math.PI/5,WIND=TAU+TURN,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)},mod=(a,b)=>(a%b+b)%b,rand=(a,b)=>{let v=Math.imul(a|0,374761393)+Math.imul(b|0,668265263);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967296};
let W=1000,H=620,D=1,last=0,now=0,clock=0,ready=false,frame=0,paused=false,auto=false,autoAt=0,motion=null,selected=null,mouse=null,world=null,root=null,serpent=null,zin=0,zTarget=0,texture=null,depth=0;
const imgs={},art={},settlements=[],clouds=[],scenes=new Map();let waterCache=null,waterSize='';
function canvas(w,h){let c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}
function image(src){return new Promise((res,rej)=>{let im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(new Error('Could not load '+src.slice(0,30)));im.src=src})}
function loadArt(){
 let v=document.querySelector('#turtle-svg-source');
 const raw=v?v.textContent:(window.TURTLE_SVG||'');
 if(!raw)throw Error('Missing original turtle drawing');
 const svg=raw.trim();return Promise.all([image(ART_ASSETS.ivory).then(i=>imgs.ivory=i),image(ART_ASSETS.copper).then(i=>imgs.copper=i),image('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)).then(i=>art.ivory=i),image('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('color="#e5cfaa"','color="#ce9666"'))).then(i=>art.copper=i)]);
}
function scene(seed=1,layer=0){const key=seed+':'+layer;let n=scenes.get(key);if(n)return n;
 n={seed,layer,swimmers:[],formation:[],children:new Map(),parent:null,parentKey:null,clouds:[],islands:[],kind:'ocean'};
 for(let i=0;i<38;i++)n.swimmers.push({id:i,ink:rand(seed,i+90)>.77?'copper':'ivory',cx:.11+.78*rand(seed,i+120),cy:.1+.8*rand(seed,i+220),rx:.027+.04*rand(seed,i+320),ry:.018+.052*rand(seed,i+420),s:.65+.5*rand(seed,i+520),phase:TAU*rand(seed,i+620),speed:.19+.22*rand(seed,i+720)});
 n.islands=[{u:.115,v:.25,s:.36,idx:0},{u:.875,v:.77,s:.34,idx:1},{u:.845,v:.23,s:.25,idx:2},{u:.17,v:.82,s:.24,idx:3}];
 n.clouds=[{u:.19,v:.14,s:.32,vx:.0012,idx:0},{u:.65,v:.23,s:.23,vx:.0017,idx:1},{u:.48,v:.73,s:.28,vx:.0013,idx:2}];
 scenes.set(key,n);return n}

function makeFormation(n){
 const mask=canvas(W,H),m=mask.getContext('2d',{willReadFrequently:true}),text=n.layer===0?'hello':'turtle';
 let size=Math.min(H*.64,W*.45);m.fillStyle='white';m.textAlign='center';m.textBaseline='middle';
 m.font='bold '+size+'px Georgia';size*=Math.min(1,W*.75/Math.max(1,m.measureText(text).width));m.font='bold '+size+'px Georgia';
 m.fillText(text,W*.5,H*.51);
 const data=m.getImageData(0,0,W,H).data,step=clamp(W/57,13,23),points=[];
 for(let y=step*.5,row=0;y<H;y+=step*.92,row++)for(let x=step*.5+(row%2)*step*.5;x<W;x+=step){
  if(data[(Math.floor(y)*W+Math.floor(x))*4+3]<160)continue;
  const i=points.length;
  points.push({x,y,s:step*(.78+.19*rand(n.seed,i+76)),angle:(rand(n.seed,i+43)-.5)*.85,ink:rand(n.seed,i+69)>.88?'copper':'ivory',frame:i%16,alpha:.94,id:'f'+i});
 }
 n.formation=points;
}
function drawFormation(target,n,t){
 if(!n.formation||n.formation.length<1)makeFormation(n);
 for(let p of n.formation){const v=.36*Math.sin(t*.6+Number(p.id.slice(1))*.38);sprite(target,{...p,x:p.x+v,y:p.y+v*.56,frame:(p.frame+Math.floor(t*2))%16})}
}
function childOf(n,key){if(n.children.has(key))return n.children.get(key);let hash=(n.seed^Math.imul(Number(key)+17,7919)^Math.imul(n.layer+1,40211))|0;let c=scene(hash,n.layer+1);c.parent=n;c.parentKey=key;n.children.set(key,c);return c}
function pose(n,o,t){const a=t*o.speed+o.phase,c=Math.cos(a),si=Math.sin(a),x=(o.cx+o.rx*c)*W,y=(o.cy+o.ry*si)*H;const vx=-o.rx*Math.sin(a),vy=o.ry*Math.cos(a);const angle=Math.atan2(vy*H,vx*W);const size=clamp(Math.min(W,H)*.027*o.s,14,36);return {x,y,s:size,angle,ink:o.ink,frame:Math.floor(mod(t*5+o.id*.17,16)),alpha:.89,id:o.id};}
function water(target,t,accent=false){const g=target.createRadialGradient(W*.38,H*.36,0,W*.5,H*.5,Math.hypot(W,H)*.68);
 g.addColorStop(0,accent?'#67462c':'#593d2a');g.addColorStop(.55,accent?'#503521':'#423022');g.addColorStop(1,'#2c211a');target.fillStyle=g;target.fillRect(0,0,W,H);
 if(!waterCache||waterSize!==W+'x'+H){waterSize=W+'x'+H;waterCache=canvas(W,H);let a=waterCache.getContext('2d');for(let i=0;i<10000;i++){let x=rand(i,17)*W,y=rand(i,211)*H,light=rand(i,437),b=rand(i,551);a.fillStyle=light>.66?'rgba(244,201,132,.16)':'rgba(29,20,14,.13)';a.fillRect(x,y,b>.8?2.4:1.1,b>.6?1.4:.9)} }
 target.drawImage(waterCache,0,0,W,H);target.lineWidth=.65;for(let i=0;i<34;i++){let x=rand(i,33)*W,y=rand(i,42)*H;target.strokeStyle='rgba(237,191,112,'+(.028+.025*Math.sin(t*.56+i))+')';target.beginPath();target.moveTo(x-9,y);target.quadraticCurveTo(x+4,y+1.5*Math.sin(i+t*.45),x+14,y);target.stroke()}
}
function scenery(target,n,t,quiet=false){let m=Math.min(W,H);
 target.save();target.globalAlpha=quiet?.16:.94;
 for(let item of n.islands){let i=settlements[item.idx],w=m*item.s,h=w*250/420;target.drawImage(i.im,W*item.u-w/2,H*item.v-h/2,w,h)}target.restore();
 target.save();target.globalAlpha=quiet?.13:.75;
 for(let item of n.clouds){let im=clouds[item.idx],w=m*item.s*1.5,h=w*224/420,x=(mod(item.u+item.vx*t,1))*W,y=item.v*H;
 target.drawImage(im.im,x-w/2,y-h/2,w,h)}target.restore();
}
function sprite(target,p,alpha=1){let im=imgs[p.ink]||imgs.ivory;if(!im)return;target.save();target.translate(p.x,p.y);target.rotate(p.angle);target.globalAlpha*=(p.alpha??1)*alpha;target.drawImage(im,mod(p.frame,16)*128,0,128,128,-p.s/2,-p.s/2,p.s,p.s);target.restore()}
function vectorTurtle(target,p,alpha=1){let im=art[p.ink]||art.ivory;if(!im)return;target.save();target.translate(p.x,p.y);target.rotate(p.angle);target.globalAlpha*=(p.alpha??1)*alpha;target.drawImage(im,-p.s/2,-p.s/2,p.s,p.s);target.restore()}
function turtle(target,p,zoom=1,fill=null,portal=0){let size=p.s*zoom,detail=smooth((size-40)/72);
 const bodyFade=1-smooth((size-155)/220);if(detail<1)sprite(target,p,(1-detail)*bodyFade);if(detail>0){vectorTurtle(target,p,detail*bodyFade)}
 if(fill&&portal>.001)portalInShell(target,p,fill,portal,zoom);
}
function shellRadius(p){return p.s*.208}
function portalInShell(target,p,img,opacity,zoom){let r=shellRadius(p),centre=p.x,cy=p.y;
 // A window in the actual original shell, not an unrelated graphic.
 target.save();target.globalAlpha=(p.alpha??1)*opacity;target.translate(centre,cy);target.rotate(p.angle);target.beginPath();target.ellipse(0,0,r,r*.82,0,0,TAU);target.clip();target.rotate(-p.angle);target.translate(-centre,-cy);
 let f=portalFactor(p),pw=W/f,ph=H/f;
 target.fillStyle='#46301f';target.fillRect(centre-r,cy-r,r*2,r*2);
 // Carry the same water beyond the little child viewport, rather than
 // exposing a rectangular screenshot behind the turtle's scutes.
 const bg=img._water;
 if(bg){for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
   if(i===0&&j===0)continue;target.save();target.translate(centre+i*pw,cy+j*ph);
   target.scale(i%2?-1:1,j%2?-1:1);target.drawImage(bg,-pw/2,-ph/2,pw,ph);target.restore()
 }}
 target.drawImage(img,centre-pw/2,cy-ph/2,pw,ph);
 target.restore();
 // Outline comes from the original turtle SVG. Scute lines gently recede.
 if(zoom>1){target.save();target.translate(p.x,p.y);target.rotate(p.angle);target.beginPath();target.ellipse(0,0,r*1.03,r*.84,0,0,TAU);target.strokeStyle='rgba(240,206,154,'+(.38*opacity*(1-smooth((p.s*zoom-220)/400)))+')';target.lineWidth=.7/zoom;target.stroke();target.restore()}
}
function portalFactor(p){const r=shellRadius(p);return Math.hypot(W*.57,H*.61)/(r*.82)}
function drawOcean(target,n,t,portal=null){water(target,t);scenery(target,n,t);
 drawFormation(target,n,t);
 for(let o of n.swimmers){const p=pose(n,o,t);if(portal&&portal.key===o.id){turtle(target,portal.p,portal.scale,portal.img,portal.opacity);continue}sprite(target,p)}
}
// The serpent is one continuous engraved body. Its contour, shading and
// turtle tessellation all use the *same* centerline and cell widths.
function segment(u,r,a){
 const radial=Math.pow(L,u),theta=WIND*u+a,rr=r*radial;
 const x=W*.50+rr*Math.cos(theta),y=H*.50+rr*Math.sin(theta),angle=Math.atan2(WIND,Math.log(L))+theta;
 const nx=-Math.sin(angle),ny=Math.cos(angle);return {x,y,r:rr,nx,ny,angle};
}
function scaleBands(z,visit){
 const base=Math.min(W,H)*.40,ext=Math.hypot(W,H)*.9;
 const first=Math.floor(-z)-9,last=Math.ceil(-z)+7;
 for(let band=first;band<=last;band++){
  const e=band+z,r=base*Math.pow(L,e),a=.5+e*TURN;
  if(r<2||r>ext*3.3)continue;
  visit({band,e,r,a});
 }
}
function serpentParts(z,cb){scaleBands(z,({band,r,a})=>{
  // Three staggered ranks of small turtles, with periodic larger scales.
  for(let i=0;i<64;i++)for(let row=0;row<3;row++){
   const u=(i+.42+(row%2)*.5)/64,p=segment(u,r,a),off=(row-1)*.071*p.r;
   const large=mod(i,17)===8&&row===1,size=p.r*(large?.147:.084);
   const x=p.x+p.nx*off,y=p.y+p.ny*off;
   if(x+size<-10||x-size>W+10||y+size<-10||y-size>H+10||size<1.5)continue;
   const ink=(i+row*3+band*7)%9<3?'copper':'ivory',alpha=large?.88:.45;
   cb({x,y,s:size,angle:p.angle-.13,ink,frame:Math.floor(mod(clock*5+band+i*.17,16)),alpha:alpha*smooth((size-1.3)/5),band,i,row,key:band+':'+i+':'+row});
  }
 })}
function bodyShape(target,r,a){
 // Ink silhouette comes from the envelope of the very same turtle cells.
 // The outline is interrupted by tiny turtle heads/flippers at the edge.
 let pts=[];for(let i=0;i<=224;i++)pts.push(segment(i/224,r,a));
 const center=(p,k)=>[p.x+p.nx*p.r*k,p.y+p.ny*p.r*k],w=.112;
 target.beginPath();for(let i=0;i<pts.length;i++){const [x,y]=center(pts[i],-w);i?target.lineTo(x,y):target.moveTo(x,y)}
 for(let i=pts.length-1;i>=0;i--){const [x,y]=center(pts[i],w);target.lineTo(x,y)}target.closePath();
 target.fillStyle='#2b211c';target.fill();target.strokeStyle='rgba(224,187,138,.70)';target.lineWidth=.95;target.stroke();
 target.save();target.clip();
 // Same geometry defines the copperplate hatching. Every mark curves with
 // the animal and gets finer as the eye travels inward.
 for(let k=-.96;k<=.96;k+=.095){target.beginPath();for(let j=0;j<pts.length;j++){let p=pts[j],v=k*w*p.r,x=p.x+p.nx*v,y=p.y+p.ny*v;j?target.lineTo(x,y):target.moveTo(x,y)}target.strokeStyle='rgba(229,191,140,'+(.06+.19*Math.exp(-(((k+.25)/.47)**2)))+')';target.lineWidth=.5;target.stroke()}
 for(let i=0;i<170;i++){const u=(i+.5)/170,p=segment(u,r,a),ww=.112*p.r;
  target.beginPath();target.moveTo(p.x-p.nx*ww*.72,p.y-p.ny*ww*.72);target.lineTo(p.x+p.nx*ww*.72,p.y+p.ny*ww*.72);
  target.strokeStyle='rgba(233,197,148,'+(.065+.10*rand(i,87))+')';target.lineWidth=.6;target.stroke();
 }
 target.restore();
 // One small integrated serpent head, extending from the last cell. The
 // engraver's eye and mouth use the same sparse strokes as the scales.
 const end=segment(1,r,a);const s=end.r*.14;
 if(s>5&&end.x>-s&&end.x<W+s&&end.y>-s&&end.y<H+s){
  target.save();target.translate(end.x,end.y);target.rotate(end.angle);target.scale(s,s);
  target.beginPath();target.moveTo(-.9,-.72);target.bezierCurveTo(-.2,-.88,.65,-.68,1.12,-.49);target.quadraticCurveTo(1.64,-.36,1.95,-.13);target.quadraticCurveTo(2.12,.0,1.8,.08);
  target.lineTo(1.13,.11);target.quadraticCurveTo(1.60,.34,1.89,.33);target.quadraticCurveTo(1.93,.45,1.71,.57);target.bezierCurveTo(.6,.92,-.25,.82,-.95,.63);target.closePath();
  target.fillStyle='#2b211c';target.fill();target.strokeStyle='#e9cda2';target.lineWidth=Math.max(.009,1/s);target.stroke();
  target.beginPath();target.ellipse(.82,-.29,.18,.13,0,0,TAU);target.fillStyle='#b78551';target.fill();target.strokeStyle='#e9cda2';target.lineWidth=.015;target.stroke();target.beginPath();target.ellipse(.84,-.29,.048,.105,0,0,TAU);target.fillStyle='#251a12';target.fill();
  target.restore();
 }
}
function serpentInk(target,z,t,skipKey=null){
 scaleBands(z,({r,a})=>bodyShape(target,r,a));
 serpentParts(z,p=>{if(p.key!==skipKey)turtle(target,p)});
}
function drawSerpent(target,z,t,skipKey=null){water(target,t,true);scenery(target,root,t,true);serpentInk(target,z,t,skipKey)}
let ditherCache=null;
function drawDither(target,z0,z1,frac){
 const cw=Math.round(W*D),ch=Math.round(H*D),pitch=4,sw=Math.ceil(cw/pitch),sh=Math.ceil(ch/pitch);
 if(!ditherCache||ditherCache.width!==cw||ditherCache.height!==ch){
  ditherCache={width:cw,height:ch,a:canvas(cw,ch),b:canvas(cw,ch),mask:canvas(sw,sh)};
 }
 const {a,b,mask}=ditherCache;
 for(let [c,z] of [[a,z0],[b,z1]]){const g=c.getContext('2d');g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);serpentInk(g,z,clock)}
 const m=mask.getContext('2d'),pixels=m.createImageData(sw,sh),rank=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
 for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){const i=(y*sw+x)*4;pixels.data[i+3]=(rank[(y%4)*4+(x%4)]+.5)/16<frac?255:0}
 m.putImageData(pixels,0,0);
 let qa=a.getContext('2d'),qb=b.getContext('2d');qa.setTransform(1,0,0,1,0,0);qb.setTransform(1,0,0,1,0,0);
 qa.globalCompositeOperation='destination-out';qa.imageSmoothingEnabled=false;qa.drawImage(mask,0,0,cw,ch);qa.globalCompositeOperation='source-over';
 qb.globalCompositeOperation='destination-in';qb.imageSmoothingEnabled=false;qb.drawImage(mask,0,0,cw,ch);qb.globalCompositeOperation='source-over';
 water(target,clock,true);scenery(target,root,clock,true);target.drawImage(a,0,0,W,H);target.drawImage(b,0,0,W,H);
}
function hitOcean(n,x,y){let best=null,dist=Infinity;for(let o of n.swimmers){const p=pose(n,o,clock),d=Math.hypot(x-p.x,y-p.y);if(d<p.s*.65&&d<dist){dist=d;best=p}}return best}
function hitSerpent(x,y){let best=null,dist=Infinity;serpentParts(zin,p=>{let d=Math.hypot(p.x-x,p.y-y);if(p.s>8&&d<p.s*.65&&d<dist){best=p;dist=d}});return best}
function preview(n){if(!n.preview||n.preview.width!==Math.round(W*.7)||n.preview.height!==Math.round(H*.7)){n.preview=canvas(W*.7,H*.7)}let g=n.preview.getContext('2d');g.setTransform(n.preview.width/W,0,0,n.preview.height/H,0,0);drawOcean(g,n,clock);if(!n.preview._water){let a=canvas(n.preview.width,n.preview.height),b=a.getContext('2d');b.setTransform(a.width/W,0,0,a.height/H,0,0);water(b,clock);n.preview._water=a;}return n.preview}
function travel(from,to,anchor,direction='in',key=null){if(motion)return;
 const p={...anchor};const im=to.kind==='serpent'?null:preview(to);
 motion={kind:'portal',from,to,p,key,direction,start:performance.now(),duration:700,img:im};selected=null;
}
function enterAt(x,y){if(motion)return;
 if(world.kind==='serpent'){
  const a=hitSerpent(x,y);if(!a)return;
  const child=scene((rand(a.band,a.i*2+a.row)*2147483647)|0,1);child.parent=serpent;child.parentKey=a.key;child.outerAnchor={...a};travel(serpent,child,a,'in',a.key);
 }else{
  const a=hitOcean(world,x,y);if(!a)return;
  const child=childOf(world,a.id);child.outerAnchor={...a};travel(world,child,a,'in',a.id);
 }
}
function outward(){if(motion)return;
 if(world.kind==='serpent'){setScale(-.83);return}
 if(world.parent){let parent=world.parent;
  if(parent.kind==='serpent')travel(parent,world,world.outerAnchor,'out',world.parentKey);
  else travel(parent,world,world.outerAnchor,'out',world.parentKey);
  return;
 }
 // The enclosing turtle is one of the actual members of the serpent.
 serpent=serpent||{kind:'serpent',seed:1,layer:-1,children:new Map()};root.parent=serpent;root.parentKey='outside';
 let anchor=null,best=Infinity;serpentParts(zin,p=>{let d=Math.hypot(p.x-W*.52,p.y-H*.49);if(p.s>19&&p.s<110&&d<best){best=d;anchor=p}});
 if(!anchor){anchor={x:W*.5,y:H*.5,s:70,angle:0,ink:'ivory',frame:0,alpha:1,key:'outside'}}
 root.outerAnchor={...anchor};travel(serpent,world,anchor,'out','outside');
}
function returnShell(){if(world.kind==='serpent'){if(root?.parent===serpent){travel(serpent,root,root.outerAnchor,'in',root.parentKey)}return}
 if(world.parent){let p=world.parent;travel(p,world,world.outerAnchor,'out',world.parentKey)}else outward()}
function setScale(delta,dither=false){if(world.kind!=='serpent'||motion&&motion.kind==='portal')return;zTarget+=delta;
 if(dither){motion={kind:'dither',from:zin,to:zTarget,start:performance.now(),duration:430};return}
 motion={kind:'scale',from:zin,to:zTarget,start:performance.now(),duration:280};}
function drawTransition(now){const m=motion,p=clamp((now-m.start)/m.duration,0,1),t=smooth(p);
 if(m.kind==='scale'||m.kind==='dither'){
  if(m.kind==='scale'){
   zin=mix(m.from,m.to,t);drawSerpent(q,zin,clock);
  }else{
   const steps=6,fromStep=Math.min(steps-1,Math.floor(p*steps)),frac=p*steps-fromStep;
   const z0=mix(m.from,m.to,fromStep/steps),z1=mix(m.from,m.to,(fromStep+1)/steps);
   zin=mix(z0,z1,frac);
   drawDither(q,z0,z1,clamp(frac,0,1));
  }
  if(p>=1){zin=zTarget;motion=null}return;
 }
 const k=m.direction==='in'?t:1-t,maxScale=portalFactor(m.p),middle=Math.min(maxScale*.6,18),scale=k<.56?Math.exp(Math.log(middle)*smooth(k/.56)):middle*Math.exp(Math.log(maxScale/middle)*smooth((k-.56)/.44)),focus={x:m.p.x+(W*.5-m.p.x)/(scale*scale),y:m.p.y+(H*.5-m.p.y)/(scale*scale)},child=m.to;
 q.save();q.fillStyle='#39291e';q.fillRect(0,0,W,H);q.translate(W*.5,H*.5);q.scale(scale,scale);q.translate(-focus.x,-focus.y);
 const opacity=smooth((m.p.s*scale-36)/175),portal={p:m.p,key:m.key,img:m.img,opacity,scale};
 if(m.from.kind==='serpent'){
  drawSerpent(q,zin,clock,m.p.key);
  turtle(q,m.p,scale,m.img,opacity);
 }else drawOcean(q,m.from,clock,portal);
 q.restore();
 if(p>=1){world=m.direction==='in'?m.to:m.from;depth=world.layer;motion=null;updateUI();}
}
function updateUI(){const isSerpent=world.kind==='serpent';where.textContent=isSerpent?'The winding serpent':'A little ocean';scaleLabel.textContent=isSerpent?'∞ / '+Math.pow(L,zin).toFixed(2)+'×':'world '+world.layer;hint.textContent=isSerpent?'Scroll the engraving forever. Click a turtle to explore its world.':'Click a swimming turtle to enter its shell. Zoom out to find the larger creature.';document.querySelector('#dither').disabled=!isSerpent;document.querySelector('#back').disabled=isSerpent&&!root?.parent;}
function draw(t){if(!ready)return;q.setTransform(D,0,0,D,0,0);
 if(motion)drawTransition(performance.now());else if(world.kind==='serpent')drawSerpent(q,zin,t);else drawOcean(q,world,t);
 if(!motion&&mouse){let p=world.kind==='serpent'?hitSerpent(...mouse):hitOcean(world,...mouse);C.style.cursor=p?'zoom-in':'grab';if(p){q.save();q.strokeStyle='rgba(245,212,160,.55)';q.lineWidth=1;q.beginPath();q.ellipse(p.x,p.y,p.s*.58,p.s*.48,p.angle,0,TAU);q.stroke();q.restore()}}
}
function resize(){let r=stage.getBoundingClientRect();W=Math.max(300,Math.round(r.width));H=Math.max(250,Math.round(r.height));D=Math.min(1.6,devicePixelRatio||1,1700/W,1100/H);C.width=Math.round(W*D);C.height=Math.round(H*D);waterCache=null;for(let n of scenes.values()){n.preview=null;n.formation=[];}if(motion){motion=null}updateUI();draw(clock)}
function tick(t){if(!last)last=t;let dt=Math.min(.08,(t-last)/1000);last=t;if(!paused){clock+=dt;if(!motion&&auto&&t>autoAt){if(world.kind==='serpent')setScale(.7);else{let a=world.swimmers[mod(Math.floor(t/1900),world.swimmers.length)],p=pose(world,a,clock);enterAt(p.x,p.y)}autoAt=t+3600}}
 draw(clock);frame++;requestAnimationFrame(tick)}
function clickXY(e){const r=C.getBoundingClientRect();return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]}
C.addEventListener('click',e=>{if(e.button!==0)return;let [x,y]=clickXY(e);enterAt(x,y)});
C.addEventListener('pointermove',e=>{mouse=clickXY(e)});C.addEventListener('pointerleave',()=>mouse=null);
stage.addEventListener('wheel',e=>{e.preventDefault();if(!ready||motion?.kind==='portal')return;if(world.kind==='serpent'){setScale(clamp(-e.deltaY*.003,-.6,.6))}else if(e.deltaY>0)outward();else {let [x,y]=clickXY(e);enterAt(x,y)}} ,{passive:false});
document.querySelector('#out').onclick=outward;document.querySelector('#in').onclick=()=>world.kind==='serpent'?setScale(.83):enterAt(...(mouse||[W*.5,H*.5]));document.querySelector('#back').onclick=returnShell;document.querySelector('#dither').onclick=()=>setScale(-.83,true);document.querySelector('#home').onclick=()=>{motion=null;world=root;zin=0;zTarget=0;updateUI()};document.querySelector('#pause').onclick=e=>{paused=!paused;e.target.textContent=paused?'Resume':'Pause'};document.querySelector('#wander').onclick=e=>{auto=!auto;autoAt=performance.now()+1400;e.target.textContent=auto?'Stop wandering':'Wander'};
document.addEventListener('keydown',e=>{if(/^(BUTTON|INPUT|TEXTAREA)$/.test(e.target.tagName))return;if(e.key==='ArrowDown'||e.key==='-'){e.preventDefault();outward()}if(e.key==='ArrowUp'||e.key==='+'){e.preventDefault();document.querySelector('#in').click()}if(e.key==='Escape'){world=root;motion=null;updateUI()}});
window.turtles={get mode(){return world?.kind},get depth(){return world?.layer},get zoom(){return zin},get moving(){return !!motion},get count(){return frame},get ready(){return ready},get swimmers(){return world.swimmers?.length??0},pickOcean(){return world.kind==='ocean'?pose(world,world.swimmers[0],clock):null},pickSerpent(){let best=null,d=Infinity;serpentParts(zin,p=>{let m=Math.hypot(p.x-W*.5,p.y-H*.5);if(p.s>8&&m<d){d=m;best=p}});return best},out:outward,enter:enterAt,back:returnShell,scale:setScale,setZoom(v){zin=zTarget=v;motion=null;draw(clock)}};
loadArt().then(()=>{for(let k of [2,4,7,9])settlements.push(makeSettlement(k));for(let k of [11,13,15])clouds.push(makeRelief(k,true));root=scene(1021,0);serpent={kind:'serpent',seed:1,layer:-1,children:new Map()};world=root;ready=true;resize();updateUI();loading.hidden=true;requestAnimationFrame(tick)}).catch(e=>{loading.textContent='Could not load the engraved artwork';console.error(e)});
window.addEventListener('resize',()=>resize());
})();