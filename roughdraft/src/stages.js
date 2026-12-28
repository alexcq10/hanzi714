// Where the bin goes, where the fans go, and how unkind they are. Yaw 0 blows to the right, a half turn blows left, a quarter turn towards you.
import {rng,mix,clamp} from './vec.js';
const PI=Math.PI,L=(z,u,o={})=>({x:-.74,z,yaw:0,tilt:.20,u,osc:0,...o}),Rt=(z,u,o={})=>({x:.92,z,yaw:PI,tilt:.20,u,osc:0,...o});
export const CHAPTERS=[
  {t:'Low Setting',s:'The fan is barely trying.',set:'day',bin:[.05,-2.70],fans:[L(-2.20,2.5)]},
  {t:'A Light Breeze',s:'It has noticed you. Aim into the wind.',set:'day',bin:[.12,-2.95],fans:[L(-2.40,5)]},
  {t:'The Other Side',s:'Same trick, mirror image, more of it.',set:'day',bin:[-.10,-3.10],fans:[Rt(-2.50,7.5)]},
  {t:'Headwind',s:'Flick harder. It will be thrown back at you.',set:'dusk',bin:[.02,-2.75],fans:[{x:.02,z:-3.72,yaw:-PI/2,tilt:.10,u:3,osc:0}]},
  {t:'Back and Forth',s:'Wait for it.',set:'dusk',bin:[.20,-3.05],fans:[L(-2.45,6.5,{osc:.55,rate:.7})]},
  {t:'Moving Target',s:'Someone let the vacuum out.',set:'dusk',bin:[0,-2.95],fans:[],vac:{r:.55,rate:.62}},
  {t:'Crossfire',s:'Two fans. One of them is winning.',set:'night',bin:[.05,-3.15],fans:[L(-2.55,8),Rt(-2.05,4)]},
  {t:'The Long Shot',s:'Further away than it looks.',set:'night',bin:[.30,-4.05],fans:[Rt(-3.30,8,{x:1.16})]},
  {t:'Night Shift',s:'It moves. It turns. You are tired.',set:'night',bin:[0,-3.0],fans:[L(-2.40,7,{osc:.5,rate:.8})],vac:{r:.38,rate:.55}}];
const NAMES=['Second Draft','Third Draft','Notes from the Editor','One More Pass','The Rewrite','Track Changes','Final Draft','Final Final Draft','Draft Seven (Real)','Overdue'];
export function chapter(n,seed=1){ // after the last chapter, revisions, for ever
  if(n<CHAPTERS.length)return CHAPTERS[n];const k=n-CHAPTERS.length;return make(rng(seed*977+n*131),clamp(.45+k*.06),['day','dusk','night'][k%3],NAMES[k%NAMES.length])}
export function make(r,d,set,t='Loose Page'){
  const u=()=>mix(4,9.5,clamp(d*.75+r()*.35)),bx=(r()-.5)*.6,bz=-mix(2.6,mix(3.0,4.1,d),r()),k=r(),fans=[];let vac=null;
  if(k<.18)fans.push({x:bx,z:bz-.95,yaw:-PI/2,tilt:.10,u:mix(2.2,3.8,d*.8+r()*.2),osc:0});
  else{const left=r()<.5,z=mix(-2.1,bz+.35,r());fans.push(left?L(z,u(),{x:Math.min(-.74,bx-.72)}):Rt(z,u(),{x:Math.max(.80,bx+.78)}));if(r()<d*.6){fans[0].osc=mix(.35,.8,r());fans[0].rate=mix(.7,1.2,r())}if(r()<d*.55)fans.push(left?Rt(mix(-2.2,bz+.3,r()),u()*.75,{x:Math.max(.80,bx+.78)}):L(mix(-2.2,bz+.3,r()),u()*.75,{x:Math.min(-.74,bx-.72)}))}
  if(r()<d*.4&&fans.length<2&&k>=.18)vac={r:mix(.2,.4,r()),rate:mix(.4,.75,r())};
  return{t,s:fans.length>1?'Two opinions, both strong.':vac?'Lead it.':fans[0].osc?'Mind the turn.':fans[0].u>7.5?'Hold on to your hat.':'Read the ribbons.',set,bin:[vac?0:bx,bz],fans,vac}}
export const day=()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()};
export function ten(){const r=rng(day());return Array.from({length:10},(_,i)=>i===0?{...make(r,.12,'day','Page 1')}:make(r,clamp(.12+i*.075),i<4?'day':i<7?'dusk':'night','Page '+(i+1)))}
