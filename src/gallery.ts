import * as T from 'three'
import {Batch,S,V,between,tone} from './geometry'
import {abs,at,clamp,cos,dist2,floor,heading,hypot,lerp,max,min,mix,offset,pad,RNG,sin,smooth,TAU} from './math'
import {Scenery} from './roads'
import {DETAIL,FINE,SMALL} from './render'
import {collectionWall,lotus} from './lotus'
import {views} from './postcards'
import {markUV} from './marks'
import type {Profile} from './save'
import {Greenery,shrub} from './greenery'
const bronze=0x9e724b,gold=0xeeb569,ivory=0xe9e3d7,light=0xffdfa1,ink=0x1b2e39,rose=0xe896bb
const pi=Math.PI
type Brush=CanvasRenderingContext2D
function blank(g:Brush,x:number,y:number,i:number){
 const fill=g.createLinearGradient(x,y,x+383,y+216)
 fill.addColorStop(0,'#142838');fill.addColorStop(1,['#26565d','#63394c','#364e68','#67503d'][i%4])
 g.fillStyle=fill;g.fillRect(x,y,384,216)
 g.save();g.beginPath();g.rect(x,y,384,216);g.clip()
 g.translate(x+315,y+222);g.rotate(-.87)
 g.strokeStyle='#ffffff43';g.lineWidth=1.75
 for(let k=0;k<14;k++){
  g.beginPath();g.ellipse(0,-98,16,86,0,0,TAU);g.stroke()
  g.rotate(.177)
 }
 g.restore()
 g.textAlign='left';g.fillStyle='#ffc981';g.font='700 20px Arial'
 g.fillText('S G    /    '+pad(i+1),x+25,y+42)
 g.fillStyle='#f9f3e9';g.font='bold 34px "Microsoft YaHei", sans-serif';g.fillText(views[i].name,x+23,y+124,341)
 g.font='500 17px "Microsoft YaHei", sans-serif';g.fillStyle='#fee8cf'
 g.fillText(views[i].subtitle,x+25,y+169,336)
}
const photo=(src:string)=>new Promise<HTMLImageElement|null>(resolve=>{
 if(!src)return resolve(null)
 const img=new Image()
 img.onload=()=>resolve(img)
 img.onerror=()=>resolve(null)
 img.src=src
})
export async function exportGallery(profile:Profile){
 const c=document.createElement('canvas'),g=c.getContext('2d')!
 const w=c.width=1904,h=c.height=1536
 g.fillStyle='#09212d';g.fillRect(0,0,w,h)
 g.fillStyle='#fb784a';g.fillRect(76,67,16,108)
 g.fillStyle='#f8ebd2';g.font='900 88px "Microsoft YaHei",sans-serif';g.fillText('赤道夜航',113,151)
 g.fillStyle='#ffc986';g.font='800 33px Arial';g.fillText('E Q U A T O R     R U N',540,118)
 g.fillStyle='#bbd8d4';g.font='600 21px Arial';g.fillText('LOTUS GALLERY      /      SINGAPORE      •      01° N',542,158)
 g.textAlign='right';g.font='700 40px Arial';g.fillStyle='#f0ddc4'
 g.fillText(pad(profile.pictures.filter(Boolean).length)+'  /  16',w-77,145)
 const pics=await Promise.all(profile.pictures.map(photo))
 g.fillStyle='#657572';g.fillRect(76,210,1752,2)
 for(let i=0;i<16;i++){
  const x=76+(i%4)*448,y=250+Math.floor(i/4)*297,img=pics[i]
  if(img)g.drawImage(img,x,y,408,229.5)
  else{
   g.save();g.translate(x,y);g.scale(408/384,408/384);blank(g,0,0,i);g.restore()
  }
  g.font='bold 21px Arial';g.fillStyle='#ffa572';g.textAlign='left';g.fillText(pad(i+1),x,y+262)
  g.font='600 21px "Microsoft YaHei",sans-serif';g.fillStyle='#f4eddc';g.fillText(views[i].name,x+43,y+262)
  g.textAlign='right';g.fillStyle='#a9c7c9';g.font='500 17px "Microsoft YaHei",sans-serif';g.fillText(views[i].subtitle.split(' · ')[0],x+408,y+262)
 }
 g.fillStyle='#657572';g.fillRect(76,1447,1752,2)
 g.textAlign='left';g.font='600 21px Arial';g.fillStyle='#a9c7c9'
 g.fillText('PHOTO COLLECTION      /      EQUATOR RUN      •      SINGAPORE',76,1495)
 g.textAlign='right';g.fillText('susanjay2004.github.io/equator-run/',w-77,1495)
 const a=document.createElement('a')
 a.download='Equator-Run-Lotus-Gallery.png';a.href=c.toDataURL('image/png');a.click()
}
export class LotusGallery{
 private g:Brush
 private texture:T.CanvasTexture
 private pics=Array<string>(16).fill('')
 constructor(private sc:Scenery,vegetation:Greenery){
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=864
  const g=this.g=canvas.getContext('2d')!
  this.texture=new T.CanvasTexture(canvas);this.texture.anisotropy=4
  const frames=new Batch(),base=new Batch(),b=new Batch(),f=new Batch(),plants=new Batch()
  const r=new RNG(5629),x0=lotus.x,z0=lotus.z
  base.cyl(x0,-1.997,z0,24.471,4.228,0x79685e,S.sandstone,72,26.645)
  base.cyl(x0,.014,z0,26.621,.248,0xbeb7a8,S.sandstone,72)
  base.box(43,-1.567,-78,13.73,3.42,14.451,0xad9f90,S.sandstone)
  base.cyl(x0,4.051,z0,14,7.99,0x273b43,S.window,51,14.29)
  base.cyl(x0,8.161,z0,14.2,1.39,0xbda389,0,51,17.7)
  base.cyl(x0,9.29,z0,17.85,1.08,0x427776,S.glass,51,18.7)
  for(const [h,w] of [[.187,25.54],[.224,15.3],[4.62,14.66],[4.77,14.68],[7.5,14.67],[8.78,17.87],[9.84,18.747]]){
   b.ring([43,h,-48],w,.119,h<2?bronze:h<7?light:rose,h<2?0:S.strip,68)
  }
  for(const s of [-1,1]){
   b.box(43+5.882*s,2.609,-79.744,.474,5.004,.477,bronze)
   b.box(43+5.89*s,2.482,-80.003,.17,4.534,.043,light,S.strip)
   b.box(43+6.754*s,.378,-78.431,.245,.477,9.565,0x71675a)
   b.box(43+6.754*s,.692,-78.431,.152,.19,9.565,light,S.strip)
  }
  b.box(43,5.418,-79.742,12.961,1.896,.487,ink)
  b.box(43,6.434,-79.742,13.542,.207,.812,gold)
  for(const s of [-1,1])b.panel(43,5.418,-79.741+.255*s,10.42,1.834,s<0?0:pi,0xffffff,S.print,markUV(s<0?76:77))
  b.box(43,6.091,-62.614,13.67,.418,1.19,bronze)
  for(const x of [-1,1])b.box(43+x*2,2.928,-62.346,.161,5.694,.824,gold)
  b.panel(43,3.931,-62.849,4.393,1.111,0,0xffffff,S.print,markUV(79))
  for(let i=0;i<16;i++){
   const p=collectionWall[i],u=i%4*.25,v=1-Math.floor(i/4)*.25
   blank(g,(i%4)*384,Math.floor(i/4)*216,i)
   frames.panel(p.x+sin(p.yaw)*.29,2.34,p.z-cos(p.yaw)*.29,4.24,2.385,p.yaw,0xffffff,S.matte,[u+.002,v-.248,u+.248,v-.002])
   b.place(p.x,.147,p.z,p.yaw,()=>{
    b.box(0,2.147,.068,4.669,2.77,.338,0xb68555)
    b.box(0,2.171,-.132,4.558,2.671,.261,ink)
    b.box(0,3.893,-.29,4.183,.097,.715,bronze)
    b.box(0,3.828,-.571,3.847,.049,.115,light,S.lamp)
    for(const s of [-1,1]){
     b.box(2.563*s,3.61,.146,.174,7.261,.491,gold)
     b.box(2.563*s,3.33,-.116,.043,6.24,.061,light,S.strip)
    }
    b.window(0,5.973,-.053,4.995,2.505,0,i%2?7:12)
    b.box(0,.417,-.247,4.928,.228,.844,bronze)
   })
   sc.glow(offset(p,p.yaw,2.273),9,0xeec47c,.44)
  }
  const m=sc.attach(frames,SMALL,162,43,-48)
  if(m)m.material=new T.MeshBasicMaterial({map:this.texture,side:T.DoubleSide})

  for(let i=0;i<88;i++){
   const angle=i*TAU/88
   if(abs(sin(angle))<.289&&cos(angle)>0)continue
   const edge=(j:number,y:number):V=>[43+sin(j*TAU/88)*26.1,y,-48-cos(j*TAU/88)*26.1]
   f.beam(edge(i,.143),edge(i,1.193),.077,0x47444d)
   for(const h of [.38,.78,1.21])f.beam(edge(i,h),edge(i+1,h),.066,h<1?bronze:light,h<1?0:S.strip)
   if(i%5===2){
    const q=offset(lotus,angle,24.879)
    b.cyl(q.x,.425,q.z,.836,.576,bronze,0,12,.972)
    b.cyl(q.x,.764,q.z,.978,.143,0xd9b497,0,12)
    for(let k=0;k<4;k++)shrub(plants,q.x+.496*sin(1.57*k),q.z+.496*cos(1.57*k),r,k%2?4:7,1.247,.841)
   }
  }
  // Convex petals have a translucent skylight strip, six mullions and a folded skin.
  for(let i=0;i<11;i++){
   const a=i*TAU/11,h=r.range(14,24),len=r.range(25,34)
   const petal=(u:number,s:number,k=0):V=>{
    const arc=a+(.211+.147*u)*s,l=11+(len-11)*u-1.91*s*s*u
    return [x0+l*cos(arc),9.51+h*u**1.66-3.55*s*s*u+k,z0+l*sin(arc)]
   }
   for(let j=0;j<8;j++){
    const u=j/8,v=(j+1)/8
    for(let s=-3;s<3;s++){
     const l=s/3,t=(s+1)/3
     const c=tone(0xe7e0d7,.925+.026*sin(i*13+j*.19+s*.85))
     base.quad(petal(u,l),petal(u,t),petal(v,t),petal(v,l),c,S.wall)
     if(j>1&&j%2===0)b.beam(petal(u,l,-.032),petal(u,t,-.032),.056,0xb5a89f)
     if(j===7){
      base.quad(petal(1,l),petal(1,t),petal(1,t,2.32),petal(1,l,2.32),0x55738c,S.window)
      b.beam(petal(1,l),petal(1,l,2.39),.121,ivory)
      b.beam(petal(1,l,2.403),petal(1,t,2.403),.267,ivory)
      b.beam(petal(1,l,.023),petal(1,t,.023),.14,light,S.strip)
     }
    }
    for(const s of [-1,1]){
     base.beam(petal(u,s),petal(v,s),.212,0xf692b0,S.strip)
     b.beam(petal(u,.639*s,-.05),petal(v,.639*s,-.05),.12,0xc9c3b7)
     b.beam(petal(u,.958*s,-.057),petal(v,.958*s,-.057),.079,0x8edced,S.strip)
    }
   }
   b.beam(petal(0,0),petal(.303,0,-.092),.257,light,S.lamp)
  }
  sc.attach(base,0,1691,x0,z0);sc.attach(b,DETAIL,500,x0,z0);sc.attach(f,FINE,232,x0,z0)
  vegetation.plantBlock(new Batch(),new Batch(),plants,x0,z0)
 }
 update(profile?:Profile){
  if(!profile||dist2(this.sc.display.camera.position,lotus)>180**2)return
  profile.pictures.forEach((src,i)=>{
   if(src===this.pics[i])return
   this.pics[i]=src
   const x=i%4*384,y=Math.floor(i/4)*216
   blank(this.g,x,y,i);this.texture.needsUpdate=true
   if(src)photo(src).then(img=>{
    if(!img||this.pics[i]!==src)return
    this.g.drawImage(img,x,y,384,216);this.texture.needsUpdate=true
   })
  })
 }
}
