import assert from 'node:assert/strict'
import {loadCity} from './read'
import {Batch} from '../../src/geometry'
import {edges} from '../../src/sg/buildings'
import {massingStyle,streetWall} from '../../src/sg/architecture'

// Scan every eligible facade, including the rarely seen narrow corner lot
// and the ends of long arcades. All coordinates here are parcel-local.
const a=loadCity(),b=new Batch(),leaves=new Batch()
let walls=0,total=0,lowest=100,tallest=0,peak=0,missing=0
const errors:string[]=[]
for(const t of a.towers){
 const style=massingStyle(t)
 if(style==='plain')continue
 const h=t.h-t.base
 edges(t,(x,z,c,s,w,inner)=>{
  if(inner||w<4.214)return
  streetWall(b,leaves,t,style,w,h)
  if(!b.count)return
  const cost=b.count+leaves.count
  peak=Math.max(peak,cost);total+=cost;walls++
  for(const piece of [b,leaves]){
   if(!piece.count)continue
   const [p,q]=piece.pack(true).bounds!
   const foot=p[1]+t.base
   const side=Math.max(Math.abs(p[0]),Math.abs(q[0]))-.5*w
   const height=q[1]-h
   lowest=Math.min(lowest,foot)
   tallest=Math.max(tallest,height)
   if(!(foot>=2.68&&side<1.343&&height<4.21&&p[2]>-4.5&&Number.isFinite(q[2]))){
    if(errors.length<8)errors.push([t.id,style,piece===b?'wall':'leaves',foot,side,height,p[2]].join(' '))
    missing++
   }
  }
 })
}
console.log({walls,lowest,tallest,peak,mean:total/walls,invalid:missing})
assert.equal(missing,0,errors.join('\n'))
assert.ok(walls>400000&&total/walls<186&&peak<3096)
