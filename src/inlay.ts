import {clamp,mod,RNG} from './math'

export const murals=[
 {name:'荷塘双锦',en:'LOTUS POND',n:3,price:380,rule:'点一片，顺时针转 90°。把鱼尾和水波接起来。',story:'阿嬷在门前养过两尾鱼。新家没有院子，外公就把那方池塘画进了墙里。'},
 {name:'燕渡南洋',en:'HOMEWARD',n:4,price:680,rule:'先后点两片，交换位置。试试从边框和船帆开始。',story:'每逢南风起，燕子就回廊下。蓝帆旁的空白，是一家人等船靠岸的地方。'},
 {name:'丹凤朝阳',en:'BIRD OF DAWN',n:5,price:1080,rule:'点两片换位。连点同一片两次，或按旋转键，让羽毛和花瓣归位。',story:'那只鸟的尾巴一直伸到花丛里。母亲总说，等最下面一块拼好，天就要亮了。'}
] as const
export type Mosaic={cells:number[];moves:number;helps:number;best:number;solved:number}
const count=(a:unknown)=>Number.isInteger(a)?clamp(a as number,0,999999):0
const correct=(a:number,i:number)=>a===4*i
function fresh(id:number){
 const r=new RNG(761891+id*576161)
 const n=murals[id].n**2
 const cells=Array.from({length:n},(_,i)=>i*4+(id===1?0:1+r.int(3)))
 if(id>0)for(let i=n-1;i>0;i--){
  // One cycle; no tile is already in place and a sequence of swaps is sufficient.
  const j=r.int(i)
  ;[cells[i],cells[j]]=[cells[j],cells[i]]
 }
 return cells
}
export function readCeramics(data?:unknown):Mosaic[]{
 return murals.map((m,i)=>{
  const q=Array.isArray(data)?data[i] as Partial<Mosaic>|undefined:undefined
  const n=m.n*m.n,c=q?.cells,best=count(q?.best)
  const used=new Set<number>()
  const valid=Array.isArray(c)&&c.length===n&&Array.from(c).every((v,j)=>{
   const k=v>>2
   if(!Number.isInteger(v)||v<0||v>=4*n||used.has(k)||i===0&&j!==k||i===1&&v%4)return false
   used.add(k)
   return true
  })
  const solved=best?Math.max(1,count(q?.solved)):0
  if(!valid||!solved&&c!.every(correct))return {cells:fresh(i),best,moves:0,helps:0,solved}
  return {cells:c!.slice(),moves:count(q?.moves),helps:count(q?.helps),best,solved}
 })
}
export const restored=(list:Mosaic[])=>list.filter(q=>q.solved).length
export class Inlay{
 cursor=0;chosen=-1;peek=false
 hint=-1;mate=-1
 from=-1;to=-1
 spin=0
 payout=0
 confirm=false
 history:number[][]=[]
 constructor(public panels:Mosaic[],public index:number){
  if(!murals[index]||!Number.isInteger(index))throw new RangeError('Invalid panel')
 }
 get m(){return murals[this.index]}
 get q(){return this.panels[this.index]}
 get cells(){return this.q.cells}
 get done(){return this.cells.every(correct)}
 get placed(){return this.cells.filter(correct).length}
 get suggested(){
  if(this.hint===-1)return ''
  if(this.mate===this.hint)return '转动亮起的花砖，直到拼缝合上。'
  return '依次点亮框里的两片，交换位置。'
 }
 reset(){
  this.history.length=0;this.confirm=false;this.payout=0
  this.q.moves=0;this.q.helps=0;this.q.cells=fresh(this.index)
  this.peek=false;this.clear()
 }
 private clear(){
  this.hint=this.mate=this.from=this.to=this.chosen=-1;this.spin=0;this.confirm=false
 }
 private remember(){
  this.history.push(this.cells.slice())
  if(this.history.length>50)this.history.shift()
 }
 private finish(){
  const q=this.q
  q.moves++
  if(!this.done)return
  this.payout=q.solved===0?this.m.price:0
  q.solved++
  const rated=q.moves+4*q.helps
  q.best=Math.min(q.best||Infinity,rated)
 }
 undo(){
  if(this.done||!this.history.length)return false
  this.peek=false;this.clear()
  this.q.cells=this.history.pop()!
  this.q.moves++
  return true
 }
 mark(){
  if(this.done)return
  this.clear();this.peek=false
  const a=this.cells.findIndex((v,i)=>!correct(v,i))
  this.hint=this.cursor=a
  this.mate=this.cells.findIndex(x=>(x>>2)===a)
  this.q.helps++
 }
 step(dx:number,dz:number){
  const n=this.m.n
  this.cursor=mod(this.cursor%n+dx,n)+mod(Math.floor(this.cursor/n)+dz,n)*n
 }
 rotate(dir=1){
  if(this.index===1||this.done||this.peek||this.confirm)return false
  const i=this.chosen<0?this.cursor:this.chosen
  this.remember();this.clear()
  this.cursor=this.to=this.from=i;this.spin=dir
  const old=this.cells[i]
  this.cells[i]=old-old%4+mod(old%4+dir,4)
  this.finish()
  return true
 }
 pick(i:number){
  if(this.done||this.peek||this.confirm||!Number.isInteger(i)||i<0||i>=this.cells.length)return false
  this.cursor=i;this.from=this.to=-1
  if(this.index===0)return this.rotate()
  if(this.chosen<0){this.chosen=i;return false}
  if(this.chosen===i){
   if(this.index===2)return this.rotate()
   this.chosen=-1;return false
  }
  const j=this.chosen
  this.remember();this.clear()
  this.from=j;this.to=i
  ;[this.cells[i],this.cells[j]]=[this.cells[j],this.cells[i]]
  this.finish()
  return true
 }
}
