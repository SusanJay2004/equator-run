import {build} from 'esbuild'
import {readFile,writeFile,rename,mkdir} from 'node:fs/promises'
import {createServer} from 'node:http'
import {extname,resolve} from 'node:path'
import {cityPage,version} from './sg/pack.mjs'
import {assets,stage} from '../server/offline.mjs'
import {fileURLToPath} from 'node:url'

const read=path=>readFile(path,'utf8')
const size=data=>(Buffer.byteLength(data)/1048576).toFixed(2)+' MiB'

export async function host(){
 return build({entryPoints:['server/host.ts'],bundle:true,format:'cjs',platform:'node',target:'node22',write:false,charset:'utf8',legalComments:'none',banner:{js:'/* Equator Run · Optional room server\n'+await read('node_modules/ws/LICENSE')+'*/'}})
}

export async function compile(test=false){
 if(test){
  const page=await cityPage(true,true)
  await mkdir('output',{recursive:true})
  await writeFile('output/test.html',page)
  return
 }
 const [page,room]=await Promise.all([cityPage(false,false),host()])
 const source=room.outputFiles[0].contents
 const entry=stage(page,process.cwd())
 await writeFile('index.html.tmp',page)
 await writeFile('room.cjs.tmp',source)
 await rename('index.html.tmp','index.html')
 await rename('room.cjs.tmp','room.cjs')
 const {stat}=await import('node:fs/promises')
 console.log('Equator Run '+version+' · web '+size(page)+' · room '+size(source))
 console.log('Standalone '+((await stat(entry)).size/1048576).toFixed(2)+' MiB · '+entry)
}

// Loopback only. Serve exactly the names used by the client. Requesting a
// fresh document rebuilds the program while keeping static assets cached.
export function serve(port=Number(process.env.PORT||4173),production=false){
 const mime={'.webp':'image/webp','.jpg':'image/jpeg'}
 const server=createServer(async(req,res)=>{
  try{
   const path=new URL(req.url,'http://localhost').pathname
   const doc=path==='/'||path==='/index.html'
   if(!doc&&(!path.startsWith('/assets/')||!assets.includes(path.slice(8)))){
    res.writeHead(404);res.end();return
   }
   const buffer=doc?production?await readFile('index.html'):await cityPage(true):await readFile('.'+path)
   res.writeHead(200,{'content-type':doc?'text/html; charset=utf-8':mime[extname(path)]||'application/octet-stream',
    'content-length':Buffer.byteLength(buffer),'cache-control':doc?'no-store':'private, max-age=90'})
   res.end(buffer)
  }catch(e){console.error(e);res.writeHead(500);res.end('Build failed. See the terminal.')}
 })
 return server.listen(port,'127.0.0.1',()=>console.log('Equator Run '+(production?'release':'dev')+' · http://127.0.0.1:'+server.address().port))
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.includes('--serve'))serve()
 else await compile(process.argv.includes('--test'))
}
