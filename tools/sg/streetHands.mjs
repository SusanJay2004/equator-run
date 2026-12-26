import assert from 'node:assert/strict'
import {inspection} from './inspect.mjs'
await inspection(process.argv[2]||'hands',async(page,shot,url)=>{
 await page.goto(url)
 await page.waitForFunction(()=>window.er?.ready||!document.getElementById('fault').hidden,undefined,{timeout:135000})
 assert.ok(await page.evaluate(()=>er.ready))
 await page.evaluate(()=>{
  er.g.level=2;er.g.resolution=1;er.g.blood=true
  er.g.clock='hold';er.g.hour=16.5;er.g.weather='after';er.r.apply(true,true)
 })
 await page.keyboard.press('Enter')
 await page.waitForFunction(()=>er.playing)
 await page.evaluate(()=>{
  const i=er.i,p=i.p,start=p.pose(),step=er.play.bind(er)
  er.play=()=>{}
  const list=[]
  i.street.hosts.add(list)
  window.resetScene=()=>{
   list.length=0
   er.career.stop();i.street.clear()
   er.controls.clear();er.run=0
   p.mode='foot';p.place(start);i.sync();i.follow.set(start.yaw,0);er.visibility()
  }
  window.place=(distance,side,style=0)=>{
   const yaw=i.follow.yaw,dir=Math.sin(yaw),c=Math.cos(yaw)
   const actor={x:p.x+distance*dir+side*c,z:p.z-distance*c+side*dir,y:p.y,yaw:yaw+Math.PI,
    speed:0,phase:0,look:0,seed:14874+list.length,style}
   list.push(actor)
   return actor
  }
  window.draw=n=>{
   while(n>0){
    const k=Math.min(3,n)
    step(performance.now(),k/60)
    n-=k
   }
   for(let j=0;j<5;j++)step(performance.now(),0)
   const h=i.street.hands
   return {lock:er.controls.locked,drawn:h.drawn,aim:h.aiming,strike:h.strike,focus:h.focus,hit:h.hit,
    fx:h.flashes.length,solid:h.flashes.at(-1)?.solid,mode:i.follow.mode,
    target:list.map(q=>q.response?.kind),heat:er.career.patrol.heat,
    reticle:!document.querySelector('#reticle').hidden,visible:er.r.v.cast.actor().group.visible,
    gaze:[h.dir.x,h.dir.y,h.dir.z],flags:[er.controls.attack,er.controls.aim]}
  }
  resetScene()
  place(1.05,.074,4);place(1.4,2,3)
  draw(3)
 })
 const sim=n=>page.evaluate(n=>draw(n),n)
 await page.mouse.click(702,378)
 const punch=await sim(12)
 console.log('Left',punch)
 assert.ok(punch.strike>.38&&punch.strike<.54)
 assert.equal(punch.target[0],'fall')
 assert.equal(punch.target[1],'flee')
 assert.equal(punch.heat,1)
 await shot('swing')
 await sim(39)
 await shot('recovery')
 await page.evaluate(()=>{resetScene();draw(7)})
 await page.keyboard.press('q')
 const hip=await sim(28)
 assert.ok(hip.drawn&&hip.reticle)
 await shot('hip')
 await page.mouse.down({button:'right'})
 const aimed=await sim(47)
 console.log('Right',aimed)
 assert.ok(aimed.aim&&aimed.drawn)
 await page.evaluate(()=>{
  place(9,.606,8)
  place(8,-1.72,11)
  draw(3)
 })
 await shot('aim')
 await page.mouse.down({button:'left'})
 await page.mouse.up({button:'left'})
 const shotFirst=await sim(2)
 console.log('Both',shotFirst)
 assert.ok(shotFirst.aim&&shotFirst.fx&&shotFirst.hit)
 assert.equal(shotFirst.heat,2)
 assert.equal(shotFirst.target[0],'fall')
 await shot('flash')
 await page.mouse.up({button:'right'})
 await sim(36)
 await page.keyboard.press('v')
 await page.keyboard.press('v')
 await page.mouse.down({button:'right'})
 const eye=await sim(36)
 assert.equal(eye.mode,2)
 assert.ok(eye.aim&&eye.visible)
 await shot('first')
 const alignment=await page.evaluate(()=>{
  const d=er.r.d,root=er.r.v.prop.group
  const sight=(z)=>{
   const p=d.camera.position.clone().set(0,.102,z).applyMatrix4(root.matrixWorld).project(d.camera)
   return [p.x,p.y]
  }
  return [sight(.026),sight(-.159)]
 })
 console.log('Sights NDC',alignment)
 assert.ok(alignment.every(([x,y])=>Math.abs(x)<.017&&Math.abs(y)<.065),'the glow sights must converge on the centre of the view')
 await page.mouse.up({button:'right'})
 await sim(29)
 await shot('first-hip')
 await page.keyboard.press('q')
 const holstered=await sim(30)
 assert.ok(!holstered.drawn&&!holstered.reticle)
 await page.setViewportSize({width:393,height:852})
 await page.evaluate(()=>{
  er.g.screen.touch=true;resetScene()
  draw(5)
 })
 await page.waitForTimeout(120)
 await sim(5)
 const press=async sel=>page.locator('#touch '+sel).click({timeout:4500})
 await shot('phone')
 await press('[data-cmd=equip]')
 assert.ok((await sim(24)).drawn)
 await shot('phone-gun')
 await press('[data-hold=KeyU]')
 assert.ok((await sim(4)).fx)
 await page.setViewportSize({width:780,height:374})
 await page.waitForTimeout(90)
 await sim(12)
 await shot('landscape')
 assert.ok(!await page.evaluate(()=>er.crashed))
},{w:1392,h:792})
