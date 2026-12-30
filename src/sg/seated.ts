import {Batch,type V,tone} from '../geometry'
import {cos,sin,TAU,smooth,lerp} from '../math'
import {G} from './bodies'
import {sculpt,smoothChain,pipe} from './loft'

// Common hip and knee profile for seats viewed from the aisle and street.
// The local Y origin lies 19 mm above the uncompressed bus cushion.
export function foldedLeg(b:Batch,x:number,y:number,z:number,side:number,id:number,bus:boolean){
 const dark=[0x263043,0x343337,0x354552,0x302e2b,0x263746,0x393c46][id%6]
 const width=.987+.027*cos(id*1.94)
 const length=bus?.333:.362
 const knee=bus?.097:.105
 // Longitudinal position, half-width and height of the centre.
 const section=smoothChain([[.078,.004,.028],[.065,.047,.032],[.046,.073,.036],
  [.02,.087,.039],[-.014,.092,.04],[-.051,.093,.041],[-.12,.088,.039],
  [-.194,.077,.037],[-.263,.069,.034],[-length+.044,.068,.035],
  [-length,.067,.037],[-length-.041,.056,.036],[-length-.064,.031,.032],[-length-.071,.002,.029]])
 const cloth=(u:number,v:number):V=>{
  const [along,rise,centre]=section(v),theta=u*TAU
  const outer=sin(theta),up=cos(theta),front=smooth(.617,.801,v)
  const axis=lerp(.081,knee,smooth(.157,.72,v))
  const wrinkle=(.00176*sin(v*61+outer*1.53)+.00136*cos(v*84+theta*3.))*smooth(.18,.38,v)*(1-smooth(.73,.951,v))
  const w=axis+outer*(rise*width+wrinkle)
  const rad=rise*(.853+.141*front)+wrinkle
  // Pressure gently flattens just the underside of the fabric.
  const radius=up<0?Math.min(rad,.064+front*.012):rad
  return [x+side*w,y+centre+up*radius,z+along]
 }
 sculpt(b,cloth,10,20,dark,G.shirt,side<0)
 if(bus){
  pipe(b,t=>cloth(.275,.236+t*.601),9,.0018,tone(dark,1.28),G.shirt,4)
  const foot:V=[x+side*.119,y-.391,z-.356-.018*(id%4)+.019*side*cos(id*.78)]
  const calf=(u:number,v:number):V=>{
   const angle=u*TAU,t=1-v
   const r=.041+.026*t+.007*sin(t*Math.PI)+.002*cos(43*t+1.36*sin(angle))
   return [lerp(foot[0],x+side*knee,t)+r*sin(angle),lerp(y-.371,y+.021,t),
    lerp(foot[2],z-length,t)-r*cos(angle)+.017*sin(t*Math.PI)]
  }
  sculpt(b,calf,9,8,dark,G.shirt)
  pipe(b,t=>calf(t,1),9,.0036,tone(dark,.716),G.shirt,4)
  b.oval(...foot,.055,.055,.076,0x263143,G.dark,7,4)
  b.oval(foot[0],foot[1]-.027,foot[2]-.051,.062,.046,.121,id%3?0x223441:0xc1afa2,G.cushion,8,4)
 }
}
