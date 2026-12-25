// Source frame numbers of the cuts in the 24 fps silent reel.
const stops=[
 [0,'滨海湾','06:54','sands','sunset'],
 [78,'新加坡国立大学','08:30','nus','lagoon'],
 [126,'南洋理工大学','09:52','ntu','street'],
 [176,'星耀樟宜','11:24','jewel','street'],
 [231,'鱼尾狮公园','12:36','merlion','lagoon'],
 [291,'罗敏申路','14:17','street','street'],
 [374,'兰影 V12','15:06','robinson','sunset'],
 [432,'环球影城入口','16:16','uss','lagoon'],
 [486,'西乐索海滩','18:45','sentosa','sunset'],
 [551,'滨海湾花园','19:24','gardens','blue'],
 [609,'老巴刹','19:45','market','blue'],
 [660,'金融区驾驶舱','20:08','robinson','lightning'],
 [725,'赤道 2070','片尾','street','midnight']
]
const el=id=>document.getElementById(id)
const video=document.querySelector('video'),list=el('list'),visit=el('visit'),watch=el('watch')
let current=-1
function update(idx){
 if(current===idx)return
 const [,name,time,id,look]=stops[idx]
 const active=list.children[idx]
 list.children[current]?.removeAttribute('aria-current')
 current=idx
 active.setAttribute('aria-current','true')
 document.querySelector('h1').textContent=name
 el('eyebrow').textContent='新加坡　/　'+time+'　·　'+String(idx+1).padStart(2,'0')+' / 13'
 visit.href='../?look='+look+'#'+id
 if(list.scrollHeight>list.clientHeight){
  const top=active.offsetTop
  const bottom=top+active.offsetHeight-list.clientHeight
  if(list.scrollTop<bottom||list.scrollTop>top)list.scrollTop=Math.max(0,top-50)
 }
}
const sync=()=>update(Math.max(0,stops.findLastIndex(r=>r[0]<=video.currentTime*24+.01)))
async function play(){
 watch.hidden=true
 try{await video.play()}catch{video.controls=true}
}
for(const [index,[frame,title,time,id]] of stops.entries()){
 const btn=document.createElement('button')
 const thumb=new Image(),label=document.createElement('b'),at=document.createElement('time')
 thumb.src='../gallery/views/'+id+'.webp'
 thumb.alt=''
 at.textContent=time
 label.textContent=title
 btn.type='button'
 btn.append(thumb,label,at)
 btn.onclick=()=>{
  update(index)
  video.currentTime=(frame+.1)/24
  const rect=video.getBoundingClientRect()
  if(rect.top<0||rect.bottom>innerHeight)video.scrollIntoView({block:'start'})
  play()
 }
 list.append(btn)
}
el('chapters').hidden=false
watch.hidden=false
watch.onclick=play
video.addEventListener('play',()=>{watch.hidden=true;sync()})
video.addEventListener('timeupdate',sync)
video.addEventListener('seeked',sync)
video.addEventListener('ended',()=>{watch.hidden=false})
video.addEventListener('error',()=>{watch.hidden=true;el('eyebrow').textContent='请下载原片或直接试玩'})
