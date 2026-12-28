// How everything in the room catches the light.
export const COMMON=`
#define PI 3.14159265
uniform vec3 uEye,uSunDir,uSunCol,uSoftPos;uniform float uSoftR,uTime,uK,uEnvK,uShadeGlow,uExpo,uOne;
uniform mat4 uSunS,uSunD;uniform sampler2DShadow uSunSt,uSunDy;uniform sampler2D uEnv;uniform sampler3D uProbe;
uniform vec4 uOccA[OCC],uOccB[OCC];uniform int uOccN;
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 undo(vec3 q,float k){q=min(q,.9965);q*=q;return q*k/(1.-q);}
// room box, for reflections that line up with the walls
const vec3 BMIN=vec3(-2.3,0.,-5.2),BMAX=vec3(2.3,2.75,1.7),BC=vec3(0.,1.2,-2.4);
vec3 envLv(vec2 uv,float l){float s=exp2(-l);vec2 sz=vec2(s,s*.5),o=l<.5?vec2(0.):vec2(1.-2.*s,.5);vec2 h=vec2(.5/1024.,.5/1024.);vec2 q=clamp(o+uv*sz,o+h,o+sz-h);q.y/=.75;return texture(uEnv,q).rgb;}
vec3 env(vec3 r,vec3 p,float rough){vec3 a=(BMAX-p)/r,b=(BMIN-p)/r,m=max(a,b);float t=min(min(m.x,m.y),m.z);vec3 d=normalize(p+r*t-BC);
  vec2 uv=vec2(atan(d.x,-d.z)/(2.*PI)+.5,acos(clamp(d.y,-1.,1.))/PI);float l=clamp((rough-.08)*6.2,0.,4.),f=floor(l);return undo(mix(envLv(uv,f),envLv(uv,min(f+1.,4.)),l-f),uEnvK);}
vec2 brdf(float r,float nv){vec4 c=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(c.x*c.x,exp2(-9.28*nv))*c.x+c.y;return vec2(-1.04,1.04)*a+c.zw;}
float ggx(float nh,float nv,float nl,float r){float a=r*r;a*=a;float d=nh*nh*(a-1.)+1.;float k=(r+1.);k=k*k/8.;return a/(PI*d*d)*.25/((nv*(1.-k)+k)*(nl*(1.-k)+k));}
vec3 cube(vec3 p,vec3 n){ // light arriving from six sides, read from the grid of measurements
  vec3 g=vec3((p.x+2.15)/4.3*8.,0.,(p.z+5.05)/6.*14.);float y=p.y;g.y=y<.34?(y-.06)/.28:y<.62?1.+(y-.34)/.28:y<.95?2.+(y-.62)/.33:y<1.45?3.+(y-.95)/.5:4.+(y-1.45)/.75;
  g=clamp(g,vec3(0.),vec3(8.,5.,14.));vec3 q=vec3((g.x+.5)/9.,(g.y+.5)/6.,(g.z+.5)/90.),s=n*n;vec3 o=vec3(n.x<0.?1.:0.,n.y<0.?3.:2.,n.z<0.?5.:4.)*15./90.;
  return s.x*texture(uProbe,q+vec3(0,0,o.x)).rgb+s.y*texture(uProbe,q+vec3(0,0,o.y)).rgb+s.z*texture(uProbe,q+vec3(0,0,o.z)).rgb;}
float shadow(sampler2DShadow m,mat4 M,vec3 p,float rad,vec2 px){vec3 q=(M*vec4(p,1.)).xyz*.5+.5;if(any(greaterThan(abs(q-.5),vec3(.499))))return 1.;float a=ign(px)*6.2831,s=0.;vec2 e=vec2(cos(a),sin(a))*rad;
  s+=texture(m,vec3(q.xy+e,q.z));s+=texture(m,vec3(q.xy-e,q.z));e=vec2(-e.y,e.x)*.62;s+=texture(m,vec3(q.xy+e,q.z));s+=texture(m,vec3(q.xy-e,q.z));return s*.25;}
// big soft lights and nearby shapes: each shape is a capsule, each light a ball. No noise, no maps.
void hush(vec3 p,vec3 n,out float vis,out float ao){vis=1.;ao=1.;vec3 L=uSoftPos-p;float D=length(L);L/=D;float la=uSoftR/D;
  for(int i=0;i<uOccN;i++){vec3 a=uOccA[i].xyz,b=uOccB[i].xyz,ab=b-a;float r=uOccA[i].w,w=uOccB[i].w;
    float l2=max(dot(ab,ab),1e-6);vec3 c=a+ab*clamp(dot(p-a,ab)/l2,0.,1.)-p;float d=max(length(c),r*1.0001),nd=dot(n,c)/d;if(d<r*9.){float h=r/d;float o=clamp(nd*.55+.45*h,0.,1.)*h*h;ao*=1.-clamp(o,0.,.96)*w;}
    // nearest approach of the line to the light and the capsule's own axis
    float bL=dot(ab,L);vec3 ap=a-p;float dn=l2-bL*bL,s=dn>1e-5?clamp((bL*dot(ap,L)-dot(ab,ap))/dn,0.,1.):0.;vec3 q=ap+ab*s;float t=dot(q,L);if(t<=0.||t>D)continue;float g=length(q-L*t)/t,ra=r/t;
    float inn=abs(la-ra),out_=la+ra;float cov=min(1.,ra*(ra+(l2>1e-4?1.2*la:0.))/(la*la+(l2>1e-4?1.2*la*ra:0.)));vis*=1.-w*cov*(1.-smoothstep(inn*.6,out_,g));}
}
vec3 bump(vec3 N,vec3 p,vec2 uv,vec2 t,float k){vec3 a=dFdx(p),b=dFdy(p);vec2 c=dFdx(uv),d=dFdy(uv);vec3 x=cross(b,N),y=cross(N,a),T=x*c.x+y*d.x,B=x*c.y+y*d.y;float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));return normalize(N+(T*t.x-B*t.y)*m*k);}
`;
export const VS=`
layout(location=0)in vec4 aP;layout(location=1)in vec2 aU;layout(location=2)in vec2 aX;layout(location=3)in vec4 aN;layout(location=4)in vec4 aC;
uniform mat4 uVP,uM;uniform vec3 uLo,uGust;uniform float uSc,uWave;uniform vec4 uUV;uniform vec4 uClip;
out vec3 vP,vN;out vec2 vU,vX;out vec4 vC;
void main(){vec3 p=uLo+aP.xyz*uSc;
#if MAT==7
  float h=max(p.y-.35,0.);vec3 k=vec3(sin(uWave*1.3+p.x*7.+p.z*3.),.5*sin(uWave*1.9+p.x*9.),cos(uWave*1.1+p.z*6.));p+=h*(k*.006+uGust*(1.+.55*sin(uWave*7.+p.x*11.+p.z*8.))*.05);
#endif
  vec4 w=uM*vec4(p,1.);vP=w.xyz;vN=mat3(uM)*aN.xyz;vU=uUV.xy+aU*uUV.zw;vX=aX;vC=vec4(aC.rgb*aC.rgb,aC.a);gl_Position=uVP*w;
#ifdef FLAT
  gl_Position.z+=0.;
#endif
}`;
export const FS=`
in vec3 vP,vN;in vec2 vU,vX;in vec4 vC;out vec4 o;
uniform sampler2D uAlb,uNor,uLM,uSunM,uSoftM,uRefl;uniform vec3 uSoftPick,uStreet,uCtr,uBulb;uniform vec2 uSunPick,uRes;uniform float uAlpha,uReflOn;
void main(){
  vec3 N=normalize(vN),Vw=uEye-vP;float dist=length(Vw);Vw/=dist;
#if MAT==8
  o=vec4(texture(uAlb,vU).rgb*uStreet,dist+3.);return;
#endif
#if MAT==11||MAT==12
  o=vec4(uBulb,dist);return;
#endif
#ifdef TWO
  if(!gl_FrontFacing)N=-N;
#endif
  vec3 G=N,al=vC.rgb;float R=vC.a,metal=0.;
#if MAT==0
  vec3 t=texture(uNor,vU).xyz;N=bump(N,vP,vU,(t.xy-.5)*2.,.55);R=t.z;
#elif MAT==1
  al*=texture(uAlb,vU).rgb;vec3 t=texture(uNor,vU).xyz;N=bump(N,vP,vU,(t.xy-.5)*2.,.6);R=clamp(R+(t.z-.45)*.6,.1,1.);
#elif MAT==2
  al*=texture(uAlb,vU).rgb;N=bump(N,vP,vU,(texture(uNor,vU).xy-.5)*2.,1.);
#elif MAT==4
  al*=texture(uAlb,vU).rgb;
#elif MAT==5
  al*=texture(uAlb,vU).rgb;vec3 t=texture(uNor,vU).xyz;N=bump(N,vP,vU,(t.xy-.5)*2.,.8);R=clamp(t.z*.88,.12,1.);
#elif MAT==6
  metal=1.;
#endif
  float nv=max(dot(N,Vw),.02);vec3 F0=mix(vec3(.04),al,metal);
  vec3 E;float sun=0.;float so=1.;float ndl=dot(N,uSunDir);
#ifdef STATIC
  E=undo(texture(uLM,vX).rgb,uK);float vis,ao;hush(vP,N,vis,ao);float f=dot(texture(uSoftM,vX).rgb,uSoftPick);so=mix(ao,vis,f*.75);E*=mix(ao,vis,f);
#if MAT==9
  E=cube(vP+N*.02,N)*ao*.85+cube(vP,-N)*.12;so=1.;
#endif
  // the light map knows the smooth surface; lean it towards the grain
  E*=1.+.5*(dot(N,normalize(uSoftPos-vP))-dot(G,normalize(uSoftPos-vP)))*f;
  float m=dot(texture(uSunM,vX).rg,uSunPick),gl=max(dot(G,uSunDir),.03);sun=m*clamp(ndl/gl,0.,3.);
#if MAT==9
  m=1.;sun=max(ndl,0.)*shadow(uSunSt,uSunS,vP+uSunDir*.005,.0016,gl_FragCoord.xy);
#endif
  if(m>.004)sun*=shadow(uSunDy,uSunD,vP+G*.004,.0028,gl_FragCoord.xy);
#else
  vec3 P=mix(vP,uCtr,.35);E=cube(P,N)*mix(.25,1.,vX.x)*vX.x;so=vX.x;
  if(ndl>0.){vec3 q=vP+G*.006;sun=ndl*shadow(uSunSt,uSunS,q,.0016,gl_FragCoord.xy);if(sun>.002)sun*=shadow(uSunDy,uSunD,q,.0016,gl_FragCoord.xy);}
#endif
  vec3 c=al*(1.-metal)*(E+uSunCol*sun);
#if MAT==7
  c+=al*vec3(.8,.9,.4)*(E*.2+uSunCol*dot(texture(uSunM,vX).rg,uSunPick)*.05);
#endif
#if MAT==10
  c+=vec3(1.,.60,.27)*uShadeGlow*(.55+.45*smoothstep(1.75,1.40,vP.y));
#endif
  vec3 H=normalize(Vw+uSunDir);vec2 ab=brdf(R,nv);vec3 S=F0*ab.x+ab.y;
  if(sun>.001)c+=uSunCol*PI*sun*ggx(max(dot(N,H),0.),nv,max(ndl,.01),max(R,.09))*(F0+(1.-F0)*pow(1.-max(dot(H,Vw),0.),5.));
  vec3 rr=reflect(-Vw,N);vec3 e=env(rr,vP,R);
#if MAT==5
  if(uReflOn>0.){vec2 uv=gl_FragCoord.xy/uRes+(N.xz-G.xz)*vec2(.10,-.10);vec4 q=vec4(0.);float a0=ign(gl_FragCoord.xy)*6.283;for(int i=0;i<4;i++){float a=a0+float(i)*1.5708;q+=textureLod(uRefl,uv+vec2(cos(a),sin(a)*1.8)*.0045,1.6);}q*=.25;e=e*(1.-min(q.a,1.))+q.rgb;}
#endif
#ifdef STATIC
  float sp=clamp(lum(E)*4.5/(uK+.02)+.12,0.,1.);
#else
  float sp=1.;
#endif
  c+=S*e*mix(1.,so,.8)*sp;
#ifdef GHOST
  o=vec4(c,uAlpha);
#else
  o=vec4(min(c,vec3(40.)),mix(dist,1.,uOne));
#endif
}`;
export const DEPTH_FS=`void main(){}`;
// ── paper ── every sheet is a grid whose corners are looked up in a texture
export const PVS=`
layout(location=0)in vec2 aP;
#ifdef INST
layout(location=1)in vec4 iPos;layout(location=2)in vec4 iQ;layout(location=3)in vec4 iX;
#else
uniform vec4 iPos,iQ,iX;
#endif
uniform sampler2D uShape;uniform mat4 uVP;uniform ivec3 uGrid;uniform float uFrame,uFlat;uniform vec4 uCurl;
out vec3 vP,vN,vC;out vec2 vU,vA;flat out vec4 vX;
vec4 at(ivec2 g){g=clamp(g,ivec2(0),uGrid.xy-1);
#ifdef ANIM
  float f=floor(uFrame);vec4 a=texelFetch(uShape,ivec2(g.x,g.y+int(f)*uGrid.y),0),b=texelFetch(uShape,ivec2(g.x,g.y+min(int(f)+1,uGrid.z-1)*uGrid.y),0);vec4 p=mix(a,b,uFrame-f);
  if(uFlat>0.){vec2 u=vec2(g)/vec2(uGrid.xy-1)-.5;vec3 q=vec3(u.x*.210,u.y*.297,uCurl.x*(u.x*u.x*.10+u.y*u.y*.06)+uCurl.y*sin(u.y*5.+uCurl.z)*.004*(1.+u.x)+uCurl.w*u.y*u.y*.12);p.xyz=mix(p.xyz,q,uFlat);}p.w=b.w;return p;
#else
  return texelFetch(uShape,g*(uGrid.z>0?uGrid.z:1),0);
#endif
}
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){ivec2 g=ivec2(aP);vec4 p=at(g);vec3 n=cross(at(g+ivec2(1,0)).xyz-at(g-ivec2(1,0)).xyz,at(g+ivec2(0,1)).xyz-at(g-ivec2(0,1)).xyz);n/=length(n)+1e-9;
  vC=iPos.xyz;vP=iPos.xyz+rot(iQ,p.xyz*iPos.w);vN=rot(iQ,n);vU=aP/vec2(uGrid.xy-1);vA=vec2(floor(p.w)/31.,fract(p.w));
#ifdef ANIM
  vA=mix(vec2(1.),vA,pow(clamp(uFrame/float(uGrid.z-1),0.,1.),1.6));
#endif
 vX=iX;gl_Position=uVP*vec4(vP,1.);}`;
export const PFS=`
in vec3 vP,vN,vC;in vec2 vU,vA;flat in vec4 vX;out vec4 o;
uniform sampler2D uPages,uHero,uCrease;uniform float uFlat,uNear;
void main(){vec3 Vw=uEye-vP;float dist=length(Vw);Vw/=dist;bool fr=gl_FrontFacing;vec3 N=normalize(vN);if(!fr)N=-N;
  float flat_=vX.y;vec3 F=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(F,Vw)<0.)F=-F;N=normalize(mix(N,F,.22*(1.-flat_)));
  vec2 u=vec2(vU.x,1.-vU.y);vec4 cr=texture(uCrease,vU*vec2(1.,1.414)*1.35);if(uNear>0.||dist<1.6)N=bump(N,vP,vU,(cr.xy-.5)*2.*(fr?1.:-1.),.62*(1.-flat_));
  vec3 ink;float pg=vX.x;if(pg<0.)ink=texture(uHero,u).rgb;else{vec2 c=vec2(mod(pg,6.),floor(pg/6.));ink=texture(uPages,(c+clamp(u,.004,.996))/vec2(6.,4.)).rgb;}
  vec3 al=fr?ink:mix(vec3(.86,.85,.81),ink,.10);al*=.93;float ao=clamp((fr?vA.x:vA.y)*1.5+.03,0.,1.);ao=ao/(1.-.70*(1.-ao));ao=mix(ao,1.,flat_);al*=mix(1.,.90+.10*cr.z,1.-flat_);
  float deep=vX.z; // how far down in the bin
  vec3 ctr=mix(vP,vC,.6);vec3 E=cube(ctr,N)*.86+cube(ctr,-N)*.16;E*=ao*(1.-deep*.80)*(1.+vX.w*mix(1.15,2.1,flat_));
  float nl=dot(N,uSunDir),s=0.;vec3 q=vP+uSunDir*.004+N*.003;s=shadow(uSunSt,uSunS,q,.0016,gl_FragCoord.xy);if(s>0.)s*=shadow(uSunDy,uSunD,q,.0014,gl_FragCoord.xy);
  vec3 c=al*(E+uSunCol*s*(max(nl,0.)+max(-nl,0.)*vec3(.34,.29,.21)*mix(.4,1.,ao)));
  vec3 H=normalize(Vw+uSunDir);if(s>0.&&nl>0.)c+=uSunCol*PI*s*nl*ggx(max(dot(N,H),0.),max(dot(N,Vw),.05),nl,.62)*.04;
  o=vec4(c,mix(dist,1.,uOne));}`;
export const PDFS=`in vec3 vP,vN,vC;in vec2 vU,vA;flat in vec4 vX;void main(){}`;
// ── darkness gathered under things that have come to rest ──
export const BLOB_VS=`layout(location=0)in vec2 aP;layout(location=1)in vec4 iPos;uniform mat4 uVP;out vec2 v;flat out float k;void main(){v=aP*2.-1.;k=iPos.w;vec3 p=vec3(iPos.x+v.x*.085,iPos.y,iPos.z+v.y*.085);gl_Position=uVP*vec4(p,1.);}`;
export const BLOB_FS=`in vec2 v;flat in float k;out vec4 o;void main(){float r=length(v)*.085/.031;float a=.86*exp(-r*r*.9)+.10*exp(-r*r*.22);a*=smoothstep(1.,.75,length(v));o=vec4(vec3(1.-a*k),1.);}`;
// ── ribbons, dust ──
export const RIB_VS=`layout(location=0)in vec4 aP;layout(location=1)in vec4 aN;uniform mat4 uVP;out vec3 vP,vN;flat out vec3 vK;uniform vec3 uKs[6];void main(){vP=aP.xyz;vN=aN.xyz;vK=uKs[int(aN.w)];gl_Position=uVP*vec4(vP,1.);}`;
export const RIB_FS=`in vec3 vP,vN;flat in vec3 vK;out vec4 o;void main(){vec3 Vw=uEye-vP;float d=length(Vw);Vw/=d;vec3 N=normalize(vN);if(dot(N,Vw)<0.)N=-N;float nl=dot(N,uSunDir),s=shadow(uSunSt,uSunS,vP+uSunDir*.004,.0016,gl_FragCoord.xy);vec3 H=normalize(Vw+uSunDir);vec3 c=vK*(cube(vP,N)*.8+cube(vP,-N)*.25+uSunCol*s*(max(nl,0.)+max(-nl,0.)*.45));c+=uSunCol*s*max(nl,0.)*PI*ggx(max(dot(N,H),0.),max(dot(N,Vw),.05),max(nl,.05),.35)*.05+env(reflect(-Vw,N),vP,.4)*.05;o=vec4(c,mix(d,1.,uOne));}`;
export const DUST_VS=`layout(location=0)in vec2 aP;layout(location=1)in vec4 iPos;layout(location=2)in vec4 iVel;uniform mat4 uVP,uV;uniform vec2 uPx;out vec2 v;out vec3 k;
void main(){v=aP*2.-1.;vec4 a=uVP*vec4(iPos.xyz,1.),b=uVP*vec4(iPos.xyz-iVel.xyz*.030,1.);vec2 d=(a.xy/a.w-b.xy/b.w)/uPx;float l=length(d);vec2 t=l>.001?d/l:vec2(1,0);float r=max(iPos.w/a.w*uPx.y*0.+iPos.w*900./a.w*.001/uPx.y*.5,.9);l=min(l,90.);vec2 q=t*(v.x*(r+l*.5))+vec2(-t.y,t.x)*v.y*r;gl_Position=vec4(a.xy+q*uPx*a.w,a.zw);if(a.w<.25)gl_Position=vec4(2.,2.,2.,1.);
  float s=shadow(uSunSt,uSunS,iPos.xyz,.002,vec2(3.));float fade=1./(1.+l/r*.35);k=(uSunCol*s*.16+cube(iPos.xyz,vec3(0,1,0))*.035)*iVel.w*fade*smoothstep(.25,.7,a.w);if(iVel.w>15.)k=vec3(.80,.90,1.)*(iVel.w-14.)*.075/uExpo;}`;
export const DUST_FS=`in vec2 v;in vec3 k;out vec4 o;void main(){float a=max(0.,1.-dot(v,v));o=vec4(k*a*a,0.);}`;
