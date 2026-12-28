import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {Atlas,Elevation} from '../../src/sg/atlas'
import {CoverField} from '../../src/sg/coverField'
import {readProfiles} from '../../src/sg/profiles'

export const surveyFiles=['singapore.sgmap','relief.sgh','vegetation.sgv','grades.sgg','passages.sgp']
export function cityMap(folder:string){
 const unpack=(id:number)=>{
  const gz=readFileSync(join(folder,surveyFiles[id]))
  return new Uint8Array(gunzipSync(gz)).buffer
 }
 const a=new Atlas(unpack(0),new Elevation(unpack(1)))
 a.vegetation=new CoverField(unpack(2))
 a.profiles=readProfiles(unpack(3),a.streets.length)
 return a.passages(unpack(4))
}
