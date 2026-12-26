import type {Tower} from './atlas'

export const CHINATOWN=1,KAMPONG=2,KATONG=3,LITTLE_INDIA=4,QUAYS=5
export function district(x:number,z:number){
 if(x< -527&&x> -1821&&z>46&&z<1107||x> -679&&x< -254&&z>197&&z<898)return CHINATOWN
 if(x>516&&x<1425&&z< -1414&&z> -2248)return KAMPONG
 if(x>4279&&x<6921&&z< -1633&&z> -3677)return KATONG
 if(x> -538&&x<972&&z< -1917&&z> -3415&&x*.664+z< -1892)return LITTLE_INDIA
 if(x> -1383&&x< -89&&z> -663&&z<13)return QUAYS
 return 0
}
export const oldStreet=(t:Tower)=>t.form===1&&(
  t.x< -461&&t.x> -1550&&t.z> -380&&t.z<951||
  t.x>33&&t.x<1715&&t.z< -943&&t.z> -3404||
  t.x>3940&&t.x<7100&&t.z< -1220&&t.z> -3390)
export function houseKind(t:Tower){
 if(t.arcade===1||t.h<3.606||t.h>18.4||t.base>5.42||t.part||t.right-t.left>51||t.bottom-t.top>51)return 0
 const ward=district(t.x,t.z)
 // Several blocks of Pagoda Street are mapped as a single shared terrace.
 if(ward===CHINATOWN&&(t.id===300380459||t.id===479156287||t.id===504562059||t.id===47298566))return ward
 if(t.h<5.317&&ward!==KAMPONG)return 0
 if(t.form===1||ward>0&&t.form===6&&(t.right-t.left)*(t.bottom-t.top)<512)return ward
 return 0
}
