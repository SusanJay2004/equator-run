import type {Session} from './main'
import {drawer,entry,money,primary,slim,sub} from './ui'
import {escape,el} from './dom'
import {finales,names,story} from '../life/story'
const two=(n:number)=>String(n).padStart(2,'0')
export const storyScreen=(a:Session)=>{
 const c=a.career,db=a.db
 const back=slim('close','返回')
 if(c.page==='choice'){
  drawer('磁带交给谁','08   /   ON THE AIR',
   '<p class="synopsis">播音台的红灯在闪。米娅留给你的麦克风还开着，沈渡的人已经到了。</p>'+
   entry('ending|0','globe','推起直播推子','把合约的原声交给听众')+entry('ending|1','book','收起母带','接受沈渡的报价，留下副本'),slim('leave-story','返回自由漫游'))
  el('panel').querySelector<HTMLButtonElement>('.entry')?.focus()
  return
 }
 if(c.page==='retry'){
  drawer(c.reason,'RESTART   /   '+c.chapter.title,
   '<p class="synopsis">'+escape(c.chapter.summary)+'</p>'+
   sub('从上个检查点出发')+'<p>'+escape(c.chapter.stages[c.prepare().stage].title)+'</p>'+
   (c.budget?'<p>这段路限时 '+c.budget+' 秒，从计时线重新开始。</p>':''),
   slim('leave-story','自由漫游')+primary('drive-story','重新就位','play'))
  return
 }
 if(c.page==='end'){
  const ending=finales[db.ending]
  drawer(ending.name,'EQUATOR RADIO   /   END '+two(db.ending+1),
   '<p class="synopsis">'+escape(ending.detail)+'</p>'+sub(names[ending.voice[0]])+'<p class="quote">'+escape(ending.voice[1])+'</p>'+
   sub('故事完成','+'+money(ending.reward+story[7].pay)),slim('home','主菜单','home')+primary('leave-story','自由漫游','play'))
  return
 }
 const part=c.chapter??story[0]
 const s=c.chapter?db.stage:0
 const resume=c.playing?'重新就位':db.chapter>=story.length?'重播故事':db.chapter||db.stage?'继续故事':'开始故事'
 drawer(part.name,'EQUATOR RADIO   /   '+two((c.chapter?db.chapter:0)+1)+'    '+part.title,
  '<p class="synopsis">'+escape(part.summary)+'</p>'+
  sub('当前目标',two(s+1)+' / '+two(part.stages.length))+
  '<p class="next-episode">'+escape(part.stages[s].title)+'</p>'+
  (c.playing?entry('resume','play','返回当前路段',c.time):'')+
  sub('章节','08')+
  story.map((q,j)=>'<div class="episode opposite '+(j===db.chapter?'now':'')+'"><b>'+two(j+1)+'</b><span>'+q.name+'</span><small>'+
   (j<db.chapter?'已完成':j===db.chapter?'进行中':money(q.pay))+'</small></div>').join('')+
  (db.ending>=0?'<p>上次结局 · '+escape(finales[db.ending]?.name||'')+'</p>':''),
  (c.playing?slim('leave-story','自由漫游'):back)+primary('drive-story',resume,'play'))
}
