import type {Place} from './eastLots'
import type {UV} from './geometry'

export const plates=[
 ['九层糕','KUEH LAPIS',5,0xe15044,'层层蒸熟，再从边角轻轻揭起。','椰浆','米浆','斑斓','叠蒸'],
 ['炭火乌打','OTAK-OTAK',4,0x136556,'打开烫手的叶包，先闻到炭火香。','鱼泥','香料','叶包','炭烤'],
 ['青柠甘蔗汁','CANE & LIME',3,0x226b79,'甘蔗过两次压辊，最后挤进一点酸柑。','压蔗','过滤','添冰','酸柑'],
 ['椰浆饭','NASI LEMAK',7,0xa1332e,'脆花生和小鱼干，刚好配一口叁巴。','香饭','鸡翅','配菜','叁巴'],
 ['水粿','CHWEE KUEH',4,0x994222,'热腾腾的米粿，趁菜脯还脆，赶快吃。','调浆','入模','蒸透','菜脯'],
 ['辣椒螃蟹','CHILLI CRAB',28,0x991d29,'留一颗金黄小馒头，蘸盘底的酱。','爆香','炒蟹','淋汁','馒头']
] as const
export const plateArt=(i:number):UV=>{
 const u=.33333333*(i%3),v=1-Math.floor(i/3)*.5
 return [u+.004,(v-.495)*8/11+3/11-1,u+.329,(v-.006)*8/11+3/11-1]
}
export const plateName=(i:number):UV=>{
 const u=i%3/3,v=-(1024+Math.floor(i/3)*192)/1408
 return [u+.002,v-.134,u+.331,v-.001]
}
export const tableRow=[-29,-20.8,-12.6,-4.4,4.4,12.6,20.8,29]
export const truss=[-38.27,-25.65,-15.141,0,15.141,25.65,38.27]
export const columns=[-46.264,-22.451,-9.621,9.621,22.451,46.264]
export function marketVolumes(q:Place){
 q(0,0,97,83,15.487,7.24)
 for(const x of columns)for(const z of truss)q(x,z,.496,.516,7.47)
 for(const z of tableRow)for(const s of [-1,1]){
  const x=s*14.237
  // The cook has a corridor between their counter and the rear shelves.
  q(x+s*.779,z,2.951,7.652,4.26)
  q(x-s*1.992,z,.889,7.636,1.314)
  q(x,z,5.202,7.677,4.413,2.863)
  q(4.2*s,z,2.168,2.162,1.307)
 }
 for(const x of [-36.112,36.112])for(const z of [-27.62,-16.413,-5.107,5.107,16.413,27.62]){
  q(x,z,5.497,8.768,4.51)
 }
}
