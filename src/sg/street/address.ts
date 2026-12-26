import type {Atlas} from '../atlas'
import type {Waypoint} from '../places'
import {doorsAround,placeOf,roomLabel,type Place} from '../doorways'

// Stable public links point at individual doors, even for chains with many
// outlets. Recheck the name, business type and position on the loaded map.
const visits:[string,string,Place,number,number][]=[
 ['kopi','KOPI LAB','cafe',-447.51,859.67],
 ['noir','NOIR','restaurant',-435.44,903.39],
 ['south-pier','SOUTH PIER','fashion',-405.29,894.55],
 ['solstice','SOLSTICE','apothecary',-395.85,879.19],
 ['bookshop','远洋书局','bookshop',-391.13,871.51],
 ['relay','RELAY','tech',-418.63,871.78],
 ['studio','照相馆','gallery',-426.36,889.15],
 ['botanic-63','BOTANIC  63','apartment',-314.97,1247.57],
 ['robinson-77','ROBINSON 77','lobby',-398.44,883.40],
 ['edge-hotel','EDGE HOTEL','hotel',-481.39,846.51]
]

export function readAddress(id:string):Waypoint|undefined{
 if(!id.startsWith('inside-'))return
 const match=visits.find(row=>row[0]===id.slice(7))
 if(!match)return
 const [,title,place,x,z]=match
 return {id,title,group:'街边',mode:'foot',en:roomLabel[place],x,z}
}

export function locateAddress(atlas:Atlas,t:Waypoint){
 const expected=readAddress(t.id)
 if(!expected||t.x!==expected.x||t.z!==expected.z||t.title!==expected.title)return
 return doorsAround(atlas,t,.025).find(d=>d.title===t.title&&roomLabel[placeOf(d)]===expected.en)
}
