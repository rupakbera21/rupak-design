import { readTitle } from "./attention.js";
import * as T from "three";

// Portrait-local coordinates, 360 units across. Everything shares the head's
// lights, render target, floating motion and pointer tilt.
const group = (parent, x = 0, y = 0, z = 0) => {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
function solid(parent, geometry, color, x = 0, y = 0, z = 0, gloss = 60) {
  const material = new T.MeshPhongMaterial({
    color,
    shininess: gloss,
    specular: 0x666676,
    side: T.DoubleSide,
  });
  const obj = new T.Mesh(geometry, material);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
function oval(g, c, x, y, z, w, h, d) {
  const m = solid(g, new T.SphereGeometry(1, 32, 20), c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
function wire(g, c, r, ...points) {
  const line = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  return solid(g, new T.TubeGeometry(line, 24, r, 8, false), c);
}
function sprout(g) {
  wire(g, 0x589e16, 2.8, [0, -3, 0], [-1, 12, 0], [-9, 26, 0]);
  for (const sign of [-1, 1]) {
    const leaf = group(g, -4, 17, 1);
    leaf.rotation.z = sign < 0 ? 2.83 : 0.95;
    if (sign > 0) leaf.scale.setScalar(0.86);
    const points = [],
      indices = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24,
        curve = Math.sin(t * Math.PI);
      for (let j = 0; j <= 10; j++) {
        const v = j / 5 - 1;
        points.push(
          t * 57,
          v * curve * 16 + curve * 8,
          curve * (6 - 6 * v * v) + v * 4 * curve,
        );
        const k = i * 11 + j;
        if (i && j) indices.push(k - 12, k - 1, k, k - 12, k, k - 11);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    solid(leaf, geo, sign < 0 ? 0x62bd20 : 0xa8df22);
    wire(
      leaf,
      0xc6ef53,
      0.68,
      [0, 0, 0],
      [14, 5.65, 4.3],
      [28, 8, 6],
      [42, 5.88, 4.4],
      [52, 2.2, 1.7],
    );
  }
  oval(g, 0x52ccec, -34, 24, 10, 5.1, 5.1, 5.1);
  oval(g, 0xffffff, -35.5, 25.7, 14.6, 1.35, 1.3, 0.6);
}
function flight(g) {
  wire(
    g,
    0x18203b,
    6,
    [-108, -18, -16],
    [-76, 2, -8],
    [0, 5, -7],
    [76, 2, -8],
    [108, -18, -16],
  );
  wire(g, 0x94adb9, 4, [-22, 2, 0], [0, 7, 5], [22, 2, 0]);
  for (const side of [-1, 1]) {
    const eye = group(g, side * 43, 0);
    eye.rotation.z = side * 0.12;
    eye.rotation.y = side * 0.17;
    oval(eye, 0x10172b, 0, 0, -3, 41, 34, 12);
    oval(eye, 0x9cabbc, 0, 0, 1, 38, 31, 12);
    oval(eye, 0x081737, 0, 0, 4, 35.6, 28.5, 12);
    const glass = oval(eye, 0x124893, 0, 0, 7, 33.7, 26.5, 13);
    glass.material.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        vec3 n=normalize(normal);
        float h=n.y+.22*n.x;
        vec3 sky=mix(vec3(.02,.055,.21),vec3(.14,.65,1.),smoothstep(-.06,.62,h));
        sky+=vec3(.16,.4,.7)*exp(-abs(h+.12)*14.);
        float sheen=smoothstep(.23,.26,h)*(1.-smoothstep(.51,.53,h));
        outgoingLight=sky+.24*outgoingLight+vec3(.45,.68,.91)*sheen*.7;
        #include <opaque_fragment>
      `,
      );
    };
    oval(eye, 0xffffff, -12, 12, 17.8, 5.2, 2.1, 1).rotation.z = 0.31;
  }
}
function dart(g) {
  const tip = [0, 0, 0],
    top = [40, 89, 0],
    fold = [65, 63, 7],
    tail = [95, 55, 0],
    spine = [67, 49, -2];
  function paper(c, ...points) {
    const geom = new T.BufferGeometry().setFromPoints(
      points.map((p) => new T.Vector3(...p)),
    );
    geom.computeVertexNormals();
    const m = solid(g, geom, c);
    m.material.specular.set(0x090909);
  }
  paper(0xfff9de, tip, top, fold);
  paper(0x95a9cc, tip, fold, spine);
  paper(0xffffff, tip, spine, tail);
  for (let i = 2; i <= 9; i++) {
    const t = i / 10;
    const at = (p) => p.map((v, k) => v * t + (k === 2 ? 0.35 : 0));
    const c = i === 8 ? 0xff4e37 : 0x6da0eb;
    wire(g, c, i === 8 ? 0.72 : 0.39, at(top), at(fold));
    wire(g, c, i === 8 ? 0.72 : 0.39, at(spine), at(tail));
  }
}
function token(g) {
  const coin = group(g);
  coin.rotation.z = -0.16;
  function disc(r, d, color, z) {
    const m = solid(coin, new T.CylinderGeometry(r, r, d, 64), color, 0, 0, z);
    m.rotation.x = Math.PI / 2;
  }
  disc(36, 10, 0xbd370e, 0);
  disc(35, 3, 0xff9d38, 5);
  disc(31, 2, 0xff4a13, 7);
  solid(coin, new T.TorusGeometry(34, 1.6, 10, 64), 0xffca74, 0, 0, 7);
  for (let i = -1; i <= 1; i++) {
    const bar = solid(
      coin,
      new T.CapsuleGeometry(3.3, 24, 8, 12),
      0xfff9e7,
      i * 10,
      i * 2,
      10,
    );
    bar.rotation.z = -0.42;
  }
  for (const [x, y, s] of [
    [36, 34, 1],
    [-39, -18, 0.58],
  ]) {
    const star = group(g, x, y, 14);
    star.scale.setScalar(s);
    oval(star, 0xffe5a5, 0, 0, 0, 2.6, 12, 2);
    oval(star, 0xfff4d2, 0, 0, 0, 9, 2.6, 2);
  }
}
function headphones(g) {
 const points=[[-119,-33,0],[-111,32,-8],[-74,103,-12],[-12,134,-11],[55,123,-8],[103,75,-5],[119,-32,0]];
 wire(g,0x651c32,9,...points);
 wire(g,0xff7b36,6,...points.map(([x,y,z])=>[x*1.035,y+4,z+6]));
 for(const side of [-1,1]) {
   const ear=group(g,side*119,-48,8);
   ear.rotation.z=side*.12;
   oval(ear,0x522033,0,0,0,22,40,16);
   oval(ear,0xff9a45,side*8,0,6,20,36,15);
   oval(ear,0xde412c,side*12,0,12,16,30,14);
   oval(ear,0xffdd9a,side*13,0,22,10,18,6);
   for(let i=-1;i<=1;i++) oval(ear,0xa33030,side*13+i*4,0,28,1.1,i?5:9,1);
 }
}
function audit(g){
 const paper=group(g,-9,5);
 paper.rotation.z=.16;
 solid(paper,new T.BoxGeometry(51,65,3),0xfff5ec);
 solid(paper,new T.BoxGeometry(51,10,3.2),0x9d70e3,0,28,0);
 for(let i=0;i<4;i++)solid(paper,new T.BoxGeometry(i===3?20:35,2.2,1),0x54245c,i===3?-8:0,14-i*9,2);
 const lens=group(g,9,-8,6);
 wire(lens,0x642758,5,[14,-14,0],[35,-35,0]);
 solid(lens,new T.TorusGeometry(22,3.4,12,48),0xdca5fc);
 oval(lens,0xb9eb58,0,0,0,20,20,4);
 wire(lens,0x362038,2.4,[-11,0,5],[-4,-7,5],[11,8,5]);
 oval(lens,0xfffdea,-8,12,4,4,1.6,1).rotation.z=.47;
}
const looks = new Map([
  ["apna",{build:headphones,x:180,y:158,smile:.68,jaw:.08,brow:.13}],
  ["noticesaathi",{build:audit,x:263,y:75,smile:.21,jaw:0,brow:.26,smirk:.10}],
  [
    "aasaanbima",
    { build: sprout, x: 108, y: 66, smile: 0.61, jaw: 0.02, brow: 0.12 },
  ],
  [
    "jetsetgo",
    { build: flight, x: 174, y: 90, smile: 0.35, jaw: 0.095, brow: 0.18 },
  ],
  [
    "last-bench-wars",
    {
      build: dart,
      x: 230,
      y: 104,
      smile: 0.47,
      jaw: 0.025,
      brow: 0.25,
      smirk: 0.42,
    },
  ],
  ["talli", { build: token, x: 285, y: 83, smile: 0.76, jaw: 0.14, brow: 0.1 }],
]);

export function projectLooks(scene) {
  const main = document.querySelector("main");
  const cache = new Map();
  let reading, target,
    current,
    mesh,
    amount = 0,
    stamp = "",
    dirty = true;
  const mark = () => {
    dirty = true;
  };
  const observer = new MutationObserver((records) => {
    if (
      records.some(
        (r) => r.target === main || r.target.matches?.(".home,.file"),
      )
    )
      mark();
  });
  observer.observe(main, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["class", "inert"],
  });
  main.addEventListener("focusin", mark);
  main.addEventListener("focusout", mark);
  function update(enabled, dt) {
    if (!enabled) {
      dirty = true;
      if (mesh) mesh.visible = false;
      reading = target = current = mesh = null;
      amount = 0;
      stamp = "";
      return;
    }
    if (dirty) {
      dirty = false;
      const home = main.querySelector(".home.ready:not([inert])");
      const button =
        home?.querySelector(".file.previewing:not(.muted,.drag)") ||
        home?.querySelector(".file:focus-visible:not(.muted,.drag)") ||
        home?.querySelector(".file.selected:not(.muted,.drag)");
      target = looks.get(button?.dataset.project);
      const next = target ? button : null;
      if (reading !== next) readTitle(next);
      reading = next;
    }
    if (current && current !== target) {
      amount = Math.max(0, amount - dt / 165);
      if (!amount) {
        mesh.visible = false;
        current = mesh = null;
      }
    }
    if (!current && target) {
      current = target;
      if (!cache.has(current)) {
        const obj = group(scene);
        current.build(obj);
        cache.set(current, obj);
      }
      mesh = cache.get(current);
      mesh.visible = true;
    }
    if (!current) {
      stamp = "";
      return;
    }
    if (target === current)
      amount = Math.min(1, amount + Math.min(50, dt) / 380);
    const weight = amount * amount * (3 - 2 * amount);
    const rest = 1 - weight;
    const unit = 1.1 / 360;
    let { x, y, build } = current;
    let angle = 0,
      turn = 0,
      scale = 1 - rest ** 3 + rest * rest * weight * 1.35;
    if (build === headphones) {
      scale=1-.09*rest;
      y+=12*rest;
      // Settle around the ears without scaling through the eyes.
      if(!mesh.userData.frames){
        mesh.userData.frames=mesh.children.map(child=>child.position.clone());
      }
      if(mesh.userData.lastWeight !== weight){
      mesh.userData.lastWeight=weight;
      mesh.children.forEach((child,i)=>{
        const pos=mesh.userData.frames[i];
        child.position.x=pos.x*(1+.26*rest);
        if(!child.isGroup) child.scale.x=1+.26*rest;
      });
      for(const node of mesh.children)node.traverse(child=>{
        if(child.material){
          child.material.transparent=true;
          child.material.opacity=weight;
        }
      });
      }
    }
    if (build === audit) {
      angle=-.18+.33*rest;
      x+=18*rest;
      y+=24*rest;
    }
    if (build === sprout)
      angle = -0.45 * rest + 0.13 * Math.sin(weight * 2 * Math.PI) * rest;
    if (build === flight) {
      y -= 34 * rest;
      angle = 0.105 + 0.12 * rest;
    }
    if (build === dart) {
      x += 26 * rest;
      y -= 14 * rest;
      angle = -0.28 * rest;
      scale *= 0.93;
    }
    if (build === token) {
      turn = 0.3 + rest * 3.2;
      y += 48 * rest - 12 * Math.sin(weight * Math.PI);
    }
    mesh.position.set((x - 180) * unit, (180 - y) * unit, 1);
    mesh.rotation.set(0, turn, angle);
    mesh.scale.setScalar(scale * unit);
    stamp = current.x + ":" + amount.toFixed(3);
    return { look: current, weight };
  }
  return {
    update,
    get stamp() {
      return stamp;
    },
  };
}
