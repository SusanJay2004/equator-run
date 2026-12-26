// The repository, Pages and the self-contained file use the very same
// compiled client. Only these named assets ever enter the standalone build.
// A cloned working copy can be prepared by Node alone, without npm or WAN.
import {readFileSync,writeFileSync,mkdirSync,renameSync,existsSync,statSync} from 'node:fs'
import {join,extname} from 'node:path'

const styleFiles=['sg/first-light.webp','fares.webp','undertow.webp','amber-mile.webp']
// Print media for the cruise, record club, inlay board and wildlife album.
export const prints=['tideline.webp','club-sleeves.webp','tilemasters.webp','wildfolio.webp']
const images=['interiors','galleria','arcades','posters','plants','pearl-tide','rivoli','pasarmalam','isleprint','amber-arcade']
const surface=(name,pbr=false)=>['diff','nor_gl',...(pbr?['arm']:[])].map(t=>name+'_'+t+'_1k.jpg')
export const payload=[
 'singapore.sgmap','relief.sgh','passages.sgp','vegetation.sgv','grades.sgg',
 ...images.map(k=>k+'.webp'),...prints,
 ...[
  ...surface('asphalt_02',true),...surface('concrete_pavement',true),...surface('concrete_wall_007'),
  ...surface('leafy_grass'),...surface('coast_sand_04'),
  'kloppenheim_03_puresky_2k.hdr','kloppenheim_06_puresky_2k.hdr',
  'lroc_color_poles_1k.jpg','stratus.sgc','portraits.mesh','distance.mesh','complexions.webp',
  'house-colour.webp','house-grain.webp','foley.mp3',
  'billboards.webp','botanic.webp','skyrooms.webp','murals.webp','taste.webp'
 ].map(k=>'sg/'+k)
]
export const assets=[...styleFiles,...payload]
const mime={'.webp':'image/webp','.jpg':'image/jpeg','.mp3':'audio/mpeg'}
const marker='<!--SG-BUNDLE-->'
export function offline(html,root){
 if(!html.includes(marker)){
  if(html.includes('<script>window.SGMedia=Object.create(null)'))return html
  throw Error('Expected the Equator Run online or offline build')
 }
 html=html.replace(/<!--SG-START-AHEAD-->[\s\S]*?<!--SG-END-AHEAD-->/,'')
 const data=key=>'data:'+(mime[extname(key)]||'application/octet-stream')+';base64,'+readFileSync(join(root,'assets',key)).toString('base64')
 for(const k of styleFiles){
  const url='assets/'+k
  if(!html.includes(url))throw Error('Missing image reference in client: '+url)
  const src=data(k)
  html=html.replaceAll(url,()=>src)
 }
 const scripts=['<script>window.SGMedia=Object.create(null)</script>']
 for(const k of payload)scripts.push('<script>window.SGMedia['+JSON.stringify(k)+']="'+data(k)+'";document.currentScript.remove()</script>')
 return html.replace(marker,()=>scripts.join('\n'))
}
// Reopening a source checkout shouldn't rewrite the entire game each time.
// Refresh the redirect marker only after the offline page is safely in place.
function update(file,text){
 const payload=Buffer.from(text)
 if(existsSync(file)&&statSync(file).size===payload.length&&readFileSync(file).equals(payload))return
 writeFileSync(file+'.tmp',payload)
 renameSync(file+'.tmp',file)
}
export function stage(html,root){
 const stamp=html.match(/<meta name="equator-build" content="([a-f0-9]{24})">/)?.[1]
 if(!stamp)throw Error('Missing Equator Run build identifier')
 const dir=join(root,'dist')
 mkdirSync(dir,{recursive:true})
 const game=offline(html,root)
 const file=join(dir,'index.html')
 update(file,game)
 update(join(dir,'ready.js'),'document.currentScript.dataset.build="'+stamp+'"\n')
 return file
}
