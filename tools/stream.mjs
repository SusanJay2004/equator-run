import {readFile} from 'node:fs/promises'
import {basename} from 'node:path'

// Ship a single transferable HTML file. The browser paints the front
// cover first, then parses each WebP separately while the rest arrives.
const name=path=>{
 const f=basename(path)
 if(!/^[a-zA-Z0-9_-]+\.webp$/.test(f))throw Error('Unexpected media filename '+f)
 return f
}
export const appMedia={
 name:'equator-assets',
 setup(build){
  build.onLoad({filter:/\.webp$/},({path})=>({
   loader:'js',contents:'export default __ER_ART__['+JSON.stringify(name(path))+']'
  }))
 }
}

const url=p=>readFile(p).then(data=>'url(data:font/woff2;base64,'+data.toString('base64')+')')
const token=f=>'--art-'+f.slice(0,-5)
const chapters=[
 ['城市灯光',['cover','sky','food','paving','plants','posters','murals','interiors','cast','fares']],
 ['南岸码头',['tideline','galleria','pitArt','porcelain','diwali','malamis','souk','fanlights','undertow']],
 ['东岸店屋',['arcades','katongrooms','majolica','tilemasters','pasarmalam','rivoli','eastwind','pearl-tide']],
 ['星沙岛与海峡',['nightwatch','swift','wildfolio','jetsprint','isleprint']],
 ['克拉码头',['river-workshops','river-nightlife','club-sleeves','morning','afterglow','quay-cut']],
 ['美芝路',['amber-arcade','amber-mile']]
]
const order=chapters.flatMap(([_,ids])=>ids.map(id=>id+'.webp'))
export async function mediaPage(html,sheets,metafile){
 const browser=new Set(Object.keys(metafile.inputs).filter(p=>p.endsWith('.webp')).map(name))
 const styles=new Set()
 const css=sheets.map(s=>s.replace(/asset\(([A-Za-z0-9_-]+\.webp)\)/g,(_m,file)=>{
  styles.add(file)
  return 'var('+token(file)+')'
 }))
 const all=[...new Set([...styles,...browser])].sort((a,b)=>{
  const i=order.indexOf(a),j=order.indexOf(b)
  return (i<0?1e6:i)-(j<0?1e6:j)||(a<b?-1:a>b?1:0)
 })
 if(all[0]!=='cover.webp')throw Error('Cover is required')
 const images=await Promise.all(all.map(async f=>'data:image/webp;base64,'+(await readFile('assets/'+f)).toString('base64')))
 const header=css.shift()
 const sheet=[header,...css].join('\n')
 const fonts=new Map()
 for(const match of sheet.matchAll(/font\(([a-z0-9.-]+)\)/g)){
  const path=match[1]
  fonts.set(match[0],await url('node_modules/@fontsource/'+path.split('-latin')[0]+'/files/'+path))
 }
 const replace=s=>s.replace(/font\([a-z0-9.-]+\)/g,v=>fonts.get(v))
 const cssImage=(f,data)=>':root{'+token(f)+':url('+data+')}'
 const first=cssImage(all[0],images[0])+'\n'+replace(header)
 const total=all.length
 const pages=['<script data-boot>const __ER_ART__=Object.create(null);function __ER_STEP__(i,label){const el=document.getElementById("parcel");el.style.setProperty("--amount",(100*i/'+total+')+"%");document.getElementById("parcelMark").textContent=String(i).padStart(2,"0")+" / '+total+'";document.getElementById("parcelPlace").textContent=label}</script>']
 if(browser.has(all[0]))throw Error('Use the front cover from CSS')
 for(let i=1;i<all.length;i++){
  const f=all[i],data=images[i],key=JSON.stringify(f)
  const phase=chapters.find(([_,ids])=>ids.includes(f.slice(0,-5)))?.[0]||'岛上风景'
  let body=''
  if(browser.has(f))body='__ER_ART__['+key+']='+JSON.stringify(data)+';'
  if(styles.has(f)){
   if(browser.has(f))body+='document.documentElement.style.setProperty("'+token(f)+'","url("+__ER_ART__['+key+']+")");'
   else pages.push('<style>'+cssImage(f,data)+'</style>')
  }
  const status=i===total-1?'装入游戏程序':'载入'+phase
  pages.push('<script data-part="'+(i+1)+'">'+body+'__ER_STEP__('+(i+1)+','+JSON.stringify(status)+');document.currentScript.remove()</script>')
 }
 pages.push('<style>'+replace(css.join('\n'))+'\n</style>')
 const out=html.replace('/*STYLE*/',()=>first).replace('<!--STREAM-->',()=>pages.join('\n')).replace('@@MEDIA_TOTAL@@',String(total))
 if(!out.includes('data-part=')||out.includes('@@MEDIA_TOTAL@@'))throw Error('Loading markup missing')
 return out
}
