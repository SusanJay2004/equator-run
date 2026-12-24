export const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
export function visible(id:string,on:boolean){
 const n=el(id)
 if(n.hidden===on)n.hidden=!on
}
export function ink(id:string,words:string){
 const n=el(id)
 if(n.textContent!==words)n.textContent=words
}
export function fill(id:string,value:string){el(id).innerHTML=value}
export function escape(s:unknown){
 return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
}
let notification=0
export function toast(line:string,ms=2500){
 clearTimeout(notification)
 ink('pop',line);visible('pop',true)
 notification=window.setTimeout(()=>visible('pop',false),ms)
}
export const soon=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve))
export async function painted(){await soon();await soon()}
export function fault(e:unknown,context=''){
 const message=e instanceof Error?e.message:String(e)
 console.error(context,e)
 el('fault').querySelector('p')!.textContent=context+' '+message
 visible('fault',true);visible('loading',false)
}
export function busy(label:string,sub='正在准备街景'){
 ink('where',label);ink('travel-phase',sub);visible('loading',!!label)
}
export function progress(percent:number,label:string){
 ink('phase',label)
 ink('amt',Math.round(percent)+'%')
 el('status').style.setProperty('--percent',percent+'%')
 if(!el('loading').hidden)ink('travel-phase',label+'  '+Math.round(percent)+'%')
}
export async function fullscreen(){
 try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
 }catch{toast('浏览器未允许全屏，可以尝试横屏或 F11')}
}
export function saveFile(blob:Blob,name:string){
 const a=document.createElement('a')
 const url=URL.createObjectURL(blob)
 a.href=url;a.download=name
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),12000)
}
