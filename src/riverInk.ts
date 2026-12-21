import {godowns} from './riverPlan'

// A six-row extension to the main board atlas. Each area is drawn once at
// startup and all the displays remain part of their normal street batches.
const waymarks=[
 ['南风河艇','NAN FONG  •  RIVER LAUNCHES'],['不眠仓库','WAKE HOUSE'],['潮生会馆','RIVER SOCIETY   1918'],
 ['克拉码头','CLARKE QUAY'],['云灯街','LANTERN LANE'],['南风号','NAN FONG'],['朱 桥','VERMILION BRIDGE'],
 ['青 桥','JADE BRIDGE'],['码头一号','PIER    01'],['末班船','LAST DEPARTURE   00 45'],
 ['现场音乐','LIVE    SESSIONS'],['夜市','NIGHT MARKET'],['上岸处','ARRIVALS'],['邮船局','STRAITS MAIL'],
 ['潮水','TIDELINE  •  96.1'],['开场','DOORS OPEN    21 00'],
 ['云灯街 ↑','LANTERN LANE'],['← 南风河艇','RIVER CRUISE'],['朱桥 →','BRIDGE   № 1'],['进站 ↑','E02   •   MRT']
]
const palettes=[
 ['#9e2422','#fcf1c1'],['#093934','#ffc355'],['#ffe5b9','#9c3320'],['#20334a','#fff1be'],
 ['#521542','#ffafb4'],['#044a56','#ffedf3'],['#cc4e20','#fdf1d2'],['#151e36','#97f8e7'],
 ['#141d2c','#ff857a'],['#1e6758','#e8f7c9'],['#f5a836','#1e181d'],['#46345b','#ffe7e7']
]

export function riverInk(g:CanvasRenderingContext2D){
 const titles=[...godowns.map(b=>[b.sign,b.trade]),...waymarks]
 const barlow='"Barlow Condensed","Microsoft YaHei",Arial,sans-serif'
 const kai='"STKaiti","KaiTi",serif'
 for(const [i,[zh,en]] of titles.entries()){
  const dark=i===29||i===38||i===43||i===18||i===26
  const way=i>=44
  const [base,ink]=way?['#15594f','#fbf0d8']:dark?['#16142c','#ff8379']:palettes[([1,4,0,3,7,9,11,2,0,5,8,3,5,4,1,6,7,2][i]??i*7)%palettes.length]
  const type=way||i<8||i>=28&&i!==29||i%3===0?0:dark||i%2?1:2
  g.save()
  g.translate(i%8*512,2048+Math.floor(i/8)*128)
  g.fillStyle=base;g.fillRect(0,0,512,128)
  g.strokeStyle=g.fillStyle=ink
  g.textAlign='center';g.textBaseline='middle';g.lineWidth=2.4
  if(type===0){
   g.strokeRect(9,9,494,110)
   for(const x of [17,481])for(const y of [17,97])g.fillRect(x,y,14,14)
   g.font='900 68px '+(way?barlow:kai)
   g.fillText(!way?Array.from(zh).join(' '):zh,256,48,412)
   g.font='bold 25px '+barlow;g.fillText(en,256,97,445)
  }else if(type===1){
   if(dark){g.shadowBlur=8;g.shadowColor=ink;g.strokeRect(10,10,492,108)}
   g.font='900 italic 73px '+barlow
   g.fillText(en,255,49,437)
   g.font='900 28px '+barlow;g.fillText(Array.from(zh).join('  '),256,95,268)
   for(const x of [41,371])g.fillRect(x,93,101,3)
  }else{
   for(const y of [11,117])g.fillRect(13,y,486,3)
   g.font='900 50px '+kai;g.fillText(zh,99,63,145)
   g.fillRect(187,28,3,72)
   g.font='900 57px '+barlow;g.fillText(en,343,65,273)
  }
  g.restore()
 }
}
