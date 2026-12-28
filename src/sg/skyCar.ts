import {Batch,type V} from '../geometry'
import type {Studio} from './atelier'
import {F} from './fabric'
import {pi,pipe,sculpt} from './loft'
import {cos,sin} from '../math'

// Local -Z heads down the track. All body sections fit inside the
// shortest coupler pitch (12.411 m) including the anti-climber.
export function skyCar(q:Studio,paint?:number){
 const b=new Batch(),airport=paint===undefined
 const porcelain=0xe9e8df,smoke=0x24323d,seal=0x131d28,interior=0x66757e
 const coat=paint??porcelain,metal=0x919da4,accent=airport?0xff812d:0xfcebb0
 const teal=airport?0x107891:0x163455,led=airport?0xd2faff:0xfff3d8
 const Y=.454,L=5.13
 // Continuous underframe with two suspension cradles.
 b.box(0,.321,0,2.325,.372,10.84,smoke,F.steel)
 b.box(0,Y,0,2.52,.077,10.46,interior,F.rubber)
 b.box(0,2.873,0,2.488,.192,10.442,porcelain,F.paint)
 b.box(0,2.991,0,1.963,.093,10.21,metal,F.silver)
 b.box(0,3.114,0,1.724,.208,6.411,smoke,F.steel)
 for(const side of [-1,1]){
  const x=side*1.302
  b.box(0,.156,side*3.721,2.195,.294,2.367,0x252e34,F.rubber)
  b.box(0,3.216,side*1.626,1.733,.081,3.171,metal,F.silver)
  for(let i=0;i<14;i++)b.box(0,3.258,side*(.145+i*.113),1.33,.025,.049,smoke,F.grate)
  b.box(side*.841,2.749,0,.127,.068,10.444,led,F.strip)
  b.box(side*.977,2.721,0,.129,.089,10.363,smoke,F.steel)
  b.box(side*.512,2.577,0,.046,.041,9.569,metal,F.silver)
  b.box(x,.314,0,.112,.342,10.213,coat,F.paint)
  b.box(x,.128,0,.103,.116,10.149,smoke,F.rubber)
  b.box(side*1.347,.274,0,.041,.097,10.191,teal,F.paint)
  b.box(x,2.711,0,.109,.204,10.241,coat,F.paint)
  b.box(side*1.335,2.662,0,.054,.041,10.221,accent,F.silver)
  // Rounded cantrail above the long side glass.
  sculpt(b,(u,v)=>[side*(1.19+.166*cos(pi*v*.5)),2.796+.178*sin(pi*v*.5),L*(2*u-1)],1,7,porcelain,F.paint,side>0)
  for(const z of [-4.957,-3.738,-1.798,0,1.798,3.738,4.957]){
   b.box(x,z?1.569:1.871,z,.12,z?2.292:1.441,Math.abs(z)>4.9?.297:.108,smoke,F.steel)
   if(z)b.cyl(.611*side,1.533,z,.026,2.101,metal,F.silver,7)
  }
  for(const [z,span] of [[-4.28,.999],[0,3.54],[4.28,.999]]){
   b.box(x,.798,z,.112,.785,span,coat,F.paint)
   b.box(side*1.347,1.106,z,.037,.117,span,teal,F.paint)
   b.box(side*1.345,1.015,z,.039,.039,span,accent,F.paint)
   for(const dir of [-1,1]){
    b.box(x,1.844+dir*.669,z,.104,.071,span,smoke,F.steel)
    b.box(x,1.844,z+dir*(span*.5-.022),.104,1.363,.044,smoke,F.steel)
   }
   // The opaque upright and sill end at the glass reveal.
   const pane=(u:number,v:number):V=>[side*1.332,1.197+1.297*v,z+span*(u-.5)]
   b.quad(pane(0,0),pane(1,0),pane(1,1),pane(0,1),0x355369,F.railPane,undefined,[side,0,0])
   b.box(side*1.377,1.341,z,.014,.034,span-.066,0x8bafbc,F.silver)
   b.box(side*1.349,2.582,z,.032,.108,span,smoke,F.steel)
   if(!z){
    b.box(side*1.385,1.856,z,.061,1.414,.074,0x202630,F.rubber)
    q.w.name(b,airport?'CHANGI  AIRPORT':'SENTOSA',side*1.368,.748,0,airport?2.893:2.084,.284,side*pi/2,airport?teal:porcelain)
   }
  }
  // Twin sliding plug doors, inset smoked glass, safety yellow nosing.
  for(const p of [-2.768,2.768]){
   b.box(x,1.53,p,.127,2.232,1.851,seal,F.rubber)
   b.box(side*1.388,.444,p,.178,.042,1.841,0xf7aa28,F.paint)
   for(const i of [-1,1]){
    const z=p+i*.455
    b.box(side*1.36,1.526,z,.029,2.085,.863,porcelain,F.paint)
    b.box(side*1.379,1.773,z,.022,1.273,.742,seal,F.rubber)
    b.box(side*1.392,1.786,z,.015,1.154,.656,0x294659,F.darkGlass)
    b.box(side*1.397,.991,z,.019,.083,.838,teal,F.paint)
    b.box(side*1.396,1.201,p+i*.052,.024,.346,.054,metal,F.silver)
   }
   b.box(side*1.379,2.72,p,.031,.026,.778,0x65dcd8,F.led)
   for(const dz of [-.906,.906])b.box(side*1.37,1.507,p+dz,.017,2.124,.039,metal,F.silver)
  }
  // Six longitudinal seat pans and alternating straps down each side.
  for(let j=0;j<6;j++){
   const z=(j-2.5)*.532
   b.box(side*1.016,.875,z,.48,.093,.522,j<1?0xc6814a:teal,F.paint)
   b.box(side*1.203,1.099,z,.083,.458,.523,j<1?0xd79646:teal,F.paint)
   b.cyl(side*.512,2.433,z,.016,.293,accent,F.paint,5)
   b.tube([side*.512,2.281,z-.069],[side*.512,2.281,z+.069],.024,led,F.paint,6)
  }
  b.box(side*1.135,.663,0,.173,.317,3.193,interior,F.silver)
  for(const z of [-4.7,4.7])b.box(x,.168,z,.139,.152,.51,0x171d23,F.rubber)
  // The roof and the panoramic end windscreen share curved profiles.
  const end=(u:number,h:number,d=0):V=>{
   const a=(u-.5)*pi
   const f=(h-1.225)/1.747
   const width=1.347-.171*Math.max(0,f)**7-.131*Math.max(0,-f)**3
   return [width*sin(a),h,side*(5.103+(.998-.53*f*f+d)*cos(a))]
  }
  const sections=[
   [.174,.384,smoke,F.steel],[.384,.885,coat,F.paint],[.885,1.093,teal,F.paint],
   [1.093,1.273,seal,F.rubber],[1.273,2.593,0x223e4d,F.darkGlass],
   [2.593,2.714,smoke,F.steel],[2.714,2.811,accent,F.paint],[2.811,2.965,porcelain,F.silver]
  ]
  for(const [h,H,col,finish] of sections)sculpt(b,(u,v)=>end(u,h+(H-h)*v),22,H-h>.31?6:2,col,finish,side<0)
  for(const h of [.174,2.965])sculpt(b,(u,v)=>{
   const pt=end(u,h)
   return [pt[0],h,side*5.103+(pt[2]-side*5.103)*v]
  },22,1,h<1?smoke:metal,F.steel,(side<0)===(h<1))
  pipe(b,u=>end(u,1.166,.024),18,.024,side<0?led:0xf6321a,side<0?F.front:F.rear,6)
  for(const s of [-1,1]){
   pipe(b,u=>end(.5+s*(.189+.157*u),.987+.114*u,.034),8,.063,seal,F.rubber,6)
   pipe(b,u=>end(.5+s*(.197+.141*u),.989+.114*u,.097),8,.028,side<0?led:0xf83429,side<0?F.front:F.rear,5)
   pipe(b,v=>end(.5+s*.326,1.27+v*1.337,.038),8,.056,smoke,F.steel,6)
   b.box(.67*s,.533,side*5.898,.33,.244,.182,smoke,F.rubber)
  }
  pipe(b,v=>end(.46+.076*v,1.351+v*.821,.021),6,.022,seal,F.rubber,5)
  b.box(0,.312,side*5.982,.495,.155,.377,seal,F.rubber)
 }
 return b
}
