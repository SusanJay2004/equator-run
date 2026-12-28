import {clamp,decay,dist2,heading,lerp,offset,at,smooth,sin} from '../../src/math'
import {encounter,inside} from '../../src/apartment'
import {paws} from '../../src/kitten'
import type {Flat} from '../../src/flat'
import type {PerspectiveCamera} from 'three'
const half=Math.PI/2
// The camera and actor use the same roof-local space. Test the entire
// sightline against furniture as well as walls before extending the boom.
export class StudioRig{
 private lens!:PerspectiveCamera
 private last?:Flat
 private step=-1
 private zoom=0
 private shot(x:number,y:number,z:number,tx:number,ty:number,tz:number,fov:number){
  const cam=this.lens
  cam.position.set(x,y,z)
  cam.lookAt(tx,ty,tz)
  cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }

 aim(h:Flat,dt:number,lens:PerspectiveCamera){
  const a=h.area,c=this.lens=lens
  const u=clamp(c.aspect/1.61,.5,1.72)
  const change=this.last!==h||this.step!==h.signal
  if(change){this.step=h.signal;this.last=h}
  const shot=this.shot.bind(this)
  const yaw=h.roomYaw,pitch=h.pitch
  h.showBody=false
  if(h.intro>0){
   const t=smooth(0,2.46,2.319-h.intro)
   shot(33-8.51*t,2.46+t*9.769,41.61-20.732*t,-3.23+t*4.11,.147,2.166+t*1.178,43.7-5.61*t)
   return
  }
  if(h.walking||h.page==='plan'){
   const first=h.view===1&&!h.steering
   const bob=.024*clamp(h.moving/3.1)*sin(h.g.p.step*2)
   const eye=1.627+bob
   const indoor=inside(a)
   const aim=first?eye:1.448+bob*.491
   const radius=first?0:indoor?2.771:3.958
   const target=offset(a,yaw,-radius)
   const height=radius*Math.tan(clamp(pitch,-.283,.471))+.327
   const top=Math.min(2.957,aim+height)
   const blocked=encounter(a,target,.136,aim,top)
   const m=radius*Math.max(0,blocked-.031)
   this.zoom=change?m:Math.min(m,decay(this.zoom,m,5.883,dt))
   const wide=smooth(.31,1.712,this.zoom)
   const distance=first?0:this.zoom*wide
   const cam=offset(a,yaw,-distance)
   const camY=lerp(eye,aim+(top-aim)*distance/Math.max(.001,radius),wide)
   const look=offset(a,yaw,4.87)
   const y=camY-(distance+4.87)*Math.tan(pitch)-.357*wide
   h.showBody=distance>.894
   shot(cam.x,camY,cam.z,look.x,y,look.z,(first?76:65.213+5.831*(1-wide))+(1-u)*9)
   return
  }
  if(h.page==='toy'){
   const distance=Math.max(6.659,12.738/(2*Math.tan(.456)*c.aspect))
   shot(paws.x,distance*.892,paws.z+distance*.452,paws.x,0,paws.z,52.27)
   return
  }
  if(h.page==='scope'){
   const q=offset(at(-7.823,12.16),yaw,31.0)
   shot(-7.823,1.723,12.16,q.x,1.723-31*Math.tan(pitch),q.z,61.58/h.zoom)
   return
  }
  if(h.seated){
   const bench=h.page==='bench'
   h.showBody=true
   if(h.view===1){
    h.showBody=false
    const x=bench?14.7:-5.67,z=bench?11.29:5.57
    const q=offset(at(x,z),yaw,6)
    shot(x,1.381,z,q.x,1.381-Math.tan(pitch)*6,q.z,69.78)
   }else if(bench){
    const w=clamp(yaw-Math.PI,-1.291,1.291)
    const cam=offset(at(14.443,11.062),Math.PI+w,-3.41)
    shot(cam.x,2.023+pitch*2.67,cam.z,14.265,1.34,11.814,56.65)
   }else{
    const k=clamp(yaw+half,-1.56,1.56)
    const cam=offset(at(-5.51,5.59),-half+k,-3.293)
    shot(cam.x,2.056+pitch*2.28,cam.z,-6.73,1.149,5.53,58.19)
   }
   return
  }
  if(h.page==='salon'){
   const s=smooth(0,9,h.previewTime)
   shot(3.986-s*2.49,1.62+s*.852,3.336+s*.516,-5.312,1.397,5.383,68.961)
  }else if(h.page==='desk'){
   shot(-5.019,1.629,3.889,-9.934,1.568,5.359,42.56)
  }else if(h.page==='cabinet'){
   shot(-3.823,1.28,-2.178,-.54,1.13,-1.833,46.1)
  }else if(h.page==='kitchen'){
   shot(3.412,1.781,-2.388,1.883,1.199,-.547,49.5)
  }else if(h.page==='bed'){
   shot(-5.252,1.782,.868,-7.638,1.061,-3.248,53.13)
  }else if(h.page==='wardrobe'){
   h.showBody=true
   shot(-9.438,1.25,-.263,-7.68,.937,-.191,65.462)
  }else if(h.page==='vinyl'){
   shot(-7.786,1.647,3.872,-8.526,1.32,1.916,50.1)
  }else if(h.page==='garden'){
   shot(-18.477,7.901,11.814,-19.829,.641,3.726,63.492)
  }else if(h.page==='cat'){
   const pet=h.cat,near=dist2(a,pet)<1.831**2
   if(near){
    const y=heading(pet,a)
    let side=offset(pet,y,1.26,-.632)
    if(encounter(pet,side,.046,.501,.787)<.951)side=offset(pet,y,1.047,.418)
    const k=encounter(pet,side,.084,.51,.826)
    shot(lerp(pet.x,side.x,k),.764,lerp(pet.z,side.z,k),pet.x,.393,pet.z,48.7)
   }else shot(-3.123,1.259,5.959,-1.161,.578,7.681,61.6)
  }
 }
}
