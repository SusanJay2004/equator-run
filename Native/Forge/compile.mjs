import {build} from 'esbuild'
import {existsSync,readFileSync,mkdirSync,readdirSync,copyFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join,relative,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
export const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..')
const studio='D:/EquatorStudio/Work'
export const workspace=resolve(process.env.EQUATOR_WORK||(existsSync(join(studio,'..','Equator','Content','IsleData','Hosts.json'))?studio:join(tmpdir(),'equator-ue')))
const paths={
 name:'uncooked-paths',
 setup(b){
  b.onLoad({filter:/\.(?:webp|jpg|hdr|png)$/i},({path})=>{
   const key=relative(join(root,'assets'),path).replaceAll('\\','/')
   return {contents:'export default '+JSON.stringify(key)}
  })
 }
}
export async function bundle(entry,file,mode={}){
 await build({
   absWorkingDir:root,entryPoints:[entry],outfile:file,platform:'node',
   target:'node22',bundle:true,format:'cjs',legalComments:'inline',charset:'utf8',
   plugins:[paths],minify:!!mode.release,
   define:{__DEV__:'false',__VERSION__:'"6.0"',__SG_BYTES__:'{}',__SG_TILE_WORKER__:'""',
     __SG_FITTER__:'""',__CHESS_WORKER__:'""'},
   sourcemap:mode.release?false:'inline'
 })
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const [mode,...keys]=process.argv.slice(2)
 const dir=join(workspace,'js')
 mkdirSync(dir,{recursive:true})
 if(mode==='test'){
  if(!keys.length && !existsSync(join(workspace,'..','Equator','Content','IsleData','Hosts.json'))){
   throw Error('Full island tests require Studio.ps1 -PrepareOnly. Set EQUATOR_WORK to the staged Work directory. Run npm run smoke for tests without the island.')
  }
  const tests=(keys.length?keys:readdirSync(join(root,'Native/Tests')).filter(f=>f.endsWith('.test.ts')).map(f=>f.slice(0,-8)))
  await bundle('Native/Sim/teaWorker.ts',join(dir,'tea-worker.cjs'))
  const targets=[]
  for(const key of tests){
   if(!/^[\w-]+$/.test(key))throw Error(key)
   const file=join(dir,key+'.test.cjs')
   await bundle('Native/Tests/'+key+'.test.ts',file)
   targets.push(file)
  }
  const p=spawnSync(process.execPath,['--enable-source-maps','--test','--test-concurrency=1',...targets],{cwd:root,stdio:'inherit',env:{...process.env,EQUATOR_WORK:workspace}})
  process.exitCode=p.status??1
 }else if(mode==='runtime'){
  const content=process.env.EQUATOR_CONTENT||join(workspace,'..','Equator','Content')
  const runtime=join(content,'Runtime')
  const source=process.env.EQUATOR_NODE||join(workspace,'..','Node24')
  mkdirSync(runtime,{recursive:true})
  for(const file of ['node.exe','LICENSE']){
   const input=join(source,file),out=join(runtime,file)
   const data=readFileSync(input)
   let current=false
   try{current=readFileSync(out).equals(data)}catch{}
   if(!current){
    copyFileSync(input,out)
    if(!readFileSync(out).equals(data))throw Error('Copy '+file)
   }
  }
  const output=join(runtime,'equator.cjs')
  await bundle('Native/Sim/teaWorker.ts',join(runtime,'tea-worker.cjs'),{release:true})
  await bundle('Native/Sim/kernel.ts',output,{release:true})
  const result=spawnSync(join(runtime,'node.exe'),['--check',output],{cwd:runtime,stdio:'inherit'})
  if(result.status)throw Error('Simulation bundle')
  console.log('Packaged local simulation',readFileSync(output).length,'bytes')
 }else if(mode==='tool'){
  const [name,...args]=keys
  if(!name||!/^[\w-]+$/.test(name))throw Error('Specify an export tool')
  const file=join(dir,name+'.cjs')
  await bundle('Native/Forge/'+name+'.ts',file)
  let page=0
  for(;;){
   const p=spawnSync(process.execPath,['--enable-source-maps',file,...args],{
    cwd:root,stdio:'inherit',env:{...process.env,EQUATOR_PAGE:String(page)}
   })
   if(name!=='chart'||p.status!==73){process.exitCode=p.status??1;break}
   const next=Number(readFileSync(join(workspace,'ChartPage.txt'),'utf8'))
   if(!Number.isSafeInteger(next)||next<=page||next>8192)throw Error('Chart page stalled')
   page=next
  }
 }else throw Error('Use test, runtime or tool')
}
