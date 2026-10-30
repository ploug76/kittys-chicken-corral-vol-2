/* KITTY'S CHICKEN CORRAL 2: The Great Roundup — a Book of Heaven Studios game (Vol 2). Built on kit.js.
   Granny never stops walking: steer her into runaway chickens so they waddle after her, then march the line into the coop. */
(function(){'use strict';
const {X}=K;const clamp=K.clamp,lerp=K.lerp,rand=K.rand,TAU=Math.PI*2;
K.FONT='"Lilita One","Arial Rounded MT Bold",system-ui,sans-serif';
const SAVEK='kitty-corral-2-save-v1';
const save=K.load(SAVEK,{stars:{},unlocked:1,muted:false,seenIntro:false,chickens:0});
K.au.muted=save.muted;const persist=()=>K.store(SAVEK,save);
/* ---------- worlds & levels ---------- */
const WORLDS=[
 {n:'Spring Meadow',img:'bg1',acc:'#ff7ab0',tint:'#ffe0f0',key:62,bpm:112,seed:3,fence:'#ffffff',tip:'Swipe or drag to steer Granny. She never stops walking! Walk into a chicken and it follows you.'},
 {n:'Sunflower Field',img:'bg2',acc:'#ffc21a',tint:'#fff3b0',key:64,bpm:116,seed:11,fence:'#fff6e0',tip:'Watch the sky! A hawk\'s shadow scares chickens right off your line.'},
 {n:'Rainy Barnyard',img:'bg3',acc:'#6ab0ff',tint:'#d0e8ff',key:57,bpm:104,seed:23,fence:'#e8e8e8',tip:'Mud puddles slow Granny down. Steer around them when a kitty is close!'},
 {n:'Autumn Orchard',img:'bg4',acc:'#ff8a2a',tint:'#ffe0c0',key:60,bpm:108,seed:37,fence:'#fff0e0',tip:'Don\'t bump the pumpkins and hay bales. They cost a heart, just like the fence.'},
 {n:'Christmas Yard',img:'bg5',acc:'#e83a3a',tint:'#ffffff',key:65,bpm:120,seed:47,fence:'#ffffff',tip:'Snowmen, hawks, mud and kitties: everything at once. Merry Christmas, Granny!'}];
const LEVELS=[];WORLDS.forEach((w,wi)=>{for(let li=0;li<6;li++){const sup=li===5;
 LEVELS.push({i:wi*6+li,w:wi,li,sup,label:(wi+1)+'-'+(li+1),need:sup?3+wi:3+li+Math.floor(wi*1.5),kitties:sup?3+wi:(wi===0&&li===0?0:1+Math.floor(li/2)+Math.floor(wi/2)),hawk:wi===1||wi===4,mud:wi===2||wi===4?2+Math.floor(li/2):0,obst:wi===3?3+li:wi===4?2+Math.floor(li/2):0})}});
const SONGS=WORLDS.map(w=>K.compose(w.seed,{key:w.key,bpm:w.bpm,drum:'swing',wave:{lead:'triangle',bass:'triangle'},scale:[0,2,4,7,9,12,14,16]}));
const SONG_T=K.compose(21,{key:62,bpm:118,drum:'swing',wave:{lead:'square',bass:'triangle'},scale:[0,2,4,7,9,12]});
const SONG_S=K.compose(61,{key:65,bpm:100,drum:'half',wave:{lead:'triangle',bass:'sine'},scale:[0,2,4,5,7,9,12]});
[...SONGS,SONG_T,SONG_S].forEach(s=>s.lv=.05);
const AU=K.au;Object.assign(K.SFX,{
 bawk(){AU.tone(700,.07,'square',.07,1100);AU.tone(900,.09,'square',.06,600,.08)},
 coop(){[523,659,784,1047].forEach((f,i)=>AU.tone(f,.14,'triangle',.08,null,i*.06))},
 meow(){AU.tone(700,.25,'sawtooth',.05,420);AU.tone(900,.1,'sine',.04,700)},
 bump(){AU.tone(160,.18,'square',.12,70);AU.noise(.12,.12,800)},
 scatter(){for(let i=0;i<4;i++)AU.tone(rand(700,1100),.06,'square',.05,rand(400,900),i*.05)},
 hawk(){AU.tone(1800,.4,'sawtooth',.04,900)},
 corn(){AU.tone(523,.1,'triangle',.08,784);AU.tone(784,.12,'triangle',.07,1047,.08)},
 feed(){AU.tone(392,.12,'sine',.08,523);AU.tone(659,.2,'sine',.07,null,.1)},
 win(){[523,659,784,1047,784,1047,1319].forEach((f,i)=>AU.tone(f,.2,'triangle',.09,null,i*.11))},
 star(){AU.tone(1047,.12,'square',.08,1568)}});
let RT=0;
function rng(seed){let r=seed>>>0;return()=>{r=(r*1664525+1013904223)>>>0;return r/4294967296}}
function bg(wi,dark){const w=WORLDS[wi%5];if(!K.cover(w.img,{zoom:1.02})){X.fillStyle='#5cae4a';X.fillRect(0,0,K.W,K.H)}if(dark){X.fillStyle='rgba(10,20,10,'+dark+')';X.fillRect(0,0,K.W,K.H)}}
/* ---------- characters (jointed: knees + elbows; steps tied to distance moved) ---------- */
function drawGranny(x,y,f,p,s,o){o=o||{};const h=64*s,legL=h*.4,th=legL*.5,sh=legL*.5,lw=h*.075,aU=h*.16,aL=h*.15,aw=h*.065;X.save();if(o.alpha!=null)X.globalAlpha*=o.alpha;
 X.fillStyle='rgba(0,0,0,.18)';X.beginPath();X.ellipse(x,y+2*s,h*.2,h*.06,0,0,TAU);X.fill();
 const hipY=y-legL-(p.bob||0)*s,shY=hipY-h*.27;const skin='#f0c8a8',dress=o.dress||'#8a4ac8';
 const shoe=c=>(ex,ey)=>{X.fillStyle=c;X.beginPath();X.ellipse(ex+f*h*.03,ey+h*.008,h*.05,h*.025,0,0,TAU);X.fill()};
 const hand=(ex,ey)=>{X.fillStyle=skin;X.beginPath();X.arc(ex,ey,aw*.65,0,TAU);X.fill()};
 K.limb(x-f*h*.02,shY+h*.03,p.arms[1].sh,aU,p.arms[1].el,aL,aw,K.shade(dress,-.25),f,1,hand);
 K.limb(x-f*h*.02,hipY,p.legs[1].hip,th,p.legs[1].knee,sh,lw,'#d9b8a0',f,-1,shoe('#3a2a4a'));
 K.limb(x+f*h*.02,hipY,p.legs[0].hip,th,p.legs[0].knee,sh,lw,'#f0d0b8',f,-1,shoe('#5a3a6a'));
 // dress (covers thighs only)
 X.fillStyle=dress;X.beginPath();X.moveTo(x-h*.1,shY);X.lineTo(x+h*.1,shY);X.lineTo(x+h*.17,hipY+th*.55);X.lineTo(x-h*.17,hipY+th*.55);X.closePath();X.fill();
 X.fillStyle='#fff';X.beginPath();X.moveTo(x+f*h*.02-h*.07,shY+h*.07);X.lineTo(x+f*h*.02+h*.07,shY+h*.07);X.lineTo(x+f*h*.04+h*.1,hipY+th*.45);X.lineTo(x+f*h*.04-h*.08,hipY+th*.45);X.closePath();X.fill();
 X.fillStyle='#ff7ab0';X.beginPath();X.arc(x+f*h*.03,hipY-h*.02,h*.02,0,TAU);X.fill();
 const hr=h*.1,hx=x+f*h*.01,hy=shY-hr*1.0;X.fillStyle=skin;X.beginPath();X.arc(hx,hy,hr,0,TAU);X.fill();
 X.fillStyle='#d8d8e0';X.beginPath();X.arc(hx-f*hr*.15,hy-hr*.3,hr*1.02,Math.PI*.9,Math.PI*2.1);X.fill();X.beginPath();X.arc(hx-f*hr*.55,hy-hr*.95,hr*.5,0,TAU);X.fill();
 X.strokeStyle='#444';X.lineWidth=Math.max(1,h*.012);X.beginPath();X.arc(hx+f*hr*.45,hy-hr*.05,hr*.24,0,TAU);X.stroke();X.fillStyle='#222';X.beginPath();X.arc(hx+f*hr*.5,hy-hr*.05,hr*.09,0,TAU);X.fill();
 X.fillStyle='#ff9a9a';X.beginPath();X.arc(hx+f*hr*.25,hy+hr*.35,hr*.18,0,TAU);X.fill();X.strokeStyle='#8a3a2a';X.lineWidth=Math.max(1,h*.012);X.beginPath();X.arc(hx+f*hr*.55,hy+hr*.35,hr*.22,.1*Math.PI,.8*Math.PI);X.stroke();
 if(o.carry){X.fillStyle='#c9a05a';K.rr(x+f*h*.12-h*.07,shY+h*.02,h*.14,h*.14,h*.02);X.fill();K.text('🐟',x+f*h*.12,shY+h*.09,h*.09)}
 K.limb(x+f*h*.02,shY+h*.03,p.arms[0].sh,aU,p.arms[0].el,aL,aw,dress,f,1,hand);
 X.restore()}
const CHC=['#ffffff','#f4e2c0','#c98a4a','#3a3a3a','#ffffff','#e8c890'];
function drawChicken(c,s){const x=c.x,y=c.y,f=c.f||1,h=30*s;const p=c.gait.pose();X.save();if(c.alpha!=null)X.globalAlpha*=c.alpha;
 X.fillStyle='rgba(0,0,0,.16)';X.beginPath();X.ellipse(x,y+1*s,h*.3,h*.08,0,0,TAU);X.fill();
 const legL=h*.42,hipY=y-legL-(p.bob||0)*s*.5,col=CHC[c.col%6];
 const foot=(ex,ey)=>{X.strokeStyle='#e8a020';X.lineWidth=h*.035;X.beginPath();X.moveTo(ex-f*h*.05,ey);X.lineTo(ex+f*h*.1,ey);X.stroke()};
 for(let i=1;i>=0;i--){const L=p.legs[i];K.limb(x+(i?-1:1)*f*h*.05,hipY,L.hip*1.1,legL*.5,L.knee*1.2,legL*.5,h*.045,i?'#c88010':'#e8a020',f,1,foot)}
 X.fillStyle=col;X.beginPath();X.ellipse(x,hipY-h*.08,h*.3,h*.22,f*-.15,0,TAU);X.fill();X.beginPath();X.moveTo(x-f*h*.22,hipY-h*.12);X.lineTo(x-f*h*.42,hipY-h*.38);X.lineTo(x-f*h*.3,hipY-h*.05);X.fill();
 X.fillStyle=K.shade(col==='#3a3a3a'?'#5a5a5a':col,-.12);X.beginPath();X.ellipse(x-f*h*.03,hipY-h*.06,h*.15,h*.1,f*.3,0,TAU);X.fill();
 const hx=x+f*h*.22,hy=hipY-h*.36;X.fillStyle=col;X.beginPath();X.arc(hx,hy,h*.13,0,TAU);X.fill();X.fillStyle='#e83a3a';X.beginPath();X.arc(hx,hy-h*.14,h*.05,0,TAU);X.arc(hx-f*h*.05,hy-h*.12,h*.045,0,TAU);X.fill();X.beginPath();X.arc(hx+f*h*.08,hy+h*.08,h*.035,0,TAU);X.fill();
 X.fillStyle='#f0a020';X.beginPath();X.moveTo(hx+f*h*.11,hy-h*.03);X.lineTo(hx+f*h*.22,hy+h*.01);X.lineTo(hx+f*h*.11,hy+h*.04);X.fill();X.fillStyle='#111';X.beginPath();X.arc(hx+f*h*.05,hy-h*.03,h*.025,0,TAU);X.fill();
 if(c.st==='scared'||c.st==='come'){K.text(c.st==='come'?'♥':'!',x,hipY-h*.75,h*.35,c.st==='come'?'#ff5a8a':'#ff4a4a',{stroke:'#000',lw:2})}
 X.restore()}
function drawKitty(k,s){const x=k.x,y=k.y,f=k.f||1,h=30*s;const p=k.gait.pose();const col=k.col||'#f0902a';X.save();
 X.fillStyle='rgba(0,0,0,.16)';X.beginPath();X.ellipse(x,y+1*s,h*.45,h*.09,0,0,TAU);X.fill();
 const legL=h*.36,bodyY=y-legL-(p.bob||0)*s*.4;const pawc=K.shade(col,-.2);
 const paw=(ex,ey)=>{X.fillStyle='#fff';X.beginPath();X.ellipse(ex+f*h*.02,ey,h*.05,h*.03,0,0,TAU);X.fill()};
 const legs=[[x+f*h*.25,0,1],[x-f*h*.25,1,-1],[x+f*h*.2,1,1],[x-f*h*.3,0,-1]];
 // back pair first (darker)
 for(let i=0;i<4;i++){const [lx,li,dir]=legs[i];const L=p.legs[li];if(i>=2)continue;}
 [[x+f*h*.2,1,1,1],[x-f*h*.3,0,-1,1],[x+f*h*.25,0,1,0],[x-f*h*.25,1,-1,0]].forEach(([lx,li,dir,back])=>{const L=p.legs[li];K.limb(lx,bodyY+h*.05,L.hip,legL*.52,L.knee*(dir>0?.9:1),legL*.5,h*.075,back?pawc:col,f,dir>0?1:-1,paw)});
 X.strokeStyle=col;X.lineWidth=h*.08;X.lineCap='round';X.beginPath();X.moveTo(x-f*h*.36,bodyY-h*.02);X.quadraticCurveTo(x-f*h*.6,bodyY-h*.1,x-f*h*.55+Math.sin(RT*3+x)*h*.06*f,bodyY-h*.45);X.stroke();
 X.fillStyle=col;X.beginPath();X.ellipse(x,bodyY-h*.02,h*.4,h*.17,0,0,TAU);X.fill();X.fillStyle=K.shade(col,-.18);for(let i=0;i<3;i++){X.fillRect(x-h*.15+i*h*.12,bodyY-h*.17,h*.04,h*.12)}
 const hx=x+f*h*.4,hy=bodyY-h*.2;X.fillStyle=col;X.beginPath();X.arc(hx,hy,h*.17,0,TAU);X.fill();X.beginPath();X.moveTo(hx-h*.14,hy-h*.08);X.lineTo(hx-h*.12,hy-h*.3);X.lineTo(hx-h*.02,hy-h*.15);X.moveTo(hx+h*.14,hy-h*.08);X.lineTo(hx+h*.12,hy-h*.3);X.lineTo(hx+h*.02,hy-h*.15);X.fill();
 X.fillStyle=k.fed?'#222':'#9be05a';const ey=hy-h*.02;if(k.fed){X.strokeStyle='#222';X.lineWidth=h*.025;X.beginPath();X.arc(hx+f*h*.02-h*.06,ey,h*.035,Math.PI,TAU);X.arc(hx+f*h*.02+h*.06,ey,h*.035,Math.PI,TAU);X.stroke()}else{X.beginPath();X.arc(hx+f*h*.02-h*.06,ey,h*.035,0,TAU);X.arc(hx+f*h*.02+h*.06,ey,h*.035,0,TAU);X.fill();X.fillStyle='#111';X.fillRect(hx+f*h*.02-h*.065,ey-h*.03,h*.012,h*.06);X.fillRect(hx+f*h*.02+h*.055,ey-h*.03,h*.012,h*.06)}
 X.fillStyle='#ff8aa0';X.beginPath();X.arc(hx+f*h*.08,hy+h*.06,h*.025,0,TAU);X.fill();
 X.restore()}
/* ---------- arena ---------- */
function arena(){const s=K.safe;const top=s.t+(K.land?62:74);const x=s.l+(K.land?70:10),w=K.W-s.l-s.r-(K.land?140:20),y=top,h=K.H-top-s.b-12;return{x,y,w,h,u:K.land?Math.min(w/700,h/330):Math.min(w/320,h/560)}}
function coopRect(A){const u=A.u,w=120*u,h=78*u;return{x:A.x+A.w/2-w/2,y:A.y+4*u,w,h,door:{x:A.x+A.w/2,y:A.y+4*u+h+10*u,r:24*u}}}
let G=null;
function freeSpot(A,r,avoid){for(let k=0;k<60;k++){const x=rand(A.x+40*A.u,A.x+A.w-40*A.u),y=rand(A.y+130*A.u,A.y+A.h-40*A.u);let ok=true;for(const o of avoid)if(Math.hypot(o.x-x,o.y-y)<(o.r||20*A.u)+r)ok=false;if(ok)return{x,y}}return{x:A.x+A.w/2,y:A.y+A.h*.6}}
function mkChicken(A,p){return{x:p.x,y:p.y,st:'wild',hd:rand(0,TAU),t:rand(.5,2),f:1,col:Math.floor(rand(0,6)),gait:new K.Gait({leg:14,walk:30,run:60})}}
function mkKitty(A,p){return{x:p.x,y:p.y,st:'prowl',hd:rand(0,TAU),t:rand(1,3),f:1,col:K.pick(['#f0902a','#9a9aa8','#3a3a3a','#e8c890']),gait:new K.Gait({leg:14,walk:42,run:80}),fed:0}}
function startLevel(i){const L=LEVELS[i];const A=arena();const u=A.u;const r=rng(i*733+5);
 G={L,wi:L.w,t:0,state:'play',banner:2.4,hearts:3,lost:0,coop:0,line:[],chickens:[],kitties:[],mud:[],obst:[],corn:null,cornT:9,hawk:null,hawkT:L.hawk?6:1e9,trail:[],dist:0,A,sacks:null,fed:0,won:false,par:L.sup?12+L.kitties*9:18+Math.round(L.need*5.5)};
 const cr=coopRect(A);const avoid=[{x:cr.door.x,y:cr.door.y,r:70*u},{x:A.x+A.w/2,y:A.y+A.h*.75,r:60*u}];
 for(let k=0;k<L.mud;k++){const p=freeSpot(A,40*u,avoid);const m={x:p.x,y:p.y,r:rand(30,42)*u};G.mud.push(m);avoid.push(m)}
 for(let k=0;k<L.obst;k++){const p=freeSpot(A,26*u,avoid);const o={x:p.x,y:p.y,r:17*u,k:L.w===4?'snowman':k%2?'hay':'pumpkin'};G.obst.push(o);avoid.push({x:o.x,y:o.y,r:o.r+30*u})}
 G.g={x:A.x+A.w/2,y:A.y+A.h*.75,hd:-Math.PI/2,th:-Math.PI/2,f:1,inv:1,gait:new K.Gait({leg:25.6*u,walk:70*u,run:140*u}),carry:0};
 if(L.sup){G.sacks=[];for(let k=0;k<L.kitties;k++){const p=freeSpot(A,24*u,avoid);const kt=mkKitty(A,p);kt.st='hungry';G.kitties.push(kt)}spawnSack()}
 else{for(let k=0;k<L.need+2;k++)G.chickens.push(mkChicken(A,freeSpot(A,20*u,avoid)));for(let k=0;k<L.kitties;k++){const p=freeSpot(A,24*u,avoid.concat([{x:G.g.x,y:G.g.y,r:140*u}]));G.kitties.push(mkKitty(A,p))}}
 K.go(Play);K.music.play(L.sup?SONG_S:SONGS[L.w])}
function spawnSack(){const A=G.A;const p=freeSpot(A,24*A.u,[{x:G.g.x,y:G.g.y,r:80*A.u},...G.mud,...G.obst]);G.sack={x:p.x,y:p.y}}
function remap(oldA,A){const mx=x=>A.x+(x-oldA.x)/oldA.w*A.w,my=y=>A.y+(y-oldA.y)/oldA.h*A.h;const all=[G.g,...G.chickens,...G.kitties,...G.mud,...G.obst];if(G.corn)all.push(G.corn);if(G.sack)all.push(G.sack);
 for(const o of all){o.x=mx(o.x);o.y=my(o.y);if(o.r)o.r*=A.u/oldA.u}G.trail.forEach(p=>{p.x=mx(p.x);p.y=my(p.y)});G.hawk=null;G.g.v=null}
/* ---------- update ---------- */
function bump(why){const g=G.g;if(g.inv>0)return;G.hearts--;G.lost++;g.inv=1.6;K.sfx('bump');K.shake=8;K.float(why==='kitty'?'HISS!':'OOF!',g.x,g.y-80*G.A.u,'#ff6a6a',26);if(G.hearts<=0){G.state='lose';G.lt=1.2}}
function trailAt(d){const tr=G.trail;if(!tr.length)return{x:G.g.x,y:G.g.y};if(d<=tr[0].d)return tr[0];let lo=0,hi=tr.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(tr[m].d<d)lo=m;else hi=m}const a=tr[lo],b=tr[hi];const t=(d-a.d)/Math.max(1e-6,b.d-a.d);return{x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)}}
function scatterFrom(idx,cx,cy){const lost=G.line.splice(idx);if(!lost.length)return;K.sfx('scatter');K.float('BAWK!',lost[0].x,lost[0].y-50*G.A.u,'#fff',24);
 for(const c of lost){c.st='scared';c.t=1.6;const a=Math.atan2(c.y-cy,c.x-cx)+rand(-.6,.6);c.hd=a}}
function steerTo(o,tx,ty,turn,dt){const a=Math.atan2(ty-o.y,tx-o.x);let d=a-o.hd;d=Math.atan2(Math.sin(d),Math.cos(d));o.hd+=clamp(d,-turn*dt,turn*dt)}
function keepIn(o,A,m){const u=A.u;if(o.x<A.x+m||o.x>A.x+A.w-m||o.y<A.y+110*u||o.y>A.y+A.h-m){steerTo(o,A.x+A.w/2,A.y+A.h*.6,6,1/30)}}
function update(dt){const g=G.g,A=G.A,u=A.u,L=G.L;const cr=coopRect(A);
 if(g.inv>0)g.inv-=dt;
 // granny
 let d=g.th-g.hd;d=Math.atan2(Math.sin(d),Math.cos(d));g.hd+=clamp(d,-8*dt,8*dt);
 let v=Math.min(66,50+L.w*3+L.li*1.2)*u;for(const m of G.mud)if(Math.hypot(g.x-m.x,(g.y-m.y)*1.6)<m.r){v*=.55;break}
 g.v=g.v==null?v:lerp(g.v,v,Math.min(1,dt*3));v=g.v;
 const ox=g.x,oy=g.y;g.x+=Math.cos(g.hd)*v*dt;g.y+=Math.sin(g.hd)*v*dt;const c=Math.cos(g.hd);if(c>.2)g.f=1;else if(c<-.2)g.f=-1;
 const m=14*u;let hit=null;if(g.x<A.x+m||g.x>A.x+A.w-m||g.y<A.y+m||g.y>A.y+A.h-m)hit='fence';
 const inCoop=g.x>cr.x&&g.x<cr.x+cr.w&&g.y>cr.y&&g.y<cr.y+cr.h;
 for(const o of G.obst)if(Math.hypot(g.x-o.x,g.y-o.y)<o.r+10*u)hit='obst';
 if(Math.hypot(g.x-cr.door.x,g.y-cr.door.y)<cr.door.r&&!L.sup){deliver();g.hd=g.th=Math.PI/2}
 else if(inCoop)hit='coop';
 if(hit){g.x=clamp(ox,A.x+m,A.x+A.w-m);g.y=clamp(oy,A.y+m,A.y+A.h-m);if(hit==='coop')g.y=Math.max(g.y,cr.y+cr.h+2);g.hd+=Math.PI;g.th=g.hd;bump(hit)}
 const moved=Math.hypot(g.x-ox,g.y-oy);G.dist+=moved;G.trail.push({x:g.x,y:g.y,d:G.dist});while(G.trail.length>2&&G.trail[1].d<G.dist-1400*u)G.trail.shift();
 g.gait.L=25.6*u;g.gait.vw=70*u;g.gait.vr=140*u;g.gait.update(moved,dt);
 // line
 G.line.forEach((ch,i)=>{const p=trailAt(G.dist-(i+1)*26*u);const ox=ch.x;const mv=Math.hypot(p.x-ch.x,p.y-ch.y);ch.x=p.x;ch.y=p.y;if(Math.abs(ch.x-ox)>.02)ch.f=ch.x>ox?1:-1;ch.gait.L=14*u;ch.gait.vw=30*u;ch.gait.vr=60*u;ch.gait.update(mv,dt)});
 // chickens
 for(const ch of G.chickens){if(ch.st==='line'||ch.st==='coop')continue;const ox=ch.x,oy=ch.y;ch.t-=dt;let sp=16*u;
  if(ch.st==='scared'){sp=58*u;if(ch.t<=0){ch.st='wild';ch.t=1}}
  else if(ch.st==='come'){sp=55*u;steerTo(ch,g.x,g.y,6,dt)}
  else if(ch.t<=0){ch.hd+=rand(-1.4,1.4);ch.t=rand(1,2.6);if(Math.random()<.25){ch.t=rand(.6,1.4);ch.rest=1}else ch.rest=0}
  if(ch.rest&&ch.st==='wild')sp=0;
  ch.x+=Math.cos(ch.hd)*sp*dt;ch.y+=Math.sin(ch.hd)*sp*dt;const mm=18*u;
  if(ch.x<A.x+mm||ch.x>A.x+A.w-mm){ch.hd=Math.PI-ch.hd;ch.x=clamp(ch.x,A.x+mm,A.x+A.w-mm)}if(ch.y<cr.y+cr.h+20*u||ch.y>A.y+A.h-mm){ch.hd=-ch.hd;ch.y=clamp(ch.y,cr.y+cr.h+20*u,A.y+A.h-mm)}
  for(const o of G.obst){const dd=Math.hypot(ch.x-o.x,ch.y-o.y);if(dd<o.r+8*u){ch.x=o.x+(ch.x-o.x)/dd*(o.r+8*u);ch.y=o.y+(ch.y-o.y)/dd*(o.r+8*u);ch.hd+=Math.PI*.6}}
  const mv=Math.hypot(ch.x-ox,ch.y-oy);if(Math.abs(ch.x-ox)>.05)ch.f=ch.x>ox?1:-1;ch.gait.L=14*u;ch.gait.vw=30*u;ch.gait.vr=60*u;ch.gait.update(mv,dt);
  if(ch.st!=='scared'&&Math.hypot(ch.x-g.x,ch.y-g.y)<24*u){ch.st='line';G.line.push(ch);K.sfx('bawk');K.float('+1',ch.x,ch.y-40*u,'#ffe14d',24);K.burst(ch.x,ch.y-14*u,['#fff','#ffe9a8'],6,80,{g:60,life:.5,size:.7})}}
 // top up wild chickens if too few remain
 if(!L.sup){const avail=G.chickens.filter(c=>c.st!=='coop').length;if(G.coop+avail<L.need+1){const p=freeSpot(A,20*u,[{x:g.x,y:g.y,r:90*u},...G.obst]);const ch=mkChicken(A,p);G.chickens.push(ch);K.burst(p.x,p.y,['#fff'],8,60)}}
 // kitties
 for(const k of G.kitties){const ox=k.x,oy=k.y;k.t-=dt;let sp=30*u;
  if(k.st==='hungry'){sp=14*u;if(k.t<=0){k.hd+=rand(-1.5,1.5);k.t=rand(1.5,3)}}
  else if(k.st==='fed'){sp=0}
  else if(k.st==='flee'){sp=40*u;if(k.t<=0){k.st='prowl';k.t=2}}
  else if(k.st==='stalk'&&G.line.length){sp=36*u;const tg=G.line[G.line.length-1];steerTo(k,tg.x,tg.y,2.2,dt);if(k.t<=0){k.st='prowl';k.t=rand(2,4)}}
  else{if(k.t<=0){k.hd+=rand(-1.6,1.6);k.t=rand(1.5,3.5);if(G.line.length&&(L.w>=1||L.li>=3)&&Math.random()<.45){k.st='stalk';k.t=rand(3,5)}else k.st='prowl'}}
  k.x+=Math.cos(k.hd)*sp*dt;k.y+=Math.sin(k.hd)*sp*dt;const mm=22*u;
  if(k.x<A.x+mm||k.x>A.x+A.w-mm){k.hd=Math.PI-k.hd;k.x=clamp(k.x,A.x+mm,A.x+A.w-mm)}if(k.y<cr.y+cr.h+24*u||k.y>A.y+A.h-mm){k.hd=-k.hd;k.y=clamp(k.y,cr.y+cr.h+24*u,A.y+A.h-mm)}
  for(const o of [...G.obst,...G.mud]){const dd=Math.hypot(k.x-o.x,k.y-o.y);if(dd<o.r+12*u){k.x=o.x+(k.x-o.x)/dd*(o.r+12*u);k.y=o.y+(k.y-o.y)/dd*(o.r+12*u);k.hd+=Math.PI*.7}}
  const mv=Math.hypot(k.x-ox,k.y-oy);if(Math.abs(k.x-ox)>.05)k.f=k.x>ox?1:-1;k.gait.L=14*u;k.gait.vw=42*u;k.gait.vr=80*u;k.gait.update(mv,dt);
  if(L.sup){if(k.st==='hungry'&&g.carry&&Math.hypot(k.x-g.x,k.y-g.y)<30*u){k.st='fed';k.fed=1;g.carry=0;G.fed++;K.sfx('feed');K.float('PURR ♥',k.x,k.y-50*u,'#ff8ab0',26);K.burst(k.x,k.y-20*u,['#ff8ab0','#fff'],10,90,{g:0});if(G.fed<G.kitties.length)spawnSack()}continue}
  if(k.st==='flee')continue;
  if(Math.hypot(k.x-g.x,k.y-g.y)<22*u&&g.inv<=0){bump('kitty');k.st='flee';k.t=2;k.hd=Math.atan2(k.y-g.y,k.x-g.x);K.sfx('meow')}
  for(let i=0;i<G.line.length;i++){const ch=G.line[i];if(Math.hypot(k.x-ch.x,k.y-ch.y)<18*u){K.sfx('meow');K.float('MEOW!',k.x,k.y-46*u,'#ffb04a',22);scatterFrom(i,k.x,k.y);k.st='flee';k.t=2;k.hd=Math.atan2(k.y-ch.y,k.x-ch.x)+Math.PI;break}}}
 // supper sacks
 if(L.sup&&G.sack&&!g.carry&&Math.hypot(G.sack.x-g.x,G.sack.y-g.y)<26*u){g.carry=1;G.sack=null;K.sfx('corn');K.float('KITTY FOOD!',g.x,g.y-80*u,'#ffd700',22)}
 if(L.sup&&G.fed>=G.kitties.length&&G.state==='play'){G.state='win';G.wt=0;K.sfx('win')}
 // corn
 if(!L.sup){G.cornT-=dt;if(!G.corn&&G.cornT<=0){const p=freeSpot(A,20*u,[{x:g.x,y:g.y,r:100*u},...G.obst,...G.mud]);G.corn={x:p.x,y:p.y,t:9}}
  if(G.corn){G.corn.t-=dt;if(G.corn.t<=0){G.corn=null;G.cornT=10}else if(Math.hypot(G.corn.x-g.x,G.corn.y-g.y)<24*u){K.sfx('corn');K.float('CORN! HERE CHICK-CHICK!',g.x,g.y-80*u,'#ffd700',22);for(const ch of G.chickens)if((ch.st==='wild'||ch.st==='scared')&&Math.hypot(ch.x-g.x,ch.y-g.y)<170*u)ch.st='come';G.corn=null;G.cornT=13}}}
 // hawk
 G.hawkT-=dt;if(G.hawkT<=0&&!G.hawk){const fromL=Math.random()<.5;const y=rand(A.y+150*u,A.y+A.h-60*u);G.hawk={x:fromL?A.x-60*u:A.x+A.w+60*u,y,vx:(fromL?1:-1)*75*u,warn:1.2,y2:y+rand(-80,80)*u};K.sfx('hawk')}
 if(G.hawk){const h=G.hawk;if(h.warn>0)h.warn-=dt;else{h.x+=h.vx*dt;h.y=lerp(h.y,h.y2,dt*.3);for(let i=0;i<G.line.length;i++){const ch=G.line[i];if(Math.hypot(ch.x-h.x,(ch.y-h.y)*1.4)<30*u){scatterFrom(i,h.x,h.y);break}}if(h.x<A.x-90*u||h.x>A.x+A.w+90*u){G.hawk=null;G.hawkT=rand(7,10)-L.li*.4}}}
 if(G.state==='play'&&!L.sup&&G.coop>=L.need){G.state='win';G.wt=0;K.sfx('win')}}
function deliver(){const n=G.line.length;if(!n)return;G.line.forEach(c=>{c.st='coop';c.alpha=1});G.coop+=n;G.line=[];K.sfx('coop');K.float(n>1?n+' CHICKENS HOME!':'1 CHICKEN HOME!',G.g.x,G.g.y-90*G.A.u,'#9be05a',26);K.burst(G.g.x,G.g.y-60*G.A.u,['#ffd700','#fff','#9be05a'],20,200)}
/* ---------- QA bot ---------- */
function bot(){const g=G.g,A=G.A,u=A.u,L=G.L;const cr=coopRect(A);let tx,ty;
 if(L.sup){if(g.carry){const k=G.kitties.filter(k=>!k.fed).sort((a,b)=>Math.hypot(a.x-g.x,a.y-g.y)-Math.hypot(b.x-g.x,b.y-g.y))[0];if(k){tx=k.x;ty=k.y}}else if(G.sack){tx=G.sack.x;ty=G.sack.y}}
 else{const rem=L.need-G.coop;const wild=G.chickens.filter(c=>c.st==='wild'||c.st==='come').sort((a,b)=>Math.hypot(a.x-g.x,a.y-g.y)-Math.hypot(b.x-g.x,b.y-g.y));
  if(G.line.length>=Math.min(rem,3)||(!wild.length&&G.line.length)){tx=cr.door.x;ty=cr.door.y;if(g.y>cr.door.y+30*u&&Math.abs(g.x-cr.door.x)>20*u)ty=cr.door.y+50*u}
  else if(G.corn&&Math.hypot(G.corn.x-g.x,G.corn.y-g.y)<160*u){tx=G.corn.x;ty=G.corn.y}else if(wild[0]){tx=wild[0].x;ty=wild[0].y}}
 if(tx==null){tx=A.x+A.w/2;ty=A.y+A.h*.6}
 let a=Math.atan2(ty-g.y,tx-g.x);
 const look=(ang,dd)=>{const px=g.x+Math.cos(ang)*dd,py=g.y+Math.sin(ang)*dd;const m=26*u;if(px<A.x+m||px>A.x+A.w-m||py<A.y+m||py>A.y+A.h-m)return true;if(px>cr.x-10*u&&px<cr.x+cr.w+10*u&&py<cr.y+cr.h+6*u&&!(Math.abs(px-cr.door.x)<cr.door.r&&py>cr.y+cr.h-4*u))return true;for(const o of G.obst)if(Math.hypot(px-o.x,py-o.y)<o.r+20*u)return true;if(!L.sup)for(const k of G.kitties)if(k.st!=='flee'&&Math.hypot(px-k.x,py-k.y)<36*u)return true;return false};
 if(look(a,40*u)||look(a,22*u)){for(const dA of [.5,-.5,1,-1,1.6,-1.6,2.3,-2.3,3]){if(!look(a+dA,40*u)&&!look(a+dA,22*u)){a+=dA;break}}}
 g.th=a}
/* ---------- drawing ---------- */
function drawFence(A){const u=A.u,col=WORLDS[G?G.wi:0].fence;X.save();X.strokeStyle='rgba(0,0,0,.25)';X.lineWidth=3;X.strokeRect(A.x-4,A.y-4,A.w+8,A.h+8);
 const post=(x,y)=>{X.fillStyle=col;X.fillRect(x-3.5*u,y-12*u,7*u,14*u);X.beginPath();X.moveTo(x-3.5*u,y-12*u);X.lineTo(x,y-16*u);X.lineTo(x+3.5*u,y-12*u);X.fill()};
 X.fillStyle=col;const step=16*u;for(let x=A.x;x<=A.x+A.w;x+=step){post(x,A.y-2);post(x,A.y+A.h+10*u)}for(let y=A.y;y<=A.y+A.h;y+=step){post(A.x-4,y);post(A.x+A.w+4,y)}
 X.fillRect(A.x,A.y-9*u,A.w,3*u);X.fillRect(A.x,A.y+A.h+3*u,A.w,3*u);X.restore()}
function drawCoop(A){const cr=coopRect(A),u=A.u;const x=cr.x,y=cr.y,w=cr.w,h=cr.h;
 X.fillStyle='rgba(0,0,0,.2)';X.fillRect(x+6*u,y+h-4*u,w,8*u);X.fillStyle='#c8342e';X.fillRect(x,y+h*.3,w,h*.7);X.fillStyle='#8a1e1a';X.beginPath();X.moveTo(x-8*u,y+h*.32);X.lineTo(x+w/2,y-6*u);X.lineTo(x+w+8*u,y+h*.32);X.closePath();X.fill();
 X.strokeStyle='#fff';X.lineWidth=3*u;X.strokeRect(x+3*u,y+h*.32,w-6*u,h*.66);X.fillStyle='#fff';K.rr(x+w/2-30*u,y+h*.1,60*u,18*u,4*u);X.fill();K.text('COOP',x+w/2,y+h*.1+9.5*u,13*u,'#c8342e');
 X.fillStyle='#3a1a10';K.rr(x+w/2-15*u,y+h*.55,30*u,h*.45,6*u);X.fill();X.strokeStyle='#fff';X.lineWidth=2*u;X.beginPath();X.moveTo(x+w/2-15*u,y+h*.55);X.lineTo(x+w/2+15*u,y+h);X.moveTo(x+w/2+15*u,y+h*.55);X.lineTo(x+w/2-15*u,y+h);X.stroke();
 if(!G.L.sup){const d=cr.door;X.globalAlpha=.35+.25*Math.sin(RT*4);X.fillStyle='#ffe14d';X.beginPath();X.ellipse(d.x,d.y,d.r,d.r*.5,0,0,TAU);X.fill();X.globalAlpha=1;K.text('▲',d.x,d.y+2*u,14*u,'#fff',{stroke:'#8a5a00',lw:3})}
 const nx=x+w+14*u;K.text(G.L.sup?'':G.coop+'/'+G.L.need,nx+18*u,y+h*.65,18*u,'#fff',{stroke:'#000',lw:4})}
function drawObst(o,u){if(o.k==='pumpkin'){X.fillStyle='#e8781a';for(let i=-1;i<=1;i++){X.beginPath();X.ellipse(o.x+i*o.r*.45,o.y-o.r*.7,o.r*.55,o.r*.7,0,0,TAU);X.fill()}X.fillStyle='#4a6a1a';X.fillRect(o.x-2*u,o.y-o.r*1.5,4*u,6*u)}
 else if(o.k==='hay'){X.fillStyle='#e0c060';K.rr(o.x-o.r,o.y-o.r*1.3,o.r*2,o.r*1.4,4*u);X.fill();X.strokeStyle='#b0903a';X.lineWidth=2*u;for(let i=1;i<4;i++){X.beginPath();X.moveTo(o.x-o.r,o.y-o.r*1.3+i*o.r*.35);X.lineTo(o.x+o.r,o.y-o.r*1.3+i*o.r*.35);X.stroke()}}
 else{X.fillStyle='#fff';X.beginPath();X.arc(o.x,o.y-o.r*.6,o.r*.8,0,TAU);X.arc(o.x,o.y-o.r*1.6,o.r*.55,0,TAU);X.fill();X.fillStyle='#222';X.beginPath();X.arc(o.x-o.r*.18,o.y-o.r*1.7,o.r*.07,0,TAU);X.arc(o.x+o.r*.18,o.y-o.r*1.7,o.r*.07,0,TAU);X.fill();X.fillStyle='#f08a1a';X.beginPath();X.moveTo(o.x,o.y-o.r*1.58);X.lineTo(o.x+o.r*.45,o.y-o.r*1.52);X.lineTo(o.x,o.y-o.r*1.46);X.fill();X.fillStyle='#e83a3a';X.fillRect(o.x-o.r*.5,o.y-o.r*1.2,o.r,o.r*.18)}}
function drawPlay(){const A=G.A,u=A.u,W=K.W,H=K.H,s=K.safe;bg(G.wi,0);
 X.save();if(K.shake>0)X.translate(rand(-K.shake,K.shake)*.4,rand(-K.shake,K.shake)*.4);
 X.fillStyle='rgba(0,0,0,.12)';X.fillRect(0,0,W,A.y-14*u);
 for(const m of G.mud){X.fillStyle='#6a4a2a';X.beginPath();X.ellipse(m.x,m.y,m.r,m.r*.62,0,0,TAU);X.fill();X.fillStyle='rgba(255,255,255,.18)';X.beginPath();X.ellipse(m.x-m.r*.25,m.y-m.r*.15,m.r*.35,m.r*.15,0,0,TAU);X.fill()}
 drawFence(A);drawCoop(A);
 if(G.corn){const c=G.corn;const b=Math.sin(RT*5)*2*u;X.fillStyle='#c9a05a';K.rr(c.x-11*u,c.y-22*u+b,22*u,22*u,5*u);X.fill();X.fillStyle='#ffd23f';for(let i=0;i<5;i++){X.beginPath();X.arc(c.x-6*u+i*3*u,c.y-22*u+b,2.4*u,0,TAU);X.fill()}K.text('CORN',c.x,c.y-10*u+b,7*u,'#5a3a10')}
 if(G.sack){const c=G.sack;const b=Math.sin(RT*5)*2*u;X.fillStyle='#4a8ad0';K.rr(c.x-12*u,c.y-26*u+b,24*u,26*u,5*u);X.fill();K.text('🐟',c.x,c.y-13*u+b,13*u)}
 // depth-sorted actors
 const acts=[];acts.push({y:G.g.y,d:()=>drawGranny(G.g.x,G.g.y,G.g.f,G.g.gait.pose(),u,{carry:G.g.carry,alpha:G.g.inv>0&&Math.sin(RT*30)>0?.45:1})});
 for(const c of G.chickens)if(c.st!=='coop')acts.push({y:c.y,d:()=>drawChicken(c,u)});
 for(const k of G.kitties)acts.push({y:k.y,d:()=>drawKitty(k,u)});for(const o of G.obst)acts.push({y:o.y,d:()=>drawObst(o,u)});
 acts.sort((a,b)=>a.y-b.y).forEach(a=>a.d());
 if(G.hawk){const h=G.hawk;if(h.warn>0){const ex=h.vx>0?A.x+20*u:A.x+A.w-20*u;K.text('⚠',ex,h.y,30*u,'#ffd400',{stroke:'#000',lw:4})}else{X.fillStyle='rgba(0,0,0,.28)';X.beginPath();X.ellipse(h.x,h.y,34*u,12*u,0,0,TAU);X.fill();const fl=Math.sin(RT*8)*8*u;X.beginPath();X.moveTo(h.x-40*u,h.y-fl);X.quadraticCurveTo(h.x,h.y-14*u,h.x+40*u,h.y-fl);X.quadraticCurveTo(h.x,h.y+4*u,h.x-40*u,h.y-fl);X.fill()}}
 K.drawFx();X.restore();drawHUD();
 if(G.banner>0){X.globalAlpha=Math.min(1,G.banner*2);const L=G.L;const bw=Math.min(W-40,520),by=K.land?H*.3:H*.36;X.fillStyle='rgba(30,15,40,.85)';K.rr(W/2-bw/2,by,bw,100,18);X.fill();X.strokeStyle=WORLDS[L.w].acc;X.lineWidth=3;X.stroke();
  K.text(L.sup?'KITTY SUPPER TIME!':'LEVEL '+L.label,W/2,by+32,30,'#fff',{stroke:'#000',lw:5,max:bw-20});K.text(L.sup?'Feed all '+L.kitties+' hungry kitties!':'Corral '+L.need+' chickens into the coop!',W/2,by+72,22,'#ffd23f',{max:bw-20});X.globalAlpha=1}
 const hint=hintText();if(hint&&G.state==='play'&&G.banner<=0){const bw=Math.min(W-30,560);const lines=K.wrap(hint,bw-30,20);const bh=lines.length*25+18;const by=H-s.b-bh-(K.land?8:20);X.fillStyle='rgba(30,15,40,.78)';K.rr(W/2-bw/2,by,bw,bh,14);X.fill();K.para(hint,W/2,by+21,bw-30,20,'#fff',{lh:1.25,w:700})}
 if(G.state==='lose'){X.fillStyle='rgba(120,0,0,.3)';X.fillRect(0,0,W,H);K.text('OH NO, GRANNY!',W/2,H*.42,40,'#fff',{stroke:'#7a0000',lw:8})}
 if(G.state==='pause')drawPause()}
function hintText(){const L=G.L;if(L.i===0){if(G.t<7)return 'Swipe or drag to steer Granny. Or tap where you want her to go!';if(G.coop===0&&G.line.length===0)return 'Walk into a chicken and it waddles after Granny. Bawk!';if(G.coop===0&&G.line.length>0)return 'Now lead your line into the glowing coop door at the top!';return null}
 if(L.sup&&G.t<6)return 'Grab the blue bag of kitty food, then walk to a hungry kitty to feed it.';if(L.li===0&&G.t<6)return WORLDS[L.w].tip;return null}
function heart(x,y,r,on){X.fillStyle=on?'#ff3a5a':'rgba(255,255,255,.3)';X.beginPath();X.moveTo(x,y+r*.9);X.bezierCurveTo(x-r*1.3,y,x-r*.9,y-r*1.1,x,y-r*.35);X.bezierCurveTo(x+r*.9,y-r*1.1,x+r*1.3,y,x,y+r*.9);X.fill();X.strokeStyle='rgba(0,0,0,.5)';X.lineWidth=2;X.stroke()}
function drawHUD(){const W=K.W,s=K.safe,L=G.L;const y=s.t+8;X.fillStyle='rgba(60,30,20,.75)';K.rr(s.l+8,y,Math.min(W-90-s.l-s.r,K.land?470:330),50,14);X.fill();
 for(let i=0;i<3;i++)heart(s.l+30+i*28,y+25,11,i<G.hearts);let x=s.l+30+3*28+4;
 if(L.sup){K.text('FED '+G.fed+'/'+G.kitties.length,x,y+25,22,'#fff',{align:'left',stroke:'#000',lw:3})}
 else{K.text('COOP '+G.coop+'/'+L.need,x,y+25,22,G.coop>=L.need?'#9be05a':'#fff',{align:'left',stroke:'#000',lw:3});if(K.land||W>380)K.text('LINE '+G.line.length,x+(K.land?150:132),y+25,20,'#ffe14d',{align:'left',stroke:'#000',lw:3})}
 if(K.land)K.text(L.label,s.l+430,y+25,20,'#ffd23f');
 K.button('pause',W-s.r-62,s.t+6,54,54,'II',{color:'#7b5ea7',px:24,nofocus:1,cb:()=>Play.pause()})}
function drawPause(){const W=K.W,H=K.H;X.fillStyle='rgba(20,10,30,.72)';X.fillRect(0,0,W,H);K.text('PAUSED',W/2,H*.2,42,'#fff',{stroke:'#000',lw:6});const bw=Math.min(300,W-60),bh=58;let y=H*.3;
 K.button('resume',W/2-bw/2,y,bw,bh+6,'▶ RESUME',{color:'#2fae4a',px:26,cb:()=>Play.resume()});y+=bh+18;
 K.button('restart',W/2-bw/2,y,bw,bh,'↻ RESTART',{color:'#3a7ac8',px:22,cb:()=>startLevel(G.L.i)});y+=bh+12;
 K.button('quit',W/2-bw/2,y,bw,bh,'◀ MAP',{color:'#6a5a4a',px:22,cb:()=>{G=null;K.go(Map)}});y+=bh+12;
 K.button('snd',W/2-bw/2,y,bw,bh,AU.muted?'🔇 SOUND OFF':'🔊 SOUND ON',{color:'#7b5ea7',px:20,cb:()=>{AU.muted=!AU.muted;AU.apply();save.muted=AU.muted;persist()}})}
/* ---------- play scene + input ---------- */
let TP=null;
function finish(win){const g=G;g.state='done';g.won=win;Play.menu=false;const L=g.L;
 if(win){let st=1;if(g.lost===0)st++;if(g.t<=g.par)st++;g.stars=st;save.stars[L.i]=Math.max(save.stars[L.i]||0,st);save.unlocked=Math.max(save.unlocked,Math.min(30,L.i+2));save.chickens+=g.coop;persist()}
 setTimeout(()=>{if(G===g)K.go(Result)},600)}
const Play={menu:false,primary:'resume',enter(){this.menu=false;K.focus=null;TP=null},
 resize(){if(!G)return;const A=arena();if(G.A&&(A.w!==G.A.w||A.h!==G.A.h||A.x!==G.A.x||A.y!==G.A.y)){remap(G.A,A);G.A=A}},
 down(p){if(!G||G.state!=='play')return;TP={p,ax:p.x,ay:p.y}},
 move(p){if(!TP||TP.p!==p||G.state!=='play')return;const dx=p.x-TP.ax,dy=p.y-TP.ay;if(Math.hypot(dx,dy)>26){G.g.th=Math.atan2(dy,dx);TP.ax=p.x;TP.ay=p.y;TP.steered=1}},
 up(p){if(!TP||TP.p!==p)return;if(!TP.steered&&G&&G.state==='play'){const g=G.g;if(Math.hypot(p.x-g.x,p.y-g.y)>12)g.th=Math.atan2(p.y-g.y,p.x-g.x)}TP=null},
 pause(){if(G&&G.state==='play'){G.state='pause';this.menu=true;K.focus='resume';TP=null}},
 back(){if(G.state==='pause')this.resume();else this.pause()},
 resume(){G.state='play';this.menu=false;K.focus=null},
 update(dt){const g=G;if(!g)return;RT+=dt;const P=K.pad;
  if(g.state==='pause')return;
  if(P.pr.start||K.kp.Escape||K.kp.KeyP){if(g.state==='play'){this.pause();return}}
  if(P.pr.select){AU.muted=!AU.muted;AU.apply();save.muted=AU.muted;persist()}
  K.updFx(dt);if(g.banner>0)g.banner-=dt;
  if(g.state==='play'){g.t+=dt;
   const k=K.keys;let kx=(k.ArrowRight||k.KeyD?1:0)-(k.ArrowLeft||k.KeyA?1:0),ky=(k.ArrowDown||k.KeyS?1:0)-(k.ArrowUp||k.KeyW?1:0);
   if(P.on){if(Math.hypot(P.ax.x,P.ax.y)>.4){kx=P.ax.x;ky=P.ax.y}if(P.held.left)kx=-1;if(P.held.right)kx=1;if(P.held.up)ky=-1;if(P.held.down)ky=1}
   if(kx||ky)g.g.th=Math.atan2(ky,kx);
   if(window.__KC&&__KC.bot)bot();update(dt)}
  else if(g.state==='win'){g.wt+=dt;if(g.wt>1.6)finish(true);K.updFx(0)}
  else if(g.state==='lose'){g.lt-=dt;if(g.lt<=0)finish(false)}},
 draw(){if(G)drawPlay()}};
/* ---------- result ---------- */
const STILL=new K.Gait({leg:20});
function actor(kind,x,y,f,col,extra){return Object.assign({x,y,f,col,gait:STILL,st:'idle'},extra||{})}
const Result={menu:true,primary:'next',enter(){this.t=0;K.music.play(SONG_T);if(G.won)for(let i=0;i<G.stars;i++)setTimeout(()=>K.sfx('star'),400+i*300);this.primary=G.won?'next':'again'},update(dt){RT+=dt;this.t+=dt;K.updFx(dt)},back(){G=null;K.go(Map)},
 draw(){const g=G,W=K.W,H=K.H,s=K.safe,land=K.land;bg(g.wi,.4);
  const cx=land?W*.62:W/2;const sc=land?Math.min(2.4,(H-s.t-s.b)/90):Math.min(2.8,W/140);const hx=land?W*.2:W/2,hy=land?H*.8:s.t+40+64*sc;
  const hop=g.won?Math.abs(Math.sin(this.t*5))*10:0;
  drawGranny(hx,hy-hop,1,g.won?{legs:[{hip:.15,knee:.2},{hip:-.15,knee:.2}],arms:[{sh:2.7,el:.2},{sh:2.5,el:.3}],bob:0}:{legs:[{hip:.05,knee:.08},{hip:-.05,knee:.08}],arms:[{sh:.2,el:1.2},{sh:-.1,el:.9}],bob:0},sc*.9);
  if(g.won){const sm=sc*.9;if(g.L.sup){drawKitty(actor('k',hx+44*sm,hy,-1,'#f0902a',{fed:1}),sm*.8)}else{drawChicken(actor('c',hx+40*sm,hy-Math.abs(Math.sin(this.t*5+1))*6,-1,0),sm*.8);drawChicken(actor('c',hx-40*sm,hy-Math.abs(Math.sin(this.t*5+2))*6,1,2),sm*.8)}}
  K.charRects.push({x:hx-62*sc*.6,y:hy-70*sc,w:124*sc*.6,h:72*sc,name:'granny'});
  let y=land?s.t+56:hy+38;const mw=land?W*.6:W-30;
  if(g.won){K.text(g.L.sup?'ALL KITTIES FED!':'ALL CHICKENS HOME!',cx,y,34,'#ffd700',{stroke:'#000',lw:7,max:mw});y+=54;for(let j=0;j<3;j++){const on=j<g.stars&&this.t>.4+j*.3;K.text('★',cx+(j-1)*56,y,54,on?'#ffd700':'rgba(255,255,255,.25)',{stroke:'#000',lw:4})}y+=46;
   K.text((g.L.sup?'Kitties fed: '+g.fed:'Chickens home: '+g.coop)+'   Time: '+Math.round(g.t)+'s',cx,y,22,'#fff',{stroke:'#000',lw:4,max:mw});y+=32;
   K.text('★ finish  ★ no hearts lost  ★ under '+g.par+'s',cx,y,18,'#cfe8ff',{stroke:'#000',lw:3,max:mw});y+=22}
  else{K.text('OUT OF HEARTS!',cx,y,38,'#ff6a6a',{stroke:'#000',lw:7,max:mw});y+=50;K.para('Steer early so Granny turns before the fence, and keep your chicken line away from the kitties!',cx,y,land?W*.5:W-60,20,'#fff',{stroke:'#000',lw:4});y+=76}
  const bw=Math.min(150,((land?W*.62:W)-50)/3),bh=60;const bx=cx-(bw*3+20)/2;const by=Math.min(H-s.b-bh-16,y+14);const last=g.L.i===29;
  K.button('map',bx,by,bw,bh,'◀ MAP',{color:'#6a5a4a',px:20,cb:()=>{G=null;K.go(Map)}});
  K.button('again',bx+bw+10,by,bw,bh,'↻ AGAIN',{color:'#3a7ac8',px:20,cb:()=>startLevel(g.L.i)});
  K.button('next',bx+2*(bw+10),by,bw,bh,last?'THE END ▶':'NEXT ▶',{color:'#2fae4a',px:20,dis:!g.won,cb:()=>{if(last){G=null;K.go(new K.Story(ENDING,()=>K.go(Title),{go:'THE END',px:20,bg:()=>bg(4,.3)}))}else{const n=g.L.i+1;G=null;K.go(Card,n)}}});
  K.drawFx()}};
/* ---------- title ---------- */
const Title={menu:true,primary:'play',enter(){G=null;K.music.play(SONG_T)},update(dt){RT+=dt;K.updFx(dt)},back(){},
 draw(){const W=K.W,H=K.H,s=K.safe,land=K.land;bg(0,.12);
  const cx=land?W*.3:W/2;const tY=land?s.t+66:s.t+100;const tp=land?Math.min(42,W*.044):Math.min(44,W*.1);
  K.text("KITTY'S",cx,tY-tp*1.05,tp*.75,'#fff',{stroke:'#5a2a00',lw:6});K.text('CHICKEN CORRAL',cx,tY,tp,'#ffd23f',{stroke:'#5a2a00',lw:8,max:land?W*.56:W-24});K.text('2',cx,tY+tp*1.05,tp*1.2,'#ff7ab0',{stroke:'#5a2a00',lw:8,glow:'#ffb0d0'});
  K.text('THE GREAT ROUNDUP',cx,tY+tp*1.95,tp*.52,'#fff',{stroke:'#2a5a1a',lw:5});
  const cs=land?Math.min(1.8,(H-s.b-(tY+tp*2.5))/70):Math.min(2.3,W/175);const fy=land?H-s.b-14:Math.min(H*.6,tY+tp*2.5+66*cs+8);const b=Math.sin(RT*2)*.6;
  const gx=cx-(land?W*.06:W*.04);
  drawGranny(gx,fy,1,{legs:[{hip:.1,knee:.12},{hip:-.08,knee:.1}],arms:[{sh:2.4+Math.sin(RT*3)*.15,el:.3},{sh:-.1,el:.5}],bob:b},cs);
  const c1x=gx+42*cs,c2x=gx+72*cs,kx=gx-48*cs;
  drawChicken(actor('c',c1x,fy,-1,0),cs);drawChicken(actor('c',c2x,fy,-1,2),cs*.95);drawKitty(actor('k',kx,fy,1,'#f0902a'),cs);
  K.charRects.push({x:gx-24*cs,y:fy-66*cs,w:48*cs,h:66*cs,name:'granny'},{x:c1x-10*cs,y:fy-30*cs,w:46*cs+32*cs,h:30*cs,name:'chickens'},{x:kx-16*cs,y:fy-26*cs,w:32*cs,h:26*cs,name:'kitty'});
  const tot=Object.values(save.stars).reduce((a,b)=>a+b,0);
  let bx,by,bw,bh=58,gap=10;if(land){bw=Math.min(310,W*.34);bx=W*.68-bw/2+W*.03;by=Math.max(s.t+16,H/2-(bh*4+gap*3+30)/2)}else{bw=Math.min(330,W-50);bx=(W-bw)/2;by=Math.max(fy+16,H-s.b-(bh*4+gap*3)-56)}
  K.button('play',bx,by,bw,bh+8,save.unlocked>1?'▶ CONTINUE':'▶ PLAY',{color:'#d8342a',px:28,cb:()=>{if(!save.seenIntro){save.seenIntro=true;persist();K.go(new K.Story(STORY,()=>K.go(Map),{px:20,bg:()=>bg(0,.3)}))}else K.go(Map)}});by+=bh+8+gap;
  const hw=(bw-gap)/2;K.button('levels',bx,by,hw,bh,'LEVELS',{color:'#2f62c8',px:22,cb:()=>K.go(Map)});K.button('how',bx+hw+gap,by,hw,bh,'HOW TO PLAY',{color:'#2fae4a',px:19,cb:()=>K.go(How)});by+=bh+gap;
  K.button('story',bx,by,hw,bh,'STORY',{color:'#7a5ad0',px:22,cb:()=>K.go(new K.Story(STORY,()=>K.go(Title),{px:20,bg:()=>bg(0,.3)}))});
  K.button('snd',bx+hw+gap,by,hw,bh,AU.muted?'🔇 OFF':'🔊 ON',{color:'#6a5a4a',px:20,cb:()=>{AU.muted=!AU.muted;AU.apply();save.muted=AU.muted;persist()}});by+=bh+gap;
  K.text('★ '+tot+' / 90     Chickens home: '+save.chickens,bx+bw/2,by+16,19,'#fff',{stroke:'#000',lw:4,max:bw});
  K.logo('tl');K.drawFx()}};
/* ---------- story ---------- */
function panel(wi,fn){return(x,y,w,h,t)=>{X.save();X.translate(x,y);const im=K.img[WORLDS[wi].img];if(im&&im.naturalWidth){const sc=Math.max(w/im.naturalWidth,h/im.naturalHeight);X.drawImage(im,(w-im.naturalWidth*sc)/2,(h-im.naturalHeight*sc)/2,im.naturalWidth*sc,im.naturalHeight*sc)}else{X.fillStyle='#5cae4a';X.fillRect(0,0,w,h)}fn(w,h,t);X.restore()}}
const SG=new K.Gait({leg:25.6,walk:70,run:140});let sgT=0;const SC=new K.Gait({leg:14,walk:30,run:70});
function storyWalk(t,v){const dt=Math.max(0,Math.min(.05,t-sgT));sgT=t;SG.update(v*dt,dt);SC.update(v*dt,dt);return SG.pose()}
const STORY=[
 {draw:panel(0,(w,h,t)=>{const sc=w/150;drawGranny(w*.5,h*.8,1,{legs:[{hip:.1,knee:.12},{hip:-.08,knee:.1}],arms:[{sh:2.6,el:.3},{sh:-.1,el:.5}],bob:0},sc);K.text('OH MY!',w*.5,h*.15,w*.11,'#ffd23f',{stroke:'#5a2a00',lw:5})}),t:"Granny Kitty forgot to latch the coop last night, and now every chicken on the farm is out running loose!"},
 {draw:panel(1,(w,h,t)=>{const sc=w/160;for(let i=0;i<4;i++){const c=actor('c',w*(.2+i*.2),h*(.6+(i%2)*.15)-Math.abs(Math.sin(t*6+i))*6*sc,i%2?-1:1,i);c.st='scared';drawChicken(c,sc)}}),t:'Chickens are in the sunflowers, in the mud and in the pumpkin patch. And the barn kitties are licking their lips...'},
 {draw:panel(2,(w,h,t)=>{const sc=w/170;SG.L=25.6*sc*.9;SG.vw=70*sc*.9;SG.vr=140*sc*.9;SC.L=14*sc;SC.vw=30*sc;SC.vr=60*sc;const p=storyWalk(t,55*sc*.6);const span=w+80*sc;const x=((t*55*sc*.6)%span)-40*sc;drawGranny(x,h*.8,1,p,sc*.9);for(let i=0;i<3;i++){const c=actor('c',x-(28+i*24)*sc,h*.8,1,i+1);c.gait=SC;drawChicken(c,sc)}}),t:"Granny never stops walking. Steer her into a chicken and it waddles right behind her. Lead the whole line into the coop!"},
 {draw:panel(3,(w,h,t)=>{const sc=w/150;drawKitty(actor('k',w*.35,h*.78,1,'#f0902a'),sc*1.2);drawKitty(actor('k',w*.68,h*.82,-1,'#9a9aa8'),sc*1.2);K.text('MEOW?',w*.5,h*.2,w*.1,'#ff8ab0',{stroke:'#000',lw:5})}),t:"Keep the kitties away from your line, dodge the fence, and at the end of every farm, it's Kitty Supper Time!"}];
const ENDING=[
 {draw:panel(4,(w,h,t)=>{const sc=w/160;for(let i=0;i<5;i++)drawChicken(actor('c',w*(.15+i*.17),h*.8-Math.abs(Math.sin(t*5+i))*6*sc,i%2?-1:1,i),sc)}),t:'Every last chicken is safe and warm in the coop, just in time for Christmas!'},
 {draw:panel(4,(w,h,t)=>{const sc=w/150;drawGranny(w*.5,h*.82,1,{legs:[{hip:.1,knee:.12},{hip:-.08,knee:.1}],arms:[{sh:2.7,el:.2},{sh:2.5,el:.3}],bob:0},sc);drawKitty(actor('k',w*.22,h*.84,1,'#f0902a',{fed:1}),sc);drawKitty(actor('k',w*.8,h*.84,-1,'#3a3a3a',{fed:1}),sc)}),t:'The kitties are full, Granny has her slippers on, and the coop door is latched tight. Merry Christmas!'},
 {draw:panel(0,(w,h,t)=>{K.text('THE END',w/2,h*.3,w*.14,'#ffd23f',{stroke:'#5a2a00',lw:6});K.text('Thanks for playing!',w/2,h*.5,w*.075,'#fff',{stroke:'#000',lw:4})}),t:'Thanks for playing! Go back for any stars you missed.'}];
/* ---------- map ---------- */
const Map={menu:true,primary:'lv0',enter(){K.music.play(SONG_T);const n=Math.min(save.unlocked,30)-1;this.wi=Math.floor(n/6);this.primary='lv'+n;K.focus='lv'+n},update(dt){RT+=dt;K.updFx(dt)},back(){K.go(Title)},
 draw(){const W=K.W,H=K.H,s=K.safe,land=K.land,wi=this.wi,w=WORLDS[wi];bg(wi,.3);
  K.button('back',s.l+10,s.t+10,110,52,'◀ BACK',{color:'#6a5a4a',px:20,cb:()=>K.go(Title)});
  const tY=s.t+(land?36:100);K.text('FARM '+(wi+1),W/2,tY-(land?0:32),land?22:24,'#fff',{stroke:'#000',lw:5});K.text(w.n,W/2,tY+(land?28:0),land?32:36,w.tint,{stroke:'#000',lw:6,max:W-150});
  const ab=54;const ay=land?H*.44:tY+56;
  K.button('wl',s.l+10,ay,ab,ab+20,'◀',{color:'#3a7ac8',dis:wi===0,px:28,cb:()=>{this.wi--;K.focus='lv'+this.wi*6}});
  K.button('wr',W-s.r-10-ab,ay,ab,ab+20,'▶',{color:'#3a7ac8',dis:wi===4,px:28,cb:()=>{this.wi++;K.focus='lv'+this.wi*6}});
  const cols=land?6:3,rows=land?1:2,gap=12;const aw=land?W-s.l-s.r-ab*2-80:W-48;const bw=Math.min(land?120:118,(aw-(cols-1)*gap)/cols),bh=land?104:112;
  const gx=(W-(cols*bw+(cols-1)*gap))/2,gy=land?H*.36:ay+ab+50;
  for(let k=0;k<6;k++){const L=LEVELS[wi*6+k],c=k%cols,r=Math.floor(k/cols),x=gx+c*(bw+gap),y=gy+r*(bh+gap),open=L.i<save.unlocked,st=save.stars[L.i]||0;
   K.button('lv'+L.i,x,y,bw,bh,'',{color:L.sup?'#c84a8a':open?'#2c7a4a':'#4a4f6a',dis:!open,cb:()=>K.go(Card,L.i),draw:(x,y,w,h)=>{
    K.text(L.sup?'🐱 SUPPER':L.label,x+w/2,y+h*.36,L.sup?20:32,'#fff',{stroke:'rgba(0,0,0,.4)',lw:4,max:w-8});if(!open)K.text('🔒',x+w/2,y+h*.74,24);else for(let j=0;j<3;j++)K.text('★',x+w/2+(j-1)*24,y+h*.74,24,j<st?'#ffd700':'rgba(255,255,255,.3)',{stroke:'rgba(0,0,0,.4)',lw:3})}})}
  const ty=land?H-s.b-34:gy+rows*(bh+gap)+34;const locked=save.unlocked<=wi*6;K.para(locked?'Finish the farm before to unlock '+w.n+'.':w.tip,W/2,ty,Math.min(W-60,600),19,'#fff',{stroke:'rgba(0,0,0,.6)',lw:4,center:true,w:700});
  if(!land){const sc=2.2;const fy=Math.min(H-s.b-30,ty+80+64*sc);drawGranny(W/2,fy,1,{legs:[{hip:.08,knee:.12},{hip:-.08,knee:.12}],arms:[{sh:.2,el:.6},{sh:-.1,el:.4}],bob:Math.sin(RT*2)*.5},sc);K.charRects.push({x:W/2-24*sc,y:fy-66*sc,w:48*sc,h:66*sc,name:'granny'})}
  K.drawFx()}};
/* ---------- level card ---------- */
const Card={menu:true,primary:'go',enter(i){this.i=i},update(dt){RT+=dt},back(){K.go(Map)},
 draw(){const W=K.W,H=K.H,s=K.safe,L=LEVELS[this.i],w=WORLDS[L.w];bg(L.w,.45);
  const cw=Math.min(480,W-36),ch=Math.min(K.land?H-s.t-s.b-24:440,440),cx=(W-cw)/2,cy=(H-ch)/2;X.fillStyle='rgba(40,20,30,.9)';K.rr(cx,cy,cw,ch,22);X.fill();X.strokeStyle=w.acc;X.lineWidth=3;X.stroke();
  K.text('LEVEL '+L.label,W/2,cy+38,24,w.tint);K.text(L.sup?'KITTY SUPPER TIME':w.n,W/2,cy+80,32,'#fff',{stroke:'#000',lw:5,max:cw-30});
  const goal=L.sup?'Pick up the blue bag of kitty food and carry it to each of the '+L.kitties+' hungry kitties.':'Round up '+L.need+' chickens and lead them into the coop.';
  K.para(goal,W/2,cy+126,cw-40,21,'#fff',{lh:1.3,w:700});K.para(L.sup?'Every kitty you feed purrs. No hissing tonight!':w.tip,W/2,cy+(K.land?192:214),cw-40,18,'#ffe9c0',{lh:1.25,w:700});
  K.para('★ finish  ★ no hearts lost  ★ fast',W/2,cy+ch-110,cw-30,18,'#ffd700');
  const bw=(cw-50)/2;K.button('back',cx+18,cy+ch-76,bw,58,'◀ MAP',{color:'#6a5a4a',px:22,cb:()=>K.go(Map)});K.button('go',cx+32+bw,cy+ch-76,bw,58,'GO! ▶',{color:'#d8342a',px:26,cb:()=>startLevel(this.i)})}};
/* ---------- how ---------- */
const How={menu:true,primary:'ok',update(dt){RT+=dt},back(){K.go(Title)},
 draw(){const W=K.W,H=K.H,s=K.safe;bg(0,.6);K.text('HOW TO PLAY',W/2,s.t+44,34,'#ffd23f',{stroke:'#000',lw:5});
  const t='Granny never stops walking!\nSWIPE or DRAG anywhere to steer her, or TAP where you want her to go.\n\nWalk into a chicken and it joins the line behind Granny. Walk through the glowing coop door to put the whole line inside.\n\nDon\'t bump the fence, the coop walls or pumpkins (you lose a heart). Kitties hiss at Granny and scatter your line! Hawks scare chickens too. Grab CORN to call nearby chickens to you.\n\nKitty Supper Time: carry the food bag to each hungry kitty.\n\nKeyboard: arrows or WASD. Controller: stick or D-pad, Start to pause.';
  K.para(t,W/2,s.t+96,Math.min(W-36,660),K.land?16:19,'#fff',{lh:1.25,w:700});K.button('ok',W/2-120,H-s.b-76,240,60,'GOT IT ▶',{color:'#2fae4a',px:24,cb:()=>K.go(Title)})}};
/* ---------- boot ---------- */
window.__KC={get G(){return G},LEVELS,save,startLevel,bot:false,Title,Map,Result,Play,Card,How,STORY,ENDING,coopRect,drawGranny,drawChicken,drawKitty,actor};
const imgs={logo:'logoboh.webp'};WORLDS.forEach(w=>imgs[w.img]='art/'+w.img+'.webp');
K.loadImages(imgs,()=>{});K.start(Title);
})();
