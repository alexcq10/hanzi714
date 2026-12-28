// A sheet of A4 weighs four and a half grams, and once it is a ball the air has as much say as you do.
import {V,add,sub,mul,dot,cross,len,norm,clamp,mix,Q} from './vec.js';
export const ROOM={x0:-2.3,x1:2.3,z0:-5.2,z1:1.7,h:2.75};
export const BIN={h:.398,rb:.137,rt:.177,lip:.0084},G=9.81,R=.031,DRAG=.227,DT=1/240;
export const FAN={r:.196,hub:.325},STOOL=.74;
// ── what the fan does to the air ──
export function jet(f,p){ // f: {at:[x,y,z] of the hub, dir, u} → air velocity at p
  if(f.u<.02)return[0,0,0];
  const d=sub(p,f.at),s=dot(d,f.dir),off=add(d,f.dir,-s),r=len(off);
  if(s<-.35)return[0,0,0];
  if(s<0){const k=f.u*.35*Math.exp(-r*r/.03)*(1+s/.35);return mul(f.dir,k)} // drawn in from behind
  const b=.200+.135*s,core=.36*6,u=f.u*Math.min(1,core/(s+.6)),g=Math.exp(-r*r/(b*b)*.75),swirl=.16*u*g*Math.min(1,r/.1);
  const t=cross(f.dir,off),tl=len(t)||1;return add(mul(f.dir,u*g),t,swirl/tl);
}
export function wind(fans,p,t=0,gust=1){
  let w=[0,0,0];for(const f of fans)w=add(w,jet(f,p));const m=len(w);
  if(m>.05){const k=m*.042*gust;w=[w[0]+k*(Math.sin(p[2]*9+t*7.3)+Math.sin(p[1]*13-t*11.7))*.5,w[1]+k*Math.sin(p[0]*11+t*9.1),w[2]+k*Math.sin(p[0]*7-t*8.3+p[1]*5)]}
  return w;
}
// ── solid things, each answering: how far am I, and which way is out? ──
const seg2=(x,y,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy));return[x-ax-dx*t,y-ay-dy*t]};
const S={
  floor:p=>[p[1],[0,1,0]],
  box(p,o){const d=[p[0]-o.c[0],p[1]-o.c[1],p[2]-o.c[2]],q=d.map((v,i)=>Math.abs(v)-o.h[i]),m=Math.max(...q);if(m>0){const e=q.map((v,i)=>v>0?v*Math.sign(d[i]):0),l=len(e);return[l,mul(e,1/l)]}const i=q.indexOf(m),n=[0,0,0];n[i]=Math.sign(d[i])||1;return[m,n]},
  cap(p,o){const ab=sub(o.b,o.a),t=clamp(dot(sub(p,o.a),ab)/dot(ab,ab)),d=sub(p,add(o.a,ab,t)),l=len(d)||1e-6;return[l-mix(o.ra,o.rb??o.ra,t),mul(d,1/l)]},
  disc(p,o){const d=sub(p,o.c),y=dot(d,o.n),e=add(d,o.n,-y),r=len(e)||1e-6,qx=r-o.r,qy=Math.abs(y)-o.t;let n,m;if(qx>0&&qy>0){m=Math.hypot(qx,qy);n=add(mul(e,qx/m/r),o.n,Math.sign(y)*qy/m)}else if(qx>qy){m=qx;n=mul(e,1/r)}else{m=qy;n=mul(o.n,Math.sign(y)||1)}return[m,n]},
  bin(p,o){const x=p[0]-o.p[0],z=p[2]-o.p[2],r=Math.hypot(x,z)||1e-6,y=p[1]-o.p[1],B=BIN;let[ax,ay]=seg2(r,y,B.rb,.002,B.rt,B.h-.006),l=Math.hypot(ax,ay)-.0016,k=0;
    const f=seg2(r,y,0,.0112,B.rb-.004,.0112),fl=Math.hypot(...f)-.001;if(fl<l){l=fl;ax=f[0];ay=f[1];k=1}
    const lx=r-(B.rt+.003),ly=y-(B.h-.003),ll=Math.hypot(lx,ly)-B.lip;if(ll<l){l=ll;ax=lx;ay=ly;k=2}
    const m=Math.hypot(ax,ay)||1e-6;return[l,[x/r*ax/m,ay/m,z/r*ax/m],k]}
};
// name, shape, bounce, grab
export function furniture(){const W=ROOM;return[
  {k:'floor',s:S.floor,e:.34,m:.55,snd:'floor'},
  {k:'back',s:p=>[p[2]-W.z0-.012,[0,0,1]],e:.42,m:.35,snd:'wall'},{k:'left',s:p=>[p[0]-W.x0-.012,[1,0,0]],e:.42,m:.35,snd:'wall'},{k:'right',s:p=>[W.x1-.012-p[0],[-1,0,0]],e:.42,m:.35,snd:'wall'},{k:'front',s:p=>[W.z1-p[2],[0,0,-1]],e:.3,m:.4,snd:'wall'},{k:'ceil',s:p=>[W.h-p[1],[0,-1,0]],e:.35,m:.4,snd:'wall'},
  {k:'books',s:S.box,c:[2.14,1.06,-3.75],h:[.16,1.06,1.02],e:.30,m:.5,snd:'wood'},
  {k:'desk',s:S.box,c:[0,.745,-.42],h:[.95,.017,.39],e:.36,m:.5,snd:'wood'},
  {k:'type',s:S.box,c:[-.56,.83,-.40],h:[.19,.085,.18],e:.3,m:.5,snd:'tin'},
  {k:'pot',s:S.cap,a:[-1.82,.16,-4.62],b:[-1.82,.20,-4.62],ra:.185,e:.3,m:.4,snd:'wall'},{k:'leaf',s:S.cap,a:[-1.82,.55,-4.62],b:[-1.82,.95,-4.62],ra:.34,soft:1,snd:'leaf'},
  {k:'lamp',s:S.cap,a:[1.62,0,-4.84],b:[1.62,1.3,-4.84],ra:.13,rb:.03,e:.3,m:.4,snd:'wood'},{k:'shade',s:S.cap,a:[1.62,1.38,-4.84],b:[1.62,1.66,-4.84],ra:.20,rb:.145,e:.42,m:.5,snd:'shade'},
  {k:'heater',s:S.box,c:[-2.225,.43,-2.6],h:[.0425,.28,.67],e:.38,m:.4,snd:'tin'}]}
export const stoolBody=(x,z)=>[{k:'stool',s:S.disc,c:[x,STOOL-.014,z],n:[0,1,0],r:.165,t:.014,e:.4,m:.45,snd:'wood'},...[0,1,2,3].map(i=>{const a=i*Math.PI/2+Math.PI/4;return{k:'stool',s:S.cap,a:[x+Math.cos(a)*.105,STOOL-.03,z+Math.sin(a)*.105],b:[x+Math.cos(a)*.19,0,z+Math.sin(a)*.19],ra:.014,e:.35,m:.4,snd:'wood'}})];
export const fanBody=f=>[{k:'fan',s:S.disc,c:f.at,n:f.dir,r:.196,t:.050,e:.45,m:.35,snd:'cage',fan:f},{k:'fan',s:S.cap,a:[f.base[0],f.base[1]+.02,f.base[2]],b:[f.base[0],f.base[1]+.25,f.base[2]],ra:.03,rb:.02,e:.4,m:.4,snd:'tin'},{k:'fan',s:S.disc,c:[f.base[0],f.base[1]+.015,f.base[2]],n:[0,1,0],r:.098,t:.015,e:.4,m:.4,snd:'tin'}];
export const binBody=o=>({k:'bin',s:S.bin,p:o,e:.36,m:.42,snd:'bin'});
export const vacBody=o=>({k:'vac',s:S.disc,c:o,n:[0,1,0],r:.172,t:.040,e:.4,m:.4,snd:'tin'});
// ── the ball: a round body for flight, its real knobbly outline for contact ──
export function reach(b,n){ // furthest point of the crumple towards -n
  if(!b.hull)return R;const u=Q.rot(Q.inv(b.q),mul(n,-1));let m=0;for(const h of b.hull){const d=h[0]*u[0]+h[1]*u[1]+h[2]*u[2];if(d>m)m=d}return m;
}
export function ball(p,v,o={}){return{p:[...p],v:[...v],w:o.w||[0,0,0],q:o.q||Q.id(),hull:o.hull||null,kind:o.kind||0,page:o.page??0,mass:o.mass||1,t:0,still:0,asleep:false,hits:[],inBin:false,top:p[1],...o.x}}
export function step(b,W,dt=DT){ // W: {solids, fans, balls, t, on(hit)}
  if(b.asleep)return;b.t+=dt;
  const a=wind(W.fans,b.p,W.t,W.gust??1),rel=sub(a,b.v),s=len(rel),k=DRAG/b.mass*(b.inBin?.25:1);
  // spin against the wind bends the path a little: the only curveball a crumpled page can manage
  const mg=mul(cross(b.w,b.v),.00055);b.v=[b.v[0]+(rel[0]*s*k+mg[0])*dt,b.v[1]+(rel[1]*s*k-G+mg[1])*dt,b.v[2]+(rel[2]*s*k+mg[2])*dt];
  b.p=add(b.p,b.v,dt);const wl=len(b.w);if(wl>.01)b.q=Q.norm(Q.mul(Q.axis(mul(b.w,1/wl),wl*dt),b.q));b.w=mul(b.w,1-.35*dt);if(b.p[1]>b.top)b.top=b.p[1];
  let touch=0;
  for(const o of W.solids){
    const[d,n,part]=o.s(b.p,o);if(d>.047)continue;
    if(o.soft){if(d<.02&&len(b.v)>.4){b.v=mul(b.v,1-5.5*dt);if(!b.hits.includes(o.k)){b.hits.push(o.k);W.on?.({b,o,v:len(b.v)*.5,p:[...b.p],n})}}continue}
    // the inside of a bin is only just wider than the ball, so there it stays round
    const r=o.k==='bin'&&part!==1?R:mix(R,reach(b,n),.75);if(d>=r)continue;touch=1;b.p=add(b.p,n,(r-d)*.9);
    const soft=o.k==='bin'&&part===2;const vo=o.v||[0,0,0],rv=sub(b.v,vo),vn=dot(rv,n);if(vn>=0)continue;
    const e=vn<-.35?(soft?.20:o.e)*(1-.25*Math.min(1,-vn/6)):0,vt=add(rv,n,-vn),tl=len(vt),j=-(1+e)*vn,slip=Math.min(tl,(o.m||.4)*j+(vn>-.35?.06+9*dt*tl:0)),t2=tl>1e-5?mul(vt,1-slip/tl):[0,0,0];
    b.v=add(add(vo,t2),n,-e*vn);const roll=mul(cross(n,t2),1/R);b.w=lerp3(b.w,roll,vn<-.35?.55:.25);if(vn<-.6)b.w=add(b.w,[Math.sin(b.t*77)*-vn*2,Math.cos(b.t*51)*-vn*2,Math.sin(b.t*33)*-vn*2]);
    if(vn<-.28)W.on?.({b,o,v:-vn,p:add(b.p,n,-r),n,part});if(vn<-.28&&b.hits[b.hits.length-1]!==o.k)b.hits.push(o.k+(part===2?':rim':''));
  }
  for(const c of W.balls){if(c===b)continue;const d=sub(b.p,c.p),l=len(d);if(l>=R*1.86||l<1e-6)continue;touch=1;const n=mul(d,1/l),pen=R*1.86-l,rv=dot(sub(b.v,c.v),n);
    if(c.asleep){b.p=add(b.p,n,pen*.85);if(rv<0){if(rv<-.9){c.asleep=false;c.still=0;c.v=add(c.v,n,rv*.35)}b.v=add(b.v,n,-1.12*rv);b.v=mul(b.v,.93);b.w=mul(b.w,.9)}}
    else{b.p=add(b.p,n,pen*.45);c.p=add(c.p,n,-pen*.45);if(rv<0){const j=-.58*rv;b.v=add(b.v,n,j);c.v=add(c.v,n,-j)}}
    if(rv<-.4)W.on?.({b,o:{k:'paper',snd:'paper'},v:-rv,p:c.p,n})}
  if(touch&&len(b.v)<.09&&len(b.w)<5){b.still+=dt;b.w=mul(b.w,1-6*dt);if(b.still>.16){b.asleep=true;b.v=[0,0,0];b.w=[0,0,0]}}else{b.still=0;if(touch){b.w=mul(b.w,1-2.2*dt);const g=Math.exp(-(W.rest??1.2)*dt);b.v=[b.v[0]*g,b.v[1],b.v[2]*g]}}
}
const lerp3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
// ── working out a throw ──
export function fly(p,v,fans=[],t=0,o={}){ // where does it cross height y on the way down?
  const y=o.y??BIN.h;p=[...p];v=[...v];const h=1/120,k=DRAG/(o.mass||1);let n=0;while(n++<600){const a=wind(fans,p,t+n*h,0),r=sub(a,v),s=len(r);v=[v[0]+r[0]*s*k*h,v[1]+(r[1]*s*k-G)*h,v[2]+r[2]*s*k*h];const q=add(p,v,h);if(o.path&&n%o.path===0)o.out.push(q);if(v[1]<0&&q[1]<=y){const f=(p[1]-y)/(p[1]-q[1]);return{p:add(p,sub(q,p),f),t:n*h}}p=q;if(p[1]<0)break}return{p,t:n*h}}
export const LOFT=47*Math.PI/180;
const memo=new Map();
export function speedFor(from,dist,y,mass=1){ // still-air speed that carries a ball `dist` metres to height y
  const key=`${from.toFixed(2)}|${dist.toFixed(2)}|${y.toFixed(2)}|${mass}`;if(memo.has(key))return memo.get(key);let a=1.5,b=14;for(let i=0;i<22;i++){const m=(a+b)/2,q=fly([0,from,0],[0,m*Math.sin(LOFT),-m*Math.cos(LOFT)],[],0,{y,mass}).p;(-q[2]<dist?a=m:b=m)}const r=(a+b)/2;memo.set(key,r);return r}
