// Source frame numbers at 60 fps. All cuts also fall on web frames.
const stops=[
 [0,'滨海湾','06:54','sands','sunset'],
 [180,'林岚','07:12','merlion','lagoon'],
 [312,'新加坡国立大学','08:30','nus','lagoon'],
 [426,'南洋理工大学','09:52','ntu','street'],
 [546,'星耀樟宜','10:31','jewel','street'],
 [666,'哈米','11:13','street','street'],
 [792,'咖啡店','11:25','inside-kopi','street'],
 [948,'鱼尾狮公园','12:36','merlion','lagoon'],
 [1080,'罗敏申路','14:17','street','street'],
 [1224,'纸鸢 900R','14:34','robinson','sunset'],
 [1404,'兰影 V12','15:06','robinson','sunset'],
 [1548,'环球影城入口','16:16','uss','lagoon'],
 [1668,'米娅','17:57','sentosa','sunset'],
 [1800,'西乐索海滩','18:45','sentosa','sunset'],
 [1944,'滨海湾花园','19:24','gardens','blue'],
 [2094,'老巴刹','19:45','market','blue'],
 [2238,'沈渡','20:09','street','midnight'],
 [2370,'高层公寓','20:19','inside-botanic-63','midnight'],
 [2514,'金融区驾驶舱','21:08','robinson','lightning'],
 [2688,'赤道 2070','片尾','street','midnight']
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
 el('eyebrow').textContent='新加坡　/　'+time+'　·　'+String(idx+1).padStart(2,'0')+' / '+stops.length
 visit.href='../?look='+look+'#'+id
 visit.firstChild.textContent=id.startsWith('inside-')?'直接进屋 ':'走进街景 '
 if(list.scrollHeight>list.clientHeight){
  const top=active.offsetTop
  const bottom=top+active.offsetHeight-list.clientHeight
  if(list.scrollTop<bottom||list.scrollTop>top)list.scrollTop=Math.max(0,top-50)
 }
}
const sync=()=>update(Math.max(0,stops.findLastIndex(r=>r[0]<=video.currentTime*60+.01)))
async function play(){
 watch.hidden=true
 try{await video.play()}catch{video.controls=true}
}
for(const [index,[frame,title,time]] of stops.entries()){
 const btn=document.createElement('button')
 const thumb=new Image(),label=document.createElement('b'),at=document.createElement('time')
 thumb.src='frames/'+String(index+1).padStart(2,'0')+'.webp'
 thumb.alt=''
 at.textContent=time
 label.textContent=title
 btn.type='button'
 btn.append(thumb,label,at)
 btn.onclick=()=>{
  update(index)
  video.currentTime=(frame+.5)/60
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
