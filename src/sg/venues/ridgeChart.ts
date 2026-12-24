import {at} from '../../math'
import {RidgeMap,Ctx,text,line,point} from '../../ridgeMap'
import {RidgeHUD} from '../../ridgeHUD'
import type {Atlas} from '../atlas'
import {alongLane,roofAngle,slopes} from '../gelamTiles'
import {district} from '../gelamCourse'

const x0=-82,z0=-151,width=322,height=260
export const roofHUD=(a:Atlas)=>new RidgeHUD(
 node=>new RidgeMap(node,district,ctx=>background(ctx,a),x0,z0,width,height))
function background(ctx:Ctx,a:Atlas){
 ctx.fillStyle='#091927';ctx.fillRect(x0,z0,width,height)
 const trace=(points:Float32Array)=>{
  ctx.beginPath()
  for(let j=0;j<points.length;j+=2){
   const p=alongLane(points[j],points[j+1])
   if(!j)ctx.moveTo(p.x,p.z)
   else ctx.lineTo(p.x,p.z)
  }
 }
 const roads=new Set<number>(),seen=new Set<number>()
 for(let z=-1900;z< -1392;z+=135)for(let x=597;x<1127;x+=135){
  const c=a.cell(x,z)
  for(const t of c.towers){
   if(seen.has(t.id)||t.arcade===1)continue
   seen.add(t.id);trace(t.points);ctx.closePath()
   ctx.fillStyle=t.terrace===undefined?'#152b3b':'#26445a'
   ctx.strokeStyle='#0d1e2a';ctx.lineWidth=.47
   ctx.fill();ctx.stroke()
  }
  for(const t of c.streets){
   if(t.kind>7||roads.has(t.index))continue
   roads.add(t.index);trace(t.points)
   ctx.strokeStyle=t.kind<4?'#315065':'#294252'
   ctx.lineWidth=t.width*.87;ctx.stroke()
  }
 }
 for(const [i,r] of slopes.entries()){
  ctx.beginPath()
  const l=r.walls,v=l[0][0],u=l[l.length-1][0]
  ctx.moveTo(l[0][1],v)
  for(const [z,x] of l)ctx.lineTo(x,z)
  for(const [z,,x] of l.slice().reverse())ctx.lineTo(x,z)
  ctx.closePath()
  ctx.fillStyle=i%2?'#55586c':'#485c6a';ctx.fill()
  ctx.lineWidth=.75;ctx.strokeStyle='#89acbb';ctx.stroke()
  line(ctx,at(r.x,v),at(r.x,u),'#98acba',1.46)
 }
 const gold='#ffca75',ivory='#dee7ea'
 const landmark=alongLane(779,-1793)
 point(ctx,landmark,11.747,'#604f40')
 text(ctx,landmark,'金顶',6.13,gold)
 // Screen up is the axis of Haji Lane. True north is 38.16 degrees right.
 ctx.save();ctx.translate(204,-117)
 point(ctx,at(0,0),14.78,'#081d30')
 ctx.rotate(-roofAngle)
 text(ctx,at(0,-7.34),'N',7.1,ivory)
 ctx.fillStyle=gold;ctx.beginPath();ctx.moveTo(0,-3.34);ctx.lineTo(4,8);ctx.lineTo(0,5);ctx.lineTo(-4,8);ctx.fill()
 ctx.restore()
 for(const [i,key] of ['哈芝巷','阿拉伯街','布索拉街'].entries()){
  text(ctx,at([1,37,93][i],96.65),key,5.73,ivory)
 }
 text(ctx,at(161.8,15),'巴格达街',5.85,ivory)
 text(ctx,at(-19,-104),'北桥路',5.95,ivory)
 for(const x of [-45,148]){
  line(ctx,at(x,-95.6),at(x,87.09),'#395669',.233)
 }
}
