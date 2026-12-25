import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Journal,visualsKey} from '../src/sg/book'

test('A lighting link changes the scene without replacing saved time and weather',()=>{
 const entries=new Map<string,string>()
 const store={getItem:(k:string)=>entries.get(k)??null,setItem:(k:string,v:string)=>{entries.set(k,v)}}
 const saved=()=>JSON.parse(entries.get(visualsKey)!)
 const j=new Journal(store)
 j.visual.clock='sg';j.visual.weather='live'
 const hour=j.visual.hour
 assert.ok(!j.stageLight('__proto__')&&!j.stageLight('constructor')&&!j.stagedLight)
 for(const s of ['dawn','sunset','blue','midnight','lightning','lagoon','street']){
  assert.ok(j.stageLight(s))
  assert.equal(j.visual.clock,'hold')
  assert.ok(j.stagedLight)
  j.visual.level=3
  j.config()
  assert.deepEqual([saved().clock,saved().weather,saved().hour,saved().level],['sg','live',hour,3])
 }
 const next=new Journal(store)
 assert.deepEqual([next.visual.clock,next.visual.weather],['sg','live'])
 j.acceptLight();j.visual.hour=8.53;j.config()
 assert.equal(j.stagedLight,false)
 assert.deepEqual([saved().hour,saved().clock,saved().weather],[8.53,'hold','after'])
})
