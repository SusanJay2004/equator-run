import {Vector4} from 'three'
import * as astro from 'astronomy-engine'
import {clamp,cos,sin,type P} from '../math'
import {gps} from './atlas'

// The package's .js import entry can be surfaced by tsx as a default
// CommonJS namespace. The browser bundle uses the named ES exports.
const namespace:typeof astro=Reflect.get(astro,'default')??astro
const {Body,Equator,Horizon,Illumination,Libration,MakeTime,MoonPhase,Observer,RotateVector,RotationAxis,Rotation_EQJ_HOR,SiderealTime}=namespace
const rad=Math.PI/180
const planets=[Body.Venus,Body.Jupiter,Body.Mars,Body.Saturn,Body.Mercury]
const phases=['新月','娥眉月','上弦月','盈凸月','满月','亏凸月','下弦月','残月']
export const phaseName=(degrees:number)=>phases[Math.floor((degrees+22.5)/45)%8]

// Topocentric, apparent equatorial coordinates of date. The horizontal
// frame in the engine is east/up/south, unlike north/west/up in the library.
export function almanac(ms:number,p:P){
 const {latitude,longitude}=gps(p)
 const epoch=MakeTime(new Date(ms)),place=new Observer(latitude,longitude,3)
 const direction=(id:astro.Body)=>{
  const ep=Equator(id,epoch,place,true,true)
  const h=Horizon(epoch,place,ep.ra,ep.dec,'normal')
  const a=h.azimuth*rad,b=h.altitude*rad
  return new Vector4(cos(b)*sin(a),sin(b),-cos(b)*cos(a),1)
 }
 const lib=Libration(epoch)
 const axis=RotateVector(Rotation_EQJ_HOR(epoch,place),RotationAxis(Body.Moon,epoch).north)
 const moon=direction(Body.Moon)
 moon.w=sin(lib.diam_deg*rad*.5)
 const pct=Illumination(Body.Moon,epoch).phase_fraction
 const pole=new Vector4(-axis.y,axis.z,-axis.x,pct)
 const libration=new Vector4(lib.elon*rad,lib.elat*rad,latitude*rad,0)
 const sidereal=(SiderealTime(epoch)*15+longitude)*rad
 const wandering=planets.map(id=>{
  const v=direction(id)
  v.w=clamp(1.18-Illumination(id,epoch).mag*.214,.46,2.35)
  return v
 })
 return {moon,pole,libration,sidereal,wandering,name:phaseName(MoonPhase(epoch))}
}
type Chart=ReturnType<typeof almanac>
// Evaluate each bracketing minute once, then interpolate in the local frame.
// The accelerated day cycle remains smooth and does no ephemeris work per pixel.
export class Almanac{
 private older?:Chart
 private newer?:Chart
 private base=-Infinity
 private origin:P={x:0,z:0}
 moon=new Vector4()
 pole=new Vector4()
 libration=new Vector4()
 wandering=planets.map(()=>new Vector4())
 name=''
 update(ms:number,p:P){
  const start=Math.floor(ms/60000)*60000
  const far=(p.x-this.origin.x)**2+(p.z-this.origin.z)**2>750**2
  if(start!==this.base||far){
   this.older=!far&&start===this.base+60000&&this.newer?this.newer:almanac(start,p)
   this.newer=almanac(start+60000,p)
   this.base=start
   this.origin={x:p.x,z:p.z}
  }
  const f=(ms-start)/60000,a=this.older!,b=this.newer!
  this.moon.lerpVectors(a.moon,b.moon,f)
  this.pole.lerpVectors(a.pole,b.pole,f)
  this.libration.lerpVectors(a.libration,b.libration,f)
  this.libration.w=a.sidereal+f*.0043752695
  for(let i=0;i<planets.length;i++)this.wandering[i].lerpVectors(a.wandering[i],b.wandering[i],f)
  this.name=f<.5?a.name:b.name
 }
}
