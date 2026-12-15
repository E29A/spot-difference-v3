'use strict';
/* Bramblewick — a whimsical animal-village spot-the-difference game.
   Every picture is painted in code on canvas: layered gradients, soft
   shadows, speckle texture, rim light and vignette. No external assets,
   fonts or network; deterministic seeded art; works offline. */
const cv=document.getElementById('game'),ctx=cv.getContext('2d');
const statusEl=document.getElementById('status');
const W=1280,H=800,PW=616,PH=600,PX=[16,648],PY=104;
const params=new URLSearchParams(location.search);
const PAL=params.get('palette')||'berry';
function fit(){const d=Math.min(devicePixelRatio||1,2);cv.width=W*d;cv.height=H*d;ctx.setTransform(d,0,0,d,0,0);draw();}
addEventListener('resize',fit);
/* ---------- seeded rng + paint helpers ---------- */
function rng(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function rr(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
function circ(x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,7);}
function ell(x,y,rx,ry,rot=0){ctx.beginPath();ctx.ellipse(x,y,rx,ry,rot,0,7);}
function fill(c){ctx.fillStyle=c;ctx.fill();}
function grad(x,y0,y1,stops){const g=ctx.createLinearGradient(x,y0,x,y1);for(const[o,c]of stops)g.addColorStop(o,c);return g;}
function radial(x,y,r,stops){const g=ctx.createRadialGradient(x,y,r*.15,x,y,r);for(const[o,c]of stops)g.addColorStop(o,c);return g;}
function shadow(x,y,rx,ry,a=.28){ell(x,y,rx,ry);fill(`rgba(40,16,40,${a})`);}
function speckle(seed,x,y,w,h,n,cols,rMax=2.4){const R=rng(seed);for(let i=0;i<n;i++){circ(x+R()*w,y+R()*h,.7+R()*rMax);fill(cols[(R()*cols.length)|0]);}}
function txt(s,x,y,size,col,align='center',weight=800){ctx.font=`${weight} ${size}px Georgia,'Times New Roman',serif`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=col;ctx.fillText(s,x,y);}
function outline(c,lw=3){ctx.strokeStyle=c;ctx.lineWidth=lw;ctx.stroke();}
function cloud(x,y,s,col='rgba(255,255,255,.92)'){ctx.fillStyle=col;for(const[dx,dy,r]of[[0,0,34],[-34,8,24],[36,8,26],[-8,-16,26]]){circ(x+dx*s,y+dy*s,r*s);ctx.fill();}ell(x,y+14*s,58*s,16*s);ctx.fill();}
function sunFace(x,y,r,shades){circ(x,y,r*1.55);fill(radial(x,y,r*1.55,[[0,'rgba(255,214,90,.55)'],[1,'rgba(255,214,90,0)']]));
  ctx.strokeStyle='rgba(255,170,40,.8)';ctx.lineWidth=5;ctx.lineCap='round';
  for(let i=0;i<8;i++){const a=i*Math.PI/4+.4;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r*1.18,y+Math.sin(a)*r*1.18);ctx.lineTo(x+Math.cos(a)*r*1.42,y+Math.sin(a)*r*1.42);ctx.stroke();}
  circ(x,y,r);fill(radial(x-r*.3,y-r*.3,r*1.2,[[0,'#ffe98a'],[.7,'#ffc93c'],[1,'#ff9d2e']]));
  if(shades){rr(x-r*.72,y-r*.34,r*.62,r*.44,9);fill('#263238');rr(x+r*.1,y-r*.34,r*.62,r*.44,9);fill('#263238');ctx.strokeStyle='#263238';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x-r*.1,y-r*.14);ctx.lineTo(x+r*.1,y-r*.14);ctx.stroke();}
  else{circ(x-r*.32,y-r*.12,r*.09);fill('#7a4a12');circ(x+r*.32,y-r*.12,r*.09);fill('#7a4a12');}
  ctx.strokeStyle='#7a4a12';ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y+r*.12,r*.42,.25,Math.PI-.25);ctx.stroke();
  ell(x-r*.55,y+r*.22,r*.2,r*.12);fill('rgba(255,120,90,.55)');ell(x+r*.55,y+r*.22,r*.2,r*.12);fill('rgba(255,120,90,.55)');}
function hills(seed,c1,c2,base=470){ctx.beginPath();ctx.moveTo(0,base);ctx.bezierCurveTo(140,base-110,300,base-30,430,base-80);ctx.bezierCurveTo(520,base-115,580,base-60,616,base-70);ctx.lineTo(616,600);ctx.lineTo(0,600);fill(grad(0,base-120,600,[[0,c1],[1,c2]]));
  speckle(seed,0,base-60,616,170,90,['rgba(255,255,255,.10)','rgba(0,60,20,.12)']);}
function grassTufts(seed,y0,n=46){const R=rng(seed);ctx.strokeStyle='rgba(30,110,50,.75)';ctx.lineWidth=3;ctx.lineCap='round';
  for(let i=0;i<n;i++){const x=R()*616,y=y0+R()*(592-y0);for(const d of[-6,0,6]){ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+d,y-12,x+d*1.7,y-20-R()*8);ctx.stroke();}}}
function flower(x,y,s,petal,centre='#ffcf3f'){ctx.strokeStyle='#2e7d46';ctx.lineWidth=3*s;ctx.beginPath();ctx.moveTo(x,y+16*s);ctx.lineTo(x,y);ctx.stroke();
  for(let i=0;i<6;i++){const a=i*Math.PI/3;ell(x+Math.cos(a)*9*s,y+Math.sin(a)*9*s,8*s,5.5*s,a);fill(petal);}circ(x,y,5.5*s);fill(centre);}
function flowerField(seed,y0,n=26){const R=rng(seed),cols=['#ff7fa5','#ffd166','#c39bff','#ff8c66','#ffffff'];
  for(let i=0;i<n;i++)flower(14+R()*588,y0+R()*(585-y0),.7+R()*.7,cols[(R()*cols.length)|0]);}
function tree(x,y,s,leaf='#3e9e57',fruit='#ff5d5d'){shadow(x,y+6,44*s,10*s,.22);rr(x-9*s,y-95*s,18*s,98*s,8*s);fill(grad(x,y-95*s,y,[[0,'#9a6338'],[1,'#6d3f20']]));
  for(const[dx,dy,r]of[[0,-150,62],[-48,-112,44],[48,-112,44],[0,-104,50]]){circ(x+dx*s,y+dy*s,r*s);fill(radial(x+dx*s-r*s*.3,y+dy*s-r*s*.35,r*s*1.25,[[0,'#7ed491'],[.55,leaf],[1,'#256b3a']]));}
  const R=rng((x*7+y)|0);for(let i=0;i<12;i++){circ(x+(R()-.5)*130*s,y-(95+R()*95)*s,5*s);fill(fruit);}}
function bunting(x0,y0,x1,y1,n,skip=-1){ctx.strokeStyle='rgba(70,40,60,.65)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x0,y0);ctx.quadraticCurveTo((x0+x1)/2,Math.max(y0,y1)+46,x1,y1);ctx.stroke();
  const cols=['#ff5d73','#ffb340','#4ecdc4','#7b6fd6','#ff8fab','#ffd166'];
  for(let i=0;i<n;i++){if(i===skip)continue;const t=(i+.5)/n,mx=(x0+x1)/2,my=Math.max(y0,y1)+46;
    const bx=(1-t)*(1-t)*x0+2*(1-t)*t*mx+t*t*x1,by=(1-t)*(1-t)*y0+2*(1-t)*t*my+t*t*y1;
    ctx.beginPath();ctx.moveTo(bx-15,by-2);ctx.lineTo(bx+15,by-2);ctx.lineTo(bx,by+30);ctx.closePath();fill(cols[i%cols.length]);outline('rgba(90,40,60,.25)',1.5);}}
function bird(x,y,s,col,flip){ctx.save();ctx.translate(x,y);ctx.scale(flip?-s:s,s);ell(0,0,20,14,-.25);fill(col);
  circ(15,-11,10);fill(col);ctx.beginPath();ctx.moveTo(23,-12);ctx.lineTo(34,-8);ctx.lineTo(23,-4);fill('#ffb340');
  circ(18,-13,2.6);fill('#263238');ell(-3,-2,12,7,-.5);fill('rgba(0,0,0,.18)');
  ctx.beginPath();ctx.moveTo(-17,-3);ctx.lineTo(-32,-13);ctx.lineTo(-28,3);ctx.closePath();fill(col);ctx.restore();}
function butterfly(x,y,s,col,flip){ctx.save();ctx.translate(x,y);ctx.scale(flip?-s:s,s);
  for(const d of[-1,1]){ell(d*13,-8,14,9,d*.6);fill(col);ell(d*11,7,11,7,-d*.5);fill(col);circ(d*15,-9,3.4);fill('rgba(255,255,255,.85)');}
  circ(17,5,4.5);fill('rgba(255,255,255,.9)');ell(0,0,4,13);fill('#3b2b4a');ctx.strokeStyle='#3b2b4a';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(0,-11);ctx.quadraticCurveTo(-8,-22,-13,-23);ctx.moveTo(0,-11);ctx.quadraticCurveTo(8,-22,13,-23);ctx.stroke();ctx.restore();}
function balloon(x,y,s,col){ell(x,y,30*s,37*s);fill(radial(x-10*s,y-14*s,52*s,[[0,'#ffffff'],[.25,col],[1,col]]));
  ell(x-11*s,y-16*s,8*s,14*s,-.4);fill('rgba(255,255,255,.55)');
  ctx.beginPath();ctx.moveTo(x-5*s,y+36*s);ctx.lineTo(x+5*s,y+36*s);ctx.lineTo(x,y+44*s);fill(col);
  ctx.strokeStyle='rgba(70,40,60,.6)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y+44*s);ctx.quadraticCurveTo(x+12*s,y+72*s,x-2*s,y+96*s);ctx.stroke();}
function heart(x,y,s,col){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.beginPath();ctx.moveTo(0,12);
  ctx.bezierCurveTo(-20,-4,-12,-20,0,-9);ctx.bezierCurveTo(12,-20,20,-4,0,12);fill(col);ctx.restore();}
function star(x,y,s,col){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.beginPath();
  for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?7:16;ctx[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}
  ctx.closePath();fill(col);ctx.restore();}
function vignette(){const g=ctx.createRadialGradient(308,290,240,308,300,470);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(30,8,36,.30)');ctx.fillStyle=g;ctx.fillRect(0,0,PW,PH);}
/* faces: eyes (wink = 'L'|'R'|null), cheeks, mouth 'smile'|'open'|'o' */
function face(x,y,s,o={}){const ex=30*s,ey=y-6*s;
  for(const d of[-1,1]){const wink=(o.wink==='L'&&d<0)||(o.wink==='R'&&d>0);
    if(wink){ctx.strokeStyle='#33241f';ctx.lineWidth=5*s;ctx.lineCap='round';ctx.beginPath();ctx.arc(x+d*ex,ey,11*s,.15*Math.PI,.85*Math.PI);ctx.stroke();}
    else{ell(x+d*ex,ey,11*s,14*s);fill('#2b1c18');circ(x+d*ex+4*s,ey-5*s,4*s);fill('#fff');circ(x+d*ex-3*s,ey+5*s,2*s);fill('rgba(255,255,255,.8)');}
    ell(x+d*52*s,y+22*s,15*s,9*s);fill('rgba(255,110,130,.5)');}
  ctx.strokeStyle='#5b3428';ctx.lineWidth=4.5*s;ctx.lineCap='round';
  if(o.mouth==='open'){ell(x,y+30*s,15*s,11*s);fill('#7c2d3e');ell(x,y+35*s,9*s,5*s);fill('#ff8fab');}
  else if(o.mouth==='o'){circ(x,y+30*s,8*s);fill('#7c2d3e');}
  else{ctx.beginPath();ctx.arc(x,y+16*s,17*s,.2*Math.PI,.8*Math.PI);ctx.stroke();}}
function paw(x,y,r,col){circ(x,y,r);fill(radial(x-r*.3,y-r*.3,r*1.3,[[0,'#ffffff88'],[.4,col],[1,col]]));}
/* ================= SCENES =================
   v = 0 left picture, 1 right picture (differences applied). */
function house(x,y,w,h,wall,roof){shadow(x+w/2,y+h,w*.62,16,.25);
  rr(x,y,w,h,14);fill(grad(x,y,y+h,[[0,wall],[1,wall]]));speckle(x|0,x+6,y+6,w-12,h-12,70,['rgba(120,70,40,.10)','rgba(255,255,255,.14)']);
  ctx.beginPath();ctx.moveTo(x-26,y+8);ctx.lineTo(x+w/2,y-78);ctx.lineTo(x+w+26,y+8);ctx.closePath();
  fill(grad(x,y-78,y+8,[[0,roof],[1,roof]]));
  ctx.strokeStyle='rgba(0,0,0,.16)';ctx.lineWidth=3;
  for(let i=1;i<4;i++){ctx.beginPath();ctx.moveTo(x-26+i*(w/2+26)/4,y+8-i*78/4);ctx.lineTo(x+w+26-i*(w/2+26)/4,y+8-i*78/4);ctx.stroke();}
  rr(x+w/2-7,y-92,14,26,6);fill('#8a5a3b');}
function win(x,y,w,h,pattern){rr(x-5,y-5,w+10,h+10,10);fill('#fff6e8');rr(x,y,w,h,7);fill(grad(x,y,y+h,[[0,'#bfe8ff'],[1,'#7fc4e8']]));
  if(pattern==='dots'){for(let i=0;i<3;i++)for(let j=0;j<3;j++){circ(x+14+i*(w-28)/2,y+14+j*(h-28)/2,5);fill('rgba(255,93,115,.85)');}}
  else if(pattern==='stripes'){ctx.save();rr(x,y,w,h,7);ctx.clip();ctx.fillStyle='rgba(255,93,115,.8)';
    for(let i=0;i<6;i++)ctx.fillRect(x+i*w/5,y,7,h);ctx.restore();}
  ctx.strokeStyle='#fff6e8';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x+w/2,y);ctx.lineTo(x+w/2,y+h);ctx.moveTo(x,y+h/2);ctx.lineTo(x+w,y+h/2);ctx.stroke();
  rr(x-9,y+h+4,w+18,10,5);fill('#a06a42');flower(x+8,y+h+2,.8,'#ff7fa5');flower(x+w-8,y+h+2,.8,'#ffd166');}
/* ---- 1. Bruno the Bear's Bakery ---- */
function sceneBakery(v){const pal={sunny:{sky:['#ffe3b3','#ffb98a','#ff8f7a'],roof:'#c94f4f',wall:'#fff1dc'},
  berry:{sky:['#ffd6ec','#f7a8c4','#c97bb8'],roof:'#8e44ad',wall:'#fff0f6'},
  meadow:{sky:['#cdeffd','#9fdcff','#7ec8a9'],roof:'#2e7d6b',wall:'#fff8e6'}}[PAL]||{};
  ctx.fillStyle=grad(0,0,600,[[0,pal.sky[0]],[.55,pal.sky[1]],[1,pal.sky[2]]]);ctx.fillRect(0,0,PW,PH);
  sunFace(76,80,40,v===1);cloud(300,62,1);cloud(520,96,.8);cloud(452,44,.62);
  hills(11,'#8fd07a','#4c9a52',452);
  tree(52,478,1.05);tree(566,470,.9,'#57ab6b','#ffb340');
  house(168,196,280,262,pal.wall,pal.roof);
  rr(218,132,180,44,12);fill('#7a4326');outline('#ffd166',3);txt('★ BAKERY ★',308,155,27,'#ffe9b8');
  win(196,232,66,76,v?'stripes':'dots');win(354,232,66,76,'dots');
  rr(282,330,52,128,22);fill(grad(0,330,458,[[0,'#a06a42'],[1,'#7a4a28']]));circ(324,398,5);fill('#ffd166');
  bunting(8,128,168,196,6);bunting(448,196,608,120,6,v?3:-1);
  bird(428,104,1,'#4aa3df',v===1);bird(120,150,.75,'#ff8fab',false);
  /* price board */
  shadow(96,486,52,10,.25);rr(48,368,96,104,10);fill('#5d4037');outline('#ffd166',3);
  txt('FRESH',96,392,19,'#ffe9b8');txt(v?'9':'5',96,428,42,'#ffd166');txt('coins',96,458,15,'#ffe9b8');
  /* Bruno: big bear, front and centre */
  const bx=308;shadow(bx,566,128,20,.32);
  ell(bx,486,102,86);fill(radial(bx-34,420,190,[[0,'#c98a5a'],[.6,'#a06840'],[1,'#7c4c28']])); /* body */
  ell(bx,500,62,58);fill('#f3ddba'); /* belly */
  for(const d of[-1,1]){circ(bx+d*64,252,30);fill('#a06840');circ(bx+d*64,252,16);fill('#e8b48c');}
  circ(bx,318,82);fill(radial(bx-28,262,150,[[0,'#d29a66'],[.6,'#b07a4a'],[1,'#8a5a34']])); /* head */
  ell(bx,348,42,30);fill('#f3ddba');ell(bx,334,15,10);fill('#4a2c20');
  ctx.strokeStyle='#4a2c20';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(bx,344);ctx.quadraticCurveTo(bx,358,bx-14,360);ctx.moveTo(bx,344);ctx.quadraticCurveTo(bx,358,bx+14,360);ctx.stroke();
  face(bx,306,1.15,{wink:v?'R':null,mouth:'smile'});
  /* chef hat */
  ell(bx,232,66,34);fill('#ffffff');circ(bx-42,214,30);fill('#fff');circ(bx+42,214,30);fill('#fff');circ(bx,198,38);fill('#ffffff');
  ell(bx-14,196,20,12,-.4);fill('rgba(190,210,230,.5)');
  rr(bx-62,238,124,24,10);fill(v?'#4ecdc4':'#ff5d73');
  if(!v){ctx.beginPath();ctx.moveTo(bx,392);ctx.lineTo(bx-34,374);ctx.lineTo(bx-34,410);ctx.closePath();fill('#ff5d73');
    ctx.beginPath();ctx.moveTo(bx,392);ctx.lineTo(bx+34,374);ctx.lineTo(bx+34,410);ctx.closePath();fill('#ff5d73');circ(bx,392,10);fill('#c9184a');}
  /* arms + tray of cupcakes */
  ctx.strokeStyle='#8a5a34';ctx.lineWidth=34;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(bx-84,452);ctx.quadraticCurveTo(bx-118,492,bx-96,516);ctx.stroke();
  ctx.beginPath();ctx.moveTo(bx+84,452);ctx.quadraticCurveTo(bx+118,492,bx+96,516);ctx.stroke();
  ell(bx,522,132,20);fill(grad(0,504,542,[[0,'#e8edf2'],[1,'#9fb2c4']]));outline('rgba(70,90,110,.4)',2);
  const cakes=v?[-72,0,72]:[-96,-34,34,96];
  for(const dx of cakes){const cx=bx+dx;ctx.beginPath();ctx.moveTo(cx-22,512);ctx.lineTo(cx+22,512);ctx.lineTo(cx+15,484);ctx.lineTo(cx-15,484);ctx.closePath();fill('#ff8fab');
    circ(cx,478,19);fill('#fff3f8');circ(cx-12,486,12);fill('#ffe0ec');circ(cx+12,486,12);fill('#ffe0ec');circ(cx,462,7);fill('#e63950');}
  paw(bx-104,522,20,'#a06840');paw(bx+104,522,20,'#a06840');
  /* flower pots (one moved in v) + foreground */
  const potX=v?492:452;for(const px of[potX,150]){ctx.beginPath();ctx.moveTo(px-24,540);ctx.lineTo(px+24,540);ctx.lineTo(px+16,578);ctx.lineTo(px-16,578);ctx.closePath();fill('#c96f4a');
    flower(px-12,522,1.1,'#ff7fa5');flower(px+12,516,1.1,'#ffd166');flower(px,506,1.2,'#c39bff');}
  grassTufts(21,500);flowerField(31,520,22);vignette();}
/* ---- 2. Fiona the Fox's Post Office ---- */
function scenePost(v){ctx.fillStyle=grad(0,0,600,[[0,'#bfeaff'],[.6,'#dff6e9'],[1,'#a8e0b8']]);ctx.fillRect(0,0,PW,PH);
  sunFace(540,74,36,false);cloud(120,66,1);cloud(330,48,.75);
  hills(41,'#7cc98a','#3f9455',446);tree(46,470,.95);tree(578,462,.8,'#4aa564','#ff8fab');
  house(330,190,238,268,'#e8f6ff','#3f7fbf');
  rr(368,128,164,42,12);fill('#27567f');outline('#ffd166',3);txt('✉ POST ✉',450,150,26,'#eaf6ff');
  win(356,226,58,68,'dots');win(486,226,58,68,'stripes');
  rr(424,336,54,122,22);fill('#3f7fbf');circ(466,400,5);fill('#ffd166');
  /* clock */
  circ(450,272,34);fill('#fffdf4');outline('#27567f',6);
  ctx.strokeStyle='#27567f';ctx.lineWidth=5;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(450,272);ctx.lineTo(450,248);ctx.stroke();
  ctx.beginPath();ctx.moveTo(450,272);ctx.lineTo(v?430:470,v?286:286);ctx.stroke();circ(450,272,5);fill('#e63950');
  txt(v?'21':'12',451,382,24,'#ffffff');
  bunting(300,150,608,96,6);bird(150,140,.9,'#ffb340',v===1);
  /* red postbox */
  shadow(96,540,54,12,.28);rr(58,392,76,142,16);fill(grad(0,392,534,[[0,'#f0564f'],[1,'#b92c2c']]));
  ell(96,392,38,16);fill('#d63a3a');rr(72,424,48,10,5);fill('#5d1a1a');
  if(v){rr(78,398,36,30,4);fill('#fff8e6');outline('#c9a86a',2);heart(96,412,.8,'#e63950');}
  txt(v?'POST':'MAIL',96,478,19,'#ffe9b8');
  /* parcels stack */
  const parcels=v?[[500,500],[500,452]]:[[500,500],[500,452],[500,408]];
  for(const[px,py]of parcels){rr(px-42,py-24,84,48,8);fill(grad(0,py-24,py+24,[[0,'#e0aa6e'],[1,'#b97f45']]));
    ctx.strokeStyle='#8a5a34';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(px,py-24);ctx.lineTo(px,py+24);ctx.moveTo(px-42,py);ctx.lineTo(px+42,py);ctx.stroke();}
  /* Fiona: big fox */
  const fx=252;shadow(fx,568,124,20,.32);
  ctx.beginPath();ctx.moveTo(fx+70,540);ctx.bezierCurveTo(fx+190,520,fx+196,400,fx+120,368);ctx.bezierCurveTo(fx+150,450,fx+96,478,fx+58,486);ctx.closePath();
  fill(radial(fx+130,440,130,[[0,'#ffab5e'],[1,'#e06f1f']])); /* tail */
  ctx.beginPath();ctx.moveTo(fx+120,368);ctx.bezierCurveTo(fx+158,398,fx+168,436,fx+162,470);ctx.bezierCurveTo(fx+128,448,fx+112,410,fx+120,368);fill(v?'#fff3e0':'#ffe3c2');
  ell(fx,486,94,84);fill(radial(fx-30,424,180,[[0,'#ffab5e'],[.6,'#f0822e'],[1,'#c75c14']]));
  ell(fx,502,56,56);fill('#fff3e0');
  for(const d of[-1,1]){ctx.beginPath();ctx.moveTo(fx+d*38,262);ctx.lineTo(fx+d*82,168);ctx.lineTo(fx+d*96,272);ctx.closePath();fill('#e06f1f');
    ctx.beginPath();ctx.moveTo(fx+d*52,250);ctx.lineTo(fx+d*78,196);ctx.lineTo(fx+d*84,254);ctx.closePath();fill('#5d3428');}
  circ(fx,318,80);fill(radial(fx-26,264,146,[[0,'#ffb26e'],[.6,'#f58a35'],[1,'#d96c1c']]));
  ell(fx-44,352,34,26,-.3);fill('#fff3e0');ell(fx+44,352,34,26,.3);fill('#fff3e0');ell(fx,356,30,24);fill('#fff8ee');
  ell(fx,340,13,9);fill('#33241f');
  face(fx,306,1.12,{mouth:'open'});
  if(v)flower(fx-72,214,1.5,'#ff7fa5','#ffd166');
  if(!v){rr(fx-58,384,116,26,13);fill('#4ecdc4');for(let i=0;i<4;i++){rr(fx-48+i*28,384,12,26,6);fill('#2a9d8f');}
    rr(fx+34,404,30,64,12);fill('#2a9d8f');}
  /* mail bag + envelope in paw */
  rr(fx-128,440,74,86,14);fill(grad(0,440,526,[[0,'#8a5a34'],[1,'#65401f']]));rr(fx-128,440,74,30,14);fill('#a06a42');
  txt('✉',fx-91,494,34,'#ffe9b8');
  ctx.save();ctx.translate(fx+104,452);ctx.rotate(-.18);rr(-46,-30,92,60,7);fill('#fffdf4');outline('#d9c49a',2);
  ctx.beginPath();ctx.moveTo(-46,-30);ctx.lineTo(0,8);ctx.lineTo(46,-30);ctx.strokeStyle='#d9c49a';ctx.lineWidth=3;ctx.stroke();
  if(v)star(24,-12,1,'#ffb340');else heart(24,-12,1,'#e63950');ctx.restore();
  paw(fx-96,452,19,'#f0822e');paw(fx+66,478,19,'#f0822e');
  grassTufts(51,506);flowerField(61,524,20);vignette();}
/* ---- 3. Professor Hoot's Moon Library ---- */
function sceneLibrary(v){ctx.fillStyle=grad(0,0,600,[[0,'#2b2350'],[.55,'#4a3577'],[1,'#7b4a7e']]);ctx.fillRect(0,0,PW,PH);
  const R=rng(71);for(let i=0;i<90;i++){const x=R()*616,y=R()*330;star(x,y,.28+R()*.5,`rgba(255,240,200,${.45+R()*.55})`);}
  if(v)star(150,120,1.5,'#ffe98a');
  /* crescent moon (flips) */
  ctx.save();ctx.translate(512,92);ctx.scale(v?-1:1,1);
  circ(0,0,52);fill(radial(-14,-14,80,[[0,'#fff6cf'],[1,'#ffd166']]));
  circ(26,-14,44);fill('#332a5c');circ(-16,6,5);fill('#3b2b4a');ctx.restore();
  cloud(120,84,.9,'rgba(120,100,180,.55)');cloud(330,54,.7,'rgba(120,100,180,.45)');
  hills(81,'#3d2c63','#241a42',462);
  tree(52,486,1.1,'#4a3577','#ffd166');tree(570,480,.95,'#543f85','#ff8fab');
  house(178,206,260,252,'#5d4480','#33245c');
  rr(214,142,188,44,12);fill('#241a42');outline('#ffd166',3);txt('☾ LIBRARY ☽',308,165,25,'#ffe9b8');
  win(202,242,58,72,'dots');win(356,242,58,72,'dots');
  /* arched bookshelf behind owl */
  rr(232,238,152,220,70);fill('#3a2a5c');outline('#ffd166',3);
  const bookCols=['#e63950','#ffb340','#4ecdc4','#7b6fd6','#ff8fab','#57ab6b'];
  for(let row=0;row<3;row++){const by=300+row*56;rr(244,by+34,128,8,4);fill('#8a5a34');
    for(let i=0;i<7;i++){rr(250+i*17,by+(i%3)*4,13,34-(i%3)*4,3);fill(bookCols[(i+row*2)%6]);}}
  /* Professor Hoot: big owl */
  const ox=308;shadow(ox,568,118,20,.4);
  ell(ox,478,96,92);fill(radial(ox-30,408,185,[[0,'#a87cc0'],[.6,'#7b5aa6'],[1,'#543f85']]));
  ell(ox,502,58,58);fill('#e9dcff');
  speckle(91,ox-50,452,100,100,36,['rgba(84,63,133,.35)']);
  for(const d of[-1,1]){ell(ox+d*92,478,26,58,d*.35);fill('#64489a');}
  for(const d of[-1,1]){ctx.beginPath();ctx.moveTo(ox+d*52,252);ctx.lineTo(ox+d*86,192);ctx.lineTo(ox+d*92,266);ctx.closePath();fill('#64489a');}
  circ(ox,318,82);fill(radial(ox-26,262,150,[[0,'#b892d4'],[.6,'#8a68b8'],[1,'#64489a']]));
  ell(ox-36,312,40,44);fill('#f3eaff');ell(ox+36,312,40,44);fill('#f3eaff');
  face(ox,306,1.18,{wink:v?'L':null,mouth:'o'});
  ctx.beginPath();ctx.moveTo(ox-12,338);ctx.lineTo(ox+12,338);ctx.lineTo(ox,354);ctx.closePath();fill('#ffb340');
  /* round glasses (one lens gains a star in v) */
  ctx.strokeStyle='#ffd166';ctx.lineWidth=5;
  circ(ox-36,306,30);ctx.stroke();circ(ox+36,306,30);ctx.stroke();
  ctx.beginPath();ctx.moveTo(ox-6,302);ctx.lineTo(ox+6,302);ctx.stroke();
  if(v)star(ox+36,306,1.1,'#ffd166');
  /* open book in wings */
  ctx.save();ctx.translate(ox,486);ctx.beginPath();ctx.moveTo(0,-6);ctx.quadraticCurveTo(-58,-26,-104,-8);ctx.lineTo(-104,42);ctx.quadraticCurveTo(-54,26,0,44);ctx.closePath();fill('#fff8e6');
  ctx.beginPath();ctx.moveTo(0,-6);ctx.quadraticCurveTo(58,-26,104,-8);ctx.lineTo(104,42);ctx.quadraticCurveTo(54,26,0,44);ctx.closePath();fill('#fff2d8');
  ctx.strokeStyle='#c9a86a';ctx.lineWidth=2.5;for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(-92,4+i*10);ctx.quadraticCurveTo(-48,-8+i*10,-10,6+i*10);ctx.stroke();
    ctx.beginPath();ctx.moveTo(10,6+i*10);ctx.quadraticCurveTo(48,-8+i*10,92,4+i*10);ctx.stroke();}
  txt(v?'B':'A',-52,16,26,'#7b4a7e');if(v)star(52,14,1.1,'#ffb340');else heart(52,14,1,'#e63950');ctx.restore();
  /* candle (snuffed in v) + teacup with steam (flips) + lanterns */
  rr(108,470,16,58,6);fill('#fff3d6');rr(96,524,40,12,6);fill('#8a5a34');
  if(!v){ell(116,452,10,17);fill(radial(116,452,20,[[0,'#fff6cf'],[.6,'#ffb340'],[1,'rgba(255,140,40,0)']]));}
  else{ctx.strokeStyle='rgba(220,220,235,.8)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(116,466);ctx.quadraticCurveTo(104,446,118,430);ctx.stroke();}
  ell(500,522,34,12);fill('#e9dcff');ctx.beginPath();ctx.arc(500,506,26,.05*Math.PI,.95*Math.PI);fill('#c39bff');
  ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=4;ctx.lineCap='round';
  ctx.beginPath();const sd=v?-1:1;ctx.moveTo(500,478);ctx.quadraticCurveTo(500+16*sd,460,500,442);ctx.quadraticCurveTo(500-14*sd,426,500,410);ctx.stroke();
  for(const[lx,ly]of[[86,238],[530,252],[140,150]]){const dark=v&&lx===530;circ(lx,ly,26);fill(radial(lx,ly,30,[[0,'rgba(255,209,102,.9)'],[1,'rgba(255,209,102,0)']]));
    ell(lx,ly,13,17);fill(dark?'#5d4a7a':'#ffd166');rr(lx-9,ly-22,18,7,3);fill('#8a5a34');}
  speckle(101,0,500,616,96,60,['rgba(255,233,184,.25)','rgba(195,155,255,.3)']);vignette();}
/* ---- 4. Pip the Frog's Pond Party ---- */
function scenePond(v){ctx.fillStyle=grad(0,0,600,[[0,'#aee9ff'],[.5,'#d8f7e3'],[1,'#8fd8c8']]);ctx.fillRect(0,0,PW,PH);
  sunFace(70,76,36,false);cloud(300,60,1);cloud(516,92,.8);
  hills(111,'#8fd07a','#4c9a52',400);tree(48,428,.95);tree(572,420,.85,'#57ab6b','#ffd166');
  bunting(10,120,606,104,11);
  balloon(96,238,1,'#ff5d73');balloon(150,196,.85,'#4ecdc4');if(!v)balloon(528,214,.95,'#ffb340');balloon(566,272,.8,'#c39bff');
  /* pond */
  ctx.beginPath();ctx.moveTo(0,448);ctx.bezierCurveTo(160,414,460,414,616,448);ctx.lineTo(616,600);ctx.lineTo(0,600);
  fill(grad(0,420,600,[[0,'#5ec8e6'],[.5,'#2a9dc4'],[1,'#17779e']]));
  speckle(121,0,450,616,140,80,['rgba(255,255,255,.28)','rgba(10,80,110,.22)'],3);
  ctx.strokeStyle='rgba(255,255,255,.65)';ctx.lineWidth=3;
  const rings=v?2:3;for(let i=0;i<rings;i++){ell(120,540,26+i*20,8+i*6);ctx.stroke();}
  for(let i=0;i<3;i++){ell(508,556,24+i*18,7+i*5);ctx.stroke();}
  /* reeds + cattails */
  for(const rx of[26,52,566,592]){ctx.strokeStyle='#2e7d46';ctx.lineWidth=5;ctx.lineCap='round';
    for(const d of[-10,0,10]){ctx.beginPath();ctx.moveTo(rx+d,560);ctx.quadraticCurveTo(rx+d*1.6,470,rx+d*2.2,420);ctx.stroke();}
    rr(rx-5,408,10,34,5);fill('#8a5a34');}
  /* lily pads */
  for(const[lx,ly,lr]of[[128,492,52],[492,478,46],[308,560,120],[84,566,40],[540,540,42]]){
    ell(lx,ly,lr,lr*.34);fill(radial(lx-lr*.3,ly-6,lr*1.2,[[0,'#7ed491'],[1,'#2e8b57']]));
    ctx.beginPath();ctx.moveTo(lx,ly);ctx.lineTo(lx+lr,ly-lr*.18);ctx.lineTo(lx+lr*.7,ly+lr*.24);ctx.closePath();fill('#2a9dc4');}
  flower(492,462,1.3,v?'#ffd166':'#ff7fa5','#fff3f8');flower(128,476,1.1,'#ff8fab');
  /* cake on a stump */
  shadow(112,452,58,12,.25);rr(72,398,80,54,10);fill(grad(0,398,452,[[0,'#a06a42'],[1,'#7a4a28']]));
  ell(112,398,44,12);fill('#d9a86c');
  rr(76,352,72,34,9);fill('#fff3f8');rr(76,352,72,14,7);fill('#ff8fab');
  rr(88,324,48,30,8);fill('#fff8ee');rr(88,324,48,12,6);fill('#ffd166');
  const candles=v?2:3;for(let i=0;i<candles;i++){const cx=112+(i-(candles-1)/2)*22;
    rr(cx-3,298,6,26,3);fill('#4ecdc4');ell(cx,290,5,9);fill('#ffb340');}
  /* duckling with hat */
  ell(500,392,40,28,-.1);fill(radial(486,374,60,[[0,'#fff3a6'],[1,'#ffd93c']]));
  circ(532,366,22);fill('#ffe873');ell(554,372,13,7);fill('#ff9d2e');circ(538,360,3.4);fill('#33241f');
  if(!v){ell(532,346,24,8);fill('#ff5d73');rr(518,322,28,26,7);fill('#ff5d73');rr(518,338,28,9,4);fill('#c9184a');}
  ell(496,392,20,12,-.4);fill('#f2c93c');
  /* Pip: big frog front and centre */
  const px=308;shadow(px,566,122,18,.3);
  ell(px,478,104,84);fill(radial(px-32,414,190,[[0,'#8fe388'],[.6,'#4cb85c'],[1,'#2e8b57']]));
  ell(px,502,60,56);fill('#eaffd8');
  for(const d of[-1,1]){ell(px+d*96,540,34,17,d*.3);fill('#3da653');
    for(let t=0;t<3;t++){circ(px+d*(112+t*13),528+t*7,8);fill('#4cb85c');}}
  circ(px,330,84);fill(radial(px-28,272,154,[[0,'#9be893'],[.6,'#57c46a'],[1,'#35965a']]));
  for(const d of[-1,1]){circ(px+d*48,262,27);fill('#57c46a');circ(px+d*48,262,19);fill('#ffffff');
    if(!(v&&d>0)){circ(px+d*48,264,10);fill('#263238');circ(px+d*52,258,3.6);fill('#fff');}
    else{ctx.strokeStyle='#263238';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.arc(px+d*48,262,11,.15*Math.PI,.85*Math.PI);ctx.stroke();}
    ell(px+d*62,356,16,10);fill('rgba(255,110,130,.55)');}
  ctx.strokeStyle='#1f6b3a';ctx.lineWidth=5;ctx.lineCap='round';
  ctx.beginPath();ctx.arc(px,332,44,.18*Math.PI,.82*Math.PI);ctx.stroke();
  if(v){ctx.strokeStyle='#ff7fa5';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(px+30,366);ctx.quadraticCurveTo(px+96,352,px+128,316);ctx.stroke();
    circ(px+134,312,8);fill('#5d4a7a');ell(px+126,300,11,5,-.7);fill('rgba(255,255,255,.8)');ell(px+143,300,11,5,.7);fill('rgba(255,255,255,.8)');}
  /* crown -> flower accessory change */
  if(!v){ctx.beginPath();ctx.moveTo(px-36,238);ctx.lineTo(px-36,206);ctx.lineTo(px-16,226);ctx.lineTo(px,200);ctx.lineTo(px+16,226);ctx.lineTo(px+36,206);ctx.lineTo(px+36,238);ctx.closePath();
    fill(grad(0,200,240,[[0,'#ffe98a'],[1,'#ffb340']]));outline('#d98a1f',2.5);circ(px,228,6);fill('#e63950');}
  else flower(px,222,1.9,'#ff7fa5','#ffd166');
  /* dragonfly (flips) */
  ctx.save();ctx.translate(452,168);ctx.scale(v?-1:1,1);
  for(const d of[-1,1]){ell(d*26,-10,30,9,d*.45);fill('rgba(110,190,255,.92)');ell(d*24,8,26,8,-d*.35);fill('rgba(150,215,255,.85)');}
  ell(0,10,7,34);fill('#2a9d8f');circ(0,-24,11);fill('#17779e');circ(-5,-27,3.4);fill('#fff');circ(5,-27,3.4);fill('#fff');ctx.restore();
  butterfly(168,150,1,'#c39bff',false);vignette();}
/* ---- 5. Rosie the Rabbit's Garden Tea ---- */
function sceneTea(v){ctx.fillStyle=grad(0,0,600,[[0,'#ffd9e8'],[.55,'#ffe9d6'],[1,'#cdeecb']]);ctx.fillRect(0,0,PW,PH);
  sunFace(548,72,34,false);cloud(110,64,.95);cloud(330,46,.7);
  hills(131,'#9ad67e','#57ab6b',440);
  /* picket fence (one plank missing in v) */
  for(let i=0;i<14;i++){if(v&&i===11)continue;const fx=8+i*45;rr(fx,392,26,86,8);fill('#fff6e8');outline('rgba(160,120,90,.35)',2);
    ctx.beginPath();ctx.moveTo(fx,398);ctx.lineTo(fx+13,380);ctx.lineTo(fx+26,398);fill('#fff6e8');}
  rr(0,420,616,12,6);fill('#f3e2c8');rr(0,452,616,12,6);fill('#f3e2c8');
  tree(54,470,1,'#57ab6b','#ff8fab');
  /* sunflowers */
  for(const[sx,sy]of[[548,330],[584,386],[516,398]]){ctx.strokeStyle='#2e7d46';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(sx,540);ctx.quadraticCurveTo(sx-8,450,sx,sy+16);ctx.stroke();
    for(let i=0;i<12;i++){const a=i*Math.PI/6;ell(sx+Math.cos(a)*26,sy+Math.sin(a)*26,17,8,a);fill('#ffb340');}
    circ(sx,sy,21);fill(v&&sx===548?'#a06a42':'#7a4a28');speckle(sx,sx-14,sy-14,28,28,22,['rgba(60,35,15,.6)','rgba(255,220,150,.5)'],1.8);}
  bunting(70,110,540,86,10);
  /* tea sign */
  shadow(96,520,50,10,.25);rr(90,442,12,76,5);fill('#8a5a34');
  rr(46,376,100,72,12);fill('#fff6e8');outline('#ff8fab',4);txt('TEA',96,400,24,'#c9184a');txt(v?'8':'3',96,428,30,'#7a4a28');
  /* carrot patch (one missing in v) */
  ell(120,556,86,26);fill('#8a5a34');
  const carrots=v?[76,120]:[76,120,164];
  for(const cx of carrots){ctx.beginPath();ctx.moveTo(cx-13,540);ctx.lineTo(cx+13,540);ctx.lineTo(cx,576);ctx.closePath();fill('#ff8c42');
    ctx.strokeStyle='#2e7d46';ctx.lineWidth=5;ctx.lineCap='round';
    for(const d of[-12,0,12]){ctx.beginPath();ctx.moveTo(cx,540);ctx.quadraticCurveTo(cx+d,516,cx+d*1.6,502);ctx.stroke();}}
  /* watering can (moved in v) */
  const canX=v?524:472;shadow(canX,580,44,9,.25);rr(canX-32,526,64,50,12);fill(grad(0,526,576,[[0,'#7fd1e8'],[1,'#3f9dc4']]));
  ctx.beginPath();ctx.moveTo(canX-30,538);ctx.lineTo(canX-62,514);ctx.lineTo(canX-52,506);ctx.lineTo(canX-24,526);fill('#3f9dc4');
  ctx.strokeStyle='#2a7fa5';ctx.lineWidth=7;ctx.beginPath();ctx.arc(canX+8,524,24,Math.PI,0);ctx.stroke();
  /* Rosie: big rabbit front and centre */
  const rx=292;shadow(rx,570,116,19,.3);
  for(const d of[-1,1]){ell(rx+d*38,196,25,88,d*.14);fill(radial(rx+d*30,130,120,[[0,'#ffffff'],[1,'#e8d8e8']]));
    ell(rx+d*38,200,13,66,d*.14);fill('#ffb3c9');}
  if(!v){circ(rx+52,268,13);fill('#ff5d73');circ(rx+76,258,13);fill('#ff5d73');circ(rx+64,264,8);fill('#c9184a');}
  ell(rx,486,92,82);fill(radial(rx-30,424,175,[[0,'#ffffff'],[.65,'#f3e6f0'],[1,'#d9c4da']]));
  ell(rx,504,54,54);fill('#fff8fc');
  circ(rx,340,78);fill(radial(rx-26,284,144,[[0,'#ffffff'],[.65,'#f7ecf4'],[1,'#e0cbde']]));
  ell(rx,366,15,10);fill('#ff8fab');
  face(rx,330,1.1,{mouth:v?'open':'smile'});
  rr(rx-11,380,22,20,5);fill('#ffffff');outline('rgba(160,120,140,.5)',2);
  ctx.strokeStyle='rgba(160,120,140,.6)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(rx,380);ctx.lineTo(rx,400);ctx.stroke();
  /* tea table in front */
  shadow(rx,578,150,15,.28);rr(rx-138,512,276,20,10);fill(grad(0,512,532,[[0,'#fff6e8'],[1,'#f3d9c8']]));outline('rgba(190,140,110,.4)',2);
  for(const d of[-1,1])rr(rx+d*112-7,530,14,46,6),fill('#a06a42');
  /* teapot with steam (flips) */
  ell(rx-72,484,40,30);fill(radial(rx-86,464,66,[[0,'#ffb3c9'],[1,'#e65c8a']]));
  ctx.beginPath();ctx.moveTo(rx-108,478);ctx.quadraticCurveTo(rx-138,466,rx-132,446);ctx.quadraticCurveTo(rx-114,452,rx-102,464);fill('#e65c8a');
  ctx.strokeStyle='#c9184a';ctx.lineWidth=7;ctx.beginPath();ctx.arc(rx-34,482,17,-1.2,1.2);ctx.stroke();
  circ(rx-72,452,9);fill('#c9184a');
  ctx.strokeStyle='rgba(150,120,160,.75)';ctx.lineWidth=4;ctx.lineCap='round';
  const sd=v?-1:1;ctx.beginPath();ctx.moveTo(rx-128,442);ctx.quadraticCurveTo(rx-128+16*sd,424,rx-128,406);ctx.quadraticCurveTo(rx-128-13*sd,390,rx-128,374);ctx.stroke();
  /* cups + sugar cubes (count changes) */
  for(const dx of[8,74]){ell(rx+dx,510,26,8);fill('#e9dcff');
    ctx.beginPath();ctx.arc(rx+dx,492,21,.05*Math.PI,.95*Math.PI);fill('#ffffff');outline('rgba(190,160,200,.5)',2);
    ell(rx+dx,492,21,6);fill('#c98a5a');}
  const cubes=v?3:2;for(let i=0;i<cubes;i++){rr(rx+108+(i%2)*20,492-Math.floor(i/2)*19,18,18,4);fill('#ffffff');outline('rgba(190,160,200,.6)',2);}
  paw(rx-128,500,18,'#f7ecf4');paw(rx+128,500,18,'#f7ecf4');
  butterfly(168,168,1.05,'#ff8fab',v===1);butterfly(452,150,.85,'#7fd1e8',false);
  grassTufts(141,516);flowerField(151,528,24);vignette();}
/* ---- 6. Captain Waddle's Harbour ---- */
function sceneHarbour(v){ctx.fillStyle=grad(0,0,600,[[0,'#ffd9a0'],[.45,'#ffb98a'],[1,'#7ec8e8']]);ctx.fillRect(0,0,PW,PH);
  sunFace(536,78,38,false);cloud(130,66,.95);cloud(340,48,.7);
  /* sea */
  ctx.beginPath();ctx.moveTo(0,404);ctx.bezierCurveTo(170,378,450,378,616,404);ctx.lineTo(616,600);ctx.lineTo(0,600);
  fill(grad(0,384,600,[[0,'#4ecdc4'],[.5,'#2a9dc4'],[1,'#146b8f']]));
  speckle(161,0,420,616,170,90,['rgba(255,255,255,.30)','rgba(8,70,100,.22)'],3);
  ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=4;ctx.lineCap='round';
  const R=rng(171);for(let i=0;i<16;i++){const wx=20+R()*576,wy=430+R()*150;ctx.beginPath();ctx.arc(wx,wy,16+R()*14,Math.PI*1.08,Math.PI*1.72);ctx.stroke();}
  /* lighthouse (stripe count changes) */
  shadow(96,430,66,13,.25);
  ctx.beginPath();ctx.moveTo(58,428);ctx.lineTo(72,196);ctx.lineTo(120,196);ctx.lineTo(134,428);ctx.closePath();
  fill('#f7ead8');
  ctx.save();ctx.beginPath();ctx.moveTo(58,428);ctx.lineTo(72,196);ctx.lineTo(120,196);ctx.lineTo(134,428);ctx.closePath();ctx.clip();
  ctx.fillStyle='#e63950';const stripes=v?4:3;
  for(let i=0;i<stripes;i++)ctx.fillRect(50,224+i*(196/stripes),92,34);
  ctx.restore();
  rr(66,158,60,42,9);fill('#33241f');rr(76,166,40,26,6);fill('#ffe98a');
  circ(96,179,30);fill(radial(96,179,34,[[0,'rgba(255,233,138,.85)'],[1,'rgba(255,233,138,0)']]));
  ctx.beginPath();ctx.moveTo(58,160);ctx.lineTo(96,124);ctx.lineTo(134,160);ctx.closePath();fill('#c9184a');
  rr(84,368,24,60,11);fill('#7a4a28');
  /* boat (flag flips, number changes) */
  shadow(486,452,104,14,.25);
  ctx.beginPath();ctx.moveTo(398,404);ctx.lineTo(574,404);ctx.lineTo(544,452);ctx.lineTo(428,452);ctx.closePath();
  fill(grad(0,404,452,[[0,'#c96f4a'],[1,'#8a4a28']]));rr(392,390,188,20,9);fill('#a06a42');
  rr(480,262,10,132,5);fill('#7a4a28');
  ctx.beginPath();ctx.moveTo(494,272);ctx.quadraticCurveTo(556,322,494,378);ctx.closePath();fill('#fff6e8');outline('rgba(190,150,110,.5)',2);
  ctx.beginPath();ctx.moveTo(476,282);ctx.quadraticCurveTo(424,326,476,378);ctx.closePath();fill('#ffd9e8');
  ctx.save();ctx.translate(490,252);ctx.scale(v?-1:1,1);
  ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(46,-4);ctx.lineTo(0,8);ctx.closePath();fill('#ff5d73');ctx.restore();
  txt(v?'4':'7',486,428,30,'#ffe9b8');
  /* crates of fish (one fish missing in v) */
  for(const[cx,cy]of[[128,512],[128,462]]){rr(cx-48,cy-24,96,48,8);fill(grad(0,cy-24,cy+24,[[0,'#d9a86c'],[1,'#a06a42']]));
    ctx.strokeStyle='#7a4a28';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(cx-48,cy);ctx.lineTo(cx+48,cy);ctx.stroke();}
  const fish=v?[96,140]:[84,118,152];
  for(const fx2 of fish){ell(fx2,430,20,10,-.35);fill('#bfe8ff');outline('#5aa8cc',2);
    ctx.beginPath();ctx.moveTo(fx2+16,424);ctx.lineTo(fx2+30,412);ctx.lineTo(fx2+28,434);fill('#5aa8cc');circ(fx2-11,427,3);fill('#263238');}
  /* anchor (moved in v) */
  const ax=v?540:500;ctx.strokeStyle='#455a6b';ctx.lineWidth=8;ctx.lineCap='round';
  circ(ax,500,11);ctx.stroke();ctx.beginPath();ctx.moveTo(ax,511);ctx.lineTo(ax,556);ctx.stroke();
  ctx.beginPath();ctx.moveTo(ax-24,528);ctx.lineTo(ax+24,528);ctx.stroke();
  ctx.beginPath();ctx.arc(ax,532,28,.15*Math.PI,.85*Math.PI);ctx.stroke();
  /* seagull (missing in v) */
  if(!v){ell(238,128,30,17,-.15);fill('#ffffff');circ(264,114,14);fill('#fff');
    ctx.beginPath();ctx.moveTo(276,114);ctx.lineTo(294,120);ctx.lineTo(276,124);fill('#ffb340');
    circ(268,111,3);fill('#263238');ell(232,124,19,9,-.5);fill('#dbe8f2');}
  bird(360,104,.8,'#ffffff',false);
  /* Captain Waddle: big penguin front and centre */
  const gx=308;shadow(gx,570,118,19,.32);
  ell(gx,470,100,104);fill(radial(gx-34,392,205,[[0,'#5a6b85'],[.6,'#36455c'],[1,'#222e42']]));
  ell(gx,492,62,78);fill(radial(gx-16,440,130,[[0,'#ffffff'],[1,'#dceaf5']]));
  if(v)heart(gx,486,1.5,'#ff8fab');
  for(const d of[-1,1]){ell(gx+d*98,466,25,62,d*.4);fill('#2c3a50');}
  circ(gx,330,76);fill(radial(gx-26,276,142,[[0,'#647691'],[.6,'#3d4e68'],[1,'#28364c']]));
  ell(gx-34,338,36,42);fill('#ffffff');ell(gx+34,338,36,42);fill('#ffffff');
  face(gx,324,1.08,{mouth:'smile'});
  ctx.beginPath();ctx.moveTo(gx-15,356);ctx.lineTo(gx+15,356);ctx.lineTo(gx,374);ctx.closePath();fill('#ff9d2e');
  /* captain hat */
  ell(gx,262,62,20);fill('#fff6e8');ctx.beginPath();ctx.arc(gx,262,56,Math.PI,0);fill('#fff6e8');
  rr(gx-58,252,116,17,8);fill('#27567f');star(gx,240,1,'#ffd166');
  if(!v){rr(gx-60,396,120,27,13);fill('#ff5d73');for(let i=0;i<4;i++){rr(gx-50+i*28,396,12,27,6);fill('#c9184a');}
    rr(gx+36,418,30,66,12);fill('#c9184a');}
  for(const d of[-1,1]){ell(gx+d*44,574,34,13);fill('#ff9d2e');}
  vignette();}
/* ================= DATA ================= */
const SCENES=[
 {name:"Bruno's Bakery",paint:sceneBakery,diffs:[
  [76,80,52,'sun gains sunglasses'],[308,250,46,'chef-hat band colour'],[344,306,36,'Bruno winks'],
  [308,392,40,'bow tie missing'],[96,428,46,'price 5 becomes 9'],[428,104,40,'bird flips'],
  [387,270,44,'curtain dots become stripes'],[545,178,42,'bunting flag missing'],
  [240,486,52,'a cupcake is missing'],[472,528,48,'flower pot moved']]},
 {name:"Fiona's Post Office",paint:scenePost,diffs:[
  [450,272,44,'clock hands move'],[451,382,36,'house number 12 to 21'],[356,452,46,'envelope stamp heart to star'],
  [252,412,52,'scarf missing'],[96,412,42,'letter appears in postbox'],[500,408,48,'top parcel missing'],
  [150,140,40,'bird flips'],[180,214,42,'flower appears on ear'],[96,478,42,'postbox word changes']]},
 {name:"Professor Hoot's Library",paint:sceneLibrary,diffs:[
  [512,92,58,'crescent moon flips'],[150,120,36,'extra star appears'],[272,306,40,'Hoot winks'],
  [344,306,40,'star on glasses lens'],[116,452,40,'candle snuffed out'],[500,452,44,'tea steam flips'],
  [256,486,44,'book letter A becomes B'],[530,252,44,'lantern goes dark'],[360,500,42,'book heart becomes star']]},
 {name:"Pip's Pond Party",paint:scenePond,diffs:[
  [528,214,52,'balloon missing'],[308,222,44,'crown becomes a flower'],[356,290,40,'Pip winks'],
  [112,312,44,'cake candle missing'],[532,340,42,'duckling hat missing'],[452,168,52,'dragonfly flips'],
  [492,462,40,'lily flower colour'],[120,540,52,'pond ripple rings'],[400,340,52,'tongue catches a fly']]},
 {name:"Rosie's Garden Tea",paint:sceneTea,diffs:[
  [356,264,42,'ear bow missing'],[96,414,46,'tea sign 3 becomes 8'],[164,540,44,'a carrot is missing'],
  [548,330,48,'sunflower centre shade'],[164,430,52,'teapot steam flips'],[292,356,42,'Rosie mouth opens'],
  [420,492,46,'sugar cube added'],[498,548,54,'watering can moved'],[168,168,40,'butterfly flips'],
  [516,435,42,'fence plank missing']]},
 {name:"Captain Waddle's Harbour",paint:sceneHarbour,diffs:[
  [96,320,52,'lighthouse stripes'],[512,248,44,'boat flag flips'],[486,428,38,'boat number 7 to 4'],
  [308,428,54,'scarf missing'],[308,486,42,'heart patch appears'],[118,430,52,'a fish is missing'],
  [520,528,48,'anchor moved'],[252,122,48,'seagull missing'],[308,240,40,'captain hat star']]}];
/* ================= STATE ================= */
let scene=0,found=new Set(),mistakes=0,hints=3,score=0,combo=0,timeLeft=150,over=null,msg='',hintAt=null,missAt=null,muted=false,cross=null,cleared=new Set(),lastTick=performance.now(),started=false;
const buttons=[];
function remaining(){return SCENES[scene].diffs.length-found.size;}
function say(s){msg=s;statusEl.textContent=s;}
function reset(i,keepScore){scene=i;found=new Set();mistakes=0;hints=3;combo=0;timeLeft=150;over=null;hintAt=null;missAt=null;cross=null;
  if(!keepScore)score=0;say(`Find ${SCENES[i].diffs.length} differences in ${SCENES[i].name}. Click either picture!`);draw();}
function stageCover(){reset(0);started=true;found=new Set([0,2,8]);score=650;combo=3;timeLeft=128;
  say('Bruno is winking and the sun has shades — 7 differences still hide in Bramblewick!');draw();}
/* ================= SOUND (synthesized, optional) ================= */
let AC=null;function beep(f,d=.14,type='sine',g=.12){if(muted)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();
  const o=AC.createOscillator(),gn=AC.createGain();o.type=type;o.frequency.value=f;
  gn.gain.setValueAtTime(g,AC.currentTime);gn.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d);
  o.connect(gn).connect(AC.destination);o.start();o.stop(AC.currentTime+d);}catch(e){}}
const sfx={find(){beep(880,.12);setTimeout(()=>beep(1318,.18),90);},miss(){beep(180,.2,'triangle',.14);},
  win(){[659,784,988,1318].forEach((f,i)=>setTimeout(()=>beep(f,.22),i*130));},lose(){[392,330,262].forEach((f,i)=>setTimeout(()=>beep(f,.25,'triangle'),i*160));}};
/* ================= GAMEPLAY ================= */
function pick(px,py){if(over)return;
  for(const b of buttons)if(px>=b.x&&px<=b.x+b.w&&py>=b.y&&py<=b.y+b.h){b.fn();return;}
  for(let side=0;side<2;side++){const lx=px-PX[side],ly=py-PY;
    if(lx<0||lx>PW||ly<0||ly>PH)continue;
    const diffs=SCENES[scene].diffs;
    for(let i=0;i<diffs.length;i++){const[dx,dy,r,label]=diffs[i];
      if(Math.hypot(lx-dx,ly-dy)<=r){
        if(found.has(i)){registerMiss(px,py,'Already found that one!');return;}
        found.add(i);combo++;const gain=200+50*(combo-1);score+=gain;hintAt=null;sfx.find();
        say(`Found: ${label}! +${gain}  ·  ${remaining()} to go.`);
        if(remaining()===0)winScene();draw();return;}}
    registerMiss(px,py,'Not a difference — look again!');return;}}
function registerMiss(px,py,text){mistakes++;combo=0;score=Math.max(0,score-100);missAt={x:px,y:py,t:performance.now()};sfx.miss();
  if(mistakes>=3){over='lose';say('Three mistakes — the village wins this round.');sfx.lose();}
  else say(`${text} Mistake ${mistakes} of 3, −100.`);draw();}
function winScene(){over='win';cleared.add(scene);const bonus=Math.round(timeLeft)*5+hints*150;score+=bonus;sfx.win();
  say(`Scene cleared! Time + hint bonus +${bonus}.`);}
function useHint(){if(over||hints<=0){if(hints<=0)say('No hints left in this scene.');draw();return;}
  const left=SCENES[scene].diffs.map((d,i)=>i).filter(i=>!found.has(i));
  if(!left.length)return;hints--;score=Math.max(0,score-200);
  hintAt={i:left[(Math.random()*left.length)|0],t:performance.now()};
  say(`Hint: follow the pulsing ring. −200 · ${hints} hints left.`);draw();}
setInterval(()=>{const now=performance.now(),dt=(now-lastTick)/1000;lastTick=now;
  if(started&&!over&&!params.get('shot')&&!params.get('test')){timeLeft-=dt;
    if(timeLeft<=0){timeLeft=0;over='lose';say('Time is up — the differences stay hidden.');sfx.lose();}draw();}
  else if((hintAt||missAt)&&!params.get('test'))draw();},250);
/* ================= DRAW ================= */
function panel(side){ctx.save();rr(PX[side],PY,PW,PH,18);ctx.clip();ctx.translate(PX[side],PY);
  SCENES[scene].paint(side);
  for(const i of found){const[dx,dy,r]=SCENES[scene].diffs[i];
    circ(dx,dy,Math.min(r,52));ctx.strokeStyle='#ffd166';ctx.lineWidth=7;ctx.stroke();
    circ(dx,dy,Math.min(r,52));ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=2;ctx.stroke();
    circ(dx+Math.min(r,52)*.72,dy-Math.min(r,52)*.72,15);fill('#2e9e57');outline('#fff',3);
    ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();
    ctx.moveTo(dx+Math.min(r,52)*.72-7,dy-Math.min(r,52)*.72);ctx.lineTo(dx+Math.min(r,52)*.72-2,dy-Math.min(r,52)*.72+6);
    ctx.lineTo(dx+Math.min(r,52)*.72+8,dy-Math.min(r,52)*.72-6);ctx.stroke();}
  if(hintAt){const[dx,dy,r]=SCENES[scene].diffs[hintAt.i];
    const pulse=1+.16*Math.sin((performance.now()-hintAt.t)/160);
    circ(dx,dy,Math.min(r,52)*pulse);ctx.strokeStyle='#ff5d73';ctx.lineWidth=6;ctx.setLineDash([12,9]);ctx.stroke();ctx.setLineDash([]);}
  if(cross&&cross.side===side){ctx.strokeStyle='#ff5d73';ctx.lineWidth=4;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(cross.x-22,cross.y);ctx.lineTo(cross.x+22,cross.y);
    ctx.moveTo(cross.x,cross.y-22);ctx.lineTo(cross.x,cross.y+22);ctx.stroke();
    circ(cross.x,cross.y,15);ctx.stroke();}
  ctx.restore();
  rr(PX[side],PY,PW,PH,18);outline('rgba(255,209,102,.9)',4);}
function hudBox(x,w,label,value,col){rr(x,14,w,72,16);fill('rgba(255,248,238,.96)');outline('rgba(255,209,102,.7)',2);
  txt(label,x+w/2,32,15,'#8a6a7a');txt(value,x+w/2,63,36,col);}
function draw(){buttons.length=0;
  ctx.fillStyle=grad(0,0,800,[[0,'#3b2145'],[.6,'#2b1a2e'],[1,'#1e1224']]);ctx.fillRect(0,0,W,H);
  speckle(999,0,0,W,100,70,['rgba(255,209,102,.35)','rgba(255,143,171,.3)'],1.8);
  txt('BRAMBLEWICK',24,40,34,'#ffe9b8','left');txt('spot the difference',26,72,19,'#ffb3c9','left',600);
  hudBox(330,190,'★ REMAINING ★',String(remaining()),'#c9184a');
  hudBox(536,140,'FOUND',`${found.size}/${SCENES[scene].diffs.length}`,'#2e7d46');
  const mm=Math.floor(timeLeft/60),ss=String(Math.floor(timeLeft%60)).padStart(2,'0');
  hudBox(690,130,'TIME',`${mm}:${ss}`,timeLeft<30?'#e63950':'#27567f');
  hudBox(834,170,'SCORE',String(score),'#7b4a00');
  hudBox(1018,110,'HINTS','💡'.repeat(hints)||'—','#b97f00');
  hudBox(1142,122,'MISTAKES','✕'.repeat(mistakes)+'○'.repeat(3-mistakes),mistakes?'#e63950':'#b8a8b8');
  panel(0);panel(1);
  if(missAt&&performance.now()-missAt.t<900){ctx.strokeStyle='#e63950';ctx.lineWidth=7;ctx.lineCap='round';
    const{x,y}=missAt;ctx.beginPath();ctx.moveTo(x-18,y-18);ctx.lineTo(x+18,y+18);ctx.moveTo(x+18,y-18);ctx.lineTo(x-18,y+18);ctx.stroke();}
  /* footer: scene tabs + actions + message */
  const names=['Bakery','Post','Library','Pond','Tea','Harbour'];
  names.forEach((n,i)=>{const x=16+i*128;rr(x,716,120,38,12);
    fill(i===scene?'#ffd166':'rgba(255,248,238,.16)');outline('rgba(255,209,102,.6)',2);
    txt(`${i+1} ${n}${cleared.has(i)?' ✓':''}`,x+60,736,18,i===scene?'#5d3428':'#ffe9b8');
    buttons.push({x,y:716,w:120,h:38,fn:()=>{started=true;reset(i,true);}});});
  const acts=[['💡 Hint',useHint],['↺ Restart',()=>{started=true;reset(scene,true);}],
    [muted?'🔇 Sound':'🔊 Sound',()=>{muted=!muted;draw();}]];
  acts.forEach(([label,fn],i)=>{const x=800+i*150;rr(x,716,140,38,12);fill('rgba(255,248,238,.92)');
    txt(label,x+70,736,19,'#5d3428');buttons.push({x,y:716,w:140,h:38,fn});});
  txt(msg,640,776,20,'#ffe9b8');
  if(over)overlay();}
function overlay(){ctx.fillStyle='rgba(30,14,40,.62)';ctx.fillRect(0,0,W,H);
  rr(390,252,500,296,26);fill(grad(0,252,548,[[0,'#fff8ee'],[1,'#ffe9d6']]));outline('#ffd166',4);
  const stars=over==='win'?(mistakes===0&&hints===3?3:mistakes<=1?2:1):0;
  txt(over==='win'?'🎉 Scene Cleared!':'🌙 So Close!',640,312,42,over==='win'?'#2e7d46':'#c9184a');
  txt('★'.repeat(stars)+'☆'.repeat(3-stars),640,362,44,'#ffb340');
  txt(SCENES[scene].name,640,404,25,'#5d3428');
  txt(`Found ${found.size}/${SCENES[scene].diffs.length} · Score ${score} · Mistakes ${mistakes}`,640,442,21,'#7a5a6a');
  const next=scene<SCENES.length-1;
  const btns=over==='win'&&next?[['Next scene →',()=>reset(scene+1,true)],['Play again',()=>reset(scene,true)]]
    :[['Try again',()=>reset(scene,true)],['Scene 1',()=>reset(0,true)]];
  btns.forEach(([label,fn],i)=>{const x=452+i*196;rr(x,472,180,52,16);fill(i?'#f3e2c8':'#ff5d73');
    txt(label,x+90,499,21,i?'#5d3428':'#ffffff');buttons.push({x,y:472,w:180,h:52,fn});});}
/* ================= INPUT ================= */
function toGame(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height];}
cv.addEventListener('pointerdown',e=>{started=true;const[x,y]=toGame(e);pick(x,y);});
addEventListener('keydown',e=>{started=true;const k=e.key.toLowerCase();
  if(k==='h')useHint();else if(k==='r')reset(scene,true);
  else if(k==='m'){muted=!muted;draw();}
  else if(k>='1'&&k<='6')reset(+k-1,true);
  else if(k.startsWith('arrow')){e.preventDefault();cross=cross||{side:0,x:308,y:300};
    if(k==='arrowleft')cross.x=Math.max(10,cross.x-26);if(k==='arrowright')cross.x=Math.min(PW-10,cross.x+26);
    if(k==='arrowup')cross.y=Math.max(10,cross.y-26);if(k==='arrowdown')cross.y=Math.min(PH-10,cross.y+26);draw();}
  else if(k==='tab'){e.preventDefault();cross=cross||{side:0,x:308,y:300};cross.side=1-cross.side;draw();}
  else if(k==='enter'&&cross)pick(PX[cross.side]+cross.x,PY+cross.y);});
/* ================= SHOTS + SELF-TEST ================= */
const shot=params.get('shot');
if(shot==='cover'||!shot)stageCover();
else if(shot.startsWith('scene')){const i=Math.min(5,Math.max(0,+shot.slice(5)-1));reset(i);started=true;
  found=new Set([0,1]);score=450;combo=2;timeLeft=118;say(`${SCENES[i].name} — ${remaining()} differences to find. Click either picture!`);}
else if(shot==='win'){reset(3);started=true;found=new Set(SCENES[3].diffs.map((_,i)=>i));score=2450;timeLeft=74;over='win';cleared.add(3);say('Scene cleared!');}
else if(shot==='hint'){reset(4);started=true;found=new Set([0,4]);score=400;hints=2;hintAt={i:2,t:performance.now()-400};say('Hint: follow the pulsing ring.');}
fit();
if(params.get('test')==='1'){const out=[];const T=(name,ok)=>out.push(`${ok?'PASS':'FAIL'} ${name}`);
  T('6 scenes, 9-10 diffs each',SCENES.length===6&&SCENES.every(s=>s.diffs.length>=9&&s.diffs.length<=10));
  T('all diff coords inside panel',SCENES.every(s=>s.diffs.every(([x,y,r])=>x-r>-40&&x< PW&&y>0&&y<PH&&r>=34)));
  stageCover();T('cover stages 3 found / 7 remain',found.size===3&&remaining()===7);
  reset(0);const d0=SCENES[0].diffs[0];pick(PX[1]+d0[0],PY+d0[1]);T('click right panel finds',found.has(0)&&remaining()===9);
  const m0=mistakes;pick(PX[0]+d0[0],PY+d0[1]);T('re-click found is a miss',mistakes===m0+1);
  useHint();T('hint targets an unfound diff',hintAt&&!found.has(hintAt.i)&&hints===2);
  for(let i=0;i<SCENES[0].diffs.length;i++)if(!found.has(i)){const d=SCENES[0].diffs[i];pick(PX[0]+d[0],PY+d[1]);}
  T('finding all wins',over==='win'&&remaining()===0);
  reset(1);T('scene switch resets',scene===1&&found.size===0&&mistakes===0&&hints===3);
  pick(PX[0]+8,PY+592);pick(PX[0]+8,PY+592);pick(PX[0]+8,PY+592);T('3 mistakes lose',over==='lose');
  reset(2);T('restart clears',found.size===0&&over===null&&mistakes===0);
  const pass=out.filter(l=>l.startsWith('PASS')).length;
  ctx.fillStyle='rgba(20,10,28,.94)';ctx.fillRect(240,180,800,440);
  txt(`SELF-TEST ${pass}/${out.length}`,640,224,34,pass===out.length?'#7ed491':'#ff8fab');
  out.forEach((l,i)=>txt(l,300,268+i*32,21,l.startsWith('PASS')?'#d8f7e3':'#ffb3c9','left',600));
  document.title=`TEST ${pass}/${out.length} `+out.filter(l=>l.startsWith('FAIL')).join(';');window.__test=out;}
