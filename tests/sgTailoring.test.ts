import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {unpackFaces} from '../src/sg/facialMesh'
import {teamKit} from '../src/sg/teamKit'
import {Cut,B} from '../src/sg/cut'
import {trousers} from '../src/sg/trousers'

function mixedPanels(c:Cut){
 const g=c.bind()
 try{
  const index=g.index!.array,bone=g.getAttribute('skinIndex'),w=g.getAttribute('skinWeight')
  let mixed=0
  for(let j=0;j<index.length;j+=3){
   let sides=0
   for(let k=0;k<3;k++){
    const n=index[j+k]
    const b=bone.getX(n)
    if(w.getX(n)>.003)sides|=b===B.thighL?1:b===B.thighR?2:0
   }
   if(sides===3)mixed++
  }
  return mixed
 }finally{g.dispose()}
}

test('Running trousers never stitch a triangle to the opposite thigh',()=>{
 for(let id=0;id<4;id++)for(const fine of [false,true]){
  const c=new Cut(id,fine)
  trousers(c)
  assert.equal(mixedPanels(c),0,'mixed thigh panels '+id+' / '+Number(fine))
 }
})

test('Trouser shells are sewn up to the belt with consistent skinning along every internal edge',()=>{
 for(const id of [0,1,2,3])for(const fine of [false,true]){
  const c=new Cut(id,fine)
  trousers(c)
  const shell=c.parts.find(({part})=>part==='trouser')
  assert.ok(shell)
  for(const part of c.parts)if(part!==shell)part.g.dispose()
  c.parts=[shell]
  const g=c.bind()
  const pos=g.getAttribute('position'),n=g.getAttribute('normal')
  const bone=g.getAttribute('skinIndex'),w=g.getAttribute('skinWeight'),index=g.index!.array
  const joint=new Map<string,string>()
  const vert:string[]=[],edges=new Map<string,number>(),normals=new Map<string,number>()
  let front=0,back=0,minimum=1,where=''
  try{
   for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const key=[x,y,z].map(v=>Math.round(v*1e5)).join(',')
    const ws=[0,1].map(j=>[j?bone.getY(i):bone.getX(i),Math.round(1e5*(j?w.getY(i):w.getX(i)))])
     .filter(([_,v])=>v>0).sort().join('/')
    if(joint.has(key))assert.equal(joint.get(key),ws,'two skin bindings at '+key)
    joint.set(key,ws)
    if(y>.827&&Math.abs(x)<.00001){
     assert.ok(w.getY(i)>.99999&&bone.getY(i)===B.pelvis,'inner seam must follow the belt')
     if(z<0)front++;else back++
    }
    if(y>.79&&y<.883&&Math.abs(x)>.069){
     const j=normals.get(key)
     if(j!==undefined){
      const dot=n.getX(i)*n.getX(j)+n.getY(i)*n.getY(j)+n.getZ(i)*n.getZ(j)
      if(dot<minimum){minimum=dot;where=key}
     }
     normals.set(key,i)
    }
    vert.push(key)
   }
   let free=0
   for(let j=0;j<index.length;j+=3)for(let k=0;k<3;k++){
    const x=index[j+k],y=index[j+(k+1)%3]
    if(pos.getY(x)===pos.getY(y)&&(pos.getY(x)<.122||pos.getY(x)>1.017)){free++;continue}
    const a=vert[x],b=vert[y]
    assert.notEqual(a,b)
    const key=a<b?a+'|'+b:b+'|'+a
    edges.set(key,(edges.get(key)??0)+1)
   }
   assert.ok(free>=72&&edges.size>1600&&front>18&&back>18)
   for(const [edge,count] of edges)assert.equal(count,2,edge)
   assert.ok(minimum>.97,'thigh cap visible at '+where+' on '+id+' / '+Number(fine)+' ('+minimum+')')
  }finally{g.dispose()}
 }
})

test('Sports uniforms keep shorts and leg panels on their own thigh',()=>{
 const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
 for(const [id,kit] of (['pool','boxing','hall','court'] as const).entries()){
  const c=new Cut(id,false)
  teamKit(c,data,{kit,stripe:0xff2222})
  assert.equal(mixedPanels(c),0,kit+' crossed panels')
 }
})

test('Short-sleeve arms taper into the wrist mesh on both sides',()=>{
 const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
 const palm=data.gloves.points[0].length,rim=new Map<number,number>()
 for(const q of data.gloves.quads)for(let i=0;i<4;i++){
  const a=q[i],b=q[(i+1)%4]
  if(!rim.delete(b*65536+a))rim.set(a*65536+b,a)
 }
 assert.equal(rim.size,20)
 for(let id=0;id<4;id++){
  const c=new Cut(id,false)
  teamKit(c,data,{kit:id%2?'court':'hall',stripe:0x45ad91})
  const arms=c.parts.filter(p=>p.part==='glove')
  assert.equal(arms.length,2)
  for(const {g} of arms){
   const p=g.getAttribute('position')
   let i=0,worst=0
   for(const vertex of rim.values()){
    let from=vertex
    for(let j=0;j<7;j++){
     const to=palm+j*rim.size+i
     const d=p.getY(to)-p.getY(from)
     assert.ok(d>.012&&d<.016)
     worst=Math.max(worst,Math.hypot(p.getX(to)-p.getX(from),p.getZ(to)-p.getZ(from))/d)
     from=to
    }
    i++
   }
   assert.ok(worst<.46,'abrupt change at wrist '+id+' ('+worst+')')
  }
  for(const {g} of c.parts)g.dispose()
 }
})
