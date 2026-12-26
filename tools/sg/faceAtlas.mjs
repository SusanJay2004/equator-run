// Import the face island only. MPFB/HM08 UVs, CC0. Run after portraits.py.
// Pass a download directory if the source packs are already on disk.
import {chromium} from 'playwright-core'
import {unzipSync} from 'fflate'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const folder=process.argv[2]||'output/sg2070/figures'
const files=[
 ['skins01','7495ab99287053bd19ff1636114e64b608994d9f7437fea6cc75ea387f96dba9'],
 ['skins02','1613f1ef3afca53094511d26620ed7cf1d2dedc29ed3d384d60bdebe250698ae']
]
const sources=[
 'skins/onlytheghosts_young_eurasian_female/young_eurasian_female_diffuse.png',
 'skins/toigo_light_skin_male_bronze/young_lightskinned_male_diffuse_Bronze.png',
 'skins/callharvey3d_midtoned_female/harvey_midtoned_female_diffuse.png',
 'skins/toigo_light_skin_male_freckles/young_lightskinned_male_diffuse_Freckles.png',
]
const browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true})
try{
 const p=await browser.newPage()
 await p.evaluate(()=>{
  window.atlas=document.createElement('canvas')
  atlas.width=1536;atlas.height=2944
 })
 await mkdir(folder,{recursive:true})
 for(const [id,expected] of files){
  const path=join(folder,id+'.zip')
  let raw=await readFile(path).catch(e=>{if(e.code!=='ENOENT')throw e})
  if(!raw){
   const res=await fetch('https://files.makehumancommunity.org/asset_packs/'+id+'/'+id+'_cc0.zip')
   if(!res.ok)throw new Error(res.statusText)
   raw=Buffer.from(await res.arrayBuffer())
   assert.equal(createHash('sha256').update(raw).digest('hex'),expected)
   await writeFile(path,raw,{flag:'wx'})
  }
  assert.equal(createHash('sha256').update(raw).digest('hex'),expected)
  const textures=unzipSync(raw,{filter:file=>sources.includes(file.name)})
  assert.equal(Object.keys(textures).length,2)
  for(const [name,bytes] of Object.entries(textures)){
   const slot=sources.indexOf(name)
   const average=await p.evaluate(async ([index,data])=>{
    const image=new Image()
    image.src=data;await image.decode()
    if(image.width!==2048||image.height!==2048)throw Error('Expected HM08 2k texture')
    const ctx=atlas.getContext('2d',{willReadFrequently:true})
    const x=index%2*768,y=(index>>1)*1472
    // Same 1280:2048 / 320:1792 bounds as in tools/sg/portraits.py.
    ctx.drawImage(image,1280,320,768,1472,x,y,768,1472)
    const sum=[0,0,0]
    for(const side of [-1,1]){
     const raw=ctx.getImageData(x+506,y+721+side*103,32,32).data
     for(let i=0;i<raw.length;i+=4)for(let c=0;c<3;c++)sum[c]+=raw[i+c]
    }
    return sum.map(s=>s/2048/255)
   },[slot,'data:image/png;base64,'+Buffer.from(bytes).toString('base64')])
   console.log(slot,name,average.map(c=>c.toFixed(4)))
  }
 }
 const webp=Buffer.from(await p.evaluate(()=>atlas.toDataURL('image/webp',.987).split(',')[1]),'base64')
 assert.equal(webp.subarray(8,12).toString(),'WEBP')
 console.log('complexions.webp',webp.length)
 await writeFile('assets/sg/complexions.webp',webp)
}finally{await browser.close()}
