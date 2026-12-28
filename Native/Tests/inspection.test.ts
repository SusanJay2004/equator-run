import test from 'node:test'
import {strict as assert} from 'node:assert'
import {join} from 'node:path'
import {screenTour,canInspect,inspectScenes,stepsPerStop} from '../Sim/inspection'
import {request} from '../Sim/wire'
import {newRun} from '../../src/sg/book'
import {cityMap} from '../Sim/world'
import {Driver} from '../Sim/driver'
import {Desk} from '../Sim/desk'
import {goldenShoe} from '../../src/sg/island'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'

test('a render check needs a unique disposable profile and can never replace an existing save',()=>{
 const token='38da70492644bcf12ffce574607cb767'
 const q=join('EquatorRender-'+token,'Saved','SaveGames')
 assert.equal(canInspect(q,token,false,false),true)
 for(const folder of ['Saved/SaveGames',join('EquatorRender-'+token,'SaveGames'),join('Equator','Saved','SaveGames'),q+'/other'])assert.equal(canInspect(folder,token,false,false),false)
 for(const arg of ['',undefined,'1',token+'a',token.slice(1),'A'.repeat(32),'9'.repeat(32)])assert.equal(canInspect(q,arg,false,false),false)
 assert.equal(canInspect(q,token,true,false),false)
 assert.equal(canInspect(q,token,false,true),false)
})
test('the fixed delivery tour traverses the ordinary input and camera path at two frame rates',()=>{
 const workspace=process.env.EQUATOR_WORK!
 const dir=join(workspace,'..','Equator','Content','IsleData')
 const root=mkdtempSync(join(workspace,'inspection-'))
 writeFileSync(join(root,'Display.json'),JSON.stringify({clock:'hold',hour:16.75,weather:'after'}))
 const driver=new Driver(cityMap(join(dir,'Survey')),dir,newRun())
 try{
  for(const fps of [30,75]){
   const desk=new Desk(driver,false,root)
   assert.equal(driver.enter({point:goldenShoe,mode:'car',yaw:goldenShoe.yaw}),true)
   driver.i.toggle()
   driver.i.active=0
   driver.i.follow.set(goldenShoe.yaw,0)
   const out=new Set<string>()
   for(let i=1;i<=stepsPerStop*(inspectScenes.length+1);i++){
    const c=request(JSON.stringify({id:i,dt:1/fps,keys:['L'],held:1024,dx:1,dy:1,aspect:16/9}))
    const shot=screenTour(c)
    assert.ok(!c.keys.includes('L'))
    assert.equal(c.subject,'')
    if(shot==='done')break
    const now=driver.step(desk.input(c))
    desk.style(now)
    if(!shot)continue
    assert.ok(!out.has(shot))
    out.add(shot)
    const check=JSON.stringify({shot,fps,camera:driver.i.follow.mode,page:desk.page,foot:now.foot,actor:desk.actor,model:driver.i.p.model})
    if(shot==='menu')assert.equal(desk.page,'title',check)
    else if(shot.startsWith('portrait')){
     assert.equal(desk.page,'photo',check)
     assert.equal(desk.actor,Number(shot.at(-1))-1,check)
     assert.ok((desk.photoOptions()?.focusM??0)>.3,check)
    }else if(shot==='saddle')assert.equal(now.helmet,true,check)
    else if(shot==='chase')assert.equal(now.foot,false,check)
    else if(shot==='driving')assert.ok(now.cockpit,check)
    else if(shot==='inside')assert.ok(driver.room,check)
    else if(shot==='map')assert.equal(desk.page,'map',check)
    else if(shot==='chapter')assert.equal(driver.career.playing,true,check)
    else{
     assert.equal(desk.page,undefined,check)
     assert.equal(now.foot,true,check)
     assert.equal(driver.room,undefined,check)
    }
   }
   assert.deepEqual(Array.from(out),inspectScenes)
   if(driver.career.playing)driver.career.stop()
  }
 }finally{
  driver.dispose()
  rmSync(root,{recursive:true,force:true,maxRetries:3})
 }
})
