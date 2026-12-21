// Short field notes while city geometry is prepared. A loading card
// only names controls that will still exist when its destination opens.
type Card=[art:string,kicker:string,title:string,lines:string[]]
const amber:Card=['amber-mile','BEACH ROAD　/　AMBER MILE','金阶里',[
 '南门进去就是食街。穿过两座大钟，北门外有长途客车。',
 '小地图上，绿线标出能搭乘的扶梯。两侧的升降机可以直达屋顶花廊。',
 '按 E 翻看楼层指南。去二楼调校大钟，或者上三楼打弹珠。'
]]
const pins:Card=['amber-mile','AMBER MILE　/　03','一角钟摆',[
 '长按空格蓄力，松开发射。用 A、D 或左右方向键击球。',
 '点亮 ABC 三盏钟灯，或撞齐四块铜片。18 秒内打进金环，就能同时打三颗球。',
 '晃台有用，别连着晃。三球拿下 38,000 分，赢一份额外奖金。'
]]
const river:Card=['quay-cut','CLARKE QUAY　/　96.2 FM','沿河走走',[
 '走过朱桥，在河对岸的伞廊里找一家老照相馆。',
 '舞厅就在西岸。越靠近门口，越能听清鼓点。',
 '想坐船？到木栈桥的售票亭，挑一卷喜欢的胶片。'
]]
const booth:Card=['quay-cut','WAKE HOUSE　/　120 BPM','不眠仓库',[
 '点一张唱片放到备用唱机，再把推子推向那一边。',
 '每轮最后八拍，跟着亮灯按加花。推错了还能换回来。',
 '演出结束，带上这段混音去兜风。车载电台在 96.2。'
]]
const sail:Card=['afterglow','SINGAPORE RIVER　/　WEST PIER','南风号',[
 '导览自动取景。指针走到中线的一刻，按下快门。',
 '晨航右舷能看到水獭。仔细看，有一只刚捉到鱼。',
 '错过一张？按重拍就能回到这一段，留下拍得更好的那次。'
]]
const fire:Card=['swift','CENTRAL DISTRICT　/　SWIFT 42','火线来电',[
 '开出车库后可以开启辅助驾驶。想接管方向，随时转向或刹车。',
 '看风向，水柱会落在准星下方或侧面。沿着窗框慢慢修正。',
 '先灭火，再将吊篮移到窗边。注意看屋檐下有没有一对小耳朵。'
]]
const coast:Card=['eastwind','KATONG　/　JOO CHIAT','东岸来信',[
 '在如切和加东交界的店屋外走一圈，看看哪一扇窗最合你的心意。',
 '丽华戏院还亮着灯。三部片子都在等一个替身司机。',
 '骑边车、挥羽拍、踏单车。打开街区手册，找今晚的去处。'
]]
const isle:Card=['isleprint','STAR SAND　/　SOUTH COAST','星沙岛',[
 '去海边可以开过跨海桥，也可以从高处坐缆车过去。',
 '双桅灯塔边的风适合滑翔。飞进上升气流，能把高度找回来。',
 '月贝滩有一片浅水，放慢脚步往海里走，就能开始游泳。'
]]
const jet:Card=['jetsprint','STAR SAND　/　JET SPRINT','破浪',[
 '走内线会快一点，但别把弯切得太早。',
 '驶上斜坡时，留意下一个浮标门在什么方向。',
 '完成一圈后，试着追自己的航迹。'
]]
const city:Card=['cover','MARINA BAY　/　SINGAPORE','雨后的滨海湾',[
 '按 M 打开地图，点选一个目的地，沿着导航去看看。',
 '停好车按 F 下车。走进河边的舞厅，或者走上过街桥看看夜景。',
 '按 P 打开相机。切换光线和天气，拍一张自己的城市明信片。'
]]
const road:Card=['nightwatch','EQUATOR RUN　/　NIGHT SHIFT','出发上路',[
 '新加坡靠左行驶。转弯前先收油，出弯后再加速。',
 '开车时切换视角，可以坐进右舵驾驶室。后视镜里有真实车流。',
 '打开地图，找到车行。把车停进维修工位，就能恢复车况。'
]]
function arrival(kind:string,visit:string,island:number):Card{
 if(kind==='amber')return visit==='pins'?pins:amber
 if(kind==='quay')return visit==='boat'?sail:visit==='mix'||visit==='take'?booth:river
 if(kind==='ember')return fire
 if(kind==='katong')return coast
 if(kind==='cable'||kind==='beach'||kind==='island')return island>=20?jet:isle
 if(['story','chase','nightcab','dash','cinema','challenges'].includes(kind))return road
 return city
}
const pick=(id:string)=>document.getElementById(id)!
export function arrivalCard(kind:string,page='',island=-1){
 const [image,en,cn,notes]=arrival(kind,page,island)
 const el=pick('loading')
 el.dataset.art=image
 pick('loadTitle').textContent=cn
 pick('loadEn').textContent=en
 for(const [i,text] of notes.entries())pick('loadNote'+i).textContent=text
 pick('loadProgress').textContent='打开收音机'
 pick('loadfill').style.width='4%'
}
