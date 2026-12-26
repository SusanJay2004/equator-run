import { readFile,readdir,mkdir,writeFile,stat } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { build } from 'esbuild'
import { extname,relative } from 'node:path'
import {offline as bundleFile,payload,prints,assets} from '../../server/offline.mjs'
const base='src/sg/client/'
const read=path=>readFile(path,'utf8')
export const {version}=JSON.parse(await read('package.json'))
const venueStyles=['home','neighbours','seeds','pearl','pool','rally','rivoli','east','amber','wild','tide']
const image='sg/first-light.webp'
const mime={'.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'}
const data=async path=>'data:'+(mime[extname(path)]||'application/octet-stream')+';base64,'+(await readFile(path)).toString('base64')
// Web builds load venue-specific media when those rooms are entered.
// The standalone build supplies identical bytes before this script runs.
const usePrints={
 name:'venue-prints',
 setup(build){
  build.onLoad({filter:/\.webp$/},({path})=>{
   const key=relative('assets',path)
   if(!prints.includes(key))return
   const url=JSON.stringify('assets/'+key)
   return {loader:'js',contents:'export default window.SGMedia?.['+JSON.stringify(key)+']||'+url}
  })
 }
}
export async function cityPage(dev=false,offline=false,toolsEntry='tools/sg/sight.ts'){
 const [worker,tiles,fitter]=await Promise.all(['src/xiangqiWorker.ts','src/sg/tileWorker.ts','src/sg/street/fitter.ts'].map(file=>build({entryPoints:[file],format:'iife',bundle:true,write:false,minify:true,target:'es2022'})))
 // Binary fetches include the underlying terrain and map. An interrupted
 // transfer can still have a 200 status. Record the decoded byte lengths.
 const sized=payload.filter(s=>!/\.(webp|jpg)$/.test(s))
 const early=sized.filter(s=>!s.endsWith('.mp3'))
 const sizes=Object.fromEntries(await Promise.all(sized.map(async k=>[k,(await stat('assets/'+k)).size])))
 const files=(await readdir(base)).filter(f=>f.endsWith('.css')).sort()
 const [html,svg,css,client]=await Promise.all([
  read(base+'layout.html'),read(base+'brand.svg'),Promise.all([...files.map(f=>read(base+f)),...venueStyles.map(f=>read('src/'+f+'.css'))]),
  build({entryPoints:[dev?toolsEntry:base+'main.ts'],format:'iife',loader:{'.webp':'dataurl'},plugins:[usePrints],bundle:true,write:false,metafile:true,legalComments:'none',minify:!dev,charset:'utf8',target:'es2022',define:{__SG_BYTES__:JSON.stringify(sizes),__SG_TILE_WORKER__:JSON.stringify(tiles.outputFiles[0].text),__SG_FITTER__:JSON.stringify(fitter.outputFiles[0].text),__CHESS_WORKER__:JSON.stringify(worker.outputFiles[0].text),__DEV__:JSON.stringify(dev),__VERSION__:JSON.stringify(version)}})
 ])
 const archive=await read('src/hud.css')
 const helm=archive.slice(archive.indexOf('#deckCompass{'),archive.indexOf('#sparBoard{'))
 const spar=archive.slice(archive.indexOf('#sparBoard{'),archive.indexOf('#hud:before{')).replaceAll('.touching ','.hand ')
 const letters=archive.slice(archive.indexOf('#bayBoard{'),archive.indexOf('#roofBoard{'))
 const ridges=archive.slice(archive.indexOf('#roofBoard{'))
 let style=helm+spar+letters+ridges+'\n'+css.join('\n')
 for(const match of style.matchAll(/font\(([a-z0-9.-]+)\)/g)){
  const path=match[1]
  const url=await data('node_modules/@fontsource/'+path.split('-latin')[0]+'/files/'+path)
  style=style.replaceAll(match[0],'url('+url+')')
 }
 style=style.replace('coverWebP','assets/'+image).replace('passengerArt','assets/fares.webp')
 for(const n of ['undertow','amber-mile'])style=style.replaceAll('asset('+n+'.webp)','url(assets/'+n+'.webp)')
 const program=client.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
 const licenses=await Promise.all(['three','@fontsource/barlow-condensed','@fontsource/space-grotesk'].map(async p=>p+'\n'+await read('node_modules/'+p+'/LICENSE')))
 const astro=await read('node_modules/astronomy-engine/esm/astronomy.js')
 licenses.push(astro.slice(0,astro.indexOf('*/')+2))
 if(Object.keys(client.metafile.inputs).some(p=>p.includes('node_modules/mediabunny/'))){
  licenses.push('Mediabunny 1.66.8, unchanged. Source: https://registry.npmjs.org/mediabunny/-/mediabunny-1.66.8.tgz\n'+await read('node_modules/mediabunny/LICENSE'))
 }
 // Send the largest fetches alongside the HTML download, so discovery
 // doesn't wait for a multi-megabyte program to finish parsing.
 const online=html.replace('/*AHEAD*/',()=>JSON.stringify(early)).replace('/*SKIN*/',()=>style).replace('<!--BRAND-->',()=>svg).replace('@@VERSION@@',version)
  .replace('<!--CARGO-->','<!--SG-BUNDLE-->').replace('/*CLIENT*/',()=>program).replace('<!--LICENCES-->',()=>'<!--\n'+licenses.join('\n').replaceAll('-->','—>')+'\n-->')
 // The local redirect must match this exact source checkout, including
 // material-only updates with unchanged filenames and byte counts.
 const fingerprint=createHash('sha256').update(online)
 if(!dev)for(const name of assets)fingerprint.update(await readFile('assets/'+name))
 const stamped=online.replace('@@BUILD@@',fingerprint.digest('hex').slice(0,24))
 return offline?bundleFile(stamped,process.cwd()):stamped
}
export async function prepare(){
 await mkdir('output/sg2070/play',{recursive:true})
 const page=await cityPage(true)
 await writeFile('output/sg2070/play/index.html',page)
}
if(process.argv.includes('--prepare'))await prepare()
