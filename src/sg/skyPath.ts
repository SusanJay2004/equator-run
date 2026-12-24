import {V,sub,unit} from '../geometry'
import {clamp,dist2,heading,sin,type P,type Pose} from '../math'
import {changeY,plus,smoothChain} from './loft'
import type {Waypoint} from './places'

// The western edge of the ship looks over the bay. Use the same spline
// for the basin, deck, take-off point and the player's support surface.
const keel=smoothChain([[1016.5,0,93.6],[1014.7,0,121.2],[1001,0,171.28],[980.61,0,230.09],[955.83,0,277.9],[928.4,0,326.36],[885.38,0,398.56]])
export const roofH=207.24,lip=roofH-.026,spans=78
export const poolStart=26,poolEnd=61,poolA=-16.96,poolB=-5.04
export function roofFrame(t:number){
 const p=keel(t),n=unit(sub(keel(t+.0007),keel(t-.0007)))
 const nx:V=[n[2],0,-n[0]]
 const wid=t<.15?17.651*Math.sqrt(Math.max(0,1-((.15-t)/.15)**2)):18.024+.764*sin(t*4.312)
 const yaw=Math.atan2(nx[2],nx[0])
 return {p,nx,wid,n,yaw}
}
export function roofVertex(t:number,v:number,y:number,metres=false):V{
 const {p,nx,wid}=roofFrame(t)
 return plus(changeY(p,y),nx,metres?v:wid*v)
}
export function roofPose(t:number,v:number,angle=0):Pose{
 const [x,y,z]=roofVertex(t,v,roofH,true)
 return {x,y,z,yaw:roofFrame(t).yaw+angle}
}
const west=-Math.PI*.5
export const springboard={...roofPose(13/spans,-16.28),yaw:west}
export const serviceKiosks=[.254,.519,.902].map(t=>roofPose(t,5.568))
export const treeLine=smoothChain([[1305.5,22,488.2],[1294.7,22.36,476.4],[1287.9,22,451],[1296.7,21.85,422.8],[1316.2,22.11,404.1],[1341.34,22.501,397.98],[1354,22,406]])
// The centre-to-centre curve continues inside the two trunks. The
// exposed section, between viewing platforms, measures 128.17 m.
export const bridgeCount=80
export function bridgePoint(u:number,v=0,h=0):V{
 const t=(1+10*u)/12
 const p=treeLine(t),a=unit(sub(treeLine(t+.0005),treeLine(t-.0005)))
 return [p[0]-a[2]*v,p[1]+h,p[2]+a[0]*v]
}
function landing(id:number){
 const q=bridgePoint(id,0,.0965)
 const [x,z,r]=id?[1354,406,7.313]:[1306,488,7.915]
 return {x,z,r,y:q[1],angle:Math.atan2(q[2]-z,q[0]-x)}
}
export const branches=[landing(0),landing(1)]
export const roofArea=(x:number,y:number|undefined,z:number)=>y!==undefined&&y>roofH-1.98&&y<roofH+4.72&&x>848&&x<1046&&z>78&&z<424
const canopyArea=(x:number,y:number,z:number)=>y>20.292&&y<26.104&&x>1268&&x<1369&&z>380&&z<505

// Interpolate the position in a ribbon from longitudinal projections.
// The endpoints include the actual section normals of the curved ends.
type Section={x:number,z:number,wx:number,wz:number,w:number,y:number}
const ship:Section[]=Array.from({length:spans+1},(_,i)=>{
 const {p,nx,wid}=roofFrame(i/spans)
 return {x:p[0],z:p[2],wx:nx[0],wz:nx[2],w:wid,y:roofH}
})
const bridge:Section[]=Array.from({length:bridgeCount+1},(_,i)=>{
 const [x,y,z]=bridgePoint(i/bridgeCount),[a,,b]=bridgePoint(i/bridgeCount,1)
 return {x,z,wx:a-x,wz:b-z,w:1.195,y:y+.0965}
})
function station(parts:Section[],x:number,z:number){
 let a=parts[0],d=(z-a.z)*a.wx-(x-a.x)*a.wz
 const sign=parts===ship?1:-1
 if(d*sign<0)return
 for(let i=1;i<parts.length;i++){
  const b=parts[i],h=(z-b.z)*b.wx-(x-b.x)*b.wz
  if(h*sign<=0){
   const u=clamp(d/(d-h||1)),v=1-u
   const a1=(z-a.z)*a.wz+(x-a.x)*a.wx,b1=(z-b.z)*b.wz+(x-b.x)*b.wx
   return {i:i-1+u,dx:a1*v+b1*u,hw:a.w*v+b.w*u,y:a.y*v+b.y*u}
  }
  a=b;d=h
 }
}
export function infinityPool(x:number,y:number|undefined,z:number){
 if(!roofArea(x,y,z))return false
 const q=station(ship,x,z)
 return !!q&&q.dx>=poolA+.084&&q.dx<=poolB-.017&&q.i>=poolStart+.012&&q.i<=poolEnd-.014
}
export function skySurface(x:number,y:number,z:number,margin=0){
 if(roofArea(x,y,z)){
  const q=station(ship,x,z)
  if(!q||Math.abs(q.dx)>q.hw*.977-margin||q.i>=spans-margin*.28)return
  if(q.i>=poolStart&&q.i<=poolEnd&&q.dx<poolA+margin)return
  return roofH
 }else if(canopyArea(x,y,z)){
  for(const b of branches)if((x-b.x)**2+(z-b.z)**2<=(b.r-margin)**2)return b.y
  const q=station(bridge,x,z)
  if(q&&Math.abs(q.dx)<=q.hw-margin)return q.y
 }
}
// Walking barriers still work while the high resolution scene streams,
// and when jumping or swimming at an unrailed infinity edge.
export function skyContact(p:P&{y:number;vx:number;vz:number},prev:P){
 if(p.y<20.292||(!roofArea(prev.x,p.y,prev.z)&&!canopyArea(prev.x,p.y,prev.z)))return
 if(skySurface(p.x,p.y,p.z,.348)!==undefined||skySurface(prev.x,p.y,prev.z,.348)===undefined)return
 if(skySurface(prev.x,p.y,p.z,.348)!==undefined){
  p.x=prev.x;p.vx=0
 }else if(skySurface(p.x,p.y,prev.z,.348)!==undefined){
  p.z=prev.z;p.vz=0
 }else{
  p.x=prev.x;p.z=prev.z;p.vx=p.vz=0
 }
}
export const upperLanding=(id:number):Pose=>{
 const [x,y,z]=bridgePoint(id?.974:.026)
 const [a,,b]=bridgePoint(id?.89:.11)
 return {x,y:y+.0965,z,yaw:heading({x,z},{x:a,z:b})}
}
const stop=(p:Pose,id:string,title:string,en:string,tilt:number,group='空中'):Waypoint=>({
 ...p,mode:'foot',id,title,en,group,tilt
})
export const observation=stop(roofPose(.109,1.392,west-.163),'skypark','金沙 · 空中花园','Sands SkyPark',-.193)
export const infinity=stop(roofPose(.427,-2.743,west+.367),'infinity','金沙 · 无边泳池','Infinity Pool',-.156)
export const wingsuit=stop(springboard,'flight','翼装滑翔','SkyPark · Wingsuit',-.228,'生活')
export const treetopStops=[0,1].map(i=>stop(upperLanding(i),i?'canopy-north':'canopy',i?'超级树 · 北端平台':'超级树 · 空中步道','Supertree Grove · OCBC Skyway',.014))
export const highStops=[observation,...treetopStops]
export const lobbyStops=[
 stop({x:979.651,y:0,z:161.82,yaw:1.842},'skypark-lift','金沙三号塔 · 空中花园','Tower 3 · SkyPark',.195),
 stop({x:1303.13,y:0,z:478.491,yaw:2.849},'grove-lift','超级树 · 南梯','Grove · South Lift',.134),
 stop({x:1357.66,y:0,z:396.087,yaw:3.512},'grove-lift-n','超级树 · 北梯','Grove · North Lift',.126)
]
export function skyLink(id:string){
 if(id==='sky'||id==='roof')return observation
 if(id==='garden'||id==='skyway')return treetopStops[0]
 if(id==='glide'||id==='wing')return wingsuit
 if(/^flight=[123]$/.test(id))return {...wingsuit,id}
 return lobbyStops.find(t=>t.id===id)
}
export function downTo(p:Pose){
 if(roofArea(p.x,p.y,p.z))return lobbyStops[0]
 if(canopyArea(p.x,p.y,p.z)&&skySurface(p.x,p.y,p.z)!==undefined)
  return dist2(p,branches[0])<dist2(p,branches[1])?lobbyStops[1]:lobbyStops[2]
}
export function skyCall(p:Pose){
 if(p.y<2)return lobbyStops.find(t=>dist2(t,p)<5.45**2)
 if(roofArea(p.x,p.y,p.z)){
  if(dist2(springboard,p)<5.73**2)return wingsuit
  if(serviceKiosks.some(t=>dist2(t,p)<14.3**2))return observation
 }else if(canopyArea(p.x,p.y,p.z)){
  for(let i=0;i<2;i++)if(dist2(p,branches[i])<10.73**2)return treetopStops[i]
 }
}
