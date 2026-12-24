import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loadCity} from '../tools/sg/read'
import {Island} from '../src/sg/island'
import {spans,closest,riverSpan,readBridge} from '../src/sg/roadbed'
import {containsXY} from '../src/sg/atlas'
import {offset,dist} from '../src/math'
import {voyageDuration} from '../src/boatPath'
import {readAlbum} from '../src/riverFilm'
import {neutral} from '../src/motion'
import {channelLength,filmDistance,riverBoat,tripPlan,voyage} from '../src/sg/venues/waterway'

const a=loadCity(),i=new Island(a)
test('2070 / both launches fit between the embankments and pass below the five heritage crossings',()=>{
 const crossings=new Set<string>()
 for(const rev of [false,true]){
  const start=rev?690:0,end=rev?1250:channelLength
  for(let d=start;d<end;d+=.45){
   const t=riverBoat(d,0,rev)
   for(const v of [-5.651,0,5.43])for(const u of [-2.15,0,2.15]){
    const {x,z}=offset(t,t.yaw,v,u)
    if(!i.pavement.wet(x,z,-1.37,true))assert.fail('Bumboat aground at '+[x,z])
    for(const s of a.cell(x,z).streets){
     if(!(s.flags&16)||s.kind>8||!containsXY(s,x,z,s.width/2)||closest(s,x,z).dist>s.width/2)continue
     const y=i.r.section(s,x,z).height-(s.kind>5?.595:1.18)
     if(y<1.801)assert.fail('Low span '+s.index+' at '+[x,z,y])
     const name=riverSpan(s)
     if(name)crossings.add(name)
     if(readBridge(s))crossings.add('read')
    }
   }
  }
 }
 assert.deepEqual([...crossings].sort(),['anderson','cavenagh','coleman','elgin','read'])
})
test('2070 / all twelve exposures fall within the guide frame and survive in the correct order',()=>{
 const album=readAlbum()
 for(let reel=0;reel<2;reel++){
  const v=voyage(reel)
  let d=-1
  for(let t=0;t<voyageDuration;t+=.057){
   v.moveTo(t,t)
   assert.ok(filmDistance(t)>d)
   d=filmDistance(t)
   assert.ok(dist(v.launches[0],v.launches[1])>7.387)
  }
  for(let j=0;j<6;j++){
   const key=reel*6+j,t=tripPlan[key].at
   v.moveTo(t,t)
   v.flash=0;v.pending=undefined
   v.capture()
   const q=v.frames[j]!
   assert.equal(q.key,key)
   assert.equal(q.points,100)
   assert.ok(v.frameError.fore>0)
   album.photos[q.key]='data:image/jpeg;base64,QUJD'
   album.best[q.key]=q.points
  }
  assert.equal(v.score,600)
  album.sheets[reel]=v.score
  album.voyages++
 }
 album.window=album.photos[11]
 album.pick=11
 assert.deepEqual(readAlbum(JSON.parse(JSON.stringify(album))),album)
})
test('2070 / truss portals meet both banks without a jump or a swim',()=>{
 const p=i.p
 for(const {x,z,angle,length,name} of spans){
  const dx=-Math.sin(angle),dz=Math.cos(angle),u=name==='anderson'?4:name==='elgin'?-4.2:0
  const r=length/2
  for(const sign of [-1,1]){
   const yaw=Math.atan2(dx*sign,-dz*sign)
   const q={x:x-dx*sign*(r+3)+dz*u,z:z-dz*sign*(r+3)-dx*u,yaw}
   p.place({...i.access.stand(q)??{...q,y:0},yaw})
   const k={...neutral(),gas:1,boost:true,view:yaw}
   const progress=()=>((p.x-x)*dx+(p.z-z)*dz)*sign
   let y=0
   for(let j=0;j<1670&&progress()<=r+2;j++){
    p.travel(k,0,1/60)
    y=Math.max(y,p.y)
    assert.ok(p.y>-.45,name)
   }
   assert.ok(y>3.39&&progress()>r+2,name+' '+sign)
  }
 }
})
