"use strict";
const $=s=>document.querySelector(s),archive=window.RECAM_MULTI;
archive.order=window.RECAM_CURATED.order;
let scene=archive.order[0],heroScene=archive.order[0],media=archive.scenes[scene].videos;
archive.scenes.open_04.label='Street';
const text=(tag,value)=>{const el=document.createElement(tag);el.textContent=value;return el;};
const cameras={0:'Front wide',1:'Front telephoto',2:'Right back',3:'Left front',4:'Right front',5:'Left back',6:'Rear'};
const opts=(items)=>items.map(([key,label])=>({key,label}));
const cases={
  shift5:{label:'±5 m',kind:'shift',title:'Fixed lateral translation · 5 m',description:'The same motion and heading, translated left or right throughout the clip. This is not a lane-change trajectory.',variants:opts([['shift5_left','Left 5 m'],['shift5_right','Right 5 m'],['shift5_compare','Warp / WAN · both sides']])},
  shift10:{label:'±10 m',kind:'shift',title:'Fixed lateral translation · 10 m',description:'A large lateral request probes newly exposed surfaces and geometric support. Render and WAN are retained for comparison.',variants:opts([['shift10_left','Left 10 m'],['shift10_right','Right 10 m'],['shift10_compare','Warp / WAN · both sides']])},
  yaw:{label:'Yaw',kind:'yaw',title:'Change heading without moving the camera center',description:'The heading ring marks orientation choices at the same moving camera center. It is not a circular camera-position path.',variants:opts([['yaw_left45','Left 45°'],['yaw_front','Forward 0°'],['yaw_right45','Right 45°'],['yaw_left90','Left 90°'],['yaw_right90','Right 90°'],['yaw_left135','Left 135°'],['yaw_rear','Back 180°'],['yaw_right135','Right 135°']])},
  elevation:{label:'Elevation',kind:'elevation',title:'Raise the camera, retain the forward view',description:'Static height offsets preserve the source heading and its frame-by-frame motion.',variants:opts([['elevation_0','Original height'],['elevation_1','+1.5 m'],['elevation_2','+2.5 m'],['elevation_3','+4 m']])},
  drone:{label:'Drone',kind:'drone',title:'Rise 8 m, move back and look down',description:'By the midpoint: +8 m height, 2.5 m back and a 55° downward view. The vehicle continues along its original path; this is a virtual drone camera, not drone flight prediction.',variants:opts([['drone_8m_lookdown','Refined video'],['drone_8m_lookdown_compare','Warp / WAN']])},
  lane:{label:'Lane return',kind:'lane',title:'Leave the lane and return within the clip',description:'A smooth 3.5 m left offset returns to zero by offset102. The profile also includes a 2 m forward offset and a small heading nudge.',variants:opts([['lane_change_return','Refined video'],['lane_change_return_compare','Warp / WAN']])},
  sweep:{label:'Head sweep',kind:'sweep',title:'Look left, then right, then forward',description:'A smooth ±60° scene-up yaw sweep changes camera orientation while retaining the original camera-center trajectory.',variants:opts([['head_sweep','Refined video'],['head_sweep_compare','Warp / WAN']])},
  spin:{label:'360° spin',kind:'spin',title:'Move forward while the camera turns a full circle',description:'The optical axis rotates 0–360° about scene-up. The center follows the source trajectory: this is neither an orbit nor a vehicle driving a circle.',variants:opts([['yaw_0_to_360','Refined video'],['yaw_0_to_360_compare','Warp / WAN']])},
  turn:{label:'180° turn',kind:'turn',title:'A forward-moving camera turns to face backward',description:'The camera reaches 180° by the midpoint and holds. The delivered uturn_180 file changes heading, not the ego driving path.',variants:opts([['uturn_180','Refined video'],['uturn_180_compare','Warp / WAN']])},
  drift:{label:'Rig drift',kind:'drift',title:'The rig turns left; its origin keeps moving forward',description:'All six cameras rotate with the rigid vehicle, including their mounting offsets. Rig yaw changes from 0° to 90° left at frame offsets 20–40, then holds. Cam1 is excluded.',variants:opts([['drift_grid','Six cameras · spatial layout'],...([0,3,4,5,6,2].map(k=>['drift'+k,`cam${k} · ${cameras[k]}`]))])},
  truck:{label:'Truck rig',kind:'truck',title:'Reuse the scene through a virtual truck rig',description:'Mean-overlap alignment with native mounting heights. Six pinhole cameras, no rear/fisheye. These views have no real target-truck GT in this car scene.',variants:opts([['truck_grid','Six pinhole views'],['truck_border','Six views · simulated black borders'],...([0,1,3,4,5,2].map(k=>['truck'+k,`Truck · ${cameras[k]}`]))])}
};
const heroVideo=$('#hero-video');
const heroOrder=archive.order;
function tabs(container,items,fn,attr){for(const [key,label] of items){const b=text('button',label);b.type='button';b.dataset[attr]=key;b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>fn(key));$(container).append(b);}}
function pressed(attr,key){document.querySelectorAll(`[data-${attr}]`).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[attr]===String(key))));}
function load(video,key,time=0){const m=media[key];video.pause();video.poster=m.poster;video.src=m.video;
  video.style.aspectRatio=m.width&&m.height?`${m.width}/${m.height}`:(key==='drift_grid'?'2.72':'1.76');
  video.onloadedmetadata=()=>{video.style.aspectRatio=`${video.videoWidth}/${video.videoHeight}`;if(time>0)video.currentTime=Math.min(time,12);};video.load();}
const groups={
  car:{label:'Car cameras',title:'One observed drive. Six recovered cameras.',description:'One cam0 video supplies appearance. Calibrated target cameras recover the surrounding views, including front telephoto and rear.',items:[['rig','car_grid','Calibrated car cameras']],mosaic:true},
  yaw:{label:'Free headings',title:'Beyond the installed cameras.',description:'Seven virtual headings share the original moving center. Front telephoto retains its own calibration; the central image is the observed cam0 video.',items:[['yaw','yaw_grid','Virtual headings + telephoto + input']],mosaic:true},
  truck:{label:'Truck cameras',title:'Six cameras on a different vehicle.',description:cases.truck.description,items:[['truck','truck_grid','Virtual truck cameras']],mosaic:true},
  drift:{label:'Rig drift',title:'The rig turns left. Forward motion continues.',description:cases.drift.description,items:[['drift','drift_grid','Six cameras on the rotating rig']],mosaic:true},
  height:{label:'Elevation',title:'Above the road, at four heights.',description:cases.elevation.description,items:cases.elevation.variants.map(v=>['elevation',v.key,v.label])},
  translation:{label:'Translation',title:'The camera can leave the vehicle.',description:'Fixed lateral offsets, with unchanged forward motion and heading.',items:[['shift5','shift2p5_left','Left 2.5 m'],['shift5','shift2p5_right','Right 2.5 m'],['shift5','shift5_left','Left 5 m'],['shift5','shift5_right','Right 5 m']]},
  fancy:{label:'Complex trajectories',title:'A camera does not have to stay still.',description:'Height, heading and lateral offset evolve over the same observed drive.',items:[['drone','drone_8m_lookdown','Drone · rise 8 m + look down'],['lane','lane_change_return','Lane change + return'],['sweep','head_sweep','Look left + right · ±60°'],['drift','drift0','Front camera · leftward rig drift'],['turn','uturn_180','Turn to face backward · 180°'],['spin','yaw_0_to_360','Continuous camera turn · 360°']]}
};
const gallery=[],reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const master=$('#input-video'),scrub=$('#scene-time'),playButton=$('#scene-play');
let wantPlay=!reducedMotion,sourceVisible=false,active=new Set();
function transport(){
  const t=Math.min(12,Math.max(0,master.currentTime||0));
  scrub.value=String(t);
  $('#scene-clock').value=t.toFixed(1)+' / 12.0 s';
  scrub.setAttribute('aria-valuetext',t.toFixed(1)+' seconds');
  playButton.dataset.playing=String(wantPlay);
  const label=wantPlay?'Pause linked videos':'Play linked videos';
  playButton.setAttribute('aria-label',label);playButton.title=label;
}
function align(v,hard=false){
  if(master.readyState<1||v.readyState<1||v.seeking)return;
  const t=Math.min(master.currentTime,Math.max(0,v.duration-.015));
  if(Number.isFinite(t)&&Math.abs(v.currentTime-t)>(hard?.025:.105))v.currentTime=t;
}
function sync(hard=false){
  for(const i of active)align(i.video,hard);
  transport();
}
function toggle(){wantPlay=!wantPlay;updatePlayback();}
playButton.onclick=toggle;master.onclick=toggle;
scrub.addEventListener('input',()=>{if(master.readyState>=1){master.currentTime=Number(scrub.value);sync(true);}});
for(const ev of ['timeupdate','seeked','loadedmetadata'])master.addEventListener(ev,()=>sync(ev!=='timeupdate'));
master.addEventListener('waiting',()=>{for(const i of active)i.video.pause();});
master.addEventListener('playing',()=>updatePlayback());
function drawClip(item){const time=item.video.readyState>=2?item.video.currentTime:0;
  if(item.mosaic){for(const mini of item.minis){const kind=mini.key.startsWith('yaw_')?'yaw':mini.key.startsWith('truck')?'truck':mini.key.startsWith('drift')?'drift':'rig';
    RecamSketch.drawMini(mini.canvas,kind,time,{...media[mini.key],input:mini.key==='source'});
  }}else item.readout.textContent=RecamSketch.draw(item.canvas,cases[item.family]?.kind||item.family,time,{...media[item.key],...(item.key.startsWith('shift2p5_')?{lateral:item.key.endsWith('left')?2.5:-2.5}:{}),all:false});
  if(item.source&&item.source.readyState>=2&&Math.abs(item.source.currentTime-time)>.15)item.source.currentTime=time;
}
function ensureClip(item){if(item.loaded||!media[item.key])return;item.loaded=true;load(item.video,item.key);}
function pauseClip(item){item.video.pause();}
function updatePlayback(){
  const eligible=gallery.filter(i=>i.visible&&!i.section.hidden&&media[i.key]);
  eligible.sort((a,b)=>Math.abs(a.video.getBoundingClientRect().top-innerHeight/2)-Math.abs(b.video.getBoundingClientRect().top-innerHeight/2));
  if(!eligible.length&&sourceVisible){const first=gallery.find(i=>!i.section.hidden&&media[i.key]);if(first)eligible.push(first);}
  const next=new Set(eligible.slice(0,2)),previous=active;active=next;
  const running=wantPlay&&!document.hidden&&(sourceVisible||active.size>0);
  if(running){if(master.paused&&master.getAttribute('src'))master.play().catch(()=>{});}else master.pause();
  for(const item of gallery){
    if(active.has(item)){
      ensureClip(item);align(item.video,!previous.has(item)||!running);
      if(running&&!master.paused&&master.readyState>=3){if(item.video.paused)item.video.play().catch(()=>{});}
      else pauseClip(item);
    }else pauseClip(item);
  }
  transport();
}
setInterval(()=>{if(!document.hidden&&wantPlay&&!master.paused&&active.size)sync();},130);
const nearObserver=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){ensureClip(gallery.find(i=>i.video===e.target));nearObserver.unobserve(e.target);}},{rootMargin:'250px'});
const playObserver=new IntersectionObserver(entries=>{for(const e of entries){const item=gallery.find(i=>i.video===e.target);item.visible=e.isIntersecting&&e.intersectionRatio>.35;}updatePlayback();},{threshold:[0,.35,.7]});
function buildGallery(){
  for(const [group,g] of Object.entries(groups)){
    const section=document.createElement('section');section.className='camera-family';section.dataset.group=group;
    const head=document.createElement('div');head.className='family-head';head.append(text('h3',g.title),text('p',g.description));section.append(head);
    const grid=document.createElement('div');grid.className='clip-grid';section.append(grid);
    for(const [family,key,label] of g.items){
      const card=document.createElement('article');card.className='clip'+(g.mosaic?' mosaic-clip':'');card.dataset.clip=key;card.hidden=!media[key];
      const sketch=document.createElement('aside');sketch.className='clip-sketch';
      const canvas=document.createElement('canvas');canvas.width=320;canvas.height=380;canvas.setAttribute('aria-label',label+' camera request');
      const readout=text('p','');readout.className='clip-readout';sketch.append(canvas,readout);
      const figure=document.createElement('figure');figure.className='clip-result';
      const video=document.createElement('video');video.muted=true;video.loop=true;video.playsInline=true;video.preload='none';video.onclick=toggle;
      video.poster=media[key]?.poster||'';video.style.aspectRatio=media[key]?`${media[key].width}/${media[key].height}`:'704/480';video.setAttribute('aria-label',label+' refined video');
      const caption=document.createElement('figcaption');caption.append(text('h4',label));
      const detail=text('p',family==='drone'?'8 m up · 2.5 m back · down 55° by 6 s':family==='lane'?'Left 3.5 m, then return by 10.2 s':family==='turn'?'Camera heading only; not a U-shaped driving path':family==='spin'?'Center follows the original forward path':g.mosaic?'Synchronized playback · independently refined views':'');caption.append(detail);
      const frame=document.createElement('div');frame.className='video-frame';frame.append(video);
      const pending=text('div','2.5 m result pending');pending.className='clip-pending';pending.hidden=!!media[key];video.hidden=!media[key];frame.append(pending);
      const minis=[];
      if(g.mosaic){grid.classList.add('mosaic-grid');const labels=document.createElement('div');labels.className='cell-labels';labels.style.gridTemplateRows=`repeat(${media[key].rows},1fr)`;
        labels.style.columnGap=`${100*(media[key].gap||0)/media[key].width}%`;labels.style.rowGap=`${100*(media[key].gap||0)/media[key].height}%`;
        media[key].labels.forEach((label,i)=>{const cell=document.createElement('div');cell.className='mosaic-cell';
          const mini=document.createElement('canvas');mini.width=92;mini.height=92;mini.className='mini-sketch';mini.setAttribute('aria-label',label+' camera direction');
          cell.append(mini,text('span',label));labels.append(cell);minis.push({canvas:mini,key:media[key].keys[i]});
        });frame.append(labels);}
      if(!g.mosaic)sketch.prepend(caption);figure.append(frame);if(!g.mosaic)card.append(sketch);card.append(figure);grid.append(card);
      let source=null;
      const item={section,family,key,video,canvas,readout,source,pending,minis,mosaic:!!g.mosaic,loaded:false,visible:false,userPaused:false,managedPause:false};gallery.push(item);
      for(const event of ['seeked','timeupdate','loadeddata','pause'])video.addEventListener(event,()=>{if(item.visible&&!item.section.hidden)drawClip(item);});
      video.addEventListener('loadeddata',()=>{if(active.has(item)){align(video,true);updatePlayback();}});
      video.addEventListener('seeked',()=>{if(active.has(item)&&!wantPlay)align(video,true);});
      nearObserver.observe(video);playObserver.observe(video);drawClip(item);
    }
    if(g.grid){const a=text('a','Open six-camera grid ↗');a.href=media[g.grid].video;a.className='family-link';section.append(a);}
    $('#camera-gallery').append(section);
  }
}
function selectCase(key){pressed('case',key);for(const section of document.querySelectorAll('.camera-family'))section.hidden=key!=='all'&&section.dataset.group!==key;updatePlayback();}
function selectScene(key){
  if(!archive.scenes[key])return;
  scene=key;media=archive.scenes[key].videos;
  pressed('scene',key);$('#scene-name').textContent=archive.scenes[key].label;
  $('#input-scene-name').textContent=archive.scenes[key].label;
  const inputMedia=window.RECAM_INPUT_GT?.[key]||media.source;
  const input=$('#input-video');input.pause();input.src=inputMedia.video;input.poster=inputMedia.poster;input.load();
  $('#scene-count').textContent=`${archive.order.indexOf(key)+1} / ${archive.order.length}`;
  for(const item of gallery){pauseClip(item);item.loaded=false;item.userPaused=false;item.video.removeAttribute('src');item.video.load();
    item.video.hidden=!media[item.key];item.pending.hidden=!!media[item.key];item.video.poster=media[item.key]?.poster||'';
    item.video.closest('.clip').hidden=!media[item.key];
    if(item.source){item.source.src=media.source.video;item.source.poster=media.source.poster;}
    if(item.visible)ensureClip(item);else nearObserver.observe(item.video);drawClip(item);
  }updatePlayback();
}
tabs('#camera-tabs',[['drift',groups.drift.label],...Object.entries(groups).filter(([k])=>k!=='drift').map(([k,c])=>[k,c.label]),['all','All views']],selectCase,'case');
let heroVisible=false,heroPaused=reducedMotion;
function updateHero(){
  if(heroVisible&&!heroPaused&&!document.hidden){
    if(!heroVideo.getAttribute('src'))heroVideo.src=heroVideo.dataset.movie;
    heroVideo.play().catch(()=>{});
  }else heroVideo.pause();
  $('#hero-toggle').textContent=heroPaused?'Play montage':'Pause montage';
}
function heroTier(){return matchMedia('(max-width: 640px) and (orientation: portrait)').matches?'portrait':innerWidth*devicePixelRatio>1950?'uhd':'desktop';}
function updateHeroScene(key=heroScene){heroScene=key;const h=window.RECAM_CURATED.heroes[key][heroTier()];
  if(heroVideo.dataset.movie===h.video)return;
  heroVideo.pause();heroVideo.removeAttribute('src');heroVideo.poster=h.poster;heroVideo.dataset.movie=h.video;heroVideo.load();
  $('#hero-scene').textContent=`${archive.scenes[heroScene].label} · ${heroOrder.indexOf(heroScene)+1} / ${heroOrder.length}`;
  for(const b of document.querySelectorAll('[data-hero-scene]'))b.setAttribute('aria-pressed',String(b.dataset.heroScene===heroScene));updateHero();}
$('#hero-toggle').addEventListener('click',()=>{heroPaused=!heroPaused;updateHero();});
let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>updateHeroScene(),160);},{passive:true});
new IntersectionObserver(es=>{heroVisible=es[0].intersectionRatio>=.45;updateHero();},{threshold:[0,.45]}).observe(heroVideo);
document.addEventListener('visibilitychange',()=>{updatePlayback();updateHero();});
function chooseDrive(key){updateHeroScene(key);if(key!==scene)selectScene(key);}
tabs('#scene-options',archive.order.map(key=>[key,archive.scenes[key].label]),chooseDrive,'scene');
for(const key of heroOrder){const b=document.createElement('button');b.type='button';b.dataset.heroScene=key;b.title=archive.scenes[key].label;b.setAttribute('aria-label',archive.scenes[key].label);b.addEventListener('click',()=>chooseDrive(key));$('#hero-dots').append(b);}
for(const [id,delta] of [['hero-prev',-1],['hero-next',1]])$('#'+id).addEventListener('click',()=>chooseDrive(heroOrder[(heroOrder.indexOf(heroScene)+delta+heroOrder.length)%heroOrder.length]));
heroVideo.addEventListener('ended',()=>{if(heroVisible&&!heroPaused)updateHeroScene(heroOrder[(heroOrder.indexOf(heroScene)+1)%heroOrder.length]);});
new IntersectionObserver(es=>{sourceVisible=es[0].isIntersecting;updatePlayback();},{threshold:0}).observe(master);
buildGallery();selectCase('drift');selectScene(scene);updateHeroScene();
window.RECAM_APP={cases,groups,gallery,selectCase,selectScene};
