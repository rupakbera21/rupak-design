import tracks from "./playlist.js";
import "./sound.css";
let track=tracks[0];
const prompt = document.createElement("button");
prompt.className = "sound-invite";
prompt.textContent = "♪  Tap to play";
prompt.setAttribute("aria-label", "Play background music");
const dock = document.createElement("div");
dock.className = "sound-dock";
dock.hidden = true;
dock.setAttribute("role","group");
dock.setAttribute("aria-label","Music player");
dock.innerHTML = `<button type="button" class="sound-toggle" aria-label="Play music">
  <svg viewBox="0 0 44 44" aria-hidden="true">
    <circle class="orbit" cx="22" cy="22" r="20" />
    <circle class="elapsed" cx="22" cy="22" r="20" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100"/>
    <path class="play-mark" d="M17 15.8Q17 13.6 19 14.7L30 21Q31.7 22 30 23L19 29.3Q17 30.4 17 28.2Z"/>
    <g class="pause-mark"><rect x="16" y="15" width="4.4" height="14" rx="2.2"/><rect x="23.6" y="15" width="4.4" height="14" rx="2.2"/></g>
  </svg>
</button>
<svg class="sound-spectrum" viewBox="0 0 44 22" aria-hidden="true"></svg>
<button type="button" class="sound-info" aria-label="Music credits" aria-expanded="false" aria-controls="track-credits">
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11.5V16"/><circle cx="12" cy="8" r="1.15" fill="currentColor" stroke="none"/></svg>
</button>
<div id="track-credits" class="song-card" hidden></div><span role="status"></span>`;
document.body.append(prompt);
document.querySelector("header").insertBefore(dock,document.querySelector("header time"));
const [toggle,info] = dock.querySelectorAll("button");
const card = dock.querySelector(".song-card");
const status = dock.querySelector("[role=status]");
function credits(box) {
  const name = document.createElement("strong"), by = document.createElement("span"), link = document.createElement("a");
  name.textContent = track.title;
  by.textContent = track.credit;
  link.textContent = track.label + " " + track.link;
  link.href = track.link;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  box.append(name, by, link);
}
credits(card);
export function soundtrack(el) {
  if(el.matches(".contacts")){
    const box = document.createElement("div");
    box.className = "song-notes";
    const copy = document.createElement("span");
    copy.textContent = "Copyright © 2026 by Rupak Bera.";
    box.append(copy);
    el.append(box);
  }
  tone(el);
}
const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
function follow(e) {
  if(e.pointerType !== "mouse" || reduced || prompt.matches(":focus-visible")) return;
  prompt.style.left = Math.max(8,Math.min(innerWidth-132,e.clientX+17))+"px";
  prompt.style.top = Math.max(8,Math.min(innerHeight-48,e.clientY+19))+"px";
}
addEventListener("pointermove", follow);
let ctx, volume, analyser, filter, echo, enabled=false, wantsPlay=false, frame;
const spectrum = dock.querySelector(".sound-spectrum");
const bars = Array.from({length:11},(_,i)=>{
  const line=document.createElementNS("http://www.w3.org/2000/svg","line");
  line.setAttribute("x1",2+i*4);
  line.setAttribute("x2",2+i*4);
  spectrum.append(line);
  return line;
});
const bins = new Uint8Array(1024);
const ring = toggle.querySelector(".elapsed");
// Schedule both envelopes on the audio clock. Suspending the context
// freezes the overlap along with playback, even when the page is hidden.
const fadeIn=Float32Array.from({length:257},(_,i)=>Math.sin(i*Math.PI/512));
const fadeOut=fadeIn.slice().reverse();
let input, current, upcoming, preparing=false, preloadTimer, pauseTimer;
function progress(){
  if(!current) return;
  const t=ctx.currentTime;
  const item=upcoming && t>=upcoming.mid ? upcoming : current;
  if(track!==tracks[item.index]){
    track=tracks[item.index];
    card.replaceChildren();
    credits(card);
  }
  const fraction=Math.max(0,Math.min(1,(t-item.start)/(item.end-item.start)));
  ring.setAttribute("stroke-dashoffset",100*(1-fraction));
}
function schedule(buffer,index,previous){
  const now=ctx.currentTime+.04;
  const span=Math.min(buffer.duration/4,previous ? Math.max(0,Math.min(
    tracks[previous.index].overlap,previous.end-now,(previous.end-previous.start)/4)) : 0);
  const start=span>0 ? previous.end-span : now;
  const node=ctx.createBufferSource(),gain=ctx.createGain();
  node.buffer=buffer;
  const trim=ctx.createGain();
  trim.gain.value=10**(tracks[index].db/20);
  node.connect(gain).connect(trim).connect(input);
  const offset=tracks[index].offset||0;
  const duration=buffer.duration-offset-tracks[index].tail;
  gain.gain.setValueCurveAtTime(fadeIn,start,span||.65);
  if(span>0)previous.gain.gain.setValueCurveAtTime(fadeOut,start,span);
  const item={index,start,end:start+duration,mid:start+span/2,gain};
  node.onended=()=>{
    node.disconnect();gain.disconnect();trim.disconnect();
    if(current!==item)return;
    current=upcoming;upcoming=null;
    progress();
    if(current)plan();
  };
  node.start(start,offset,duration);
  if(previous)upcoming=item;
  else {current=item;plan()}
  progress();
}
function plan(){
  clearTimeout(preloadTimer);preloadTimer=null;
  if(!current||upcoming||preparing||!wantsPlay)return;
  const delay=current.end-ctx.currentTime-55;
  if(delay>0)preloadTimer=setTimeout(()=>{preloadTimer=null;plan()},delay*1000+50);
  else prepare((current.index+1)%tracks.length);
}
async function prepare(index){
  if(preparing)return;
  preparing=true;
  try{
    for(let tries=0;tries<tracks.length;tries++){
      const next=(index+tries)%tracks.length;
      try{
        const response=await fetch(tracks[next].src,{signal:AbortSignal.timeout?.(30000)});
        if(!response.ok)throw Error("Track unavailable");
        const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
        if(buffer.duration<2)throw Error("Empty recording");
        schedule(buffer,next,current);
        status.textContent="";
        return;
      }catch(err){console.warn("Unable to load",tracks[next].title,err)}
    }
    if(current)preloadTimer=setTimeout(()=>prepare(index),10000);
    else {wantsPlay=false;sync();status.textContent="Music unavailable. Press play to retry."}
  }finally{preparing=false;if(current&&!upcoming&&!preloadTimer)plan()}
}

setInterval(()=>{if(wantsPlay)progress()},180);
// Analyse the dry signal so quiet sections keep the same visual detail.
const bands = [6900,2650,890,285,110,58,165,475,1550,4200,9800];
const envelope = new Float32Array(bands.length);
let previousTime=0, bassAverage=0;
function draw() {
  const now=performance.now();
  const dt=Math.min(100,Math.max(1,now-previousTime));
  previousTime=now;
  if(analyser) analyser.getByteFrequencyData(bins);
  const scale=analyser ? analyser.fftSize/ctx.sampleRate : 0;
  function band(low,high){
    let peak=0;
    for(let k=Math.max(1,Math.round(low*scale)); k<=Math.min(bins.length-1,Math.round(high*scale));k++)
      peak=Math.max(peak,bins[k]);
    return peak/255;
  }
  const bass=band(35,145);
  bassAverage+=(bass-bassAverage)*(1-Math.exp(-dt/190));
  const attack=Math.min(1,Math.max(0,(bass-bassAverage)*4));
  bands.forEach((hz,i)=>{
    const energy=band(hz*.72,hz*1.35);
    const center=1-Math.abs(5-i)/6;
    const next=!wantsPlay?0:reduced||!analyser?center*5:
      Math.min(9.6,Math.pow(energy,1.32)*(7+center*4)+attack*center*6);
    const value=!wantsPlay||reduced?next:Math.max(next,envelope[i]*Math.exp(-dt/95));
    envelope[i]=value;
    const half=Math.max(.05,value);
    bars[i].setAttribute("y1",(11-half).toFixed(2));
    bars[i].setAttribute("y2",(11+half).toFixed(2));
  });
  if(wantsPlay && !reduced) frame=requestAnimationFrame(draw);
}
// Only process the selected recording. A quiet, filtered early reflection
// changes with each room and the live energy of the current track.
let target = .18;
function tone(el) {
  if (!el) return;
  target = el.matches(".contacts") ? .085 : el.matches(".about,.detail") ? .12 :
    el.matches(".works") ? .155 : .18;
  if (wantsPlay) level();
  if(!ctx || !filter || !el) return;
  const t=ctx.currentTime;
  filter.frequency.setTargetAtTime(el.matches(".about")?1800:el.matches(".contacts")?1050:el.matches(".works,.detail")?4700:3100,t,.32);
  echo.gain.setTargetAtTime(el.matches(".contacts") ? .018:.045,t,.28);
}
function connect(){
  if(ctx) return;
  ctx=new AudioContext();
  volume=ctx.createGain(); volume.gain.value=0;
  analyser=ctx.createAnalyser(); analyser.fftSize=2048;
  analyser.smoothingTimeConstant=.18;
  analyser.minDecibels=-85;
  analyser.maxDecibels=-8;
  filter=ctx.createBiquadFilter(); filter.type="lowpass";
  const delay=ctx.createDelay(); delay.delayTime.value=.093;
  echo=ctx.createGain(); echo.gain.value=.025;
  input=ctx.createGain();
  // Gently reduce louder passages before applying the section's gain.
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.knee.value = 12;
  compressor.ratio.value = 2;
  compressor.attack.value = .035;
  compressor.release.value = .55;
  input.connect(analyser).connect(compressor).connect(volume).connect(ctx.destination);
  input.connect(filter).connect(delay).connect(echo).connect(compressor);
  tone(document.querySelector("main > section:last-child"));
}
let levelTimer;
function level(slow=false) {
  if(volume) {
    const now=ctx.currentTime;
    volume.gain.cancelScheduledValues(now);
    volume.gain.setTargetAtTime(target,now,slow ? .52 : .36);
  }

  clearTimeout(levelTimer);
  levelTimer=setTimeout(()=>{
    const gain=volume.gain.value;
    dock.setAttribute("aria-description","Automatic music level "+Math.round(gain*1000)/10+"%");
  }, slow?3200:2300);
}
function sync(){
  toggle.classList.toggle("playing",wantsPlay);
  toggle.setAttribute("aria-label",wantsPlay?"Pause music":"Play music");
  cancelAnimationFrame(frame); draw();
}
let attempt=0;
async function play(){
  const id=++attempt;
  clearTimeout(pauseTimer);
  status.textContent="";
  wantsPlay=true;
  try {
    connect();
    await ctx.resume();
    if(id!==attempt)return;
    level(true);sync();
    if(!current)prepare(0);
    else plan();
  } catch {
    if(id!==attempt)return;
    wantsPlay=false;sync();
    status.textContent="Playback blocked or unavailable. Press play to retry.";
  }
}
function unlock(e){
  if(enabled || (e.type==="keydown" && !["Enter"," "].includes(e.key)))return;
  if(e.type==="keydown" && e.target.closest("button,a,input,textarea,select,[contenteditable]"))return;
  enabled=true;
  removeEventListener("pointermove",follow);
  const focused=prompt.matches(":focus-visible");
  prompt.remove();dock.hidden=false;
  if(focused)toggle.focus({preventScroll:true});
  play();
}
addEventListener("click",unlock,true);
addEventListener("keydown",unlock,true);
toggle.onclick=()=>{
  if(!wantsPlay)return play();
  attempt++;wantsPlay=false;sync();
  clearTimeout(preloadTimer);preloadTimer=null;
  volume.gain.cancelScheduledValues(ctx.currentTime);
  volume.gain.setTargetAtTime(0,ctx.currentTime,.022);
  pauseTimer=setTimeout(()=>{if(!wantsPlay)ctx.suspend()},130);
};
function show(open){card.hidden=!open;info.setAttribute("aria-expanded",String(open))}
info.onclick=()=>show(card.hidden);
addEventListener("pointerdown",e=>{if(!dock.contains(e.target))show(false)});
addEventListener("keydown",e=>{if(e.key==="Escape"&&!card.hidden){show(false);info.focus();e.stopImmediatePropagation()}},true);
addEventListener("click",e=>{
  if(!wantsPlay||!echo||!e.target.closest("button,a")||dock.contains(e.target))return;
  const t=ctx.currentTime, amount=.04+.06*(1-bins[24]/255);
  echo.gain.cancelScheduledValues(t);
  echo.gain.setTargetAtTime(amount,t,.018);
  echo.gain.setTargetAtTime(document.querySelector("main > .contacts:last-child") ? .018:.045,t+.09,.11);
});
sync();
