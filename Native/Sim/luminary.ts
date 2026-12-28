import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {join} from 'node:path'
import {cos,sin,TAU,smooth,mod,dist2,lerp} from '../../src/math'
import {defaultText,type BayShow} from '../../src/bay'
import {illuminate,launches} from '../../src/pyro'
import {orchid,rays,skyline,together,fleetSize,type LED} from '../../src/constellations'
import {flight} from '../../src/lightletters'
import {arena} from '../../src/sg/marinaShow'
import type {Driver} from './driver'

export class LightStream{
 private raw=new Float32Array(16384*6)
 private cursor=0
 clear(){this.cursor=0}
 get points(){return this.raw.subarray(0,this.cursor)}
 push(x:number,y:number,z:number,colour:number,power:number,radius:number){
  const a=this.raw,j=this.cursor
  if(j>=a.length||power<.012||radius<.001)return
  a[j]=-z*100;a[j+1]=x*100;a[j+2]=y*100;a[j+3]=colour;a[j+4]=power;a[j+5]=radius*100
  this.cursor+=6
 }
}

let mask:Buffer|undefined
export function pattern(dir:string,message:string):LED[]{
 if(!mask){
  const a=inflateSync(readFileSync(join(dir,'Type','Lights.eqd')),{maxOutputLength:65536*289})
  if(a.length!==65536*289)throw Error('灯阵字库不完整')
  mask=a
 }
 const bitmap=mask
 const glyphs=Array.from(message).map(c=>Math.min(65535,c.codePointAt(0)??32)*289)
 const w=glyphs.reduce((v,k)=>v+bitmap[k],0)
 const scale=Math.min(132/(w||42),.94)
 const dots:LED[]=[]
 for(const step of [1,2,3,4,5,6]){
  dots.length=0
  let cursor=-w/2
  for(const k of glyphs){
   for(let y=0;y<48;y+=step)for(let x=0;x<48;x+=step){
    let pixels=0
    for(let a=y;a<Math.min(48,y+step);a++)for(let b=x;b<Math.min(48,x+step);b++){
     const t=a*48+b
     pixels+=(bitmap[k+1+(t>>3)]>>(t&7))&1
    }
    if(pixels<step*step*.254)continue
    const u=(cursor+x+.5*step)*scale
    dots.push([u,(24-y-.5*step)*scale,1.91*cos(u*.055),y<17?0xffdb86:y<29?0xff9941:0xff5079,1.172])
   }
   cursor+=bitmap[k]
  }
  if(dots.length<=fleetSize-64)break
 }
 for(const side of [-1,1])for(let j=0;j<32;j++){
  const f=j*TAU/32,r=(1.7+cos(4*f))*1.416
  dots.push([side*Math.min(71,w*scale*.5+7)+r*cos(f),14+r*sin(f),1,0x60f4ff,1.05])
 }
 return dots.slice(0,fleetSize)
}

const co=cos(arena.yaw),sn=sin(arena.yaw)
export class BayPoints{
 private shapes?:LED[][]
 private label=''
 private a:LED=[0,0,0,0,0]
 private b:LED=[0,0,0,0,0]
 private ambient=false
 private strength=1
 constructor(private stream:LightStream){}
 private relay=(x:number,y:number,z:number,c:number,power:number,size:number)=>{
  if(this.ambient){
   x*=.762;y*=.801;z=(z+62)*.828-62
   power*=.628;size*=.852
  }
  this.local(x,y,z,c,power*this.strength,size)
 }
 private local(x:number,y:number,z:number,c:number,power:number,size:number){
  const {span}=arena
  this.stream.push(arena.x+(x*co-z*sn)*span,arena.y+y*span,arena.z+(x*sn+z*co)*span,c,power,size*span*.63)
 }
 paint(g:Driver,show?:BayShow){
  const i=g.i,ambient=this.ambient=!show,t=show?.t??mod(i.clock+21,214)
  if(ambient){
   if(i.sky.hour<19.84&&i.sky.hour>5||t>=80||dist2(i.p,arena)>1050**2)return
  }
  if(!this.shapes)this.shapes=[orchid(),rays(),skyline(),[],together()]
  if(show&&show.message!==this.label){
   this.label=show.message||defaultText
   this.shapes[3]=pattern(g.dir,this.label)
  }
  const scene=show?.scene??Math.min(4,Math.floor(t/16)),prev=Math.max(0,scene-1),u=t-16*scene
  const {shapes,a,b}=this,wide=ambient?.704:1
  const fade=this.strength=ambient?1-smooth(890,1050,Math.sqrt(dist2(i.p,arena))):1
  const strength=(1-smooth(77.5,80,t))*fade*(ambient?1.047:1.916)
  for(let j=0;j<fleetSize;j++){
   flight(t,scene,j,shapes[scene],b,ambient)
   let [x,y,z,c,v]=b
   if(u<3.2){
    const delay=(.5+.5*cos(51.737*j+t*.09))*.82
    const f=smooth(delay,delay+2.21,u),bow=4*f*(1-f)
    if(scene){
     flight(t,prev,j,shapes[prev],a,ambient)
     x=lerp(a[0],x,f);y=lerp(a[1],y,f);z=lerp(a[2],z,f)
     if(f<.5)c=a[3]
     v=lerp(a[4],v,f)
    }else{
     x=lerp(cos(j*.4761)*48,x,f);y=lerp(-70,y,f);z=lerp(32*sin(j*.57),z,f)
     v*=smooth(0,.21,f)
    }
    z+=bow*14*sin(j*1.293);y+=bow*8*cos(j*6.368);v*=1-.64*bow
   }
   this.local(x*wide+4,(ambient?54.714:71)+y*wide,z*wide-62,c,v*strength*(.96+.122*sin(t*4+j*.213)),ambient?1.63:scene===3?1.408:2.024)
  }
  illuminate(t,launches(show),this.relay,i.quality>0)
 }
}
