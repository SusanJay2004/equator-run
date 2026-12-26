// Recapture splash art and the 800 Beach Road guide in the game renderer.
// Write to the inspection directory. Nothing in assets/ gets replaced here.
import {writeFile} from 'node:fs/promises'
import {inspection} from './inspect.mjs'
import {run} from './harness.mjs'
const name=process.argv[2]||'stills'
if(!/^[a-z0-9_-]+$/i.test(name))throw Error('Invalid label')
const capture=async(p,file,quality=92)=>{
 const session=await p.context().newCDPSession(p)
 try{
  const {data}=await session.send('Page.captureScreenshot',{format:'webp',quality,fromSurface:true})
  const image=Buffer.from(data,'base64')
  if(image.length<15000)throw Error('Incomplete image')
  await writeFile('output/sg2070/'+name+'/'+file+'.webp',image)
  console.log(file,image.length)
 }finally{await session.detach()}
}
if(!process.argv.includes('--beach'))await inspection(name,async(p,shot,url)=>{
 await p.addInitScript(()=>localStorage.setItem('equator.run.sg.4.visuals',JSON.stringify({level:3,resolution:1})))
 await p.goto(url)
 await p.waitForFunction(()=>window.er?.ready,null,{timeout:180000})
 await p.addStyleTag({content:'#still,#intro,#counter,#loading,#pop{display:none!important}'})
 await p.evaluate(async()=>{
  // Hold the same pose and camera as the first live frame. Let the
  // temporal resolver settle without advancing traffic or the sun.
  er.busy=true
  const {r}=er
  r.titleTime=0
  r.d.invalidate()
  for(let i=0;i<18;i++){
   if(i%3===2)await new Promise(done=>requestAnimationFrame(done))
   r.title(0)
  }
  if(innerWidth!==2304||innerHeight!==1296||r.d.stats.width<2304||r.d.stats.height<1296||r.d.r.getContext().isContextLost())
   throw Error('Splash did not render at full resolution')
 })
 await capture(p,'first-light')
 await shot('first-light')
 await p.addStyleTag({content:`#intro{display:flex!important;justify-content:center}
  .title-tools,#start,#intro-bottom,#intro:after{display:none!important}
  #intro header{margin-bottom:3.5vh}
  #intro .title-brand{font-size:1.19vw}
  #intro .cover{margin:0;padding:0;width:32vw}
  #intro .legal{position:absolute;left:var(--rail);right:var(--rail);bottom:4.4vh;font-size:.93vw;color:#d4dfe9}`})
 await p.evaluate(async()=>{
  document.querySelector('#intro .legal button').textContent='© OpenStreetMap contributors · openstreetmap.org/copyright'
  await document.fonts.ready
 })
 await shot('share')
},{w:2304,h:1296})
if(!process.argv.includes('--splash'))await run('tools/sg/clapper.ts',async(p,shot)=>{
 await p.waitForFunction(()=>typeof window.view==='function'||window.error,null,{timeout:180000})
 const rects=[
  [122,-59,45,19.28,58]
 ]
 const a=Math.atan2(-71.2,94.2),r=180/Math.PI
 for(const [i,[u,v,y,hour,fov]] of rects.entries()){
  const dx=u*Math.cos(a)-v*Math.sin(a),dz=u*Math.sin(a)+v*Math.cos(a)
  const q=[1455.7+dx,-1849.3+dz,y,r*Math.atan2(-dx,dz),r*Math.atan2(26-y,Math.hypot(u,v)),hour,'after',3,fov]
  console.log('Beach Road',i,await p.evaluate(q=>window.view(...q),q))
  await capture(p,'amber-mile',90)
  await shot('amber-mile')
 }
},1188,1296,name)
