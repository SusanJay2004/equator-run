import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {smooth} from '../../src/math'
import {windField} from '../Forge/windField'

test('the offshore wave table repeats without a seam, a clipped crest or a preferred row',()=>{
 const n=256,m=windField(n)
 assert.equal(m.data.byteLength,n*n*4)
 const a=m.data
 const at=(x:number,y:number,k:number)=>a[(((y+n)%n)*n+(x+n)%n)*4+k]-127.5
 let edge=0,inside=0,limit=0,jac=0,err=0,power=0
 let sum=[0,0,0,0],xx=[0,0,0,0],stripes=0
 for(let y=0;y<n;y++){
  let strip=0
  for(let x=0;x<n;x++){
   const val=at(x,y,2)
   strip+=val
   const v=Math.abs(at(x+1,y,2)-val)
   if(x===n-1)edge+=v
   else inside+=v
   for(let k=0;k<4;k++){
    const z=at(x,y,k)
    sum[k]+=z;xx[k]+=z*z
    if(Math.abs(z)===127.5)limit++
   }
   for(let k=0;k<2;k++){
    const d=k===0?at(x+1,y,2)-at(x-1,y,2):at(x,y+1,2)-at(x,y-1,2)
    const slope=at(x,y,k)
    jac+=d*slope;err+=d*d;power+=slope*slope
   }
  }
  stripes+=(strip/n)**2
 }
 for(const k of [0,1,2,3]){
  assert.ok(Math.abs(sum[k])/n/n<1)
  assert.ok(Math.sqrt(xx[k])/n>14)
 }
 assert.ok(limit<.006*n*n)
 assert.ok(Math.abs(edge*(n-1)/inside-1)<.35)
 assert.ok(jac/Math.sqrt(err*power)>.986)
 assert.ok(stripes*n/xx[2]<.016)
 assert.ok(xx[0]/xx[1]>1.31)
 assert.ok(windField(n).data.equals(a))
 assert.throws(()=>windField(237))
})

test('a fast launch leaves no bright cut at the end of the visible prop wash',()=>{
 const source=readFileSync('Native/Forge/Shaders/Sea.ush','utf8')
 const swell=readFileSync('Native/Forge/Shaders/Swell.ush','utf8')
 const history=readFileSync('Native/Equator/Source/Equator/WakeTrace.h','utf8')
 const end=Number(source.match(/wakeLimit\s*=\s*([\d.]+)/)?.[1])
 const start=Number(source.match(/smoothstep\(([\d.]+),wakeLimit,sqrt\(wakeDistance2\)/)?.[1])
 const age=Number(swell.match(/best\.w\*=1\.-smoothstep\(([\d.]+),1\.,best\.z\)/)?.[1])
 const seconds=4*Number(history.match(/Kind==2\?([\d.]+):/)?.[1])
 assert.match(source,/wakeDistance2<wakeLimit\*wakeLimit/)
 assert.match(source,/power=section\.w\*wakeFade/)
 assert.ok(start>=18&&end>start&&end<60&&age>0&&age<1&&seconds>0)
 // The old 30.66 m work radius cut at nearly half power in this turn.
 for(const speed of [32,36,48]){
  const power=(d:number)=>d>=end?0:(1-smooth(age,1,d/(seconds*speed)))*(1-smooth(start,end,d))
  assert.equal(power(18),1)
  for(let i=0;i<end*100;i++){
   const delta=power(i/100)-power((i+1)/100)
   assert.ok(delta>=0&&delta<.0021)
  }
  assert.ok(power(end-.01)<.00005)
 }
})
