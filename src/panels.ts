import {amberAd,directory} from './amberMenu'
import {destinations as amStops} from './amberVisit'
import {quayAd,quayHash,quayMenu} from './quayMenu'
import {fireAd,fireMenu} from './fireMenu'
import {lanePoint} from './eastLots'
import type {WakeLine} from './raceTrace'
import {courseNames} from './regatta'
import {eastVisits} from './eastTravel'
import {eastPrint,eastAd,heatMeters} from './eastPrint'
import {clubAd,waterDesk} from './wakeDesk'
import {travelGuide,travelPoster} from './isleUI'
import {clubMenu,clubPoster,finishMenu} from './clubUI'
import {icon,Icon,key,logo} from './icons'
import {el,html,show,cash,portrait} from './hud'
import {abs,at,clamp,clock,dist,fmtTime,max,meters,min,pad,round} from './math'
import {Game,JobId,Panel,PointOfInterest,upgrade} from './game'
import {Navigator} from './map'
import {stamps} from './quay'
import {direction,nearStation,goesFrom,railNames,railOrder,serviceFor,destination,incoming} from './rail'
import {cast,chapters,tapes,tapeLines,challenges,activities,finales} from './content'
import {bikeModel,cars,paint,modelsForSale} from './vehicles'
import {decodeFinish,updateFinish,finishes,liveries,alloys,pinstripe} from './finish'
import {locations} from './workshop'
import {districtNames,stations,World} from './world'
import {Preferences} from './save'
import {allowedBand} from './nightSet'
import {stationsFM} from './audio'
import {glideRoutes} from './glide'
import {views} from './postcards'
import {sites} from './habitats'
import {boardName,regulars} from './teaHouse'
import {nightFiles,prizeNames} from './chase'
import {counts,nextSite} from './fieldwork'
import {courts} from './hoops'
import {stalls,Shift,shiftLength,orderTarget} from './food'
import {collection} from './wardrobe'
import {fares} from './fares'
import {cabList,receiptHTML} from './cabUI'
import {roofCards,rooftopRoutes} from './roofs'
import {finale,approach,getaway} from './undertow'
import {roofPar} from './rooftopRun'
import {mixerPanel} from './fieldDeck'
import {albumArt,frequency,hasMaster} from './midnight'

export type Tab='atlas'|'jobs'|'collection'|'options'|'guide'|'network'
const tabs:[Tab,string,Icon][]=[['atlas','城市地图','map'],['jobs','任务电台','radio'],['collection','夜航档案','trophy'],['options','设置','settings'],['guide','操作指南','book'],['network','联机','wave']]
export function button(action:string,label:string,symbol?:Icon,kind='secondary',disabled=false,title=''){
 return '<button type="button" class="'+kind+'" data-action="'+action+'" '+(disabled?'disabled ':'')+(title?'aria-label="'+title+'" title="'+title+'"':'')+'>'+(symbol?icon(symbol):'')+label+'</button>'
}
export const roundBtn=(action:string,symbol:Icon,title:string)=>button(action,'',symbol,'iconbtn',false,title)
const chip=(t:string)=>'<span class="tag">'+t+'</span>'
const section=(t:string,en='')=>'<header class="sectionTitle"><h2>'+t+'</h2><small>'+en+'</small></header>'
const dish=(i:number)=>'<div class="dish" style="background-position:'+i%3*50+'% '+Math.floor(i/3)*100+'%"></div>'
function setting(id:string,name:string,value:number,list:string[],enabled=(i:number)=>true){
 return '<label class="setting"><span>'+name+'</span><select data-setting="'+id+'">'+list.map((a,i)=>enabled(i)?'<option value="'+i+'" '+(i===value?'selected':'')+'>'+a+'</option>':'').join('')+'</select></label>'
}
function check(id:string,name:string,active:boolean){
 return '<label class="setting"><span>'+name+'</span><input type="checkbox" data-setting="'+id+'" '+(active?'checked':'')+'><b class="switch"></b></label>'
}
function range(id:string,name:string,value:number){
 return '<label class="setting"><span>'+name+'</span><input type="range" data-setting="'+id+'" value="'+round(value*100)+'" min="0" max="100"></label>'
}
export const howTo:[string,string[][]][]=[
 ['如切与加东',[['Tab','东岸手册 · 直达各站或点图钉导航'],['E','夜市点单、帮厨，入口处能看食单'],['1 / 2 / 3','火候进绿区时按对应的灶台'],['Space','暂停或继续帮厨']]],
 ['丽华戏院',[['E','到门口选片，1 / 2 / 3 开拍'],['A D','左右跟随彩色标记，也可以直接点标记'],['Space','开拍 · 到点做动作，长镜头按住'],['W S','推进或稍稍放慢'],['J K L','天台双人 · 第二位切镜头'],['V / P','切机位 / 拍照'],['R / F','重拍 / 回到戏院'],['← →','回看时跳镜头，空格暂停，H 隐藏界面']]],
 ['东岸车房 · 海风车社',[['E','边车摄影中切换接管与领航'],['V','边车四种机位，取景时切换滤镜'],['H / 空格','取景时辅助对准 / 按下快门'],['R / 回车','取景后重拍 / 留底'],['W A D','踩踏 · 骑行时左右变线'],['Shift','冲刺，跟车可恢复体力'],['F','停靠或离开比赛']]],
 ['珍珠戏台 · 棋亭',[['WASD','操龙追珠，也可直接拖动龙头'],['Space','开场 · 单人击拍'],['J / K','双人合作，第二位敲鼓 / 击钹'],['← →','棋亭选穴，回车播种'],['H / Z','棋亭提示 / 悔棋'],['L / V','看规则 / 切换播种速度']]],
 ['邻里运动会',[['J K L','羽球高远、吊球和扣杀'],['WASD','羽球瞄准，Q 切换跑位'],['1 2 3','球场双人 · 第二位击球，方向键瞄准'],['T','羽球回看刚才一分'],['Space','泳道就位 · 发令后起跳 · 触壁前蹬壁'],['J K','游泳左右交替划水，L 切换冲刺'],['V / F','切换镜头 / 离场']]],
 ['星沙岛',[['Tab','进入星沙，打开旅行手册'],['E','靠近车站搭缆车 · 在红邮筒盖章'],['V','缆车车外、靠窗与远景'],['W','乘缆车时长按快放'],['E / R','缆车上直达下一站 / 返回上车站'],['WASD','从沙滩走进海里，游到浮标再回来']]],
 ['南湾环楼',[['Tab','进入「环楼」，选计时赛、泊车课或天台车聚'],['E','打开活动表 · 电梯 · 摊位 · 换舞步'],['W S','前进或倒车。坡道按住 W，辅助转向带你上下楼'],['A D','手动转向'],['Space','刹停，整车在框内保持 0.83 秒'],['E','训练中切换辅助并重新发车'],['V','泊车跟随、上方视角和驾驶席'],['R','再练一次 · 漫游时回本层主通道']]],
 ['潮汐行动',[['Tab','进入「邮轮」页，选「潮汐行动」'],['1 / 2','选择潜入和撤离路线'],['E','互动 / 跳过过场 / 复位后继续'],['T / U','甲板图 / 自动领航'],['方向键','踩舞步，踩中八步延长护盾'],['X','蹲下穿过红外线，E 校准声纹'],['J / Q','长按连射 / 切换目标'],['K','预警变红时反弹或释放诱饵'],['F','发动快艇 / 直升机'],['U','副驾驶接管转向，按 W 前进'],['R','回到检查点，计时加 4 秒'],['N','通关后可收听 TIDE 100.1']]],
 ['行动 · 手柄',[['方向键','选择路线、踩舞步'],['A','确认选择、跳跃或升高'],['X / B','互动、校音 / 登乘'],['右摇杆','环视，按下切换潜行或下降'],['RT','按住射击 / 油门'],['RB','步行领航 / 反弹 / 诱饵'],['十字键上','战斗中切换目标 / 驾驶中接管转向'],['十字键下','回到检查点'],['LB / Y','切换视角 / 奔跑或加速']]],
 ['屋脊电台',[['Tab','选择「屋脊」，逛甘榜格南或参加挑战'],['V','步行时按两次进入第一人称'],['Y','锁定鼠标环视，再按释放'],['E','上下爬梯 / 抓住滑索'],['W','向前跑，开启辅助会沿标记转弯'],['Shift','冲刺，跨越宽巷'],['Space','跳过风箱，踩橙色跳板跨巷'],['X','滑铲穿过横梁'],['R','回到最近的检查点，计时加 2.8 秒']]],
 ['夜班来客',[['Tab','选「来客」接一位乘客'],['E','在黄格附近减速到 21 km/h 以内，靠边停稳'],['1 / 2','直接送达或绕道停靠'],['R','车位附近调头，载客时有扣分'],['V','切换跟随、远景、驾驶和车厢视角'],['结算','把本次车票保存为图片']]],
 ['港湾车行',[['G','进入车行，选车换漆'],['T','切换动力与外观工坊'],['拖动','绕车查看，滚轮变焦'],['V','切换工场与三处街景'],['P','保存车辆海报'],['J','免费试驾，直线对决'],['Enter','确认并驾驶']]],
 ['402 米直线赛',[['1–3','换赛道，重新发车'],['Space','准备，亮绿灯后再按起步'],['Space','金色区域升挡，冲线后绿色区域刹车'],['V','追车、车头、驾驶席'],['Tab','暂停 / 继续'],['R','再来一场'],['C','完赛后复制直线赛战书'],['Esc','退出试驾']]],
 ['潮线洋服',[['I','前往乌节路试衣'],['W S','试穿上一套、下一套'],['A D','转身，也可以拖动'],['Space','切换姿势'],['V','全身 / 特写'],['P','保存穿搭海报'],['Enter','购买或穿上'],['Esc','返回店内']]],
 ['地铁',[['M','选择地铁站，登上站台'],['E','排队候车或预约下车'],['X','快进到列车开门'],['F','在中途站换方向'],['V','前窗、靠窗、车厢、车外'],['R','返回街道']]],
 ['滨海来信',[['1–4','燃放并记录烟花'],['T','写寄语，预览第四幕'],['C','复制演出链接给朋友'],['← →','前后切幕'],['V','岸边 / 航拍 / 水面'],['Enter','暂停或继续'],['R','重播'],['H','隐藏按钮'],['P','保存无界面照片'],['Esc','返回栈道']]],
 ['双层巴士',[['M','选择「巴士」查看 12 站环线'],['Tab','乌节西上车 / 36 路当班'],['V','前排、侧窗、车外视角'],['E','乘客按铃，再按可取消'],['R','乘客返回上一站'],['E','司机停进黄框后开门'],['S','平稳制动，避免急刹']]],
 ['驾驶与步行',[['W S','油门 / 制动 / 倒车'],['A D','转向 / 左右移动'],['Shift','氮气加速 / 奔跑'],['Space','手刹 / 跳跃'],['F','上车或下车，低于 35 km/h'],['E','设施互动 / 上船 / 靠岸'],['R','道路复位 / 呼叫座驾'],['H','鸣笛'],['Z','短时回溯 · 自由驾驶'],['X','步行时切换潜行'],['W X','摩托起步抬前轮，腾空按 X 做特技'],['J','西港暗线 · 脉冲压制巡逻机']]],
 ['飞行与观察',[['Space','直升机爬升'],['X','直升机下降'],['Q E','直升机横移 / 步行转身'],['A D','直升机转向'],['F','低于 30 米在空地降落'],['拖动','环视 / 调整步行朝向'],['V','切换跟车、远景与驾驶视角'],['C','按住向后看'],['P','拍照模式 · F 调光圈']]],
 ['岛上邻居',[['1 – 6','切换观察点'],['空格','拍照，自动保留高分'],['拖动','构图 · 也可用 WASD'],['Q E','变焦 · 鼠标滚轮'],['T','重置追焦和构图'],['X','定焦或跟焦'],['V','低机位 / 步道'],['F','调光圈'],['C','等到下个动作前'],['Shift','按住慢放'],['J','翻阅手记'],['P','导出照片'],['R','下一处观察点'],['Esc','收起相机，原地步行']]],
  ['蓝频追缉',[['J','放出残影，短暂引开搜索机'],['F','低速下车 / 上车'],['Shift','奔跑或氮气加速'],['X','步行时蹲下，借车身藏身'],['E','拿钥匙 / 改换路线 / 引诱追兵'],['R','重新开始专项委托'],['M','查看视野与最后目击区域']]],
 ['城市服务',[['Esc','暂停 / 返回'],['M','地图 · 点击设置导航'],['Tab','任务电台 / 开始挑战'],['G','进入车库'],['N','切换车载电台'],['K','静音 / 恢复'],['B','全屏 / 退出全屏'],['F2','显示性能数据'],['1–5','切换暂停菜单页签']]]
]
export class Panels{
 map:Navigator
 tab:Tab='atlas'
 fromTitle=false
 selected=0
 car=0;paint=0;tune=0;yaw=2.336
 pitch=.112;zoom=1;garageTab=0;location=0;finish=0
 lastNotice=''
 roomContent:()=>string=()=>''
 constructor(public g:Game,public opts:Preferences){
  el('studio').innerHTML=logo+'<span>赤道夜航</span><i class="divider"></i><small>SINGAPORE</small>'
  el('topButtons').innerHTML=roundBtn('options','settings','设置')+roundBtn('mute','sound','静音')+roundBtn('full','full','全屏')
  el('titleHelp').innerHTML=key('↑ ↓')+' 选择　'+key('Enter')+' 确认'
  el('menu').innerHTML=`<header id="menuhead"><div class="brand">${logo}<strong>赤道夜航</strong></div><nav id="tabs"></nav>
  <div class="hgroup"><span id="menuCash"></span>${button('resume','返回','back','secondary compact')}</div></header>
  <div id="page"><section id="atlas"><div class="mapView"><canvas id="fullmap" aria-label="可缩放的城市导航地图"></canvas>
   <div class="maptools">${roundBtn('zoomIn','plus','放大')}${roundBtn('zoomOut','minus','缩小')}${roundBtn('center','focus','定位玩家')}${roundBtn('fit','map','全图')}</div>
   <div class="northMark">N<i>↑</i></div>
   <div class="mapFoot">点击标记　·　拖动平移　·　滚轮缩放</div>
   </div><aside id="mapInfo"></aside></section>
   <section id="cards" hidden></section></div>
   <footer id="menuFoot"><div id="menuTip"></div><div id="menuAction"></div></footer>`
  this.map=new Navigator(g.w,el<HTMLCanvasElement>('fullmap'),el<HTMLCanvasElement>('minimap'))
  this.map.onPin=(q,poi)=>{
   if(this.g.inRun){this.mapInfo();this.info('挑战或追逐期间可查看地图，导航由任务控制。');return}
   const p=poi||this.g.p.mode==='boat'||this.g.p.mode==='heli'?q:lanePoint(q)??this.g.w.road.nearest(q).p
   this.g.routeTo(p);this.mapInfo()
  }
  el('modes').addEventListener('pointerover',ev=>{
   const b=(ev.target as HTMLElement).closest<HTMLElement>('.mode')
   if(b)this.selectTitle(Number(b.dataset.index))
  })
  this.setupTouch()
 }
 letter=false
 dash=false
 cab=-1
 roof=-1
 gelam=false
 liner=false
 tide=false
 wild=-1
 chase=-1
 studio=false
 eastern=-1
 amber=-1
 quay?:ReturnType<typeof quayHash>
 ember=-1
 island=-1
 rider?:WakeLine
 spiral=false
 dragon=false
 chess=-1
 score?:import('./scorebook').Score
 invite=''
 title(hasSave:boolean){
  const options:[string,string,string,Icon][]=[['story',hasSave?'继续故事':'开始故事',hasSave?'CONTINUE':'STORY','play'],['free','自由漫游','FREE ROAM','compass'],['challenges','街头挑战','CHALLENGES','flag']]
  if(this.letter)options.unshift(['letter','播放滨海来信','LIGHT LETTERS','play'])
  if(this.invite)options.unshift(['cinema','查看追光战书','TIME TRIAL','flag'])
  if(this.dash)options.unshift(['dash','直线赛战书','402 M','flag'])
  if(this.cab>=0)options.unshift(['nightcab','接 '+fares[this.cab].name,'NIGHT TAXI','car'])
  if(this.roof>=0)options.unshift(['rooftops',rooftopRoutes[this.roof].title,'ROOFTOPS','flag'])
  if(this.liner)options.unshift(['liner','登上潮汐号','TIDELINE','compass'])
  if(this.tide)options.unshift(['tide','潮汐行动','UNDERTOW','play'])
  if(this.wild>=0)options.unshift(['wild','岛上邻居','WILD AT 1°N','camera'])
  if(this.island>=0)options.unshift(['island',this.rider?'追浪 · '+this.rider.name:this.island>=20?'破浪 · '+courseNames[this.island-20]:this.island===12?'灯塔 · 双桅回旋':this.island===11?'酒店 · 追逐季风':this.island===10?'季风 · 彩翼滑翔':this.island===0?'登上云带缆车':this.island===4?'月贝滩游泳':'星沙岛 · 跨海自驾','STAR SAND','compass'])
  if(this.spiral)options.unshift(['spiral','南湾环楼 · 螺旋夜会','SPIRAL','car'])
  if(this.studio)options.unshift(['studio','回家 · 南窗工作室','BLK 105','star'])
  if(this.dragon)options.unshift(['dragon','海龙滑梯','RAINBOW','star'])
  if(this.chess>=0)options.unshift(['chess',this.score?'查看好友棋谱':boardName(this.chess),'XIANGQI','trophy'])
  if(this.chase>=0)options.unshift(['chase',nightFiles[this.chase].title,'NIGHTWATCH','star'])
  if(this.eastern>=0)options.unshift(['katong',this.eastern===0?'如切与加东':eastVisits[this.eastern].name,eastVisits[this.eastern].area,'compass'])
  if(this.amber>=0)options.unshift(['amber',amStops[this.amber].name,'AMBER MILE','clock'])
  if(this.quay)options.unshift(['quay',this.quay.title,'CLARKE QUAY','wave'])
  if(this.ember>=0)options.unshift(['ember','火线来电 · 雨燕 42','SWIFT 42','rescue'])
  if(this.gelam)options.unshift(['gelam','逛甘榜格南','KAMPONG GELAM','compass'])
  el('modes').innerHTML=options.map(([a,title,small,symbol],i)=>'<button type="button" class="mode" data-action="'+a+'" data-index="'+i+'">'+icon(symbol)+'<span>'+title+'</span><span class="titleCaption">'+small+'</span><span class="end">'+key('Enter')+icon('next')+'</span></button>').join('')
  this.selectTitle(0)
 }
 selectTitle(i:number){
  const n=el('modes').childElementCount
  this.selected=(i+n)%n
  el('modes').querySelectorAll('.mode').forEach((o,i)=>o.classList.toggle('selected',i===this.selected))
 }
 info(s:string){el('menuTip').textContent=s}
 drawTab(tab:Tab){
  this.tab=tab
  const g=this.g
  el('tabs').innerHTML=tabs.filter(a=>!this.fromTitle||['options','guide'].includes(a[0])).map(([id,title,s])=>button('tab-'+id,title,s,'tab'+(tab===id?' on':''))).join('')
  html('menuCash',this.fromTitle?'':cash(g.profile.money))
  html('menuAction',this.fromTitle?'':button('photo','拍照','camera','simple')+button('garage','车库','car','simple')+button('home','主菜单','back','simple'))
  this.info(this.fromTitle?'设置会自动保存在此浏览器。':g.online?'房间计时不会暂停　·　Esc 返回':'游戏已暂停　·　Esc 返回　·　1 – 5 切换页签　·　L 联机')
  show('atlas',tab==='atlas');show('cards',tab!=='atlas')
  if(tab==='atlas'){
   this.map.reset(g);this.mapInfo();this.map.draw(g,true,0)
  }else{
   const c=el('cards');c.className=tab
    delete c.dataset.value
   c.innerHTML=tab==='jobs'?this.jobs():tab==='collection'?this.collection():tab==='guide'?this.guide():tab==='network'?this.roomContent():this.options()
   c.scrollTop=0
   if(tab==='jobs')this.watchJobs(c)
   else c.onscroll=null
  }
 }
 mapInfo(){
  const g=this.g,a=this.map.selection,nav=g.current
  const filters=[['all','全部'],['race','计时赛'],['cab','来客'],['garage','车行'],['dock','码头'],['heli','机场'],['metro','地铁'],['bus','巴士'],['lift','观景台'],['tape','磁带'],['trap','测速'],['view','取景'],['food','美食'],['hoops','球场'],['spar','擂台'],['bay','演出'],['shop','洋服']]
  filters.splice(3,0,['amber','金阶'],['quay','河岸'],['ember','消防'],['katong','东岸'],['wild','动物'],['chess','棋桌'],['dragon','滑梯'],['home','回家'],['star','星沙'],['spiral','环楼'],['liner','邮轮'],['gelam','老街'],['roofs','屋脊'])
  const info=section('城市地图','SINGAPORE')+
  '<div class="location"><div>'+icon('pin')+districtNames[g.location][0]+'</div><small>'+clock(g.hour)+'　'+g.weather+'</small></div>'+
  '<div class="filters">'+filters.map(([id,t])=>button('filter-'+id,t,undefined,'filter'+(this.map.filter===id?' on':''))).join('')+'</div>'+
  '<div class="pinCard"><small>'+(a?'已选择地点':g.waypoint?'自定标记':nav?'当前目标':'自由漫游')+'</small><h3>'+(a?a.name:nav?nav.text:'在地图上点击一个地点')+'</h3>'+
   (nav?'<p>'+icon('compass',17)+' '+meters(g.remaining)+'　'+(g.p.mode==='boat'||g.p.mode==='heli'?'直线距离':'导航距离')+'</p>':'')+
    (a?.kind==='view'?'<p>'+views[a.id].subtitle+'<br>'+(g.profile.pictures[a.id]?'已收录 · 可重拍':'抵达后按 P 拍入相册')+'</p>'+button('shoot-'+a.id,'直达取景地','camera','primary',g.inRun):'')+
    (a?.kind==='bay'?'<p>沿岸五间饮品摊　·　集章 '+stamps(g.profile.quay)+' / 5<br>集齐五枚可得 S$ 600</p>'+button('job-bay','观赏演出 · 写一封信','play','primary',g.inRun):'')+
    (a?.kind==='spar'?button('job-spar','参加擂台切磋','trophy','secondary',g.inRun):'')+
    (a?.kind==='hoops'?button('hoop-'+a.id,'参加投篮挑战','trophy','secondary',g.inRun):'')+
    (a?.kind==='bus'?'<p>36 路环线　·　12 个站<br>上层前排观景，E 按铃下车。</p>'+button('board-'+a.id,'在此站上车','play','primary',g.inRun):'')+
    (a?.kind==='lift'?'<p>'+(a.id?'步行探索七棵超级树':'在 181 米的高空游泳')+'，按 R 下楼。</p>'+button('lift-'+a.id,'直达观景台','play','primary',g.inRun):'')+
    (a?.kind==='amber'?'<p>'+amStops[a.id].zone+'　·　'+amStops[a.id].code+'</p>'+button('am-go'+a.id,'步行抵达','compass','secondary',g.inRun||g.online)+button('am-guide','楼层指南','book','primary',g.inRun||g.online):'')+
    (a?.kind==='quay'?'<p>红桥与青桥之间，沿河走进仓库舞厅。</p>'+button('qq-gate'+a.id,'步行抵达','compass','secondary',g.inRun||g.online)+button(a.id===3?'qq-mix':a.id===2?'qq-boat':a.id===5?'qq-prints':'qq-walk','打开夜游指南','book','primary',g.inRun||g.online):'')+
    (a?.kind==='ember'?'<p>02 号库 · 雨燕 42<br>扑灭高层火点，用伸缩云梯接街坊下楼。</p>'+button('fb-station','前往消防局','compass','secondary',g.inRun||g.online)+button('fb-desk','打开调度台','rescue','primary',g.online):'')+
    (a?.kind==='katong'?'<p>'+eastVisits[a.id].tip+'</p>'+button('ee-to'+a.id,'直接前往','compass','primary',g.inRun||g.online)+button('ee-guide','打开东岸手册','book','secondary',g.inRun||g.online):'')+
    (a?.kind==='star'?button('islego-'+a.id,a.id===3?'自驾上桥':'前往这里','compass','primary',g.inRun||g.online)+button('guidebook','打开旅行手册','book','secondary',g.inRun||g.online):'')+
    (a?.kind==='spiral'?button('club-visit','驾车到东门','car','primary',g.inRun||g.online):'')+
    (a?.kind==='home'?button('job-home','南窗工作室 · 搭电梯回家','star','primary',g.online):'')+
    (a?.kind==='dragon'?button('job-dragon','登上海龙滑梯','star','primary',g.online):'')+
    (a?.kind==='chess'?'<p>第 '+(105+a.id)+' 座　·　'+regulars[a.id].title+'　·　'+regulars[a.id].grade+'</p>'+button('table-'+(a.id+1),'坐下对弈','trophy','primary',g.online):'')+
    (a?.kind==='wild'?'<p>'+sites[a.id].hint+'</p>'+button('watch-'+a.id,'前往拍摄','camera','primary',g.online):'')+
    (a?.kind==='gallery'?button('gallery','去看我的摄影展','camera','primary',g.inRun):'')+
    (a?.kind==='metro'?'<p>'+stations[a.id].code+'　'+railNames[stations[a.id].line]+'<br>'+stations[a.id].english+'</p>'+this.platforms(a.id):'')+
    (g.rail?button('street','地铁出站','back','secondary'):'')+
    (g.p.deck?button('descend','乘电梯下楼','back','secondary'):'')+
    (g.ride?button('alight','返回上一站下车','back','secondary'):'')+
    (a?.kind==='food'?'<div class="dishPin">'+dish(a.id)+'<p>'+stalls[a.id].dish+'<br>走到摊前按 E</p></div>':'')+
    (a?.kind==='trap'?'<p>个人纪录　'+g.profile.traps[a.id]+' km/h</p>':'')+'</div>'+
   '<div class="stack">'+
    (a?.kind==='race'?button('race-'+a.id,'开始计时赛','flag','primary',g.inRun):'')+
    (a?.kind==='cab'?'<p>'+fares[a.id].title+'　·　'+fares[a.id].profession+'</p>'+button('fare-'+a.id,'出车接客','car','primary',g.inRun||g.online):'')+
    (a?.kind==='garage'?button('garage','进入车行','car','primary',g.inRun):'')+
    (a?.kind==='liner'?button('wharf','南岸登船口','compass','primary',g.inRun):'')+
    (a?.kind==='gelam'?button('stroll','逛布索拉街','compass','primary',g.inRun):'')+
    (a?.kind==='roofs'?button('ladder-'+a.id,'前往爬梯 · 按 E 上楼','map','primary',g.inRun):'')+
    (a?.kind==='shop'?button('tryOn','进入试衣间','play','primary',g.inRun)+button('boutique','到店门口','map','secondary',g.inRun):'')+
    (g.waypoint?button('resume','跟随导航','next','primary')+(a?.kind==='lift'||a?.kind==='view'?'':button('warp','快移到附近道路','bolt','secondary',g.inRun))+button('unpin','清除标记','close','simple'):button('resume','继续游戏','play','primary'))+
   '</div>'
  el('mapInfo').innerHTML=info
 }
 jumpTo(id:string){
  const c=el('cards'),d=el('dispatchBar'),anchor=el('dial'+id)
  if(!d||!anchor)return
  c.scrollTop+=anchor.getBoundingClientRect().top-d.getBoundingClientRect().bottom-14
 }
 private watchJobs(c:HTMLElement){
  const d=el('dispatchBar'),anchors=Array.from(c.querySelectorAll<HTMLElement>('.dial'))
  const buttons=Array.from(d.querySelectorAll('button'))
  const mark=()=>{
   const bottom=d.getBoundingClientRect().bottom+25
   let current=anchors[0]
   for(const a of anchors)if(a.getBoundingClientRect().top<=bottom)current=a
   if(c.scrollTop+c.clientHeight>c.scrollHeight-4)current=anchors.at(-1)!
   for(const b of buttons)b.classList.toggle('dialOn',b.dataset.action==='dispatch-'+current.id.slice(4))
  }
  c.onscroll=mark;mark()
 }
 private jobs(){
  const g=this.g,a=g.profile
  const c=g.chapter,job=g.job
  const dial=(id:string)=>'<div class="dial" id="dial'+id+'"></div>'
  const channels=['主线','竞速','委托','来客','滑翔','观光','街球','夜市','屋脊','邮轮','动物','追缉','邻里','环楼','星沙','东岸','消防','码头','金阶']
  return '<nav id="dispatchBar">'+[0,18,17,16,15,14,1,13,2,12,11,10,9,8,3,4,5,6,7].map(i=>button('dispatch-'+i,channels[i],undefined,'jumpJob')).join('')+'</nav>'+
   '<div class="jobsLeft">'+dial('0')+section('任务电台','DISPATCH')+
   '<article class="storyCard"><div class="storyHead"><div class="portrait" style="background-position:'+portrait(c?.stages[a.stage]?.voice[0]??2)+'"></div><div><small>'+(c?'CHAPTER '+pad(g.storyIndex)+'　/　08':'EPILOGUE')+'</small><h3>'+(c?.name||finales[a.ending]?.name||'日出之后')+'</h3></div></div>'+
   '<p>'+(c?.summary||'故事已完结。重玩会从第一章开始，并保留车库、收集品和个人纪录。')+'</p>'+
   (c?'<div class="storyStep">'+icon('pin',17)+'<span>'+c.stages[a.stage].text+'</span></div>':'')+
   button(c?'resumeStory':'replay',c?'继续主线':'重玩故事','play','primary')+
   (g.stage?button('retryStage','重试当前路段','retry','simple'):'')+
   (job?button('stopJob','结束挑战 · '+job.title,'close','secondary'):g.stage?button('stopStory','暂停任务，随意漫游','compass','simple'):'')+'</article>'+
   '<div class="chapterlist">'+chapters.map((ch,i)=>'<div class="'+(i<a.chapter?'done':i===a.chapter?'now':'future')+'"><b>'+pad(i+1)+'</b>'+ch.name+(i<a.chapter?icon('check',14):'')+'</div>').join('')+'</div></div>'+
   '<div class="jobsRight">'+dial('1')+section('计时赛','TIME TRIALS')+
   '<div class="raceGrid">'+g.courses.map((race,i)=>'<button class="raceCard r'+i+'" data-action="race-'+i+'"><small>'+race.title+'</small><strong>'+race.name+'</strong><p>'+race.description+'</p><div>'+icon('clock',15)+' '+fmtTime(race.par)+'　'+cash(race.reward)+'</div><b>'+(a.records[i]?'最佳 '+fmtTime(a.records[i]):'立即开赛')+' '+icon('next',16)+'</b></button>').join('')+'</div>'+
   '<div class="reelBar">'+g.courses.map((c,i)=>button('reel-'+i,(a.reels[i]?'最佳回放':'追光战书')+'　0'+(i+1),'play','secondary',g.online)).join('')+'</div>'+
   (this.invite?button('reel-invite','查看 '+this.invite+' 的战书','flag','simple',g.online):'')+
   '<p class="fine">看回放、借同款车追影，或去片库粘贴同学的战书链接。完成比赛还能分享自己的战书。</p>'+
   dial('18')+section('金阶里','AMBER MILE')+amberAd(g)+
   dial('17')+section('克拉码头','CLARKE QUAY')+quayAd(g)+
   dial('16')+section('中央消防局','STRAITS FIRE')+fireAd(g)+
   dial('15')+section('东岸','KATONG')+eastAd(g)+
   dial('14')+section('星沙岛','STAR SAND')+(g.wake?clubAd(g):travelPoster(g)+clubAd(g))+
   dial('13')+section('南湾环楼','SOUTH SPIRAL')+clubPoster(g)+
   dial('2')+section('全城委托','SIDE JOBS')+'<div class="activityGrid">'+activities.map((v,i)=>{
    const best=v.id==='yard'?a.yardBest:v.id==='sea'?a.seaBest:v.id==='rescue'?a.rescueBest:0
    const record=v.id==='relay'&&a.relayBest?'　最佳 '+a.relayBest+' 分':v.id==='bike'&&a.bikeBest?'　最佳 '+a.bikeBest+' 分':v.id==='spar'&&a.sparBest?'　最佳 '+a.sparBest+' 分':v.id==='bus'&&a.busBest?'　★ '+(a.busBest/10).toFixed(1):v.id==='concert'&&a.concertBest?'　最佳 '+(a.concertBest/100).toFixed(2)+'%':best?'　最佳 '+fmtTime(best):''
    return '<button class="jobCard" data-action="job-'+v.id+'"><div class="jobSymbol">'+icon((['car','speed','star','bolt','wave','sea','rescue','music','car','trophy','speed','star','bolt'] as Icon[])[i],24)+'</div><div><h3>'+v.name+'</h3><small>'+v.info+'</small><b>'+v.pay+record+'</b></div>'+icon('next',17)+'</button>'
   }).join('')+'</div>'+
   dial('12')+section('楼下见　'+a.chess.studies.filter(Boolean).length+' / 10','TOA PAYOH')+
   '<button class="checkIn" data-action="table-0"'+(g.online?' disabled':'')+'><div><small>XIANGQI　 /　 01</small><h3>楼下见</h3><strong>大巴窑　·　选一张棋桌　›</strong></div><span>帥</span></button>'+
   '<div class="fileGrid">'+regulars.map((r,i)=>button('table-'+(i+1),r.name+' · '+(a.chess.rounds[i].length?'接着下':r.grade+'　'+a.chess.wins[i]+' 胜'),undefined,'secondary',g.online)).join('')+button('table-4','同桌双人',undefined,'secondary',g.online)+'</div>'+
   '<p class="fine">有空来一盘。找三位街坊，或和朋友在同一台设备上轮流走。残局里每手都要将军。</p>'+
   '<button class="checkIn checkSlide" data-action="job-dragon"'+(g.online?' disabled':'')+'><div><small>RAINBOW　 /　 02</small><h3>海龙滑梯</h3><strong>'+(a.slide.visits?'最高 '+a.slide.best+' 分　·　'+a.slide.visits+' 趟':'踩准五道彩环　·　留张三连拍')+'</strong></div><span>龙</span></button>'+
   '<button class="checkIn checkHouse" data-action="job-home"'+(g.online?' disabled':'')+'><div><small>SOUTH WINDOW　 /　 03</small><h3>回家 · 南窗工作室</h3><strong>'+(a.flat.visits?'柑仔　·　亲密度 '+a.flat.pet+'　·　回家 '+a.flat.visits+' 次':'去 105 座顶楼　·　照料菜圃，认识柑仔')+'</strong></div><span>家</span></button>'+
   dial('11')+section('蓝频追缉　'+a.chaseBest.filter(Boolean).length+' / 5','NIGHTWATCH')+
   '<div class="watchArt"><div><small>ON CALL　/　24H</small><strong>蓝频追缉</strong><em>NIGHTWATCH</em></div></div>'+
   '<div class="fileGrid">'+[1,2,3,0].map(n=>{
    const f=nightFiles[n]
    const runs=(n===1?[1,2]:[n===0?0:n+1]).map(id=>(n===1?(id===1?'跑车 ':'摩托 '):'最佳 ')+(a.chaseBest[id]?fmtTime(a.chaseBest[id]):'—')).join('　')
    return '<button class="watchFile" data-action="pursue-'+n+'"'+(g.online?' disabled':'')+'><small>'+pad(n)+'　/　'+f.tag+'</small><h3>'+f.title+' '+icon('next',16)+'</h3><p>'+f.brief+'</p><b>'+cash(f.pay)+'　·　'+runs+'</b></button>'
   }).join('')+'</div><p class="fine">'+(g.online?'追逐委托仅限单人游戏。':'按 J 释放残影，趁搜索灯熄灭拐进支路。低速按 F 下车，X 蹲下。黄圈是最后目击区域，红色表示你已暴露。')+'</p>'+
   dial('10')+section('岛上邻居　'+counts(a.fieldbook)+' / 12','WILD AT 1°N')+
   '<button class="wildMast" data-action="watch-'+nextSite(a.fieldbook)+'"'+(g.online?' disabled':'')+'><span>岛上邻居<small>WILD AT 1°N</small><b>开始拍摄　›</b></span></button>'+
   '<div class="wildSites">'+sites.map(s=>button('watch-'+s.id,s.name+'　'+(Number(!!a.fieldbook[s.id*2])+Number(!!a.fieldbook[s.id*2+1]))+'/2',undefined,'secondary',g.online)).join('')+'</div>'+
   '<p class="fine">六个观察点，十二个瞬间。取景框变绿，按空格拍照。按 J 看手记，收齐另得 S$ 1,250。</p>'+
   dial('9')+section('潮汐号','TIDELINE')+
   '<button class="undertow" data-action="undertow"'+(g.online?' disabled':'')+'><i></i><span><small>UNDERTOW　/　午夜行动</small><strong>潮汐行动</strong><em>夺回母盘　·　四个结局　'+a.tideBest.filter(Boolean).length+' / 4</em></span>'+icon('play',34)+'</button>'+
   '<div class="tideCard"><i></i><div><small>南岸码头　/　航次 01</small><h3>玻璃舞厅的六张黑胶</h3>'+
   '<p>穿过星潮大堂，去找墙上的六幅画。靠近按 E 听唱片，抵达顶层舞池后按 E 换舞步。船尾可换乘快艇和直升机。</p>'+
   '<b>已收藏 '+a.sleeves.length+' / 6　·　T 甲板图　U 步行领航</b></div></div>'+
   '<div class="models">'+button('wharf','南岸登船口','compass','secondary',g.inRun)+button('skipToRecord',a.sleeves.length<6?'找下一张唱片':'去玻璃舞厅','music','secondary',g.inRun)+'</div>'+
   dial('8')+section('屋脊电台　'+a.roofCards.length+' / '+roofCards.length,'KAMPONG GELAM')+
   '<div class="models">'+button('stroll','逛布索拉街','compass','secondary',g.inRun&&!g.roofs)+button('eaves-0','上屋顶拾录音卡','music','secondary',g.online)+'</div>'+
   '<p class="fine">沿布索拉街走向金顶，在哈芝巷寻找壁画。按两次 V 切到第一人称。走到青色梯子前按 E 上楼，在店屋之间听一听街坊的声音。</p>'+
   '<div class="courtGrid">'+rooftopRoutes.slice(1).map((s,i)=>{
    const best=a.roofBest[i]
    return '<button class="hoopCard roofCard" data-action="eaves-'+(i+1)+'"><small>0'+(i+1)+'　/　'+s.name+'</small><strong>'+s.title+'</strong><span>'+s.sub+'</span><b>'+(best?roofPar(i+1,best)+'牌　'+fmtTime(best):'金牌　'+fmtTime(s.gold))+'</b></button>'
   }).join('')+'</div>'+
   '<p class="fine">按住 W 沿标记跑。提示变金时，空格跳、X 滑铲、E 抓索。首次跑通前，靠近障碍会放慢时间。按 Shift 全速冲刺，按 R 返回检查点。关闭辅助可自己掌握方向。</p>'+
   '<div class="roofStudio">'+button('listening','巷声混音台 · 回放与导出','music','secondary')+'</div>'+
   dial('3')+cabList(g)+
   section('潮线洋服　'+a.closet.length+' / '+collection.length,'SELA  /  ORCHARD')+
   '<div class="models">'+button('tryOn','试衣间 · '+collection[a.kit].name,'play','secondary',g.inRun)+button('boutique','逛逛乌节路','map','secondary',g.inRun)+'</div>'+
   '<p class="fine">沿橱窗走进店里按 E，或按 I 直接试穿。拖动转身，空格摆姿势，按 P 把穿搭拍成海报。</p>'+
   dial('4')+section('翼装滑翔　'+a.glides.filter(Boolean).length+' / 3','SKY DIVE')+
   '<div class="courtGrid">'+glideRoutes.map((s,i)=>'<button class="hoopCard" data-action="flight-'+i+'"><small>'+s.title+'　/　'+cash(s.reward)+'</small><strong>'+s.name+'</strong><span>穿过 '+s.need+' 环并着陆　·　'+(a.glides[i]?a.glides[i]+' 分':'开始')+'</span></button>').join('')+'</div>'+
   '<p class="fine">轻点 A / D 转向。W 俯冲，S 抬头。青色准星表示预计穿过靶心，红色表示偏离。过第 7 环按空格开伞。伞下 W 向前，S 减速。降到 3 米再按空格拉平。V 切换第一视角。</p>'+
   dial('5')+section('空中花园　·　观景','SKY GARDENS')+
   '<div class="models">'+button('lift-0','云舟泳池','play','secondary',g.inRun)+button('lift-1','超级树西门','play','secondary',g.inRun)+button('lift-2','兰花台','play','secondary',g.inRun)+button('lift-3','超级树东门','play','secondary',g.inRun)+'</div>'+
   '<p class="fine">登上云舟酒店顶楼游泳，或走过跨越七座树冠的空中步道。P 打开相机。走到电梯前按 E 或随时按 R 下楼。</p>'+
   section('双层巴士　·　观光','LINE 36')+
   '<div class="models">'+(g.ride?button('alight','返回上一站下车','back','secondary'):button('board-0','乌节西上车','play','secondary',g.inRun)+button('board-3','小印度上车','play','secondary',g.inRun)+button('board-6','花园市集上车','play','secondary',g.inRun))+'</div>'+
   '<p class="fine">12 个站循环运行。V 切换前排、侧窗和车外视角。按 E 预约下车，R 立刻回到上个车站。地图可选任意巴士站上车。你已作为司机运送 '+a.riders+' 名乘客。</p>'+
   section('高架地铁　·　观光','ISLAND TRANSIT')+
   (g.rail?button('street','地铁出站','back','secondary'):this.railDiagram('platform'))+
   '<p class="fine">选站进入站台，按 E 排队，或按 X 快进上车。V 在前窗、靠窗、车厢和车外之间切换。E 预约下车，R 出站。中途站按 F 换向。</p>'+
   dial('6')+section('组屋球场　'+courts.filter((s,i)=>a.baskets[i]>=s.goal).length+' / 3','SHOOTAROUND')+
   '<div class="courtGrid">'+courts.map((s,i)=>'<button class="hoopCard" data-action="hoop-'+i+'"><small>'+s.label+'　/　'+cash(s.reward)+'</small><strong>'+s.name+'</strong><span>目标 '+s.goal+' 分　·　最佳 '+a.baskets[i]+' 分</span></button>').join('')+'</div>'+
   '<p class="fine">每场 10 投。A / D 把方向调进绿区，按住空格蓄力，指针进入金区时松开。也可按两次 E。三场达标加奖 S$ 1,500。</p>'+
   dial('7')+section('夜市帮厨　'+a.servings.filter(n=>n>=orderTarget).length+' / 6','HAWKER SHIFT')+
   '<div class="marketGrid">'+stalls.map((s,i)=>'<button data-action="food-'+i+'">'+dish(i)+'<span><small>'+s.district+'</small><b>'+s.dish+'</b><small>'+(a.servings[i]>=orderTarget?'✓ ':'')+(a.servings[i]?'纪录 '+a.servings[i]+' 单':'前往摊位 ↗')+'</small></span></button>').join('')+'</div>'+
   '<p class="fine">步行到摊位按 E。38 秒完成 6 单可得当摊奖金，六摊都达标再获 S$ 1,200。已尝过 '+a.tasted.filter(Boolean).length+' / 6 道招牌菜。</p>'+
   '<p class="fine">开启挑战会保留主线进度。两位电脑车手与个人最佳回放不会碰撞。限时内夺冠另奖 S$ 350，亚军另奖 S$ 150。</p></div>'
 }
 private collection(){
  const g=this.g,a=g.profile
  return '<div class="statStrip">'+[[meters(a.distance),'总里程'],[a.top+' km/h','最高车速'],[round(a.jump)+' m','最远飞跃'],[String(a.escapes),'摆脱追捕'],[String(a.drift),'漂移纪录'],[Math.floor(a.time/60)+' min','在线时长']].map(([value,k])=>'<div><small>'+k+'</small><b>'+value+'</b></div>').join('')+'</div>'+
   albumArt(hasMaster(g))+mixerPanel(a.roofCards)+
   section('岛上邻居　'+counts(a.fieldbook)+' / 12','FIELD JOURNAL')+
   '<div class="models">'+button('fieldbook','翻阅动物手记','camera','secondary',g.online)+button('fieldprint','导出摄影集','save','secondary',!counts(a.fieldbook))+'</div>'+
   section('城市明信片　'+a.pictures.filter(Boolean).length+' / '+views.length,'POSTCARDS')+
   '<div class="models">'+button('gallery','参观莲花影廊','camera','secondary',g.inRun)+button('poster','导出明信片合集','save','secondary',!a.pictures.some(Boolean))+'</div>'+
   '<div class="album">'+views.map((v,i)=>'<button data-action="view-'+i+'" class="postcard">'+(a.pictures[i]?'<img alt="'+v.name+'" src="'+a.pictures[i]+'">':icon('camera',25))+'<span><b>'+pad(i+1)+'　'+v.name+'</b><small>'+v.subtitle+'</small></span></button>').join('')+'</div>'+
   '<p class="fine">点选明信片查看取景地，可直达。按 P 取景，按 T 自动构图，空格收录。首拍奖励 S$ 200。集齐 01 – 08 或 09 – 16，每组另奖 S$ 1,200。重拍会替换缩略图。</p>'+
   section('直线赛金牌　'+a.stripGold.length+' / 24','402 M')+
   '<div class="dragRecords"><strong>车行试驾</strong><b>湾南大道</b><b>灯笼街</b><b>机场快线</b>'+
   modelsForSale.map(id=>'<strong>'+cars[id].name+'</strong>'+[0,1,2].map(i=>{
    const k=i*10+id,t=a.stripTimes[k],gold=a.stripGold.includes(k)
    return '<span class="'+(gold?'goldLap':'')+'">'+(t?(gold?'★ ':'')+(t/1000).toFixed(3):'—')+'</span>'
   }).join('')).join('')+'</div><p class="fine">按 G 进入车行，选一辆车按 J 免费试驾。无抢跑胜出并在终点后停入绿框就能拿金牌。每款车的第一枚奖励 S$ 280，另外两枚各奖 S$ 80。</p>'+
   section('城市成就　'+a.awards.length+' / '+challenges.length,'MILESTONES')+
   '<div class="awardGrid">'+challenges.map(([name,description],i)=>'<div class="award '+(a.awards.includes(i)?'done':'')+'">'+icon(a.awards.includes(i)?'trophy':'star',27)+'<div><b>'+name+'</b><small>'+description+'</small></div></div>').join('')+'</div>'+
   section('隐藏磁带　'+a.found.length+' / 18','LOST FREQUENCIES')+
   '<div class="tapeGrid">'+tapes.map((t,i)=>'<button class="tape '+(a.found.includes(i)?'done':'')+'" data-action="tape-'+i+'">'+icon('radio',19)+'<span>'+pad(i+1)+' · '+t.name+'</span></button>').join('')+'</div>'+
   '<p id="tapeLine" class="fine">选择已收集的磁带重读留言，或选择未收集的磁带前往地图定位。</p>'
 }
 private options(){
  const p=this.opts
  return '<article>'+section('画面与城市','DISPLAY')+
   setting('quality','渲染质量',p.quality,['流畅','均衡','高画质','自动适配'])+
   setting('weather','天气',p.weather,['自然变化','晴天','阵雨','季风暴雨'])+
   check('autoTime','昼夜流动',p.autoTime)+
   '<label class="setting"><span>城市时间　<b id="setTime">'+clock(this.g.hour)+'</b></span><input type="range" data-setting="hour" min="0" max="1439" value="'+Math.floor(this.g.hour*60)+'"></label>'+
   check('shake','镜头震动',p.shake)+check('assist','道路引导、屋顶辅助与滑翔准星',p.assist)+check('hud','显示仪表和导航',p.hud)+check('touch','显示触屏按键',p.touch)+
   '</article><article>'+section('声音','AUDIO')+range('volume','主音量',p.volume)+range('songs','电台音量',p.songs)+
   setting('radio','车载电台',p.radio,stationsFM.map(a=>a.name+' '+a.freq),i=>allowedBand(i,this.g.profile))+
   '<div class="saveBox">'+section('本地进度','SAVE DATA')+'<p>自动保存在当前浏览器。移动 HTML 文件或换浏览器前，可将进度导出为 JSON。</p>'+
   '<div class="hgroup">'+button('export','导出','save')+button('import','导入','enter')+'</div></div>'+
   '<div class="hgroup">'+button('full','切换全屏','full','simple')+button('mute','切换静音','sound','simple')+'</div></article>'
 }
 private guide(){
  return howTo.map(([title,rows])=>'<article>'+section(title)+'<div>'+rows.map(([k,t])=>'<div class="keyrow">'+key(k)+'<span>'+t+'</span></div>').join('')+'</div></article>').join('')+
  '<div class="fine">手柄　左摇杆转向，RT 油门，LT 制动，A 手刹 / 跳跃，B 上下车，X 互动，Y 氮气，右摇杆环视，按下右摇杆潜行或抬轮，十字键上释放脉冲，Start 暂停。<br>地图上 G 是车行，H 是直升机坪，M 是地铁站，锚是码头。导航门自动触发。按 R 会重新开始当前计时赛。</div>'
 }
 setupCar(){
  this.yaw=2.336;this.pitch=.112;this.zoom=1;this.garageTab=0;this.location=0
  this.changeModel(this.g.profile.model)
 }
 changeModel(n:number){
  if(!modelsForSale.includes(n))return
  const p=this.g.profile
  this.car=n;this.paint=p.colors[n];this.tune=p.tune[n];this.finish=p.finishes[n]
  if(n===bikeModel)this.garageTab=0
  this.garage()
 }
 style(action:string,n:number){
  if(action==='bayTab'){
   if(n&&this.car===bikeModel)return
   this.garageTab=n
  }else if(action==='pitScene')this.location=(this.location+1)%locations.length
  else if(action==='pitFocus')this.zoom=this.zoom>1.13?1:1.74
  else if(action==='paint')this.paint=n
  else if(action==='neon')this.finish=updateFinish(this.finish,{neon:!decodeFinish(this.finish).neon})
  else if(action==='original'){this.paint=cars[this.car].color;this.finish=0}
  else if(action==='inspire'){
   const pick=(n:number)=>Math.floor(Math.random()*n)
   this.paint=pick(paint.length)
   this.finish=updateFinish(0,{coat:pick(4),decal:1+pick(7),rim:pick(4),neon:true,accent:pick(7)})
  }else if(['coat','rim','decal','accent'].includes(action))this.finish=updateFinish(this.finish,{[action]:n})
  else return
  this.garage(action==='bayTab')
 }
 garage(resetScroll=false){
  const p=this.g.profile,c=cars[this.car],owned=p.unlocked.includes(this.car),f=decodeFinish(this.finish)
  const tab=this.garageTab,scroll=resetScroll?0:el('works')?.scrollTop||0,bike=this.car===bikeModel
  let fee=owned?0:c.cost
  for(let k=p.tune[this.car];k<this.tune;k++)fee+=upgrade(k)
  const pct=(a:number)=>'<i><u style="width:'+clamp(a*100,5,100)+'%"></u></i>'
  const select=(act:string,list:string[],choice:number,disabled=false)=>'<div class="workChoice">'+list.map((s,i)=>button(act+'-'+i,s,undefined,'model'+(i===choice?' on':''),i===1&&disabled)).join('')+'</div>'
  const palette=(act:string,list:string[],current:number,title:string)=>'<div class="paints '+act+'">'+list.map((v,i)=>'<button aria-label="'+title+' '+(i+1)+'" style="--paint:'+v+'" class="'+(i===current?'on':'')+'" data-action="'+act+'-'+i+'"></button>').join('')+'</div>'
  const small=(action:string,label:string)=>button(action,label,undefined,'workLink')
  const stat='<div class="spec">'+['极速','加速','操控'].map((n,i)=>'<div>'+n+pct([c.limit*(1+.044*this.tune)/84,c.power*(1+.088*this.tune)/19,c.steer*c.grip/1.38][i])+'</div>').join('')+'</div>'
  const base='<h3>车身颜色</h3>'+palette('paint',paint,this.paint,'车漆')
  const stock=stat+'<div class="models">'+modelsForSale.map(i=>button('model-'+i,cars[i].name+(p.unlocked.includes(i)?'':' · '+cars[i].cost),undefined,'model'+(i===this.car?' on':''))).join('')+'</div>'+base+
   '<div class="spread tuneRow"><div><b>动力套件　Lv. '+(this.tune+1)+'</b><small>'+(this.tune===3?'满级':'下一级　'+cash(upgrade(this.tune)))+'</small></div><div class="hgroup">'+button('tuneDown','', 'minus','iconbtn',this.tune<=p.tune[this.car],'降低升级等级')+button('tuneUp','','plus','iconbtn',this.tune>=3,'添加升级')+'</div></div>'
  const custom='<div class="spread"><h3>车漆</h3><div class="hgroup">'+small('original','原厂外观')+small('inspire','随机灵感')+'</div></div>'+palette('paint',paint,this.paint,'车漆')+
   select('coat',finishes,f.coat)+'<h3>涂装</h3>'+select('decal',liveries,f.decal)+
   '<div class="spread"><h3>图案与灯色</h3>'+button('neon',f.neon?'底灯 · 开':'底灯 · 关','sun','model glow'+(f.neon?' on':''))+'</div>'+palette('accent',pinstripe,f.accent,'装饰色')+
   '<h3>轮毂</h3>'+select('rim',alloys,f.rim)
  el('garage').innerHTML='<div id="garageHead">'+logo+'<span>港湾车行</span><small>HARBOUR MOTORS</small></div>'+
   '<div id="garageKeys">'+button('pitScene',locations[this.location].name+key('V'),'compass','workButton')+button('pitFocus','特写','plus','workButton')+
   button('pitShot','海报'+key('P'),'camera','workButton')+button('pitTrial','402 m 试驾'+key('J'),'flag','workButton stripStart')+'<span>拖动环视　滚轮变焦</span></div>'+
   '<aside class="garagePanel"><div class="spread"><div class="modelName"><small>'+c.cn+'　·　'+(owned?'已拥有':'待解锁')+'</small><h2>'+c.name+'</h2></div>'+roundBtn('garageBack','close','离开车行')+'</div>'+
   '<div class="workTabs">'+select('bayTab',['选车与动力','外观工坊'],tab,bike)+'</div>'+
   '<div id="works">'+(tab?custom:stock)+'</div>'+
   '<footer class="workFoot">'+chip(cash(p.money))+
   button('buy',fee>p.money?'差 '+cash(fee-p.money):fee?'购买　'+cash(fee):'整备并驾驶','key','primary',fee>p.money)+'</footer></aside>'
  el('works').scrollTop=scroll
 }
 private railDiagram(id:string){
  return railOrder.map((ids,index)=>'<div class="metroLine line'+index+'">'+ids.map(i=>
   '<button type="button" data-action="'+id+'-'+i+'" '+(this.g.inRun?'disabled':'')+'><b>'+stations[i].code+'</b><i></i>'+stations[i].name+'</button>').join('')+'</div>').join('')
 }
 private platforms(id:number){
  const primary=direction(id)
  return '<div class="railBtns">'+([primary,primary===1?-1:1] as const).map(dir=>{
   if(!goesFrom(id,dir))return ''
   const route=serviceFor(id,dir),s=incoming(route,id,this.g.railTime)
   return button((dir===1?'east-':'west-')+id,'上站台 · 往'+destination(route)+'　'+(s.wait<.1?'开门中':Math.ceil(s.wait)+'s'),'play','secondary',this.g.inRun)
  }).join('')+'</div>'
 }
 modal(panel:Panel|'confirmReplay'|'importOK'|'importFail'|'noSave'){
  const g=this.g,a=g.profile,r=g.result
  if(panel==='amber'){
   el('modal').innerHTML='<article class="dialog amDialog">'+directory(g)+'</article>'
   return
  }
  if(panel==='quay'){
   el('modal').innerHTML='<article class="dialog qDialog">'+quayMenu(g)+'</article>'
   return
  }
  if(panel==='ember'){
   el('modal').innerHTML='<article class="dialog frDialog">'+fireMenu(g)+'</article>'
   return
  }
  if(panel==='east'){
   el('modal').innerHTML='<article class="dialog eeDialog">'+eastPrint(g)+'</article>'
   if(g.east.service)heatMeters(g.east.service)
   return
  }
  if(panel==='wake'){
   el('modal').innerHTML='<article class="dialog ssDialog">'+waterDesk(g)+'</article>'
   return
  }
  if(panel==='island'){
   el('modal').innerHTML='<article class="dialog ssDialog">'+travelGuide(g)+'</article>'
   return
  }
  if(panel==='spiral'||panel==='result'&&r.job==='spiral'){
   el('modal').innerHTML='<article class="dialog spDialog">'+(panel==='spiral'?clubMenu(g):finishMenu(g))+'</article>'
   return
  }
  if(panel==='stall'&&g.kitchen){this.kitchen(g.kitchen);return}
  let content=''
  if(panel==='picture'){
   const i=g.picture,v=views[i],src=a.pictures[i]
   content=section(v.name,'LOTUS GALLERY  /  '+pad(i+1))+
    (src?'<img style="max-height:31vh;width:100%;object-fit:contain" src="'+src+'" alt="'+v.name+'">':'<p>展位留给你的作品。到取景地按 P，按空格收录明信片。</p>')+
    '<p>'+v.subtitle+'</p>'+button('shoot-'+i,src?'前往重拍':'前往取景','pin','primary')+button('resume','继续参观','back','secondary')+button('collection','相册','camera','simple')
  }
  if(panel==='choice')content=section('最后的频率','CHAPTER 08')+'<p>沈渡把支票推到面前。红色的播出灯只差最后一次按键。</p>'+button('end-0','直播录音 · 把真相交给听众','radio','primary')+button('end-1','交出母带 · 买下街角的铺子','key','secondary')
  if(panel==='end'){
   const f=finales[a.ending]
   content=section(f.name,'FINALE 0'+(a.ending+1))+'<div class="storyHead"><div class="portrait" style="background-position:'+portrait(f.voice[0])+'"></div><div><b>'+cast[f.voice[0]]+'</b><p>'+f.voice[1]+'</p></div></div><p>'+f.detail+'</p>'+chip('结局奖励 + '+cash(f.reward))+button('resume','回到城市','compass','primary')+button('collection','查看档案','trophy','simple')
  }
  if(panel==='metro'){
   const id=nearStation(g.p),p=stations[id]
   if(p)content=section(p.code+'　'+p.name+'站',railNames[p.line]+' / '+p.english.toUpperCase())+this.platforms(id)
   content+='<p>按 E 候车或 X 快进上车，V 换视角，R 出站。也可以在下面选站直接到达。</p>'+this.railDiagram('travel')+button('resume','返回街道','back','simple')
  }
  if(panel==='retry'||panel==='result')content=section(r.name,panel==='retry'?'RETRY':r.win?'COMPLETE':'CHALLENGE')+'<p>'+r.copy+'</p>'+(r.pay?chip('奖金 + '+cash(r.pay)):'')+button(panel==='retry'?'retryStage':'again',panel==='retry'?'重试本段':'再来一次','retry','primary')+(panel==='result'&&r.job==='race'&&g.lastRun?button('reel-last','回放 · 发战书','play','secondary'):'')+button(panel==='retry'?'stopStory':'resume','自由漫游','compass','secondary')+button('jobs','任务列表','flag','simple')
  if(panel==='result'&&r.job==='heat'){
   const next=r.track%3+1
   content='<div class="watchArt compact"><div><small>DISPATCH　/　'+pad(r.track)+'</small><strong>'+(r.win?'已脱身':'接应中断')+'</strong></div></div>'+
   section(r.name,nightFiles[r.track].subtitle)+'<p class="watchPay">'+r.copy+'</p>'+(r.pay?chip('奖金 + '+cash(r.pay)):'')+
   '<div class="watchLogs">'+prizeNames.map((label,i)=>'<div><span>'+label+'</span><b>'+(a.chaseBest[i]?fmtTime(a.chaseBest[i]):'—')+'</b></div>').join('')+'</div>'+
   button('again','再来一次','retry','primary')+button('pursue-'+next,'下一份 · '+nightFiles[next].title,'flag','secondary')+button('resume','回到街上','compass','simple')
  }
  if(panel==='result'&&r.job==='roofs'){
   const next=r.track%3+1
   content=section(r.name,r.win?'ON AIR':'ROOFTOPS')+'<p>'+(r.copy||'超出配送时限，再跑一遍试试。')+'</p>'+(r.pay?chip('奖金 + '+cash(r.pay)):'')+
    button('again','再来一次','retry','primary')+button('eaves-'+next,'下一条 · '+rooftopRoutes[next].title,'flag','secondary')+
    button('eaves-0','自由探索屋顶','music','secondary')+button('resume','回到布索拉街','compass','simple')
  }
  if(panel==='result'&&r.take){
   const t=r.take,i=t.index,e=finale[i]
   content='<div class="tideEnding e'+(i%2)+'"></div>'+section(e[0],approach[i>>1]+'　×　'+getaway[i%2])+
    '<p>'+e[1]+'</p><div class="tideReceipt"><strong>'+t.medal+'牌　'+t.value+' 分</strong><strong>+ '+cash(r.pay)+'</strong></div>'+
    '<p class="fine">'+t.status+'　·　'+t.accuracy+'　·　反弹 '+t.parries+' 次<br>穿心 '+t.centre+'/'+t.total+'　·　拦截 '+t.dodges+' 次　·　复位 '+t.resets+' 次<br>'+fmtTime(t.time)+'　·　'+(t.claim?'首次完成 +750 已计入':'个人最佳 '+g.profile.tideBest[i])+'</p>'+
    '<p class="rRelease">沈雁　·　凌晨一分　　<span id="endNeedle">TIDE 100.1</span></p>'+
    '<div class="rListen">'+button('tuneIn','继续收听','music')+button('saveMaster','保存 WAV','save')+'</div>'+
    button('again','重返舞会　·　结局 '+g.profile.tideBest.filter(Boolean).length+' / 4','retry','primary')+button('resume','回到南岸码头','compass','simple')
  }
  if(panel==='result'&&r.receipt){
   const next=(r.track+1)%fares.length
   content=receiptHTML(r.receipt,r.pay)+button('fare-'+next,'下一位 · '+fares[next].name,'car','primary')+
    '<div class="fareActions">'+button('again','同一位','retry')+button('ticket','保存车票','camera')+'</div>'+
    button('resume','回到城市','compass','simple')
  }
  if(panel==='confirmReplay')content=section('重玩故事','REPLAY')+'<p>主线将回到第一章。车库、现金、成就和个人纪录会保留。</p>'+button('replayOK','从第一章开始','play','primary')+button('jobs','取消','back')
  if(panel==='importOK')content=section('使用导入的进度？','SAVE DATA')+'<p>将替换此浏览器的现有进度。你可以先返回设置导出备份。</p>'+button('loadOK','使用导入存档','save','primary')+button('options','取消','back')
  if(panel==='importFail')content=section('无法读取存档')+'<p>请选择从本游戏导出的 JSON 文件。原来的进度已保留。</p>'+button('options','返回','back')
  if(panel==='noSave')content=section('浏览器未开放本地存储')+'<p>仍可正常游玩。离开前，请在设置中手动导出进度。</p>'+button('resume','知道了','check','primary')
  el('modal').innerHTML='<article class="dialog">'+content+'</article>'
 }
 private kitchen(h:Shift){
  const a=this.g.profile,s=h.stall
  let body=''
  if(h.phase==='intro'){
   body='<p>'+s.greeting+'</p><p>按提示依次完成步骤，数字键或点击均可。38 秒内交出 6 单达标。连续完成有小费，按错扣 1.5 秒。</p>'+
    button('cook','开始帮厨　Enter','play','primary')+
    button('meal','品尝招牌菜　'+cash(s.price),'bolt','secondary',a.money<s.price)+
    '<small>用餐可在漫游驾驶时加快氮气回充，持续三分钟。</small>'
  }else if(h.phase==='result'){
   body='<p>'+(h.served>=orderTarget?'打烊！你已经能独当一面了。':'打烊收摊，再练一班就能更熟了。')+'</p>'+
    '<div class="shiftStats"><span>完成<b>'+h.served+' 单</b></span><span>最佳连单<b>× '+h.longest+'</b></span><span>失误<b>'+h.errors+'</b></span></div>'+
    '<p>工钱与小费　'+cash(h.pay)+(h.bonus?'<br>集章奖金　'+cash(h.bonus):'')+'</p>'+
    button('cook','再来一班　Enter','retry','primary')
  }else{
   body='<div class="shiftStats"><span>剩余<b id="cookTime"></b></span><span>完成<b id="cookCount"></b></span><span>连单<b id="cookChain"></b></span></div>'+
    '<div class="cookTrack"><i id="cookFill"></i></div><div id="recipeName"></div><div id="recipe"></div>'+
    '<div class="prep">'+s.steps.map((t,i)=>button('prep-'+i,key(String(i+1))+t,undefined,'secondary')).join('')+'</div><div id="shiftNote"></div>'
  }
  el('modal').innerHTML='<article class="kitchen dialog"><div class="dishCover">'+dish(h.id)+'<div><b>'+s.dish+'</b><small>'+s.english+'</small></div></div><div class="worktop">'+section(s.name,s.district+'　/　'+cash(a.money))+body+button('resume',h.phase==='cooking'?'放弃本班':'回到街头','back','simple')+'</div></article>'
  if(h.phase==='cooking')this.order(h)
 }
 order(h:Shift){
  html('cookTime',h.time.toFixed(1)+'s');html('cookCount',h.served+' / '+orderTarget);html('cookChain','× '+h.streak)
  el('cookFill').style.transform='scaleX('+clamp(h.time/shiftLength)+')'
  html('recipeName','订单 #'+pad(h.served+1)+'　'+h.stall.orders[h.variant])
  html('recipe',h.recipe.map((n,i)=>'<span class="'+(i<h.step?'made':i===h.step?'nextPrep':'')+'">'+(i<h.step?'✓':n+1)+'</span>').join(''))
  html('shiftNote',h.flash>0?h.miss?'<b>步骤不对　−1.5 s</b>':'出餐！　连单 × '+h.streak:'下一步　'+h.stall.steps[h.recipe[h.step]])
 }
 setupTouch(){
  const act=(id:string,label:string,symbol?:Icon)=>'<button data-key="'+id+'" class="touch touch'+id+'">'+(symbol?icon(symbol):label)+'</button>'
  el('controls').innerHTML='<div class="touchTop">'+button('menu','','pause','touch')+button('atlas','','map','touch')+button('photo','','camera','touch')+button('jobs','','flag','touch')+act('KeyV','视角')+'</div><div class="touchLeft">'+act('KeyX','潜行')+act('KeyJ','脉冲')+act('KeyA','', 'back')+act('KeyD','','next')+'</div><div class="touchRight">'+act('KeyE','互动')+act('KeyF','上下车')+act('KeyR','','retry')+act('Space','手刹')+act('ShiftLeft','','bolt')+act('KeyS','刹车')+act('KeyW','油门')+'</div>'
 }
 touch(mode:string,stealth=false,sport=false,rescue=false){
  const rail=this.g.rail,ride=!!this.g.ride||!!rail?.aboard,bus=!!this.g.job?.bus
  const fly=this.g.flight,deck=this.g.p.deck
  el('controls').classList.toggle('flight',!!fly)
  el('controls').classList.toggle('passenger',ride)
  el('controls').classList.toggle('ccRider',!!this.g.cable)
  el('controls').classList.toggle('coach',bus)
  el('controls').classList.toggle('sport',sport)
  const bike=this.g.p.bike
  document.querySelector<HTMLElement>('.touchLeft')!.classList.toggle('walking',mode==='foot'&&!fly&&!this.g.soar||bike||!!this.g.wake)
  document.querySelector<HTMLElement>('.touchLeft')!.classList.toggle('stealth',stealth||!!this.g.wake||this.g.canWave||!!this.g.heat)
  const txt=(id:string,t:string)=>{const b=document.querySelector<HTMLElement>('[data-key="'+id+'"]');if(b)b.textContent=t}
  txt('KeyF',deck?'下楼':rescue?'悬停':mode==='heli'?'降落':mode==='boat'?'靠岸':mode==='car'?'下车':'上车')
  txt('KeyX',bike?'抬轮':'潜行')
  txt('KeyJ',this.g.canWave?'挥手':this.g.heat?'残影':'脉冲')
  txt('Space',fly?(fly.opened?'拉平':'开伞'):sport?'投篮':mode==='heli'?'爬升':mode==='foot'?'跳跃':bike?'后刹':'手刹')
  txt('KeyW',fly?(fly.opened?'前进':'俯冲'):mode==='foot'||mode==='heli'?'前进':'油门');txt('KeyS',fly?(fly.opened?'减速':'抬头'):mode==='foot'||mode==='heli'?'后退':'制动')
  txt('KeyE',ride?(this.g.ride?.canExit?'下车':this.g.ride?.requested?'取消':'按铃'):bus?'开门':sport?'点投':mode==='heli'?'下降':'互动')
  txt('KeyV',ride?'换座':'视角')
  const ski=this.g.wake
  if(ski){
   txt('KeyF','回岸');txt('KeyE',ski.finished?'记录':ski.free?'换景':ski.manual?'领航':'手动')
   txt('KeyX','花式');txt('KeyJ','起跳');txt('KeyW',ski.go?'油门':'出发')
   txt('KeyS','制动');txt('Space','压弯')
  }
  const a=this.g.soar
  if(a){
   txt('KeyF','退出');txt('KeyE',a.finished?'记录':a.free?a.go?'环视':'出发':a.pilot?'手动':'领航')
   txt('KeyW',a.go?'俯冲':'起飞');txt('KeyS','抬翼');txt('Space',a.go?'刹翼':'起飞')
  }
  const sprint=document.querySelector<HTMLElement>('[data-key="ShiftLeft"]')
  if(sprint){
   if(this.g.p.bicycle)sprint.textContent='冲刺'
   else sprint.innerHTML=icon('bolt',22)
  }
  if(this.g.p.bicycle){txt('KeyW','踩踏');txt('Space','急刹')}
  if(this.g.cycle){txt('KeyF','退赛');txt('KeyE','响铃')}
  if(this.g.trip){txt('KeyF','退出');txt('KeyE',this.g.trip.auto?'手动':'领航')}
  if(this.g.cable){txt('KeyE','直达');txt('KeyW','快放');txt('KeyV','视角')}
  if(this.g.lab){txt('KeyE','辅助');if(!this.g.lab.race){txt('KeyS','倒车');txt('KeyW','前进')}}
  if(rail){
   txt('KeyF','换向');txt('KeyX','快进')
   txt('KeyE',rail.aboard?(rail.request?'取消':'下车'):rail.waiting?'取消':'候车')
  }
 }
}
