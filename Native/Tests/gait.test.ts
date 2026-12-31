import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {Vector3} from 'three'
import {newRun} from '../../src/sg/book'
import {goldenShoe} from '../../src/sg/island'
import {B} from '../../src/sg/cut'
import {footing} from '../../src/sg/stride'
import {Driver,Keys} from '../Sim/driver'
import {cityMap} from '../Sim/world'

const dir=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
const sweeps=[
 ['run',Keys.Forward|Keys.Run],['walk',Keys.Forward|Keys.Slow],['strafe',Keys.Right],
 ['reverse',Keys.Back],['brisk',Keys.Forward],['turn',0],['stop',Keys.Run|Keys.Forward],
 ['sidestep',Keys.Right|Keys.Back]
] as const
const rank=(items:number[],q:number)=>items.length?items.sort((a,b)=>a-b)[Math.floor(q*(items.length-1))]:0

// At night a passing car clears the right boot during the first sidestep.
// Exercise the release as well as the clear daytime path.
for(const hour of [12,22.82])test('actual feet and head in world space under acceleration, support, turns and braking at '+hour,()=>{
 const g=new Driver(cityMap(join(dir,'Survey')),dir,newRun()),{i}=g
 try{
  i.sky.weather='cloud'
  i.sky.setTime('hold',hour)
  const faults:string[]=[]
  for(let id=0;id<4;id++)for(const [name,keys] of sweeps){
   i.active=id
   assert.ok(g.enter({point:goldenShoe,mode:'foot',yaw:goldenShoe.yaw}))
   const actor=g.resolve().actor
   let top=0,peak=0,launch=0,brake=0,side=0
   const flat:(Vector3|undefined)[]=[],slip:number[]=[],floor:number[]=[],head:number[]=[],stride:number[]=[]
   let last:Vector3|undefined,altitude:number|undefined,climb=0
   for(let n=0;n<180;n++){
    const held=n>19&&(name!=='stop'||n<83)?keys:0
    const dx=name==='turn'&&n>10&&n<102?.038:0
    const {view:p}=g.step({dt:1/60,held,dx,dy:0,aspect:16/9})
    top=Math.max(top,p.speed)
    launch=Math.max(launch,p.driveLean);brake=Math.min(brake,p.driveLean);side=Math.max(side,p.crossLean)
    if(n>30)stride.push(p.stride)
    actor.group.updateMatrixWorld(true)
    const hat=actor.flex[B.crown].getWorldPosition(new Vector3()).sub(actor.group.position)
    hat.y+=actor.group.position.y
    const worldY=hat.y
    if(altitude!==undefined)climb=Math.max(climb,Math.abs(worldY-altitude)*100)
    altitude=worldY
    if(last&&process.env.EQUATOR_GAIT&&hat.distanceTo(last)>.076)console.log('jolt',id,name,n,hat.distanceTo(last))
    if(last)head.push(hat.distanceTo(last)*100)
    last=hat
    for(let j=0;j<2;j++){
     const bone=actor.flex[B.ankleL+j*3]
     const at=(z:number,h:number)=>new Vector3(0,-h,z).applyMatrix4(bone.matrixWorld)
     const toe=at(-.156,.107),heel=at(.074,.108)
     const f=footing(p.step,p.stride,2*j-1,i.active,p.axisX,p.axisF,p.ankleTurn)
     const height=Math.min(toe.y,heel.y)-p.y
     peak=Math.max(peak,height)
     const off=(v:Vector3)=>v.y-i.p.terrain.at(v.x,v.z,p.y,.213,1)
     const ground=Math.min(off(toe),off(heel))
     if(process.env.EQUATOR_GAIT && ground<-.0025)console.log('dip',id,name,n,j,off(toe),off(heel))
     floor.push(ground*100)
     const contact=f.cycle>f.plant*.21&&f.cycle<f.plant*.605&&p.stride>1.09&&Math.abs(height)<.009
     if(contact&&flat[j]){
      const distance=100*toe.distanceTo(flat[j]!)
      if(process.env.EQUATOR_GAIT && distance>2.4)console.log('slide',id,name,n,j,distance,p.stride,p.step%(Math.PI*2))
      slip.push(distance)
     }
     flat[j]=contact?toe:undefined
    }
   }
   if(name==='run'||name==='stop'){
    assert.ok(top>9)
    assert.ok(launch>.29&&launch<=1,'the upper body must anticipate a sprint')
   }
   if(name==='stop')assert.ok(brake<-.21&&brake>=-1,'braking must counter the forward lean')
   if(name==='strafe')assert.ok(side>.22&&side<=1,'sidesteps need balance')
   if(name==='turn')assert.ok(peak>.04&&launch===0,'stationary pivot should unweight the foot')
   if(rank(floor,0)<=-.25)faults.push(`${id} ${name} sole pierced ground by ${-rank(floor,0)} cm`)
   if(name==='run'||name==='walk'||name==='brisk'||name==='strafe')assert.ok(slip.length>=10)
   const label=id+' '+name
   if(climb>8.6)faults.push(`${label} vertical step over kerb ${climb} cm`)
   if(rank(slip,1)>=2.4)faults.push(`${label} planted sole slipped ${rank(slip,1)} cm`)
   if(rank(head,.95)>=4.12)faults.push(`${label} high head displacement ${rank(head,.95)} cm`)
   if(rank(head,1)>=7.6)faults.push(`${label} single head displacement ${rank(head,1)} cm`)
   if(process.env.EQUATOR_GAIT)console.log(label,[top,rank(stride,.5),rank(floor,0),peak*100,slip.length,rank(slip,.95),rank(slip,1),rank(head,.95),rank(head,1)].map(x=>x.toFixed(3)).join(' '))
  }
  assert.deepEqual(faults,[])
 }finally{g.dispose()}
})
