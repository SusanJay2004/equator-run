import {Batch,V,unit,between,add,sub,scale,cross,tone} from '../geometry'
import {clamp,cos,sin,lerp,smooth,TAU} from '../math'
import {pi,plus,pipe,changeY,xyz,sculpt,smoothChain,bezier,up} from './loft'
import {K} from './lacquer'
import {Lettering} from './wordmarks'
export const black=0x111420,satin=0x282b32,carbon=0x292b32,chalk=0xffffff,alloy=0xa8a9aa
export const red=0xff1606,sky=0xa3efff,daylight=0xe8ffff,amber=0xff6106
export type Side=(u:number,t:number)=>V
export const sq=(x:number)=>x*x
export const bell=(x:number,c:number,w:number)=>Math.exp(-sq((x-c)/w))
export function offset(p:V,x=0,y=0,z=0):V{return [p[0]+x,p[1]+y,p[2]+z]}
export const sgn=(x:number,k:number)=>Math.sign(x)*Math.abs(x)**k
export function band(b:Batch,a:(t:number)=>V,d:(t:number)=>V,c:number,k:number,n=18,m=2,rev=false){
 sculpt(b,(u,v)=>between(a(u),d(u),v),n,m,c,k,rev)
}
export function form(row:number[][],z:number,column:number){
 let i=0
 while(i<row.length-2&&z>row[i+1][0])i++
 const a=row[i],b=row[i+1],d=row[i-1]||a,e=row[i+2]||b
 const len=b[0]-a[0],t=clamp((z-a[0])/len)
 const l=t*t,h=l*t
 const v=a[column],u=b[column]
 const one=(u-d[column])*len/(b[0]-d[0]),two=(e[column]-v)*len/(e[0]-a[0])
 return v+(u-v)*(3*l-2*h)+one*(h-2*l+t)+two*(h-l)
}
export type Axis={z:number,r:number,width:number,track:number,arch:number}
export interface Styling{
 model:number
 front:Axis
 rear:Axis
 nose:number
 tail:number
 roof:number
 windshield:number
 pillar:number
 sail:number
 rearDeck:number
 contours:number[][]
}
const gt:Styling={
 model:0,front:{z:-1.366,r:.357,width:.279,track:.815,arch:.392},rear:{z:1.381,r:.37,width:.328,track:.821,arch:.407},
 nose:-2.373,tail:2.263,roof:1.26,windshield:-1.186,pillar:-.154,sail:.716,rearDeck:1.68,
 // Longitudinal stations in metres: position, half beam, deck, shoulder,
 // keel height, cabin width relative to beam.
 contours:[
 [-2.373,.849,.486,.544,.128,.799],[-2.334,.889,.514,.573,.123,.824],
 [-2.213,.95,.54,.637,.121,.838],[-2.071,.982,.569,.698,.121,.851],
 [-1.818,.998,.62,.781,.117,.849],[-1.475,1.006,.677,.842,.114,.836],
 [-1.319,1.004,.708,.846,.114,.819],[-1.124,.993,.744,.832,.114,.812],
 [-.932,.967,.763,.788,.114,.821],[-.513,.951,.766,.766,.114,.839],
 [0.,.947,.78,.78,.112,.846],[.493,.967,.817,.839,.112,.826],
 [.914,1.006,.826,.887,.114,.792],[1.339,1.035,.853,.914,.121,.765],
 [1.6,1.039,.865,.899,.128,.784],[1.98,1.018,.854,.859,.147,.83],
 [2.16,.99,.867,.853,.167,.86],[2.263,.922,.856,.818,.207,.883]]
}
const v12:Styling={
 model:3,front:{z:-1.41,r:.351,width:.288,track:.818,arch:.389},rear:{z:1.393,r:.379,width:.352,track:.826,arch:.421},
 nose:-2.416,tail:2.296,roof:1.185,windshield:-1.484,pillar:-.246,sail:.561,rearDeck:1.78,
 contours:[
 [-2.416,.811,.348,.421,.096,.779],[-2.316,.898,.431,.51,.096,.801],
 [-2.106,.967,.495,.621,.094,.823],[-1.932,.996,.531,.698,.093,.827],
 [-1.695,1.008,.594,.8,.091,.813],[-1.433,1.009,.65,.831,.089,.803],
 [-1.183,.99,.694,.819,.089,.811],[-.924,.972,.724,.77,.087,.821],
 [-.336,.952,.743,.746,.086,.849],[.201,.953,.785,.779,.086,.827],
 [.601,.987,.822,.839,.087,.803],[.958,1.032,.838,.882,.09,.766],
 [1.268,1.054,.883,.908,.098,.733],[1.512,1.063,.895,.918,.105,.741],
 [1.852,1.037,.862,.894,.126,.799],[2.13,1.008,.86,.878,.157,.808],
 [2.296,.978,.819,.832,.212,.82]]
}
export function designCar(model:number):Styling{return model===3?v12:gt}
export class Coach{
 b=new Batch();glass=new Batch()
 cabin=new Batch();fin=new Batch();wheel=new Batch()
 spec:Styling
 fast:boolean
 hero:boolean
 constructor(readonly model:number,readonly w:Lettering,readonly lod=0){
  this.spec=designCar(model);this.fast=model===3;this.hero=lod===0
 }
 get axles(){return [this.spec.front,this.spec.rear]}
 // A contour is shared between all adjoining patches, including the
 // bonnet, glazing, doors, air inlets and wheel openings.
 read(z:number,c:number){return form(this.spec.contours,z,c)}
 width(z:number){return this.read(z,1)}
 ridge(z:number){return this.read(z,3)}
 apron(z:number){return this.read(z,4)}
 neck(z:number){return this.read(z,5)}
 shoulder(z:number){return this.ridge(z)-.048}
 nose(s:number){return this.spec.nose+(.188+Number(this.fast)*.061)*Math.abs(s)**3.2}
 stern(s:number){return this.spec.tail-(.118+(this.fast?.065:0))*s*s}
 hood(x:number,z:number,h=0):V{
  const k=Math.abs(x),floor=this.read(z,2),peak=this.ridge(z)
  const q=smooth(.98,1.251,Math.abs(z))
  const crown=lerp(floor,peak,smooth(.283,1.,k))-.0188*(1.-q)*Math.sin(pi*k*.89)*(1.-k)
  const bevel=bell(k,.656,.21)*(.016+.028*q)
  const concave=(this.fast?.068:.031)*bell(k,.526,.145)*bell(z,-1.792,.421)
  const edge=sin(pi*k)**2
  const y=crown-(bevel+concave)*edge+.005*bell(k,.774,.028)*q+h
  return [x*this.width(z)*this.neck(z),y,z]
 }
 // A rolled shoulder meets the outer side along a taut character line.
 rail(side:number,t:number,z:number,d=0):V{
  const w=this.width(z),n=this.neck(z),a=t*pi*.5
  return [side*(w*(n+(.986-n)*sin(a))+d*sin(a)),this.ridge(z)-.048*(1.-cos(a))+d*cos(a),z]
 }
 lip(z:number){
  const axis=z<0?this.spec.front:this.spec.rear
  const k=Math.abs(z-axis.z),d=axis.arch,base=this.apron(z)
  if(k<=d)return axis.r+Math.sqrt(Math.max(0,d*d-k*k))
  return lerp(axis.r,base,smooth(d,d+.025,k))
 }
 waist(side:number,z:number,y:number,d=0):V{
  const w=this.width(z),h=this.shoulder(z)
  const axis=z<0?this.spec.front:this.spec.rear
  const fade=1.-smooth(.374,.592,Math.abs(z-axis.z))
  const t=clamp((h-y)/(h-this.apron(z)))
  const curve=.023*sin(pi*t)-.034*t-.044*smooth(.834,1.,t)
  const valley=bell(y,.326+.105*(z+.351),.196)*bell(z,.309,.91)
  const flank=curve-.09*valley-.077*bell(z,.649,.418)*bell(y,.506,.235)
  const swell=(.015*sin(pi*t)-t*.009)
  const x=w*.986+lerp(flank,swell,fade)+d
  return [side*x,y,z]
 }
 side(side:number,z:number,t:number,d=0):V{return this.waist(side,z,lerp(this.lip(z),this.shoulder(z),t),d)}
 link(side:number,t:number){
  return lerp(this.nose(1),this.stern(1),t)
 }
 windowZ(front:boolean,t:number){return front?this.spec.windshield+.243*t*t:this.spec.rearDeck-.201*t*t}
 roofZ(front:boolean,t:number){return front?this.spec.pillar+.142*t*t:this.spec.sail-.102*t*t}
 roof(a:number,t:number,d=0):V{
  const w=(this.fast?.528:.55)+.035*sin(pi*(t*.813+.13))
  const y=this.spec.roof-.0542*a*a-.0157*(t-.49)**2*4
  return [w*a,y+d,lerp(this.roofZ(true,a),this.roofZ(false,a),t)]
 }
 pane(front:boolean,s:number,t:number,d=0):V{
  const p=this.hood(s,this.windowZ(front,s)),q=this.roof(s,front?0:1)
  const u=between(p,q,t),bow=sin(pi*t)
  u[1]+=(front?.051:.049)*bow+d
  u[0]+=s*(front?.042:.021)*bow;u[2]+=(front?-.034:.014)*bow
  return u
 }
 door(side:number,s:number,t:number,d=0):V{
  const start=this.pane(true,side,t),end=this.pane(false,side,t)
  const z=lerp(start[2],end[2],s),curved=between(start,end,s)
  // Coons patch reproduces the curved base and roof boundaries exactly.
  const b=this.hood(side,lerp(this.windowZ(true,1),this.windowZ(false,1),s))
  const a=this.roof(side,s)
  const a0=between(this.roof(side,0),this.roof(side,1),s)
  const b0=between(this.pane(true,side,0),this.pane(false,side,0),s)
  const v=add(curved,between(sub(b,b0),sub(a,a0),t))
  v[0]+=side*(d+.026*sin(s*pi)*sin(t*pi));v[2]=z
  return v
 }
}
