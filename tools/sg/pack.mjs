import { readFile,readdir,mkdir,writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { extname } from 'node:path'
const base='src/sg/client/'
const read=path=>readFile(path,'utf8')
const version='4.0.0'
const venueStyles=['home','neighbours','seeds','pearl','pool','rally','rivoli','east','amber','wild','tide']
const image='sg/first-light.webp'
const mime={'.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'}
const data=async path=>'data:'+(mime[extname(path)]||'application/octet-stream')+';base64,'+(await readFile(path)).toString('base64')
export async function cityPage(dev=false,offline=false){
 const [worker,tiles]=await Promise.all(['src/xiangqiWorker.ts','src/sg/tileWorker.ts'].map(file=>build({entryPoints:[file],format:'iife',bundle:true,write:false,minify:true,target:'es2022'})))
 const files=(await readdir(base)).filter(f=>f.endsWith('.css')).sort()
 const [html,svg,css,client]=await Promise.all([
  read(base+'layout.html'),read(base+'brand.svg'),Promise.all([...files.map(f=>read(base+f)),...venueStyles.map(f=>read('src/'+f+'.css'))]),
  build({entryPoints:[dev?'tools/sg/sight.ts':base+'main.ts'],format:'iife',loader:{'.webp':'dataurl'},bundle:true,write:false,legalComments:'none',minify:!dev,charset:'utf8',target:'es2022',define:{__SG_TILE_WORKER__:JSON.stringify(tiles.outputFiles[0].text),__CHESS_WORKER__:JSON.stringify(worker.outputFiles[0].text),__DEV__:JSON.stringify(dev),__VERSION__:JSON.stringify(version)}})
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
 style=style.replace('coverWebP',offline?await data('assets/'+image):'assets/'+image)
 style=style.replace('passengerArt',offline?await data('assets/fares.webp'):'assets/fares.webp')
 style=style.replaceAll('asset(undertow.webp)','url('+(offline?await data('assets/undertow.webp'):'assets/undertow.webp')+')')
 style=style.replaceAll('asset(amber-mile.webp)','url('+(offline?await data('assets/amber-mile.webp'):'assets/amber-mile.webp')+')')
 let cargo=''
 if(offline){
  const scenery=(await readdir('assets/sg')).map(f=>'sg/'+f).filter(f=>f!==image)
  const keys=[...scenery,'singapore.sgmap','relief.sgh','passages.sgp','vegetation.sgv','grades.sgg','interiors.webp','galleria.webp','arcades.webp','posters.webp','plants.webp','pearl-tide.webp','rivoli.webp','pasarmalam.webp','isleprint.webp','amber-arcade.webp']
  const scripts=await Promise.all(keys.map(async key=>'<script>window.SGMedia['+JSON.stringify(key)+']='+JSON.stringify(await data('assets/'+key))+';document.currentScript.remove()</script>'))
  cargo='<script>window.SGMedia=Object.create(null)</script>\n'+scripts.join('\n')
 }
 const program=client.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
 const licenses=await Promise.all(['three','@fontsource/barlow-condensed','@fontsource/space-grotesk'].map(async p=>p+'\n'+await read('node_modules/'+p+'/LICENSE')))
 const astro=await read('node_modules/astronomy-engine/esm/astronomy.js')
 licenses.push(astro.slice(0,astro.indexOf('*/')+2))
 return html.replace('/*SKIN*/',()=>style).replace('<!--BRAND-->',()=>svg).replace('@@VERSION@@',version)
  .replace('<!--CARGO-->',()=>cargo).replace('/*CLIENT*/',()=>program).replace('<!--LICENCES-->',()=>'<!--\n'+licenses.join('\n').replaceAll('-->','—>')+'\n-->')
}
export async function prepare(){
 await mkdir('output/sg2070/play',{recursive:true})
 const page=await cityPage(true)
 await writeFile('output/sg2070/play/index.html',page)
}
if(process.argv.includes('--prepare'))await prepare()
