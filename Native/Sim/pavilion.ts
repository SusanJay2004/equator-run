import {Batch,type V} from '../../src/geometry'
import {cos,sin,TAU} from '../../src/math'
import {F} from '../../src/sg/street/finish'
import {encodeParcel} from '../Forge/parcel'

const cache=new Map<boolean,Buffer>()
export function chamber(motor:boolean){
 const key=motor?'motorcourt':'dressing'
 const half=motor?21:6.4,height=motor?10.7:5.2
 let payload=cache.get(motor)
 if(!payload){
  const b=new Batch()
  const bronze=0x9d7153,alloy=0x919ba1,light=0xe1efff,black=0x111b24
  const warm=0xffbc72,green=motor?0x63eadc:0x7af8ff
  const radius=motor?8.16:1.37,R=half*(motor?.872:.871)
  const a=motor?1:.526
  b.place(0,0,-half,0,()=>{
   // Recess the turntable into a polished apron. The concentric rings
   // are independent strips so a grazing view catches real highlights.
   b.box(0,-.263,0,half*2,.21,half*2,0x232b30,F.terrazzo)
   b.cyl(0,-.102,0,radius+.154,.147,0x51545b,F.chrome,144)
   b.cyl(0,-.028,0,radius,.055,motor?0x4b5056:0x9b9190,F.lacquer,144)
   b.cyl(0,-.089,0,radius+.167,.043,green,F.led,144,radius+.167,false)
   b.ring([0,.001,0],radius*.949,.008*a,alloy,F.chrome,172)
   b.ring([0,.001,0],radius*.966,.019*a,green,F.led,172)
   if(motor){
    for(const r of [3.62,4.36,6.251,7.18])b.ring([0,.002,0],r,.012,0x242d32,F.chrome,149)
    for(let i=0;i<144;i++){
     const theta=i*TAU/144
     b.place(4.12*cos(theta),.003,4.12*sin(theta),theta,()=>{
      b.box(0,0,0,i%6?.069:.269,.005,.033,i%6?alloy:light,i%6?F.chrome:F.ceramic)
     })
    }
   }
   b.box(0,height+.137,0,half*2,.351,half*2,black,F.plaster)
   const large=motor?13:4.63
   for(let i=0;i<4;i++){
    b.place(0,0,0,i*TAU/4,()=>{
     b.box(0,height/2,half+.117,half*2+.3,height+1.,.23,0x0e141f,F.plaster)
     b.box(0,height*.61,R+.417,large*1.26,height*.76,.261,motor?0x35444e:0x54757a,F.lacquer)
     const yy=height*(motor?.471:.532)
     const q=motor?1.25:.652
     for(let j=0;j<2;j++){
      b.ring([0,yy,R+.091],q,.081*q,j===1?alloy:light,j===1?F.chrome:F.led,57,true,.197+j*Math.PI,Math.PI-.197+j*Math.PI)
     }
     b.box(0,yy,R+.068,q*2.53,q*.121,q*.066,green,F.led)
     b.beam([-.661*q,yy-.755*q,R+.063],[.661*q,yy+.755*q,R+.063],q*.105,light,F.led)
     for(const k of [-1,1]){
      b.box(k*large*.503,height*.538,R,large*.347,height*.803,.213,motor?black:0x6e462b,motor?F.lacquer:F.oak)
      for(let j=0;j<9;j++){
       const x=k*large*(.361+j*.031)
       b.box(x,height*.568,R-.223,.077*a,height*.794,.313*a,motor?alloy:bronze,motor?F.chrome:F.bronze,k*.16)
       if(j%3===0)b.box(x,height*.431,R-.39*a,.024*a,height*.435,.037*a,j?light:green,F.led)
      }
      b.box(k*large*.31,height*.657,R+.137,.068*a,height*.601,.061*a,green,F.led)
     }
     for(let j=0;j<4;j++)b.box(0,.146+a*j*.063,R-.136,large*1.419,.031*a,.082*a,j===1?warm:alloy,j===1?F.led:F.chrome)
    })
   }
   const bars=motor?64:40
   for(let i=0;i<bars;i++){
    const theta=TAU*i/bars
    const tall=motor?2.4:1.12
    const point=(r:number,h:number):V=>[r*cos(theta),h,r*sin(theta)]
    b.beam(point(R*.159,height-.087),point(R,height-.087),.092*a,black,F.chrome,.173*a)
    if(i%2===0)b.beam(point(R*.392,height-.223),point(R*.757,height-.223),.067*a,light,F.bulb,.043*a)
    if(Math.min(Math.abs(sin(theta)),Math.abs(cos(theta)))<.328)continue
    b.place(R*sin(theta),0,-R*cos(theta),theta,()=>{
     const h=height+.46
     b.box(0,height*.482,0,(R*TAU/bars)*1.33,h,.183*a,motor?0x21313a:0x93593d,motor?F.lacquer:F.oak)
     b.box(0,height*.461,.138*a,.131*a,h,.153*a,motor?alloy:bronze,F.chrome)
     b.box(0,height*.497,.253*a,.062*a,h*.822,.066*a,i%3===0?warm:green,i%3===0?F.led:F.frost)
     b.beam([0,height-tall,.3*a],[0,height-.078,2.*a],.282*a,motor?0x62686c:bronze,F.chrome)
     b.beam([0,height-tall,.546*a],[0,height-.141,2.273*a],.059*a,light,F.led)
    })
   }
   for(const r of [R*.28,R*.346,R*.771,R*.801]){
    b.cyl(0,height-.211*a,0,r,.32*a,alloy,F.chrome,121,r,false)
    b.ring([0,height-.387*a,0],r,.068*a,light,F.led,156)
   }
   for(let j=0;j<3;j++)b.ring([0,.21+a*.108*j,0],R*.956,.07*a,j===1?green:black,j===1?F.led:F.chrome,138)
  })
  payload=encodeParcel({key,bulbs:[],walls:[],surfaces:[{batch:b.pack(),material:75,layer:0,order:0,range:0,custom:false}]})
  cache.set(motor,payload)
 }
 return {payload,half,height,key}
}
