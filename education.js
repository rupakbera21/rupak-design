import { custom } from "./personal-stickers.js";
export const education = [
  {id:"amity", name:"Amity", university:"Amity University Kolkata", department:"Amity Institute of Information Technology Kolkata (AIITK)", course:"Bachelor of Computer Applications", short:"B.C.A.", grade:"9.25", summary:"B.C.A. · AIITK · 9.25 CGPA", color:"#ffce30", ink:"#073d77", note:"At Amity, I studied computer applications and served as a placement representative, coordinating with my batch."},
  {id:"sxuk", name:"SXUK", university:"St. Xavier’s University, Kolkata", department:"Department of Computer Science", course:"M.Sc. Computer Science", short:"M.Sc. Computer Science", grade:"8.60", summary:"M.Sc. Computer Science · 8.60 CGPA",color:"#1a2b65",ink:"#ffdb7a",note:"At St. Xavier’s, I focused on computer vision. My research explored how to detect small drones against cluttered backgrounds, even when they hover."}
].map((p)=>{
  const [shape,color,art]=custom[p.id];
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="${p.color}"/><g fill="none" stroke="${p.ink}" opacity=".22">${[105,121,137,153,169,185,201,217].map(r=>'<circle cx="200" cy="150" r="'+r+'"/>').join("")}</g><g transform="translate(200 150) rotate(-8) scale(1.92) translate(-50 -50)" stroke-linejoin="round"><path d="${shape}" stroke="#10172b" opacity=".16" stroke-width="12" transform="translate(1 4)"/><path d="${shape}" fill="white" stroke="white" stroke-width="11"/><path d="${shape}" stroke="#141732" stroke-width="2.6" fill="${color}"/>${art}</g></svg>`;
  return {...p,type:"Education",style:"--bg:"+p.color+";--ink:"+p.ink,images:[{src:"data:image/svg+xml,"+encodeURIComponent(svg),width:400,height:300,alt:p.university}]};
});
export function degree(el,p) {
  const next=education.find(s=>s.id!==p.id);
  el.className="detail journal degree";
  el.innerHTML=`<button class="dark">← Back</button><article><img src="${p.images[0].src}" alt=""><div><small>Education</small><h1>${p.university}</h1><p>${p.note}</p>
  <dl><div><dt>Course</dt><dd>${p.course === p.short ? p.course : p.course+" ("+p.short+")"}</dd></div><div><dt>Department</dt><dd>${p.department}</dd></div><div><dt>CGPA</dt><dd>${p.grade}</dd></div></dl>
  <a class="dark" href="#${next.id}">${next.name} ↗</a></div></article>`;
}
