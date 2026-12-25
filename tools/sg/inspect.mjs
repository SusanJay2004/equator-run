import { chromium } from 'playwright-core'
import { readFile,mkdir } from 'node:fs/promises'
import { prepare } from './pack.mjs'
import { createServer } from 'node:http'
import { extname,resolve } from 'node:path'
const mime={'.webp':'image/webp','.jpg':'image/jpeg','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'}
export async function inspection(name,check,params={}){
 if(!params.skip)await prepare()
 const path='output/sg2070/'+name
 await mkdir(path,{recursive:true})
 const server=createServer(async(req,res)=>{
  try{
   let file=new URL(req.url,'http://localhost').pathname.slice(1)
   if(!file||file==='index.html')file='output/sg2070/play/index.html'
   if(!(/^(?:assets|output\/sg2070\/play)\/[a-zA-Z0-9./_-]+$/.test(file)||file==='venue.html')||file.includes('..'))throw Error()
   const data=await readFile(file)
   res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Content-Length':data.length})
   res.end(data)
  }catch{res.writeHead(404);res.end()}
 })
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 let browser
 try{
  browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
  const page=await browser.newPage({viewport:{width:params.w||1366,height:params.h||768},hasTouch:!!params.touch,deviceScaleFactor:params.dpr||1})
  const errors=[],began=Date.now()
  page.setDefaultTimeout(80000)
  page.on('pageerror',e=>{console.error('Page:',e);errors.push(e)})
  page.on('requestfailed',r=>console.warn('Request failed',r.url().split('?')[0].slice(0,180),r.failure()?.errorText))
  page.on('console',m=>{
   const msg=m.text()
   if(m.type()==='error'||msg.includes('GL_INVALID'))errors.push(msg)
   if(msg.length<840||errors.length<3)console.log(m.type(),msg.slice(0,1200))
  })
  const shot=async(id)=>{
   await page.screenshot({path:path+'/'+id+'.png',timeout:50000})
   if(process.env.ER_STILLS)await page.screenshot({path:path+'/'+id+'.jpg',type:'jpeg',quality:93,timeout:50000})
   console.log('Shot',id,Math.round((Date.now()-began)/100)/10)
  }
  const origin=params.url||('http://127.0.0.1:'+server.address().port+'/')
  await check(page,shot,origin)
  if(errors.length)throw Error(errors[0])
 }finally{await browser?.close();server.close()}
}
if(process.argv[3]==='cover')await inspection(process.argv[2],async(p,shot,url)=>{
 await p.goto(url+'?preview=1')
 for(const [key,width,height] of [['cover',1366,768],['wide',1480,616],['mobile',390,844],['landscape',760,352]]){
  await p.setViewportSize({width,height});await p.evaluate(()=>document.fonts.ready)
  await shot(key)
 }
})
