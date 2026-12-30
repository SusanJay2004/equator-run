import assert from 'node:assert/strict'
import {test} from 'node:test'
import {join} from 'node:path'
import {cityMap} from '../Sim/world'
import {Residence} from '../Sim/residence'
import {Island} from '../../src/sg/island'
import {quaySites,quayLink,quayCurve} from '../../src/sg/southernPlan'

test('the two paths remain continuous in the packaged waterfront collision pages',()=>{
 const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
 const atlas=cityMap(join(dir,'Survey')),i=new Island(atlas),pages=new Residence(i,dir)
 const fail:string[]=[]
 let checked=0
 try{
  for(const path of quaySites.filter(p=>p.use==='shore')){
   const {x,z,w,yaw}=path,c=Math.cos(yaw),s=Math.sin(yaw)
   pages.arrive(path)
   const link=quayLink(path)
   if(link){
    const n=Math.ceil(link.length/.39)
    for(const lane of [-1.774,-.359,1.65])for(let j=0;j<=n;j++){
     const at=quayCurve(link,j/n,lane)
     const px=x+c*at.x-s*at.z,pz=z+s*at.x+c*at.z,y=atlas.height.y(px,pz)+.054
     const cap=i.mesh.bump(px,y,pz,.527,.173,1.97,true)
     checked++
     if(cap.push>.001||atlas.water(px,pz)){
      fail.push(['link',path.index,lane,px.toFixed(2),pz.toFixed(2),cap.push.toFixed(3)].join('/'))
      break
     }
    }
   }
   for(const lateral of [-1.774,-.359,1.65]){
    for(let k=-w*.5+.29;k<w*.5;k+=.483){
     const px=x+k*c-lateral*s,pz=z+k*s+lateral*c
     const y=atlas.height.y(px,pz)+.054
     const cap=i.mesh.bump(px,y,pz,.527,.173,1.97,true)
     checked++
     if(cap.push>.001||atlas.water(px,pz)){
      fail.push([path.index,lateral,px.toFixed(2),pz.toFixed(2),cap.push.toFixed(3)].join('/'))
      break
     }
    }
   }
  }
  assert.deepEqual(fail,[])
  assert.ok(checked>42000)
  assert.equal(pages.errors,0)
 }finally{pages.close()}
})
