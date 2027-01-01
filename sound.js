import track from "./music.json";
import source from "./music-source.js";
import "./sound.css";

const audio = new Audio();
audio.preload = "none";
audio.loop = true;
audio.src = source;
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
<canvas width="204" height="72" aria-hidden="true"></canvas>
<button type="button" class="sound-info" aria-label="Music credits" aria-expanded="false" aria-controls="track-credits">
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11.5V16"/><circle cx="12" cy="8" r="1.15" fill="currentColor" stroke="none"/></svg>
</button>
<div id="track-credits" class="song-card" hidden></div><span role="status"></span>`;
document.body.append(prompt,dock);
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
    credits(box);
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
const bars = dock.querySelector("canvas").getContext("2d");
const bins = new Uint8Array(128);
const ring = toggle.querySelector(".elapsed");
audio.addEventListener("timeupdate", () => {
  if (Number.isFinite(audio.duration) && audio.duration > 0)
    ring.setAttribute("stroke-dashoffset", 100 * (1 - audio.currentTime / audio.duration));
});
const envelope = new Float32Array(17);
const ink = bars.createLinearGradient(0,0,204,0);
ink.addColorStop(0,"#7396ba");
ink.addColorStop(.46,"#224e83");
ink.addColorStop(1,"#779abd");
function draw() {
  bars.clearRect(0,0,204,72);
  bars.strokeStyle = ink;
  bars.lineWidth = 7;
  bars.lineCap = "round";
  if(analyser) analyser.getByteFrequencyData(bins);
  bars.beginPath();
  for(let i=0;i<17;i++){
    const distance = Math.abs(i-8);
    const bin = 1 + distance*distance + (i<8 ? 2 : 0);
    const energy = analyser && !reduced ? bins[bin]/255 : .63;
    const peak = (29 - 2.7*distance) * (.71 + .29*Math.cos(i*2.36));
    const next = audio.paused ? 0 : peak * (.22 + .78*energy);
    envelope[i] = reduced || audio.paused ? next : envelope[i] + (next-envelope[i])*.24;
    const h = Math.max(.1,envelope[i]);
    bars.moveTo(6+12*i,36-h);
    bars.lineTo(6+12*i,36+h);
  }
  bars.stroke();
  if(!audio.paused && !reduced) frame=requestAnimationFrame(draw);
}
// Only process the selected recording. A quiet, filtered early reflection
// changes with each room and the live energy of the current track.
let target = .18;
function tone(el) {
  if (!el) return;
  target = el.matches(".contacts") ? .085 : el.matches(".about,.detail") ? .12 :
    el.matches(".works") ? .155 : .18;
  if (wantsPlay && !audio.paused) level();
  if(!ctx || !filter || !el) return;
  const t=ctx.currentTime;
  filter.frequency.setTargetAtTime(el.matches(".about")?1800:el.matches(".contacts")?1050:el.matches(".works,.detail")?4700:3100,t,.32);
  echo.gain.setTargetAtTime(el.matches(".contacts") ? .018:.045,t,.28);
}
function connect(){
  if(ctx || !window.AudioContext) return;
  ctx=new AudioContext();
  volume=ctx.createGain(); volume.gain.value=0;
  analyser=ctx.createAnalyser(); analyser.fftSize=256;
  filter=ctx.createBiquadFilter(); filter.type="lowpass";
  const delay=ctx.createDelay(); delay.delayTime.value=.093;
  echo=ctx.createGain(); echo.gain.value=.025;
  const input=ctx.createMediaElementSource(audio);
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
function level(slow=false) {
  if(volume) {
    const now=ctx.currentTime;
    volume.gain.cancelScheduledValues(now);
    volume.gain.setTargetAtTime(target,now,slow ? .52 : .36);
  }
  else audio.volume=target;
}
function sync(){
  toggle.classList.toggle("playing",wantsPlay);
  toggle.setAttribute("aria-label",wantsPlay?"Pause music":"Play music");
  cancelAnimationFrame(frame); draw();
}
let attempt=0;
async function play(){
  const id=++attempt;
  status.textContent="";
  wantsPlay=true;
  try {
    try { connect() } catch { ctx=volume=filter=analyser=null; }
    if(volume) {
      volume.gain.cancelScheduledValues(ctx.currentTime);
      volume.gain.setValueAtTime(0,ctx.currentTime);
    }
    else audio.volume=.01;
    sync();
    await Promise.all([ctx?.resume(),audio.play()]);
    if(id!==attempt)return;
    if(ctx && ctx.state!=="running") throw Error();
    level(true);sync();
  } catch {
    if(id!==attempt)return;
    wantsPlay=false;audio.pause();sync();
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
  attempt++;wantsPlay=false;audio.pause();sync();
};
function show(open){card.hidden=!open;info.setAttribute("aria-expanded",String(open))}
info.onclick=()=>show(card.hidden);
addEventListener("pointerdown",e=>{if(!dock.contains(e.target))show(false)});
addEventListener("keydown",e=>{if(e.key==="Escape"&&!card.hidden){show(false);info.focus();e.stopImmediatePropagation()}},true);
addEventListener("click",e=>{
  if(!wantsPlay||!echo||!e.target.closest("button,a")||dock.contains(e.target))return;
  const t=ctx.currentTime, amount=.04+.06*(1-bins[3]/255);
  echo.gain.cancelScheduledValues(t);
  echo.gain.setTargetAtTime(amount,t,.018);
  echo.gain.setTargetAtTime(document.querySelector("main > .contacts:last-child") ? .018:.045,t+.09,.11);
});
sync();
