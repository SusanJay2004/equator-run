import {Batch,type V} from '../../src/geometry'
import {cos,sin,TAU} from '../../src/math'
import {K} from '../../src/sg/lacquer'

// Render-only parts in the local frame of the right glove. The two hands
// stay on the same grip points throughout the draw and sight transitions.
const steel=0x465566,graphite=0x20262b,black=0x12151b,nickel=0x91a2a8
const teal=0x36d8cf,amber=0xffb248,lacquer=0xb95525,walnut=0x73331e
const sides=[-1,1]

function extrude(b:Batch,shape:[number,number][],half:number,c:number,s:number){
 const pts=(side:number)=>shape.map(([z,y]):V=>[side*half,y,z])
 const left=pts(-1),right=pts(1)
 for(let j=0;j<left.length;j++){
  const k=(j+1)%left.length
  b.quad(left[j],left[k],right[k],right[j],c,s)
  if(j>0&&k>0){
   b.tri(left[0],left[k],left[j],c,s)
   b.tri(right[0],right[j],right[k],c,s)
  }
 }
}
function hold(b:Batch,heavy:boolean){
 b.beam([0,.041,-.015],[0,-.069,.012],.046,graphite,K.rubber,.039)
 for(let j=0;j<8;j++)b.box(0,.014-j*.009,-.009+j*.0023,.047,.003,.043,steel,K.black)
 b.box(0,.019,-.043,.038,.039,.025,black,K.black)
 b.box(0,.002,-.029,.027,.007,.053,graphite,K.alloy)
 if(heavy)return
 for(let j=0;j<3;j++)b.box(0,.037-j*.009,-.032+j*.004,.008,.013,.009,nickel,K.alloy)
}
// Local detail channels in the shared Cab material. The projected
// texture coordinates come from the unposed prop, not the world.
const burl=205,blued=206,knit=207
function topCover(b:Batch){
 // A rolled edge around the sloping cover, with a darker inset under it.
 const body=(z:number):V=>[0,.064,z]
 for(const [z,r,depth,taper,c] of [
  [.066,.0269,.007,.0264,steel],[.073,.0264,.004,.0241,graphite],
  [.077,.0241,.002,.0227,black],[.079,.0227,.004,.02,0x31383c]
 ])b.tube(body(z),body(z+depth),r,c,blued,28,taper)
 b.box(0,.053,.089,.046,.011,.011,0x171a1b,blued)
 // Soft highlights on the top lip and two narrow stamped flutes.
 for(const s of sides){
  b.tube([s*.0235,.072,.062],[s*.0235,.072,-.131],.00163,0x565e65,blued,9)
  for(let j=0;j<2;j++){
   const h=.0817-.00424*j,w=(.01944+.00259*j)*s
   b.tube([w,h,.039],[w,h,-.103+j*.02],.00126,0x232c31,blued,7)
  }
  for(const z of [.015,-.054,-.101])b.tube([.025*s,.039,z],[.029*s,.039,z],.0032,steel,blued,8,.0027)
 }
 b.tube([0,.067,.081],[0,.067,.089],.0126,black,blued,16,.0113)
 b.tube([0,.067,.089],[0,.067,.092],.0098,0x475258,blued,16,.0094)
 b.tube([0,.067,.092],[0,.067,.0928],.0083,0x20262b,blued,16)
 for(let i=-2;i<=2;i++){
  const w=Math.sqrt(.008**2-(i*.00291)**2)
  b.tube([-w,.067+i*.00291,.0929],[w,.067+i*.00291,.0929],.00049,steel,blued,6)
 }
 for(let j=0;j<4;j++){
  const z=.105+j*.006
  b.box(0,.051-(z-.105)*.145,z,.033,.0016,.00134,j?0x522914:0x281a16,burl)
 }
 // Narrow sight forks leave the middle of the frame open.
 for(const s of sides){
  b.beam([.0135*s,.096,-.155],[.012*s,.114,-.155],.0076,graphite,blued,.018)
  b.beam([.012*s,.114,-.155],[.0093*s,.118,-.155],.0051,0x363d3d,blued,.017)
  b.box(.0117*s,.1116,-.1458,.0038,.0036,.0018,0xb4dbb8,K.display)
  b.tube([.016*s,.097,-.156],[.0193*s,.097,-.156],.0053,steel,blued,13)
  b.beam([.0046*s,.113,-.523],[.0126*s,.124,-.523],.00378,black,blued)
  b.tube([.0126*s,.124,-.523],[.0121*s,.133,-.523],.00193,steel,blued,8)
 }
 b.box(0,.093,-.152,.037,.013,.034,graphite,blued)
 b.box(0,.101,-.151,.033,.003,.037,0x101416,blued)
 for(let j=0;j<6;j++){
  b.box(0,.093+j*.0012,-.124+j*.005,.03-j*.0014,.003,.00398,0x262b2a,blued)
 }
}
export function kestrel(){
 const b=new Batch()
 hold(b,false)
 extrude(b,[[.044,.059],[.282,.027],[.318,.017],[.314,-.052],[.048,.018]],.019,walnut,burl)
 b.box(0,-.018,.316,.047,.083,.011,graphite,K.rubber)
 b.box(0,.039,-.039,.051,.049,.211,steel,K.black)
 b.tube([0,.065,.07],[0,.065,-.151],.026,graphite,blued,28)
 for(const s of sides){
  for(let j=0;j<6;j++){
   const z=.086+j*.034
   b.beam([s*.0196,.044-j*.0047,z],[s*.0196,.015-j*.009,z+.028],.00135,lacquer,burl)
  }
  for(let j=0;j<4;j++){
   const z=.036-j*.047
   b.tube([.024*s,.047,z],[.028*s,.047,z],.0049,black,K.black,7)
   b.box(.029*s,.047,z,.001,.001,.006,nickel,K.alloy)
  }
  b.box(.026*s,.033,-.084,.002,.018,.052,graphite,K.black)
  b.box(.0275*s,.037,-.046,.0016,.004,.016,teal,K.display)
 }
 for(let j=0;j<7;j++){
  const f=j/7,t=(j+1)/7
  const at=(v:number):V=>[0,.024-.173*v,-.088-.071*v*v]
  b.beam(at(f),at(t),.035,graphite,K.black,.067)
  for(const s of sides)for(const shift of [-.021,0,.021]){
   const a=at(f),z=at(t)
   b.tube([s*.018,a[1],a[2]+shift],[s*.018,z[1],z[2]+shift],.0024,steel,K.alloy,5)
  }
 }
 b.tube([0,.057,-.122],[0,.057,-.571],.012,steel,K.alloy,16)
 b.tube([0,.084,-.133],[0,.084,-.366],.011,graphite,K.black,12)
 b.beam([0,.084,-.365],[0,.057,-.398],.017,steel,K.alloy)
 b.tube([0,.049,-.139],[0,.049,-.325],.033,lacquer,burl,12,.029)
 b.box(0,.078,-.234,.049,.029,.152,walnut,burl)
 for(const s of sides)for(let j=0;j<6;j++){
  const z=-.172-j*.023
  b.box(s*.027,.072,z,.006,.009,.015,black,K.black)
  b.beam([s*.025,.03,z],[s*.024,.033,z-.026],.0016,walnut,burl)
 }
 for(const z of [-.145,-.319,-.513,-.549])b.tube([0,.056,z],[0,.056,z-.014],z>-.4?.034:.018,graphite,K.black,16)
 b.tube([0,.057,-.57],[0,.057,-.586],.016,black,K.black,16)
 b.box(0,.093,-.519,.008,.069,.012,graphite,blued)
 b.box(0,.130,-.519,.005,.007,.009,amber,K.display)
 topCover(b)
 return b
}

export function hurricane(){
 const b=new Batch()
 hold(b,true)
 b.tube([0,.058,.184],[0,.058,-.232],.092,graphite,blued,24,.108)
 b.tube([0,.058,.19],[0,.058,.225],.087,steel,K.alloy,24,.055)
 b.tube([0,.058,-.166],[0,.058,-.248],.118,black,K.black,24)
 for(let j=0;j<16;j++){
  const a=j*TAU/16,x=.101*cos(a),y=.057+.101*sin(a)
  b.tube([x,y,-.171],[x,y,.118],.011,j%4===0?0x99672d:steel,K.alloy,7)
  b.tube([x,y,-.246],[x,y,-.252],.007,nickel,K.alloy,6)
 }
 for(const z of [-.178,-.061,.117])b.tube([0,.058,z],[0,.058,z+.023],.115,graphite,K.alloy,26)
 for(const s of sides){
  b.box(.117*s,.063,-.062,.064,.136,.174,steel,K.black)
  for(let j=0;j<6;j++)b.box(.151*s,.059,.003-.025*j,.008,.088,.012,black,K.rubber)
  b.box(.142*s,.103,-.097,.022,.017,.089,amber,K.display)
  b.beam([.087*s,.118,.086],[.076*s,.184,-.159],.018,graphite,K.alloy)
  b.beam([.076*s,.184,-.159],[.076*s,.058,-.219],.023,black,K.black)
 }
 b.tube([-.109,.183,-.159],[.084,.183,-.159],.019,steel,knit,18)
 b.box(0,.194,-.188,.095,.008,.044,graphite,K.black)
 b.tube([.103,.021,-.027],[.198,.021,-.027],.103,steel,K.alloy,20)
 b.tube([.192,.021,-.027],[.201,.021,-.027],.093,0x2d3644,K.black,20)
 // Textured cross-grip with rubber rings and end stops. The grip
 // clears the lower edge of the reticle at full focus.
 for(let i=-7;i<=7;i++){
  const x=i*.0084+.0042
  b.tube([x-.0032,.183,-.159],[x+.0032,.183,-.159],.0206,i%3?0x293138:0x202528,knit,18)
 }
 for(const s of sides){
  const x=s*.068
  b.tube([x,.183,-.159],[x+.008*s,.183,-.159],.0253,0x494e52,blued,20)
  b.tube([x,.183,-.159],[x+.0013*s,.183,-.159],.0258,0xab7233,K.alloy,20)
  b.tube([x+.008*s,.183,-.159],[x+.012*s,.183,-.159],.0214,black,blued,20,.018)
  b.tube([x+.012*s,.183,-.159],[x+.0134*s,.183,-.159],.0097,nickel,K.alloy,6)
  b.beam([.085*s,.137,.061],[.079*s,.188,-.147],.0074,0x6c7881,blued)
  for(let j=0;j<6;j++){
   const z=-.069+.0235*j
   b.box(s*.034,.1633,z,.046,.007,.012,0x101819,blued)
   b.box(s*.034,.168,z,.045,.0029,.003,steel,blued)
  }
 }
 b.tube([.199,.021,-.027],[.203,.021,-.027],.0823,0x283540,blued,24,.079)
 for(let n=0;n<16;n++){
  const u=n*TAU/16
  const a=.021+.089*sin(u),d=-.027+.089*cos(u)
  b.tube([.199,a,d],[.204,a,d],.00426,0x7d8d8e,blued,7,.0034)
 }
 for(let j=0;j<9;j++)b.box(.204,.021,.014-.0106*j,.0019,.016,.0074,j<7?teal:0x394956,j<7?K.display:blued)
 for(const h of [-1,1])b.box(.204,.021+h*.018,-.029,.002,.0018,.111,nickel,blued)
 return b
}
export function spindle(){
 const b=new Batch()
 for(let j=0;j<6;j++){
  const a=j*TAU/6,x=.061*cos(a),y=.061*sin(a)
  b.tube([x,y,.018],[x,y,-.498],.0182,steel,blued,16)
  b.tube([x,y,-.454],[x,y,-.514],.023,nickel,K.alloy,14,.02)
  b.tube([x,y,-.514],[x,y,-.516],.0149,black,K.black,12)
  for(let n=0;n<7;n++)b.tube([x,y,-.021*n],[x,y,-.021*n-.011],.021,graphite,K.black,10)
 }
 for(const z of [-.035,-.221,-.431]){
  b.tube([0,0,z],[0,0,z-.029],.094,graphite,blued,32)
  b.tube([0,0,z-.014],[0,0,z-.019],.095,0xa27d39,K.alloy,32)
  for(let j=0;j<8;j++){
   const a=j*TAU/8
   b.tube([0,0,z-.014],[.098*cos(a),.098*sin(a),z-.014],.005,steel,K.alloy,6)
  }
 }
 return b
}
