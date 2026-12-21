import { build,context } from 'esbuild'
import { readFile,writeFile,mkdir,copyFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { resolve } from 'node:path'

const serve=process.argv.includes('--serve')
const config={
 entryPoints:['src/main.ts'],bundle:true,write:false,format:'iife',target:'es2020',
 legalComments:'none',minify:!serve,charset:'utf8',
 loader:{'.webp':'dataurl','.woff2':'dataurl','.mp3':'dataurl','.ogg':'dataurl','.svg':'dataurl'},
 define:{__DEV__:JSON.stringify(serve||process.argv.includes('--test'))}
}
const ctx=serve?await context(config):null
// Workers use Batch.pack() exclusively. GPU objects are constructed by unpack()
// on the main thread, so do not start a second graphics runtime per CPU lane.
const worker={...config,entryPoints:['src/blockWorker.ts'],minify:true,
 alias:{three:'./tools/worker-only.cjs'}}
const blocks=serve?await context(worker):null
const tapeWorker={...config,entryPoints:['src/fieldWorker.ts'],minify:true}
const tapes=serve?await context(tapeWorker):null
const chessWorker={...config,entryPoints:['src/xiangqiWorker.ts'],minify:true}
const tables=serve?await context(chessWorker):null
const read=path=>readFile(path,'utf8')
async function compile(){
 const [bundle,html,css,licenses,background,recordings,chess]=await Promise.all([
   ctx?ctx.rebuild():build(config),read('src/shell.html'),Promise.all(['ui','hud','menu','tide','wild','neighbours','home','spiral','isle','east','finder','rally','seeds','pool','pearl','rivoli','ember'].map(a=>read('src/'+a+'.css'))).then(a=>a.join('\n')),
   Promise.all(['three','@fontsource/barlow-condensed','@fontsource/space-grotesk'].map(async p=>p+'\n'+await read('node_modules/'+p+'/LICENSE'))),
   blocks?blocks.rebuild():build(worker),
   tapes?tapes.rebuild():build(tapeWorker),
   tables?tables.rebuild():build(chessWorker)
 ])
 licenses.push("Mediabunny 1.66.8\nCopyright (c) 2026-present, Vanilagy and contributors\nMediabunny is used without source modifications for local video and audio export.\nIt is distributed under the Mozilla Public License, version 2.0.\nThe complete source of this version is in the src/ folder of the original package\nhttps://registry.npmjs.org/mediabunny/-/mediabunny-1.66.8.tgz\nhttps://github.com/Vanilagy/mediabunny"+'\n'+await read('node_modules/mediabunny/LICENSE'))
 let sheet=css
 for(const token of new Set(css.match(/(font|asset)\([a-z0-9.-]+\)/g)||[])){
   const [type,path]=token.slice(0,-1).split('(')
   const file=type==='font'?'node_modules/@fontsource/'+path.split('-latin')[0]+'/files/'+path:'assets/'+path
   const data=await readFile(file)
   sheet=sheet.replaceAll(token,'url(data:'+(type==='font'?'font/woff2':'image/webp')+';base64,'+data.toString('base64')+')')
 }
 const js='(()=>{const __STREET_WORKER__='+JSON.stringify(background.outputFiles[0].text)+',__TAPE_WORKER__='+JSON.stringify(recordings.outputFiles[0].text)+',__CHESS_WORKER__='+JSON.stringify(chess.outputFiles[0].text)+';\n'+bundle.outputFiles[0].text+'\n})()'
 return html.replace('/*STYLE*/',()=>sheet).replace('/*SCRIPT*/',()=>js.replace(/<\/script/gi,'<\\/script')).replace('<!--LICENSES-->',()=>'<!--\n'+licenses.join('\n\n').replaceAll('-->','—>')+'\n-->')
}
if(serve){
 const port=Number(process.env.PORT||4173)
 createServer(async(req,res)=>{
  try{
   if(req.url!=='/'&&!req.url.startsWith('/?')&&!req.url.startsWith('/index.html')){res.writeHead(404);res.end();return}
   res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'})
   res.end(await compile())
  }catch(e){console.error(e);res.end(String(e))}
 }).listen(port,'127.0.0.1',()=>console.log('Equator Run dev · http://127.0.0.1:'+port))
}else{
 const page=await compile()
 const path=process.argv.includes('--test')?'output/test.html':'index.html'
 await writeFile(path,page)
 if(path==='index.html')await build({entryPoints:['server/host.ts'],bundle:true,format:'cjs',platform:'node',target:'node22',outfile:'room.cjs',charset:'utf8',legalComments:'none',banner:{js:'/* Equator Run · Optional room server\n'+await read('node_modules/ws/LICENSE')+'*/'}})
 console.log('Offline build → '+resolve(path)+' · '+(Buffer.byteLength(page)/1048576).toFixed(2)+' MiB')
}
