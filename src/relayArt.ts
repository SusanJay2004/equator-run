import * as T from 'three'
import {Batch,S} from './geometry'
import {Display} from './render'
import {helicopter,rotor} from './models'
import {coachGap} from './rail'

export const gold=0xffb133,mint=0x63ffe4,red=0xff403c,ice=0xe5fdff
const smoked=0x132332,metal=0x8d9da6,night=0x24364a,body=0xe3ede7
const sides=[-1,1]
export function walkway(d:Display,other:boolean){
 const b=new Batch(),trim=other?mint:gold
 for(const x of [-coachGap,0,coachGap]){
  b.box(x,-.088,0,17.723,.147,2.733,metal,S.railSteel)
  b.box(x,-.037,0,17.689,.079,.931,smoked,S.grate)
  for(const k of sides){
   b.box(x,.014,k*1.279,17.674,.058,.15,night,S.enamel)
   b.box(x,.046,k*1.271,17.656,.014,.057,trim,S.strip)
   b.box(x,.004,k*.497,17.633,.023,.042,ice,S.railSteel)
   for(let i=-4;i<=4;i++){
    const q=x+1.97*i
    b.box(q,-.003,k*.838,1.93,.02,.622,0x677584,S.railSteel)
    for(const j of sides)b.box(q+.84*j,.013,k*1.001,.146,.017,.057,smoked,S.enamel)
    if(i%2===0)for(let a=-1;a<=1;a++)b.tile(q+a*.167,.018,k*.724,.08,.321,trim,S.paint,Math.PI/4)
   }
  }
 }
 for(const k of sides){
  const x=k*coachGap/2
  b.box(x,-.114,0,1.138,.228,2.433,smoked,S.enamel)
  for(let i=-4;i<=4;i++)b.box(x+i*.12,.024,0,.083,.072,1.848,0x778592,S.railSteel)
  for(const s of sides)b.box(x,.047,s*1.105,1.073,.081,.046,trim,S.strip)
 }
 const x=other?6:12
 for(const s of sides){
  b.box(x+2.37*s,.037,0,.093,.063,2.438,mint,S.strip)
  for(let i=0;i<3;i++){
   const a=i*.449-.497
   if(other)b.beam([x+a*s,.045,0],[x+(a+.342)*s,.045,.38],.083,mint,S.strip,.042)
   else b.beam([x,.055,a+.316],[x+s*1.041,.055,a-.374],.114,mint,S.strip,.037)
  }
 }
 if(other)b.ring([6,.061,0],.959,.096,mint,S.strip)
 return b.mesh(d.mat,true)
}

export function cassette(d:Display){
 const b=new Batch()
 b.box(0,.122,0,.957,.186,.632,night,S.rubber)
 b.box(0,.336,0,.897,.303,.573,metal,S.railSteel)
 b.box(0,.494,0,.96,.126,.627,smoked,S.enamel)
 b.box(0,.558,0,.786,.014,.526,gold,S.paint)
 b.box(0,.573,0,.499,.022,.284,smoked,S.rubber)
 for(const s of sides){
  b.cyl(.126*s,.6,0,.087,.024,body,S.chrome,12)
  b.cyl(.126*s,.622,0,.049,.027,mint,S.strip,8)
  b.box(.472*s,.351,0,.049,.17,.411,night,S.rubber)
  b.box(.501*s,.366,0,.021,.081,.271,gold,S.strip)
  for(const k of sides){
   b.box(.364*s,.318,.274*k,.094,.522,.122,night,S.enamel)
   b.box(.364*s,.584,.234*k,.099,.026,.144,gold,S.strip)
  }
 }
 return b.mesh(d.mat)
}

export function marker(d:Display){
 const b=new Batch()
 for(const s of sides){
  b.beam([0,-.24,0],[0,.082,s*.315],.091,gold,S.strip)
  b.beam([0,-.071,0],[0,.251,s*.315],.064,ice,S.strip)
 }
 return b.mesh(d.mat)
}
export function scanner(d:Display,kind:number){
 const ink=[0xff6632,0x3cc9ff,0xf14489,0xf14489][kind]
 const b=new Batch(),w=2.07
 for(const k of sides){
  b.box(0,.27,w*k,.211,4.26,.172,smoked,S.railSteel)
  b.box(0,.96,w*k,.336,2.661,.29,night,S.enamel)
  b.box(0,1.175,(w-.116)*k,.186,1.736,.15,ink,S.strip)
  b.box(-.184,.746,w*k,.053,1.178,.213,ink,S.strip)
  for(let i=-2;i<=2;i++){
   b.box(-.202,1.795+i*.172,w*k,.089,.066,.217,metal,S.enamel)
   b.box(-.211,.756+i*.169,w*k,.044,.121,.212,smoked)
  }
  b.cyl(0,2.396,w*k,.178,.227,metal,S.railSteel)
  b.cyl(0,2.596,w*k,.126,.172,red,S.red)
 }
 if(kind<2){
  const y=kind?1.236:.398
  for(let q=0;q<=2;q++){
   const h=y+(kind?.353:-.133)*q
   b.box(0,h,0,.076,.047,4.115,ink,S.lamp)
   for(const s of sides)b.box(0,h,1.84*s,.251,.108,.189,ice,S.strip)
  }
 }else{
  const s=kind===2?1:-1
  for(let i=0;i<7;i++)b.box(0,.28+i*.282,s*.932,.073,.045,2.194,ink,S.strip)
  b.box(0,1.128,-.191*s,.059,1.752,.061,ice,S.lamp)
 }
 const mesh=b.mesh(d.mat)
 const shape=new T.PlaneGeometry(kind<2?4:2.211,kind===0?.59:kind===1?1.034:2.04)
 const glow=new T.Mesh(shape,new T.MeshBasicMaterial({color:ink,transparent:true,opacity:.24,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false}))
 glow.rotation.y=-Math.PI/2
 glow.position.set(0,kind===0?.254:kind===1?1.615:1.14,kind<2?0:kind===2?.922:-.922)
 mesh.add(glow)
 return mesh
}
export function winchShip(d:Display){
 const hull=helicopter().mesh(d.mat)
 const blade=rotor().mesh(d.mat),tail=rotor(true).mesh(d.mat)
 blade.position.set(0,3.39,.034);tail.position.set(.264,2.52,6.878)
 const b=new Batch()
 b.box(1.242,2.33,.273,1.2,.164,.222,night,S.railSteel)
 b.box(1.707,2.228,.273,.288,.457,.382,gold,S.enamel)
 b.cyl(1.707,1.94,.273,.081,.114,ice,S.strip)
 const cable=new T.Mesh(new T.CylinderGeometry(.025,.025,1,8),new T.MeshBasicMaterial({color:0x555960}))
 const hook=new Batch()
 hook.box(0,0,0,.128,.199,.251,gold,S.enamel)
 hook.box(0,-.113,0,.107,.064,.229,mint,S.lamp)
 hook.beam([0,-.15,0],[0,-.43,.282],.052,night,S.railSteel)
 hook.beam([0,-.15,0],[0,-.43,-.282],.052,night,S.railSteel)
 hook.tube([0,-.43,-.33],[0,-.43,.33],.044,gold,S.strip)
 const grip=hook.mesh(d.mat)
 hull.add(blade,tail,b.mesh(d.mat))
 return {hull,blade,tail,grip,cable}
}
function ray(){
 const geom=new T.CylinderGeometry(.084,1.384,1,18,1,true)
 geom.translate(0,-.5,0)
 const mat=new T.ShaderMaterial({
  uniforms:{},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;void main(){float u=smoothstep(0.,.17,v.y);gl_FragColor=vec4(.72,.83,1.,u*(.084+.41*pow(v.y,3.4)));}',
  transparent:true,blending:T.AdditiveBlending,depthWrite:false
 })
 return new T.Mesh(geom,mat)
}
export function falcon(d:Display){
 const b=new Batch(),v=new Batch()
 b.oval(0,0,0,.491,.252,.314,smoked,S.enamel,10)
 b.oval(.016,.102,0,.442,.248,.356,body,S.paint,10)
 b.oval(-.002,-.197,0,.173,.175,.17,night,S.railSteel,10)
 b.cyl(.017,-.324,0,.102,.125,ice,S.lamp,10)
 b.box(-.316,.164,0,.312,.126,.427,night,S.enamel)
 b.box(-.478,.143,0,.018,.053,.319,red,S.lamp)
 for(const s of sides)for(const k of sides){
  const x=.462*s,z=.62*k
  b.beam([.123*s,.122,.076*k],[x,.1,z],.117,night,S.railSteel)
  b.cyl(x,.19,z,.089,.202,metal,S.railSteel)
  b.cyl(x,.213,z,.098,.061,s>0?red:mint,S.strip)
  b.ring([x,.325,z],.421,.035,smoked,S.railSteel,15)
 }
 v.box(0,0,0,.791,.018,.061,night,S.railSteel)
 v.box(0,0,0,.062,.018,.798,night,S.railSteel)
 const bodyMesh=b.mesh(d.mat),rotors=[]
 for(const s of sides)for(const k of sides){
  const m=v.mesh(d.mat);m.position.set(.462*s,.343,.62*k);rotors.push(m);bodyMesh.add(m)
 }
 const beam=ray()
 return {body:bodyMesh,beam,rotors}
}
export function blot(){
 const geo=new T.PlaneGeometry(1.13,.717)
 geo.rotateX(-Math.PI/2)
 return new T.Mesh(geo,new T.ShaderMaterial({
  vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.014,.03,.037,.9*(1.-smoothstep(.1,1.,length(v))));}',
  transparent:true,depthWrite:false
 }))
}
