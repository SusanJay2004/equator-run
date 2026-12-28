import './paper'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {unpackFaces} from '../../src/sg/facialMesh'
import {streetDress,officerKit,parasol,phoneMesh} from '../../src/sg/resident'
import {jawHeight,jawForward} from '../../src/sg/parade'
import {cuts} from '../../src/wardrobe'
import {smooth} from '../../src/math'
import {capture} from '../Sim/capture'
import type {Blend,Hardpoint,Piece} from './coachbuild'
import {saveProp} from './prop'

const faces=unpackFaces(new Uint8Array(readFileSync('assets/sg/portraits.mesh')))
const material=new T.MeshBasicMaterial()
const identity=new T.Matrix4()
const hip=.877
function neutral(female:boolean){
 const a=female?.18:.194
 const row=[
  ['torso',0,hip,0],['skull',0,hip+jawHeight(female),jawForward],
  ['thighL',-.088,hip,0],['shinL',-.088,hip-.404,0],['upperL',-a,hip+.416,0],['lowerL',-a,hip+.148,0],
  ['thighR',.088,hip,0],['shinR',.088,hip-.404,0],['upperR',a,hip+.416,0],['lowerR',a,hip+.148,0],
  ['footL',-.088,hip-.768,0],['footR',.088,hip-.768,0],['grip',0,0,0]
 ] as const
 const bones:Hardpoint[]=[{name:'root',pos:[0,0,0],parent:-1}]
 for(const [name,x,y,z] of row)bones.push({name,pos:[-100*z,100*x,100*y],parent:0})
 return {bones,row}
}
/** The original costume patches are authored in limb space. Reassemble
 * their T-pose once, sharing weights at cuffs, knees, shoulder and hips.
 * Clothing and rider equipment use the same compact 13-pivot pose. */
export function outfit(who:number,lod:number,kit=false){
 const female=!!cuts[who][2]
 const {bones,row}=neutral(female)
 const hands=lod===2&&!kit
 if(hands)for(const side of [-1,1]){
  const prefix=side<0?'L':'R'
  const forearm=side<0?6:10,palm=bones.length
  const [u,v,w]=bones[forearm].pos
  function joint(name:string,parent:number,x:number,y:number,z:number){
   bones.push({name:name+prefix,parent,pos:[u-z*.1,v+side*x*.1,w-23.2-y*.1]})
  }
  joint('wrist',forearm,0,0,0)
  joint('fingers',palm,female?-8:-9,female?66:74,2)
  joint('pip',palm+1,female?-16:-18,female?94:107,3)
  joint('dip',palm+2,female?-25:-28,female?116:131,3)
  joint('thumb',palm,-15,female?33:38,-18)
 }
 const g=kit?officerKit():streetDress(who,lod,faces,hands)
 const mesh=capture(g,identity,material)
 const c=mesh.coords
 const source=g.getAttribute('joint')
 const n=source.count
 const b:Blend={joints:new Uint8Array(4*n),weights:new Float32Array(4*n)}
 for(let j=0;j<n;j++){
  const pivot=source.getX(j)
  const [,mx,my,mz]=row[pivot]
  const x=c[5*j],y=c[5*j+1],z=c[5*j+2]
  c[5*j]+=mx;c[5*j+1]+=my;c[5*j+2]+=mz
  const next=j*4
  b.joints[next]=pivot+1
  b.weights[next]=1
  if(lod<2||kit)continue
  function join(slot:number,target:number,portion:number){
   if(portion<.00001)return
   b.joints[next+slot]=target+1
   b.weights[next+slot]=portion
   b.weights[next]=Math.max(0,b.weights[next]-portion)
  }
  if((pivot===5||pivot===9)&&mesh.tags[next+3]===1&&y>-.074){
   join(1,pivot-1,smooth(-.074,.077,y))
   continue
  }
  if((pivot===5||pivot===9)&&mesh.tags[next+3]===1&&y<-.19){
   const h=-y-.232
   const palm=pivot===5?14:19
   if(h<.019){
    join(1,palm-1,smooth(-.042,.019,h))
   }else{
    const start=female?.066:.074,pip=female?.094:.107,tip=female?.116:.131
    const thumb=h<(female?.091:.105)&&z<(female?-.027:-.034)
    if(thumb){
     b.joints[next]=palm
     join(1,palm+3,smooth(.015,.063,h)*smooth(female?.022:.03,female?.039:.046,-z))
    }else{
     const n=h<.5*(start+pip)?0:h<.5*(pip+tip)?1:2
     const hinge=[start,pip,tip][n]
     b.joints[next]=palm+n
     join(1,palm+n,smooth(hinge-.0115,hinge+.0115,h))
    }
   }
   continue
  }
  const thigh=pivot===2||pivot===6
  const arm=pivot===4||pivot===8
  if(thigh&&y>-.223)join(1,0,smooth(-.223,-.081,y))
  if(arm&&y>-.092){
   const dir=pivot===4?-1:1
   join(1,0,smooth(-.082,.04,y)*(1-smooth(-.043,.029,dir*x)))
  }
  if(thigh||arm){
   const d=thigh?.404:.268
   if(y< -d+.077)join(1,pivot+1,1-smooth(-d-.074,-d+.077,y))
  }
  if(!pivot&&y<-.0811){
   const side=smooth(-.068,.068,x)
   const drop=.892*smooth(.044,.216,-y)
   join(1,2,drop*(1-side));join(2,6,drop*side)
  }
  if(pivot===3||pivot===7)join(1,pivot===3?10:11,1-smooth(-.39,-.331,y))
 }
 g.dispose()
 const pieces:Piece[]=[{mesh,bone:0,section:'Street',binding:b,group:kit?3:lod}]
 return {key:kit?'Officer':'Walker'+(who+16*lod),bones,parts:pieces}
}

export function carried(){
 for(const [name,model] of [['Canopy',parasol()],['Mobile',phoneMesh()]] as const){
  const mesh=capture(model,identity,material)
  saveProp(name,[{screen:1,parts:[{name:'Carried',mesh,group:4}]}])
  model.dispose()
 }
}
