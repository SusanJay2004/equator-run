import {type V,unit,sub} from '../geometry'
import {TAU,smooth,cos,sin} from '../math'
import {smoothChain} from './loft'

// Inspired by RWS' announced waterfront and its public site plan. The
// 2070 structures use the projected quays, not a survey of future works.
export const mast={x:-3350.5,z:3027.8,r:27.72}
export function mastDeck(x:number,z:number){
 if(x< -3379||x> -3322||z<2999||z>3070)return false
 return (x-mast.x)**2+(z-mast.z)**2<=mast.r*mast.r||
  z>=3042&&Math.abs(x-mast.x)<8.311
}
export const promenade:V[]=[
 [-3198.08,0,3049.41],[-3206.36,0,3063.3],[-3232.8,0,3069.316],
 [-3277.75,0,3068],[-3316.423,0,3065.8],[-3349.9,0,3067.7],
 [-3361.72,0,3086.59],[-3370.89,0,3118.39],[-3374.38,0,3150.81],
 [-3384.41,0,3185.22],[-3401.2,0,3208.472],[-3415.85,0,3226.15]
]
export const trail=smoothChain(promenade)
export function resortGround(x:number,z:number){
 if(z<3049||z>3232||x< -3426||x> -3178)return false
 for(let j=1;j<promenade.length;j++){
  const [u,,v]=promenade[j-1],[a,,b]=promenade[j]
  const t=Math.min(1,Math.max(0,((x-u)*(a-u)+(z-v)*(b-v))/((a-u)**2+(b-v)**2)))
  if((x-u-t*(a-u))**2+(z-v-t*(b-v))**2<10.88**2)return true
 }
 return false
}

// One set of floor plates drives the hotel windows, room-scale collision
// before meshing, and the plan view on the handheld street map.
function ridge(east:boolean){
 const n=east?23:17,t=3.77,rings=34,yaw=east?.095:-.101
 const x=east?-3230:-3317,z=east?3151:3144
 // A continuous podium, with a stepped ridge facing the harbour.
 const ring=(a:number,h:number,d=0,y=0):V=>{
  const v=h/n
  const width=(east?35.7:35.66)-12.06*v-3.1*smooth(3,7,h)
  const length=(east?65.3:58.6)-31.8*v
  const c=cos(a),s=sin(a)
  const round=(v:number)=>Math.sign(v)*Math.pow(Math.abs(v),.812)
  const scallop=.822*cos(a*6+h*.259)+.591*sin(a*2)
  return [round(c)*(width+d+scallop)+(east?5:-2)*v,
   t*h+y,round(s)*(length+d+scallop)+20*v]
 }
 const plan=new Float32Array(rings*2)
 for(let a=0;a<rings;a++){
  const [u,,v]=ring(TAU*a/rings,0)
  plan[2*a]=x+cos(yaw)*u-sin(yaw)*v
  plan[2*a+1]=z+sin(yaw)*u+cos(yaw)*v
 }
 return {n,t,rings,top:n*t,yaw,x,z,plan,ring}
}
export const ridges=[ridge(false),ridge(true)]
export const promenadeLine=new Float32Array(Array.from({length:74},(_,j)=>{
 const [x,,z]=trail(j/73)
 return [x,z]
}).flat())

export const gallery=smoothChain([[-3480,0,3166],[-3496.571,0,3193],[-3506.62,0,3221],[-3509.58,0,3252],[-3508,0,3272]])
export const wingWidth=13.31
export const wingSpan=(t:number,k:number)=>9.673+1.163*sin(t*10.734+k*1.411)
export function galleryAxial(t:number,w=0,h=0):V{
 const [x,,z]=gallery(t)
 const v=unit(sub(gallery(Math.min(1,t+.003)),gallery(Math.max(0,t-.003))))
 return [x+w*v[2],h,z-w*v[0]]
}
function wing(k:number,first:number,end:number){
 const plan=new Float32Array((end-first+1)*4)
 for(let j=first;j<=end;j++){
  const t=j/32
  for(const d of [0,wingWidth]){
   const [x,,z]=galleryAxial(t,k*(wingSpan(t,k)+d))
   const i=d?plan.length-2-2*(j-first):2*(j-first)
   plan[i]=x;plan[i+1]=z
  }
 }
 return {k,first,end,plan}
}
export const wings=[wing(-1,1,30),wing(1,5,16),wing(1,19,30)]
export const shopLots=new Set([685029048,685029047,685029046,685029045,685029044,685029043,685029042,685029041,1530948612,1530948613,1530948614])
