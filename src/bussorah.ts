import * as T from 'three'
import walls from '../assets/malamis.webp'
import shops from '../assets/souk.webp'

import tiles from '../assets/majolica.webp'
import interiors from '../assets/katongrooms.webp'
import {merchants} from './eastIndex'
import {eastRoads} from './katong'

// A shared sign atlas. Four variations per trade follow the display order.
const marks=[
 ['Seri Pagi','KAIN BATIK','1b4243','fed981'],['Nona','CLOTH HOUSE','ead9b7','632626'],['Delima','SILK & BATIK','812137','fff4d2'],['Suria','T E X T I L E S','133d59','f4eab8'],
 ['Nur Bulan','MOSAIC LAMPS','0e2538','ffcf78'],['Pelita','KEDAI LAMPU','783611','fce2a2'],['Cahaya','THE LAMP SHOP','601338','ffc57a'],['Lilin','ARTISAN LIGHTS','2b2346','f8deb4'],
 ['Karpet 27','ORIENTAL RUGS','642a28','fee5a2'],['Kirana','HOUSE OF CARPETS','00463d','f4d88b'],['TENUN','HANDWOVEN','a14327','ffe6c9'],['Jalin','RUG GALLERY','542742','feefbf'],
 ['Melur','PERFUMES','103b2a','ffd78c'],['Seroja','PARFUMS','732f5f','ffddb6'],['LANGIT','SCENT STUDIO','d6b190','4a2230'],['EMBUN','BESPOKE SCENTS','253756','ffd798'],
 ['Kopi Susu','KEDAI KOPI','d68e36','302022'],['Tiga Rasa','TEH TARIK','155662','feecbd'],['Pandan','KUEH & CAKES','f5d8b5','14372b'],['Bara','ROASTERS','733821','ffebae'],
 ['IRAMA','SOUND SYSTEM','3b2354','ffcf9d'],['BUNYI','VINYL RECORDS','183657','ff8e5e'],['Warna','MUSIC & TAPES','a52242','fcf397'],['RITMA','RECORDS','143249','8cedc6'],
 ['Bussorah St','布索拉街','125142','fff8e2'],['Haji Lane','哈芝巷','125142','fff8e2'],['Arab St','阿拉伯街','125142','fff8e2'],['Kampong Gelam','甘榜格南','125142','fff8e2'],
 ['KAIN','BATIK • SINGAPORE','b1362c','ffeece'],['JALAN','夜巷 · GELAM','202038','fec561'],['GALERI','RUPA • SENI','302121','ffe9c4'],['MALAM','PASAR SENI','1a1c37','fdbefc']
]
function sign(c:CanvasRenderingContext2D,n:number){
 const [word,line,ground,ink]=marks[n]
 const plate=n>=24&&n<28,serif=!plate&&n%3!==2
 c.save();c.translate(384*(n%4),2048+128*Math.floor(n/4))
 c.fillStyle='#'+ground;c.fillRect(0,0,384,128)
 const gold='#'+ink;c.fillStyle=c.strokeStyle=gold
 c.lineWidth=plate?4:1.52
 if(n%4!==3||plate){
  c.beginPath();c.roundRect(9,9,366,110,plate?10:4);c.stroke()
 }
 if(!plate&&n%2===0){
  for(const x of [29,355]){
   c.beginPath()
   for(let i=0;i<16;i++){
    const a=i*Math.PI/8,r=i%2?6:11
    c.lineTo(x+Math.cos(a)*r,64+Math.sin(a)*r)
   }
   c.fill()
   c.fillRect(x-1,25,2,20);c.fillRect(x-1,83,2,20)
  }
 }
 c.textAlign='center';c.textBaseline='middle'
 c.font=plate?'bold 44px Arial':serif?'bold '+(n%4===2?'italic ':'')+'65px Georgia,serif':'bold 60px "Space Grotesk",Arial'
 c.fillText(word,192,plate?48:51,plate?346:283)
 c.font=plate?'bold 29px "Microsoft YaHei",sans-serif':'bold 22px "Space Grotesk",Arial'
 c.fillText(line,192,plate?91:96,287)
 c.restore()
}
// Traditional shop boards are printed once at startup. The same lettering
// is used on projecting signs and recessed doorways.
function fillEast(c:CanvasRenderingContext2D){
 c.save()
 c.fillStyle='#2e2724'
 c.fillRect(1536,0,1536,3072)
 c.textAlign='center';c.textBaseline='middle'
 const cn='"STKaiti","KaiTi","Microsoft YaHei","PingFang SC",serif'
 const face='"Space Grotesk",Arial,sans-serif'
 for(const [i,[word,line,,bg,fg]] of merchants.entries()){
  c.save();c.translate(2368+352*(i%2),1216+116*Math.floor(i/2))
  c.fillStyle='#'+bg;c.fillRect(0,0,352,116)
  c.fillStyle=c.strokeStyle='#'+fg
  c.lineWidth=2.2
  c.beginPath();c.roundRect(8,8,336,100,i%4===2?19:3);c.stroke()
  const serif=i%3!==2
  if(serif)c.strokeRect(12,12,328,92)
  for(const x of [28,324]){
   c.save();c.translate(x,56);c.rotate(Math.PI/4)
   if(i%4<2){
    c.lineWidth=1.5
    c.strokeRect(-6,-6,12,12)
    c.fillRect(-3,-3,6,6)
   }else{
    for(let j=0;j<4;j++){
     c.rotate(Math.PI*.5)
     c.beginPath();c.ellipse(6,0,5,3,0,0,Math.PI*2);c.fill()
    }
   }
   c.restore()
  }
  c.save()
  c.font='bold '+(serif?'55px '+cn:'50px "Microsoft YaHei",sans-serif')
  c.shadowOffsetY=2;c.shadowColor='rgba(40,17,11,.32)'
  c.fillText(word.split('').join(word.length<5?' ':''),176,44,260)
  c.restore()
  c.font='bold 19px '+(serif?'Georgia,serif':face)
  c.fillText(line,176,87,272)
  c.restore()
 }
 for(const [i,[word,line]] of eastRoads.entries()){
  c.save();c.translate(2752,i*86)
  c.fillStyle='#00523d';c.fillRect(0,0,320,86)
  c.strokeStyle=c.fillStyle='#fffee9';c.lineWidth=3
  c.beginPath();c.roundRect(6,6,308,74,10);c.stroke()
  c.font='bold 35px Arial,sans-serif';c.fillText(word,160,30,291)
  c.font='bold 23px "Microsoft YaHei",sans-serif';c.fillText(line,160,63,250)
  c.restore()
 }
 for(let i=0;i<64;i++){
  c.save();c.translate(1536+i%16*52,2880+Math.floor(i/16)*48)
  c.fillStyle=['#134575','#21503f','#243146','#612e2d'][i%4];c.fillRect(0,0,52,48)
  c.strokeStyle=c.fillStyle='#fff9ed';c.lineWidth=1.4
  c.strokeRect(4,4,44,40)
  c.font='bold 32px Arial';c.fillText(String(i+1),26,26,39)
  c.restore()
 }
 c.restore()
}

export function loadGelam(){
 const canvas=document.createElement('canvas')
 canvas.width=3072;canvas.height=3072
 const c=canvas.getContext('2d')!
 c.fillStyle='#432919';c.fillRect(0,0,1536,2048)
 for(let i=0;i<marks.length;i++)sign(c,i)
 fillEast(c)
 const t=new T.CanvasTexture(canvas)
 t.anisotropy=4
 const locations=[
  [walls,0,0,1536,1024],[shops,0,1024,1536,1024],
  [tiles,1536,0,1216,1216],[interiors,1536,1216,832,1664]
 ] as const
 const images=locations.map(([src,x,y,w,h])=>{
  const img=new Image();img.src=src
  return img.decode().then(()=>c.drawImage(img,x,y,w,h))
 })
 Promise.allSettled(images).then(()=>{t.needsUpdate=true})
 return t
}
