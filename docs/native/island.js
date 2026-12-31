'use strict'
// Preview only. The Windows release is self-contained and does not load this site.
const $=sel=>document.querySelector(sel), media='docs/native/'
const node=(name,s)=>{const el=document.createElement(name);if(s)el.textContent=s;return el}
const number=n=>String(n).padStart(2,'0')
const covers=[
  ['cover','林岚站在雨后的罗敏申路','65%','73%'],
  ['rush','罗敏申路的橙色跑车','55%','61%'],
  ['quake','灯光倒映在牛车水的骑楼前','55%','56%'],
  ['wings','夜空里的鳐鱼灯阵','65%','49%']
]
const shots=[
  ['lan','林岚','Lin Lan','雨后的蓝黑色短发'],
  ['hami','哈米','Hami','橙色骑行服与耳机'],
  ['mia','米娅','Mia','高马尾和粉色耳坠'],
  ['shen','沈渡','Shen Du','银发和墨色外套'],
  ['wheel','驾驶席','Cockpit','在罗敏申路跟车'],
  ['rush','跑车','Robinson Road','跑车的前灯和车漆'],
  ['gate','苏丹回教堂','Kampong Gelam','从布索拉街望向金顶'],
  ['quake','牛车水','Chinatown','骑楼外成排的红灯笼'],
  ['tuition','南洋理工大学','The Hive','教学楼的露台'],
  ['beach','圣淘沙','Sentosa','缆车与圣淘沙海岸'],
  ['flowers','花铺','Florist','花铺店员和柜台上的兰花'],
  ['wings','滨海湾','Marina Bay','从对岸看无人机灯阵'],
  ['takeoff','海燕 P-48','Strait Patrol','固定翼飞越新加坡海峡'],
  ['taxi','夜班德士','Night Cab','蓝色出租车靠边接客'],
  ['keppel','风帆集市','Keppel','吉宝南岸的熟食摊'],
  ['swell','海峡','Singapore Strait','林岚在海面上侧身换气']
]
const viewer=$('#viewer'),screenBox=$('.screen'),original=$('#original'),film=original.href
let hero=0,frame=0,photo=false
const sgt=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Singapore',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
function clock(){ $('#sgt').textContent=sgt.format(new Date())+' SGT' }
clock();setInterval(clock,15000)
function cover(n){
  hero=(n+covers.length)%covers.length
  const [key,alt,x,small]=covers[hero]
  const img=$('.scene')
  img.alt=alt
  img.src=media+key+'.webp'
  img.style.setProperty('--wide',x)
  img.style.setProperty('--narrow',small)
  $('.frame-code').textContent=number(hero+1)+' / '+number(covers.length)
}
$('.reel .back').onclick=()=>cover(hero-1)
$('.reel .next').onclick=()=>cover(hero+1)
function watch(e){
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
  e.preventDefault()
  const v=node('video')
  const street=e.currentTarget.dataset.source
  v.controls=true;v.playsInline=true;v.src=e.currentTarget.href;v.poster=media+(street?'kerb.webp':'cover.webp')
  v.setAttribute('aria-label',street?'海湾舫道的四次换车，含街道声、英语喊话和中文字幕':'赤道 2070 实机短片，含音乐、街道和引擎声，无对白')
  v.onerror=()=>{$('#caption').textContent='暂时无法播放，请下载原片'}
  photo=false;original.href=street||film;original.textContent=street?'下载 1440p':'下载 1080p'
  $('#caption').textContent=street?'海湾舫道  ·  00:24':'实机短片  ·  01:20'
  screenBox.replaceChildren(v)
  $('.pagers').hidden=true
  viewer.showModal()
  v.play().catch(()=>{})
}
$('.watch').onclick=$('.street-film').onclick=watch
function show(n){
  photo=true
  frame=(n+shots.length)%shots.length
  const [key,name,,alt]=shots[frame]
  const pic=node('img')
  pic.src=media+key+'.webp'
  pic.alt=name+' · '+alt
  screenBox.replaceChildren(pic)
  $('#caption').textContent=pic.alt
  original.textContent='查看大图';original.href=pic.src
  $('.pagers').hidden=false
  $('.pagers span').textContent=number(frame+1)+' / '+number(shots.length)
  if(!viewer.open)viewer.showModal()
}
const gallery=$('.gallery')
for(const [i,[key,name,en,caption]] of shots.entries()){
  const btn=node('button'),img=node('img'),strong=node('strong')
  img.alt='';img.loading='lazy';img.decoding='async';img.src=media+key+'.webp'
  strong.append(node('small',en),name)
  btn.setAttribute('aria-label',name+' · '+caption+'，查看大图')
  btn.append(img,strong);btn.onclick=()=>show(i)
  btn.onfocus=btn.onpointerenter=()=>{$('#frameTitle').textContent=name+' · '+caption;$('#count').textContent=number(i+1)+' / '+number(shots.length)}
  gallery.append(btn)
}
const galleryUpdate=()=>{
  const n=Math.max(0,Math.min(shots.length-1,Math.round(gallery.scrollLeft/(gallery.children[1].offsetLeft-gallery.children[0].offsetLeft))))
  gallery.children[n].onfocus()
}
gallery.addEventListener('scroll',galleryUpdate,{passive:true})
galleryUpdate()
function stepGroup(direction){
  const span=gallery.children[1].offsetLeft-gallery.children[0].offsetLeft
  const distance=span*Math.max(1,Math.round(gallery.clientWidth/span))
  const limit=gallery.scrollWidth-gallery.clientWidth
  const target=direction===1&&gallery.scrollLeft>=limit-1?0:
    direction===-1&&gallery.scrollLeft<1?limit:gallery.scrollLeft+direction*distance
  gallery.scrollTo({left:target,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
$('.strip .next').onclick=()=>stepGroup(1)
$('.strip .back').onclick=()=>stepGroup(-1)
$('.tools .close').onclick=()=>viewer.close()
$('.pagers .back').onclick=()=>show(frame-1)
$('.pagers .next').onclick=()=>show(frame+1)
viewer.addEventListener('keydown',e=>{
  if(photo&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
    e.preventDefault();show(frame+(e.key==='ArrowRight'?1:-1))
  }
})
viewer.addEventListener('click',e=>{
  if(e.target===viewer&&(e.clientX<viewer.getBoundingClientRect().left||e.clientX>viewer.getBoundingClientRect().right||e.clientY<viewer.getBoundingClientRect().top||e.clientY>viewer.getBoundingClientRect().bottom))viewer.close()
})
viewer.addEventListener('close',()=>{
  const v=screenBox.querySelector('video')
  if(v){v.onerror=null;v.pause();v.removeAttribute('src');v.load()}
  screenBox.replaceChildren()
})

// Keep all stacked places (a station, a rooftop and a venue can coincide)
// addressable with keyboard search, even when markers overlap on the map.
const entries=$('#entries'),query=$('#search'),copy=$('#copy'),marks=$('.marks'),statusLine=$('#status')
const first=['robinson','merlion','petrel','keppel-walk','hill-police','jewel','brani-court','petrel-bay','tekong-base','tekong','sands','sentosa','uss','nus','ntu','chinatown','sultan']
const order=q=>{const i=first.indexOf(q[0]);return i<0?first.length:i}
const places=guide.list.slice().sort((a,b)=>order(a)-order(b))
let selected=places[0],tile=guide.tiles[0],shown=places
const normal=t=>t.normalize('NFKC').toLowerCase().trim().replace(/[\s·’'-]/g,'')
const inside=(p,t)=>p[4]>=t.left&&p[4]<t.right&&p[5]>=t.top&&p[5]<t.bottom
const countStr=()=>shown.length+' 个地点　·　标记对应游戏落点'
function position(q,fit=false){
  selected=q
  if(!inside(q,tile))tile=guide.tiles[0]
  for(const b of entries.children){
    const on=b.dataset.id===q[0]
    b.setAttribute('aria-pressed',String(on))
    if(fit&&on){
      const y=b.getBoundingClientRect().top-entries.getBoundingClientRect().top
      if(y<0||y+b.offsetHeight>entries.clientHeight)entries.scrollTop+=y-16
    }
  }
  $('.current h3').textContent=q[1]
  $('.current p').textContent=q[2]+' · '+q[6]
  copy.textContent=q[0]
  copy.setAttribute('aria-label','复制游戏检索词 '+q[0])
  const bg=$('.chart img')
  if(!bg.src.endsWith('roads-'+tile.id+'.webp'))bg.src=media+'roads-'+tile.id+'.webp'
  bg.alt=tile.id==='isle'?'新加坡全岛游戏地图':'新加坡市中心游戏地图'
  for(const t of guide.tiles)$('#'+t.id).setAttribute('aria-pressed',String(t===tile))
  marks.replaceChildren()
  for(const p of shown){
    if(!inside(p,tile))continue
    const x=(p[4]-tile.left)/(tile.right-tile.left)*100,y=(p[5]-tile.top)/(tile.bottom-tile.top)*100
    const b=node('button');b.tabIndex=-1;b.style.left=x+'%';b.style.top=y+'%'
    b.setAttribute('aria-label',p[1]);b.title=p[1]+' · '+p[0]
    if(q===p)b.className='active'+(y<26?' top':'')+(x<21?' left':x>79?' right':'')
    b.onclick=()=>position(p,true)
    marks.append(b)
  }
  statusLine.textContent=countStr()
}
function filter(){
  const word=normal(query.value)
  const match=p=>!word||p.slice(0,4).some(t=>normal(t).includes(word))
  shown=places.filter(match)
  if(word)shown.sort((a,b)=>Number(b.slice(0,3).some(t=>normal(t)===word))-Number(a.slice(0,3).some(t=>normal(t)===word)))
  entries.replaceChildren()
  entries.scrollTop=0
  for(const q of shown){
    const b=node('button'),name=node('span',q[1])
    b.dataset.id=q[0];name.append(node('small',q[2]))
    b.append(name,node('b',q[3]));b.onclick=()=>position(q)
    entries.append(b)
  }
  copy.disabled=!shown.length
  if(shown.length){position(shown[0]);return}
  entries.append(node('p','没搜到，试试「海燕」或 ntu'))
  marks.replaceChildren();$('.current h3').textContent='重新搜索'
  $('.current p').textContent='可输入中文、英文或检索词'
  statusLine.textContent='未找到匹配地点';copy.textContent='—'
}
query.addEventListener('input',filter)
query.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key==='ArrowDown')&&!e.isComposing&&shown.length){e.preventDefault();entries.firstElementChild.focus()}
})
entries.addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault()
    const other=e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling
    if(other){other.focus();other.click()}
  }
})
for(const t of guide.tiles)$('#'+t.id).onclick=()=>{
  const q=shown.find(p=>inside(p,t))
  if(!q){statusLine.textContent='这个地点在市区外，切换到全岛查看';return}
  tile=t;position(inside(selected,t)?selected:q,true)
}
copy.onclick=async()=>{
  const key=copy.textContent
  try{
    await navigator.clipboard.writeText(key)
    statusLine.textContent='已复制 '+key+'　·　游戏地图按 F，Ctrl+V 粘贴，再按两次 Enter'
  }catch{
    const r=document.createRange();r.selectNodeContents(copy)
    const s=window.getSelection();s.removeAllRanges();s.addRange(r)
    statusLine.textContent='已选中检索词 '+key+'，按 Ctrl+C 复制'
  }
}
filter()
const initialURL=new URL(location.href)
const place=initialURL.searchParams.get('place')
if(place&&places.some(p=>p[0]===place)){
  query.value=place
  filter()
  if(!location.hash)$('#map').scrollIntoView()
}
const preview=shots.findIndex(([key])=>key===initialURL.searchParams.get('frame'))
if(preview>=0)show(preview)
