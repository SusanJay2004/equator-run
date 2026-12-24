import {el,escape as protect,fill,visible} from './dom'
import {icon} from './icons'
export const off=(disabled?:boolean)=>disabled?' disabled':''
export const link=(url:string,title:string)=>'<a href="'+protect(url)+'" target="_blank" rel="noopener noreferrer">'+protect(title)+'</a>'
export const button=(cmd:string,text:string,sign='',c='weak',disable=false)=>'<button class="'+c+'" data-cmd="'+protect(cmd)+'"'+off(disable)+'>'+(sign?icon(sign):'')+protect(text)+'</button>'
export const precise=(cmd:string,label:string,name:string,c='exit')=>'<button class="'+c+'" data-cmd="'+protect(cmd)+'" aria-label="'+protect(label)+'" title="'+protect(label)+'">'+icon(name)+'</button>'
export const primary=(cmd:string,text:string,name='',disabled=false)=>button(cmd,text,name,'action-btn',disabled)
export const slim=(cmd:string,text:string,name='')=>button(cmd,text,name,'text-btn')
export function choice(prefix:string,entries:readonly (readonly [string|number,string])[],now:string|number,style=''){
 return '<div class="chips '+style+'">'+entries.map(([value,label])=>button(prefix+'|'+value,label,'',value===now?'marked':'')).join('')+'</div>'
}
export const segmented=(prefix:string,titles:readonly string[],now:number)=>choice(prefix,titles.map((l,j)=>[j,l]),now,'seg')
export const slide=(id:string,label:string,n:number,lo:number,hi:number,step:number,txt:string)=>
 '<label class="sweep"><span class="opposite"><span>'+protect(label)+'</span><b id="value-'+id+'">'+protect(txt)+'</b></span><input id="set-'+id+'" type="range" min="'+lo+'" max="'+hi+'" step="'+step+'" value="'+n+'" aria-label="'+protect(label)+'"></label>'
export function slideAction(id:string,fn:(value:number)=>string,finish?:()=>void){
 const field=el<HTMLInputElement>('set-'+id)
 field.oninput=()=>{el('value-'+id).textContent=fn(field.valueAsNumber)}
 field.onchange=()=>finish?.()
}
export const setFlag=(id:string,label:string,state:boolean,disabled=false)=>'<button class="flag opposite" data-cmd="flag|'+id+'" aria-pressed="'+state+'"'+off(disabled)+'><span>'+protect(label)+'</span><i></i></button>'
export function drawer(title:string,label:string,body:string,footer='',heading='',style=''){
 fill('panel','<article class="drawer '+style+'"><header class="opposite"><div><small class="overline">'+protect(label)+'</small><h2>'+protect(title)+'</h2></div>'+precise('close','返回','close')+'</header>'+heading+
  '<div class="sheet" id="sheet" data-wheel>'+body+'</div>'+(footer?'<footer class="opposite">'+footer+'</footer>':'')+'</article>')
}
export function entry(cmd:string,sign:string,title:string,text='',key='',selected=false){
 return '<button class="entry'+(selected?' current':'')+'" data-cmd="'+protect(cmd)+'">'+icon(sign)+'<span><b>'+protect(title)+'</b>'+(text?'<small>'+protect(text)+'</small>':'')+'</span>'+(key?'<kbd>'+protect(key)+'</kbd>':icon('chevrons'))+'</button>'
}
export const sub=(name:string,extra='')=>'<h4 class="minor opposite">'+protect(name)+(extra?'<span>'+protect(extra)+'</span>':'')+'</h4>'
export const money=(n:number)=>'$'+Math.round(n).toLocaleString('en-US')
export const percent=(v:number)=>Math.round(v*100)+'%'
export function fold(question:string,subtitle:string,accept:string,cmd:string,destructive=false){
 fill('dialog','<article><h3>'+protect(question)+'</h3><p>'+protect(subtitle)+'</p><footer class="row">'+button('dismiss','取消')+
  button(cmd,accept,'',destructive?'warning':'action-btn')+'</footer></article>')
 visible('dialog',true)
 el('dialog').querySelector('button')?.focus()
}
