// One viewport budget for the whole page. Only a co-visible source/output pair shares it.
window.ViewportPlayer=(()=>{
  const items=new Map(),near=new Set(),inFlight=new WeakSet(),releaseTimers=new WeakMap();
  let active=new Set(),pinned=null,timer=0,frame=0;
  const observer=new IntersectionObserver(entries=>{
    for(const e of entries){
      const v=e.target;clearTimeout(releaseTimers.get(v));
      if(e.isIntersecting)near.add(v);
      else{
        near.delete(v);
        if(v.hasAttribute('src'))releaseTimers.set(v,setTimeout(()=>{
          if(near.has(v)||active.has(v)||!v.paused||!v.hasAttribute('src'))return;
          const item=items.get(v);
          if(item.kind==='solo')item.resume={url:v.getAttribute('src'),time:v.currentTime};
          v.removeAttribute('src');v.load();
        },2200));
      }
    }
    scrollChanged();
  },{threshold:[0,.4,.6,1]});
  function select(){
    if(document.hidden)return [];
    const candidates=[];
    for(const v of near){
      const r=v.getBoundingClientRect();
      if(!r.width||!r.height)continue;
      const h=Math.min(r.bottom,innerHeight)-Math.max(r.top,0);
      if(h<.45*Math.min(r.height,innerHeight))continue;
      candidates.push({v,d:Math.abs(Math.min(Math.max(innerHeight/2,r.top),r.bottom)-innerHeight/2)+.01*Math.abs((r.top+r.bottom-innerHeight)/2)});
    }
    candidates.sort((a,b)=>a.d-b.d);
    if(!candidates.some(c=>c.v===pinned))pinned=null;
    const first=pinned||candidates[0]?.v;if(!first)return [];
    const kind=items.get(first).kind;
    if(kind==='solo')return [first];
    const other=candidates.find(c=>items.get(c.v).kind===(kind==='input'?'output':'input'));
    return other?[first,other.v]:[first];
  }
  function stop(v){
    if(!v.paused)v.pause();
  }
  function run(start){
    const next=new Set(select().filter(v=>start||active.has(v)));
    const changed=next.size!==active.size||[...next].some(v=>!active.has(v));
    const prev=active;active=next;
    for(const v of prev)if(!next.has(v))stop(v);
    if(changed)document.dispatchEvent(new CustomEvent('viewport-media',{detail:[...next]}));
    for(const v of next){
      const i=items.get(v);
      if(!i.allowed()){stop(v);continue;}
      if(!start)continue;
      i.attach();
      if(v.paused&&!inFlight.has(v)){
        inFlight.add(v);v.play().catch(()=>{}).finally(()=>inFlight.delete(v));
      }
    }
  }
  function scrollChanged(){
    // Pause on exit immediately; only start a new download once scrolling settles.
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;run(false);});
    clearTimeout(timer);timer=setTimeout(()=>run(true),150);
  }
  addEventListener('scroll',scrollChanged,{passive:true,capture:true});
  addEventListener('resize',scrollChanged,{passive:true});
  document.addEventListener('visibilitychange',()=>{clearTimeout(timer);run(true);});
  addEventListener('pagehide',()=>{for(const v of active)stop(v);active.clear();});
  addEventListener('pageshow',scrollChanged);
  return {
    register(v,kind,attach,allowed){
      const item={kind,attach,allowed};items.set(v,item);observer.observe(v);
      v.addEventListener('loadedmetadata',()=>{
        const saved=item.resume;item.resume=null;
        if(saved&&saved.url===v.getAttribute('src')&&saved.time>0)v.currentTime=Math.min(saved.time,v.duration);
      });
      v.addEventListener('play',()=>{if(!active.has(v)||document.hidden)stop(v);});
    },
    active:v=>active.has(v),
    focus(v){pinned=v;near.add(v);run(true);},
    refresh:()=>run(true),
    scrollChanged
  };
})();
