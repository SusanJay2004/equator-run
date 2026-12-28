import {Batch,type V} from '../geometry'
import {sin,cos,TAU,RNG} from '../math'
import {F} from './fabric'

const carbon=0x151922,brushed=0xa1adb6,ivory=0xe7e5d9,brass=0xb98755
const styles=[
 [0xeeeae0,0x202639,0x246de4,0x94efff],
 [0xb9412d,0x321f2a,0xf4ac6a,0xffca85],
 [0x2a3237,0x111a29,0xa5d350,0xbeffc9],
 [0x613348,0x291d2f,0xd68199,0xffbcd4],
 [0x26767b,0x1b2e38,0xe7e1c9,0x9dfff2],
 [0xd0953b,0x252738,0xffe8c9,0xffe6a6]
]
// Heights above the rotating pedestal, horizontal radii, optional shifts.
// Rings share the seam coordinates in each material and their tapered
// normals. No articulated proxy or animation is needed behind the pane.
type Slice=[y:number,w:number,d:number,x?:number,z?:number]
function profile(b:Batch,ink:number,id:number,rows:Slice[],n=10,pleats=0){
 let previous:number|undefined
 for(let k=0;k<rows.length;k++){
  const [y,w,d,x=0,z=0]=rows[k]
  const row:V[]=[],normals:V[]=[]
  const l=rows[Math.max(0,k-1)],r=rows[Math.min(rows.length-1,k+1)]
  const dy=r[0]-l[0],dx=(r[3]??0)-(l[3]??0),dz=(r[4]??0)-(l[4]??0)
  for(let j=0;j<n;j++){
   const a=j*TAU/n,s=-sin(a),c=-cos(a),flute=1+(j%2?1:-1)*pleats*(1-k/rows.length)
   row.push([x+w*s*flute,y,z+d*c*flute])
   const nx=s*d,nz=c*w,ny=-(nx*(dx+s*(r[1]-l[1]))+nz*(dz+c*(r[2]-l[2])))/dy
   const scale=1/Math.hypot(nx,ny,nz)
   normals.push([nx*scale,ny*scale,nz*scale])
  }
  previous=b.strandRing(row,normals,y,ink,id,previous)
 }
}
function helmet(b:Batch,glass:number,glow:number){
 b.cyl(0,1.49,.013,.058,.173,ivory,F.porcelain,8,.054,false)
 profile(b,ivory,F.porcelain,[
  [1.526,.012,.016,0,-.062],[1.535,.041,.051,0,-.039],[1.56,.062,.085,0,-.015],
  [1.606,.076,.1,0,-.006],[1.668,.082,.104,0,.004],[1.715,.075,.093,0,.009],
  [1.755,.047,.064,0,.014],[1.768,.007,.012,0,.014]
 ],12)
 profile(b,glass,F.silver,[[1.609,.076,.104,0,-.006],[1.624,.085,.114,0,-.009],
  [1.669,.086,.112,0,-.006],[1.678,.081,.105,0,.001]],12)
 profile(b,glow,F.strip,[[1.623,.085,.115,0,-.009],[1.629,.086,.116,0,-.009]],12)
 for(const side of [-1,1])b.tube([side*.072,1.618,0],[side*.092,1.619,.003],.033,brushed,F.silver,7,.026)
}
function boot(b:Batch,x:number,z:number,upper:number,mark:number){
 profile(b,carbon,F.rubber,[[.064,.048,.115,x,z-.058],[.074,.059,.131,x,z-.062],[.112,.062,.13,x,z-.06]],8)
 profile(b,upper,F.cloth,[[.103,.062,.131,x,z-.062],[.135,.057,.126,x,z-.059],
   [.154,.053,.082,x,z-.027],[.179,.046,.062,x,z],[.232,.048,.061,x,z]],8)
 profile(b,mark,F.strip,[[.115,.063,.132,x,z-.062],[.123,.063,.131,x,z-.06]],8)
 profile(b,carbon,F.silver,[[.204,.05,.063,x,z],[.224,.051,.064,x,z]],8)
}
function gauntlet(b:Batch,side:number,bent:boolean,body:number,lining:number,light:number){
 const s=side,c=bent?.291:.262
 const wrist=bent?.152:.284,z=bent?-.173:-.105
 const elbow:Slice=[1.126,.059,.062,c*s,bent?-.015:.027]
 profile(b,body,F.cloth,[elbow,[1.172,.053,.058,(c-.007)*s,0],[1.307,.069,.068,.224*s,.008],
  [1.379,.074,.069,.198*s,.008],[1.421,.06,.052,.183*s,.006],[1.444,.019,.024,.16*s,.005]],8)
 profile(b,lining,F.cloth,[[.91,.039,.042,wrist*s,z],[.99,.053,.057,(wrist*.62+c*.38)*s,z*.64],
  [1.066,.056,.059,(wrist*.21+c*.79)*s,z*.27+.009],[1.127,.062,.066,c*s,bent?-.015:.027]],8)
 profile(b,light,F.strip,[[1.27,.072,.071,.233*s,.006],[1.288,.073,.072,.228*s,.007]],8)
 profile(b,carbon,F.rubber,[[.891,.041,.042,wrist*s,z],[.95,.05,.054,(wrist*.86+c*.14)*s,z*.85]],8)
 profile(b,brushed,F.silver,[[.921,.047,.049,(wrist*.95+c*.05)*s,z*.95],[.931,.049,.051,(wrist*.93+c*.07)*s,z*.91]],8)
 const x=wrist*s
 profile(b,ivory,F.porcelain,[[.74,.011,.017,x-.031*s,z-.032],[.773,.018,.034,x-.015*s,z-.038],
  [.838,.023,.046,x+.003*s,z-.018],[.897,.029,.033,x,z],[.91,.027,.031,x,z]],7)
 b.tube([x-.006*s,.861,z-.031],[x-.031*s,.793,z-.082],.017,ivory,F.porcelain,5,.011)
}
export function dressForm(b:Batch,x:number,style:number,seed:number,right:boolean){
 const r=new RNG(seed+(right?1093:751))
 const [cloth,dark,trim,light]=styles[(r.int(3)*2+Number(right))%styles.length]
 const pleated=style===2||style===14&&right
 const athletic=style===15
 const weight=r.chance(.5)?1:-1
 b.place(x,.461,0,(right?1:-1)*r.range(.06,.29),()=>{
  b.cyl(0,.032,0,.242,.062,carbon,F.rubber,12,.235)
  b.cyl(0,.054,0,.238,.012,brushed,F.silver,12,.238,false)
  for(const s of [-1,1]){
   const lead=weight===s,foot=s*(lead?.115:.168),z=lead?-.022:.076
   boot(b,foot,z,athletic?ivory:dark,light)
   profile(b,dark,F.cloth,[[.169,.039,.049,foot,z],[.262,.045,.057,foot,z*.85],
    [.399,.063,.074,.12*s,.018+z*.63],[.505,.061,.065,.111*s,-.017+z*.59],
    [.557,.058,.073,.105*s,-.028+z*.54],[.661,.077,.093,.095*s,z*.48],
    [.825,.093,.118,.081*s,.012],[.938,.077,.102,.077*s,.012]],8)
   gauntlet(b,s,!lead,cloth,athletic?carbon:dark,light)
  }
  if(pleated){
   profile(b,dark,F.cloth,[[.661,.239,.173],[.691,.236,.171],[.839,.188,.137],[.977,.144,.113]],18,.059)
   profile(b,trim,F.silk,[[.688,.245,.177],[.71,.237,.176]],18,.057)
  }else profile(b,dark,F.cloth,[[.798,.163,.11],[.869,.18,.133],[.973,.158,.117]])
  const waist:Slice=[.936,.171,.128]
  profile(b,cloth,F.cloth,[waist,[.969,.168,.126],[1.063,.142,.102],[1.153,.142,.103],
   [1.251,.163,.127,0,-.009],[1.316,.179,.124,0,-.012],[1.382,.201,.107],
   [1.422,.194,.087,0,.008],[1.465,.087,.068,0,.009]],12)
  profile(b,dark,F.rubber,[[1.438,.112,.085,0,.01],[1.494,.088,.079,0,.009],[1.498,.058,.056,0,.008]])
  profile(b,light,F.strip,[[1.481,.097,.085,0,.009],[1.489,.096,.084,0,.009]])
  profile(b,carbon,F.rubber,[[.938,.177,.132],[.991,.169,.129]])
  b.box(.009,.966,-.13,.089,.049,.025,brass,F.brass)
  b.panel(.012,.971,-.144,.052,.018,0,light,F.strip)
  for(const s of [-1,1]){
   const tip:V=[s*.009,1.19,-.127],edge:V=[s*.161,1.381,-.069],end:V=[s*.108,1.417,-.085]
   b.beam(tip,edge,.025,trim,F.silk)
   b.beam(edge,end,.013,light,F.strip)
  }
  b.beam([0,1.194,-.133],[0,1.352,-.135],.011,brushed,F.silver)
  b.beam([0,1.352,-.135],[0,1.462,-.074],.011,brushed,F.silver)
  b.beam([0,.993,-.127],[0,1.169,-.113],.012,trim,F.silver)
  helmet(b,carbon,light)
 })
}
