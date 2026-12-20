import {abs,clamp,cos,max,sin} from './math'

export const finishes=['亮光漆','磨砂漆','偏光漆','金属漆']
export const liveries=['素色','双线','潮汐','脉冲','蜂鸟','棋格','玉兰','海图']
export const alloys=['涡旋','古铜网','拉力碟','双五辐']
export const pinstripe=['#fff4d8','#30f5db','#ffbb33','#ff5b20','#f92f64','#a99afe','#c3fa45','#141822']
export type Finish={coat:number;decal:number;accent:number;rim:number;neon:boolean}
export type Dent=[number,number,number,number]
export const factory=():Dent=>[0,0,0,0]
export const validFinish=(v:unknown):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<2048
export const decodeFinish=(n:number):Finish=>({coat:n&3,decal:(n>>2)&7,accent:(n>>5)&7,rim:(n>>8)&3,neon:!!(n&1024)})
export const encodeFinish=(f:Finish)=>f.coat|(f.decal<<2)|(f.accent<<5)|(f.rim<<8)|(Number(f.neon)<<10)
export function updateFinish(n:number,v:Partial<Finish>){
 const f={...decodeFinish(n),...v}
 if([f.coat,f.decal,f.accent,f.rim].some((k,i)=>!Number.isInteger(k)||k<0||k>=[4,8,8,4][i]))return n
 return encodeFinish(f)
}
// Four crumple zones in car space. Distribute a glancing blow according to
// both the contact normal and which axle touched the object first.
export function deform(d:Dent,force:number,yaw:number,nx:number,nz:number,axle=0){
 const amount=clamp((force-4.8)/38)
 if(!amount)return
 const nose=nx*sin(yaw)-nz*cos(yaw),side=nx*cos(yaw)+nz*sin(yaw)
 const front=clamp(.5+nose*.64+axle*.47*(1-abs(nose)))
 const right=clamp(.5+side*.91)
 const weight=[front*(1-right),front*right,(1-front)*(1-right),(1-front)*right]
 for(let i=0;i<4;i++)d[i]=clamp(d[i]+amount*(.036+(weight[i]/max(...weight))**.66))
}
