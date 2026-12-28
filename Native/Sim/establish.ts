import type {Driver} from './driver'
type Vector=[number,number,number]
const view=(name:string,eye:Vector,heading:number,pitch:number,fov:number,hour:number,
 weather:'clear'|'cloud'|'rain'|'after'|'mist',truck:Vector,pan=0,tilt=0)=>({
  name,eye,heading,pitch,fov,hour,weather,truck,pan,tilt
})

// Survey positions in metres east, south and up. Track from -truck to
// +truck in right, forward, up, centred on the reference photograph.
// 870.. are offscreen replay IDs. They never change a player camera.
export const views=[
 view('Straits',[269,-48,21],112.7,4.9,70,7.33,'clear',[15,24,11],-2,-1.7),
 view('Merlion',[281.077,-102.453,3.054],188.869,5.001,68,11.85,'clear',[2.12,1.58,.82],-8.65,-2.55),
 view('Gateway',[-3444.54,3227.19,2.73],137.92,8,64,9.28,'clear',[-3.92,1.41,.746],6.36,-1.51),
 view('Hive',[-18796.67,-6289.45,50.26],-50.38,-7.1,70,15.83,'clear',[6.67,2.61,3.37],-6.2,-3.21),
 view('RainVortex',[15347.47,-8188.32,6.91],-51.6,19,88,12.45,'clear',[3.6,3.46,1.45],-6.8,5.1),
 view('UniversityTown',[-8882,-2151.5,34.7],122.7,-5.2,73,16.74,'clear',[-4.76,3.39,3.95],6.7,-4.57),
 view('KoonSeng',[5610.05,-2674.34,2.35],-61,10,71,15.2,'clear',[1.58,-.37,.254],-4.1,-2.22),
 view('Bussorah',[863.4,-1705.5,2.05],-38,6,72,17.16,'clear',[-.87,4.24,.131],2.41,1.52),
 view('Sultan',[855.05,-1717.69,1.727],-35.9,6,78,18.72,'after',[.53,5.86,.31],-1.99,2.1),
 view('Pagoda',[-794.13,319.8,1.87],-60.2,8,77,19.54,'after',[.43,5.16,.281],-1.53,-2.31),
 view('Chinatown',[-818,503,2.07],-84,18,75,17.4,'after',[.52,3.17,.226],-.64,-7.34),
 view('Kerbau',[-113.33,-2307.68,2.245],-31,13,78,9.9,'clear',[.573,.235,.396],-8.92,-3.66),
 view('LittleIndia',[-114.688,-2129.34,3.12],22,6,79,10.1,'clear',[1.43,7.71,-1.2],-1.96,4.16),
 view('Orchard',[-2216.543,-2091.85,13.4],119,6,77,21.1,'rain',[.017,7.17,.867],-7.6,2.1),
 view('Clarke',[-712,-338,3.36],-24,6,75,19.63,'after',[1.47,1.86,.57],-4.9,-1.8),
 view('LauPaSat',[-202,634,2.74],33,9,76,18.48,'after',[1.62,2.71,.639],-3.2,-1.21),
 view('Raffles',[65,279,2.71],18,12,78,17.23,'after',[.67,3.19,.91],-2.61,6.46),
 view('Bay',[297,-41,31.2],115,8.1,68,22.22,'clear',[7.62,5.13,3.84],-2.3,-1.7),
 view('Mist',[1493,307,2.61],41,15,77,9.46,'clear',[1.7,3.24,.712],-3.71,6.9),
 view('Haji',[740,-1695,2.16],-15,8,76,18.93,'after',[.025,2.67,.101],-4.4,-2.89),
 view('Grove',[-4068,-3305,5.57],-18,4,74,7.82,'mist',[1.54,3.28,.733],-2.61,4.8),
 view('Porcelain',[-803.68,314.35,1.592],-149,-3,72,19.63,'after',[1.16,.25,.173],-9.47,-.153),
 view('Souvenirs',[-801.95,315.34,1.516],-22,-4,74,17.69,'after',[.647,2.65,.117],-11.76,1.47),
 view('EveningTea',[855.05,-1717.69,1.39],79,-1,70,19.18,'after',[1.748,.46,.231],-16.21,-2.378),
 view('Kopi',[860.91,-1709.59,1.211],-122,-.47,63,14.02,'clear',[1.37,.44,.31],-13,-3.49),
 view('Canopy',[841.49,-1736.27,1.934],141,3,69,19.76,'rain',[.55,6.59,.29],1.983,-1.11),
 view('Smith',[-850.84,419.79,1.724],78,3,77,19.22,'after',[-.17,3.04,.27],-8.71,-1.74),
 view('Fan',[-799.34,316.83,1.41],-149,-1,65,12.4,'clear',[.703,.476,-.09],-15.24,2.13),
 view('Royal',[851.53,-1722.55,1.724],-35.6,9,78,8.43,'after',[.12,5.41,-.59],-3.56,1.08),
 view('Moon',[-809.76,310.88,1.617],116,3,73,20.46,'after',[-.46,8.08,.311],3.86,1.78),
 view('Chai',[853.677,-1719.584,1.213],54.11,-4.24,45,18.946,'after',[.372,.247,-.044],-3.02,1.434),
 view('Orchids',[-798.996,317.023,1.455],-150.3,-3.44,48,16.96,'after',[.551,.366,.141],-8.47,-3.1),
 view('Paper',[-813.535,308.73,1.592],-150.31,-6,52,19.61,'after',[-.513,.278,.143],8.21,-2.36),
 view('BlueHour',[363,7,48.7],116,1,78,19.421,'after',[16.72,31.37,9.41],-2.671,-2.07),
 view('AcrossTheBay',[1276,248,78.73],-52.7,-4,84,19.316,'after',[-28.52,33.18,-7.44],3.27,.47),
 view('BayCircuit',[211,-1,39.4],112.9,9.3,79,23.11,'clear',[-14,11.95,-8.27],-.61,1.26),
 view('AfterDark',[-201.3,622.1,2.34],25.6,9.4,86,20.71,'rain',[.43,4.57,-.671],3.21,-1.95)
]
const rad=Math.PI/180

export function approach(g:Driver,take:number){
 const v=views[take-870]
 if(!v)return
 const [x,z]=v.eye,point={x,z},yaw=v.heading*rad
 const sky=g.i.sky
 sky.weather=v.weather
 sky.setTime('hold',v.hour)
 if(!g.enter({point,yaw,mode:'foot'})&&!g.enter({point,yaw,mode:'heli',y:v.eye[2]}))
  throw Error('No camera base at '+v.name)
}

export function establish(lens:Float64Array|Float32Array,take:number,step:number){
 const v=views[take-870]
 if(!v)return false
 const u=Math.max(-1,Math.min(1,(step-228)/152)),p=u*(1.5-.5*u*u)
 const [x,z,y]=v.eye,[right,forward,rise]=v.truck
 const c=Math.cos(v.heading*rad),s=Math.sin(v.heading*rad)
 const vertical=2*Math.atan(Math.tan(v.fov*rad*.5)*9/16)/rad
 lens.set([-100*(z+p*(s*right-c*forward)),100*(x+p*(c*right+s*forward)),
  100*(y+p*rise),(v.heading+p*v.pan)*rad,(v.pitch+p*v.tilt)*rad,0,vertical])
 return true
}
