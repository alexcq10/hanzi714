import {makeGL,QUAD} from './gl.js';import * as S from './shade.js';import * as P from './post.js';import {M,Q,add,sub,mul,cross,norm,clamp,mix,smooth,len,rng} from './vec.js';import {FAN} from './physics.js';
const WALL=0,WALNUT=1,CORK=2,PLAIN=3,ATLAS=4,FLOOR=5,METAL=6,LEAF=7,STREET=8,PAPER=9,SHADE=10,BULB=11,DBULB=12;
export const CELLS=24;
export async function makeRenderer(canvas,A,q){ // A: everything loaded
  const G=makeGL(canvas);if(!G)return null;const gl=G.gl,J=A.models,B=A.bin,OCC=q.occ||22;
  // ── meshes ──
  const parts={};for(const k in J.parts){const p=J.parts[k],va=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(B,p.v,p.n*24),gl.STATIC_DRAW);const at=(i,n,t,nr,o)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,nr,24,o)};at(0,4,gl.UNSIGNED_SHORT,false,0);at(1,2,gl.UNSIGNED_SHORT,true,8);at(2,2,gl.UNSIGNED_SHORT,true,12);at(3,4,gl.BYTE,true,16);at(4,4,gl.UNSIGNED_BYTE,true,20);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(B,p.i,p.tris*3),gl.STATIC_DRAW);parts[k]={...p,va,all:p.tris*3}}
  gl.bindVertexArray(null);
  // ── paper grids ──
  const grid=(w,h)=>{const v=new Uint16Array(w*h*2),ix=[];for(let j=0;j<h;j++)for(let i=0;i<w;i++){v[(j*w+i)*2]=i;v[(j*w+i)*2+1]=j;if(i<w-1&&j<h-1){const a=j*w+i;ix.push(a,a+1,a+w+1,a,a+w+1,a+w)}}const b=gl.createBuffer(),e=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);gl.bindVertexArray(null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);return{b,e,n:ix.length}};
  const mk=(g,inst)=>{const va=gl.createVertexArray();gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,g.b);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.UNSIGNED_SHORT,false,4,0);if(inst){gl.bindBuffer(gl.ARRAY_BUFFER,inst);for(let i=0;i<3;i++){gl.enableVertexAttribArray(1+i);gl.vertexAttribPointer(1+i,4,gl.FLOAT,false,48,i*16);gl.vertexAttribDivisor(1+i,1)}}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.e);gl.bindVertexArray(null);return{va,n:g.n}};
  const W=J.paper,gF=grid(W.w,W.h),gL=grid(W.lw,W.lh),gS=grid(W.w/4,W.h/4),half={ifmt:gl.RGBA16F,fmt:gl.RGBA,type:gl.HALF_FLOAT,min:gl.NEAREST,mag:gl.NEAREST};
  const kinds=W.kinds.map(k=>{const ib=gl.createBuffer(),data=new Float32Array(12*48);gl.bindBuffer(gl.ARRAY_BUFFER,ib);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);const h=new Float32Array(B,k.hull,k.nh*3);return{full:G.tex(W.w,W.h,{...half,data:new Uint16Array(B,k.full,W.w*W.h*4)}),anim:G.tex(W.lw,W.lh*W.frames,{...half,data:new Uint16Array(B,k.lo,W.lw*W.lh*W.frames*4)}),ib,data,n:0,near:mk(gF,ib),far:mk(gS,ib),hull:Array.from({length:k.nh},(_,i)=>[h[i*3],h[i*3+1],h[i*3+2]])}});
  const heroHi=mk(gF),heroLo=mk(gL);
  // ── pictures ──
  const T={};for(const[k,o]of Object.entries({oak:{srgb:1,repeat:1},oak_n:{repeat:1},walnut:{srgb:1,repeat:1},walnut_n:{repeat:1},wall_n:{repeat:1},cork:{srgb:1,repeat:1},cork_n:{repeat:1},atlas:{srgb:1},crease:{repeat:1},street:{srgb:1},street2:{srgb:1},sun:{mips:0},soft:{mips:0},lut:{mips:0}})){T[k]=G.image(A.img[k],o)}
  const sets={};const addSet=(k,s,lm,env,pr)=>{sets[k]={...s,lm:G.image(lm,{mips:0}),env:G.image(env,{mips:0}),probe:G.vol(9,6,90,pr)}};
  const white=G.tex(1,1,{data:new Uint8Array([255,255,255,255])});
  const cellW=340,cellH=481,pages=G.tex(cellW*6,cellH*4,{ifmt:gl.SRGB8_ALPHA8,mips:1,min:gl.LINEAR_MIPMAP_LINEAR});let hero=null;
  const setHero=c=>{if(hero)gl.deleteTexture(hero.t);hero=G.image(c,{srgb:1})};
  const setPage=(i,c)=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,pages.t);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texSubImage2D(gl.TEXTURE_2D,0,(i%6)*cellW,(i/6|0)*cellH,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D)};
  // ── programs ──
  const C=S.COMMON,def=(...a)=>a.map(x=>'#define '+x).join('\n'),oc='OCC '+OCC,pg={};
  const scene=(m,...f)=>{const k=m+f.join();return pg[k]||(pg[k]=G.prog(S.VS,C+S.FS,def(oc,'MAT '+m,...f)))};
  for(const m of[WALL,WALNUT,CORK,PLAIN,ATLAS,FLOOR,METAL,LEAF,PAPER,SHADE,BULB,DBULB])scene(m,'STATIC');scene(LEAF,'STATIC','TWO');for(const m of[PLAIN,METAL,ATLAS,WALNUT])scene(m);scene(PLAIN,'TWO');scene(PLAIN,'TWO','GHOST');scene(STREET);
  const depth=G.prog(S.VS,S.DEPTH_FS,def('MAT 3')),pIn=G.prog(S.PVS,C+S.PFS,def(oc,'INST')),pHi=G.prog(S.PVS,C+S.PFS,def(oc)),pAn=G.prog(S.PVS,C+S.PFS,def(oc,'ANIM')),dIn=G.prog(S.PVS,S.PDFS,def('INST')),dHi=G.prog(S.PVS,S.PDFS),dAn=G.prog(S.PVS,S.PDFS,def('ANIM')),blob=G.prog(S.BLOB_VS,S.BLOB_FS),rib=G.prog(S.RIB_VS,C+S.RIB_FS,def(oc)),dust=G.prog('#define OCC 1\n'+C.replace(/vec3 bump[\s\S]*/,'')+S.DUST_VS,S.DUST_FS);
  const fx={half:G.prog(QUAD,P.HALF_FS),dof:G.prog(QUAD,P.DOF_FS,def('TAPS '+(q.dofTaps||44),'STEPR '+(q.dofTaps?'2.4':'1.75'))),down:G.prog(QUAD,P.DOWN_FS),up:G.prog(QUAD,P.UP_FS),beam:G.prog(QUAD,C.replace(/vec3 bump[\s\S]*/,'')+P.BEAM_FS,def('OCC 1')),blur:G.prog(QUAD,P.BLUR_FS),film:G.prog(QUAD,P.FILM_FS),copy:G.prog(QUAD,P.COPY_FS)};
  // ── shadow maps ──
  const sunSt=G.shadow(2048),sunDy=G.shadow(q.low?768:1280),B1=new Float32Array([.5,0,0,0,0,.5,0,0,0,0,.5,0,.5,.5,.5,1]);
  const sunView=(dir,c,r,near)=>{const e=add(c,dir,6);return M.mul(M.ortho(r,r,near,12),M.look(e,c,Math.abs(dir[1])>.9?[1,0,0]:[0,1,0]))};
  // ── little moving buffers ──
  const ribB=gl.createBuffer(),ribE=gl.createBuffer(),ribV=gl.createVertexArray(),RN=6,RS=14,ribD=new Float32Array(RN*RS*2*8);{const ix=[];for(let r=0;r<RN;r++)for(let i=0;i<RS-1;i++){const a=(r*RS+i)*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}gl.bindVertexArray(ribV);gl.bindBuffer(gl.ARRAY_BUFFER,ribB);gl.bufferData(gl.ARRAY_BUFFER,ribD,gl.DYNAMIC_DRAW);for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16)}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ribE);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW)}
  const qb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
  const inst=(n,k)=>{const va=gl.createVertexArray(),b=gl.createBuffer(),d=new Float32Array(n*4*k);gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW);for(let i=0;i<k;i++){gl.enableVertexAttribArray(1+i);gl.vertexAttribPointer(1+i,4,gl.FLOAT,false,16*k,i*16);gl.vertexAttribDivisor(1+i,1)}return{va,b,d}};
  const blobs=inst(64,1),NM=q.low?120:260,motes=inst(NM,2);
  gl.bindVertexArray(null);
  // ── buffers the size of the screen ──
  let rt=null,sizeKey='';const size=(w,h,o)=>{const k=[w,h,o.msaa,o.dof,o.beam,o.refl].join();if(k===sizeKey)return;sizeKey=k;if(rt)for(const t of Object.values(rt))Array.isArray(t)?t.forEach(x=>x.free()):t&&t.free&&t.free();rt={ms:G.msaa(w,h,o.msaa),col:G.target(w,h),half:G.target(w/2,h/2)};if(!rt.ms.ok){rt.ms.free();rt.ms=null;rt.one=G.target(w,h,{depth:1})}if(o.dof)rt.dof=G.target(w/2,h/2);if(o.beam){rt.b1=G.target(w/4,h/4);rt.b2=G.target(w/4,h/4)}if(o.refl)rt.refl=G.target(w/2,h/2,{depth:1,mips:1});rt.bl=[];let a=w/4,b=h/4;for(let i=0;i<5&&Math.min(a,b)>6;i++){rt.bl.push(G.target(a,b));a/=2;b/=2}};
  let cur=null,stDone='';const occA=new Float32Array(OCC*4),occB=new Float32Array(OCC*4);
  const R={G,parts,sets,addSet,kinds,setHero,setPage,cellW,cellH,RN,RS,ribD,NM,motes:motes.d,stats:{},ready:k=>!!sets[k],
    frame(s,w,h,o){
      const L=sets[s.set],t0=performance.now();if(!L)return;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}size(w,h,o);
      const asp=w/h,V=M.look(s.eye,s.look,s.up||[0,1,0]),Pm=M.persp(s.fov,asp,.06,16,s.shift),VP=M.mul(Pm,V);
      const sd=mul(L.sunDir,-1),sSt=sunView(sd,[0,1.1,-2.1],3.3,.1),sDy=sunView(sd,[0,.7,-2.75],1.75,.1);
      // who is standing in whose light
      let n=0;const occ=(a,b,r,k=1)=>{if(n>=OCC)return;occA.set([...a,r],n*4);occB.set([...b,k],n*4);n++};
      const bp=s.bin.p;occ([bp[0],bp[1]+.112,bp[2]],[bp[0],bp[1]+.252,bp[2]],.155,.95);if(s.vac)occ([s.vac.p[0]-.05,.05,s.vac.p[2]],[s.vac.p[0]+.05,.05,s.vac.p[2]],.13,.9);
      for(const f of s.fans){const[x,y,z]=f.base,H=f.hub;occ([x-.07,y-.012,z],[x+.07,y-.012,z],.085,f.stool?.8:.7);occ(add(H,f.dir,-.10),H,.085,.8);occ([x,y+.05,z],[x,y+.24,z],.02,.9);occ(H,add(H,[0,.001,0]),.17,.38);if(f.stool)for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;occ([x+Math.cos(a)*.105,.71,z+Math.sin(a)*.105],[x+Math.cos(a)*.19,.012,z+Math.sin(a)*.19],.0135,.95)}}
      if(s.hero)occ(s.hero.p,add(s.hero.p,[0,.0001,0]),mix(.031,.10,s.hero.flat)*(s.hero.s||1),mix(1,.55,s.hero.flat));for(const b of s.moving||[])occ(b,add(b,[0,.0001,0]),.031,1);
      const nearK=p=>smooth(-1.9,-.35,p[2])*smooth(.3,.8,p[1]),dynM=[],add_=(k,m,x={})=>dynM.push({k,m,...x});
      const binM=M.tr(bp,s.bin.q||null);add_('bin',binM);if(s.vac)add_('vac',M.tr(s.vac.p,Q.axis([0,1,0],s.vac.yaw||0)));
      for(const f of s.fans){if(f.stool)add_('stool',M.tr([f.base[0],0,f.base[2]]));add_('fanbase',M.tr(f.base,Q.axis([0,1,0],f.face)));const hm=M.tr(f.hub,f.q);add_('fanhead',hm);add_('blades',M.tr(f.hub,Q.mul(f.q,Q.axis([0,0,1],f.spin))),{f,blade:1})}
      // instances
      let nb=0;for(const k of kinds)k.n=0;for(const b of s.balls){const k=kinds[b.kind];if(k.n>=48)continue;k.data.set([b.vp[0],b.vp[1],b.vp[2],b.s||1,...b.q,b.page,0,b.deep||0,Math.max(nearK(b.vp),b.lit||0)],k.n*12);k.n++;if(b.blob&&nb<64){blobs.d.set([b.vp[0],b.fy+.0022,b.vp[2],b.blob],nb*4);nb++}}
      for(const k of kinds)if(k.n){gl.bindBuffer(gl.ARRAY_BUFFER,k.ib);gl.bufferSubData(gl.ARRAY_BUFFER,0,k.data,0,k.n*12)}
      // ── shadows ──
      gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);
      const drawDepth=(p,m,vp)=>{depth.use().set('uVP',vp).set('uM',m).set('uLo',p.lo).set('uSc',p.sc).set('uUV',[0,0,1,1]);gl.bindVertexArray(p.va);gl.drawElements(gl.TRIANGLES,p.all,gl.UNSIGNED_SHORT,0)};
      if(stDone!==s.set){stDone=s.set;G.bind(sunSt,gl.DEPTH_BUFFER_BIT);const p=parts.room;depth.use().set('uVP',sSt).set('uM',M.id()).set('uLo',p.lo).set('uSc',p.sc).set('uUV',[0,0,1,1]);gl.bindVertexArray(p.va);for(const m of p.mats)if(m.m!==BULB&&m.m!==DBULB)gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,m.start*2)}
      G.bind(sunDy,gl.DEPTH_BUFFER_BIT);if(L.sunCol[0]+L.sunCol[2]>.001){for(const d of dynM)drawDepth(parts[d.k],d.m,sDy);const S0=[W.w/4,W.h/4,4];for(const k of kinds)if(k.n){dIn.use().set('uVP',sDy).set('uShape',k.full);gl.uniform3iv(gl.getUniformLocation(dIn.p,'uGrid'),S0);gl.bindVertexArray(k.far.va);gl.drawElementsInstanced(gl.TRIANGLES,k.far.n,gl.UNSIGNED_SHORT,0,k.n)}if(s.hero)drawHero(s.hero,sDy,1)}
      gl.disable(gl.POLYGON_OFFSET_FILL);
      const amb={uEye:s.eye,uSunDir:sd,uSunCol:L.sunCol,uSoftPos:L.softPos,uSoftR:L.softR,uTime:s.time,uK:L.k,uEnvK:L.envK,uSunS:sSt,uSunD:sDy,uSunSt:sunSt.tex,uSunDy:sunDy.tex,uEnv:L.env,uProbe:L.probe,uOccA:occA,uOccB:occB,uOccN:n,uShadeGlow:L.shade,uExpo:L.expo,uOne:0};
      const texOf=(p,m)=>{switch(m){case WALL:p.set('uNor',T.wall_n);break;case WALNUT:p.set('uAlb',T.walnut).set('uNor',T.walnut_n);break;case CORK:p.set('uAlb',T.cork).set('uNor',T.cork_n);break;case ATLAS:p.set('uAlb',T.atlas);break;case FLOOR:p.set('uAlb',T.oak).set('uNor',T.oak_n);break;case STREET:p.set('uAlb',L.night?T.street2:T.street).set('uStreet',L.street);break;case BULB:p.set('uBulb',L.bulb);break;case DBULB:p.set('uBulb',L.dbulb)}};
      const drawPart=(p,mm,vp,dyn,eye,ghost)=>{gl.bindVertexArray(p.va);for(const m of p.mats){const two=m.m===LEAF||dyn&&dyn.blade,pr=dyn?ghost?scene(m.m,'TWO','GHOST'):two?scene(m.m,'TWO'):scene(m.m):m.m===LEAF?scene(m.m,'STATIC','TWO'):scene(m.m,'STATIC');pr.use().all(amb).set('uEye',eye).set('uVP',vp).set('uM',mm).set('uLo',p.lo).set('uSc',p.sc).set('uUV',m.uv).set('uWave',s.time).set('uGust',s.gust||[0,0,0]);texOf(pr,m.m);if(dyn){pr.set('uCtr',[mm[12],mm[13]+(dyn.k==='bin'?.18:dyn.k==='stool'?.4:.1),mm[14]]);if(ghost)pr.set('uAlpha',ghost)}else pr.set('uLM',L.lm).set('uSunM',T.sun).set('uSoftM',T.soft).set('uSunPick',L.sunPick).set('uSoftPick',L.softPick);if(m.m===FLOOR)pr.set('uRes',[w,h]).set('uReflOn',o.refl?1:0).set('uRefl',o.refl?rt.refl.tex:white);two?gl.disable(gl.CULL_FACE):gl.enable(gl.CULL_FACE);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,m.start*2)}};
      const drawDyn=(vp,eye,main)=>{for(const d of dynM){if(!d.blade){drawPart(parts[d.k],d.m,vp,d,eye);continue}
          // a turning fan smears: a few faint copies across the time the shutter is open
          const sw=clamp(d.f.sweep,0,1.45);if(sw<.10)drawPart(parts.blades,d.m,vp,d,eye);else{const N=main?Math.min(7,2+Math.ceil(sw*4.5)):3,a=1-Math.pow(1-clamp(.98-sw*.33,.5,.95),1/N*1.9);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false);for(let i=0;i<N;i++)drawPart(parts.blades,M.tr(d.f.hub,Q.mul(d.f.q,Q.axis([0,0,1],d.f.spin-sw*i/N))),vp,d,eye,a);gl.depthMask(true);gl.disable(gl.BLEND)}}
        gl.disable(gl.CULL_FACE);for(const k of kinds)if(k.n){pIn.use().all(amb).set('uEye',eye).set('uVP',vp).set('uShape',k.full).set('uPages',pages).set('uCrease',T.crease).set('uHero',hero||white).set('uNear',0);const hi=main&&!q.low&&s.close;gl.uniform3iv(gl.getUniformLocation(pIn.p,'uGrid'),hi?[W.w,W.h,1]:[W.w/4,W.h/4,4]);const g=hi?k.near:k.far;gl.bindVertexArray(g.va);gl.drawElementsInstanced(gl.TRIANGLES,g.n,gl.UNSIGNED_SHORT,0,k.n)}
        if(s.hero)drawHero(s.hero,vp,0,eye);
        if(s.ribbons){gl.bindBuffer(gl.ARRAY_BUFFER,ribB);gl.bufferSubData(gl.ARRAY_BUFFER,0,ribD);rib.use().all(amb).set('uEye',eye).set('uVP',vp).set('uKs',s.ribbonK);gl.bindVertexArray(ribV);gl.drawElements(gl.TRIANGLES,s.ribbons*(RS-1)*6,gl.UNSIGNED_SHORT,0)}
      };
      function drawHero(H,vp,sh,eye){const an=H.frame<W.frames-1||H.flat>0,k=kinds[H.kind],p=(sh?an?dAn:dHi:an?pAn:pHi).use();p.set('uVP',vp).set('uShape',an?k.anim:k.full).set('uFrame',H.frame).set('uFlat',H.flat).set('uCurl',H.curl||[0,0,0,0]).set('iPos',[...H.p,H.s||1]).set('iQ',H.q).set('iX',[H.page,H.flat,H.deep||0,nearK(H.p)]);gl.uniform3iv(gl.getUniformLocation(p.p,'uGrid'),an?[W.lw,W.lh,W.frames]:[W.w,W.h,1]);if(!sh)p.all(amb).set('uEye',eye).set('uPages',pages).set('uHero',hero||white).set('uCrease',T.crease).set('uNear',1);const g=an?heroLo:heroHi;gl.disable(gl.CULL_FACE);gl.bindVertexArray(g.va);gl.drawElements(gl.TRIANGLES,g.n,gl.UNSIGNED_SHORT,0)}
      // ── what the floorboards see ──
      if(o.refl){const e2=[s.eye[0],-s.eye[1],s.eye[2]],F=M.id();F[5]=-1;const vp=M.mul(VP,F);gl.clearColor(0,0,0,0);G.bind(rt.refl,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.frontFace(gl.CW);gl.colorMask(true,true,true,true);const sv=s.hero;if(sv&&sv.flat>.02)s.hero=null;amb.uOne=1;drawDyn(vp,s.eye,0);amb.uOne=0;s.hero=sv;gl.frontFace(gl.CCW);
        // anything drawn counts as fully there
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,rt.refl.tex.t);gl.generateMipmap(gl.TEXTURE_2D)}
      // ── the room ──
      const main=rt.ms||rt.one;gl.clearColor(0,0,0,12);G.bind(main,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.cullFace(gl.BACK);
      drawDyn(VP,s.eye,1);drawPart(parts.room,M.id(),VP,null,s.eye);gl.enable(gl.CULL_FACE);const st=parts.street;{const pr=scene(STREET).use();pr.all(amb).set('uVP',VP).set('uM',M.id()).set('uLo',st.lo).set('uSc',st.sc).set('uUV',st.mats[0].uv);texOf(pr,STREET);gl.disable(gl.CULL_FACE);gl.bindVertexArray(st.va);gl.drawElements(gl.TRIANGLES,st.all,gl.UNSIGNED_SHORT,0)}
      gl.disable(gl.CULL_FACE);gl.depthMask(false);gl.enable(gl.BLEND);
      if(nb){gl.blendFuncSeparate(gl.ZERO,gl.SRC_COLOR,gl.ZERO,gl.ONE);gl.bindBuffer(gl.ARRAY_BUFFER,blobs.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,blobs.d,0,nb*4);blob.use().set('uVP',VP);gl.bindVertexArray(blobs.va);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,nb)}
      if(s.motes){gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ZERO,gl.ONE);gl.bindBuffer(gl.ARRAY_BUFFER,motes.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,motes.d);dust.use().all(amb).set('uVP',VP).set('uPx',[2/w,2/h]);gl.bindVertexArray(motes.va);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,NM)}
      gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
      if(rt.ms){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,rt.ms.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,rt.col.f);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT])}
      const col=rt.ms?rt.col.tex:rt.one.tex;
      // ── lens ──
      const fmax=h/2*.030;G.bind(rt.half);fx.half.use().set('uT',col).set('uPx',[1/w,1/h]).set('uFocus',s.focus).set('uAp',s.ap*(o.dof?1:0));G.quad();
      if(o.dof){G.bind(rt.dof);fx.dof.use().set('uT',rt.half.tex).set('uPx',[1/rt.half.w,1/rt.half.h]).set('uMax',Math.min(fmax,15));G.quad()}
      let src=(o.dof?rt.dof:rt.half).tex;rt.bl.forEach((t,i)=>{G.bind(t);fx.down.use().set('uT',src).set('uPx',[1/src.w,1/src.h]).set('uFirst',i?0:.35);G.quad();src=t.tex});
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);for(let i=rt.bl.length-1;i>0;i--){G.bind(rt.bl[i-1]);const t=rt.bl[i].tex;fx.up.use().set('uT',t).set('uPx',[1/t.w,1/t.h]).set('uAlpha',.62);G.quad()}gl.disable(gl.BLEND);
      const beam=o.beam&&L.beam[0]+L.beam[2]>0;if(beam){G.bind(rt.b1);fx.beam.use().all(amb).set('uT',col).set('uIVP',M.inv(VP));G.quad();G.bind(rt.b2);fx.blur.use().set('uT',rt.b1.tex).set('uPx',[1/rt.b1.w,0]);G.quad();G.bind(rt.b1);fx.blur.use().set('uT',rt.b2.tex).set('uPx',[0,1/rt.b1.h]);G.quad()}
      G.bind(null);fx.film.use().set('uT',col).set('uDof',o.dof?rt.dof.tex:white).set('uBloom',rt.bl[0].tex).set('uBeam',beam?rt.b1.tex:white).set('uLut',T.lut).set('uRes',[w,h]).set('uBeamC',L.beam).set('uTint',s.tint||[1,1,1]).set('uExpo',L.expo*(s.expo??1)).set('uTime',s.time%60).set('uFade',s.fade??1).set('uHasDof',o.dof?1:0).set('uHasBeam',beam?1:0).set('uGrain',o.grain??.028);G.quad();
      R.VP=VP;R.stats.cpu=performance.now()-t0;
    }};
  return R;
}
