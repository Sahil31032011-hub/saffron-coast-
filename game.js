
/* Reliable welcome-screen controls: supports mouse, touch and keyboard. */
(function(){
  var byId=function(id){return document.getElementById(id)};
  var welcome=byId('welcome'),go=byId('wgo');
  if(!welcome||!go||go.dataset.welcomeFallback==='1')return;
  go.dataset.welcomeFallback='1';
  var advanced=false;
  function advance(){
    if(advanced||welcome.classList.contains('hidden'))return;
    advanced=true;
    welcome.classList.add('hidden');
    var howto=byId('howto'),menu=byId('menu'),seen=false;
    try{seen=!!localStorage.getItem('saffron-coast-howto')}catch(e){}
    if(!seen&&howto)howto.classList.remove('hidden');
    else if(menu)menu.classList.remove('hidden');
  }
  go.addEventListener('pointerup',advance);
  go.addEventListener('click',advance);
  document.addEventListener('keydown',function(e){
    if((e.key==='Enter'||e.code==='Space')&&!welcome.classList.contains('hidden'))advance();
  });
  var continueBtn=byId('hgot');
  if(continueBtn)continueBtn.addEventListener('click',function(){
    var howto=byId('howto'),menu=byId('menu');
    if(howto)howto.classList.add('hidden');
    if(menu)menu.classList.remove('hidden');
    try{localStorage.setItem('saffron-coast-howto','1')}catch(e){}
  });
})();



(function(){
'use strict';
var P=700,R=130,N=12,W=N*P;
var $=function(id){return document.getElementById(id)};
var cv=$('c'),ctx=cv.getContext('2d');
var vw=1,vh=1,dpr=1;
function resize(){
  var st=$('stage');dpr=Math.min(2,window.devicePixelRatio||1);
  vw=Math.max(1,st.clientWidth);vh=Math.max(1,st.clientHeight);
  cv.width=Math.round(vw*dpr);cv.height=Math.round(vh*dpr);
}
if(window.ResizeObserver){new ResizeObserver(resize).observe($('stage'))}
window.addEventListener('resize',resize);resize();
if('ontouchstart' in window||navigator.maxTouchPoints>0){document.body.classList.add('touch')}

/* ---------- helpers ---------- */
function clamp(v,a,b){return v<a?a:v>b?b:v}
function rnd(a,b){return a+Math.random()*(b-a)}
function pick(arr){return arr[Math.floor(Math.random()*arr.length)]}
function angDiff(a,b){var d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function rr(g,x,y,w,h,r){r=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function node(i,j){return{x:i*P,y:j*P}}

/* ---------- city ---------- */
var seed=mulberry(20261117);
var RAILY=5.5*P,RUNY=2.5*P,RUNX0=8*P+R/2,RUNX1=12*P-R/2;
function biomeAt(x,y){return y>=7*P?'winter':x>=7*P?'desert':'city'}
var PALS={
  city:['#8a93a8','#a58f7c','#7d9aa5','#b3a48c','#8f8aa8','#9a7f7f','#7fa092','#c0a67a','#9aa0ad'],
  desert:['#d9b779','#c9a463','#e3c58a','#bf9a5a','#d2ab6e'],
  winter:['#eef3f8','#dfe8f1','#e6ecf5','#d4dfeb']
};
var AWN=['#ff4d5e','#27d3b5','#ff9d2e','#4d8dff','#a05cff'];
var SHOPN=['CAFE','MART','BANK','PHARMA','DINER','BOOKS','BAKERY','PIZZA','GADGETS','TAILOR'];
var blocks=[],bld=[],solids=[],peds=[],curBio='city';
function shade(hex,f){var n=parseInt(hex.slice(1),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;r=Math.round(r*f);g=Math.round(g*f);b=Math.round(b*f);return 'rgb('+r+','+g+','+b+')'}
function addBuilding(x,y,w,h,cx,cy,opt){
  opt=opt||{};
  var dc=Math.hypot(cx-3.5*P,cy-3.5*P)/(4.9*P);
  var ht=curBio==='desert'?Math.round(10+seed()*22):curBio==='winter'?Math.round(14+seed()*34):Math.round(18+seed()*50+(1-clamp(dc,0,1))*70);
  var pal=PALS[curBio],roof=opt.roof||pal[Math.floor(seed()*pal.length)];
  var det=[],n=Math.floor(seed()*4);
  for(var k=0;k<n;k++){var dw=14+seed()*22,dh=12+seed()*18;det.push({x:8+seed()*(Math.max(1,w-dw-16)),y:8+seed()*(Math.max(1,h-dh-16)),w:dw,h:dh,c:shade(roof,0.82)})}
  var b={x:x,y:y,w:w,h:h,h3:opt.h3||ht,roof:roof,wall:shade(roof,curBio==='winter'?.72:.55),edge:shade(roof,0.72),det:det,bio:curBio};
  if(opt.label){b.label=opt.label;b.lcol=opt.lcol||'#fff';b.kind=opt.kind}
  else if(curBio==='city'&&w>130&&h>110&&seed()<.32){b.shop={name:SHOPN[Math.floor(seed()*SHOPN.length)],col:AWN[Math.floor(seed()*AWN.length)]}}
  bld.push(b);solids.push({x:x,y:y,w:w,h:h});
}
function splitLot(x,y,w,h,depth,bx,by){
  if(depth<=0||w<170||h<170){addBuilding(x,y,w,h,bx,by);return}
  var gap=14;
  if(w>=h){var r=0.36+seed()*0.28,w1=Math.round((w-gap)*r);splitLot(x,y,w1,h,depth-1,bx,by);splitLot(x+w1+gap,y,w-w1-gap,h,depth-1,bx,by)}
  else{var r2=0.36+seed()*0.28,h1=Math.round((h-gap)*r2);splitLot(x,y,w,h1,depth-1,bx,by);splitLot(x,y+h1+gap,w,h-h1-gap,depth-1,bx,by)}
}
(function buildCity(){
  var s=P-R,inset=18;
  for(var i=0;i<N;i++)for(var j=0;j<N;j++){
    var x0=i*P+R/2,y0=j*P+R/2,cxm=x0+s/2,cym=y0+s/2;
    curBio=biomeAt(cxm,cym);
    var b={i:i,j:j,x:x0,y:y0,s:s,park:false,trees:[],pond:null,bio:curBio,air:false,rail:false,station:false};
    var iw=s-2*inset;
    if(i===4&&j===1){addBuilding(x0+inset,y0+inset,iw,iw,cxm,cym,{label:'POLICE',lcol:'#ffffff',kind:'police',roof:'#cfd8ee',h3:46})}
    else if(i===1&&j===1){addBuilding(x0+inset,y0+inset,iw,iw,cxm,cym,{label:'SHOWROOM',lcol:'#0d111c',kind:'showroom',roof:'#9fe8dc',h3:40})}
    else if(j===5&&i<7){
      b.rail=true;var half=s/2-58;
      if(i===3){b.station=true;addBuilding(x0+inset,y0+inset,iw,half-40,cxm,cym,{label:'STATION',lcol:'#0d111c',kind:'station',roof:'#e9d9b8',h3:38})}
      else splitLot(x0+inset,y0+inset,iw,half,1,cxm,cym);
      splitLot(x0+inset,cym+40,iw,half,1,cxm,cym);
    }
    else if(i>=8&&j===2){b.air=true}
    else if(i>=8&&j===3){
      b.air=true;
      if(i===8)addBuilding(x0+inset,y0+inset,iw,iw*.52,cxm,cym,{label:'AIRPORT',lcol:'#0d111c',kind:'terminal',roof:'#dfe6f5',h3:44});
      else if(i===9){addBuilding(x0+inset+10,y0+inset+10,iw*.42,iw*.4,cxm,cym,{label:'HANGAR',lcol:'#0d111c',kind:'hangar',roof:'#9aa3b4',h3:30});addBuilding(x0+inset+iw*.52,y0+inset+10,iw*.42,iw*.4,cxm,cym,{label:'HANGAR',lcol:'#0d111c',kind:'hangar',roof:'#9aa3b4',h3:30})}
    }
    else{
      var pk=curBio==='city'?(seed()<.15&&!(i===3&&j===3)):curBio==='desert'?seed()<.4:seed()<.22;
      if(pk){
        b.park=true;
        var nt=curBio==='desert'?10:16;
        for(var t=0;t<nt;t++)b.trees.push({x:x0+40+seed()*(s-80),y:y0+40+seed()*(s-80),r:curBio==='desert'?9+seed()*7:11+seed()*11});
        if(seed()<(curBio==='desert'?.3:.6))b.pond={x:x0+s*0.5+(seed()-0.5)*120,y:y0+s*0.5+(seed()-0.5)*120,rx:70+seed()*40,ry:45+seed()*30};
      }else splitLot(x0+inset,y0+inset,iw,iw,curBio==='desert'?Math.floor(seed()*2):Math.floor(seed()*3),cxm,cym);
    }
    blocks.push(b);
  }
  var s2=s,col=['#e8c9a0','#c68a5e','#a96f4b','#8a5a3c'],shirt=['#ff9d2e','#27d3b5','#ff4d5e','#4d8dff','#f2f2f2','#7a5cff'];
  for(var p=0;p<110;p++){
    var bi,bj;do{bi=Math.floor(seed()*N);bj=Math.floor(seed()*N)}while(blocks[bi*N+bj].air);
    peds.push({bi:bi,bj:bj,s:seed()*4*(s2-30),dir:seed()<.5?1:-1,col:col[Math.floor(seed()*4)],shirt:shirt[Math.floor(seed()*6)]});
  }
  for(var cn=0,cg=0;cn<45&&cg<450;cg++){
    var ci=Math.floor(seed()*(N+1)),cj=Math.floor(seed()*(N+1)),sd=Math.floor(seed()*4),cx=ci*P,cy=cj*P,o={cross:true,h:0,u:seed(),dir:seed()<.5?1:-1,col:col[Math.floor(seed()*4)],shirt:shirt[Math.floor(seed()*6)]};
    if(sd===0&&cj>0){o.x0=cx-R/2+12;o.x1=cx+R/2-12;o.y0=o.y1=cy-R/2-16}
    else if(sd===1&&cj<N){o.x0=cx-R/2+12;o.x1=cx+R/2-12;o.y0=o.y1=cy+R/2+16}
    else if(sd===2&&ci>0){o.y0=cy-R/2+12;o.y1=cy+R/2-12;o.x0=o.x1=cx-R/2-16}
    else if(sd===3&&ci<N){o.y0=cy-R/2+12;o.y1=cy+R/2-12;o.x0=o.x1=cx+R/2+16}
    else continue;
    o.u=o.dir>0?0:1;o.crossing=false;o.wait=seed()*.9;o.avoidCd=0;
    o.len=Math.hypot(o.x1-o.x0,o.y1-o.y0);peds.push(o);cn++;
  }
})();
function pedPos(p){
  if(p.h>0)return[p.hx,p.hy];
  if(p.cross)return[p.x0+(p.x1-p.x0)*p.u,p.y0+(p.y1-p.y0)*p.u];
  var b=blocks[p.bi*N+p.bj],s=b.s-18,per=4*s,d=((p.s%per)+per)%per,x=b.x+9,y=b.y+9;
  if(d<s)return[x+d,y];d-=s;if(d<s)return[x+s,y+d];d-=s;if(d<s)return[x+s-d,y+s];d-=s;return[x,y+s-d];
}

/* ---------- vehicles ---------- */
var CARS={
  sprint:{name:'Sprint',kind:'sport',L:50,W:24,color:'#ff4d5e',max:440,acc:540,steer:2.8,grip:7.5,hp:100,speed:.95,handling:.8,armor:.35},
  cruiser:{name:'Cruiser',kind:'sedan',L:52,W:25,color:'#27d3b5',max:370,acc:420,steer:2.6,grip:8.5,hp:140,speed:.75,handling:.7,armor:.6},
  rover:{name:'Rover',kind:'suv',L:54,W:28,color:'#ff9d2e',max:340,acc:380,steer:2.35,grip:9.5,hp:200,speed:.65,handling:.55,armor:.95},
  torque:{name:'Torque GT',kind:'sport',stripe:false,L:52,W:24,color:'#2b6bff',max:420,acc:500,steer:2.8,grip:8.2,hp:130,speed:.82,handling:.88,armor:.5,price:1500,tag:'Sharp luxury coupe'},
  brawler:{name:'Brawler V8',kind:'muscle',L:56,W:26,color:'#262b36',max:455,acc:610,steer:2.4,grip:6.8,hp:160,speed:.9,handling:.5,armor:.7,price:2200,tag:'Loud muscle car'},
  raptor:{name:'Raptor SV',kind:'super',L:56,W:25,color:'#e8e000',max:520,acc:650,steer:2.9,grip:7.3,hp:90,speed:.97,handling:.75,armor:.25,price:4000,tag:'Wedge-shaped supercar'},
  phantom:{name:'Phantom X',kind:'super',L:58,W:25,color:'#8a4dff',max:570,acc:720,steer:3.0,grip:7.8,hp:85,speed:1,handling:.92,armor:.2,price:7500,tag:'Fastest car in the city'}
};
var POLICE={name:'Police',kind:'police',L:52,W:25,color:'#f4f6fb',max:350,acc:480,steer:2.7,grip:8,hp:9999};
var TKINDS=[
  {kind:'hatch',L:42,W:21,w:.3},{kind:'sedan',L:50,W:23,w:.28},{kind:'taxi',L:50,W:23,w:.14,color:'#f2c230'},
  {kind:'rick',L:34,W:19,w:.14,color:'#2fa35b'},{kind:'van',L:58,W:26,w:.14}
];
var TCOLS=['#d9dde6','#3c4a66','#a83b3b','#2f6d5a','#e0c66a','#6b6f7a','#d7d2c4','#1f2430','#6a4a8c'];

function drawVeh(g,v,t){
  var s=v.spec,L=s.L,Wd=s.W,k=s.kind;
  g.save();g.translate(v.x,v.y);g.rotate(v.a);
  var ca2=Math.cos(v.a),sa3=Math.sin(v.a),sox=3.5*ca2+6*sa3,soy=-3.5*sa3+6*ca2;g.fillStyle='rgba(0,0,0,.32)';rr(g,-L/2+sox,-Wd/2+soy,L,Wd,7);g.fill();
  if(k==='super'){
    g.fillStyle=s.color;g.beginPath();g.moveTo(-L/2,-Wd/2);g.lineTo(L*.08,-Wd/2);g.lineTo(L/2,-Wd*.2);g.lineTo(L/2,Wd*.2);g.lineTo(L*.08,Wd/2);g.lineTo(-L/2,Wd/2);g.closePath();g.fill();
    g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-L*.08,-Wd/2+1,L*.22,3);g.fillRect(-L*.08,Wd/2-4,L*.22,3);
    g.fillStyle='#10161f';rr(g,-L*.16,-Wd/2+5,L*.34,Wd-10,6);g.fill();
    g.fillStyle='rgba(255,255,255,.18)';rr(g,-L*.1,-Wd/2+7,L*.2,Wd-14,4);g.fill();
    g.fillStyle='#14181f';g.fillRect(-L/2-2,-Wd/2-2,6,Wd+4);g.fillRect(-L/2+2,-Wd/2-2,2,Wd+4);
    g.fillStyle='#fff3b8';g.fillRect(L/2-6,-Wd*.2+1,5,3);g.fillRect(L/2-6,Wd*.2-4,5,3);
    g.fillStyle='#d8283a';g.fillRect(-L/2+4,-Wd/2+3,2.5,Wd-6);
  }else if(k==='rick'){
    g.fillStyle='#1a1d25';g.fillRect(L/2-8,-Wd/2+2,6,3);g.fillRect(L/2-8,Wd/2-5,6,3);g.fillRect(-L/2,-Wd/2+2,8,4);g.fillRect(-L/2,Wd/2-6,8,4);
    g.fillStyle=s.color;rr(g,-L/2+2,-Wd/2+1,L-4,Wd-2,8);g.fill();
    g.fillStyle='#1d2a1e';rr(g,-L/2+7,-Wd/2+3,L*0.55,Wd-6,4);g.fill();
    g.fillStyle='#f2c230';rr(g,-L/2+9,-Wd/2+5,L*0.5,Wd-10,3);g.fill();
    g.fillStyle='#ffe9a8';g.fillRect(L/2-5,-2,3,4);
  }else{
    g.fillStyle=s.color;rr(g,-L/2,-Wd/2,L,Wd,k==='sport'?9:k==='van'?4:6);g.fill();
    if(k==='muscle'){g.fillStyle='rgba(255,255,255,.85)';g.fillRect(L*.04,-4.5,L*.46,3);g.fillRect(L*.04,1.5,L*.46,3);g.fillRect(-L/2+2,-4.5,L*.22,3);g.fillRect(-L/2+2,1.5,L*.22,3)}
    if(k==='sport'&&s.stripe!==false){g.fillStyle='rgba(255,255,255,.85)';g.fillRect(-L/2+3,-2.5,L-6,2);g.fillRect(-L/2+3,.5,L-6,2);g.fillStyle='#14181f';g.fillRect(-L/2-1,-Wd/2+2,3,Wd-4)}
    var cx=-L*.2,cw=L*.4;
    if(k==='suv'){cx=-L*.3;cw=L*.52}
    if(k==='van'){cx=-L*.38;cw=L*.62}
    if(k==='sport'){cx=-L*.18;cw=L*.34}
    g.fillStyle='#16222f';rr(g,cx,-Wd/2+2.5,cw,Wd-5,4);g.fill();
    g.fillStyle=k==='police'?'#e8ecf4':shade(s.color.length===7?s.color:'#888888',1.12);rr(g,cx+3,-Wd/2+4.5,cw-8,Wd-9,3);g.fill();
    if(k==='suv'){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(cx+4,-Wd/2+5,2,Wd-10);g.fillRect(cx+cw-8,-Wd/2+5,2,Wd-10)}
    if(k==='taxi'){g.fillStyle='#111';for(var q=0;q<L-6;q+=6){g.fillRect(-L/2+3+q,-Wd/2+(((q/6)|0)%2?4:1),3,2)}g.fillStyle='#fff7d0';g.fillRect(cx+cw/2-4,-3,8,6)}
    if(k==='police'){
      g.fillStyle='#16327a';g.fillRect(L/2-14,-Wd/2+1,10,Wd-2);g.fillRect(-L/2+3,-Wd/2+1,6,Wd-2);
      var on=Math.floor((t||0)*8)%2===0;
      g.fillStyle=on?'#ff3347':'#5a1b24';g.fillRect(cx+cw/2-5,-Wd/2+4,5,Wd/2-4);
      g.fillStyle=on?'#1b2d57':'#4d8dff';g.fillRect(cx+cw/2-5,0,5,Wd/2-4);
    }
    g.fillStyle='#fff3b8';g.fillRect(L/2-3,-Wd/2+2,3,4);g.fillRect(L/2-3,Wd/2-6,3,4);
    g.fillStyle='#d8283a';g.fillRect(-L/2,-Wd/2+2,2.5,4);g.fillRect(-L/2,Wd/2-6,2.5,4);
  }
  g.restore();
}

/* ---------- state ---------- */
var S={mode:'menu',cash:0,heat:0,unseen:0,time:0,declined:null,carKey:'sprint',shake:0,bust:0,copTimer:0,hitCd:0,overT:0,done:{},mission:null,paused:false,zoom:.9,chase:true,anchor:.7};
var player=null,cops=[],traffic=[],parts=[],skids=[],cashes=[];
var cam={x:0,y:0,rot:-Math.PI/2};
var keys={},tk={};

var G={color:null,trail:'smoke',paints:{stock:1},trails:{smoke:1},custom:false,lv:{engine:0,tires:0,armor:0,nitro:0,tank:0},cars:{sprint:1,cruiser:1,rover:1},car:'sprint'};
function load(){
  S.cash=300;
  try{
    var o=JSON.parse(localStorage.getItem('saffron-coast-v1')||'{}');
    if(o&&typeof o.cash==='number')S.cash=o.cash;
    if(o&&o.done)S.done=o.done;
    if(o&&o.G){var g=o.G;
      if(g.color===null||typeof g.color==='string')G.color=g.color;
      if(typeof g.trail==='string')G.trail=g.trail;
      if(g.paints)G.paints=g.paints;if(g.cars)G.cars=g.cars;if(typeof g.car==='string')G.car=g.car;if(g.trails)G.trails=g.trails;G.custom=!!g.custom;
      if(g.lv)['engine','tires','armor','nitro','tank'].forEach(function(k){if(typeof g.lv[k]==='number')G.lv[k]=Math.max(0,Math.min(5,g.lv[k]))});
    }
  }catch(e){}
  G.paints.stock=1;G.trails.smoke=1;
  G.cars.sprint=G.cars.cruiser=G.cars.rover=1;if(!CARS[G.car]||!G.cars[G.car])G.car='sprint';
  S.carKey=G.car;
}
function save(){try{localStorage.setItem('saffron-coast-v1',JSON.stringify({cash:S.cash,done:S.done,G:G}))}catch(e){}}
load();
S.bio='city';S.wA=0;S.dA=0;S.trainCd=0;S.planeCd=0;S.poiCd=0;S.hubT=0;S.hubTip=false;S.poiTip={};S.horn=false;S.hornT=0;S.hits=0;S.jail=false;S.jailN=0;S.inWater=false;S.waterT=0;S.grassTip=false;S.fuel=1;S.fuelWarn=0;S.fuelPay=0;S.refuelling=false;S.pumpMsg=0;S.lights=false;S.nos=1;S.nosCd=0;S.nosOn=false;S.drCombo=0;S.drShow=0;S.cashFrac=0;S.cashT=0;

function mkVeh(spec,x,y,a){return{spec:spec,x:x,y:y,a:a,vx:0,vy:0,hp:spec.hp,stuck:0,rev:0,smoke:0}}

function terrain(x,y){
  var i=Math.floor((x-R/2)/P),j=Math.floor((y-R/2)/P);
  if(i<0||j<0||i>=N||j>=N)return 0;
  var b=blocks[i*N+j];if(!b.park)return 0;
  if(x<b.x+9||x>b.x+b.s-9||y<b.y+9||y>b.y+b.s-9)return 0;
  var cx=b.x+b.s/2,cy=b.y+b.s/2;if(Math.abs(x-cx)<5||Math.abs(y-cy)<5)return 0;
  if(b.pond){var dx=(x-b.pond.x)/b.pond.rx,dy=(y-b.pond.y)/b.pond.ry;if(dx*dx+dy*dy<1)return b.bio==='winter'?4:2}
  return b.bio==='desert'?3:1;
}
function drive(v,inp,dt){
  var s=v.spec,fx=Math.cos(v.a),fy=Math.sin(v.a),sx=-fy,sy=fx;
  var vf=v.vx*fx+v.vy*fy,vl=v.vx*sx+v.vy*sy,tz=terrain(v.x,v.y);v.terr=tz;
  if(inp.thr>0){var mx=s.max*(inp.nos?1.4:1),ac=s.acc*(inp.nos?2.4:1);if(inp.empty){mx=s.max*.2;ac=s.acc*.3}if(tz===1){mx*=.55;ac*=.75}else if(tz===2){mx*=.3;ac*=.4}else if(tz===3){mx*=.6;ac*=.8}vf+=ac*inp.thr*Math.max(0,1-vf/mx)*dt}
  if(inp.brk>0){if(vf>15)vf-=900*dt*inp.brk;else vf-=s.acc*.5*inp.brk*Math.max(0,1+vf/130)*dt}
  if(vf<-110)vf=-110;
  vf*=Math.exp(-.45*dt);
  if(tz===1)vf*=Math.exp(-1.0*dt);else if(tz===2)vf*=Math.exp(-3.4*dt);else if(tz===3)vf*=Math.exp(-.9*dt);
  var gm=tz===1?.6:tz===2?1.3:tz===3?.7:tz===4?.12:(tz===0&&v.y>=7*P?.55:1);
  vl*=Math.exp(-(inp.hb?1.0:s.grip*gm)*dt);
  if(inp.hb)vf*=Math.exp(-.9*dt);
  v.vx=fx*vf+sx*vl;v.vy=fy*vf+sy*vl;
  var sp=Math.min(1,Math.abs(vf)/140),ds=vf>=0?1:-1;
  v.a+=inp.steer*s.steer*sp*ds*dt*(inp.hb?1.45:1);
  v.x+=v.vx*dt;v.y+=v.vy*dt;
  v.slip=Math.abs(vl);v.fwd=vf;
}

function addPart(x,y,vx,vy,life,col,size){if(parts.length>=260)return null;var o={x:x,y:y,vx:vx,vy:vy,life:life,max:life,col:col,size:size,flame:false};parts.push(o);return o}
function sparks(x,y,n){for(var i=0;i<n;i++)addPart(x,y,rnd(-160,160),rnd(-160,160),rnd(.2,.5),'#ffd36b',rnd(1.5,3))}

function hurt(v,amt){
  if(v!==player)return;
  v.hp=Math.max(0,v.hp-amt);S.shake=Math.min(14,S.shake+amt*.6);if(amt>1.5)thump(amt);
}

function collideSolids(v){
  var fx=Math.cos(v.a),fy=Math.sin(v.a),r=v.spec.W/2+1,off=v.spec.L/2-r-1;
  var pts=[[fx*off,fy*off],[-fx*off,-fy*off]];
  for(var si=0;si<solids.length;si++){
    var b=solids[si];
    if(v.x<b.x-60||v.x>b.x+b.w+60||v.y<b.y-60||v.y>b.y+b.h+60)continue;
    for(var pi=0;pi<2;pi++){
      var cx=v.x+pts[pi][0],cy=v.y+pts[pi][1];
      var nx=clamp(cx,b.x,b.x+b.w),ny=clamp(cy,b.y,b.y+b.h);
      var dx=cx-nx,dy=cy-ny,d2=dx*dx+dy*dy,nxn,nyn,pen;
      if(d2>=r*r)continue;
      if(d2<.0001){
        var dl=cx-b.x,dr=b.x+b.w-cx,dtp=cy-b.y,db=b.y+b.h-cy,m=Math.min(dl,dr,dtp,db);
        if(m===dl){nxn=-1;nyn=0}else if(m===dr){nxn=1;nyn=0}else if(m===dtp){nxn=0;nyn=-1}else{nxn=0;nyn=1}
        pen=m+r;
      }else{var d=Math.sqrt(d2);nxn=dx/d;nyn=dy/d;pen=r-d}
      v.x+=nxn*pen;v.y+=nyn*pen;
      var vn=v.vx*nxn+v.vy*nyn;
      if(vn<0){
        v.vx-=1.25*vn*nxn;v.vy-=1.25*vn*nyn;
        var imp=-vn;
        if(imp>110){hurt(v,(imp-110)*.075/(v.spec.armor?(.5+v.spec.armor):1));sparks(cx-nxn*r,cy-nyn*r,Math.min(10,Math.round(imp/40)))}
        v.vx*=.985;v.vy*=.985;
      }
    }
  }
  var vi=Math.floor((v.x-R/2)/P),vj=Math.floor((v.y-R/2)/P);
  if(vi>=0&&vj>=0&&vi<N&&vj<N){
    var pb=blocks[vi*N+vj];
    if(pb.park){
      for(var ti=0;ti<pb.trees.length;ti++){
        var tr=pb.trees[ti],rad=r+tr.r*.6;
        for(var pi2=0;pi2<2;pi2++){
          var tcx=v.x+pts[pi2][0],tcy=v.y+pts[pi2][1],tdx=tcx-tr.x,tdy=tcy-tr.y,td=Math.hypot(tdx,tdy);
          if(td>=rad||td<.001)continue;
          var tnx=tdx/td,tny=tdy/td,tp=rad-td;v.x+=tnx*tp;v.y+=tny*tp;
          var tvn=v.vx*tnx+v.vy*tny;
          if(tvn<0){
            v.vx-=1.3*tvn*tnx;v.vy-=1.3*tvn*tny;v.vx*=.65;v.vy*=.65;
            var timp=-tvn;
            if(timp>55){hurt(v,(timp-55)*.1/(v.spec.armor?(.5+v.spec.armor):1));for(var lf=0;lf<Math.min(12,Math.round(timp/18));lf++)addPart(tr.x+rnd(-tr.r,tr.r),tr.y+rnd(-tr.r,tr.r),rnd(-90,90),rnd(-90,90),rnd(.5,.9),lf%2?'#4f9a4a':'#7fc063',rnd(2,4))}
          }
        }
      }
    }
  }
  var lo=-R/2+16,hi=W+R/2-16;
  if(v.x<lo){v.x=lo;if(v.vx<0)v.vx*=-.2}
  if(v.x>hi){v.x=hi;if(v.vx>0)v.vx*=-.2}
  if(v.y<lo){v.y=lo;if(v.vy<0)v.vy*=-.2}
  if(v.y>hi){v.y=hi;if(v.vy>0)v.vy*=-.2}
}

/* ---------- pedestrians ---------- */
function movePeds(dt){
  for(var i=0;i<peds.length;i++){
    var p=peds[i];
    if(p.h>0){
      p.h-=dt;p.hx+=p.hvx*dt;p.hy+=p.hvy*dt;p.hvx*=Math.exp(-2.2*dt);p.hvy*=Math.exp(-2.2*dt);p.rot+=dt*7;
      if(p.h<=0){p.h=0;if(p.cross){p.u=p.dir>0?0:1;p.crossing=false;p.wait=.8}else p.s=Math.random()*4*(blocks[p.bi*N+p.bj].s-18)}
      continue;
    }
    if(p.cross&&p.crossing){
      p.u+=p.dir*30/p.len*dt;
      if(p.u>=1){p.u=1;p.dir=-1;p.crossing=false;p.wait=.7+Math.random()*1.2;p.brainTimer=.25}
      else if(p.u<=0){p.u=0;p.dir=1;p.crossing=false;p.wait=.7+Math.random()*1.2;p.brainTimer=.25}
      continue;
    }
    if(p.wait>0){p.wait=Math.max(0,p.wait-dt);continue}
    p.brainTimer=(p.brainTimer||Math.random()*.2)-dt;
    if(p.brainTimer<=0){
      p.brainTimer=.28+(i%5)*.035;
      var pp=pedPos(p),nearPlayer=player?((player.x-pp[0])*(player.x-pp[0])+(player.y-pp[1])*(player.y-pp[1])<300*300):false;
      if(p.cross){
        if(nearPlayer){
          var axis=Math.abs(p.x1-p.x0)>Math.abs(p.y1-p.y0)?0:1;
          var ni=Math.round(pp[0]/P),nj=Math.round(pp[1]/P),clear=!trafficGreen(ni,nj,axis);
          var safe2=115*115;
          for(var q=0;q<traffic.length&&clear;q++){var tx=traffic[q].x-pp[0],ty=traffic[q].y-pp[1];if(tx*tx+ty*ty<safe2)clear=false}
          for(var z=0;z<cops.length&&clear;z++){var cx=cops[z].x-pp[0],cy=cops[z].y-pp[1];if(cx*cx+cy*cy<safe2)clear=false}
          if(clear)p.crossing=true;
        }
      }else{
        var danger=nearPlayer&&((player.x-pp[0])*(player.x-pp[0])+(player.y-pp[1])*(player.y-pp[1])<62*62);
        if(!danger&&nearPlayer){
          for(var t=0;t<traffic.length&&!danger;t++){var dx=traffic[t].x-pp[0],dy=traffic[t].y-pp[1];if(dx*dx+dy*dy<48*48)danger=true}
        }
        if(danger&&p.avoidCd<=0){p.dir*=-1;p.avoidCd=1.1}
      }
    }
    if(!p.cross)p.s+=p.dir*24*dt;
    p.avoidCd=Math.max(0,(p.avoidCd||0)-dt);
  }
}
function updPeople(dt,psp){
  if(psp<45)return;
  var ca=Math.cos(player.a),sa=Math.sin(player.a),hl=player.spec.L/2+3,hw=player.spec.W/2+4;
  for(var i=0;i<peds.length;i++){
    var p=peds[i];if(p.h>0)continue;
    var pp=pedPos(p),dx=pp[0]-player.x,dy=pp[1]-player.y;
    if(dx*dx+dy*dy>2400)continue;
    var lx=dx*ca+dy*sa,ly=-dx*sa+dy*ca;
    if(Math.abs(lx)<hl&&Math.abs(ly)<hw){
      p.h=1.7;p.hx=pp[0];p.hy=pp[1];p.rot=Math.random()*6;
      var d=Math.hypot(dx,dy)||1;p.hvx=player.vx*.55+dx/d*70;p.hvy=player.vy*.55+dy/d*70;
      player.vx*=.93;player.vy*=.93;S.shake=Math.max(S.shake,5);thump(2.5);
      S.hits++;S.heat=Math.min(5,S.heat+.9);S.unseen=0;
      for(var c=0;c<cops.length;c++)if(Math.hypot(cops[c].x-player.x,cops[c].y-player.y)<280){S.bust=Math.max(S.bust,1.0)}
      toast(S.hits===1?'You hit a pedestrian! The police are coming. Do not get caught.':'Pedestrians hit: '+S.hits+'. Police are after you.','bad');
    }
  }
}
/* ---------- petrol pumps ---------- */
var PUMPS=[
  {x:1.5*P,y:1*P,v:false},{x:5.5*P,y:2*P,v:false},{x:3.5*P,y:3*P,v:false},{x:1*P,y:4.5*P,v:true},
  {x:5*P,y:5.5*P,v:true},{x:6.5*P,y:6*P,v:false},{x:4*P,y:1.5*P,v:true},{x:2.5*P,y:5*P,v:false},
  {x:9.5*P,y:1*P,v:false},{x:11*P,y:4.5*P,v:true},{x:8*P,y:5.5*P,v:true},{x:10*P,y:6*P,v:false},
  {x:2.5*P,y:8*P,v:false},{x:6*P,y:9.5*P,v:true},{x:9.5*P,y:10*P,v:false},{x:4*P,y:11.5*P,v:true},{x:11*P,y:8.5*P,v:true}
];
var POIS=[
  {id:'police',x:4.5*P,y:2*P,label:'POLICE',col:'#4d8dff',sub:''},
  {id:'showroom',x:1.5*P,y:2*P,label:'SHOWROOM',col:'#27d3b5',sub:'Stop to open'},
  {id:'station',x:3.5*P,y:5*P,label:'STATION',col:'#ffc83d',sub:'$60 to Airport'},
  {id:'airport',x:8.5*P,y:4*P,label:'AIRPORT',col:'#ffc83d',sub:'$60 to Station'}
];
var TRAIN={x:3.5*P,dir:1,v:230};
function trainNear(x){return Math.abs(x-TRAIN.x)<252+450}
function planeState(t){
  var c=t%44,XA=RUNX0+130,XB=RUNX1+300;
  if(c<14){var u=c/14;return{on:true,x:XA+(XB-XA)*u,ang:0,alt:clamp((u-.5)/.4,0,1)}}
  if(c>=22&&c<36){var u2=(c-22)/14;return{on:true,x:XB-(XB-XA)*u2,ang:Math.PI,alt:clamp(1-u2/.5,0,1)}}
  return{on:false,x:0,ang:0,alt:0}
}
function updWorld(dt,psp){
  S.trainCd-=dt;S.planeCd-=dt;S.poiCd-=dt;S.hornT-=dt;
  S.horn=!!(keys.horn||tk.horn);
  if(S.horn&&S.hornT<=0){
    S.hornT=1;
    var hf=Math.cos(player.a),hs=Math.sin(player.a);
    for(var hi=0;hi<traffic.length;hi++){var tc=traffic[hi],hx=tc.x-player.x,hy=tc.y-player.y,ah=hx*hf+hy*hs;if(ah>20&&ah<320&&Math.abs(-hx*hs+hy*hf)<60){tc.stall=0;tc.v=Math.min(tc.vmax*1.4,tc.v+50)}}
    for(var hp2=0;hp2<peds.length;hp2++){var pd2=peds[hp2];if(pd2.h>0)continue;var pp2=pedPos(pd2);if(Math.hypot(pp2[0]-player.x,pp2[1]-player.y)<190)pd2.dir*=-1}
  }
  TRAIN.x+=TRAIN.dir*TRAIN.v*dt;
  if(TRAIN.x>7*P-300){TRAIN.x=7*P-300;TRAIN.dir=-1}else if(TRAIN.x<300){TRAIN.x=300;TRAIN.dir=1}
  if(S.trainCd<=0&&Math.abs(player.y-RAILY)<27&&Math.abs(player.x-TRAIN.x)<274){
    S.trainCd=1.6;hurt(player,55);player.vx=TRAIN.dir*TRAIN.v*1.25;player.vy*=.2;
    S.shake=14;thump(12);sparks(player.x,player.y,14);toast('Hit by the train! Watch the crossing lights.','bad');
  }
  var pl=planeState(S.time);
  if(pl.on&&pl.alt<.3&&S.planeCd<=0){
    var pdx=player.x-pl.x,pdy=player.y-RUNY,wx=-26*Math.cos(pl.ang);
    if((Math.abs(pdx)<62&&Math.abs(pdy)<24)||(Math.abs(pdx-wx)<18&&Math.abs(pdy)<68)){
      S.planeCd=1.6;hurt(player,40);player.vx=Math.cos(pl.ang)*200;player.vy*=.3;S.shake=12;thump(10);sparks(player.x,player.y,12);toast('Hit by a plane on the runway!','bad');
    }
  }
  if(S.way){
    var wd=Math.hypot(S.way.x-player.x,S.way.y-player.y);
    if(wd<70){S.way=null;$('nav').classList.add('hidden');toast('You have arrived at your destination.','good')}
    else{$('nav').classList.remove('hidden');setT('navt','DEST '+Math.round(wd*.25)+' m')}
  }
  var bn=biomeAt(player.x,player.y);
  if(bn!==S.bio){S.bio=bn;toast(bn==='desert'?'Dune Flats. Sand slows you down.':bn==='winter'?'Frostline. The roads are icy, so brake early.':'Back in Saffron City.','')}
  S.wA+=((bn==='winter'?1:0)-S.wA)*Math.min(1,dt*1.2);S.dA+=((bn==='desert'?1:0)-S.dA)*Math.min(1,dt*1.2);
  var inHub=null;
  for(var k=0;k<POIS.length;k++){
    var po=POIS[k];if(Math.hypot(po.x-player.x,po.y-player.y)>=66)continue;
    if(po.id==='police'){
      if(S.heat>0){S.bust=9;toast('You drove into the police station. You are arrested.','bad')}
      else if(!S.poiTip.police){S.poiTip.police=true;toast('Police station. Stay out of trouble.','')}
    }else if(po.id==='showroom'){
      if(psp<80&&S.heat<=0&&S.poiCd<=0&&S.mode==='play'){garTab='cars';openGar();S.poiCd=3;return}
    }else inHub=po;
  }
  if(inHub){
    if(!S.hubTip){S.hubTip=true;toast('Stay still for a moment to buy a $60 ticket to the '+(inHub.id==='station'?'Airport':'Railway Station')+'.','')}
    if(psp<30&&S.heat<=0&&S.poiCd<=0){
      S.hubT+=dt;
      if(S.hubT>1.1){
        S.hubT=0;S.poiCd=4;
        if(S.cash<60){toast('Not enough cash for a $60 ticket.','bad')}
        else{
          var dest=inHub===POIS[2]?POIS[3]:POIS[2];
          S.cash-=60;save();player.x=dest.x;player.y=dest.y;player.a=0;player.vx=player.vy=0;
          cam.x=player.x;cam.y=player.y;cam.rot=S.chase?-Math.PI/2:0;skids.length=0;S.poiCd=6;
          var fl=$('flash');fl.classList.add('on');setTimeout(function(){fl.classList.remove('on')},70);
          toast('Arrived at the '+(dest.id==='airport'?'Airport':'Railway Station')+'. Ticket $60.','good');
        }
      }
    }else S.hubT=0;
  }else{S.hubT=0;S.hubTip=false}
}
function nearestPump(){
  var best=null,bd=1e9;
  for(var i=0;i<PUMPS.length;i++){var d=Math.hypot(PUMPS[i].x-player.x,PUMPS[i].y-player.y);if(d<bd){bd=d;best=PUMPS[i]}}
  return{p:best,d:bd};
}
function updFuel(dt,psp){
  var np=nearestPump(),inZone=np.d<64&&psp<95&&S.heat<=0;
  S.pumpMsg-=dt;
  if(inZone&&S.fuel<.999){
    if(S.cash<1&&S.fuel<.8&&S.pumpMsg<=0){S.pumpMsg=6;toast('Low funds. Refuelling is free only below 25% fuel.','bad')}
    var free=S.cash<1&&S.fuel<.25,step=Math.min(1-S.fuel,.22*dt);
    if(free)step=Math.min(step,.25-S.fuel);
    if(step>0&&(free||S.cash>=1)){
      S.fuel+=step;
      if(!free){S.fuelPay+=step*100;var w=Math.floor(S.fuelPay);if(w>0){var pw=Math.min(w,S.cash);S.cash-=pw;S.fuelPay-=w;S.refuelCost=(S.refuelCost||0)+pw;S.cashT=.3}}
      if(!S.refuelling){S.refuelling=true;S.refuelCost=0;toast(free?'The owner gives you a little petrol for free.':'Refuelling...','good')}
    }else if(!free&&S.cash<1&&S.pumpMsg<=0){S.pumpMsg=4;toast('Not enough cash for petrol. Earn some from jobs, $ pickups and drifting.','bad')}
  }else if(S.refuelling){
    S.refuelling=false;save();
    var rc=S.refuelCost||0;S.refuelCost=0;
    if(S.fuel>=.999)toast('Tank full. Petrol cost $'+rc+'.','good');
    else if(rc>0)toast('Refuelled to '+Math.round(S.fuel*100)+'%. Petrol cost $'+rc+'.','good');
  }
  if(S.fuel<=0&&S.fuelWarn<2){S.fuelWarn=2;toast('Out of fuel. Crawl to a petrol pump, shown in yellow on the map.','bad')}
  else if(S.fuel<.2&&S.fuel>0&&S.fuelWarn<1){S.fuelWarn=1;toast('Low fuel. Find a petrol pump.','bad')}
  if(S.fuel>.35)S.fuelWarn=0;
}
/* ---------- cash pickups ---------- */
function spawnCash(minD){
  for(var t=0;t<20;t++){
    var horiz=Math.random()<.5,line=Math.floor(Math.random()*(N+1)),along=Math.random()*W,off=rnd(-40,40);
    var x=horiz?along:line*P+off,y=horiz?line*P+off:along;
    if(player&&Math.hypot(x-player.x,y-player.y)<minD)continue;
    return{x:x,y:y,v:pick([25,25,40,40,60,100]),ph:Math.random()*6};
  }
  return null;
}
function updCash(dt){
  for(var i=0;i<cashes.length;i++){
    var c=cashes[i];
    if(Math.hypot(c.x-player.x,c.y-player.y)<40){
      S.cash+=c.v;S.cashT=.4;for(var k=0;k<6;k++){var pp=addPart(c.x,c.y,rnd(-120,120),rnd(-120,120),rnd(.3,.6),'#7be07b',rnd(2,3.5));if(pp)pp.flame=true}
      var n=spawnCash(600);if(n)cashes[i]=n;
      save();
    }
  }
}
function trailCol(){var t=TRAILS[G.trail]||TRAILS.smoke;return t.rainbow?'hsl('+Math.floor((S.time*180)%360)+',90%,60%)':t.smoke}
function skidCol(){var t=TRAILS[G.trail]||TRAILS.smoke;return t.rainbow?'hsl('+Math.floor((S.time*120)%360)+',90%,60%)':t.skid}

/* ---------- traffic ---------- */
var DX=[1,0,-1,0],DY=[0,1,0,-1],LANE=28;
function spawnTraffic(minD,maxD){
  for(var tries=0;tries<24;tries++){
    var horiz=Math.random()<.5,dir=horiz?(Math.random()<.5?0:2):(Math.random()<.5?1:3);
    var line=Math.floor(Math.random()*(N+1)),along=Math.random()*W,x,y;
    if(horiz){y=line*P+(dir===0?LANE:-LANE);x=along}else{x=line*P+(dir===1?-LANE:LANE);y=along}
    if(player){var d=Math.hypot(x-player.x,y-player.y);if(d<minD||d>maxD)continue}
    var ok=true,i;
    for(i=0;i<traffic.length;i++)if(Math.hypot(traffic[i].x-x,traffic[i].y-y)<70){ok=false;break}
    if(!ok)continue;
    var tr=Math.random(),acc=0,kd=TKINDS[0];
    for(i=0;i<TKINDS.length;i++){acc+=TKINDS[i].w;if(tr<=acc){kd=TKINDS[i];break}}
    var spec={kind:kd.kind,L:kd.L,W:kd.W,color:kd.color||pick(TCOLS)};
    var c=mkVeh(spec,x,y,dir*Math.PI/2);
    c.dir=dir;c.v=0;c.vmax=rnd(90,150)*(kd.kind==='rick'?.75:1);c.stall=0;c.cool=0;c.tv=c.vmax;
    return c;
  }
  return null;
}
function trafficGreen(ni,nj,axis){
  var phase=(S.time+((ni*7+nj*11)%16))%16;
  return axis===0?phase<8:phase>=8;
}
function updTraffic(c,dt,all){
  var dx=DX[c.dir],dy=DY[c.dir];
  if(c.stall>0){c.stall-=dt;c.tv=0}else c.tv=c.vmax;
  var si=Math.round(c.x/P),sj=Math.round(c.y/P),sx=si*P-c.x,sy=sj*P-c.y;
  var stopDist=sx*dx+sy*dy,sideDist=Math.abs(-sx*dy+sy*dx);
  // Brake early and hold the car behind the full crossing, not inside it.
  var redAtJunction=sideDist<70&&stopDist>0&&stopDist<390&&!trafficGreen(si,sj,c.dir%2===0?0:1);
  if(redAtJunction){
    c.tv=0;
    // The intersection is wide; keep the front of the vehicle clear of it.
    if(stopDist<=190)c.v=0;
    // A few reckless drivers deliberately run the red light.
    if(stopDist>190&&stopDist<250&&(!c.crimeCd||c.crimeCd<=0)&&Math.random()<.035){
      c.criminalUntil=S.time+14;
      c.crimeCd=18;
    }
  }
  if(c.crimeCd>0)c.crimeCd-=dt;
  for(var i=0;i<all.length;i++){
    var o=all[i];if(o===c)continue;
    var rx=o.x-c.x,ry=o.y-c.y,ahead=rx*dx+ry*dy;
    if(ahead>0&&ahead<95){
      var lat=Math.abs(-rx*dy+ry*dx);
      if(lat<24){c.tv=Math.min(c.tv,Math.max(0,(ahead-42)/53)*c.vmax)}
    }
  }
  if(c.dir%2===1){var rdd=(RAILY-c.y)*DY[c.dir];if(rdd>0&&rdd<140&&Math.abs(c.x-TRAIN.x)<372)c.tv=0}
  c.v+=(c.tv-c.v)*Math.min(1,dt*2.2);
  c.a+=angDiff(c.a,c.dir*Math.PI/2)*Math.min(1,dt*6);
  c.x+=dx*c.v*dt;c.y+=dy*c.v*dt;
  if(c.dir%2===0){var ty=Math.round(c.y/P)*P+(c.dir===0?LANE:-LANE);c.y+=(ty-c.y)*Math.min(1,dt*4)}
  else{var tx=Math.round(c.x/P)*P+(c.dir===1?-LANE:LANE);c.x+=(tx-c.x)*Math.min(1,dt*4)}
  c.cool-=dt;
  if(c.cool<=0){
    var ni=Math.round(c.x/P),nj=Math.round(c.y/P),nx=ni*P,ny=nj*P;
    var near=c.dir%2===0?Math.abs(c.x-nx)<=c.v*dt+1.5:Math.abs(c.y-ny)<=c.v*dt+1.5;
    if(near&&Math.abs(c.x-nx)<R&&Math.abs(c.y-ny)<R){
      var opts=[];
      if(ni<N&&c.dir!==2)opts.push(0);if(nj<N&&c.dir!==3)opts.push(1);if(ni>0&&c.dir!==0)opts.push(2);if(nj>0&&c.dir!==1)opts.push(3);
      if(opts.length){
        var straight=opts.indexOf(c.dir)>=0;
        c.dir=(straight&&Math.random()<.55)?c.dir:pick(opts);
      }
      c.cool=1;
    }
  }
}

/* ---------- police ---------- */
function spawnCop(){
  var c=spawnTraffic(650,1000);
  if(!c)return;
  var cp=mkVeh(POLICE,c.x,c.y,c.a);cp.vx=Math.cos(c.a)*60;cp.vy=Math.sin(c.a)*60;cp.cop=true;cops.push(cp);
}
function findCriminalTraffic(){
  var best=null,bd=Infinity;
  for(var i=0;i<traffic.length;i++){
    var v=traffic[i];
    if(v.criminalUntil>S.time){
      var d=Math.hypot(v.x-player.x,v.y-player.y);
      if(d<bd){bd=d;best=v}
    }
  }
  return best;
}
function updCop(c,dt){
  var stars=Math.ceil(S.heat),criminal=S.heat<=0?findCriminalTraffic():null;
  c.spec.max=330+stars*18;
  var inp={thr:0,brk:0,steer:0,hb:false},targetX=player.x,targetY=player.y;
  if(S.heat<=0&&criminal){targetX=criminal.x;targetY=criminal.y}
  if((S.heat>0||criminal)&&S.mode==='play'){
    var lead=.35,tx=targetX+(criminal?criminal.vx:player.vx)*lead,ty=targetY+(criminal?criminal.vy:player.vy)*lead;
    var want=Math.atan2(ty-c.y,tx-c.x),df=angDiff(c.a,want);
    inp.steer=clamp(df*2.2,-1,1);
    inp.thr=Math.abs(df)<1.3?1:.45;
    var sp=Math.hypot(c.vx,c.vy);
    if(sp<22&&Math.hypot(targetX-c.x,targetY-c.y)>60){c.stuck+=dt}else c.stuck=Math.max(0,c.stuck-dt);
    if(c.stuck>1){c.rev=.9;c.stuck=0}
    if(c.rev>0){c.rev-=dt;inp.thr=0;inp.brk=1;inp.steer=-inp.steer}
  }else{inp.brk=.5}
  drive(c,inp,dt);collideSolids(c);
}

/* vehicle vs vehicle (single circles) */
function bump(a,b,aIsPlayer){
  var dx=a.x-b.x,dy=a.y-b.y,rad=17+(b.cop||b.spec?17:17),d=Math.hypot(dx,dy);
  if(d>=rad||d<.001)return false;
  var nx=dx/d,ny=dy/d,pen=rad-d;
  var rel=(a.vx-(b.vx||0))*nx+(a.vy-(b.vy||0))*ny;
  if(b.dir!==undefined){
    var bvx=DX[b.dir]*b.v,bvy=DY[b.dir]*b.v;
    rel=(a.vx-bvx)*nx+(a.vy-bvy)*ny;
    a.x+=nx*pen;a.y+=ny*pen;
    if(rel<0){a.vx-=1.2*rel*nx;a.vy-=1.2*rel*ny;a.vx*=.8;a.vy*=.8}
    b.stall=1.6;b.v*=.2;b.x-=nx*pen*.3;b.y-=ny*pen*.3;
    var imp=Math.abs(rel);
    if(imp>60){hurt(a,imp*.045);sparks(b.x+nx*17,b.y+ny*17,5)}
    return imp;
  }
  a.x+=nx*pen*.5;a.y+=ny*pen*.5;b.x-=nx*pen*.5;b.y-=ny*pen*.5;
  if(rel<0){
    var j=-1.1*rel*.5;a.vx+=nx*j;a.vy+=ny*j;b.vx-=nx*j;b.vy-=ny*j;
    var imp2=-rel;if(imp2>60){hurt(a,imp2*.04);hurt(b,imp2*.04);sparks(b.x+nx*17,b.y+ny*17,4)}
    return imp2;
  }
  return 0;
}

/* ---------- missions ---------- */
var CHARS={
  ro:{name:'Ro Verma',role:'Fixer',col:'#ff9d2e'},
  zara:{name:'Zara Khan',role:'Street racer',col:'#27d3b5'},
  kabir:{name:'Kabir Sethi',role:'Informant',col:'#4d8dff'}
};
var MIS=[
  {id:'chai',who:'ro',name:'Chai Run',reward:400,start:node(2,2),time:90,
   text:'Oye, new in town? Good. A chai-stall owner needs a parcel moved before his shutter closes. Grab it on the east side and drop it at his stall across the city. Don\'t scratch the paint.',
   job:'Pick up the parcel, then deliver it. 90 seconds.',
   stages:[{label:'Pick up the parcel',p:node(6,1)},{label:'Deliver to the chai stall',p:node(1,5)}],
   done:'Ro: Chai\'s hot and the stall is open. Nice driving.'},
  {id:'sprint',who:'zara',name:'Midnight Sprint',reward:700,start:node(5,2),time:75,
   text:'You drive okay. Prove it. Five checkpoints across the city, seventy-five seconds. Hit every ring and the prize money is yours. Miss the clock and you buy me dinner.',
   job:'Reach all five checkpoints in order. 75 seconds.',
   stages:[{label:'Checkpoint 1 of 5',p:node(7,2)},{label:'Checkpoint 2 of 5',p:node(7,5)},{label:'Checkpoint 3 of 5',p:node(4,6)},{label:'Checkpoint 4 of 5',p:node(2,4)},{label:'Final checkpoint',p:node(5,1)}],
   done:'Zara: Not bad at all. Keep that line through the corners.'},
  {id:'tail',who:'kabir',name:'Shake the Tail',reward:900,start:node(1,6),time:0,heat:3,
   text:'They already know your plate. Three stars and counting. Get to the garage on the north side and lose the police before you pull in. If they catch you, the deal is dead.',
   job:'Reach the garage with no wanted stars.',
   stages:[{label:'Lose the cops, then reach the garage',p:node(6,0),needClear:true}],
   done:'Kabir: Clean getaway. The garage door never opened.'},
  {id:'vip',who:'ro',name:'Airport VIP',reward:1300,start:node(6,3),time:75,
   text:'A VIP just landed and hates waiting. Collect them from the airport on the east side, then get them to the railway station before their train. Mind the level crossings.',
   job:'Pick up the VIP at the airport, then drive to the station. 75 seconds.',
   stages:[{label:'Pick up the VIP at the airport',p:{x:8.5*P,y:4*P}},{label:'Drop the VIP at the station',p:{x:3.5*P,y:5*P}}],
   done:'Ro: The VIP is happy. Big tip is on the way.'}
];

function startMission(def){
  S.mission={def:def,i:0,t:def.time};
  if(def.heat){S.heat=Math.max(S.heat,def.heat);S.unseen=0}
  toast(def.name+' started','');
}
function failMission(msg){
  if(!S.mission)return;
  var n=S.mission.def.name;S.mission=null;
  toast('Failed: '+n+'. '+msg,'bad');
}
function completeMission(){
  var d=S.mission.def,first=!S.done[d.id],pay=first?d.reward:Math.round(d.reward/2);
  S.cash+=pay;S.done[d.id]=1;S.mission=null;save();
  toast(d.done+'  +$'+pay,'good');
  var all=true;for(var i=0;i<MIS.length;i++)if(!S.done[MIS[i].id])all=false;
  if(all&&first)setTimeout(function(){toast('Every job done. The city is yours. Keep driving.','good')},3200);
}
function updMission(dt){
  var m=S.mission;
  if(!m){
    for(var i=0;i<MIS.length;i++){
      var d=MIS[i],dist=Math.hypot(player.x-d.start.x,player.y-d.start.y);
      if(dist>170&&S.declined===d.id)S.declined=null;
      if(dist<68&&S.declined!==d.id){openDialog(d);return}
    }
    return;
  }
  if(m.def.time){m.t-=dt;if(m.t<=0){failMission('Time ran out.');return}}
  var st=m.def.stages[m.i];
  if(Math.hypot(player.x-st.p.x,player.y-st.p.y)<72){
    if(st.needClear&&S.heat>0){if(!m.warn||S.time-m.warn>3){m.warn=S.time;toast('Lose the cops first.','bad')}return}
    m.i++;
    if(m.i>=m.def.stages.length)completeMission();
    else toast(m.def.stages[m.i].label,'good');
  }
}

/* ---------- dialog ---------- */
var curDef=null;
function openDialog(d){
  curDef=d;S.mode='dialog';
  var c=CHARS[d.who];
  $('dName').textContent=c.name;$('dRole').textContent=c.role;$('dText').textContent=d.text;
  $('dJob').innerHTML='<b>'+d.name+'</b> · pays $'+(S.done[d.id]?Math.round(d.reward/2):d.reward)+' · '+d.job;
  portrait($('pt').getContext('2d'),d.who);
  $('dlg').classList.remove('hidden');
  setTimeout(function(){$('dYes').focus()},30);
}
function closeDialog(accept){
  $('dlg').classList.add('hidden');
  if(!curDef)return;
  var d=curDef;curDef=null;S.mode='play';
  if(accept)startMission(d);else S.declined=d.id;
}
$('dYes').addEventListener('click',function(){closeDialog(true)});
$('dNo').addEventListener('click',function(){closeDialog(false)});

function portrait(g,id){
  var C={ro:{bg:'#27406b',skin:'#c68a5e',hair:'#16110d',shirt:'#ff9d2e'},zara:{bg:'#5b2a54',skin:'#a96f4b',hair:'#1a1020',shirt:'#27d3b5'},kabir:{bg:'#2c4a3e',skin:'#d9a37a',hair:'#2a1f18',shirt:'#c9ced9'}}[id];
  g.clearRect(0,0,96,96);
  g.fillStyle=C.bg;g.fillRect(0,0,96,96);
  g.fillStyle=C.shirt;g.beginPath();g.ellipse(48,100,40,28,0,0,Math.PI*2);g.fill();
  g.fillStyle=C.skin;g.fillRect(41,58,14,14);
  if(id==='zara'){g.fillStyle=C.hair;g.beginPath();g.ellipse(48,48,25,29,0,0,Math.PI*2);g.fill()}
  g.fillStyle=C.skin;g.beginPath();g.ellipse(48,46,19,23,0,0,Math.PI*2);g.fill();
  g.fillStyle=C.hair;
  if(id==='ro'){g.beginPath();g.ellipse(48,30,20,11,0,Math.PI,Math.PI*2);g.fill();g.fillRect(28,28,5,12);g.fillRect(63,28,5,12)}
  if(id==='zara'){g.beginPath();g.ellipse(48,28,20,10,0,Math.PI,Math.PI*2);g.fill();g.fillRect(28,28,6,26);g.fillRect(62,28,6,26);g.strokeStyle='#e8ecf4';g.lineWidth=4;g.beginPath();g.arc(48,42,24,Math.PI*1.05,Math.PI*1.95);g.stroke();g.fillStyle='#e8ecf4';g.fillRect(24,42,7,12);g.fillRect(65,42,7,12)}
  if(id==='kabir'){g.fillStyle='#1f3a63';g.beginPath();g.ellipse(48,29,21,11,0,Math.PI,Math.PI*2);g.fill();g.fillRect(26,28,44,5);g.fillStyle=C.hair;g.beginPath();g.ellipse(48,62,17,11,0,0,Math.PI);g.fill();g.fillStyle=C.skin;g.beginPath();g.ellipse(48,58,9,4,0,0,Math.PI*2);g.fill()}
  g.fillStyle='#1a1410';g.beginPath();g.arc(41,46,2,0,Math.PI*2);g.arc(55,46,2,0,Math.PI*2);g.fill();
  if(id==='ro'){g.strokeStyle='#111';g.lineWidth=2;g.strokeRect(35,41,12,10);g.strokeRect(49,41,12,10);g.beginPath();g.moveTo(47,45);g.lineTo(49,45);g.stroke()}
  g.strokeStyle='#5a3322';g.lineWidth=2;g.beginPath();g.moveTo(43,58);g.quadraticCurveTo(48,62,53,58);g.stroke();
}

/* ---------- UI ---------- */
var tt=0;
function toast(msg,kind){
  var el=$('toast');el.textContent=msg;el.className='show '+(kind||'');
  clearTimeout(tt);tt=setTimeout(function(){el.className=''},3200);
}
function big(t,s){$('bigT').textContent=t;$('bigS').textContent=s||'';$('big').classList.add('show')}
function unbig(){$('big').classList.remove('show');$('bigActions').classList.remove('show')}
$('pauseResume').addEventListener('click',function(){$('pausePanel').classList.add('hidden');S.mode='play';unbig()});
$('pauseQuit').addEventListener('click',function(){$('pausePanel').classList.add('hidden');$('hud').classList.add('hidden');$('touch').classList.add('hidden');$('menu').classList.remove('hidden');S.mode='menu';unbig();buildMenu()});
$('bailCash').addEventListener('click',function(){if(S.cash<300){toast('You need $300 to pay bail.','bad');return}S.cash-=300;save();respawn();unbig();updHud()});
var last={};
function setT(id,v){if(last[id]!==v){last[id]=v;$(id).textContent=v}}
function updHud(){
  setT('cash','$'+S.cash);
  var stars=Math.ceil(S.heat-1e-6),sp=$('stars').children;
  for(var i=0;i<5;i++){var on=i<stars;if(sp[i].classList.contains('on')!==on)sp[i].classList.toggle('on',on)}
  $('stars').classList.toggle('flash',stars>0&&cops.some(function(c){return Math.hypot(c.x-player.x,c.y-player.y)<420}));
  $('hp').style.width=Math.max(0,player.hp/player.spec.hp*100)+'%';
  $('hp').style.background=player.hp/player.spec.hp<.3?'var(--red)':'var(--teal)';
  var fp=Math.round(S.fuel*100),fl=S.fuel<.2;
  $('fuelbar').style.width=fp+'%';$('fuelbarwrap').classList.toggle('low',fl);$('fuelwrap').classList.toggle('low',fl);setT('fuelt','FUEL '+fp+'%');
  $('noswrap').style.display=G.lv.nitro>0?'block':'none';$('nosbar').style.width=(S.nos*100)+'%';
  $('cash').classList.toggle('gain',S.cashT>0);
  var de=$('dr'),dshow=S.drShow>0&&S.drCombo>=1;de.style.opacity=dshow?1:0;if(dshow)setT('dr','DRIFT +$'+Math.floor(S.drCombo));
  $('bustwrap').style.display=S.bust>.05?'block':'none';
  $('bust').style.width=Math.min(100,S.bust/(S.hits>0?1.5:2.2)*100)+'%';
  setT('kmh',String(Math.round(Math.hypot(player.vx,player.vy)*.36)));
  var o=$('obj');
  if(S.mission){
    var m=S.mission,st=m.def.stages[m.i];
    o.classList.remove('hidden');
    var tm=m.def.time?' · '+Math.max(0,Math.ceil(m.t))+'s':'';
    setT('objT',m.def.name+tm);setT('objS',st.label);
  }else o.classList.add('hidden');
}

/* ---------- audio ---------- */
var actx=null,mg=null,osc=null,osc2=null,og=null,scG=null,scF=null,wG=null,nG=null,noiseBuf=null,hornG=null,soundOn=false,lastThump=-9;
function initAudio(){
  if(actx)return;
  try{
    var AC=window.AudioContext||window.webkitAudioContext;actx=new AC();
    mg=actx.createGain();mg.gain.value=1;mg.connect(actx.destination);
    noiseBuf=actx.createBuffer(1,actx.sampleRate*2,actx.sampleRate);
    var nd=noiseBuf.getChannelData(0);for(var i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
    function noiseSrc(){var n=actx.createBufferSource();n.buffer=noiseBuf;n.loop=true;n.start();return n}
    /* engine */
    var lp=actx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=520;
    og=actx.createGain();og.gain.value=0;
    osc=actx.createOscillator();osc.type='sawtooth';osc.frequency.value=50;
    osc2=actx.createOscillator();osc2.type='square';osc2.frequency.value=100;
    var g2=actx.createGain();g2.gain.value=.35;
    osc.connect(lp);osc2.connect(g2);g2.connect(lp);lp.connect(og);og.connect(mg);osc.start();osc2.start();
    /* tyre screech */
    var sb=actx.createBiquadFilter();sb.type='bandpass';sb.Q.value=7;sb.frequency.value=2200;scF=sb;
    scG=actx.createGain();scG.gain.value=0;noiseSrc().connect(sb);sb.connect(scG);scG.connect(mg);
    /* wind */
    var wf=actx.createBiquadFilter();wf.type='highpass';wf.frequency.value=700;
    wG=actx.createGain();wG.gain.value=0;noiseSrc().connect(wf);wf.connect(wG);wG.connect(mg);
    /* horn */
    var hl=actx.createBiquadFilter();hl.type='lowpass';hl.frequency.value=1400;
    hornG=actx.createGain();hornG.gain.value=0;
    var h1=actx.createOscillator(),h2=actx.createOscillator();h1.type='square';h2.type='square';h1.frequency.value=415;h2.frequency.value=523;
    h1.connect(hl);h2.connect(hl);hl.connect(hornG);hornG.connect(mg);h1.start();h2.start();
    /* nitro whoosh */
    var nf=actx.createBiquadFilter();nf.type='bandpass';nf.Q.value=1.2;nf.frequency.value=900;
    nG=actx.createGain();nG.gain.value=0;noiseSrc().connect(nf);nf.connect(nG);nG.connect(mg);
  }catch(e){actx=null}
}
function setSound(on){
  soundOn=on;$('snd').textContent='Sound: '+(on?'on':'off');
  if(on){initAudio();if(actx&&actx.state==='suspended')actx.resume()}
  if(mg)mg.gain.value=on?1:0;
}
function audioSilence(){
  if(!actx)return;var t=actx.currentTime;
  og.gain.setTargetAtTime(0,t,.05);scG.gain.setTargetAtTime(0,t,.05);wG.gain.setTargetAtTime(0,t,.05);nG.gain.setTargetAtTime(0,t,.05);if(hornG)hornG.gain.setTargetAtTime(0,t,.02);
}
function audioUpdate(inp,psp){
  if(!actx||!soundOn)return;
  var t=actx.currentTime,gs=clamp(psp/(player.spec.max*1.05),0,1.5)*5,gear=Math.min(4,Math.floor(gs)),fr=gear>=4?1:gs-gear;
  var f=52+fr*105+gear*7+(S.nosOn?30:0)+(S.fuel<=0?-12:0);
  osc.frequency.setTargetAtTime(f,t,.06);osc2.frequency.setTargetAtTime(f*2.01,t,.06);
  og.gain.setTargetAtTime(.02+.03*(inp.thr?1:.25)+(S.nosOn?.02:0)+Math.min(.015,psp/20000),t,.06);
  var slide=(player.slip>95||(inp.hb&&psp>110))&&psp>60,scr=0;
  if(slide)scr=clamp((Math.max(player.slip||0,inp.hb?psp*.55:0)-60)/190,.3,1);
  if(inp.brk&&(player.fwd||0)>160)scr=Math.max(scr,clamp(((player.fwd||0)-140)/260,.2,.7));
  scG.gain.setTargetAtTime(scr*.075,t,.04);
  scF.frequency.setTargetAtTime(1700+scr*1500+psp*1.5,t,.1);
  wG.gain.setTargetAtTime(Math.pow(clamp(psp/520,0,1),2)*.07,t,.12);
  nG.gain.setTargetAtTime(S.nosOn?.07:0,t,.06);
  if(hornG)hornG.gain.setTargetAtTime(S.horn?.07:0,t,.015);
}
function engineStart(){
  if(!actx||!soundOn)return;
  var t=actx.currentTime,o=actx.createOscillator(),gg=actx.createGain(),lp=actx.createBiquadFilter();
  o.type='sawtooth';lp.type='lowpass';lp.frequency.value=430;
  o.frequency.setValueAtTime(26,t);o.frequency.exponentialRampToValueAtTime(34,t+.5);o.frequency.exponentialRampToValueAtTime(100,t+.78);o.frequency.exponentialRampToValueAtTime(55,t+1.3);
  gg.gain.setValueAtTime(0,t);
  for(var i=0;i<5;i++){gg.gain.linearRampToValueAtTime(.07,t+i*.1+.04);gg.gain.linearRampToValueAtTime(.015,t+i*.1+.09)}
  gg.gain.linearRampToValueAtTime(.09,t+.85);gg.gain.linearRampToValueAtTime(0,t+1.5);
  o.connect(lp);lp.connect(gg);gg.connect(mg);o.start(t);o.stop(t+1.6);
}
function engineStop(){
  if(!actx||!soundOn)return;
  var t=actx.currentTime,o=actx.createOscillator(),gg=actx.createGain(),lp=actx.createBiquadFilter();
  o.type='sawtooth';lp.type='lowpass';lp.frequency.value=380;
  o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(18,t+1);
  gg.gain.setValueAtTime(.08,t);
  for(var i=0;i<4;i++){gg.gain.linearRampToValueAtTime(.015,t+.2+i*.17);gg.gain.linearRampToValueAtTime(.05,t+.25+i*.17)}
  gg.gain.linearRampToValueAtTime(0,t+1.1);
  o.connect(lp);lp.connect(gg);gg.connect(mg);o.start(t);o.stop(t+1.2);
}
function splash(){
  if(!actx||!soundOn)return;
  var t=actx.currentTime,n=actx.createBufferSource(),f=actx.createBiquadFilter(),gg=actx.createGain();
  n.buffer=noiseBuf;f.type='bandpass';f.frequency.value=1300;f.Q.value=.8;
  gg.gain.setValueAtTime(.001,t);gg.gain.linearRampToValueAtTime(.22,t+.04);gg.gain.exponentialRampToValueAtTime(.001,t+.7);
  n.connect(f);f.connect(gg);gg.connect(mg);n.start(t);n.stop(t+.75);
}
function thump(amt){
  if(!actx||!soundOn||S.time-lastThump<.12)return;lastThump=S.time;
  var t=actx.currentTime,n=actx.createBufferSource(),f=actx.createBiquadFilter(),gg=actx.createGain();
  n.buffer=noiseBuf;f.type='lowpass';f.frequency.value=260+Math.min(amt,12)*40;
  gg.gain.setValueAtTime(Math.min(.35,.1+amt*.02),t);gg.gain.exponentialRampToValueAtTime(.001,t+.28);
  n.connect(f);f.connect(gg);gg.connect(mg);n.start(t);n.stop(t+.3);
}
$('snd').addEventListener('click',function(){setSound(!soundOn)});

/* ---------- input ---------- */
var map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'thr',KeyW:'thr',ArrowDown:'brk',KeyS:'brk',Space:'hb',ShiftLeft:'nos',ShiftRight:'nos',KeyB:'horn'};
window.addEventListener('keydown',function(e){
  if(map[e.code]){keys[map[e.code]]=true;if(S.mode==='play')e.preventDefault()}
  // Escape is intentionally left to the browser (for example, to exit fullscreen).
  if(e.code==='KeyN'){if(S.mode==='map')closeMap();else openMap()}
  if(e.code==='KeyP')togglePause();
  if(e.code==='KeyM')setSound(!soundOn);
  if(e.code==='KeyC')toggleView();
  if(e.code==='KeyH'&&(S.mode==='play'||S.mode==='paused'))toggleLights();
  if(e.code==='KeyG'){if(S.mode==='garage')closeGar();else openGar()}
  if(S.mode==='dialog'&&e.code==='Enter')closeDialog(true);
});
window.addEventListener('keyup',function(e){if(map[e.code])keys[map[e.code]]=false});
window.addEventListener('blur',function(){keys={};tk={sa:0}});
Array.prototype.forEach.call(document.querySelectorAll('.tk'),function(el){
  var k=el.getAttribute('data-k');
  el.addEventListener('pointerdown',function(e){if(CS.edit)return;e.preventDefault();tk[k]=true;el.classList.add('on')});
  ['pointerup','pointercancel','pointerleave'].forEach(function(ev){el.addEventListener(ev,function(){tk[k]=false;el.classList.remove('on')})});
});
function togglePause(){
  if(S.mode==='play'){S.mode='paused';$('pausePanel').classList.remove('hidden')}
  else if(S.mode==='paused'){S.mode='play';$('pausePanel').classList.add('hidden');unbig()}
}
$('pause').addEventListener('click',togglePause);
function toggleView(){S.chase=!S.chase;$('view').textContent='View: '+(S.chase?'chase':'top-down')}
$('view').addEventListener('click',toggleView);

/* control layout settings */
var CS={ss:1,sp:1,ko:1,kb:14,kx:12,swap:false,wheel:true,off:{},edit:false},CSD={ss:1,sp:1,ko:1,kb:14,kx:12,swap:false,wheel:true};
var CTRLS=[['#wheel','wheel'],['#tl','left'],['#tr','right'],['.tk[data-k="thr"]','gas'],['.tk[data-k="brk"]','brake'],['.tk[data-k="hb"]','drift'],['.tk[data-k="nos"]','nos'],['#tlight','light'],['.tk[data-k="horn"]','horn']].map(function(q){return{el:document.querySelector(q[0]),id:q[1]}}).filter(function(c){return c.el});
function applyOff(){CTRLS.forEach(function(c){var o=CS.off&&CS.off[c.id];c.el.style.translate=o?o.x+'px '+o.y+'px':''})}
try{var cso=JSON.parse(localStorage.getItem('saffron-coast-controls')||'null');if(cso)Object.keys(CS).forEach(function(k){if(k!=='edit'&&cso[k]&&typeof cso[k]===typeof CS[k]||(typeof cso[k]!=='object'&&k!=='edit'&&typeof cso[k]===typeof CS[k]))CS[k]=cso[k]})}catch(e){}
CS.edit=false;if(!CS.off||typeof CS.off!=='object')CS.off={};
function applyCS(){
  var st=$('stage').style;
  st.setProperty('--ss',CS.ss);st.setProperty('--sp',CS.sp);st.setProperty('--ko',CS.ko);st.setProperty('--kb',CS.kb+'px');st.setProperty('--kx',CS.kx+'px');
  document.body.classList.toggle('tswap',CS.swap);document.body.classList.toggle('wheelmode',CS.wheel);
  ['ss','sp','ko','kb','kx'].forEach(function(k){
    $('cs-'+k).value=CS[k];
    $('o-'+k).textContent=(k==='kb'||k==='kx')?CS[k]+'px':Math.round(CS[k]*100)+'%';
  });
  $('cs-swap').checked=CS.swap;$('cs-wheel').checked=CS.wheel;
  $('cs-edit').checked=CS.edit;document.body.classList.toggle('tedit',CS.edit);applyOff();
}
function saveCS(){try{localStorage.setItem('saffron-coast-controls',JSON.stringify(CS))}catch(e){}}
['ss','sp','ko','kb','kx'].forEach(function(k){$('cs-'+k).addEventListener('input',function(){CS[k]=parseFloat(this.value);applyCS();saveCS()})});
$('cs-wheel').addEventListener('change',function(){CS.wheel=this.checked;tk.sa=0;applyCS();saveCS()});
$('cs-swap').addEventListener('change',function(){CS.swap=this.checked;applyCS();saveCS()});
$('cs-reset').addEventListener('click',function(){Object.keys(CSD).forEach(function(k){CS[k]=CSD[k]});CS.off={};applyCS();saveCS()});
$('cs-edit').addEventListener('change',function(){CS.edit=this.checked;tk.sa=0;applyCS()});
(function(){
  var drag=null;
  CTRLS.forEach(function(c){
    var el=c.el;
    el.addEventListener('pointerdown',function(e){
      if(!CS.edit)return;e.preventDefault();
      var o=CS.off[c.id]||{x:0,y:0};drag={c:c,sx:e.clientX,sy:e.clientY,ox:o.x,oy:o.y,pid:e.pointerId};
      try{el.setPointerCapture(e.pointerId)}catch(x){}
    });
    el.addEventListener('pointermove',function(e){
      if(!drag||drag.c!==c||e.pointerId!==drag.pid)return;
      CS.off[c.id]={x:clamp(drag.ox+e.clientX-drag.sx,-vw,vw),y:clamp(drag.oy+e.clientY-drag.sy,-vh,vh)};applyOff();
    });
    function end(){if(drag&&drag.c===c){drag=null;saveCS()}}
    el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  });
})();
var ctlPrev='play';
function openCtl(){
  if(S.mode!=='play'&&S.mode!=='paused')return;
  ctlPrev=S.mode;S.mode='settings';unbig();
  $('ctl').classList.remove('hidden');document.body.classList.add('tshow');
}
function openCtlPre(){
  S.ctlPre=true;$('stage').classList.add('ctlpre');$('touch').classList.remove('hidden');
  $('ctl').classList.remove('hidden');document.body.classList.add('tshow');
}
function closeCtl(){
  CS.edit=false;applyCS();
  $('ctl').classList.add('hidden');document.body.classList.remove('tshow');
  if(S.ctlPre){S.ctlPre=false;$('stage').classList.remove('ctlpre');$('touch').classList.add('hidden');return}
  S.mode='play';
}
$('ctlbtn').addEventListener('click',function(){if(S.mode==='settings')closeCtl();else openCtl()});
$('cs-done').addEventListener('click',closeCtl);
applyCS();

/* headlights */
function toggleLights(){
  S.lights=!S.lights;
  $('lightbtn').textContent='Lights: '+(S.lights?'on':'off');
  $('tlight').classList.toggle('on',S.lights);
  toast(S.lights?'Headlights on':'Headlights off','');
}
$('lightbtn').addEventListener('click',toggleLights);
$('tlight').addEventListener('pointerdown',function(e){if(CS.edit)return;e.preventDefault();toggleLights()});

/* steering wheel */
(function(){
  var w=$('wheel'),pid=null;
  function setA(e){
    var r=w.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy;
    if(Math.hypot(dx,dy)<10)return;
    var a=clamp(Math.atan2(dx,-dy),-1.3,1.3);
    tk.sa=clamp(a/.85,-1,1);w.style.transform='rotate('+a+'rad)';
  }
  w.addEventListener('pointerdown',function(e){if(CS.edit)return;e.preventDefault();pid=e.pointerId;try{w.setPointerCapture(pid)}catch(x){}w.classList.add('drag');setA(e)});
  w.addEventListener('pointermove',function(e){if(e.pointerId===pid)setA(e)});
  function end(e){if(e.pointerId!==pid)return;pid=null;tk.sa=0;w.classList.remove('drag');w.style.transform=''}
  w.addEventListener('pointerup',end);w.addEventListener('pointercancel',end);w.addEventListener('lostpointercapture',end);
})();

/* tools menu on touch */
Array.prototype.forEach.call(document.querySelectorAll('#tools .tb'),function(b){
  b.addEventListener('click',function(){if(b.id==='tmore')$('tools').classList.toggle('open');else $('tools').classList.remove('open')});
});

/* ---------- full map and navigation ---------- */
S.way=null;S.tut=-1;S.mapSeen=false;S.tutSteer=0;S.tutB=false;S.tutD=false;
var TUT=[
  {m:'Hold GAS to drive. Keyboard: W or the up arrow.',ok:function(c){return c.psp>70}},
  {m:'Steer left and right. Keyboard: A and D, or use the wheel.',ok:function(c){return S.tutSteer>=1}},
  {m:'Brake or reverse. Keyboard: S or the down arrow, or the BRAKE button.',ok:function(c){return S.tutB}},
  {m:'Drift: hold the handbrake and steer at speed. Keyboard: Space, or the DRIFT button.',ok:function(c){return S.tutD}},
  {m:'Switch on your headlights. Keyboard: H, or the LIGHT button.',ok:function(c){return S.lights}},
  {m:'Open the full map. Tap the minimap or press N, tap a place, then close the map and follow the pink arrow.',ok:function(c){return S.mapSeen&&!!S.way}}
];
function showCoach(){
  var c=$('coach');
  if(S.tut<0||S.tut>=TUT.length){c.classList.add('hidden');return}
  $('coachT').textContent='Tutorial · Step '+(S.tut+1)+' of '+TUT.length;$('coachM').textContent=TUT[S.tut].m;c.classList.remove('hidden');
}
function endTut(done){S.tut=-1;$('coach').classList.add('hidden');lsSet('saffron-coast-tut','done');$('htutc').checked=false;if(done)toast('Tutorial complete. Drive into an orange ring to start a job.','good')}
function updTut(inp,psp,dt){
  if(S.tut<0||S.tut>=TUT.length)return;
  if(Math.abs(inp.steer)>.3&&psp>40)S.tutSteer+=dt;
  if(inp.brk&&(player.fwd||0)>80)S.tutB=true;
  if(inp.hb&&psp>100&&Math.abs(inp.steer)>.2)S.tutD=true;
  if(TUT[S.tut].ok({psp:psp})){S.tut++;if(S.tut>=TUT.length)endTut(true);else showCoach()}
}
$('coachSkip').addEventListener('click',function(){endTut(false)});
function routePts(){
  if(!S.way||!player)return null;
  var si=clamp(Math.round(player.x/P),0,N),sj=clamp(Math.round(player.y/P),0,N),di=clamp(Math.round(S.way.x/P),0,N),dj=clamp(Math.round(S.way.y/P),0,N);
  return[{x:player.x,y:player.y},{x:si*P,y:sj*P},{x:di*P,y:sj*P},{x:di*P,y:dj*P},{x:S.way.x,y:S.way.y}];
}
function setWay(x,y){
  S.way={x:clamp(x,0,W),y:clamp(y,0,W)};
  $('fmhint').textContent='Destination set. Close the map and follow the pink arrow.';
}
function clearWay(){S.way=null;$('nav').classList.add('hidden');if(S.mode==='map')drawFull();$('fmhint').textContent='Tap anywhere to set a destination'}
function drawFull(){
  var c=$('fm'),g=c.getContext('2d'),Z=c.width,sc=Z/(W+R),i,j;
  function X(x){return (x+R/2)*sc}function Y(y){return (y+R/2)*sc}
  g.clearRect(0,0,Z,Z);g.fillStyle='#1f5273';g.fillRect(0,0,Z,Z);
  g.fillStyle='#3a4256';g.fillRect(X(-R/2),Y(-R/2),(W+R)*sc,(W+R)*sc);
  for(i=0;i<N;i++)for(j=0;j<N;j++){
    var b=blocks[i*N+j];
    g.fillStyle=b.air?'#4f545e':b.bio==='desert'?(b.park?'#d9b779':'#a8864f'):b.bio==='winter'?(b.park?'#e8eef5':'#b7c6d8'):(b.park?'#3f7a4a':'#59606f');
    g.fillRect(X(b.x),Y(b.y),b.s*sc,b.s*sc);
  }
  g.strokeStyle='#9aa4bd';g.lineWidth=Math.max(2.5,R*sc*.55);
  for(i=0;i<=N;i++){g.beginPath();g.moveTo(X(i*P),Y(-R/2));g.lineTo(X(i*P),Y(W+R/2));g.stroke();g.beginPath();g.moveTo(X(-R/2),Y(i*P));g.lineTo(X(W+R/2),Y(i*P));g.stroke()}
  g.strokeStyle='#1a1c22';g.lineWidth=2;g.setLineDash([5,4]);g.beginPath();g.moveTo(X(-R/2),Y(RAILY));g.lineTo(X(7*P+R/2),Y(RAILY));g.stroke();g.setLineDash([]);
  g.fillStyle='#e8ecf4';g.fillRect(X(RUNX0),Y(RUNY)-3,(RUNX1-RUNX0)*sc,6);
  g.fillStyle='rgba(255,255,255,.55)';g.font='700 15px Inter,system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.fillText('SAFFRON CITY',X(3.5*P),Y(.45*P));g.fillText('DUNE FLATS',X(9.5*P),Y(5.4*P));g.fillText('FROSTLINE',X(6*P),Y(9.3*P));g.fillText('AIRPORT',X(10*P),Y(1.6*P));
  g.fillStyle='#ffd36b';for(i=0;i<PUMPS.length;i++)g.fillRect(X(PUMPS[i].x)-3,Y(PUMPS[i].y)-3,6,6);
  var rp=routePts();
  if(rp){g.strokeStyle='#4de8ff';g.lineWidth=3;g.setLineDash([8,6]);g.beginPath();g.moveTo(X(rp[0].x),Y(rp[0].y));for(i=1;i<rp.length;i++)g.lineTo(X(rp[i].x),Y(rp[i].y));g.stroke();g.setLineDash([])}
  g.font='700 11px Inter,system-ui,sans-serif';
  for(i=0;i<POIS.length;i++){var po=POIS[i];g.fillStyle=po.col;g.strokeStyle='#0d111c';g.lineWidth=2;g.beginPath();g.arc(X(po.x),Y(po.y),6,0,Math.PI*2);g.fill();g.stroke();g.fillStyle='#fff';g.strokeStyle='rgba(0,0,0,.75)';g.lineWidth=3;g.strokeText(po.label,X(po.x),Y(po.y)-13);g.fillText(po.label,X(po.x),Y(po.y)-13)}
  if(S.mission){var st=S.mission.def.stages[S.mission.i];g.strokeStyle='#27d3b5';g.lineWidth=3;g.beginPath();g.arc(X(st.p.x),Y(st.p.y),8,0,Math.PI*2);g.stroke()}
  else for(i=0;i<MIS.length;i++){var ms=MIS[i];g.strokeStyle=CHARS[ms.who].col;g.lineWidth=3;g.beginPath();g.arc(X(ms.start.x),Y(ms.start.y),7,0,Math.PI*2);g.stroke()}
  if(S.way){var wx=X(S.way.x),wy=Y(S.way.y);g.fillStyle='#ff5fa8';g.strokeStyle='#fff';g.lineWidth=2.5;g.beginPath();g.arc(wx,wy,9,0,Math.PI*2);g.fill();g.stroke();g.fillStyle='#fff';g.strokeStyle='rgba(0,0,0,.75)';g.lineWidth=3;g.strokeText('DEST',wx,wy-17);g.fillText('DEST',wx,wy-17)}
  g.save();g.translate(X(player.x),Y(player.y));g.rotate(player.a);g.fillStyle='#fff';g.strokeStyle='#0d111c';g.lineWidth=2.5;g.beginPath();g.moveTo(12,0);g.lineTo(-9,-8);g.lineTo(-4,0);g.lineTo(-9,8);g.closePath();g.fill();g.stroke();g.restore();
}
function openMap(){
  if(S.mode!=='play'&&S.mode!=='paused')return;
  S.mapSeen=true;S.mode='map';unbig();$('toast').className='';$('fmap').classList.remove('hidden');drawFull();
}
function closeMap(){$('fmap').classList.add('hidden');S.mode='play'}
$('mmwrap').addEventListener('click',openMap);
$('mapbtn').addEventListener('click',function(){if(S.mode==='map')closeMap();else openMap()});
$('fmclose').addEventListener('click',closeMap);
$('fmclear').addEventListener('click',clearWay);
$('navx').addEventListener('click',clearWay);
$('fm').addEventListener('click',function(e){
  var r=this.getBoundingClientRect(),Z=this.width,sc=Z/(W+R),cx=(e.clientX-r.left)/r.width*Z,cy=(e.clientY-r.top)/r.height*Z,x=cx/sc-R/2,y=cy/sc-R/2;
  var best=null,bd=22/sc;
  POIS.forEach(function(q){var d=Math.hypot(q.x-x,q.y-y);if(d<bd){bd=d;best=q}});
  PUMPS.forEach(function(q){var d=Math.hypot(q.x-x,q.y-y);if(d<bd){bd=d;best=q}});
  MIS.forEach(function(q){var d=Math.hypot(q.start.x-x,q.start.y-y);if(d<bd){bd=d;best={x:q.start.x,y:q.start.y}}});
  if(best){x=best.x;y=best.y}
  setWay(x,y);drawFull();
});

/* ---------- garage ---------- */
var PAINTS=[
  {id:'stock',name:'Stock paint',price:0},
  {id:'pearl',name:'Pearl white',col:'#f1f3f8',price:150},
  {id:'midnight',name:'Midnight',col:'#1d2440',price:150},
  {id:'crimson',name:'Crimson',col:'#c0152f',price:150},
  {id:'lime',name:'Lime',col:'#7ed321',price:150},
  {id:'sky',name:'Sky blue',col:'#2aa7ff',price:150},
  {id:'violet',name:'Violet',col:'#8a4dff',price:150},
  {id:'matte',name:'Matte grey',col:'#3b3f4a',price:150},
  {id:'pink',name:'Hot pink',col:'#ff5fa8',price:250},
  {id:'gold',name:'Gold',col:'#e8b923',price:400}
];
var TRAILS={
  smoke:{name:'Tyre smoke',skid:'rgba(10,10,14,.5)',smoke:'#c8ccd6',price:0,sw:'#c8ccd6'},
  red:{name:'Neon red',skid:'#ff4d5e',smoke:'#ff4d5e',price:250,sw:'#ff4d5e'},
  aqua:{name:'Aqua',skid:'#27d3b5',smoke:'#27d3b5',price:250,sw:'#27d3b5'},
  violet:{name:'Violet',skid:'#a05cff',smoke:'#a05cff',price:250,sw:'#a05cff'},
  blue:{name:'Electric blue',skid:'#4d8dff',smoke:'#4d8dff',price:250,sw:'#4d8dff'},
  amber:{name:'Amber',skid:'#ffc83d',smoke:'#ffc83d',price:250,sw:'#ffc83d'},
  pink:{name:'Hot pink',skid:'#ff5fa8',smoke:'#ff5fa8',price:250,sw:'#ff5fa8'},
  rainbow:{name:'Rainbow',rainbow:true,price:600,sw:'linear-gradient(90deg,#ff4d5e,#ffc83d,#27d3b5,#4d8dff,#a05cff)'}
};
var UPS=[
  {id:'engine',name:'Engine',desc:'+7% top speed and +9% acceleration per level.',costs:[400,700,1100,1600,2200]},
  {id:'tires',name:'Tyres',desc:'More grip and sharper steering per level.',costs:[300,550,900,1300,1800]},
  {id:'armor',name:'Body armor',desc:'+20% car health per level.',costs:[350,650,1000,1500,2100]},
  {id:'nitro',name:'Nitro booster',desc:'Hold Shift or the NOS button for a big speed boost. Each level lasts longer and refills faster.',costs:[300,600,1000,1500,2100]},
  {id:'tank',name:'Fuel tank',desc:'Burns petrol 10% slower per level, so you stop for fuel less often.',costs:[250,450,700,1000,1400]}
];
var garTab='cars';
function applyGarage(heal){
  if(!player||!player.spec.base)return;
  var sp=player.spec,b=sp.base,L=G.lv;
  sp.max=b.max*(1+.07*L.engine);sp.acc=b.acc*(1+.09*L.engine);
  sp.grip=b.grip*(1+.05*L.tires);sp.steer=b.steer*(1+.04*L.tires);
  var frac=sp.hp>0?player.hp/sp.hp:1;
  sp.hp=b.hp*(1+.2*L.armor);
  player.hp=heal?sp.hp:Math.min(sp.hp,Math.max(1,frac*sp.hp));
  sp.color=G.color||b.color;
}
function setCar(k){
  var fr=player.hp/player.spec.hp,spec=Object.assign({},CARS[k]);
  spec.base={max:spec.max,acc:spec.acc,steer:spec.steer,grip:spec.grip,hp:spec.hp,color:spec.color};
  player.spec=spec;S.carKey=k;G.car=k;applyGarage(false);player.hp=Math.max(1,fr*player.spec.hp);save();
}
function gmsg(t){$('gmsg').textContent=t||''}
function buy(price){
  if(S.cash>=price){S.cash-=price;save();return true}
  gmsg('Not enough cash. Finish jobs, collect cash and drift to earn more.');return false;
}
function gItem(label,sub,subCls,sw,sel,fn){
  var b=document.createElement('button');b.type='button';b.className='gi'+(sel?' sel':'');
  var i=document.createElement('i');i.className='sw';i.style.background=sw;b.appendChild(i);
  var n=document.createElement('b');n.textContent=label;b.appendChild(n);
  var s2=document.createElement('small');s2.className=subCls;s2.textContent=sub;b.appendChild(s2);
  b.addEventListener('click',fn);return b;
}
function drawPrev(){
  var c=$('gprev'),g=c.getContext('2d'),w=c.width,h=c.height;
  g.clearRect(0,0,w,h);g.fillStyle='#2d313d';g.fillRect(0,0,w,h);
  g.strokeStyle='rgba(232,193,74,.55)';g.lineWidth=3;g.setLineDash([22,16]);g.beginPath();g.moveTo(0,h-14);g.lineTo(w,h-14);g.stroke();g.setLineDash([]);
  var tc=skidCol();g.globalAlpha=G.trail==='smoke'?1:.85;g.strokeStyle=tc;g.lineWidth=4;g.lineCap='round';
  g.beginPath();g.moveTo(20,h/2-18);g.lineTo(w/2-70,h/2-18);g.moveTo(20,h/2+18);g.lineTo(w/2-70,h/2+18);g.stroke();g.globalAlpha=1;
  g.fillStyle=trailCol();for(var k=0;k<7;k++){g.globalAlpha=.5-k*.06;g.beginPath();g.arc(w/2-80-k*18,h/2+(k%2?-18:18),6+k*1.5,0,Math.PI*2);g.fill()}g.globalAlpha=1;
  g.save();g.translate(w/2,h/2);g.scale(2.6,2.6);drawVeh(g,{x:0,y:0,a:0,spec:player.spec},0);g.restore();
}
function renderGarage(){
  $('gcash').textContent='$'+S.cash;
  Array.prototype.forEach.call(document.querySelectorAll('#gar .tabs button'),function(b){b.classList.toggle('on',b.getAttribute('data-t')===garTab)});
  var body=$('gbody');body.innerHTML='';
  var grid,i;
  if(garTab==='cars'){
    grid=document.createElement('div');grid.className='ggrid';
    Object.keys(CARS).forEach(function(k){
      var c=CARS[k],own=!!G.cars[k],eq=S.carKey===k;
      grid.appendChild(gItem(c.name,eq?'Driving':own?'Owned':'$'+c.price,eq?'eq':own?'':'buy',c.color,eq,function(){
        if(eq)return;
        if(!own&&!buy(c.price))return;
        G.cars[k]=1;setCar(k);gmsg('');renderGarage();
      }));
    });
    body.appendChild(grid);
  }else if(garTab==='paint'){
    grid=document.createElement('div');grid.className='ggrid';
    PAINTS.forEach(function(p){
      var own=!!G.paints[p.id],eq=p.col?G.color===p.col:G.color===null;
      grid.appendChild(gItem(p.name,eq?'Equipped':own?'Owned':'$'+p.price,eq?'eq':own?'':'buy',p.col||player.spec.base.color,eq,function(){
        if(!own&&!buy(p.price))return;
        G.paints[p.id]=1;G.color=p.col||null;applyGarage(false);save();gmsg('');renderGarage();
      }));
    });
    body.appendChild(grid);
    var row=document.createElement('div');row.className='grow';
    if(G.custom){
      var lab=document.createElement('span');lab.textContent='Custom colour';row.appendChild(lab);
      var inp=document.createElement('input');inp.type='color';inp.id='gcustom';inp.value=/^#[0-9a-f]{6}$/i.test(G.color||'')?G.color:'#ff4d5e';
      inp.addEventListener('input',function(){G.color=inp.value;applyGarage(false);drawPrev()});
      inp.addEventListener('change',function(){save();renderGarage()});
      row.appendChild(inp);
    }else{
      var bb=document.createElement('button');bb.type='button';bb.className='gbuy';bb.textContent='Unlock custom colour picker · $500';
      bb.addEventListener('click',function(){if(!buy(500))return;G.custom=true;save();gmsg('');renderGarage()});
      row.appendChild(bb);
    }
    body.appendChild(row);
  }else if(garTab==='trail'){
    grid=document.createElement('div');grid.className='ggrid';
    Object.keys(TRAILS).forEach(function(id){
      var t=TRAILS[id],own=!!G.trails[id],eq=G.trail===id;
      grid.appendChild(gItem(t.name,eq?'Equipped':own?'Owned':'$'+t.price,eq?'eq':own?'':'buy',t.sw,eq,function(){
        if(!own&&!buy(t.price))return;
        G.trails[id]=1;G.trail=id;save();gmsg('');renderGarage();
      }));
    });
    body.appendChild(grid);
  }else if(garTab==='up'){
    UPS.forEach(function(u){
      var lv=G.lv[u.id],d=document.createElement('div');d.className='gu';
      var left=document.createElement('div');
      var nm=document.createElement('b');nm.textContent=u.name+' · level '+lv+' of 5';left.appendChild(nm);
      var pips=document.createElement('div');pips.className='pips';
      for(i=0;i<5;i++){var pi=document.createElement('i');if(i<lv)pi.className='on';pips.appendChild(pi)}
      left.appendChild(pips);d.appendChild(left);
      var btn=document.createElement('button');btn.type='button';
      if(lv>=5){btn.textContent='MAX';btn.disabled=true}
      else{btn.textContent=(lv===0&&u.id==='nitro'?'Unlock':'Upgrade')+' · $'+u.costs[lv];
        btn.addEventListener('click',function(){if(!buy(u.costs[lv]))return;G.lv[u.id]=lv+1;applyGarage(false);save();gmsg('');renderGarage()})}
      d.appendChild(btn);
      var pd=document.createElement('p');pd.textContent=u.desc;d.appendChild(pd);
      body.appendChild(d);
    });
  }else{
    var frac=player.hp/player.spec.hp,cost=Math.ceil((1-frac)*120);
    var d2=document.createElement('div');d2.className='gu';
    var l2=document.createElement('div');var n2=document.createElement('b');n2.textContent='Car health: '+Math.round(frac*100)+'%';l2.appendChild(n2);d2.appendChild(l2);
    var rb=document.createElement('button');rb.type='button';
    if(cost<=0){rb.textContent='Perfect';rb.disabled=true}else{rb.textContent='Repair · $'+cost;rb.addEventListener('click',function(){if(S.cash<cost){gmsg('Not enough cash for this repair. Finish jobs or collect cash.');return}if(!buy(cost))return;player.hp=player.spec.hp;gmsg('');renderGarage()})}
    d2.appendChild(rb);var p2=document.createElement('p');p2.textContent='Fix all the dents and scratches. The price depends on the damage.';d2.appendChild(p2);
    body.appendChild(d2);
  }
  drawPrev();
}
function openGar(){
  if(S.mode==='paused'){$('pausePanel').classList.add('hidden');S.mode='play'}
  if(S.mode==='expansion'){
    var expPanel=document.getElementById('expPanel');
    if(expPanel)expPanel.classList.remove('open');
    S.mode='play';
  }
  if(S.mode!=='play'){toast('Start driving first, then open the garage.','bad');return}
  if(S.heat>0){toast('Lose the police before you visit the garage.','bad');return}
  S.mode='garage';gmsg('');$('gar').classList.remove('hidden');renderGarage();
}
function closeGar(){$('gar').classList.add('hidden');S.mode='play';S.poiCd=3;save()}
$('garbtn').addEventListener('click',function(){if(S.mode==='garage')closeGar();else openGar()});
$('gdone').addEventListener('click',closeGar);
Array.prototype.forEach.call(document.querySelectorAll('#gar .tabs button'),function(b){b.addEventListener('click',function(){garTab=b.getAttribute('data-t');gmsg('');renderGarage()})});

function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function afterWelcome(){
  $('welcome').classList.add('hidden');
  if(!lsGet('saffron-coast-howto')){$('howto').classList.remove('hidden');setTimeout(function(){$('hgot').focus()},30)}
  else $('start').focus();
}
$('wgo').addEventListener('click',afterWelcome);
window.addEventListener('keydown',function(e){if(e.code==='Enter'&&!$('welcome').classList.contains('hidden'))afterWelcome()});
function dismissHowto(){lsSet('saffron-coast-howto','1');$('howto').classList.add('hidden');$('start').focus()}
$('hgot').addEventListener('click',dismissHowto);
$('hskip').addEventListener('click',function(){$('htutc').checked=false;dismissHowto();$('start').click()});
$('hcustom').addEventListener('click',function(){openCtlPre()});
$('mhow').addEventListener('click',function(){$('howto').classList.remove('hidden')});
$('mctl').addEventListener('click',function(){openCtlPre()});
if(lsGet('saffron-coast-tut')==='done')$('htutc').checked=false;
setTimeout(function(){$('wgo').focus()},50);

/* menu */
var carCards={};
function buildMenu(){
  var wrap=$('cars');wrap.innerHTML='';carCards={};
  $('mcash').textContent='Cash: $'+S.cash;
  Object.keys(CARS).forEach(function(k){
    var c=CARS[k],own=!!G.cars[k],b=document.createElement('button');
    b.type='button';b.className='cc'+(k===S.carKey?' sel':'');b.id='car-'+k;
    var cvp=document.createElement('canvas');cvp.width=240;cvp.height=130;
    var g=cvp.getContext('2d');g.fillStyle='#2d313d';g.fillRect(0,0,240,130);
    g.strokeStyle='rgba(232,193,74,.7)';g.lineWidth=3;g.setLineDash([16,12]);g.beginPath();g.moveTo(0,110);g.lineTo(240,110);g.stroke();g.setLineDash([]);
    g.save();g.translate(0,-6);g.scale(2.1,2.1);drawVeh(g,{x:57,y:34,a:0,spec:c},0);g.restore();
    if(!own){g.fillStyle='rgba(7,10,18,.5)';g.fillRect(0,0,240,130)}
    b.appendChild(cvp);
    var nm=document.createElement('b');nm.textContent=c.name;b.appendChild(nm);
    var sm=document.createElement('small');sm.textContent=c.tag||{sport:'Fast and twitchy',sedan:'Balanced all-rounder',suv:'Heavy and tough'}[c.kind];b.appendChild(sm);
    var pr=document.createElement('div');pr.className='pr'+(own?'':' buy');pr.textContent=own?(k===S.carKey?'Selected':'Owned'):'Buy $'+c.price;b.appendChild(pr);
    [['Speed',c.speed],['Grip',c.handling],['Armor',c.armor]].forEach(function(r){
      var d=document.createElement('div');d.className='st';d.innerHTML='<span>'+r[0]+'</span><i style="--w:'+Math.round(r[1]*100)+'%"></i>';b.appendChild(d);
    });
    b.addEventListener('click',function(){
      if(own){S.carKey=k;G.car=k;save();$('mmsg').textContent='';buildMenu()}
      else if(S.cash>=c.price){S.cash-=c.price;G.cars[k]=1;S.carKey=k;G.car=k;save();$('mmsg').textContent='You bought the '+c.name+'.';buildMenu()}
      else {$('mmsg').textContent='Not enough cash for the '+c.name+'. You need $'+(c.price-S.cash)+' more.';}
    });
    carCards[k]=b;wrap.appendChild(b);
  });
}
buildMenu();

function newGame(){
  traffic=[];cops=[];parts=[];skids=[];
  var spec=Object.assign({},CARS[S.carKey]);
  spec.base={max:spec.max,acc:spec.acc,steer:spec.steer,grip:spec.grip,hp:spec.hp,color:spec.color};
  player=mkVeh(spec,3*P-260,3*P+LANE,0);
  applyGarage(true);S.hits=0;S.inWater=false;S.waterT=0;S.fuel=1;S.fuelWarn=0;S.refuelling=false;S.nos=1;S.nosCd=0;S.drCombo=0;S.drShow=0;
  S.heat=0;S.unseen=0;S.bust=0;S.mission=null;S.declined=null;S.overT=0;S.shake=0;
  cam.x=player.x;cam.y=player.y;cam.rot=S.chase?-Math.PI/2-player.a:0;
  for(var i=0;i<35;i++){var c=spawnTraffic(380,W*2);if(c)traffic.push(c)}
  cashes=[];for(var ci2=0;ci2<60;ci2++){var cn=spawnCash(250);if(cn)cashes.push(cn)}
}
function respawn(){
  $('bigActions').classList.remove('show');
  var keep=player.spec;
  player=mkVeh(keep,3*P-260,3*P+LANE,0);
  S.heat=0;S.unseen=0;S.bust=0;cops=[];S.overT=0;S.mode='play';S.declined=null;S.fuel=Math.max(S.fuel,.4);S.hits=0;S.jail=false;$('big').classList.remove('jail');engineStart();
  cam.x=player.x;cam.y=player.y;cam.rot=S.chase?-Math.PI/2-player.a:0;unbig();
}
function endRun(kind){
  var jail=kind==='busted'&&S.hits>0;
  S.mode='over';S.overT=jail?Math.min(25,6+3*S.hits):3;engineStop();
  var fine=Math.min(S.cash,kind==='busted'?200+(jail?50*S.hits:0):150);S.cash-=fine;save();
  var had=S.mission;S.mission=null;S.jail=jail;S.jailN=S.hits;
  var title=jail?'JAILED':kind==='busted'?'BUSTED':kind==='drowned'?'SUNK':'WRECKED';
  big(title,jail?'You hit '+S.hits+(S.hits===1?' pedestrian':' pedestrians')+'. Fine: $'+fine+'. Released in '+Math.ceil(S.overT)+'s':(fine?'Fine paid: $'+fine+'. ':'')+(had?'Job failed. ':'')+'Back to the start.');
  $('big').classList.toggle('jail',jail);$('toast').className='';
  if(jail){$('bigActions').classList.add('show');$('bailCash').disabled=S.cash<300;$('bailCash').textContent='Pay $300 bail'+(S.cash<300?' · need $300':'');}
}

$('start').addEventListener('click',function(){
  $('menu').classList.add('hidden');
  $('hud').classList.remove('hidden');$('touch').classList.remove('hidden');
  newGame();S.mode='play';
  setSound(true);engineStart();
  S.tut=-1;S.tutSteer=0;S.tutB=false;S.tutD=false;S.mapSeen=false;
  if($('htutc').checked){S.tut=0;showCoach()}
  toast('Orange rings are jobs. Drive into one to meet the contact.','');
});

/* ---------- update ---------- */
function update(dt){
  S.time+=dt;
  if(S.mode==='over'){S.overT-=dt;if(S.jail)$('bigS').textContent='You hit '+S.jailN+(S.jailN===1?' pedestrian':' pedestrians')+'. Released in '+Math.max(0,Math.ceil(S.overT))+'s';if(S.overT<=0){$('bigActions').classList.remove('show');respawn()}return}
  if(S.mode!=='play')return;
  var inp={thr:(keys.thr||tk.thr)?1:0,brk:(keys.brk||tk.brk)?1:0,steer:clamp(((keys.right||tk.right)?1:0)-((keys.left||tk.left)?1:0)+(tk.sa||0),-1,1),hb:!!(keys.hb||tk.hb)};
  var wantNos=!!(keys.nos||tk.nos)&&G.lv.nitro>0&&S.nos>.02&&S.fuel>0;
  inp.nos=wantNos;if(wantNos)inp.thr=1;
  if(wantNos){
    S.nos=Math.max(0,S.nos-dt/(2.5+G.lv.nitro));S.nosCd=1.2;S.shake=Math.max(S.shake,1.8);
    var ffx=Math.cos(player.a),ffy=Math.sin(player.a),rx2=player.x-ffx*(player.spec.L/2),ry2=player.y-ffy*(player.spec.L/2);
    for(var fl=0;fl<2;fl++){var fp=addPart(rx2+rnd(-4,4),ry2+rnd(-4,4),-ffx*rnd(120,220)+rnd(-30,30),-ffy*rnd(120,220)+rnd(-30,30),rnd(.18,.34),fl?'#4d8dff':'#ff9d2e',rnd(4,7));if(fp)fp.flame=true}
  }else{S.nosCd-=dt;if(S.nosCd<=0)S.nos=Math.min(1,S.nos+dt/(16-2*G.lv.nitro))}
  S.nosOn=wantNos;
  S.fuel=Math.max(0,S.fuel-(.0007+(inp.thr?.0028:0)+(wantNos?.004:0))*(1-.1*G.lv.tank)*dt);
  inp.empty=S.fuel<=0;
  S.cashT=Math.max(0,S.cashT-dt);
  drive(player,inp,dt);collideSolids(player);
  var psp=Math.hypot(player.vx,player.vy);
  if((player.slip>95||(inp.hb&&psp>110))&&psp>60&&!player.terr){
    var fx=Math.cos(player.a),fy=Math.sin(player.a),sx=-fy,sy=fx,L=player.spec.L/2-8,w=player.spec.W/2-3;
    var bx=player.x-fx*L,by=player.y-fy*L;
    skids.push({x:bx+sx*w,y:by+sy*w,px:player.px,py:player.py,t:S.time});
    skids.push({x:bx-sx*w,y:by-sy*w,px:player.qx,py:player.qy,t:S.time});
    player.px=bx+sx*w;player.py=by+sy*w;player.qx=bx-sx*w;player.qy=by-sy*w;
    if(skids.length>500)skids.splice(0,skids.length-500);
    var tcl=trailCol();addPart(bx+sx*w,by+sy*w,rnd(-10,10),rnd(-10,10),rnd(.5,.9),tcl,rnd(3,5));addPart(bx-sx*w,by-sy*w,rnd(-10,10),rnd(-10,10),rnd(.5,.9),tcl,rnd(3,5));
    S.drCombo+=dt*6;S.drShow=1.2;S.cashFrac+=dt*6;
  }else{player.px=player.py=player.qx=player.qy=undefined}
  if(S.cashFrac>=1){var wh=Math.floor(S.cashFrac);S.cash+=wh;S.cashFrac-=wh;S.cashT=.3}
  if(S.drShow>0){S.drShow-=dt;if(S.drShow<=0){S.drCombo=0;save()}}
  if(player.hp<player.spec.hp*.4&&Math.random()<dt*14)addPart(player.x+Math.cos(player.a)*14,player.y+Math.sin(player.a)*14,rnd(-12,12),rnd(-12,12),rnd(.6,1.1),player.hp<player.spec.hp*.2?'#2b2b2b':'#8a8f99',rnd(4,8));

  if(player.terr===1){
    if(!S.grassTip){S.grassTip=true;toast('Off-road. Grass slows you down, and trees hurt.','')}
    if(psp>60&&Math.random()<dt*45){
      var gfx=Math.cos(player.a),gfy=Math.sin(player.a);
      addPart(player.x-gfx*20+rnd(-8,8),player.y-gfy*20+rnd(-8,8),-gfx*rnd(20,70)+rnd(-40,40),-gfy*rnd(20,70)+rnd(-40,40),rnd(.35,.7),Math.random()<.5?'#6fae5a':'#7a5a3a',rnd(2,3.5));
    }
    S.shake=Math.max(S.shake,Math.min(2.2,psp/160));
  }
  if(player.terr===3){
    if(!S.sandTip){S.sandTip=true;toast('Soft sand slows the car.','')}
    if(psp>60&&Math.random()<dt*45){var sfx=Math.cos(player.a),sfy=Math.sin(player.a);addPart(player.x-sfx*20+rnd(-8,8),player.y-sfy*20+rnd(-8,8),-sfx*rnd(20,80)+rnd(-40,40),-sfy*rnd(20,80)+rnd(-40,40),rnd(.4,.8),Math.random()<.5?'#e3c58a':'#c9a463',rnd(2,4))}
    S.shake=Math.max(S.shake,Math.min(1.6,psp/200));
  }
  if(player.terr===4||(player.terr===0&&player.y>=7*P)){
    if(!S.iceTip&&(player.terr===4||psp>120)){S.iceTip=true;toast(player.terr===4?'Ice! Almost no grip.':'Icy road. Brake early and steer gently.','')}
    if(psp>110&&Math.random()<dt*30){addPart(player.x+rnd(-14,14),player.y+rnd(-14,14),rnd(-30,30),rnd(-30,30),rnd(.3,.6),'#ffffff',rnd(1.5,3))}
  }
  if(player.terr===2){
    if(!S.inWater){
      S.inWater=true;S.waterT=0;splash();
      for(var sp2=0;sp2<16;sp2++){var sa=Math.random()*Math.PI*2,sv=rnd(60,200);addPart(player.x,player.y,Math.cos(sa)*sv,Math.sin(sa)*sv,rnd(.4,.8),'#cfeaff',rnd(2.5,4.5))}
      toast('In the water. The engine is flooding. Reverse out fast.','bad');S.shake=Math.max(S.shake,8);
    }
    S.waterT+=dt;player.hp-=dt*(8+S.waterT*7);S.shake=Math.max(S.shake,2);
    if(psp>30&&Math.random()<dt*60){var wa=Math.random()*Math.PI*2;addPart(player.x+Math.cos(wa)*18,player.y+Math.sin(wa)*18,Math.cos(wa)*rnd(40,120),Math.sin(wa)*rnd(40,120),rnd(.3,.6),'#cfeaff',rnd(2,3.5))}
  }else{S.inWater=false;S.waterT=0}
  var all=traffic.concat(cops,[player]);
  for(var i=0;i<traffic.length;i++){
    var c=traffic[i];updTraffic(c,dt,all);
    if(bump(player,c)>110&&S.hitCd<=0){S.heat=Math.min(5,S.heat+.55);S.hitCd=.7;if(Math.ceil(S.heat)>=1&&cops.length===0)toast('Police alerted','bad')}
    var dd=Math.hypot(c.x-player.x,c.y-player.y);
    if(dd>2300){var nc=spawnTraffic(1100,1900);if(nc)traffic[i]=nc}
  }
  S.hitCd-=dt;
  for(var k=0;k<cops.length;k++){
    var cp=cops[k];updCop(cp,dt);
    for(var q=0;q<traffic.length;q++)bump(cp,traffic[q]);
    for(var z=k+1;z<cops.length;z++)bump(cops[k],cops[z]);
    bump(player,cp);
  }
  var activeCriminal=findCriminalTraffic();
  var target=S.heat>0?Math.min(5,Math.ceil(S.heat)):(activeCriminal?1:0);
  S.copTimer-=dt;
  if(cops.length<target&&S.copTimer<=0){spawnCop();S.copTimer=1.4}
  var sight=false,nearBust=false;
  for(var m=cops.length-1;m>=0;m--){
    var cc=cops[m],d2=Math.hypot(cc.x-player.x,cc.y-player.y);
    if(d2<520)sight=true;
    if(d2<40)nearBust=true;
    var suspect=findCriminalTraffic();
    if(S.heat<=0&&suspect&&Math.hypot(cc.x-suspect.x,cc.y-suspect.y)<48){
      suspect.criminalUntil=0;
      toast('Police stopped a reckless driver.','good');
      suspect=null;
    }
    if(S.heat<=0&&!findCriminalTraffic()&&d2>480)cops.splice(m,1);
    else if(d2>2200)cops.splice(m,1);
  }
  if(S.heat>0){
    if(!sight){S.unseen+=dt;if(S.unseen>3){S.heat=Math.max(0,S.heat-dt*.5);if(S.heat===0)toast('You lost the police','good')}}
    else S.unseen=0;
  }
  if(nearBust&&psp<90&&S.heat>0)S.bust+=dt;else S.bust=Math.max(0,S.bust-dt*1.8);
  if(S.bust>(S.hits>0?1.5:2.2)){endRun('busted');return}
  if(player.hp<=0){endRun(S.inWater?'drowned':'wrecked');return}
  updCash(dt);
  updPeople(dt,psp);
  updWorld(dt,psp);
  updFuel(dt,psp);
  updMission(dt);
  if(S.mode!=='play')return;
  for(var p=parts.length-1;p>=0;p--){var pt=parts[p];pt.life-=dt;pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;if(pt.life<=0)parts.splice(p,1)}
  movePeds(dt);
  S.shake=Math.max(0,S.shake-dt*30);
  var lead=S.chase?.12:.35;
  cam.x+=((player.x+player.vx*lead)-cam.x)*Math.min(1,dt*6);
  cam.y+=((player.y+player.vy*lead)-cam.y)*Math.min(1,dt*6);
  var trot=S.chase?(-Math.PI/2-player.a):0;
  cam.rot+=angDiff(cam.rot,trot)*Math.min(1,dt*(S.chase?4.5:3));
  S.anchor+=((S.chase?.72:.5)-S.anchor)*Math.min(1,dt*3);
  audioUpdate(inp,psp);
  for(var exi=0;exi<saffronExpansionHooks.length;exi++){try{saffronExpansionHooks[exi](dt)}catch(exerr){}}
  if(S.tut>=0)updTut(inp,psp,dt);
  updHud();
}

/* ---------- render ---------- */
function darkness(){
  var c=(S.time/480+.05)%1;
  var d=.5-.5*Math.cos(c*Math.PI*2);
  return clamp((d-.35)/.5,0,1)*.62;
}
function render(){
  var g=ctx;g.setTransform(dpr,0,0,dpr,0,0);
  g.fillStyle='#173047';g.fillRect(0,0,vw,vh);
  if(!player){g.fillStyle='#173047';g.fillRect(0,0,vw,vh);return}
  var zb=Math.max(.55,Math.min(1.1,Math.min(vw,vh*1.5)/880));
  var sp=Math.hypot(player.vx,player.vy),zt=zb*(1-.2*Math.min(1,sp/450)-(S.nosOn?.06:0));
  S.zoom+=(zt-S.zoom)*.06;var z=S.zoom;
  var sh=S.shake,shx=sh?rnd(-sh,sh):0,shy=sh?rnd(-sh,sh):0;
  g.save();g.translate(vw/2+shx,vh*S.anchor+shy);g.rotate(cam.rot);g.scale(z,z);g.translate(-cam.x,-cam.y);
  var rad0=Math.hypot(vw,vh)/z*.75+100;
  var x0=cam.x-rad0,x1=cam.x+rad0,y0=cam.y-rad0,y1=cam.y+rad0;
  var cr=Math.cos(cam.rot),sr=Math.sin(cam.rot);
  function w2s(x,y){var dx=(x-cam.x)*z,dy=(y-cam.y)*z;return[vw/2+shx+dx*cr-dy*sr,vh*S.anchor+shy+dx*sr+dy*cr]}
  var lo=-R/2-26,hi=W+R/2+26;
  /* sea edge */
  g.fillStyle='#1f5273';g.fillRect(x0,y0,x1-x0,y1-y0);
  g.fillStyle='rgba(255,255,255,.07)';
  for(var wy=Math.floor(y0/60)*60;wy<y1;wy+=60){g.fillRect(x0,wy+Math.sin(S.time*.8+wy)*6,x1-x0,3)}
  g.fillStyle='#9c9ea8';g.fillRect(lo,lo,hi-lo,hi-lo);
  g.fillStyle='#2d313d';g.fillRect(-R/2,-R/2,W+R,W+R);
  g.fillStyle='#4a4236';g.fillRect(7*P,-R/2,W+R/2-7*P,7*P+R/2);
  g.fillStyle='#46536a';g.fillRect(-R/2,7*P,W+R,W+R/2-7*P);
  /* blocks */
  var bi0=Math.max(0,Math.floor((x0-R/2)/P)),bi1=Math.min(N-1,Math.floor((x1-R/2)/P));
  var bj0=Math.max(0,Math.floor((y0-R/2)/P)),bj1=Math.min(N-1,Math.floor((y1-R/2)/P));
  var i,j;
  for(i=bi0;i<=bi1;i++)for(j=bj0;j<=bj1;j++){
    var b=blocks[i*N+j];
    g.fillStyle=b.air?'#6a6f79':b.bio==='desert'?'#c9b48a':b.bio==='winter'?'#d3dde8':'#9c9ea8';g.fillRect(b.x,b.y,b.s,b.s);
    g.strokeStyle='#6c6e77';g.lineWidth=3;g.strokeRect(b.x,b.y,b.s,b.s);
    g.fillStyle=b.air?'#4f545e':b.bio==='desert'?(b.park?'#d9b779':'#c2a066'):b.bio==='winter'?(b.park?'#e8eef5':'#c9d5e2'):(b.park?'#3f7a4a':'#767983');g.fillRect(b.x+9,b.y+9,b.s-18,b.s-18);
    if(b.park){
      if(b.pond){g.fillStyle=b.bio==='winter'?'#bfe3f2':'#2f6fa3';g.beginPath();g.ellipse(b.pond.x,b.pond.y,b.pond.rx,b.pond.ry,0,0,Math.PI*2);g.fill();g.strokeStyle='#7fb7e0';g.lineWidth=2;g.stroke()}
      g.strokeStyle='#c9b98a';g.lineWidth=7;g.beginPath();g.moveTo(b.x+9,b.y+b.s/2);g.lineTo(b.x+b.s-9,b.y+b.s/2);g.moveTo(b.x+b.s/2,b.y+9);g.lineTo(b.x+b.s/2,b.y+b.s-9);g.stroke();
      for(var t=0;t<b.trees.length;t++){var tr=b.trees[t];g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(tr.x+tr.r*.55,tr.y+tr.r*.75,tr.r*1.1,tr.r*.9,0,0,Math.PI*2);g.fill();g.fillStyle='#5a3b22';g.beginPath();g.arc(tr.x,tr.y,tr.r*.3,0,Math.PI*2);g.fill()}
    }
  }
  /* road markings */
  var k;
  g.lineWidth=3;
  for(k=0;k<=N;k++){
    var rx=k*P,ry=k*P;
    if(rx>x0-R&&rx<x1+R){
      g.setLineDash([26,22]);g.strokeStyle='#e8c14a';g.beginPath();g.moveTo(rx,Math.max(y0,-R/2));g.lineTo(rx,Math.min(y1,W+R/2));g.stroke();g.setLineDash([]);
      g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=2;g.beginPath();g.moveTo(rx-R/2+7,Math.max(y0,-R/2));g.lineTo(rx-R/2+7,Math.min(y1,W+R/2));g.moveTo(rx+R/2-7,Math.max(y0,-R/2));g.lineTo(rx+R/2-7,Math.min(y1,W+R/2));g.stroke();g.lineWidth=3;
    }
    if(ry>y0-R&&ry<y1+R){
      g.setLineDash([26,22]);g.strokeStyle='#e8c14a';g.beginPath();g.moveTo(Math.max(x0,-R/2),ry);g.lineTo(Math.min(x1,W+R/2),ry);g.stroke();g.setLineDash([]);
      g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=2;g.beginPath();g.moveTo(Math.max(x0,-R/2),ry-R/2+7);g.lineTo(Math.min(x1,W+R/2),ry-R/2+7);g.moveTo(Math.max(x0,-R/2),ry+R/2-7);g.lineTo(Math.min(x1,W+R/2),ry+R/2-7);g.stroke();g.lineWidth=3;
    }
  }
  var ni0=Math.max(0,Math.floor((x0+R/2)/P)),ni1=Math.min(N,Math.ceil((x1-R/2)/P));
  var nj0=Math.max(0,Math.floor((y0+R/2)/P)),nj1=Math.min(N,Math.ceil((y1-R/2)/P));
  for(i=ni0;i<=ni1;i++)for(j=nj0;j<=nj1;j++){
    var cx=i*P,cy=j*P;
    g.fillStyle=cy>=7*P?'#46536a':cx>=7*P?'#4a4236':'#2d313d';g.fillRect(cx-R/2,cy-R/2,R,R);
    g.fillStyle='rgba(255,255,255,.72)';
    for(k=0;k<7;k++){
      var o=-R/2+10+k*16;
      if(j>0)g.fillRect(cx+o,cy-R/2-26,8,20);
      if(j<N)g.fillRect(cx+o,cy+R/2+6,8,20);
      if(i>0)g.fillRect(cx-R/2-26,cy+o,20,8);
      if(i<N)g.fillRect(cx+R/2+6,cy+o,20,8);
    }
  }
  /* smart traffic signals */
  for(i=ni0;i<=ni1;i++)for(j=nj0;j<=nj1;j++){
    var phase=(S.time+((i*7+j*11)%16))%16,hg=phase<8,vg=!hg,cx=i*P,cy=j*P;
    function lamp(x,y,on){
      g.fillStyle='#111820';g.fillRect(x-5,y-8,10,16);
      g.fillStyle=on?'#35e58a':'#f04452';g.beginPath();g.arc(x,y,3.5,0,Math.PI*2);g.fill();
    }
    lamp(cx-R/2+9,cy-R/2+9,hg);
    lamp(cx+R/2-9,cy-R/2+9,vg);
    lamp(cx-R/2+9,cy+R/2-9,vg);
    lamp(cx+R/2-9,cy+R/2-9,hg);
  }
  /* railway */
  if(RAILY>y0-60&&RAILY<y1+60){
    var rx0=Math.max(x0,-R/2),rx1=Math.min(x1,7*P+R/2),ri;
    if(rx1>rx0){
      g.fillStyle='#8b8378';g.fillRect(rx0,RAILY-26,rx1-rx0,52);
      for(ri=0;ri<=7;ri++){var cxl=ri*P;if(cxl<x0-100||cxl>x1+100)continue;g.fillStyle='#3d3b38';g.fillRect(cxl-R/2,RAILY-26,R,52)}
      g.fillStyle='#4a3a2a';for(var sl=Math.floor(rx0/22)*22;sl<rx1;sl+=22)g.fillRect(sl,RAILY-22,8,44);
      g.fillStyle='#c9ced9';g.fillRect(rx0,RAILY-14,rx1-rx0,3);g.fillRect(rx0,RAILY+11,rx1-rx0,3);
      for(ri=0;ri<=7;ri++){
        var cxl2=ri*P;if(cxl2<x0-100||cxl2>x1+100)continue;
        var bl=trainNear(cxl2)&&Math.floor(S.time*4)%2===0;
        g.fillStyle='#ffffff';g.fillRect(cxl2-R/2-10,RAILY-38,4,12);g.fillRect(cxl2+R/2+6,RAILY+26,4,12);
        g.fillStyle=bl?'#ff3347':'#5a1b24';g.beginPath();g.arc(cxl2-R/2-8,RAILY-40,5,0,Math.PI*2);g.arc(cxl2+R/2+8,RAILY+40,5,0,Math.PI*2);g.fill();
      }
    }
    var stb=blocks[3*N+5];
    if(stb&&stb.x<x1&&stb.x+stb.s>x0){g.fillStyle='#b9bdc7';g.fillRect(stb.x+40,RAILY-78,stb.s-80,50);g.fillStyle='#e8c14a';g.fillRect(stb.x+40,RAILY-34,stb.s-80,5)}
  }
  if(x1>RUNX0&&x0<RUNX1&&y1>RUNY-60&&y0<RUNY+60){
    g.fillStyle='#34383f';g.fillRect(RUNX0,RUNY-50,RUNX1-RUNX0,100);
    g.fillStyle='#e8ecf4';
    for(var rd=RUNX0+130;rd<RUNX1-130;rd+=90)g.fillRect(rd,RUNY-3,50,6);
    for(var th=0;th<6;th++){g.fillRect(RUNX0+14,RUNY-34+th*12,28,6);g.fillRect(RUNX1-42,RUNY-34+th*12,28,6)}
    g.fillStyle='#ffd36b';for(var el=RUNX0+20;el<RUNX1;el+=60){g.fillRect(el,RUNY-48,5,5);g.fillRect(el,RUNY+43,5,5)}
  }
  if(x1>10*P&&x0<12*P&&y1>3*P&&y0<4*P){drawPlane(g,10.4*P,3.5*P,.35,0,'#e9ecf3');drawPlane(g,11.35*P,3.62*P,-.5,0,'#ffb703')}
  /* skids */
  g.strokeStyle=skidCol();g.globalAlpha=G.trail==='smoke'?1:.8;g.lineWidth=3;g.lineCap='round';
  g.beginPath();
  for(var sk=0;sk<skids.length;sk++){var s=skids[sk];if(s.px===undefined||S.time-s.t>40)continue;if(s.x<x0||s.x>x1||s.y<y0||s.y>y1)continue;g.moveTo(s.px,s.py);g.lineTo(s.x,s.y)}
  g.stroke();g.lineCap='butt';g.globalAlpha=1;
  /* mission markers */
  var pulse=.5+.5*Math.sin(S.time*4);
  if(!S.mission){
    for(var mi=0;mi<MIS.length;mi++){
      var d=MIS[mi],ch=CHARS[d.who];
      g.fillStyle='rgba(255,157,46,'+(.16+.12*pulse)+')';g.beginPath();g.arc(d.start.x,d.start.y,60+pulse*8,0,Math.PI*2);g.fill();
      g.strokeStyle=ch.col;g.lineWidth=4;g.beginPath();g.arc(d.start.x,d.start.y,56,0,Math.PI*2);g.stroke();
      g.save();g.translate(d.start.x,d.start.y);g.rotate(-cam.rot);g.fillStyle=ch.col;g.font='700 34px "Bebas Neue",Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(d.who==='ro'?'R':d.who==='zara'?'Z':'K',0,2);g.restore();
    }
  }else{
    var stg=S.mission.def.stages[S.mission.i];
    g.fillStyle='rgba(39,211,181,'+(.18+.14*pulse)+')';g.beginPath();g.arc(stg.p.x,stg.p.y,72+pulse*8,0,Math.PI*2);g.fill();
    g.strokeStyle='#27d3b5';g.lineWidth=5;g.beginPath();g.arc(stg.p.x,stg.p.y,68,0,Math.PI*2);g.stroke();
    g.fillStyle='#27d3b5';g.beginPath();g.moveTo(stg.p.x,stg.p.y+16);g.lineTo(stg.p.x-14,stg.p.y-10);g.lineTo(stg.p.x+14,stg.p.y-10);g.closePath();g.fill();
  }
  /* building shadows */
  var dkS=darkness(),shA=.3*(1-.7*dkS/.62);
  g.fillStyle='rgba(0,0,0,'+shA+')';
  for(var sbi=0;sbi<bld.length;sbi++){
    var sb=bld[sbi];if(sb.x>x1||sb.x+sb.w<x0-120||sb.y>y1||sb.y+sb.h<y0-120)continue;
    var sl=sb.h3*.42,sdx=sl*.6,sdy=sl*.8;
    g.beginPath();g.moveTo(sb.x,sb.y+sb.h);g.lineTo(sb.x+sdx,sb.y+sb.h+sdy);g.lineTo(sb.x+sb.w+sdx,sb.y+sb.h+sdy);g.lineTo(sb.x+sb.w+sdx,sb.y+sdy);g.lineTo(sb.x+sb.w,sb.y);g.lineTo(sb.x+sb.w,sb.y+sb.h);g.closePath();g.fill();
  }
  /* pedestrians */
  for(var pi=0;pi<peds.length;pi++){
    var pd=peds[pi],pp=pedPos(pd);if(pp[0]<x0||pp[0]>x1||pp[1]<y0||pp[1]>y1)continue;
    if(pd.h>0){
      g.save();g.translate(pp[0],pp[1]);g.rotate(pd.rot);g.globalAlpha=Math.min(1,pd.h/1.1);
      g.fillStyle=pd.shirt;g.beginPath();g.ellipse(0,0,7,3.6,0,0,Math.PI*2);g.fill();
      g.fillStyle=pd.col;g.beginPath();g.arc(7,0,2.8,0,Math.PI*2);g.fill();
      g.restore();continue;
    }
    g.fillStyle='rgba(0,0,0,.26)';g.beginPath();g.ellipse(pp[0]+3,pp[1]+4.5,5.5,3.5,0,0,Math.PI*2);g.fill();
    g.fillStyle=pd.shirt;g.beginPath();g.ellipse(pp[0],pp[1],5.4,4.2,0,0,Math.PI*2);g.fill();
    g.fillStyle=pd.col;g.beginPath();g.arc(pp[0],pp[1],2.6,0,Math.PI*2);g.fill();
  }
  /* petrol stations */
  for(var pui=0;pui<PUMPS.length;pui++){
    var pu=PUMPS[pui];if(pu.x<x0-120||pu.x>x1+120||pu.y<y0-120||pu.y>y1+120)continue;
    var inr=Math.hypot(pu.x-player.x,pu.y-player.y)<64,pl=.5+.5*Math.sin(S.time*(inr?8:3));
    var cw=pu.v?24:96,ch3=pu.v?96:24,cx2=pu.x+(pu.v?76:0),cy2=pu.y+(pu.v?0:76);
    g.fillStyle='rgba(0,0,0,.3)';g.fillRect(cx2-cw/2+5,cy2-ch3/2+6,cw,ch3);
    g.fillStyle='#e9ecf3';g.fillRect(cx2-cw/2,cy2-ch3/2,cw,ch3);
    g.fillStyle='#ff9d2e';if(pu.v){g.fillRect(cx2-cw/2,cy2-ch3/2,cw,6);g.fillRect(cx2-cw/2,cy2+ch3/2-6,cw,6)}else{g.fillRect(cx2-cw/2,cy2-ch3/2,6,ch3);g.fillRect(cx2+cw/2-6,cy2-ch3/2,6,ch3)}
    g.fillStyle='#d8283a';g.beginPath();g.arc(cx2+(pu.v?0:-20),cy2+(pu.v?-20:0),4,0,Math.PI*2);g.arc(cx2+(pu.v?0:20),cy2+(pu.v?20:0),4,0,Math.PI*2);g.fill();
    g.fillStyle='rgba(123,224,123,'+(.14+.14*pl)+')';g.beginPath();g.arc(pu.x,pu.y,62,0,Math.PI*2);g.fill();
    g.strokeStyle=inr?'#ffc83d':'#7be07b';g.lineWidth=4;g.beginPath();g.arc(pu.x,pu.y,60,0,Math.PI*2);g.stroke();
    g.save();g.translate(pu.x,pu.y);g.rotate(-cam.rot);g.fillStyle='#eafff0';g.font='700 26px "Bebas Neue",Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('PETROL',0,2);g.restore();
  }
  /* points of interest */
  for(var poi=0;poi<POIS.length;poi++){
    var po2=POIS[poi];if(po2.x<x0-120||po2.x>x1+120||po2.y<y0-120||po2.y>y1+120)continue;
    var pl2=.5+.5*Math.sin(S.time*3+poi);
    g.globalAlpha=.16+.12*pl2;g.fillStyle=po2.col;g.beginPath();g.arc(po2.x,po2.y,62,0,Math.PI*2);g.fill();g.globalAlpha=1;
    g.strokeStyle=po2.col;g.lineWidth=4;g.beginPath();g.arc(po2.x,po2.y,60,0,Math.PI*2);g.stroke();
    g.save();g.translate(po2.x,po2.y);g.rotate(-cam.rot);g.fillStyle='#ffffff';g.textAlign='center';g.textBaseline='middle';
    g.font='700 22px "Bebas Neue",Impact,sans-serif';g.fillText(po2.label,0,po2.sub?-8:2);
    if(po2.sub){g.font='700 12px Inter,system-ui,sans-serif';g.fillText(po2.sub,0,12)}
    g.restore();
  }
  /* navigation route and destination */
  if(S.way){
    var rt=routePts();
    g.save();g.strokeStyle='rgba(77,232,255,.85)';g.lineWidth=9;g.lineCap='round';g.lineJoin='round';g.setLineDash([26,20]);
    g.beginPath();g.moveTo(rt[0].x,rt[0].y);for(var rpi=1;rpi<rt.length;rpi++)g.lineTo(rt[rpi].x,rt[rpi].y);g.stroke();g.restore();
    var wpl=.5+.5*Math.sin(S.time*4);
    g.globalAlpha=.2+.15*wpl;g.fillStyle='#ff5fa8';g.beginPath();g.arc(S.way.x,S.way.y,66,0,Math.PI*2);g.fill();g.globalAlpha=1;
    g.strokeStyle='#ff5fa8';g.lineWidth=5;g.beginPath();g.arc(S.way.x,S.way.y,62,0,Math.PI*2);g.stroke();
    g.save();g.translate(S.way.x,S.way.y);g.rotate(-cam.rot);g.fillStyle='#fff';g.font='700 24px "Bebas Neue",Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('DESTINATION',0,2);g.restore();
  }
  /* cash pickups */
  for(var cpi=0;cpi<cashes.length;cpi++){
    var cs=cashes[cpi];if(cs.x<x0||cs.x>x1||cs.y<y0||cs.y>y1)continue;
    var bob=Math.sin(S.time*4+cs.ph)*2;
    g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(cs.x+3,cs.y+7,12,6,0,0,Math.PI*2);g.fill();
    g.fillStyle='#2fa35b';g.beginPath();g.arc(cs.x,cs.y+bob,13,0,Math.PI*2);g.fill();
    g.strokeStyle='#9af0b4';g.lineWidth=2.5;g.stroke();
    g.save();g.translate(cs.x,cs.y+bob);g.rotate(-cam.rot);g.fillStyle='#eafff0';g.font='700 17px "Bebas Neue",Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('$',0,1);g.restore();
  }
  /* vehicles */
  var ci;
  for(ci=0;ci<traffic.length;ci++){var tv=traffic[ci];if(tv.x>x0&&tv.x<x1&&tv.y>y0&&tv.y<y1)drawVeh(g,tv,S.time)}
  for(ci=0;ci<cops.length;ci++){var cv2=cops[ci];if(cv2.x>x0&&cv2.x<x1&&cv2.y>y0&&cv2.y<y1)drawVeh(g,cv2,S.time+ci*.13)}
  drawVeh(g,player,S.time);
  if(player.terr===2){
    g.save();g.lineWidth=2.5;
    for(var rp=0;rp<3;rp++){var rt=((S.time*1.2+rp/3)%1);g.strokeStyle='rgba(207,234,255,'+(.7*(1-rt))+')';g.beginPath();g.arc(player.x,player.y,20+rt*40,0,Math.PI*2);g.stroke()}
    g.fillStyle='rgba(47,111,163,.35)';rr(g,player.x-30,player.y-30,60,60,30);g.fill();
    g.restore();
  }
  if(S.lights){
    var Lp=player.spec.L/2,Wp=player.spec.W/2-5;
    g.save();g.translate(player.x,player.y);g.rotate(player.a);g.globalCompositeOperation='lighter';
    var day=1-darkness()/.62,ba=.2+.2*(1-day*.6);
    for(var sd=-1;sd<=1;sd+=2){
      var by0=sd*Wp,bg=g.createLinearGradient(Lp,0,Lp+300,0);
      bg.addColorStop(0,'rgba(255,240,170,'+ba+')');bg.addColorStop(1,'rgba(255,240,170,0)');
      g.fillStyle=bg;g.beginPath();g.moveTo(Lp-2,by0);g.lineTo(Lp+300,by0+sd*20-62);g.lineTo(Lp+300,by0+sd*20+62);g.closePath();g.fill();
    }
    g.fillStyle='rgba(255,252,225,.95)';g.beginPath();g.arc(Lp-1,-Wp,4,0,Math.PI*2);g.arc(Lp-1,Wp,4,0,Math.PI*2);g.fill();
    g.restore();
  }
  /* direction arrow */
  var tgt=null;
  if(S.mission)tgt=S.mission.def.stages[S.mission.i].p;
  if(tgt){
    var dx=tgt.x-player.x,dy=tgt.y-player.y,dist=Math.hypot(dx,dy);
    if(dist>220){
      var an=Math.atan2(dy,dx);g.save();g.translate(player.x+Math.cos(an)*78,player.y+Math.sin(an)*78);g.rotate(an);
      g.fillStyle='rgba(39,211,181,.95)';g.beginPath();g.moveTo(14,0);g.lineTo(-8,-10);g.lineTo(-3,0);g.lineTo(-8,10);g.closePath();g.fill();g.restore();
    }
  }
  if(S.way){
    var wdx=S.way.x-player.x,wdy=S.way.y-player.y;
    if(Math.hypot(wdx,wdy)>260){
      var wa2=Math.atan2(wdy,wdx);g.save();g.translate(player.x+Math.cos(wa2)*130,player.y+Math.sin(wa2)*130);g.rotate(wa2);
      g.fillStyle='rgba(255,95,168,.95)';g.beginPath();g.moveTo(16,0);g.lineTo(-9,-11);g.lineTo(-3,0);g.lineTo(-9,11);g.closePath();g.fill();g.restore();
    }
  }
  if(S.fuel<.25){
    var fn=nearestPump();
    if(fn.d>200){
      var fa=Math.atan2(fn.p.y-player.y,fn.p.x-player.x);g.save();g.translate(player.x+Math.cos(fa)*104,player.y+Math.sin(fa)*104);g.rotate(fa);
      g.fillStyle='rgba(255,200,61,.95)';g.beginPath();g.moveTo(14,0);g.lineTo(-8,-10);g.lineTo(-3,0);g.lineTo(-8,10);g.closePath();g.fill();g.restore();
    }
  }
  /* train and planes on the ground */
  if(TRAIN.x-300<x1&&TRAIN.x+300>x0&&RAILY>y0-60&&RAILY<y1+60){
    for(var tk2=-3;tk2<=3;tk2++){
      var tcx=TRAIN.x+tk2*72,endc=Math.abs(tk2)===3;
      g.fillStyle='rgba(0,0,0,.3)';rr(g,tcx-33+6,RAILY-15+9,66,30,5);g.fill();
      g.fillStyle=endc?'#d8283a':'#e9ecf3';rr(g,tcx-33,RAILY-15,66,30,5);g.fill();
      g.fillStyle='#ff9d2e';g.fillRect(tcx-31,RAILY-3,62,6);
      g.fillStyle='#16222f';for(var wn=0;wn<4;wn++){g.fillRect(tcx-26+wn*14,RAILY-12,9,6);g.fillRect(tcx-26+wn*14,RAILY+6,9,6)}
      g.fillStyle='#c9ced9';g.fillRect(tcx-33,RAILY-1,3,2);
    }
    var fx=TRAIN.x+TRAIN.dir*(3*72+33);g.fillStyle='rgba(255,243,184,.9)';g.fillRect(fx-(TRAIN.dir>0?3:0),RAILY-10,3,5);g.fillRect(fx-(TRAIN.dir>0?3:0),RAILY+5,3,5);
  }
  var pls=planeState(S.time);
  if(pls.on&&pls.alt<.3)drawPlane(g,pls.x,RUNY,pls.ang,pls.alt,'#f4f6fb');
  if(S.horn){
    g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=3;
    for(var hr=0;hr<3;hr++){var ht=((S.time*2.2+hr/3)%1);g.globalAlpha=1-ht;g.beginPath();g.arc(player.x+Math.cos(player.a)*28,player.y+Math.sin(player.a)*28,14+ht*70,player.a-.9,player.a+.9);g.stroke()}
    g.globalAlpha=1;
  }
  /* tree canopies */
  g.globalAlpha=.9;
  for(var cbi=bi0;cbi<=bi1;cbi++)for(var cbj=bj0;cbj<=bj1;cbj++){
    var cb=blocks[cbi*N+cbj];if(!cb.park)continue;
    for(var ct=0;ct<cb.trees.length;ct++){
      var ctr=cb.trees[ct];if(ctr.x<x0||ctr.x>x1||ctr.y<y0||ctr.y>y1)continue;
      var cox=(ctr.x-cam.x)*.012,coy=(ctr.y-cam.y)*.012,sw=Math.sin(S.time*1.5+ctr.x)*1.2;
      if(cb.bio==='desert'){
        var cc=ctr.r;g.fillStyle='#3f8a4d';rr(g,ctr.x+cox-cc*.28,ctr.y+coy-cc,cc*.56,cc*2,cc*.28);g.fill();
        rr(g,ctr.x+cox-cc,ctr.y+coy-cc*.2,cc*.5,cc*.4,cc*.2);g.fill();rr(g,ctr.x+cox+cc*.5,ctr.y+coy-cc*.55,cc*.5,cc*.4,cc*.2);g.fill();
        g.fillStyle='#5aa860';g.fillRect(ctr.x+cox-cc*.08,ctr.y+coy-cc,cc*.16,cc*2);
      }else if(cb.bio==='winter'){
        g.fillStyle='#2f6b4a';g.beginPath();g.arc(ctr.x+cox+sw,ctr.y+coy,ctr.r*1.1,0,Math.PI*2);g.fill();
        g.fillStyle='#e8f1f8';g.beginPath();g.arc(ctr.x+cox+sw-ctr.r*.25,ctr.y+coy-ctr.r*.25,ctr.r*.75,0,Math.PI*2);g.fill();
      }else{
      g.fillStyle='#2b6338';g.beginPath();g.arc(ctr.x+cox+sw,ctr.y+coy,ctr.r*1.15,0,Math.PI*2);g.fill();
      g.fillStyle='#3f8a4d';g.beginPath();g.arc(ctr.x+cox+sw-ctr.r*.3,ctr.y+coy-ctr.r*.3,ctr.r*.65,0,Math.PI*2);g.fill();
      }
    }
  }
  g.globalAlpha=1;
  /* buildings with parallax */
  for(var bi=0;bi<bld.length;bi++){
    var bd=bld[bi];
    if(bd.x>x1||bd.x+bd.w<x0||bd.y>y1||bd.y+bd.h<y0)continue;
    var bcx=bd.x+bd.w/2,bcy=bd.y+bd.h/2,ox=(bcx-cam.x)*bd.h3*.0007,oy=(bcy-cam.y)*bd.h3*.0007;
    g.fillStyle=bd.wall;
    g.fillRect(bd.x+ox*.3,bd.y+oy*.3,bd.w,bd.h);g.fillRect(bd.x+ox*.6,bd.y+oy*.6,bd.w,bd.h);
    g.fillStyle=bd.roof;g.fillRect(bd.x+ox,bd.y+oy,bd.w,bd.h);
    g.strokeStyle=bd.edge;g.lineWidth=4;g.strokeRect(bd.x+ox+2,bd.y+oy+2,bd.w-4,bd.h-4);
    for(var di=0;di<bd.det.length;di++){var dt2=bd.det[di];g.fillStyle=dt2.c;g.fillRect(bd.x+ox+dt2.x,bd.y+oy+dt2.y,dt2.w,dt2.h)}
    if(bd.shop){
      for(var aw=0;aw<bd.w-4;aw+=16){g.fillStyle=((aw/16)|0)%2?'#ffffff':bd.shop.col;g.fillRect(bd.x+ox+2+aw,bd.y+oy+bd.h-12,Math.min(16,bd.w-4-aw),10)}
      g.save();g.translate(bd.x+ox+bd.w/2,bd.y+oy+bd.h/2);g.rotate(-cam.rot);g.fillStyle=bd.shop.col;g.font='700 24px "Bebas Neue",Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(bd.shop.name,0,0);g.restore();
    }
    if(bd.label){
      if(bd.kind==='police'){g.fillStyle='#2b57c8';g.fillRect(bd.x+ox,bd.y+oy+bd.h*.58,bd.w,16);var sr=Math.floor(S.time*4)%2===0;g.fillStyle=sr?'#ff3347':'#4d8dff';g.beginPath();g.arc(bd.x+ox+14,bd.y+oy+14,7,0,Math.PI*2);g.fill();g.fillStyle=sr?'#4d8dff':'#ff3347';g.beginPath();g.arc(bd.x+ox+bd.w-14,bd.y+oy+14,7,0,Math.PI*2);g.fill()}
      else if(bd.kind==='station'){g.fillStyle='#ff9d2e';g.fillRect(bd.x+ox,bd.y+oy+bd.h*.7,bd.w,12)}
      else if(bd.kind==='terminal'){g.fillStyle='#4d8dff';g.fillRect(bd.x+ox,bd.y+oy+bd.h*.7,bd.w,14)}
      else if(bd.kind==='hangar'){g.fillStyle='rgba(60,70,90,.45)';for(var hg2=0;hg2<bd.w;hg2+=22)g.fillRect(bd.x+ox+hg2,bd.y+oy,6,bd.h)}
      else if(bd.kind==='showroom'){g.fillStyle='rgba(255,255,255,.4)';g.fillRect(bd.x+ox+10,bd.y+oy+bd.h*.6,bd.w-20,bd.h*.3)}
      g.save();g.translate(bd.x+ox+bd.w/2,bd.y+oy+bd.h*.34);g.rotate(-cam.rot);g.fillStyle=bd.lcol;g.font='700 34px "Bebas Neue",Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(bd.label,0,0);g.restore();
    }
  }
  var plf=planeState(S.time);
  if(plf.on&&plf.alt>=.3)drawPlane(g,plf.x,RUNY,plf.ang,plf.alt,'#f4f6fb');
  /* particles */
  for(var p=0;p<parts.length;p++){var pt=parts[p],a=pt.life/pt.max;g.globalAlpha=Math.max(0,a);g.fillStyle=pt.col;g.beginPath();g.arc(pt.x,pt.y,pt.size*((pt.col==='#ffd36b'||pt.flame)?(pt.flame?a+.3:1):(2-a)),0,Math.PI*2);g.fill()}
  g.globalAlpha=1;
  g.restore();
  /* night */
  var dk=darkness();
  if(dk>0.01){
    var ps=w2s(player.x,player.y),sx=ps[0],sy=ps[1];
    var rad=Math.max(vw,vh)*.75;
    var gr=g.createRadialGradient(sx,sy,rad*.12,sx,sy,rad);
    gr.addColorStop(0,'rgba(6,10,36,'+(dk*.55)+')');gr.addColorStop(1,'rgba(6,10,36,'+dk+')');
    g.fillStyle=gr;g.fillRect(0,0,vw,vh);
    g.save();g.globalCompositeOperation='lighter';
    var vehs=[player].concat(cops);
    for(var vi=0;vi<vehs.length;vi++){
      var v=vehs[vi],vs=w2s(v.x,v.y),px=vs[0],py=vs[1];
      if(px<-200||px>vw+200||py<-200||py>vh+200)continue;
      if(v===player){
        var ha=v.a+cam.rot,hr=(S.lights?170:50)*z,hx=px+Math.cos(ha)*(S.lights?120:30)*z,hy=py+Math.sin(ha)*(S.lights?120:30)*z,hg=g.createRadialGradient(hx,hy,5,hx,hy,hr);
        hg.addColorStop(0,'rgba(255,240,180,'+(S.lights?.5:.1)+')');hg.addColorStop(1,'rgba(255,240,180,0)');g.fillStyle=hg;g.beginPath();g.arc(hx,hy,hr,0,Math.PI*2);g.fill();
      }else{
        var on=Math.floor((S.time+vi*.13)*8)%2===0,sg=g.createRadialGradient(px,py,2,px,py,70*z);
        sg.addColorStop(0,on?'rgba(255,50,70,.55)':'rgba(70,120,255,.55)');sg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=sg;g.beginPath();g.arc(px,py,70*z,0,Math.PI*2);g.fill();
      }
    }
    g.restore();
  }
  drawWeather(g);
  drawMini();
}

function drawPlane(g,x,y,ang,alt,col){
  var sc=1+alt*.6,i;
  for(i=0;i<2;i++){
    g.save();
    if(i===0)g.translate(x+alt*70,y+alt*90);else g.translate(x,y);
    g.rotate(ang);g.scale(sc,sc);
    var fill=i===0?'rgba(0,0,0,'+(.28-alt*.12)+')':col;
    g.fillStyle=fill;
    g.beginPath();g.moveTo(14,0);g.lineTo(-18,-64);g.lineTo(-34,-64);g.lineTo(-22,0);g.lineTo(-34,64);g.lineTo(-18,64);g.closePath();g.fill();
    g.beginPath();g.moveTo(-44,0);g.lineTo(-58,-24);g.lineTo(-64,-24);g.lineTo(-58,0);g.lineTo(-64,24);g.lineTo(-58,24);g.closePath();g.fill();
    g.beginPath();g.ellipse(0,0,58,9,0,0,Math.PI*2);g.fill();
    if(i===1){
      g.fillStyle='#16222f';for(var w=0;w<7;w++)g.fillRect(-34+w*9,-3,5,2.5);g.beginPath();g.ellipse(46,0,7,4,0,0,Math.PI*2);g.fill();
      g.fillStyle='#ff9d2e';g.fillRect(-60,-3,12,6);
    }
    g.restore();
  }
}
var flakes=[],streaks=[];
for(var fi=0;fi<140;fi++)flakes.push({x:Math.random(),y:Math.random(),vy:20+Math.random()*40,r:1+Math.random()*2.2,sw:.6+Math.random()*1.4,ph:Math.random()*6});
for(var si=0;si<34;si++)streaks.push({x:Math.random(),y:Math.random(),v:300+Math.random()*400,l:40+Math.random()*80});
function drawWeather(g){
  if(S.wA>.02){
    g.fillStyle='rgba(190,215,255,'+(.1*S.wA)+')';g.fillRect(0,0,vw,vh);
    g.fillStyle='rgba(255,255,255,'+(.85*S.wA)+')';
    for(var i=0;i<flakes.length;i++){var f=flakes[i],y=(f.y*vh+S.time*f.vy)%vh,x=((f.x*vw+Math.sin(S.time*f.sw+f.ph)*18+S.time*8)%vw+vw)%vw;g.beginPath();g.arc(x,y,f.r,0,Math.PI*2);g.fill()}
  }
  if(S.dA>.02){
    g.fillStyle='rgba(235,170,80,'+(.12*S.dA)+')';g.fillRect(0,0,vw,vh);
    g.strokeStyle='rgba(240,210,150,'+(.22*S.dA)+')';g.lineWidth=1.5;
    for(var k=0;k<streaks.length;k++){var q=streaks[k],x2=(q.x*vw+S.time*q.v)%(vw+200)-100,y2=q.y*vh;g.beginPath();g.moveTo(x2,y2);g.lineTo(x2+q.l,y2+q.l*.12);g.stroke()}
  }
}
function drawMini(){
  var m=$('mm').getContext('2d'),Sz=264,half=Sz/2,range=1500,k=half/range;
  m.setTransform(1,0,0,1,0,0);m.clearRect(0,0,Sz,Sz);
  m.fillStyle='#17304a';m.fillRect(0,0,Sz,Sz);
  m.save();m.translate(half,half);
  var px=player.x,py=player.y;
  m.fillStyle='#3a4256';m.fillRect((-R/2-px)*k,(-R/2-py)*k,(W+R)*k,(W+R)*k);
  m.fillStyle='#5a4c36';m.fillRect((7*P-px)*k,(-R/2-py)*k,(W+R/2-7*P)*k,(7*P+R/2)*k);
  m.fillStyle='#4b5b73';m.fillRect((-R/2-px)*k,(7*P-py)*k,(W+R)*k,(W+R/2-7*P)*k);
  m.fillStyle='#2a2d36';m.fillRect((-R/2-px)*k,(RAILY-6-py)*k,(7*P+R)*k,12*k);
  m.strokeStyle='#8a94b0';m.lineWidth=R*k*.55;
  for(var q=0;q<=N;q++){
    m.beginPath();m.moveTo((q*P-px)*k,(-R/2-py)*k);m.lineTo((q*P-px)*k,(W+R/2-py)*k);m.stroke();
    m.beginPath();m.moveTo((-R/2-px)*k,(q*P-py)*k);m.lineTo((W+R/2-px)*k,(q*P-py)*k);m.stroke();
  }
  function blip(x,y,col,r,ring){
    var dx=(x-px)*k,dy=(y-py)*k,d=Math.hypot(dx,dy),lim=half-12;
    if(d>lim){dx=dx/d*lim;dy=dy/d*lim}
    m.beginPath();m.arc(dx,dy,r,0,Math.PI*2);
    if(ring){m.strokeStyle=col;m.lineWidth=4;m.stroke()}else{m.fillStyle=col;m.fill()}
  }
  if(S.mission){var st=S.mission.def.stages[S.mission.i];blip(st.p.x,st.p.y,'#27d3b5',9,true)}
  else for(var i=0;i<MIS.length;i++)blip(MIS[i].start.x,MIS[i].start.y,CHARS[MIS[i].who].col,8,true);
  var mrp=routePts();
  if(mrp){m.strokeStyle='rgba(77,232,255,.9)';m.lineWidth=3;m.beginPath();m.moveTo((mrp[0].x-px)*k,(mrp[0].y-py)*k);for(var mri=1;mri<mrp.length;mri++)m.lineTo((mrp[mri].x-px)*k,(mrp[mri].y-py)*k);m.stroke()}
  if(S.way)blip(S.way.x,S.way.y,'#ff5fa8',7,false);
  for(var pq=0;pq<POIS.length;pq++)blip(POIS[pq].x,POIS[pq].y,POIS[pq].col,7,true);
  for(var pm=0;pm<PUMPS.length;pm++)blip(PUMPS[pm].x,PUMPS[pm].y,'#ffc83d',6,false);
  for(var ch2=0;ch2<cashes.length;ch2++){var ddx=(cashes[ch2].x-px)*k,ddy=(cashes[ch2].y-py)*k;if(Math.hypot(ddx,ddy)<half-12){m.fillStyle='#7be07b';m.beginPath();m.arc(ddx,ddy,3.5,0,Math.PI*2);m.fill()}}
  for(var c=0;c<cops.length;c++)blip(cops[c].x,cops[c].y,Math.floor(S.time*4)%2?'#ff4d5e':'#4d8dff',6,false);
  m.rotate(player.a);m.fillStyle='#ffffff';m.beginPath();m.moveTo(11,0);m.lineTo(-8,-8);m.lineTo(-4,0);m.lineTo(-8,8);m.closePath();m.fill();
  m.restore();
}


/* Expansion bridge: controlled access for expansion.js */
var saffronExpansionHooks=[];
window.SaffronCoastAPI={
 getPlayer:function(){return player},getState:function(){return S},getCars:function(){return CARS},getGarage:function(){return G},
 notify:function(m,k){toast(m,k)},save:function(){save()},
 travel:function(x,y){if(!player)return false;player.x=x;player.y=y;player.vx=0;player.vy=0;cam.x=x;cam.y=y;return true},
 addUpdateHook:function(fn){if(typeof fn==='function')saffronExpansionHooks.push(fn)}
};

/* ---------- loop ---------- */
newGame();
var lastT=performance.now();
function frame(now){
  var dt=Math.min(.05,(now-lastT)/1000);lastT=now;
  update(dt);if(S.mode!=='play')audioSilence();render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();


if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})})}
