import {clamp,mix,smooth,damp,add,sub,mul,dot,cross,len,norm,lerp,M,Q,rng} from './vec.js';
import * as P from './physics.js';import {chapter,ten,day,CHAPTERS} from './stages.js';import {LINES,PAPERS,drawPage,small} from './pages.js';import {play,fanSound} from './audio.js';
const EYE=[0,1.30,.42],LIVES=3,PER=4,rnd=(a,b)=>a+Math.random()*(b-a);
export function makeGame(R,save,ui){
  const solids0=P.furniture(),g={mode:'menu',state:'menu',t:0,time:0,score:0,streak:0,lives:LIVES,ch:0,got:0,balls:[],fans:[],stage:null,set:'day',paused:false,scale:1,made:0,thrown:0};
  let bin={p:[0,0,-2.7],v:[0,0,0],tilt:[0,0],tv:[0,0]},vac=null,solids=solids0,hero=null,W={solids,fans:[],balls:[],t:0,on:hit},acc=0,pageNo=0,cell=0,kindN=0,after=0,ptr=null,cam={eye:[...EYE],look:[0,.6,-3],fov:.8,f:.55,ap:.02,sh:[0,0]},kick=0,fade=1,fadeTo=1,fadeCb=null,swapT=0,trail=[],best=null,rec=null,replay=null,keyAim=0,charge=-1,aimShown=0,view={w:1,h:1},shake=0,lastV=null,slow=0,ideal=save.d.flick||1500,practice={dist:2.8,u:5,from:'left',osc:0,set:'day'},pages10=null,wantLine=-1,floorBall=0,over=0,gaze=[0,0],mot=[],rib=[];
  const order=[];const nextLine=()=>{if(!order.length){const un=LINES.map((_,i)=>i),r=Math.random;for(let i=un.length-1;i>0;i--){const j=r()*(i+1)|0;[un[i],un[j]]=[un[j],un[i]]}order.push(...un)}return order.pop()};
  // ── the setting ──
  const dirOf=(yaw,tilt)=>[Math.cos(yaw)*Math.cos(tilt),Math.sin(tilt),-Math.sin(yaw)*Math.cos(tilt)];
  const headQ=d=>{const z=d,x=norm(cross([0,1,0],z)),y=cross(z,x);return Q.basis(x,y,z)};
  function setStage(s){g.stage=s;const old=g.fans;g.fans=s.fans.map((f,i)=>{const o=old[i];const base=[f.x,P.STOOL,f.z],yaw=f.yaw;return{...f,stool:true,base,hub:[f.x,P.STOOL+P.FAN.hub,f.z],yaw0:yaw,cy:yaw,cu:o?o.cu*.5:0,spin:o?o.spin:Math.random()*6,ph:Math.random()*6.28,sweep:0,dir:dirOf(yaw,f.tilt),q:headQ(dirOf(yaw,f.tilt)),face:Math.atan2(Math.cos(yaw),-Math.sin(yaw))}});
    bin.p=[s.bin[0],s.vac?.082:0,s.bin[1]];bin.v=[0,0,0];bin.x0=s.bin[0];bin.face=0;vac=s.vac?{...s.vac,p:[s.bin[0],0,s.bin[1]],yaw:0,ph:0}:null;
    // yesterday's litter goes, wherever something now stands
    g.balls=g.balls.filter(b=>!b.inBin&&Math.hypot(b.p[0]-bin.p[0],b.p[2]-bin.p[2])>.30+(vac?vac.r:0)&&!g.fans.some(f=>Math.hypot(b.p[0]-f.x,b.p[2]-f.z)<.30));
    rebuild();if(R.ready(s.set))g.set=s.set;ribbons();dust();ui.wind(g.fans,1)}
  function rebuild(){solids=[...solids0,P.binBody(bin.p)];solids[solids.length-1].v=bin.v;g.binS=solids[solids.length-1];if(vac)solids.push(P.vacBody([vac.p[0],.041,vac.p[2]]));g.vacS=vac?solids[solids.length-1]:null;for(const f of g.fans){f.body=P.fanBody({at:f.hub,dir:f.dir,base:f.base});solids.push(...P.stoolBody(f.x,f.z),...f.body)}W.solids=solids;W.balls=g.balls}
  const windOf=()=>g.fans.map(f=>({at:f.hub,dir:f.dir,u:f.cu}));
  function moveSet(dt){ // fans turn, the vacuum wanders
    for(const f of g.fans){f.cu=damp(f.cu,g.state==='menu'?Math.max(2.5,f.u*.7):f.u,f.cu<f.u?2.2:3,dt);f.ph+=dt*(f.rate||1);if(f.osc)f.cy=f.yaw0+Math.sin(f.ph)*f.osc;f.dir=dirOf(f.cy,f.tilt);f.q=headQ(f.dir);const w=f.cu*14+(f.cu>.05?10:0);f.spin=(f.spin+w*dt)%(Math.PI*2);f.sweep=w*Math.min(dt,.033)*.62;f.body[0].c=f.hub;f.body[0].n=f.dir}
    if(vac){vac.ph+=dt*vac.rate;const x=bin.x0+Math.sin(vac.ph)*vac.r,z=g.stage.bin[1]+Math.sin(vac.ph*2)*.05;bin.v=[(x-bin.p[0])/Math.max(dt,1e-4),0,(z-bin.p[2])/Math.max(dt,1e-4)];const d=[x-bin.p[0],0,z-bin.p[2]];bin.p[0]=x;bin.p[2]=z;vac.p[0]=x;vac.p[2]=z;vac.yaw+=dt*.4;g.binS.v=bin.v;g.vacS.c=[x,.041,z];for(const b of g.balls)if(b.inBin&&b.asleep){b.p[0]+=d[0];b.p[2]+=d[2]}}
    // a knocked bin rocks and settles
    for(let i=0;i<2;i++){bin.tv[i]+=(-bin.tilt[i]*420-bin.tv[i]*13)*dt;bin.tilt[i]+=bin.tv[i]*dt}
  }
  // ── paper ──
  function newSheet(){const i=wantLine>=0?wantLine:nextLine(),style=PAPERS.find(p=>p.id===save.d.paper)?.id||'typed';wantLine=-1;pageNo++;R.setHero(drawPage(i,style,pageNo));cell=(cell+1)%20;for(const b of g.balls)if(b.page===cell)b.page=20+cell%4;R.setPage(cell,small(R.cellW,R.cellH));
    hero={line:i,page:-1,cell,kind:kindN++%R.kinds.length,flat:1,frame:0,in:0,p:[0,0,0],q:Q.id(),s:1,tw:rnd(-.05,.05),crush:-1,spin:Q.axis(norm([rnd(-1,1),rnd(-1,1),rnd(-1,1)]),rnd(0,6))};g.state='sheet';play('sheet');save.d.seen[i]=save.d.seen[i]||1;ui.prompt(g)}
  const camBasis=()=>{const z=norm(sub(cam.eye,cam.look)),x=norm(cross([0,1,0],z));return{x,y:cross(z,x),z}};
  const atView=(nx,ny,d)=>{const b=camBasis(),t=Math.tan(cam.fov/2),a=view.w/view.h;return add(add(add(cam.eye,b.z,-d),b.x,nx*t*a*d),b.y,ny*t*d)};
  const project=p=>{const V=M.mul(M.persp(cam.fov,view.w/view.h,.06,16,cam.sh),M.look(cam.eye,cam.look)),q=M.pt(V,p);return[(q[0]*.5+.5)*view.w,(.5-q[1]*.5)*view.h,q[3]]};
  const tall=()=>view.h>view.w;
  const restNdc=()=>tall()?[0,-.52]:[0,-.60],DEPTH=.58;
  function pose(dt){ // the sheet in the hand, the crumple, the ball under your thumb
    const h=hero;if(!h||g.state==='fly')return;const b=camBasis();h.in=Math.min(1,h.in+dt*3.4);const e=1-Math.pow(1-h.in,3);
    if(h.crush>=0){h.crush+=dt/.36;const c=clamp(h.crush);h.flat=1-smooth(0,.16,c);h.frame=smooth(.02,1,c)*(R.frames-1);if(c>=1){h.frame=R.frames-1;h.flat=0}}
    // sheet: held up, leaning back a little, breathing with the fan
    const page=tall()?Math.min(.50,.205/(Math.tan(cam.fov/2)*view.w/view.h*2*.66)):.46,ny=tall()?-.80:-1.30,A=atView(0,mix(-1.9,ny,e),page),B=atView(...(h.at||restNdc()),DEPTH),c=clamp(h.crush<0?0:h.crush*1.5),k=c*c*(3-2*c);
    const target=lerp(A,B,k);h.p=h.crush<0?target:(h.pp=h.pp?lerp(h.pp,target,1-Math.exp(-26*dt)):target);
    const sway=Math.sin(g.time*1.3)*.012,lean=-.20,qa=Q.mul(Q.basis(b.x,b.y,b.z),Q.mul(Q.axis([1,0,0],lean+sway),Q.axis([0,0,1],h.tw+(1-e)*.5))),qb=Q.mul(Q.basis(b.x,b.y,b.z),Q.mul(Q.axis([0,1,0],(h.at?h.at[0]:0)*1.4),Q.mul(Q.axis([1,0,0],-(h.at?h.at[1]:0)*1.2),h.spin)));h.q=Q.slerp(qa,qb,k);h.curl=[.55+Math.sin(g.time*1.7)*.12,1,g.time*2.4,.25+Math.sin(g.time*1.1)*.06]}
  // ── throwing ──
  function idealFor(from,mass=1){ // the aim that would drop it dead centre, given this air and this bin
    const f=windOf(),y=bin.p[1]+P.BIN.h;let T=[bin.p[0],bin.p[2]],q=1;const base=[bin.p[0],bin.p[2]];let aim=[...base];
    for(let i=0;i<5;i++){const v=launch(from,aim[0],aim[1],1,mass),r=P.fly(from,v,f,W.t,{y,mass}),goal=vac?[bin.x0+Math.sin(vac.ph+r.t*vac.rate)*vac.r,bin.p[2]]:base;aim[0]+=goal[0]-r.p[0];aim[1]+=goal[1]-r.p[2];aim[1]=clamp(aim[1],-7,-1)}
    const d0=Math.hypot(base[0]-from[0],base[1]-from[2]),d1=Math.hypot(aim[0]-from[0],aim[1]-from[2]);
    // told as a point across the bin's own distance, plus how much harder to throw
    const k=(bin.p[2]-from[2])/(aim[1]-from[2]);return{x:from[0]+(aim[0]-from[0])*k,f:d1/Math.max(.1,Math.hypot((aim[0]-from[0])*k,bin.p[2]-from[2]))}}
  function launch(from,x,z,f=1,mass=1){const dx=x-from[0],dz=z-from[2],d=Math.hypot(dx,dz)||1,s=P.speedFor(+from[1].toFixed(2),+clamp(d*f,.6,6.2).toFixed(2),+(bin.p[1]+P.BIN.h).toFixed(2),mass),c=Math.cos(P.LOFT);return[dx/d*s*c,s*Math.sin(P.LOFT),dz/d*s*c]}
  function toss(X,F,spin=0){ // X: where across the bin's distance; F: how far, 1 being exactly there
    const h=hero;if(!h||g.state==='fly')return;const from=[...h.p],I=idealFor(from),help=save.d.help?1:0,ex=X-I.x,ef=F-I.f;
    const kx=help?mix(.60,1,smooth(.14,.7,Math.abs(ex))):1,kf=help?mix(.58,1,smooth(.12,.5,Math.abs(ef))):1,x=I.x+ex*kx,f=I.f+ef*kf;
    const v=launch(from,x,bin.p[2],1),d=Math.hypot(x-from[0],bin.p[2]-from[2]),s=P.speedFor(+from[1].toFixed(2),+clamp(d*f,.6,6.4).toFixed(2),+(bin.p[1]+P.BIN.h).toFixed(2)),c=Math.cos(P.LOFT),dir=norm([x-from[0],0,bin.p[2]-from[2]]);
    const b=P.ball(from,[dir[0]*s*c,s*Math.sin(P.LOFT),dir[2]*s*c],{hull:R.kinds[h.kind].hull,kind:h.kind,page:h.cell,q:h.q,w:[-rnd(7,13),spin*6+rnd(-2,2),rnd(-3,3)],x:{hero:true,line:h.line,X:x,F:f,fromZ:from[2],vp:[...from]}});
    if(h.crush<1){b.morph=h.crush;} g.balls.push(b);g.ball=b;g.state='fly';g.thrown++;save.d.thrown++;h.b=b;after=0;trail=[[...from]];rec={set:g.set,stage:g.stage,f:[],ideal:I};best_done=false;slow=0;play('toss');W.balls=g.balls;W.t=g.time;ui.hold(false);ui.prompt(g);limit()}
  let best_done=false;
  function limit(){let out=g.balls.filter(b=>!b.inBin&&b!==g.ball);while(out.length>16){const b=out.shift();g.balls.splice(g.balls.indexOf(b),1)}let inn=g.balls.filter(b=>b.inBin);while(inn.length>22){const b=inn.shift();g.balls.splice(g.balls.indexOf(b),1)}W.balls=g.balls}
  function hit(e){const{b,o,v,p}=e;const pan=clamp(p[0]/2,-1,1)*.7;const k=o.k==='bin'?(e.part===2?'rim':'bin'):o.snd||'wall';if((b.lastS||0)+.045<g.time||v>1.5){play('hit',k,v*(b===g.ball?1:.5),pan);b.lastS=g.time}
    if(o.k==='bin'){bin.tv[0]+=e.n[2]*-v*.55;bin.tv[1]+=e.n[0]*v*.55;if(b===g.ball&&e.part===2&&b.top>0){ui.buzz(12)}}
    if(o.k==='fan'&&v>1)for(const f of g.fans)if(f.body.includes(o))f.kick=.25}
  function watch(b){ // did it go in?
    if(!b.done){const dx=b.p[0]-bin.p[0],dz=b.p[2]-bin.p[2],r=Math.hypot(dx,dz),y=b.p[1]-bin.p[1];if(!b.inBin&&y<P.BIN.h-.075&&y>0&&r<P.BIN.rt){b.inBin=true;b.done=true;b.bd=[dx,dz];scored(b)}
      if(!b.cross&&b.v[1]<0&&y<P.BIN.h){b.cross=[dx,dz,b.hits.length]}
      if(!b.done&&(b.asleep||b.t>4.5||(y<.12&&b.t>.4&&b.hits.includes('floor')&&len(b.v)<1.1&&r>.24))){b.done=true;missed(b)}}
  }
  function scored(b){const h=b.hits,rim=h.some(x=>x.startsWith('bin')),bonus=[],has=k=>h.some(x=>x.startsWith(k));let pts=10;
    if(!h.length)bonus.push(['Swish',5]);if(has('fan'))bonus.push(['Off the fan',25]);if(has('floor')||has('vac'))bonus.push(['Off the floor',30]);if(has('back')||has('left')||has('right')||has('ceil'))bonus.push(['Off the wall',15]);if(has('books'))bonus.push(['Well read',20]);if(has('shade')||has('lamp'))bonus.push(['Off the lamp',30]);if(has('leaf')||has('pot'))bonus.push(['Botanical',30]);if(has('stool'))bonus.push(['Off the stool',20]);if(has('desk')||has('type'))bonus.push(['Off the desk',30]);
    const u=Math.max(0,...g.fans.map(f=>f.u));if(u>=7)bonus.push(['Into the wind',10]);if(bin.p[2]<-3.7)bonus.push(['Long shot',10]);if(vac)bonus.push(['Moving bin',10]);
    g.streak++;const m=Math.min(5,1+Math.floor(g.streak/3));for(const[,v]of bonus)pts+=v;pts*=m;g.score+=pts;g.made++;g.got++;save.d.made++;save.d.seen[b.line]=2;save.d.streak=Math.max(save.d.streak,g.streak);
    play('bell',g.streak-1);ui.buzz([14,40,18]);const q=project([bin.p[0],bin.p[1]+.52,bin.p[2]]);ui.score(g,pts,bonus,m,q);after=.62;
    rec.f.push(...[]);rec.pts=pts;rec.bonus=bonus;rec.b=b;const val=pts/m+bonus.length*2;if(!best||val>best.val){rec.val=val;rec.keep=true;best=rec}
    const un=PAPERS.find(p=>p.need===save.d.made&&p.need);if(un)setTimeout(()=>ui.toast(`New paper: ${un.n}. It's in Paper, on the front page.`),900);save.put()}
  function missed(b){g.streak=0;const c=b.cross||[b.p[0]-bin.p[0],b.p[2]-bin.p[2],1];let why='Rimmed out';const cm=v=>Math.max(5,Math.round(Math.abs(v)*20)*5);const near=b.hits.some(x=>x==='bin:rim');
    if(!near){if(Math.abs(c[1])>Math.abs(c[0])*1.15)why=c[1]>0?`${cm(c[1])} cm short`:`${cm(c[1])} cm long`;else why=`${cm(c[0])} cm to the ${c[0]<0?'left':'right'}`}
    play('miss');if(g.mode==='run'){g.lives--;g.clean=false}after=g.mode==='run'&&g.lives<=0?.9:.42;ui.miss(g,why,project([b.p[0],b.p[1]+.18,b.p[2]]));trail.keep=true;save.put()}
  function next(){ // what happens once the paper has settled the matter
    const b=g.ball;g.ball=null;
    if(g.mode==='run'){if(g.lives<=0)return finish();if(g.got>=PER){g.got=0;const clean=g.clean;g.ch++;g.clean=true;if(clean&&g.lives<LIVES){g.lives++;ui.life(g)}return dip(()=>{setStage(chapter(g.ch,g.seed));ui.chapter(g,g.stage,g.ch+1,clean);ui.hud(g);newSheet();trail=[]})}}
    if(g.mode==='ten'){g.ch++;if(g.ch>=10)return finish();return dip(()=>{setStage(pages10[g.ch]);ui.hud(g);newSheet();trail=[]},.16)}
    newSheet()}
  function dip(cb){fadeTo=0;fadeCb=cb}
  function finish(){g.state='over';over=0;hero=null;const k=g.mode==='run'?'best':'ten';let isBest=false,prev=0;if(g.mode==='run'){prev=save.d.best;isBest=g.score>prev;if(isBest){save.d.best=g.score}save.d.far=Math.max(save.d.far,g.ch+1)}else{const d=day();if(save.d.tenDay!==d){save.d.tenDay=d;save.d.ten=0}prev=save.d.ten;isBest=g.score>prev;if(isBest)save.d.ten=g.score}save.d.runs++;save.put();
    replay=best&&best.f.length>8?{r:best,t:0,shot:0}:null;if(replay){g.balls=[];g.set=R.ready(best.set)?best.set:g.set;setStage(best.stage);if(R.ready(best.set))g.set=best.set}setTimeout(()=>{play(isBest?'best':'carriage')},250);ui.results(g,{isBest,prev,replay:!!replay,bonus:best?.bonus||[]})}
  // ── input ──
  const inp={
    down(x,y,id,t=performance.now()){if(g.paused)return;if(g.state==='sheet'&&hero&&!ptr){ptr={id,x,y,s:[[x,y,t]],x0:x,y0:y};if(hero.crush<0){hero.crush=0;play('crumple');ui.buzz(18)}ui.hold(true)}else if(!ptr)ptr={id,look:1,x,y}},
    move(x,y,id,t=performance.now()){gaze=[x/view.w*2-1,1-y/view.h*2];if(!ptr||ptr.id!==id)return;ptr.x=x;ptr.y=y;if(ptr.look)return;ptr.s.push([x,y,t]);while(ptr.s.length>3&&t-ptr.s[0][2]>140)ptr.s.shift();if(hero){const r=restNdc(),dx=(x-ptr.x0)/view.w*2,dy=-(y-ptr.y0)/view.h*2;hero.at=[clamp(r[0]+dx,-.85,.85),clamp(r[1]+dy,-.85,.15)]}},
    up(x,y,id,t=performance.now()){if(!ptr||ptr.id!==id)return;const p=ptr;ptr=null;if(p.look)return;ui.hold(false);const b=[x,y,t],a=p.s.find(a=>t-a[2]<130&&t-a[2]>14)||[...p.s].reverse().find(a=>t-a[2]>14)||p.s[0],dt=Math.max(12,b[2]-a[2])/1000,vx=(b[0]-a[0])/dt,vy=(b[1]-a[1])/dt,sp=Math.hypot(vx,vy);
      if(vy>-220||p.y0-y<18||hero==null){if(hero){hero.at=null;ui.nudge('Flick up, towards the bin.')}return}flick(vx,vy,sp,p)},
    cancel(id){if(ptr&&(id==null||ptr.id===id)){ptr=null;if(hero)hero.at=null;ui.hold(false)}},
    key(k,on){if(g.paused||g.state!=='sheet'||!hero)return false;if(k==='left'||k==='right'){inp[k]=on;if(on)aimShown=1;return true}if(k==='go'){if(on){if(charge<0){charge=0;aimShown=1;if(hero.crush<0){hero.crush=0;play('crumple')}}}else if(charge>=0){const F=.62+charge*.76;charge=-1;ui.gauge(-1);aimShown=0;toss(bin.p[0]+keyAim,F)}return true}return false},
    get busy(){return!!ptr&&!ptr.look}
  };
  function flick(vx,vy,sp,p){const from=hero.p,o=project(from),rim=project([bin.p[0],bin.p[1]+P.BIN.h,bin.p[2]]);const ratio=clamp(vx/-vy,-1.6,1.6),sx=o[0]+ratio*(o[1]-rim[1]);
    // follow the flick across the screen to the bin's distance
    const perPx=(()=>{const a=project([bin.p[0]+.5,bin.p[1]+P.BIN.h,bin.p[2]]);return .5/Math.max(1,a[0]-rim[0])})(),X=clamp(bin.p[0]+(sx-rim[0])*perPx,-2,2);
    if(!save.d.thrown)ideal=clamp(sp,480,3600); // whatever comes naturally the first time is the right strength
    const e=Math.log(sp/ideal),dz=.20,k=Math.sign(e)*Math.max(0,Math.abs(e)-dz),F=clamp(Math.exp(.62*k),.55,1.9);
    // everyone flicks at their own speed; learn it when the air is not asking for more
    if(!g.fans.some(f=>Math.abs(f.dir[2])>.6)){ideal=clamp(mix(ideal,sp,save.d.thrown<4?.30:.10),480,3600);save.d.flick=ideal}
    const s=p.s,m=s[s.length>>1],a=s[0],bow=m?((m[0]-a[0])*-vy+(m[1]-a[1])*vx)/Math.max(200,Math.hypot(vx,vy))/60:0;lastV={X,F,sp,e};toss(X,F,clamp(bow,-1,1))}
  // ── dust and ribbons: the wind, made visible ──
  function dust(){if(mot.length)return;for(let i=0;i<R.NM;i++)mot.push({p:[rnd(-2.2,2),rnd(.1,2.3),rnd(-4.9,-.9)],v:[0,0,0],s:rnd(.0011,.0028),k:rnd(.35,1),l:rnd(0,8),sd:rnd(0,99)})}
  function dustStep(dt){const F=windOf(),D=R.motes;for(let i=0;i<mot.length;i++){const m=mot[i];m.l-=dt;const a=P.wind(F,m.p,g.time,.8);const t=g.time*.3+m.sd;m.v[0]=damp(m.v[0],a[0]*.8+Math.sin(t)*.03,7,dt);m.v[1]=damp(m.v[1],a[1]*.8+Math.cos(t*1.3)*.02-.006,7,dt);m.v[2]=damp(m.v[2],a[2]*.8+Math.sin(t*.7)*.03,7,dt);m.p=add(m.p,m.v,dt);
      if(m.l<0||m.p[0]>2.25||m.p[0]<-2.25||m.p[1]<.02||m.p[1]>2.6||m.p[2]>.1||m.p[2]<-5.1){const f=g.fans.length&&i%5<2?g.fans[i%g.fans.length]:null;if(f){const r=Math.sqrt(Math.random())*.19,an=rnd(0,6.28),b=norm(cross([0,1,0],f.dir)),c=cross(f.dir,b);m.p=add(add(add(f.hub,f.dir,.07),b,Math.cos(an)*r),c,Math.sin(an)*r);m.v=mul(f.dir,f.cu*.6);m.l=rnd(.5,1.6);m.k=rnd(.7,1.3)}else{m.p=[rnd(-2.2,2),rnd(.1,2.3),rnd(-4.9,-.9)];m.v=[0,0,0];m.l=rnd(4,12);m.k=rnd(.35,1)}}
      const f=Math.min(1,m.l*3);D.set([m.p[0],m.p[1],m.p[2],m.s,m.v[0],m.v[1],m.v[2],m.k*f],i*8)}
    // the last throw, drawn in the air, so the next can be better
    if(trail.length>1&&(trail.keep||g.state==='fly')&&save.d.trail){const n=Math.min(46,trail.length);for(let i=0;i<n;i++){const p=trail[Math.floor(i*(trail.length-1)/(n-1||1))];D.set([p[0],p[1],p[2],.0042,0,0,0,20+(g.state==='fly'?0:14*(1-i/n*.3))],i*8)}}}
  function ribbons(){rib=[];g.fans.forEach((f,i)=>{for(let k=0;k<3;k++){const n=[];for(let j=0;j<R.RS;j++)n.push({p:[f.hub[0],f.hub[1]-.1-j*.02,f.hub[2]],o:null});rib.push({f,k,n})}});rib.length=Math.min(rib.length,R.RN)}
  function ribStep(dt){dt=Math.min(dt,.033);if(dt<=0)return;const F=windOf(),D=R.ribD,sg=.021;rib.forEach((r,ri)=>{const f=r.f,b=norm(cross([0,1,0],f.dir)),c=cross(f.dir,b),an=-Math.PI/2+(r.k-1)*.62,rr=.128;const a=add(add(add(f.hub,f.dir,.050),b,Math.cos(an)*rr),c,Math.sin(an)*rr);const N=r.n;N[0].p=a;
      for(let s=0;s<2;s++){const h=dt/2;for(let j=1;j<N.length;j++){const n=N[j];n.o=n.o||[...n.p];const w=P.wind(F,n.p,g.time*1.4+ri,1.6),v=mul(sub(n.p,n.o),1/h),q=sub(w,v),fl=Math.sin(g.time*(16+f.cu*4)-j*.9+ri*2)*f.cu*(1.2+j*.22),ac=[q[0]*9+c[0]*fl+b[0]*fl*.5,q[1]*9-9.8+c[1]*fl,q[2]*9+c[2]*fl+b[2]*fl*.5];const o=n.p;n.p=add(add(n.p,mul(sub(n.p,n.o),.985)),ac,h*h);n.o=o}
        for(let it=0;it<5;it++)for(let j=1;j<N.length;j++){const u=N[j-1],n=N[j],d=sub(n.p,u.p),l=len(d)||1e-6,e=(l-sg)/l;if(j===1)n.p=add(n.p,d,-e);else{u.p=add(u.p,d,e*.5);n.p=add(n.p,d,-e*.5)}}}
      for(let j=0;j<N.length;j++){const p=N[j].p,t=norm(sub(N[Math.min(j+1,N.length-1)].p,N[Math.max(j-1,0)].p));let w=cross(t,f.dir);w=len(w)<.1?b:norm(w);w=norm(add(w,b,.6));const nn=norm(cross(t,w)),hw=.0052;for(let e=0;e<2;e++)D.set([...add(p,w,e?hw:-hw),0,...nn,r.k],((ri*R.RS+j)*2+e)*8)}})}
  // ── camera ──
  function camera(dt){const T=g.time,a=view.w/view.h,wide=.98,need=2*Math.atan(Math.tan(wide*.5*.62)/Math.max(.46,a));let eye,look,fov,f,ap,k=4,sh=[0,0];const aside=tall()?[0,.44]:[.42,0]; // the lens slides over so the sheet of paper never hides the subject
    const B=[bin.p[0],bin.p[1]+.2,bin.p[2]];
    if(g.state==='menu'){const s=T*.06;eye=[-.22+Math.sin(s)*.38,1.06+Math.sin(s*.7)*.10,tall()?-.36:-.66];look=tall()?[-.30,.64,bin.p[2]]:[-.26,.62,bin.p[2]];fov=tall()?1.16:.84;sh=aside;f=len(sub(eye,add(bin.p,[0,.3,0])));ap=.022;k=1.6}
    else if(replay){const r=replay.r,n=r.f.length,sc=replay.shot%3,p=replay.p||r.f[0].p,b=r.f[Math.min(n-1,replay.i|0)].b,up=clamp((p[1]-.5)/1.3);sh=aside;
      if(sc===0){eye=[b[0]+1.25,1.02,b[2]+1.75];look=lerp([b[0]*.5,.78,b[2]+.75],add(b,[0,.42,.1]),1-up)}else if(sc===1){eye=add(b,[-.62,.30,1.02]);look=add(b,[0,.42+.34*up,-.05])}else{eye=add(b,[.10,1.45,.52]);look=add(b,[0,.24,0])}
      fov=tall()?1.12:.86;f=Math.max(.3,len(sub(eye,p)));ap=sc===0?.018:.026;k=replay.cut?999:7;replay.cut=0}
    else{const by=g.stage?bin.p[2]:-3;eye=[...EYE];look=[bin.p[0]*.55,tall()?.72:.43,by];fov=tall()?clamp(need,.9,1.34):clamp(.80+(1.78-a)*.22,.72,1.0);const b=g.ball;
      // a wide enough view for bin and fans both
      const fx=Math.max(0,...g.fans.map(q=>Math.abs(q.x-look[0])));if(tall()){const w=2*Math.atan((fx+.22)/(EYE[2]-(-2.4)));fov=clamp(2*Math.atan(Math.tan(w/2)/a),fov,1.42)}
      if(b&&!b.done){const u=clamp(b.t/.9);eye=add(eye,[bin.p[0]*.18*u,.02*u,-.34*u]);look=lerp(look,[b.p[0]*.5+bin.p[0]*.5,look[1]+clamp((b.p[1]-1)*.14,-.05,.16),by],u*.8);fov*=1-.10*u;k=5}else if(b)k=3;
      if(!('ontouchstart'in window))eye=add(eye,[gaze[0]*.035,gaze[1]*.018,0]);eye=add(eye,[Math.sin(T*.5)*.004,Math.sin(T*.83)*.004,0]);
      const h=hero,df=len(sub(eye,B));f=h&&g.state==='sheet'&&h.crush<0?1.05:h&&g.state==='sheet'?mix(1.05,df,clamp(h.crush*1.6)):b?Math.max(1,mix(df,len(sub(eye,b.p)),.35)):df;ap=h&&g.state==='sheet'&&h.crush<0?.011:.016}
    if(over&&!replay){ap=.03}
    const e=k>=999?1:1-Math.exp(-k*dt);cam.eye=lerp(cam.eye,eye,e);cam.look=lerp(cam.look,look,e);cam.fov=mix(cam.fov,fov,e);cam.sh=[mix(cam.sh[0],sh[0],e),mix(cam.sh[1],sh[1],e)];cam.f=mix(cam.f,f,1-Math.exp(-9*dt));cam.ap=mix(cam.ap,ap,1-Math.exp(-5*dt))}
  // ── every frame ──
  function step(dt){view=ui.view();fade=fade+(fadeTo-fade)*(1-Math.exp(-(fadeTo?7:13)*dt));if(fadeCb&&fade<.04){const f=fadeCb;fadeCb=null;f();fadeTo=1}
    if(g.paused){return}let ts=1;const b=g.ball;
    if(b&&!b.done&&g.state==='fly'){const d=Math.hypot(b.p[0]-bin.p[0],b.p[2]-bin.p[2]),y=b.p[1]-bin.p[1]-P.BIN.h,big=g.mode==='run'&&g.lives===1||g.streak>=5||g.got===PER-1&&g.mode==='run';if(big&&b.v[1]<0&&y<.42&&y>-.05&&d<.5&&!save.d.calm)slow=Math.min(1,slow+dt*9);else slow=Math.max(0,slow-dt*4)}else slow=Math.max(0,slow-dt*4);ts=mix(1,.30,slow);g.scale=ts;dt*=ts;g.time+=dt;g.t+=dt;
    if(replay)return replayStep(dt);
    moveSet(dt);W.fans=windOf();
    acc=Math.min(acc+dt,.06);while(acc>=P.DT){acc-=P.DT;W.t+=P.DT;for(const q of g.balls)if(!q.asleep){P.step(q,W);if(q.inBin)keepIn(q);if(q===g.ball)watch(q)}}
    if(b){if(rec&&!rec.end&&g.state==='fly'){rec.f.push({p:[...b.p],q:[...b.q],b:[...bin.p],y:g.fans.map(f=>f.cy),t:b.t});if(b.done&&(b.asleep||rec.f.length>420))rec.end=1}
      if(!b.done){const l=trail[trail.length-1];if(!l||len(sub(l,b.p))>.055)trail.push([...b.p])}
      if(b.morph!=null){b.morph+=dt/.36;if(b.morph>=1){b.morph=null}}
      if(b.done&&g.state==='fly'){after-=dt/ts;if(after<=0&&!fadeCb){hero=null;const c=g.ball;if(rec&&!rec.end)rec.end=0;next()}}}
    // keyboard aim
    if(g.state==='sheet'){if(inp.left)keyAim-=dt*.55;if(inp.right)keyAim+=dt*.55;keyAim=clamp(keyAim,-1.4,1.4);if(charge>=0){charge+=dt*.85*(g.cd||1);if(charge>1){charge=1;g.cd=-1}if(charge<0){charge=0;g.cd=1}ui.gauge(charge)}if(aimShown){const q=project([bin.p[0]+keyAim,bin.p[1]+P.BIN.h,bin.p[2]]);ui.aim(q)}else ui.aim(null)}else ui.aim(null);
    pose(dt);let near=0;for(const f of g.fans)near=Math.max(near,f.cu);fanSound(g.state==='menu'?near*.5:near)}
  const keepIn=q=>{const x=q.p[0]-bin.p[0],z=q.p[2]-bin.p[2],r=Math.hypot(x,z),y=q.p[1]-bin.p[1],m=P.BIN.rb+(P.BIN.rt-P.BIN.rb)*clamp(y/P.BIN.h)-P.R-.002;if(y<P.BIN.h-.02&&r>m&&r>0){q.p[0]=bin.p[0]+x/r*m;q.p[2]=bin.p[2]+z/r*m}if(q.p[1]<bin.p[1]+.011+P.R*.7){q.p[1]=bin.p[1]+.011+P.R*.7;if(q.v[1]<0)q.v[1]=0}};
  function replayStep(dt){const r=replay,n=r.r.f.length;moveFan(dt,r);const sp=r.shot%3===0?.75:r.shot%3===1?.42:.36;r.t+=dt*sp*60;const from=r.shot%3===0?0:Math.max(0,cutAt(r.r)-(r.shot%3===1?34:26));r.i=Math.min(n-1,from+r.t);const a=r.r.f[r.i|0],b=r.r.f[Math.min(n-1,(r.i|0)+1)],k=r.i%1;r.p=lerp(a.p,b.p,k);r.q=Q.slerp(a.q,b.q,k);bin.p=[...a.b];if(r.i>=Math.min(n-1,cutAt(r.r)+44)&&r.t>30||r.i>=n-1&&r.t>50){r.shot++;r.t=0;r.cut=1}}
  const cutAt=r=>{if(r.cut!=null)return r.cut;const y=P.BIN.h;let k=r.f.length-1;for(let i=0;i<r.f.length;i++)if(r.f[i].p[1]<r.f[i].b[1]+y&&i>8){k=i;break}return r.cut=k};
  function moveFan(dt,r){for(let i=0;i<g.fans.length;i++){const f=g.fans[i],a=r.r.f[Math.min(r.r.f.length-1,r.i|0)];f.cu=damp(f.cu,f.u,2,dt);if(a&&a.y[i]!=null)f.cy=a.y[i];f.dir=dirOf(f.cy,f.tilt);f.q=headQ(f.dir);const w=f.cu*14+8;f.spin=(f.spin+w*dt*.5)%(Math.PI*2);f.sweep=w*dt*.35}for(let i=0;i<2;i++){bin.tilt[i]*=.9}}
  // ── what to draw ──
  const low=(b)=>{let m=0;const mt=Q.mat(b.q);for(const h of R.kinds[b.kind].hull){const y=mt[1]*h[0]+mt[4]*h[1]+mt[7]*h[2];if(y<m)m=y}return-m};
  const ribK=[[.62,.045,.03],[.75,.70,.58],[.05,.20,.42]].flat();
  function scene(dt){camera(dt);dustStep(g.paused?0:Math.min(dt,.05)*g.scale);if(!g.paused)ribStep(dt*g.scale);const balls=[];
    const put=(b,p,q)=>{const deep=b.inBin?clamp((bin.p[1]+P.BIN.h-p[1])/P.BIN.h):0;let y=p[1],fl=0;if(!b.inBin){if(b.low==null||!b.asleep)b.low=low({q,kind:b.kind});const base=p[1]<.12?0:p[1]>.74&&p[1]<.86&&Math.abs(p[0])<.95&&p[2]>-.82?.762:-1;if(base>=0){y=Math.max(y,base+b.low-.002);fl=base}else fl=-1}if(b===g.ball&&!b.done)b.lit=1;else if(b.lit)b.lit=Math.max(0,b.lit-.04);balls.push({vp:[p[0],y,p[2]],lit:(b.lit||(replay&&!b.inBin?1:0))*({night:2.0,dusk:.8}[g.set]||.25),q,kind:b.kind,page:b.page,deep,fy:fl,blob:fl>=0&&!b.inBin?clamp(1-(p[1]-fl-.02)/.09):0})};
    let H=null;const moving=[];
    if(replay){const b=replay.r.b;put({kind:b.kind,page:b.page,inBin:replay.p&&replay.p[1]<bin.p[1]+.3&&Math.hypot(replay.p[0]-bin.p[0],replay.p[2]-bin.p[2])<.15},replay.p||replay.r.f[0].p,replay.q||replay.r.f[0].q);if(replay.p)moving.push(replay.p)}
    else for(const b of g.balls){if(b===g.ball&&b.morph!=null){H={kind:b.kind,page:-1,frame:smooth(.02,1,clamp(b.morph))*(R.frames-1),flat:1-smooth(0,.16,clamp(b.morph)),p:b.p,q:b.q,s:1,curl:[0,0,0,0]};continue}put(b,b.p,b.q);if(b===g.ball&&!b.inBin)moving.push(b.p)}
    if(hero&&g.state==='sheet')H={kind:hero.kind,page:-1,frame:hero.frame,flat:hero.flat,p:hero.p,q:hero.q,s:1,curl:hero.curl};
    const bq=Q.mul(Q.axis([1,0,0],clamp(bin.tilt[0],-.12,.12)),Q.axis([0,0,1],clamp(bin.tilt[1],-.12,.12)));let gust=[0,0,0];for(const a of P.wind(windOf(),[-1.5,.9,-4.3],g.time,0).entries())gust[a[0]]=clamp(a[1],-2,2);
    return{eye:cam.eye,look:cam.look,fov:cam.fov,shift:cam.sh,focus:cam.f,ap:cam.ap,set:g.set,time:g.time,bin:{p:bin.p,q:bq},vac,fans:g.fans,balls,hero:H,moving,ribbons:rib.length,ribbonK:ribK,motes:1,gust,fade:smooth(0,1,fade),close:!!replay||g.state==='menu',tint:[1,1,1]}}
  // ── modes ──
  const api={g,step,scene,inp,project,practice,get bin(){return bin},get hero(){return hero},get ideal(){return ideal},get last(){return lastV},cam,
    menu(){replay=null;g.mode='menu';g.state='menu';g.ball=null;hero=null;g.balls=[];trail=[];g.paused=false;setStage({...CHAPTERS[1],set:g.menuSet||'day',bin:[.12,-2.75],fans:[{...CHAPTERS[1].fans[0],z:-2.95,osc:.45,rate:.5}]});for(const f of g.fans)f.cu=f.u*.7;litter();fade=0;fadeTo=1},
    run(){start('run');g.seed=1+Math.random()*1e6|0;setStage(chapter(0,g.seed));ui.chapter(g,g.stage,1);ui.hud(g);newSheet()},
    ten(){start('ten');pages10=ten();setStage(pages10[0]);ui.chapter(g,{t:"Today's Ten",s:'Ten sheets, ten setups, the same for everyone today.'},0);ui.hud(g);newSheet()},
    free(){start('free');api.setup();ui.hud(g);newSheet()},
    setup(){const p=practice,z=-p.dist+.05,F=p.u<=.1?[]:[p.from==='ahead'?{x:0,z:z-.95,yaw:-Math.PI/2,tilt:.1,u:p.u*.6,osc:p.osc*.6,rate:.9}:p.from==='left'?{x:-.74,z:z+.55,yaw:0,tilt:.2,u:p.u,osc:p.osc,rate:.9}:{x:.86,z:z+.55,yaw:Math.PI,tilt:.2,u:p.u,osc:p.osc,rate:.9}];setStage({t:'Practice',s:'',set:p.set,bin:[0,z],fans:F});if(R.ready(p.set))g.set=p.set},
    pause(p){g.paused=p;if(p)inp.cancel()},setPaper(){},forceStage(s){setStage(s)},toss,idealFor:()=>idealFor(hero.p),crushNow(){if(hero&&hero.crush<0)hero.crush=0},fast(n,dt=1/60){for(let i=0;i<n;i++)step(dt)}};
  function start(m){replay=null;best=null;rec=null;Object.assign(g,{mode:m,score:0,streak:0,lives:LIVES,ch:0,got:0,made:0,thrown:0,clean:true,paused:false,ball:null});g.balls=g.balls.filter(b=>!b.inBin);W.balls=g.balls;trail=[];pageNo=0;keyAim=0;fade=0;fadeTo=1}
  function litter(){if(!g.inked){g.inked=1;for(let i=0;i<4;i++){drawPage(i*7+1,'typed',i+1);R.setPage(20+i,small(R.cellW,R.cellH))}}for(let i=0;i<5;i++){const a=i*1.9+.6,r=.34+.12*(i%3),k=i%R.kinds.length;const b=P.ball([bin.p[0]+Math.cos(a)*r+.1,.034,bin.p[2]+Math.sin(a)*r*.9+.12],[0,0,0],{hull:R.kinds[k].hull,kind:k,page:20+i%4,q:Q.norm([Math.sin(i*3),Math.cos(i*5),Math.sin(i*7),.4])});b.asleep=true;g.balls.push(b)}for(let i=0;i<5;i++){const k=i%R.kinds.length,b=P.ball([bin.p[0]+Math.cos(i*2.4)*.055,.05+i*.052,bin.p[2]+Math.sin(i*2.4)*.055],[0,0,0],{hull:R.kinds[k].hull,kind:k,page:20+i%4,q:Q.norm([Math.cos(i*3),Math.sin(i*5),Math.cos(i*7),.3])});b.inBin=true;b.asleep=true;g.balls.push(b)}W.balls=g.balls}
  return api;
}
