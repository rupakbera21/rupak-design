(() => {
  // One local clock for the portfolio sky and both documents' scrollbars.
  function daylight() {
    const hour = new Date().getHours();
    const theme =
      hour < 6 || hour >= 21
        ? "moon"
        : hour < 11
          ? "morning"
          : hour < 17
            ? "day"
            : "dusk";
    const root = document.documentElement;
    if (root.dataset.light !== theme) root.dataset.light = theme;
    const sky = document.getElementById("sky");
    if (sky && sky.dataset.light !== theme) sky.dataset.light = theme;
  }
  daylight();
  setInterval(daylight, 60000);
  addEventListener("pageshow", daylight);
  document.addEventListener("visibilitychange", daylight);

  const key = 'rub:studio-entry';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = 'cubic-bezier(.22,.78,.16,1)';
  const glide = 'cubic-bezier(.56,0,.18,1)';
  const center = 'translate(-50%,-50%)';
  const from = (x,y,s) => center+' translate('+x+'px,'+y+'px) scale('+s+')';

  // The two documents share an identical frame while the browser navigates.
  function veil() {
    const layer = document.createElement('div');
    layer.className = 'studio-veil';
    layer.setAttribute('aria-hidden','true');
    layer.innerHTML = '<div class="studio-pearl"><span>ru.b</span></div>';
    document.body.append(layer);
    return layer;
  }
  if (location.pathname==='/studio' || location.pathname.startsWith('/studio/')) {
    let started;
    try {
      started = Number(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
    } catch {return}
    if (!started || Date.now()-started>30000 || reduced.matches) return;
    const layer = veil();
    const pearl = layer.firstChild;
    const clear = () => layer.remove();
    const guard = setTimeout(clear,3500);
    addEventListener('pagehide',clear,{once:true});
    addEventListener('DOMContentLoaded',()=>{
      const orbit = document.querySelector('.orbit');
      const login = document.querySelector('#login');
      if (!orbit || !login || !layer.isConnected) return clear();
      const r = orbit.getBoundingClientRect();
      const x = r.left+r.width/2-innerWidth/2;
      const y = r.top+r.height/2-innerHeight/2;
      const scale = (orbit.offsetWidth-2)*.74/pearl.offsetWidth;
      // Keep both spheres aligned throughout the crossfade, preserving orbit rotation.
      if (scale>0) orbit.animate([
        {translate:(-x)+'px '+(-y)+'px',scale:String(1/scale)},
        {translate:'0px 0px',scale:'1'}
      ],{duration:690,easing:glide});
      pearl.animate([{transform:center},{transform:from(x,y,scale)}],
        {duration:690,easing:glide,fill:'forwards'});
      pearl.firstChild.animate([{opacity:1},{opacity:0}],
        {duration:320,delay:75,fill:'forwards'});
      for(const [i,icon] of [...orbit.children].entries()){
        icon.animate([{opacity:0,transform:'scale(.45) rotate(-26deg)'},{opacity:1,transform:'none'}],
          {delay:410+i*52,duration:550,easing:ease,fill:'backwards'});
      }
      login.animate([{opacity:0,transform:'translateY(30px) scale(.97)'},{opacity:1,transform:'none'}],
        {delay:345,duration:640,easing:ease,fill:'backwards'});
      layer.animate([{opacity:1},{opacity:0}],{delay:290,duration:470,easing:'ease-in-out',fill:'forwards'})
        .finished.then(()=>{clearTimeout(guard);clear()});
    },{once:true});
    return;
  }
  const logo = document.querySelector('nav a.logo');
  if (!logo) return;
  const presses = [];
  let layer, timer, opening = false;
  function reset(){
    clearTimeout(timer);
    layer?.remove();
    opening=false;
    presses.length=0;
  }
  addEventListener('pageshow',reset);
  document.addEventListener('pointerdown', e=>{
    if(!logo.contains(e.target)) presses.length=0;
  });
  logo.addEventListener('click',async e=>{
    if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    if(opening){e.preventDefault();return}
    const now=performance.now();
    while(presses.length && now-presses[0]>3000)presses.shift();
    presses.push(now);
    if(presses.length<5)return;
    e.preventDefault();
    opening=true;
    if(reduced.matches || !logo.animate){location.assign('/studio/');return}
    const r=logo.getBoundingClientRect();
    const x=r.left+r.width/2, y=r.top+r.height/2;
    layer=veil();
    const pearl=layer.firstChild;
    timer=setTimeout(reset,12000);
    try {
      // Let the desktop recede as the logo opens into the studio's glass orb.
      const sky=document.querySelector('#sky');
      sky.animate([{transform:'none'},{transform:'scale(.963)'}],
        {duration:650,easing:ease});
      layer.animate([{opacity:0},{opacity:1}],{duration:480,easing:'ease-in-out'});
      pearl.animate([
        {transform:from(x-innerWidth/2,y-innerHeight/2,.12)+' rotate(5deg)'},
        {transform:center+' rotate(0deg)'}],
        {duration:720,easing:glide});
      await pearl.firstChild.animate([{opacity:0},{opacity:1}],{delay:210,duration:380,fill:'backwards'}).finished;
      await Promise.all(pearl.getAnimations().map(a=>a.finished));
      sessionStorage.setItem(key,String(Date.now()));
    } catch { /* Navigation also works if session storage is unavailable. */ }
    location.assign('/studio/');
  });
})();
