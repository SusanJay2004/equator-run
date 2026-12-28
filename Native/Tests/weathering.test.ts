import {test} from 'node:test'
import assert from 'node:assert/strict'
import {SkinClimate,type Activity} from '../Sim/weathering'

const street:Activity={actor:0,garment:0,rain:1,swim:0,shade:false,helmet:false,sprint:0,preview:false}
function play(m:SkinClimate,t:number,input:Activity=street,fps=60){
 let sample:number[]=[]
 for(let i=0;i<Math.round(t*fps);i++)sample=m.step(1/fps,input)
 return sample
}
test('a downpour leaves moisture after entry, not instant mirror skin or perpetual falling rain',()=>{
 const m=new SkinClimate()
 const wet=play(m,6)
 assert.ok(wet[0]>.88&&wet[1]>.68&&wet[3]>.96)
 const room={...street,shade:true}
 const pause=m.step(0,room)
 assert.deepEqual(pause,wet)
 const justIn=play(m,.35,room)
 assert.ok(justIn[0]>.71&&justIn[1]>.63&&justIn[3]<.1)
 const inside=play(m,70,room)
 assert.ok(inside[0]<.06&&inside[1]>inside[0]&&inside[1]<.28)
})
test('new clothes, previews, a motorcycle visor, sweat and swimming have separate responses',()=>{
 const m=new SkinClimate()
 const visor=play(m,6,{...street,helmet:true})
 assert.ok(visor[0]<.12&&visor[1]>.66)
 assert.deepEqual(m.step(.01,{...street,preview:true}),[0,0,0,0])
 const fresh=m.step(.01,{...street,garment:1,shade:true})
 assert.ok(fresh[1]<.04)
 const swim=play(m,.8,{...street,garment:8,swim:1,shade:true})
 assert.ok(swim[0]>.9&&swim[1]>.92)
 const next=m.step(.016,{...street,actor:2,shade:true})
 assert.ok(next[0]===0&&next[1]===0)
 const sprint=play(m,12,{...street,actor:2,rain:0,sprint:1})
 assert.ok(sprint[2]>.75&&sprint[0]===0&&sprint[1]===0)
 const rest=play(m,2,{...street,actor:2,rain:0})
 assert.ok(rest[2]<sprint[2]&&rest[2]>.56)
})
test('surface timing is independent of rendering frequency',()=>{
 const input={...street,rain:.76,sprint:.51}
 const a=play(new SkinClimate(),4,input,30)
 for(const fps of [50,60,90,120,144]){
  const b=play(new SkinClimate(),4,input,fps)
  for(let i=0;i<a.length;i++)assert.ok(Math.abs(a[i]-b[i])<.0001)
 }
})
