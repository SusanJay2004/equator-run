import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {CoverField} from '../../src/sg/coverField'
import {Atlas,Elevation} from '../../src/sg/atlas'
const raw=(name:string)=>new Uint8Array(gunzipSync(fs.readFileSync('assets/'+name))).buffer
export const loadCity=(open=true)=>{
 const a=new Atlas(raw('singapore.sgmap'),new Elevation(raw('relief.sgh')))
 a.vegetation=new CoverField(raw('vegetation.sgv'))
 return open?a.passages(raw('passages.sgp')):a
}
