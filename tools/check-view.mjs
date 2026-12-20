import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdir} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

// Render two views at the exact same simulation time. Exercise the camera in
// shop doorways, on the bridge and above the rooftops, including reflective
// ground and the shadow pass. Only this disposable build includes lab hooks.
await mkdir('output',{recursive:true})
execFileSync(process.execPath,['tools/build.mjs','--test'],{stdio:'inherit'})
const points=[
 ["people",717.311,1.53,-309.9,717.5,13.431,-402.79,18.52,62,0.65,15.13],
 ["clerk",718.572,1.683,-354.99,729.452,2.44,-353.4,18.4,57,0.54,35.43],
 ["couple",713.42,1.427,-322.41,708.14,1.451,-327.65,18.97,53,0.56,31.26],
 ["haji",672.041,1.671,-305.951,672,3.867,-345.5,18.67,54,0.61,81.6],
 ["table",672.51,1.49,-308.28,671.86,2.184,-315.122,18.22,62,0.59,32.75],
 ["art",741.73,1.56,-346.787,751.537,4.45,-341.2,18.37,63,0.65,29.2],
 ["horn",671.44,1.462,-300.426,683.29,4.57,-314.11,18.29,54,0.61,27.4],
 ["lantern",-522.5,1.73,79,-523,6,-80,19.1,64,0.72],
 ["orchard",-607,2.13,-469,404,11.4,-469,18.59,64,0.74],
 ["bridge",-140,4.15,236.5,82,17,-21,18.32,68,0.75],
 ["flyer",688,2.1,-110,771,26,-70,18.32,60,0.22],
 ["estate",-610,1.766,-816,-220,10,-819,17.2,65,0.62],
 ["east-cross",1342,21,275,1678,17,254,18.58,47,0.54],
 ["east-joo",1741,1.483,68,1746,2.471,-14,17.66,60,0.25],
 ["east-roof",1825,46,230,1831,4,164,11,64,0.07],
 ["east-walk",1757.75,1.737,-46,1758,1.63,-24,11.371,53,0.13],
 ["east-inn",1746.123,1.696,-39,1759,3.982,-52,10.45,56,0.1],
 ["east-night",1737,1.88,53.14,1728,3.693,31,19.33,57,0.93],
 ["east-night2",1727,2.94,80.7,1734,3.18,164,20.62,52,1],
 ["east-east",1904,1.121,666.4090445304136,1931,1.72,669.0688177643513,16.69,58,0.22],
 ["east-west",1822,2.266,679.2227422097307,1801,1.88,681.5900841013704,18.791,58,0.22],
 ["east-tile",1622,2.03,590,1630,3.11,570,17.7,62],
 ["east-arc",1631,1.673,577,1630,2.147,569,17.62,68],
 ["east-counter",1595.7,1.73,-25,1610,3,-32,20.785,69,0.781],
 ["east-pearl",1834.82,2.26,-28.78,1834.59,4,-58.27,20.582,56,0.83],
 ["east-bridge-high",1296,16.8,-110,1680,3.11,-114,9.633,54,0.2],
 ["east-house",1843,1.782,174.58,1857,2.68,165,16.35,59,0.627],
 ["east-swim",2219,1.52,416.23,2215,1.09,390,11.37,55,0.167],
 ["east-pool-high",2231,12.62,383.93,2215,1,401,20.31,67,0.918]
]
for(let i=0;i<14;i++){
 const x=[672,717.5,763,717.5][i%4]+.35*(i%6)-.21,z=-310-i*5.25
 points.push(['alley'+i,x,1.68+(i%3===0?(i%7)+1:0),z,x+20*Math.sin(i*4),1.77+(i%5)*1.8,z-20*Math.cos(i*4),18.5,66,.6,i*4.79])
}
for(let i=0;i<31;i++){
 const [x,z]=[[-522,50],[-142,235],[825,-457],[-612,-465],[306,-631],[-897,-110],[236,-81],[610,-110],[-513,-277],[-522,238],[717.5,-386.2]][i%11]
 const y=i<11?1.67:i<22?13.32:54
 points.push(['street'+i,x,y,z,x+72*Math.sin(i*1.83),Math.max(0,y-22)+i%5*3,z-72*Math.cos(i*1.83),18.57,64,.679,i*2.76])
}

const browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{
  if(m.type()==='error'||m.type()==='warning'&&/GL_INVALID|WebGL:|shader error|THREE\./i.test(m.text()))errors.push(m.text().slice(0,240))
 })
 await page.goto(pathToFileURL('output/test.html').href+'?demo=free',{timeout:100000})
 await page.waitForFunction(()=>window.lab?.frames()>4,null,{timeout:110000})
 await page.evaluate(()=>{
  const {app,g,c,p}=lab,d=c.display,cam=d.camera
  app.state='capture'
  app.prefs.quality=2
  d.resize(2,1)
  const canvas=document.createElement('canvas')
  canvas.width=d.canvas.width;canvas.height=d.canvas.height
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  window.compare=([name,x,y,z,ax,ay,az,h=18.42,fov=56,wet=.53,t=7])=>{
   cam.clearViewOffset()
   cam.position.set(x,y,z);cam.lookAt(ax,ay,az);cam.fov=fov
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   g.hour=h;g.t=t;g.rain=0;g.wet=wet
   p.mode='foot';p.move({x:x+26,y:0,z:z+16,yaw:0})
   function frame(on){
    d.sight.enabled=on;c.scenery.prepass=on
    for(let k=0;k<3;k++){
     d.lastMirror=d.lastShadow=-27
     c.draw(p,g.traffic,g.parked,g.state,.016,k===0,true,g)
    }
    ctx.drawImage(d.renderer.domElement,0,0,canvas.width,canvas.height)
    return [ctx.getImageData(0,0,canvas.width,canvas.height).data,d.metrics.tris,d.metrics.draws]
   }
   const [a,tris0,calls0]=frame(false),[b,tris1,calls1]=frame(true)
   let changed=0,high=0,light=0,dark=255
   for(let i=0;i<a.length;i+=4){
    light=Math.max(light,b[i]);dark=Math.min(dark,b[i])
    const diff=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
    if(diff>=8)changed++
    if(diff>=40)high++
   }
   return {name,tris0,tris1,calls0,calls1,changed,high,contrast:light-dark}
  }
 })
 let saved=0,calls=0,total=0,changed=0
 const failures=[]
 for(const point of points){
  const stats=await page.evaluate(p=>window.compare(p),point)
  if(stats.changed>16||stats.high>2||stats.contrast<15)failures.push(stats)
  saved+=stats.tris0-stats.tris1;calls+=stats.calls0-stats.calls1
  total+=stats.tris0;changed+=stats.changed
 }
 console.log({samples:points.length,saved,calls,total,changed})
 assert.deepEqual(errors,[])
 assert.deepEqual(failures,[])
 assert.ok(saved>total*.05)
}finally{await browser.close()}
