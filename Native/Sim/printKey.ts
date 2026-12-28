import {type Entrance,type Place} from '../../src/sg/doorways'

// Flat numbers belong to each lift bank. The public signs in a shop are
// shared by branches of that business, the fixtures still vary by address.
export function printKey(d:Entrance,place:Place){
 if(place==='apartment')return 'flat/'+d.floor
 return place+'/'+d.title+((place==='hotel'||place==='lobby')?'/'+d.floor:'')
}
