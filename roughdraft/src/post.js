// The lens and the film.
export const HALF_FS=`in vec2 v;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;uniform float uFocus,uAp;
float coc(float d){return clamp((d-uFocus)/d*uAp/uFocus,-1.,1.);}
void main(){vec4 a=texture(uT,v+uPx*vec2(-.5,-.5)),b=texture(uT,v+uPx*vec2(.5,-.5)),c=texture(uT,v+uPx*vec2(-.5,.5)),d=texture(uT,v+uPx*vec2(.5,.5));
  vec4 w=1./(1.+vec4(max(a.r,max(a.g,a.b)),max(b.r,max(b.g,b.b)),max(c.r,max(c.g,c.b)),max(d.r,max(d.g,d.b))));vec3 k=(a.rgb*w.x+b.rgb*w.y+c.rgb*w.z+d.rgb*w.w)/dot(w,vec4(1.));float n=min(min(a.a,b.a),min(c.a,d.a));o=vec4(k,coc(n));}`;
export const DOF_FS=`in vec2 v;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;uniform float uMax;
void main(){vec4 c=texture(uT,v);float cs=abs(c.a)*uMax,cz=c.a;vec3 s=c.rgb;float t=1.,r=.9,near=0.,nw=0.;float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;
  for(int i=0;i<TAPS;i++){a+=2.39996323;vec2 q=v+vec2(cos(a),sin(a))*uPx*r;vec4 k=texture(uT,q);float ks=abs(k.a)*uMax;if(k.a>cz)ks=clamp(ks,0.,cs*2.);float m=smoothstep(r-.75,r+.75,ks);s+=mix(s/t,k.rgb,m);t+=1.;if(k.a<0.)near+=m;nw+=1.;r+=STEPR/r;}
  o=vec4(s/t,max(smoothstep(.6,1.9,cs),smoothstep(.0,.35,near/nw)*step(cz,2.)));}`;
export const DOWN_FS=`in vec2 v;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;uniform float uFirst;
vec3 g(vec2 q){vec3 c=texture(uT,v+q*uPx).rgb;return uFirst>0.?c/(1.+max(c.r,max(c.g,c.b))*uFirst):c;}
void main(){vec3 c=g(vec2(0))*.125+(g(vec2(-1,-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1,1)))*.125+(g(vec2(-2,0))+g(vec2(2,0))+g(vec2(0,2))+g(vec2(0,-2)))*.0625+(g(vec2(-2,-2))+g(vec2(2,-2))+g(vec2(-2,2))+g(vec2(2,2)))*.03125;if(uFirst>0.)c=c/max(1.-max(c.r,max(c.g,c.b))*uFirst,.02);o=vec4(min(c,vec3(60.)),1.);}`;
export const UP_FS=`in vec2 v;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;uniform float uAlpha;void main(){vec3 c=texture(uT,v).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.);c+=texture(uT,v+d*uPx).rgb;c+=texture(uT,v+(i<2?vec2(d.y,0.):vec2(0.,d.y))*uPx).rgb*2.;}o=vec4(c/16.,uAlpha);}`;
// sunlight made visible: walk from the eye to whatever is there, asking at each step whether the sun gets in
export const BEAM_FS=`in vec2 v;out vec4 o;uniform sampler2D uT;uniform mat4 uIVP;
void main(){float d=texture(uT,v).a;vec4 q=uIVP*vec4(v*2.-1.,1.,1.);vec3 r=normalize(q.xyz/q.w-uEye);float far=min(d,8.),s=0.,j=ign(gl_FragCoord.xy);float n=12.;
  for(float i=0.;i<n;i++){float t=.6+(far-.6)*(i+j)/n;if(t>far)break;vec3 p=uEye+r*t;vec3 k=(uSunS*vec4(p,1.)).xyz*.5+.5;float m=0.;if(all(lessThan(abs(k-.5),vec3(.499))))m=texture(uSunSt,k)*smoothstep(-2.32,-2.2,p.x);s+=m*(.75+.25*sin(p.x*3.+p.y*4.-uTime*.25+sin(p.z*3.)));}
  float c=dot(r,uSunDir),g=.42;float ph=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);o=vec4(vec3(s/n*(far-.6)*(.35+.65*ph)),1.);}`;
export const BLUR_FS=`in vec2 v;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;void main(){vec4 c=texture(uT,v)*.2;for(int i=1;i<4;i++){float w=i==1?.18:i==2?.13:.09;c+=(texture(uT,v+uPx*float(i)*1.4)+texture(uT,v-uPx*float(i)*1.4))*w;}o=c;}`;
export const FILM_FS=`in vec2 v;out vec4 o;uniform sampler2D uT,uDof,uBloom,uBeam,uLut;uniform vec2 uRes;uniform vec3 uBeamC,uTint;uniform float uExpo,uTime,uFade,uHasDof,uHasBeam,uGrain,uPunch;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 film(vec3 c){c=clamp((log2(max(c,vec3(1e-5)))+11.)/17.,0.,1.)*31.;float b=floor(c.b),f=c.b-b;vec2 u=vec2((c.r+.5)/1024.,(c.g+.5)/32.);return mix(texture(uLut,u+vec2(b/32.,0.)).rgb,texture(uLut,u+vec2(min(b+1.,31.)/32.,0.)).rgb,f);}
void main(){vec2 q=v-.5;float r2=dot(q*vec2(uRes.x/uRes.y,1.)*min(1.,uRes.y/uRes.x*1.4),q*vec2(uRes.x/uRes.y,1.)*min(1.,uRes.y/uRes.x*1.4));vec2 ca=q*r2*.0045;
  vec3 c=vec3(texture(uT,v+ca).r,texture(uT,v).g,texture(uT,v-ca).b);if(uHasDof>0.){vec4 d=texture(uDof,v);vec3 dd=vec3(texture(uDof,v+ca).r,d.g,texture(uDof,v-ca).b);c=mix(c,dd,d.a);}
  c=mix(c,texture(uBloom,v).rgb,.055);if(uHasBeam>0.)c+=uBeamC*texture(uBeam,v).r;
  c*=uExpo*(1.-.46*smoothstep(.12,.80,r2));c*=uTint*uFade;c=film(c);float l=dot(c,vec3(.299,.587,.114));float g=h(gl_FragCoord.xy+fract(uTime*7.13)*311.)+h(gl_FragCoord.xy*1.37+fract(uTime*5.31)*173.)-1.;
  c+=g*uGrain*(.35+.65*sqrt(max(l*(1.-l),0.))*2.);o=vec4(c+(h(gl_FragCoord.xy+9.)-.5)/255.,1.);}`;
export const COPY_FS=`in vec2 v;out vec4 o;uniform sampler2D uT;void main(){o=texture(uT,v);}`;
