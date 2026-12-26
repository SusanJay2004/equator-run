// Indoor surfaces, CC0. Use Poly Haven's public source files at the
// recorded resolution. Plane order is shared with src/sg/street/finish.ts.
import {chromium} from 'playwright-core'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=process.argv[2]||'output/sg2070/materials'
await mkdir(dir,{recursive:true})
const sources=[
 ["wood_floor","diff","7c3ff1164c8dd0758ef2c048e9a266d28174120de01052ec40e6ca486177345c","eff2e4db46bab930dc05997faf5085157eec4fd652cdfc6cd01fa11edd56ef10","dc024a5c535c2c513d91d9d0e541f9c4d249b9a4110f3819d60c29631bc98145"],
 ["fine_grained_wood","col","d97b1ab2c5206ac43bc0c42f21878da14f4d02497fd21396399406c03f3755a9","c76fcd29434978227db5a35b5b0238da1bee0fb5fa8cdfc6819a76c7ef723f3c","69fa4899a24fe3383bd8573c3068b107b387a576ab44adcc6b3bda2bac1dd43f"],
 ["terrazzo_tiles","diff","26cc390c19e468de03fc9699198398590a7adc1ddd4972e6d6fb65d76403bb66","48f79a943f626c90cfeac4528b765d9f7df862883890a9d05ddf00a2209e0fa4","4480ba6a92d33d475b730126bb9608cfaa93d9b4b668b57181102cf23c380f1e"],
 ["white_marble","diff","586ac11e771d907b228d250a352dbf51aa47c6d5ac006fe5b8dea7294494d4b5","","ab31fc89f77866648bb2317299fa8424990117c6e25a2b19053b775b5c1f6200"],
 ["beige_wall_002","diff","c91c7797cdb130353a49d0569a1d0ff18368d5ac23a0e639b751e7c14fef34ed","e3bb84503013f6b6bd914cd9ca70b5c98faf14d2cd71167a380dd5a20e8e92cf","691d5a88e49c8b5b7dc1fd3ff9b47f09f493fd680e50f72b984a6121226364d1"],
 ["rough_linen","diff","e71016e08dfebea1dd4e8a2a675e3b617a889a782af782f1abb795906f4db1b4","c5733ad50cfe0f90c546f3d4076590c1c78a4fd1a83c967cc9c92dc8175b99e6","c5f29705fc1843c15f48ca187bec1d8b61bccb5859cbbf9a8b793eb172f0593b"],
 ["book_pattern","col1","ce8254ae9e8543c98fec02dd0bf93df59561342a4d99681a45c2730b55c3d577","140c3719f3201130f562bf7927d3c276dfb2e1c1003deac2c77bd361cdebeb49","59dd6430faea21692c9c46103d223a676d25c2329e125abbfc857778c1cbec8d"],
 ["tatami_mat_borderless","diff","a44672b07ac738d33c40d2545f884e51d0915d8fd1605cceabdecc28c650cde9","472dbc29e536fc4e7b668ae586accf014ba589ac6f028be20aeed4fa9da4186a","12d35ce389007dae2b92d6a8a3c6137cd9ca90e945ada068ab3044fe364bdaf6"]
]
const hash=b=>createHash('sha256').update(b).digest('hex')
const browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true})
try{
 const p=await browser.newPage()
 await p.evaluate(()=>{
  const canvas=(w,h)=>{
   const c=document.createElement('canvas')
   c.width=w;c.height=h
   const ctx=c.getContext('2d',{willReadFrequently:true})
   ctx.imageSmoothingQuality='high'
   return ctx
  }
  const s=window.size=1536
  window.tiles=[canvas(s*4,s*2),canvas(s*4,s*2)]
  window.part=canvas(s,s)
 })
 for(const [slot,[name,colour,albedo,normal,arm]] of sources.entries()){
  const layer=async (channel,expected)=>{
   if(!expected)return ''
   const file=name+'_'+channel+'_2k.jpg',local=join(dir,file)
   let data=await readFile(local).catch(e=>{if(e.code!=='ENOENT')throw e})
   if(!data){
    const r=await fetch('https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/'+name+'/'+file)
    if(!r.ok)throw Error('HTTP '+r.status+' for '+file)
    data=Buffer.from(await r.arrayBuffer())
    assert.equal(hash(data),expected,file)
    await writeFile(local,data,{flag:'wx'})
   }
   assert.equal(hash(data),expected,file)
   return 'data:image/jpeg;base64,'+data.toString('base64')
  }
  const meta=await p.evaluate(async ([k,d,n,a])=>{
   const x=k%4*size,y=(k>>2)*size
   const read=async uri=>{
    const im=new Image()
    im.src=uri
    await im.decode()
    part.drawImage(im,0,0,size,size)
    return part.getImageData(0,0,size,size)
   }
   const rgb=await read(d),props=await read(a),tangent=n?(await read(n)).data:null
   const sum=[0,0,0]
   for(let i=0;i<props.data.length;i+=4){
    const ao=props.data[i]/255,rough=props.data[i+1]
    for(let c=0;c<3;c++){
     rgb.data[i+c]*=.4+.6*ao
     sum[c]+=rgb.data[i+c]
    }
    // Roughness in G. The remaining two components are signed slopes.
    props.data[i]=tangent?tangent[i]:128
    props.data[i+1]=rough
    props.data[i+2]=tangent?tangent[i+1]:128
   }
   tiles[0].putImageData(rgb,x,y)
   tiles[1].putImageData(props,x,y)
   return sum.map(x=>+(x/size/size/255).toFixed(4))
  },[slot,await layer(colour,albedo),await layer('nor_gl',normal),await layer('arm',arm)])
  console.log(slot,name,meta)
 }
 for(const [i,name] of ['house-colour','house-grain'].entries()){
  const data=Buffer.from(await p.evaluate(i=>tiles[i].canvas.toDataURL('image/webp',i?.94:.93).split(',')[1],i),'base64')
  assert.equal(data.subarray(8,12).toString(),'WEBP')
  console.log(name,data.length,hash(data))
  await writeFile('assets/sg/'+name+'.webp',data)
 }
}finally{await browser.close()}
