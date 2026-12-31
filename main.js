import '@fontsource/inter-tight/latin-500.css'
import './style.css'
import {portrait} from './face.js'
const $=s=>document.querySelector(s),main=$('main'),face=$('#face'),dust=$('#dust'),ctx=dust.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
const names=['Home','About','Works','Contacts']
names.forEach((n,i)=>$('nav').insertAdjacentHTML('beforeend','<a href="#'+n.toLowerCase()+'"><sup>'+(i+1)+'</sup><span>'+n+'</span></a>'))
function clock(){$('time').textContent=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date())}
clock();setInterval(clock,10000)
let dots=[]
function particles(e,n){
 if(reduce)return
 const r=dust.getBoundingClientRect()
 for(let i=0;i<n;i++){let a=Math.random()*6.28,v=n>5?3:Math.random()*1.2;dots.push([e.clientX-r.left,e.clientY-r.top,v*Math.cos(a),v*Math.sin(a),1])}
}
onpointermove=e=>particles(e,3);onpointerdown=e=>particles(e,44)
function paint(){if(dust.width!==main.clientWidth||dust.height!==main.clientHeight){dust.width=main.clientWidth;dust.height=main.clientHeight}
 ctx.clearRect(0,0,dust.width,dust.height);dots=dots.filter(d=>d[4]>0)
 for(const d of dots){ctx.fillStyle='rgba(69,100,142,'+d[4]*.23+')';ctx.fillRect(Math.round((d[0]+=d[2])/5)*5,Math.round((d[1]+=d[3])/5)*5,4,4);d[4]-=.035}
 requestAnimationFrame(paint)}
paint()
const projects=['✳','◒','✦','◩','✺','◈'].map((mark,i)=>({mark,name:'Study 0'+(i+1),style:'--bg:'+['#1445df','#fff','#ed8007','#fff','#18191c','#ed24ac'][i]+';--ink:'+['white','#151515','white','#679342','white','white'][i]}))
const art=p=>'<div class="art" style="'+p.style+'">'+p.mark+'</div>'
let loaded=false
function home(el){
 el.innerHTML='<div class="bubble">loading 0%</div><div class="intro"></div>'
 const narrow=innerWidth<700
 const coords=narrow?[[15,21],[72,18],[87,40],[13,49],[18,80],[80,81]]:[[12,29],[72,17],[92,42],[23,57],[8,83],[81,84]]
 const select=b=>{el.querySelectorAll('.file').forEach(f=>f.classList.toggle('selected',b===f))}
 el.onpointerdown=e=>{if(e.target===el)select(null)}
 projects.forEach((p,i)=>{
 const b=document.createElement('button'),[x,y]=coords[i]
 b.className='file'+(y<35?' low':'');b.style.cssText=p.style+';left:'+x+'%;top:'+y+'%;--dx:'+(50-x)+'vw;--dy:'+(55-y)+'vh;--delay:'+i*55+'ms'
 b.innerHTML='<span class="icon">'+p.mark+'</span><small>'+p.name+'</small><span class="peek">'+art(p)+'</span>'
 el.append(b)
 let drag,last=0
 b.onpointerdown=e=>{select(b);b.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,b.offsetLeft,b.offsetTop]}
 b.onpointermove=e=>{if(!drag)return;let dx=e.clientX-drag[0],dy=e.clientY-drag[1];if(Math.hypot(dx,dy)>5){b.classList.add('drag');b.style.left=Math.max(40,Math.min(el.clientWidth-40,drag[2]+dx))+'px';b.style.top=Math.max(94,Math.min(el.clientHeight-96,drag[3]+dy))+'px'}}
 b.onpointerup=()=>{drag=null;if(b.classList.contains('drag')){last=0;b.classList.remove('drag');return}if(Date.now()-last<500)location.hash='study-'+i;last=Date.now()}
 b.onclick=e=>{if(!e.detail)location.hash='study-'+i}
 })
 if(loaded)welcome(el,true)
}
function welcome(el,instant){
 el.classList.add('ready');el.querySelector('.bubble').textContent='welcome!'
 const intro=el.querySelector('.intro'),s='Hello, my name is Rupak. I am a\nUI/UX Designer based in Kolkata, IN.'
 intro.style.whiteSpace='pre-line'
 let i=instant||reduce?s.length:0
 function type(){intro.textContent=s.slice(0,++i);if(i<s.length)setTimeout(type,23)}type()
}
function route(){main.replaceChildren(document.createElement('section'));home(main.firstChild);$('nav a:nth-child(2)').classList.add('active')}
route()
portrait(v=>{if($('.bubble'))$('.bubble').textContent='loading '+v+'%'}).catch(e=>{console.error(e);face.textContent='RB'}).finally(()=>{loaded=true;if($('.bubble'))welcome(main.lastChild,false)})
