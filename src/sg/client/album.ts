import {collectionPrint} from '../prints'
import {plates,ViewCard} from '../cards'
import {coordinates} from '../places'
import {escape,el,saveFile,toast} from './dom'
import {icon} from './icons'
import {button,drawer,precise,primary,slim} from './ui'
import type {Session} from './main'
const serial=(n:number)=>('0'+(n+1)).slice(-2)
const print=(s:string,t:ViewCard)=>s?'<img src="'+escape(s)+'" alt="'+escape(t.name)+'" draggable="false">':''
const archive=(a:Session,j:number)=>!!((a.book.run.vintage||0)&1<<j)
const cardLabel=(a:Session,t:ViewCard)=>archive(a,t.index)?'旧城留影':t.name
const num=(t:ViewCard)=>t.index
export class Album{
 selected=-1
 constructor(readonly a:Session){}
 get current(){return plates[this.selected]}
 open(){
  this.selected=-1
  this.list()
 }
 list(){
  const a=this.a,p=a.db
  const n=p.pictures.filter(Boolean).length
  const tiles=plates.map(t=>{
   const stored=p.pictures[t.index]
   return '<button class="paper-frame'+(stored?' saved':'')+'" data-cmd="print|see|'+t.index+'">'+
    '<span class="matte">'+(stored?print(stored,t):icon('camera'))+'<i>'+serial(num(t))+'</i></span>'+
    '<span class="print-id"><strong>'+cardLabel(a,t)+'</strong><small>'+escape(archive(a,t.index)?'赤道夜航':t.place.title)+'</small></span>'+
    (stored?icon('check'):'')+'</button>'
  }).join('')
  drawer('明信片','SINGAPORE   /   PHOTO JOURNAL',
   '<div class="contact-sheet">'+tiles+'</div>',
   '<div><b class="count-print">'+n+' <small>/ '+plates.length+'</small></b></div><div class="print-links">'+button('print|export','导出 PNG','camera')+primary('door|gallery','莲花影廊','walk')+'</div>',
   '<p class="print-instruction">选一张明信片前往取景点。按 P 打开相机，T 对准地标，按空格保存照片。</p>',
   'prints')
 }
 show(index:number){
  const t=plates[index]
  if(!t)return
  const a=this.a,s=a.db.pictures[index],legacy=archive(a,t.index)
  this.selected=index
  const pic=print(s,t)
  const tile='<section class="print-detail"><figure class="print-area">'+
   (pic||'<div class="empty-slide">'+icon('camera')+'<b>'+t.name+'</b><small>等待拍摄</small></div>')+
   '</figure><div class="opposite print-place"><div><strong>'+escape(cardLabel(a,t))+'</strong>'+
   '<small>'+escape(legacy?'赤道夜航 · 珍藏版':t.place.en)+'</small></div>'+
   '<span>'+(legacy?'ARCHIVE':coordinates(t.place))+'</span></div></section>'
  const note=legacy?'这张照片来自旧版存档。重新拍摄会更新本页，原图仍在旧存档中。新取景点位于'+t.place.title+'。':
   pic?'这里保存了相册预览。拍摄时的原尺寸 PNG 在浏览器的下载目录里。':'前往'+t.place.title+'取景，按 P 打开相机。'
  drawer('明信片','PHOTO JOURNAL    /    '+serial(index)+' OF 16',tile+'<p class="print-instruction">'+note+'</p>',
   button('print|all','全部','book')+'<div class="row print-jump">'+slim('print|route','导航','compass')+primary('print|go','前往','spot')+'</div>',
   '<div class="opposite paged-print">'+precise('print|prev','上一张','back')+'<span>'+escape(t.place.title)+'</span>'+precise('print|next','下一张','forward')+'</div>','prints one-print')
 }
 private printing=false
 private async export(){
  if(this.printing)return
  this.printing=true
  try{
   const image=await collectionPrint(this.a.db.pictures,this.a.book.run.vintage||0)
   if(image)saveFile(image,'SG2070-Lotus-'+Date.now()+'.png')
   else toast('无法生成图片')
  }catch{toast('导出失败，请重新打开相册。')}
  finally{this.printing=false}
 }
 command(op:string,j?:string){
  if(op==='export'){void this.export();return}
  if(op==='see')this.show(Number(j))
  if(op==='prev')this.show((this.selected+plates.length-1)%plates.length)
  if(op==='next')this.show((this.selected+1)%plates.length)
  if(op==='all')this.back()
  if(this.current&&(op==='go'||op==='route'))void this.a.go(this.current.place,op==='route')
 }
 back(){
  if(this.selected<0)return false
  const j=this.selected
  this.open()
  const item=el('panel').querySelector<HTMLButtonElement>('[data-cmd="print|see|'+j+'"]')
  item?.focus({preventScroll:true});item?.scrollIntoView({block:'nearest'})
  return true
 }
}
