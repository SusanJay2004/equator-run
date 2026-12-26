import * as T from 'three'

type Row={size:number;corners:Uint32Array}
const rows=new Map<number,Row>()
const ready=new WeakMap<T.BufferGeometry,{full:number;reduced:number}>()

export function detailTable(bytes:Uint8Array){
 let i=4
 if(bytes[0]!==69||bytes[1]!==82||bytes[2]!==76||bytes[3]!==1)throw Error('Detail index version')
 const next=()=>{
  let v=0,shift=0
  while(i<bytes.length&&shift<28){
   const n=bytes[i++]
   v|=(n&127)<<shift
   if(n<128)return v
   shift+=7
  }
  throw Error('Truncated detail index')
 }
 while(i<bytes.length){
  const id=next(),size=next(),length=next()
  if(length%3||size%3||length>size||length>bytes.length-i)throw Error('Detail count')
  const corners=new Uint32Array(length)
  let last=0
  for(let j=0;j<length;j++){
   const d=next()
   last+=(d>>>1)^-(d&1)
   if(last<0||last>=size)throw Error('Invalid detail index')
   corners[j]=last
  }
  rows.set(id,{size,corners})
 }
}

// Keep one vertex stream with two index ranges. A switch is a draw-range
// change, never a geometry rebuild or a new buffer upload mid-drive.
export function showDetail(g:T.BufferGeometry,key:number,compact:boolean){
 let group=ready.get(g)
 if(!group){
  const row=rows.get(key),old=g.index!
  if(!row||row.size!==old.count)return old.count
  const data=old.array
  const merged=data instanceof Uint16Array?new Uint16Array(row.size+row.corners.length):new Uint32Array(row.size+row.corners.length)
  merged.set(data)
  for(let i=0;i<row.corners.length;i++)merged[row.size+i]=data[row.corners[i]]
  g.setIndex(new T.BufferAttribute(merged,1))
  group={full:row.size,reduced:row.corners.length}
  ready.set(g,group)
 }
 const count=compact?group.reduced:group.full
 g.setDrawRange(compact?group.full:0,count)
 return count
}

export function compactAt(g:T.BufferGeometry,density:number,threshold:number){
 const range=g.drawRange
 const previous=range.count===Infinity?1:range.start>0?1.1:.9
 return density<threshold*previous
}
export function drawLevel(g:T.BufferGeometry,key:number,density:number,threshold:number){
 return showDetail(g,key,compactAt(g,density,threshold))
}
