import './paper'
import type * as T from 'three'
import {loadCity} from '../../tools/sg/read'
import {Harbour} from '../Sim/harbour'
import {createHash} from 'node:crypto'
const h=new Harbour(loadCity())
const found=new Map<string,{n:number,p:string[],hint:string}>()
h.inspect=(mat,key,layer,size,shape)=>{
 const m=mat as T.ShaderMaterial
 const uniforms=Object.keys(m.uniforms??{}).filter(k=>!Object.hasOwn(h.d.u,k))
 const src=m.fragmentShader??''
 const tex=[(mat as T.MeshBasicMaterial).map,...Object.values(m.uniforms||{}).map(o=>o?Object.getOwnPropertyDescriptor(o,'value')?.value:undefined)].filter(o=>o?.isTexture).map(o=>o.userData.art??('internal'+o.image?.width))
 if(tex.length&&process.env.EQUATOR_DETAIL==='1')console.log('map',key,shape,tex.join('/'))
 const code=createHash('sha256').update(src).digest('hex').slice(0,8)
 const hint=[m.type,code,m.name,Object.keys(m.defines??{}),layer,mat.transparent,shape,uniforms.slice(-6),src.replace(/\s+/g,' ').slice(0,72)].join(' ')
 const k=[code,mat.name,shape,Object.keys(m.defines??{}),layer,mat.transparent].join('/')
 if(!found.has(k))found.set(k,{n:0,p:[],hint})
 const info=found.get(k)!
 info.n+=size/3
 if(!info.p.includes(key)&&info.p.length<4)info.p.push(key)
}
const selection=process.argv.slice(2).map(Number)
h.city.acts.forEach((v,j)=>{
 if(selection.length&&!selection.includes(j))return
 h.draw({group:'site',key:'site_'+j,side:v.r,weight:1,x:v.x,z:v.z})
})
for(const a of [...found.values()].sort((a,b)=>b.n-a.n))console.log(a.n,a.p.join(',').replaceAll('site_',''),a.hint)
