import type {Shot,Vec} from './earth'
import type {Place} from './places'

export const rad=Math.PI/180
export const clamp=(n:number,low=0,high=1)=>Math.min(high,Math.max(low,n))
export const ease=(n:number)=>{const t=clamp(n);return t*t*(3-2*t)}
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const dot=(a:Vec,b:Vec)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a:Vec,b:Vec):Vec=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const ball=(lon:number,lat:number,r=1):Vec=>[r*Math.cos(lat*rad)*Math.sin(lon*rad),r*Math.sin(lat*rad),r*Math.cos(lat*rad)*Math.cos(lon*rad)]

/* Look at a place from a distance in Earth radii, at an elevation in degrees, standing on the side `turn` points to. 180 is south. */
export function look(lon:number,lat:number,distance:number,elevation:number,turn:number){
  const target=ball(lon,lat),north:Vec=ball(lon,lat+90),east=cross(north,target),t=turn*rad,e=elevation*rad
  const flat:Vec=[0,1,2].map(i=>north[i]*Math.cos(t)+east[i]*Math.sin(t)) as Vec
  const eye=target.map((g,i)=>g*(1+distance*Math.sin(e))+flat[i]*distance*Math.cos(e)) as Vec
  const ahead=target.map((g,i)=>-(g*Math.sin(e)+flat[i]*Math.cos(e))) as Vec
  const up=target.map((g,i)=>g*Math.cos(e)-flat[i]*Math.sin(e)) as Vec
  return {eye,ahead,up,right:cross(ahead,up)}
}
/* Where the sun sits on screen, and how much of it the Earth leaves visible. */
export function flare(view:Pick<Shot,'eye'|'right'|'up'|'ahead'>,sun:Vec,lens:Vec,ratio:number):[number,number,number]{
  const x=dot(sun,view.right),y=dot(sun,view.up),z=dot(sun,view.ahead)
  if(z<=.05)return [0,0,0]
  const sx=x/z*lens[0]+lens[1],sy=y/z*lens[0]+lens[2],b=dot(view.eye,sun),near=Math.sqrt(Math.max(0,dot(view.eye,view.eye)-b*b))
  const edge=Math.max(Math.abs(sx)-ratio,Math.abs(sy)-1,0)
  return [sx,sy,(b>0?1:clamp((near-.997)*70))*Math.exp(-edge*3)]
}
export function project(s:Shot,[lon,lat]:Place,r=1.003){
  const p=ball(lon,lat,r),q=p.map((v,i)=>v-s.eye[i]) as Vec
  const z=dot(q,s.ahead),far=Math.hypot(...q),d=q.map(v=>v/far) as Vec
  const b=dot(s.eye,d),h=b*b-dot(s.eye,s.eye)+1
  const x=dot(q,s.right)/z*s.lens[0]+s.lens[1],y=dot(q,s.up)/z*s.lens[0]+s.lens[2]
  return {x:s.width/2+x*s.height/2,y:s.height/2-y*s.height/2,seen:z>0&&(h<0||-b-Math.sqrt(h)>far-.012)}
}
