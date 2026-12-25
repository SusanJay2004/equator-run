import * as T from 'three'
import {Atlas,unitHash,entropy,cellSide} from './atlas'
import {coverStep,westEdge,northEdge} from './coverField'
import {L,Optics,value} from './optics'
import {timeUniforms} from './helios'
import {TreeLine} from './plantBatches'
import {Streams} from './stream'

const sheet=`
attribute vec4 shade;
uniform float pixels;
uniform vec2 ranges;
varying vec4 tone;
varying vec3 ray;
varying vec3 sun;
uniform vec3 keyDir;
void main(){
 vec3 rel=position-cameraPosition;
 float d=length(rel.xz);
 vec4 eye=vec4(mat3(viewMatrix)*rel,1.);
 float grow=smoothstep(ranges.x-229.+shade.y*141.,ranges.x+87.+shade.y*71.,d);
 float fade=1.-smoothstep(ranges.y-718.+178.*shade.w,ranges.y+92.,d);
 float r=grow*fade*shade.x;
 gl_PointSize=clamp(pixels*r*projectionMatrix[1][1]/max(-eye.z,1.),.907,89.);
 gl_Position=r>.32?projectionMatrix*eye:vec4(0.,0.,2.,1.);
 ray=rel;
 sun=mat3(viewMatrix)*keyDir;
 tone=shade;
}`
const fragment=timeUniforms+`
varying vec4 tone;
varying vec3 ray,sun;
void main(){
 vec2 p=gl_PointCoord*2.-1.;
 p.y*=-1.08;
 vec2 phase=tone.yw*64.1;
 float edge=fb(phase+p*4.231);
 float d=dot(p,p);
 if(d+.56*edge>1.123)discard;
 vec3 n=normalize(vec3(p.x,p.y,sqrt(sat(1.-d))));
 float beam=sat(dot(sun,n));
 vec3 leaf=mix(vec3(.044,.104,.021),vec3(.108,.171,.038),tone.w);
 leaf=mix(leaf,vec3(.028,.083,.046),tone.y*.87);
 leaf*=.51+.89*tone.z;
 float noise=fb(phase-.63*p*12.);
 vec3 pigment=leaf*(.35+.83*edge+.493*noise);
 vec3 h=ambient*(.472+.293*p.y)+deckLight*.178;
 vec3 light=pigment*(h+sunlight*(.053+.721*beam)*(.74+.36*noise));
 float dist=length(ray);
 gl_FragColor=vec4(fog(light,ray/dist,dist,0.),1.);
}`
// Ray-facing crowns fill space between the tree meshes and the cloud haze.
// They come from a 14m sampling grid, never from rendered map imagery.
export class DistantGreen{
 private readonly sheets:T.ShaderMaterial
 private readonly line:TreeLine
 private readonly ranges=new T.Vector2()
 constructor(private d:Optics,a:Atlas,stream:Streams){
  this.sheets=new T.ShaderMaterial({vertexShader:sheet,fragmentShader:fragment,
   uniforms:{...d.u,pixels:value(720),ranges:value(this.ranges)}})
  const line=this.line=new TreeLine(d,this.sheets)
  const land=a.vegetation
  const far=[1730,2340,3180,4026]
  if(land)stream.layer(cellSide*3,far,(chunk,tile)=>{
   const positions:number[]=[],inks:number[]=[]
   const gateX=westEdge+(Math.ceil((tile.x-westEdge)/coverStep-.5)+.5)*coverStep
   const gateZ=northEdge+(Math.ceil((tile.z-northEdge)/coverStep-.5)+.5)*coverStep
   for(let z=gateZ;z<tile.z+tile.side;z+=coverStep)for(let x=gateX;x<tile.x+tile.side;x+=coverStep){
    const n=land.sample(x,z),canopy=n>>5
    if(canopy<2)continue
    const key=entropy(x*70348+z*2395)
    if(unitHash(key)>[0,0,.027,.068,.143,.318,.862,1][canopy])continue
    const delta=canopy>5?1:.8
    const count=canopy===7&&key%3?2:1
    for(let j=0;j<count;j++){
     const seed=entropy(key+j*63034),h=unitHash(seed)
     const tx=x+12*(unitHash(seed-41)-.5),tz=z+12*(unitHash(seed+53)-.5)
     positions.push(tx,a.height.y(tx,tz)+(7.313+7.156*h)*delta,tz)
     inks.push((6.691+6.144*h)*delta,unitHash(seed+96),(n&31)/31,unitHash(seed+494))
    }
   }
   if(!inks.length)return
   const data=Float32Array.from(positions)
   const item={box:new T.Box3().setFromArray(data).expandByScalar(23),data,count:data.length/3,inks:Float32Array.from(inks)}
   line.add(item)
   chunk.cleanup(()=>line.remove(item))
  },1.189)
  this.far=far
 }
 private far:number[]
 update(){
  const q=this.d.quality
  this.ranges.set([246,355,512,648][q],this.far[q])
  this.sheets.uniforms.pixels.value=this.d.stats.height
 }
 dispose(){this.line.close();this.sheets.dispose()}
}
