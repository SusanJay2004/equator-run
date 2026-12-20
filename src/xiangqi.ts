// Squares run from the black corner (0) to the opposite red corner (89).
// A signed piece belongs to red (+1) or black (-1). The general is never
// captured; running out of legal moves loses the game even out of check.
export type Side=1|-1
export const red:Side=1,black:Side=-1
export const General=1,Guard=2,Elephant=3,Horse=4,Chariot=5,Cannon=6,Soldier=7
export const symbol=['','帅','仕','相','马','车','炮','兵','','将','士','象','马','车','炮','卒']
export const glyph=(piece:number)=>symbol[piece>0?piece:8-piece]
export const sideName=(s:Side)=>s===red?'红方':'黑方'
export const other=(s:Side):Side=>s===red?black:red
export type Position=Int8Array
export const file=(sq:number)=>sq%9
export const row=(sq:number)=>Math.floor(sq/9)
export const square=(x:number,y:number)=>x+9*y
export const moveId=(from:number,to:number)=>90*from+to
export const fromSquare=(move:number)=>Math.floor(move/90)
export const toSquare=(move:number)=>move%90
const onBoard=(x:number,y:number)=>x>=0&&y>=0&&x<9&&y<10
const palace=(s:Side,x:number,y:number)=>x>=3&&x<=5&&y>=(s===red?7:0)&&y<=(s===red?9:2)
const home=(s:Side,y:number)=>s===red?y>4:y<=4
const dx=[1,-1,0,0,1,1,-1,-1]
const dy=[0,0,-1,1,1,-1,1,-1]
const hx=[2,2,1,-1,-2,-2,1,-1]
const hy=[1,-1,2,2,1,-1,-2,-2]
const ray=Array.from({length:90},(_,i)=>[0,1,2,3].map(d=>{
 const targets:number[]=[]
 let x=file(i),y=row(i)
 while(onBoard(x+=dx[d],y+=dy[d]))targets.push(square(x,y))
 return targets
}))

export function initialBoard(){
 const b=new Int8Array(90),back=[5,4,3,2,1,2,3,4,5]
 for(let x=0;x<9;x++){
  b[x]=-back[x];b[x+81]=back[x]
  if(x===1||x===7){b[x+18]=-Cannon;b[x+63]=Cannon}
  if(x%2===0){b[x+27]=-Soldier;b[x+54]=Soldier}
 }
 return b
}

export function position(pieces:readonly number[][]){
 const b=new Int8Array(90)
 for(const [x,y,p] of pieces){
  if(!onBoard(x,y)||b[square(x,y)]||Math.abs(p)>Soldier||!p)throw Error('重复或越界的棋子')
  b[square(x,y)]=p
 }
 if(!b.includes(General)||!b.includes(-General))throw Error('局面缺少将帅')
 return b
}

export function threatened(b:Position,s:Side,where=b.indexOf(s*General)){
 if(where<0)return true
 const x=file(where),y=row(where)
 // Rays include a flying general and a cannon behind just one screen.
 for(let d=0;d<4;d++){
  const path=ray[where][d]
  let screen=false
  for(let j=0;j<path.length;j++){
   const p=b[path[j]]*s
   if(!p)continue
   if(screen){if(p===-Cannon)return true;break}
   if(p===-Chariot||p===-General&&d>1)return true
   if(!j&&p===-Soldier&&(d<2||dy[d]===-s))return true
   screen=true
  }
 }
 for(let i=0;i<8;i++){
  const px=x+hx[i],py=y+hy[i]
  if(!onBoard(px,py)||b[square(px,py)]!==-Horse*s)continue
  if(!b[square(px-Math.trunc(hx[i]/2),py-Math.trunc(hy[i]/2))])return true
 }
 // Neither advisors nor elephants can enter the opposing palace.
 return false
}
export function applyMove(b:Position,m:number){
 const i=fromSquare(m),q=toSquare(m),p=b[q]
 b[q]=b[i];b[i]=0
 return p
}
export function undoMove(b:Position,m:number,capture:number){
 const i=fromSquare(m),q=toSquare(m)
 b[i]=b[q];b[q]=capture
}

export function legalMoves(b:Position,s:Side,onlyCaptures=false,source=-1){
 const out:number[]=[],king=b.indexOf(s*General)
 if(king<0)return out
 let i=0
 function put(q:number){
  const p=b[q],a=b[i]
  if(p*s>0||p===-s*General||onlyCaptures&&!p)return
  b[q]=a;b[i]=0
  if(!threatened(b,s,i===king?q:king))out.push(moveId(i,q))
  b[i]=a;b[q]=p
 }
 const last=source===-1?89:source
 for(i=Math.max(source,0);i<=last;i++){
  const p=b[i]*s
  if(p<=0)continue
  const x=file(i),y=row(i)
  if(p===Chariot||p===Cannon){
   for(const path of ray[i]){
    let screen=false
    for(let j=0;j<path.length;j++){
     const q=path[j]
     if(!b[q]){
      if(!screen&&!onlyCaptures)put(q)
     }else if(!screen&&p===Cannon)screen=true
     else{put(q);break}
    }
   }
  }else if(p===Soldier){
   if(onBoard(x,y-s))put(i-9*s)
   if(!home(s,y)){
    if(x>0)put(i-1)
    if(x<8)put(i+1)
   }
  }else if(p===Horse){
   for(let j=0;j<8;j++){
    const tx=x+hx[j],ty=y+hy[j]
    if(onBoard(tx,ty)&&!b[square(x+Math.trunc(hx[j]/2),y+Math.trunc(hy[j]/2))])put(square(tx,ty))
   }
  }else if(p===Elephant){
   for(let j=4;j<8;j++){
    const tx=x+2*dx[j],ty=y+2*dy[j]
    if(onBoard(tx,ty)&&home(s,ty)&&!b[square(x+dx[j],y+dy[j])])put(square(tx,ty))
   }
  }else{
   const first=p===General?0:4
   for(let j=first;j<first+4;j++){
    const tx=x+dx[j],ty=y+dy[j]
    if(palace(s,tx,ty))put(square(tx,ty))
   }
  }
 }
 return out
}

// Traditional descriptive notation. Files are counted from the moving
// player's right. Front/back distinguish identical pieces on the same file.
const redCount='零一二三四五六七八九'
const blackCount='０１２３４５６７８９'
export function notation(b:Position,m:number){
 const i=fromSquare(m),q=toSquare(m),p=b[i]
 if(!p)return ''
 const s=p>0?red:black
 const x=file(i),y=row(i),x2=file(q),y2=row(q)
 const digit=s===red?redCount:blackCount
 const col=(x:number)=>digit[s===red?9-x:x+1]
 const stack=[]
 for(let r=0;r<10;r++)if(b[square(x,r)]===p)stack.push(r)
 if(s===black)stack.reverse()
 const rank=stack.indexOf(y)
 const names=stack.length===3?'前中后':stack.length>3?'前二三四五':'前后'
 const name=stack.length>1?names[rank]+glyph(p):glyph(p)+col(x)
 return name+(y===y2?'平':(y-y2)*s>0?'进':'退')+(x===x2?digit[Math.abs(y-y2)]:col(x2))
}

export const signature=(b:Position,s:Side)=>String.fromCharCode(s,...b)
export type Ending='mate'|'stalemate'|'perpetual'|'draw'|'long'|'bare'
export type Verdict={kind:Ending,winner:number}
export type Turn={id:number,take:number,word:string,check:boolean,key:string,quiet:number}

// Repetition and the move limit use the rules of these neighbourhood tables.
// Perpetual checking loses; other threefold positions are drawn. Evaluate
// checkmate before a clocked draw. Rewind discards all dependent state.
export class Match{
 b:Position
 side:Side
 history:Turn[]=[]
 key:string
 legal:number[]
 check=false
 result?:Verdict
 constructor(start:Position=initialBoard(),s:Side=red){
  this.b=start.slice()
  this.side=s
  this.key=signature(this.b,s)
  this.check=threatened(this.b,s)
  this.legal=legalMoves(this.b,s)
  this.result=this.status()
 }
 get last(){return this.history[this.history.length-1]}
 get moves(){return this.history.map(x=>x.id)}
 play(m:number){
  if(this.result||!this.legal.includes(m))return false
  const word=notation(this.b,m)
  const take=applyMove(this.b,m)
  this.side=other(this.side)
  this.legal=legalMoves(this.b,this.side)
  this.check=threatened(this.b,this.side)
  const quiet=take?0:(this.last?.quiet??0)+1
  this.history.push({id:m,take,word,check:this.check,key:signature(this.b,this.side),quiet})
  this.result=this.status()
  return true
 }
 undo(){
  const h=this.history.pop()
  if(!h)return false
  undoMove(this.b,h.id,h.take)
  this.side=other(this.side)
  this.legal=legalMoves(this.b,this.side)
  this.check=threatened(this.b,this.side)
  this.result=this.status()
  return true
 }
 private status():Verdict|undefined{
  if(!this.legal.length)return {winner:-this.side,kind:this.check?'mate':'stalemate'}
  if(!this.b.some(p=>Math.abs(p)>Elephant))return {winner:0,kind:'bare'}
  const a=this.history,k=a.length,h=this.last
  if(!h)return
  if(h.quiet>=120||k>=512)return {kind:'long',winner:0}
  if(h.quiet<8)return
  let hits=1
  for(let i=k-2;i>=k-h.quiet;i-=2){
   if((i===0?this.key:a[i-1].key)!==h.key)continue
   if(++hits<3)continue
   let one=true,two=true
   for(let j=i;j<k;j+=2){one=one&&a[j].check;two=two&&a[j+1].check}
   if(one!==two)return {kind:'perpetual',winner:one?-this.side:this.side}
   return {kind:'draw',winner:0}
  }
 }
}
