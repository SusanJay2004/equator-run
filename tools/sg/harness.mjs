import { chromium } from 'playwright-core'
import {build} from 'esbuild'
import {createServer} from 'node:http'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {resolve,extname} from 'node:path'
import {performance} from 'node:perf_hooks'
export async function run(entry,task,width=1280,height=720,label="lab",options={}){
 const t=performance.now()
 const bundle=await build({entryPoints:[entry],write:false,platform:'browser',format:'iife',bundle:true,target:'es2022',minify:false,legalComments:'none',charset:'utf8',define:{__DEV__:'true'},loader:{'.webp':'dataurl','.jpg':'dataurl','.woff2':'dataurl','.mp3':'dataurl','.ogg':'dataurl','.hdr':'dataurl'},...options.build})
 const source=bundle.outputFiles[0].contents
 console.log('Bench',label,entry,Math.round(source.length/1024),'kB')
 const page='<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0;background:#050f17;overflow:hidden;color:white}canvas{display:block}#city{width:100vw;height:100vh}</style></head><body><canvas id="city"></canvas><script src="/lab.js"></script></body></html>'
 const server=createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://127.0.0.1').pathname
   if(url==='/'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(page);return}
   if(url==='/lab.js'){res.writeHead(200,{'content-type':'application/javascript; charset=utf-8'});res.end(source);return}
   if(url==='/favicon.ico'){res.writeHead(204);res.end();return}
   if(/^\/(assets|assets\/sg|output\/sg2070)\/[\w.-]+$/.test(url)){
    const data=await readFile(resolve('.'+url))
    res.writeHead(200,{'content-type':({'.webp':'image/webp','.jpg':'image/jpeg','.js':'application/javascript'})[extname(url)]||'application/octet-stream','content-length':data.length})
    res.end(data);return
   }
   res.writeHead(404);res.end()
  }catch(e){res.writeHead(404);res.end('Missing resource')}
 })
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 let browser
 const dir='output/sg2070/'+label
 await mkdir(dir,{recursive:true})
 try{
  browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true,args:['--enable-precise-memory-info',...(process.env.ER_HIGH_GPU==='1'?['--enable-gpu','--force-high-performance-gpu','--ignore-gpu-blocklist']:[]),...(options.args||[])]})
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
  const errors=[]
  p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|WebGL:|shader error/i.test(m.text()))errors.push(m.text());console.log(m.type(),m.text().slice(0,2800))})
  p.on('pageerror',e=>{errors.push(e.stack||e.message);console.error(e.stack||e.message)})
  p.on('crash',()=>{console.log('Crashed');errors.push('CRASH')})
  const shot=async(name)=>{await p.screenshot({path:dir+'/'+name+'.png',timeout:28000});console.log('Shot',name,((performance.now()-t)/1000).toFixed(1))}
  await p.goto('http://127.0.0.1:'+server.address().port+'/'+(options.hash||''),{timeout:90000})
  const result=await task(p,shot)
  console.log('Memory MB',(await p.evaluate(()=>performance.memory.usedJSHeapSize/1e6)).toFixed(1))
  if(errors.length)throw Error(errors.join('\n').slice(0,3600))
  return result
 }finally{await browser?.close();server.close()}
}
