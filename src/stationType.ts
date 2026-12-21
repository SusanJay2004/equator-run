import * as T from 'three'
import {Batch,type UV} from './geometry'
import {station} from './firePlot'
import {cos,dist2,sin,TAU} from './math'
import {DETAIL,SMALL,type Display} from './render'

const pi=Math.PI,slate=0x223c43
const width=1536,height=1280
const boardColor='#103e41',gilt='#ffd480',ivory='#fff1cc'
const letters='"Microsoft YaHei","PingFang SC",sans-serif'

export class FleetSigns{
 readonly material:T.ShaderMaterial
 readonly main:UV
 readonly bay:UV[]=[]
 readonly engine:UV
 readonly fleet:UV
 readonly crest:UV
 readonly stop:UV
 readonly plate:UV
 readonly stern:UV
 readonly bayName:UV[]=[]
 readonly dispatch:UV
 constructor(d:Display){
  const sheet=document.createElement('canvas')
  sheet.width=width;sheet.height=height
  const c=sheet.getContext('2d')!
  c.textAlign='center';c.textBaseline='middle'
  const plate=(x:number,y:number,w:number,h:number,bg:string,paint:()=>void):UV=>{
   c.save()
   c.translate(x+w/2,y+h/2)
   c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip()
   if(bg){c.fillStyle=bg;c.fillRect(-w/2,-h/2,w,h)}
   paint();c.restore()
   return [(x+1)/width,1-(y+h-1)/height,(x+w-1)/width,1-(y+1)/height]
  }
  const text=(s:string,x:number,y:number,size:number,w:number,fg=ivory,font='Arial')=>{
   c.fillStyle=fg;c.font='bold '+size+'px '+font
   c.fillText(s,x,y,w)
  }
  const edge=(w:number,h:number,n:number,r=7)=>{
   c.strokeStyle=gilt;c.lineWidth=n;c.strokeRect(-w/2+r,-h/2+r,w-2*r,h-2*r)
  }
  this.main=plate(0,0,1000,502,boardColor,()=>{
   edge(1000,502,9,15);edge(1000,502,2,32)
   text('•   E S T .    1 9 3 6   •',0,-161,42,840,gilt,'Georgia')
   text('海 峡 消 防 所',0,-49,132,847,ivory,letters)
   text('STRAITS FIRE STATION',0,87,78,886,ivory,'Georgia')
   text('T H E    C E N T R A L    W A T C H',0,169,31,846,gilt,'Georgia')
  })
  for(let i=0;i<4;i++)this.bay.push(plate(1006,5+124*i,528,119,'#7a231d',()=>{
   edge(528,119,4,8)
   text(['01    •    PUMPER','02    •    LADDER','03    •    RESCUE','04    •    SUPPORT'][i],0,3,62,479)
  }))
  this.engine=plate(0,509,1024,178,'#c92720',()=>{
   text('海 峡 消 防     STRAITS FIRE',0,1,92,951,ivory,letters)
  })
  this.fleet=plate(0,694,720,160,'#c92720',()=>{
   text('SWIFT   42',0,7,134,666,'#ffead1')
  })
  this.crest=plate(1030,505,502,501,'',()=>{
   c.strokeStyle=ivory;c.lineWidth=12;c.fillStyle='#a9241e'
   c.beginPath();c.moveTo(-201,-208);c.lineTo(201,-208);c.lineTo(201,-27)
   c.bezierCurveTo(201,107,109,186,0,223);c.bezierCurveTo(-109,186,-201,107,-201,-27);c.closePath();c.fill();c.stroke()
   c.fillStyle=gilt
   c.beginPath()
   for(let j=0;j<16;j++){
    const r=j%2?90:143
    c.lineTo(r*cos(j*pi/8),-6+r*sin(j*pi/8))
   }
   c.closePath();c.fill()
   c.beginPath();c.fillStyle=boardColor;c.arc(0,-9,83,0,TAU);c.fill()
   text('42',0,-4,113,142,ivory,'Georgia')
   text('S T R A I T S',0,-164,35,364)
  })
  this.stop=plate(733,697,291,158,'#1b2f38',()=>{
   text('•  S W I F T  •',0,-43,27,266,gilt)
   text('42',0,25,106,249,ivory,'Georgia')
  })
  this.plate=plate(0,862,449,155,'#ffbf44',()=>{
   text('ER 4242',0,6,102,399,'#131927')
  })
  this.stern=plate(455,860,567,66,'#c92720',()=>{
   text('F I R E    •    R E S C U E',0,2,42,541)
  })
  this.dispatch=plate(455,934,567,86,boardColor,()=>{
   text('出 勤 室     •     WATCH ROOM',0,3,42,524,ivory,letters)
  })
  const spare=['FIRE  •  41','海峡救援  /  RESCUE','ER 0041','ER 0043','STRAITS  •  1926']
  for(const [i,name] of spare.entries()){
   const w=i<2?760:i<4?372:746
   const x=i<2?i*768:i===2?0:i===3?383:769
   this.bayName.push(plate(x,1027+123*Number(i>=2),w,114,['#cc231d','#f5f1e4','#ffc045','#ffc045','#4f151c'][i],()=>{
    text(name,0,6,i===1?66:95,w-39,i===1?'#005f63':i===4?gilt:i===0?ivory:'#13222a',i===4?'Georgia':letters)
   }))
  }
  const map=new T.CanvasTexture(sheet)
  map.anisotropy=Math.min(8,d.renderer.capabilities.getMaxAnisotropy())
  const {uDay,uHorizon}=d.uniforms
  this.material=new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{uDay,uHorizon,atlas:{value:map}},
   vertexShader:`
   varying vec2 coord;varying float d;
   void main(){
    coord=uv;
    vec4 p=modelMatrix*vec4(position,1.);
    d=length(cameraPosition-p.xyz);
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
   fragmentShader:`
   varying vec2 coord;varying float d;
   uniform float uDay;uniform vec3 uHorizon;uniform sampler2D atlas;
   void main(){
    vec4 c=texture2D(atlas,coord);if(c.a<.45)discard;
    vec3 lit=c.rgb*(.872+.083*uDay+(.28-.24*uDay)*smoothstep(.63,.89,c.g));
    gl_FragColor=vec4(mix(uHorizon,lit,exp(-.0014*max(0.,d-23.))),1.);
   }`
  })
 }
}

export class WatchHouse{
 private group=new T.Group()
 private minute:T.Mesh[]=[]
 private hour:T.Mesh[]=[]
 constructor(d:Display,public signs:FleetSigns){
  const b=new Batch()
  b.panel(0,10.655,13.008,8.041,4.013,pi,0xffffff,0,signs.main)
  b.panel(0,7.667,12.836,5.3,.783,pi,0xffffff,0,signs.dispatch)
  for(const [i,x] of [-17.022,-8.18,8.18,17.022].entries()){
   b.panel(x,5.589,11.356,3.222,.741,pi,0xffffff,0,signs.bay[i])
  }
  b.panel(-17.022,1.771,9.36,1.96,.255,pi,0xffffff,0,signs.bayName[0])
  b.panel(8.18,1.621,9.524,1.79,.229,pi,0xffffff,0,signs.bayName[1])
  b.panel(-17.022,.807,9.51,.706,.229,pi,0xffffff,0,signs.bayName[2])
  b.panel(8.18,.747,9.548,.611,.181,pi,0xffffff,0,signs.bayName[3])
  b.panel(17.022,.893,8.984,1.184,.183,pi,0xffffff,0,signs.bayName[4])
  const plate=b.mesh(signs.material,true)
  plate.layers.set(DETAIL)
  this.group.add(plate)
  const hand=(size:number,r:number,c:number)=>{
   const b=new Batch()
   b.box(0,size*.343,0,r,size,.063,c)
   b.oval(0,size*.693,0,r*.766,r*1.181,.035,c)
   return b.geometry(true)
  }
  const hour=hand(1.269,.152,slate),minute=hand(1.732,.089,0x961818)
  for(let i=0;i<4;i++){
   const k=i*pi*.5
   const centre=new T.Group()
   centre.position.set(-29.76,23.716,5.24)
   centre.rotation.y=-k
   for(const [j,g] of [hour,minute].entries()){
    const m=new T.Mesh(g,d.mat)
    m.layers.set(SMALL)
    m.position.z=5.278+.08*j
    centre.add(m)
    if(j)this.minute.push(m);else this.hour.push(m)
   }
   this.group.add(centre)
  }
  this.group.position.set(station.x,0,station.z)
  d.scene.add(this.group)
 }
 draw(p:{x:number;z:number},h:number){
  this.group.visible=dist2(p,station)<418**2
  if(!this.group.visible)return
  for(const m of this.minute)m.rotation.z=-h*TAU
  for(const m of this.hour)m.rotation.z=-h*TAU/12
 }
}
