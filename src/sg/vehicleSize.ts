export interface Envelope{
 model:number
 half:number
 beam:number
 front:number
 back:number
 height:number
 belt:number
 roof0:number
 roof1:number
 glass0:number
 glass1:number
 shoulder:number
 radius:number
 tail:number
 sill:number
 track:number
}
export function dimensions(id:number):Envelope{
 const [half,beam,front,back,height,belt,glass0,roof0,roof1,glass1,shoulder,radius,tail,sill]=
  id===8?[5.94,1.264,-3.73,3.61,4.283,1.023,-5.849,-5.734,5.702,5.826,1.116,.506,1.194,.172]:
  id===7?[2.78,.992,-1.694,1.73,2.24,1.157,-2.231,-1.548,2.35,2.629,1.201,.37,1.127,.226]:
  id===1?[2.371,.989,-1.476,1.386,1.742,1.09,-1.212,-.516,1.7,2.27,.948,.39,1.053,.241]:
  id===2?[2.056,.884,-1.251,1.209,1.446,.916,-1.201,-.425,1.224,1.934,.804,.329,.967,.137]:
  id===4?[2.32,.935,-1.424,1.404,1.351,.815,-1.126,-.468,.693,1.48,.735,.341,.812,.159]:
  id===15?[2.49,.971,-1.425,1.42,1.54,1.041,-1.33,-.437,1.554,2.326,.833,.362,.895,.166]:
  id===16?[2.312,.95,-1.48,1.421,1.622,1.003,-1.322,-.459,1.27,2.146,.869,.368,1.032,.212]:
  id===17?[2.375,1.016,-1.407,1.46,1.287,.793,-1.241,-.245,.586,1.76,.649,.344,.824,.109]:
  [2.343,.938,-1.39,1.407,1.416,.923,-1.318,-.384,.82,1.85,.787,.338,.873,.142]
 return {model:id,half,beam,front,back,height,belt,roof0,roof1,glass0,glass1,shoulder,radius,tail,sill,track:beam-(id===8?.178:.133)}
}

// Solid bumper, low bodywork and roof heights in metres. Ignore the
// folding mirrors. Compared against the real meshes by sgClearance.
// Passenger cars, fleet taxis and vans share one physical shell on entry.
const city:Record<number,number[]>={
 1:[2.487,1.033,1.78],2:[2.172,.911,1.458],4:[2.424,.977,1.355],
 5:[2.461,.985,1.59],6:[2.461,.984,1.561],7:[2.897,1.038,2.245],
 9:[1.071,.417,1.65],
 8:[6.158,1.32,4.365],14:[2.461,.972,1.43],15:[2.607,1.001,1.55],
 16:[2.43,.995,1.66],17:[2.493,1.047,1.3]
}
const showroom:Record<number,number[]>={
 0:[2.516,1.055,1.29],3:[2.558,1.065,1.289],12:[2.47,1.05,1.38]
}
export function playerSize(id:number){return showroom[id]??city[id]??showroom[0]}
export function footprint(model:number){
 const [half,width]=city[model]??playerSize(model)
 return [half,width]
}
const profile=Array.from({length:18},(_,id)=>dimensions(id))
export function streetRadius(id:number){return id===9?.31:(profile[id]??profile[14]).radius}
