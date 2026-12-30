import assert from 'node:assert/strict'
import {test} from 'node:test'
import {mkdtempSync,readFileSync,writeFileSync,unlinkSync,rmdirSync} from 'node:fs'
import {join} from 'node:path'
import {newRun} from '../../src/sg/book'
import {goldenShoe} from '../../src/sg/island'
import {request} from '../Sim/wire'
import {Driver,Keys} from '../Sim/driver'
import {cityMap} from '../Sim/world'
import {Desk} from '../Sim/desk'
import {Settings} from '../Sim/settings'

test('older preferences seed all three sensitivities once, and the new choices save separately',t=>{
 const dir=mkdtempSync(join(process.env.EQUATOR_WORK!,'look-')),file=join(dir,'Display.json')
 writeFileSync(file,JSON.stringify({look:1.4,volume:.52}))
 t.after(()=>{unlinkSync(file);rmdirSync(dir)})
 const s=new Settings(dir,false)
 assert.deepEqual([s.v.look,s.v.rideLook,s.v.aimLook,s.v.recenter],[1.4,1.4,1.4,true])
 assert.ok(s.adjust('look',1)&&s.adjust('rideLook',-1)&&s.adjust('aimLook',-1)&&s.adjust('aimLook',-1)&&s.adjust('recenter',1))
 const r=new Settings(dir,false)
 assert.deepEqual([r.v.look,r.v.rideLook,r.v.aimLook,r.v.recenter,r.v.volume],[1.5,1.3,1.2,false,.52])
 for(const id of ['look','rideLook','aimLook','recenter'])assert.ok(r.rows().find(row=>row.id===id)?.tag)
 writeFileSync(file,JSON.stringify({...JSON.parse(readFileSync(file,'utf8')),rideLook:19,aimLook:-2}))
 const fixed=new Settings(dir,false)
 assert.deepEqual([fixed.v.rideLook,fixed.v.aimLook],[2.4,.3])
})
test('empty-button mouse input orbits a moving vehicle, respects optional centring and cannot fire from a menu',()=>{
 const root=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
 const g=new Driver(cityMap(join(root,'Survey')),root,newRun())
 try{
  const {i}=g
  i.population=i.trafficScale=0
  assert.ok(g.enter({point:goldenShoe,mode:'car',model:5,yaw:goldenShoe.yaw}))
  const d=new Desk(g,true,root),f=i.follow
  const frame=(dx:number,held=0,keys:string[]=[])=>{
   const c=d.input(request(JSON.stringify({dt:1/60,dx,dy:.008*Number(!!dx),held,keys})))
   const a=g.step(c)
   d.style(a)
   return c
  }
  Object.assign(d.settings.v,{look:1.65,rideLook:.84,aimLook:.42,recenter:false})
  const c=frame(.25)
  assert.ok(Math.abs(c.dx-.21)<.00001&&Math.abs(f.pan-.21)<.00001)
  for(let n=0;n<169;n++)frame(0,Keys.Forward)
  assert.ok(Math.abs(f.pan-.21)<.00001)
  assert.ok(d.settings.adjust('recenter',1))
  for(let n=0;n<146;n++)frame(0)
  assert.ok(Math.abs(f.pan)<.01)
  assert.ok(g.enter({point:goldenShoe,mode:'foot',yaw:goldenShoe.yaw}))
  assert.equal(frame(.25).dx,.4125)
  const h=i.street.hands
  h.toggle()
  assert.equal(frame(.25,Keys.Aim).dx,.105)
  const blocked=frame(.15,Keys.Aim|Keys.Attack,['Tab'])
  assert.ok(!blocked.dx&&!blocked.held&&!h.flashes.length)
  frame(0,0,['settings',...Array<string>(7).fill('Down')])
  const panel=d.panel()
  assert.ok(panel&&'tip' in panel&&panel.tip?.includes('直接环视')&&panel.tip.includes('O'))
  frame(0,0,['Escape','Escape','/'])
  for(let j=0;j<4;j++){
   const page=d.panel()
   assert.ok(page&&'rows' in page&&page.rows.length>0&&page.rows.length<=10)
   frame(0,0,['Right'])
  }
 }finally{g.dispose()}
})
