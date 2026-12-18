/* Saffron Coast: Coast Life expansion. Uses the game's private bridge without replacing core systems. */
(function(){
'use strict';
var API=window.SaffronCoastAPI;
if(!API)return;
var $=function(id){return document.getElementById(id)};

/* Additional fictional cars are registered before the garage/showroom reads the catalogue. */
var CARS=API.getCars(),GAR=API.getGarage();
CARS['volt-rs']={name:'Volt RS',kind:'sport',L:54,W:24,color:'#42d6ff',max:485,acc:610,steer:2.95,grip:8.4,hp:115,speed:.93,handling:.9,armor:.35,price:3200,tag:'Electric performance coupe'};
CARS['dune-x']={name:'Dune X',kind:'suv',L:58,W:29,color:'#d6a45c',max:360,acc:440,steer:2.55,grip:10,hp:220,speed:.7,handling:.7,armor:1,price:2800,tag:'Desert rally utility'};
CARS['aurora-gt']={name:'Aurora GT',kind:'super',L:58,W:25,color:'#b48cff',max:590,acc:760,steer:3.05,grip:8.1,hp:100,speed:1,handling:.94,armor:.25,price:9800,tag:'Top-tier grand tourer'};
['volt-rs','dune-x','aurora-gt'].forEach(function(k){if(typeof GAR.cars[k]!=='number'&&typeof GAR.cars[k]!=='boolean')GAR.cars[k]=0});

var P=700,storyStep=0,event=null,distance=0,last=null,wins=0,weather='clear',homes={},ach={},saved={};
var inside=null,doorPrompt=null;
var storyDoors={showroom:{name:'Coastline Showroom',x:710,y:1050,inside:'Showroom',desc:'Ro has left a sealed envelope at the showroom desk.'},police:{name:'Police Station',x:2810,y:1050,inside:'Police Station',desc:'The duty officer has a report about the city routes.'}};
try{saved=JSON.parse(localStorage.getItem('saffron-coast-ultimate-v1')||'{}')}catch(e){}
storyStep=saved.storyStep||0;distance=saved.distance||0;wins=saved.wins||0;weather=saved.weather||'clear';homes=saved.homes||{};ach=saved.ach||{};
var chapters=[
 {name:'A New Coast',who:'Ro Verma',desc:'Enter the Coastline Showroom, collect Ro’s envelope, then visit the Police Station to register the delivery.',pts:[[1.014,1.5],[4.014,1.5]],doors:['showroom','police'],pay:650},
 {name:'Zara’s Challenge',who:'Zara Khan',desc:'Follow Zara’s route through the city and return to the showroom.',pts:[[7.5,2.5],[1.5,1.5]],pay:900},
 {name:'Desert Signal',who:'Kabir Sethi',desc:'Investigate a remote desert signal and bring the information back to Kabir.',pts:[[9.5,4.5],[6.5,3.5]],pay:1100},
 {name:'Whiteout Run',who:'Zara Khan',desc:'Reach a stranded courier in the winter district and return safely.',pts:[[5.5,9.5],[4.5,7.5]],pay:1450},
 {name:'Coastline Finale',who:'Ro Verma',desc:'Complete the final airport, railway and central-city route.',pts:[[9.5,3.5],[3.5,5.5],[5.5,2.5]],pay:2500}
];
var races=[
 {id:'city',name:'City Sprint',desc:'Three checkpoints through the central streets.',pts:[[4.5,2.5],[6.5,4.5],[2.5,5.5]],time:75,pay:800},
 {id:'dune',name:'Dune Dash',desc:'A checkpoint race across the desert district.',pts:[[8.5,2.5],[10.5,4.5],[7.5,6.5]],time:90,pay:1100},
 {id:'ice',name:'Ice Line',desc:'A precision route across the winter roads.',pts:[[2.5,8.5],[5.5,10.5],[6.5,8.5]],time:105,pay:1400}
];
var properties=[
 {id:'flat',name:'Harbour Apartment',desc:'A city base with a personal travel point.',price:1800,x:2.5,y:1.5},
 {id:'villa',name:'Desert Villa',desc:'A quiet retreat on the desert side of town.',price:4200,x:9.5,y:1.5},
 {id:'cabin',name:'Snowline Cabin',desc:'A winter hideaway for long-distance drivers.',price:5600,x:4.5,y:9.5}
];
function save(){try{localStorage.setItem('saffron-coast-ultimate-v1',JSON.stringify({storyStep:storyStep,distance:distance,wins:wins,weather:weather,homes:homes,ach:ach}))}catch(e){}}
function cash(){return API.getState().cash||0}
function notify(m,k){API.notify(m,k)}
function point(pair){return{x:pair[0]*P,y:pair[1]*P}}
function close(){ $('expPanel').classList.remove('open');var s=API.getState();if(s.mode==='expansion')s.mode='play'}
function start(type,item,index){
 var s=API.getState(),p=API.getPlayer();if(!p||s.mode==='menu'){notify('Start driving before beginning an activity.','bad');return}
 event={type:type,name:item.name,pts:item.pts.map(point),doors:item.doors||[],i:0,t:item.time||0,limit:item.time||0,pay:item.pay,index:index};
 s.way=event.pts[0];notify(item.name+' started. Follow the pink destination marker.','good');close();save();
}
function card(title,desc,meta,button,disabled,action){
 return '<article class="expcardlet"><b>'+title+'</b><p>'+desc+'</p><small>'+meta+'</small><button class="expbtn" data-action="'+action+'" '+(disabled?'disabled':'')+'>'+button+'</button></article>';
}
var tab='story',saveClock=0;
function render(){
 var s=API.getState(),h='';
 $('expCash').textContent='Cash: $'+Math.floor(cash());$('expStory').textContent='Story: '+storyStep+'/5';$('expDist').textContent='Distance: '+distance.toFixed(1)+' km';
 document.querySelectorAll('#expTabs button').forEach(function(b){b.classList.toggle('active',b.dataset.tab===tab)});
 if(tab==='story'){
  h='<p class="expnote">Five connected chapters. Drive to each pink checkpoint in order. The original jobs are unchanged.</p><div class="expgrid">';
  chapters.forEach(function(c,i){h+=card('Chapter '+(i+1)+': '+c.name,c.desc,c.who+' · Reward $'+c.pay,i<storyStep?'COMPLETED':i===storyStep?'START CHAPTER':'LOCKED',i>storyStep,'story:'+i)});h+='</div>';
 }else if(tab==='races'){
  h='<p class="expnote">Reach all checkpoints before the timer runs out. Rewards are paid into your normal game cash.</p><div class="expgrid">';
  races.forEach(function(r){h+=card(r.name,r.desc,r.time+' sec · Prize $'+r.pay,'START EVENT',!!event,'race:'+r.id)});h+='</div>';
  if(event)h+='<p class="expnote">Active: '+event.name+' · Checkpoint '+(event.i+1)+' · '+Math.ceil(event.t)+' sec left.</p>';
 }else if(tab==='homes'){
  h='<p class="expnote">Purchase a property to unlock fast travel. Owned properties can be used as travel destinations.</p><div class="expgrid">';
  properties.forEach(function(p){var own=!!homes[p.id];h+=card(p.name,p.desc,own?'OWNED':'Price $'+p.price,own?'TRAVEL HOME':'BUY PROPERTY',!own&&cash()<p.price,'home:'+p.id)});h+='</div>';
 }else if(tab==='cars'){
  var C=API.getCars(),G=API.getGarage();
  h='<p class="expnote">Three new fictional cars are available in the existing garage/showroom. Buy them here or through the showroom.</p><div class="expgrid">';
  ['volt-rs','dune-x','aurora-gt'].forEach(function(k){var c=C[k];if(!c)return;var own=!!G.cars[k];h+=card(c.name,c.tag||'New vehicle', 'Top speed '+Math.round(c.max)+' · $'+c.price,own?'OWNED':'PURCHASE',!own&&cash()<c.price,'car:'+k)});h+='</div>';
 }else if(tab==='world'){
  h='<p class="expnote">Change the weather. The existing day/night cycle continues automatically.</p><div class="expgrid">';
  [['clear','Clear skies','Standard visibility.'],['rain','Rain','Wet coastal atmosphere.'],['fog','Coastal fog','Hazy visibility.'],['snow','Snowfall','Snow particle effect.']].forEach(function(w){h+=card(w[1],w[2],weather===w[0]?'ACTIVE':'World condition',weather===w[0]?'ACTIVE':'SET WEATHER',false,'weather:'+w[0])});h+='</div>';
 }else{
  h='<div class="expgrid">'+card('Road veteran','Drive 10 km.','Progress '+Math.min(100,Math.floor(distance/10*100))+'%','TRACKING',true,'none')+card('Story driver','Complete the five story chapters.','Progress '+storyStep+'/5','TRACKING',true,'none')+card('Event champion','Win three street events.','Wins '+wins+'/3','TRACKING',true,'none')+card('Home owner','Own all three properties.','Owned '+Object.keys(homes).filter(function(k){return homes[k]}).length+'/3','TRACKING',true,'none')+'</div>';
 }
 $('expContent').innerHTML=h;
}
function weatherSet(id){
 weather=id;var s=API.getState();s.wA=id==='snow'?1:0;s.dA=id==='rain'?.8:id==='fog'?.35:0;save();notify('Weather changed: '+id,'good');render();
}
function update(dt){
 var p=API.getPlayer(),s=API.getState();if(!p)return;
 if(last)distance+=Math.hypot(p.x-last.x,p.y-last.y)/100000;last={x:p.x,y:p.y};
 if(distance>=10)ach.distance=1;
 if(event&&s.mode==='play'){
  if(event.limit){event.t-=dt;if(event.t<=0){notify(event.name+' failed. Try again.','bad');event=null;s.way=null;save();return}}
  var target=event.pts[event.i],doorId=event.type==='story'?event.doors[event.i]:null;
  if(doorId){var door=storyDoors[doorId];if(door&&Math.hypot(p.x-door.x,p.y-door.y)<125){doorPrompt=doorId;showDoorPrompt(doorId)}else if(doorPrompt){doorPrompt=null;hideDoorPrompt()}}
  if(!doorId&&Math.hypot(p.x-target.x,p.y-target.y)<82){
   event.i++;
   if(event.i>=event.pts.length){
    s.cash+=event.pay;s.way=null;notify(event.name+' complete! +$'+event.pay,'good');
    if(event.type==='story'){storyStep=Math.max(storyStep,event.index+1);if(storyStep===5)ach.story=1}else{wins++;if(wins>=3)ach.races=1}
    event=null;API.save();save();
   }else{s.way=event.pts[event.i];notify('Checkpoint '+(event.i+1),'good')}
  }
 }
 saveClock+=dt;if(saveClock>5){saveClock=0;save()}
}
API.addUpdateHook(update);
var style=document.createElement('style');style.textContent='#expLaunch{position:absolute;z-index:12;left:50%;top:12px;transform:translateX(-50%);pointer-events:auto;border:1px solid #ffb35c;background:#111827;color:#ffbd70;border-radius:9px;padding:8px 13px;font-weight:800;cursor:pointer}#expPanel{position:absolute;z-index:30;inset:0;background:#040810e8;display:none;align-items:center;justify-content:center;padding:12px;overflow:auto}#expPanel.open{display:flex}#expPanel .expcard{width:min(760px,96vw);max-height:94%;overflow:auto;background:#151b2b;border:1px solid #46516c;border-radius:16px;padding:16px;color:#eef0f7}#expPanel h2{font-family:var(--font-d);font-weight:400;color:#ff9d2e;font-size:38px;margin:0}#expPanel .expnote{color:#aab3ca;font-size:12px;line-height:1.5}#expTabs{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0}#expTabs button,.expbtn{border:1px solid #3b4660;background:#202940;color:#edf1fb;border-radius:8px;padding:9px 11px;font-weight:700;cursor:pointer}#expTabs button.active,.expbtn.primary{background:#ff9d2e;color:#211508}.expgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:9px}.expcardlet{background:#1d263a;border:1px solid #35415e;border-radius:10px;padding:12px}.expcardlet b{display:block;margin-bottom:4px}.expcardlet p{font-size:12px;color:#aeb8cf;line-height:1.45;min-height:34px;margin:0 0 8px}.expcardlet small{color:#ffbd70;display:block;margin-bottom:8px}.expfoot{display:flex;justify-content:space-between;gap:8px;align-items:center;margin-top:14px;flex-wrap:wrap}@media(max-width:520px){#expPanel .expcard{padding:11px}#expLaunch{top:7px;padding:6px 9px;font-size:11px}}';
document.head.appendChild(style);
var stage=$('stage')||document.body;
style.textContent += '#scDoorHint{position:absolute;z-index:28;left:50%;bottom:22%;transform:translateX(-50%);display:none;background:#111827f2;border:1px solid #ffbd70;border-radius:10px;padding:10px 14px;color:#fff;text-align:center;font-weight:700;pointer-events:auto}#scInterior{position:absolute;z-index:40;inset:0;display:none;align-items:center;justify-content:center;background:#050914ed;padding:16px}#scInterior.open{display:flex}#scInterior .insideCard{width:min(440px,94vw);background:#172238;border:1px solid #ffbd70;border-radius:14px;padding:20px;color:#f3f5fb;text-align:center}#scInterior h3{color:#ffbd70;font-size:28px;margin:0 0 10px}#scInterior p{line-height:1.55;color:#c4cde0}#scInterior button{border:0;border-radius:8px;padding:11px 16px;margin:5px;background:#ff9d2e;color:#211508;font-weight:800;cursor:pointer}';
stage.insertAdjacentHTML('beforeend','<div id="scDoorHint"></div><section id="scInterior"><div class="insideCard"><small>SAFFRON COAST · STORY MODE</small><h3 id="scInsideTitle"></h3><p id="scInsideDesc"></p><button id="scInsideContinue">CONTINUE STORY</button><button id="scInsideExit" style="background:#303d57;color:#fff">EXIT BUILDING</button></div></section>');
function showDoorPrompt(id){var h=$('scDoorHint');if(h){h.style.display='block';h.textContent='ENTER '+storyDoors[id].name+' · PRESS E'}}
function hideDoorPrompt(){var h=$('scDoorHint');if(h)h.style.display='none'}
function enterStoryBuilding(){if(!doorPrompt||inside||!event||event.type!=='story')return;var d=storyDoors[doorPrompt],p=API.getPlayer(),s=API.getState();if(!d||!p)return;inside=doorPrompt;doorPrompt=null;hideDoorPrompt();p.vx=0;p.vy=0;s.mode='expansion';$('scInsideTitle').textContent=d.inside;$('scInsideDesc').textContent=d.desc;$('scInterior').classList.add('open')}
function exitStoryBuilding(){if(!inside)return;$('scInterior').classList.remove('open');inside=null;API.getState().mode='play'}
function continueStoryBuilding(){if(!inside||!event)return;exitStoryBuilding();event.i++;if(event.i>=event.pts.length){var finished=event,s=API.getState();s.cash+=finished.pay;s.way=null;notify(finished.name+' complete! +COAST EXPANSION</button><section id="expPanel"><div class="expcard"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><small>ULTIMATE OPEN WORLD EDITION</small><h2>Coast Life</h2></div><button class="expbtn" id="expClose">CLOSE ✕</button></div><p class="expnote">Story campaign, street events, homes, car collection and world settings. Your original save remains intact.</p><div class="expfoot"><span id="expCash"></span><span id="expStory"></span><span id="expDist"></span></div><nav id="expTabs"><button data-tab="story" class="active">Story</button><button data-tab="races">Street events</button><button data-tab="homes">Properties</button><button data-tab="cars">Cars</button><button data-tab="world">Weather</button><button data-tab="records">Records</button></nav><div id="expContent"></div><div class="expfoot"><span class="expnote">Follow the pink destination marker while driving.</span><button class="expbtn primary" id="expResume">BACK TO DRIVING</button></div></div></section>');
function open(){var s=API.getState();if(s.mode==='play')s.mode='expansion';$('expPanel').classList.add('open');render()}
$('expLaunch').addEventListener('click',open);$('expClose').addEventListener('click',close);$('expResume').addEventListener('click',close);
$('expTabs').addEventListener('click',function(e){var b=e.target.closest('[data-tab]');if(!b)return;tab=b.dataset.tab;render()});
$('expContent').addEventListener('click',function(e){
 var b=e.target.closest('[data-action]');if(!b||b.disabled)return;var a=b.dataset.action.split(':'),kind=a[0],id=a[1],s=API.getState();
 if(kind==='story'&&Number(id)===storyStep)start('story',{name:chapters[id].name,pts:chapters[id].pts,doors:chapters[id].doors||[],pay:chapters[id].pay},Number(id));
 if(kind==='race'){var r=races.find(function(x){return x.id===id});if(r)start('race',r,0)}
 if(kind==='weather')weatherSet(id);
 if(kind==='home'){var p=properties.find(function(x){return x.id===id});if(!p)return;if(!homes[id]){if(cash()<p.price)return;s.cash-=p.price;homes[id]=1;API.save();notify(p.name+' purchased.','good')}else{API.travel(p.x*P,p.y*P);notify('Travelled to '+p.name,'good')}save();render()}
 if(kind==='car'){var C=API.getCars(),G=API.getGarage(),c=C[id];if(!c||G.cars[id])return;if(cash()<c.price)return;s.cash-=c.price;G.cars[id]=1;API.save();notify(c.name+' added to your garage.','good');render()}
});
render();
})();
+finished.pay,'good');storyStep=Math.max(storyStep,finished.index+1);if(storyStep===5)ach.story=1;event=null;API.save();save();render()}else{API.getState().way=event.pts[event.i];notify('Next stop: '+storyDoors[event.doors[event.i]].name,'good')}}
document.addEventListener('keydown',function(e){if(e.key.toLowerCase()==='e'&&!e.repeat){if(inside)exitStoryBuilding();else enterStoryBuilding()}});
$('scInsideContinue').addEventListener('click',continueStoryBuilding);$('scInsideExit').addEventListener('click',exitStoryBuilding);
stage.insertAdjacentHTML('beforeend','<button id="expLaunch">COAST EXPANSION</button><section id="expPanel"><div class="expcard"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><small>ULTIMATE OPEN WORLD EDITION</small><h2>Coast Life</h2></div><button class="expbtn" id="expClose">CLOSE ✕</button></div><p class="expnote">Story campaign, street events, homes, car collection and world settings. Your original save remains intact.</p><div class="expfoot"><span id="expCash"></span><span id="expStory"></span><span id="expDist"></span></div><nav id="expTabs"><button data-tab="story" class="active">Story</button><button data-tab="races">Street events</button><button data-tab="homes">Properties</button><button data-tab="cars">Cars</button><button data-tab="world">Weather</button><button data-tab="records">Records</button></nav><div id="expContent"></div><div class="expfoot"><span class="expnote">Follow the pink destination marker while driving.</span><button class="expbtn primary" id="expResume">BACK TO DRIVING</button></div></div></section>');
function open(){var s=API.getState();if(s.mode==='play')s.mode='expansion';$('expPanel').classList.add('open');render()}
$('expLaunch').addEventListener('click',open);$('expClose').addEventListener('click',close);$('expResume').addEventListener('click',close);
$('expTabs').addEventListener('click',function(e){var b=e.target.closest('[data-tab]');if(!b)return;tab=b.dataset.tab;render()});
$('expContent').addEventListener('click',function(e){
 var b=e.target.closest('[data-action]');if(!b||b.disabled)return;var a=b.dataset.action.split(':'),kind=a[0],id=a[1],s=API.getState();
 if(kind==='story'&&Number(id)===storyStep)start('story',{name:chapters[id].name,pts:chapters[id].pts,doors:chapters[id].doors||[],pay:chapters[id].pay},Number(id));
 if(kind==='race'){var r=races.find(function(x){return x.id===id});if(r)start('race',r,0)}
 if(kind==='weather')weatherSet(id);
 if(kind==='home'){var p=properties.find(function(x){return x.id===id});if(!p)return;if(!homes[id]){if(cash()<p.price)return;s.cash-=p.price;homes[id]=1;API.save();notify(p.name+' purchased.','good')}else{API.travel(p.x*P,p.y*P);notify('Travelled to '+p.name,'good')}save();render()}
 if(kind==='car'){var C=API.getCars(),G=API.getGarage(),c=C[id];if(!c||G.cars[id])return;if(cash()<c.price)return;s.cash-=c.price;G.cars[id]=1;API.save();notify(c.name+' added to your garage.','good');render()}
});
render();
})();
