import * as T from 'three'
import type {UV} from './geometry'

// Printed decals are drawn only once. Keep the carrier names and freight numbers
// original. Every part occupies one four-to-one tile with a two-pixel safety inset.
export const markUV=(id:number):UV=>{
 const u=(id%4)*.25,v=1-Math.floor(id/4)/16
 return [u+.001,v-.0615,u+.249,v-.001]
}
export function marks(){
 const c=document.createElement('canvas')
 c.width=2048;c.height=2048
 const g=c.getContext('2d')!
 g.textAlign='center';g.textBaseline='middle'
 const label=(value:string,x:number,y:number,h:number,w:number,ink='#fff',font='Arial',style='900')=>{
  g.fillStyle=ink;g.font=style+' '+h+'px "'+font+'",Arial,sans-serif'
  g.fillText(value,x,y,w)
 }
 const box=(color:string,x=0,y=0,w=512,h=128)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 const tile=(i:number,draw:()=>void)=>{
  g.save();g.translate(512*(i%4),128*Math.floor(i/4));g.beginPath();g.rect(0,0,512,128);g.clip()
  draw()
  g.restore()
 }
 const names=['STRAITS','NUSA','TIDEWAY','ORBITAL','Pelican','KEEL','KELP','SUDA']
 const subs=['T R A N S P O R T','SINGAPORE','W O R L D   L I N E S','PACIFIC','CONTAINER LINE','I N T E R M O D A L','REEFER   CO.','S H I P P I N G']
 for(let i=0;i<8;i++)tile(i,()=>{
  const font=i===4?'Georgia':i%3?'Barlow Condensed':'Arial'
  label(names[i],297,54,i===4?99:97,389,'#fff',font,i%2?'italic 900':'900')
  label(subs[i],298,111,23,348)
  g.translate(64,65)
  if(i%3===0){
   g.rotate(Math.PI*.25)
   box('#fff',-37,-37,74,74);g.clearRect(-16,-16,32,32)
  }else if(i%3===1){
   g.transform(1,0,-.31,1,0,0)
   for(let j=-1;j<=1;j++)box('#fff',-40,-9+j*29,82,19)
  }else{
   g.strokeStyle='#fff';g.lineWidth=14
   for(let j=-1;j<=1;j++){
    g.beginPath();g.moveTo(-46,j*29);g.quadraticCurveTo(-24,j*29-24,0,j*29);g.quadraticCurveTo(22,j*29+24,44,j*29);g.stroke()
   }
  }
 })
 for(let i=0;i<8;i++)tile(i+8,()=>{
  label(['STGU','NUSU','TYLU','OBLU','PLAU','KEEU','KELU','SUDU'][i]+' '+(177483+12699*i)+'  '+(i+1),253,33,58,469,'#fff','Consolas')
  label('45 G1      SG  •  '+(116+i*38),252,89,40,451,'#fff','Consolas')
  g.strokeStyle='#fff';g.lineWidth=4;g.strokeRect(447,7,42,51)
 })
 for(const [i,text] of ['ALPHA','BRAVO','CHARLIE','EAST GATE'].entries())tile(i+16,()=>{
  box(['#be3d1c','#066f72','#1d4d82','#183142'][i]);box('#f6bf41',0,0,106)
  label('ABCE'[i],53,66,107,94,'#162731')
  label(text,303,50,75,367);label(i===3?'TANJONG    •    PORT  02':'FREIGHT   /   0'+(i+1),303,106,27,352,'#fde8a4')
 })
 tile(20,()=>{
  box('#ecb223');label('CAUTION',256,46,73,469,'#241f1b');label('KEEP   CLEAR   OF   LOAD',256,101,30,448,'#28211c')
  for(const j of [0,490])for(let i=-1;i<4;i++){
   g.fillStyle='#2a2522';g.beginPath();g.moveTo(j,i*43);g.lineTo(j+22,i*43+17);g.lineTo(j+22,i*43+35);g.lineTo(j,i*43+18);g.fill()
  }
 })
 tile(21,()=>{
  box('#13222b');label('MAX. GROSS   32 500 KG',256,28,37,484,'#fcf6db','Consolas')
  label('TARE          3 830 KG',256,68,37,484,'#fcf6db','Consolas')
  label('NET          28 670 KG',256,105,37,484,'#fcf6db','Consolas')
 })
 tile(22,()=>{box('#195757');label('TANJONG  •  02',256,51,74,458);label('F R E E    T R A D E    Z O N E',256,103,27,404,'#f7d390')})
 tile(23,()=>{
  box('#e8e0c7')
  for(let i=0;i<92;i++)box('#151a1c',16+i*5.2,9,1+((17*i+3)%5),74)
  label('SG  72 868   2 9 4 8 2 5   02',256,104,27,443,'#151a1c')
 })
 for(let i=0;i<16;i++)tile(i+24,()=>label(String(107+i*31),256,69,134,431,'#fff','Arial'))
 for(const [i,t] of ['TOA  PAYOH','MARINE  VIEW','LIFT  ↑','VOID  DECK'].entries())tile(40+i,()=>{
  box(['#016359','#315173','#304272','#13776c'][i])
  label(t,256,68,73,467)
 })
 for(const [i,t] of ['DEPARTURES ↑','↓ ARRIVALS','JEWEL • HALL','SKY  SHUTTLE','GATE  A1','GATE  A2','GATE  A3','GATE  A4'].entries())tile(44+i,()=>{
  box('#192831');box('#e4ad16',7,7,498,7)
  label(t,256,70,67,455,'#ffc63a')
 })
 const m=new T.CanvasTexture(c);m.anisotropy=4
 return m
}
