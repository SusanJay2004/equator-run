import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Quaternion} from 'three'
import {arrangeTables,tableBeat} from '../Sim/conversation'
import type {Walker} from '../../src/sg/parade'
import {Residents} from '../Sim/residents'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'

const person=(seed:number,x:number,z:number,yaw:number):Walker=>({
 x,y:.035,z,yaw,seat:.46,seed,phase:.19,look:0,speed:0,style:seed%16
})

test('only opposite diners form pairs, and greetings take priority',()=>{
 const a=person(1411,0,.78,0),b=person(1442,0,-.78,Math.PI)
 const others=[person(3,1,.787,0),person(4,2,.787,0),person(9,-2,-.78,Math.PI)]
 others[2].phone=true
 assert.equal(arrangeTables([a,b,...others]),1)
 for(const p of others)assert.equal(tableBeat(p,1),undefined)
 let first=0,second=0,nods=0,gesture=0
 for(let j=0;j<2400;j++){
  const t=j/120,one=tableBeat(a,t)!,two=tableBeat(b,t)!
  assert.equal(one.focus.x,b.x)
  assert.ok(one.focus.y>1.11&&one.focus.y<1.46)
  assert.deepEqual(tableBeat(a,t),one)
  assert.ok(one.speech*two.speech<.001)
  if(one.speech>.38)first++
  if(two.speech>.38)second++
  if(Math.abs(two.nod)>.046)nods++
  if(one.hand>.52)gesture++
 }
 assert.ok(first>340&&second>340&&gesture>60&&nods>24)
 a.response={kind:'hello',age:.57} as Walker['response']
 assert.equal(tableBeat(a,2),undefined)
 assert.equal(tableBeat(b,2),undefined)
 a.response=undefined
 b.x+=5
 assert.equal(tableBeat(a,2),undefined)
})

test('the elbow and wrist stay within reach with no cuts across handovers',()=>{
 const a=person(331,0,.731,0),b=person(226,0,-.73,Math.PI)
 arrangeTables([a,b])
 const eyes=new Vector3(1.5,1.4,1.2),look=new Vector3(-.99,0,-.1)
 const crowd=new Residents()
 let reach=0,low=1e3,high=-1e3,speed=0,prior:Vector3|undefined,vowels=0
 for(let j=0;j<1200;j++){
  const data=crowd.draw([[a]],eyes,look,[0,0,0],j/60,1,2,54)
  assert.ok(data.every(Number.isFinite))
  const beat=tableBeat(a,j/60)!
  const offset=28+(beat.side===1?9:5)*7
  const rot=new Quaternion().fromArray(data,offset+3)
  const elbow=new Vector3().fromArray(data,offset)
  const wrist=new Vector3(0,0,-23.2).applyQuaternion(rot).add(elbow)
  if(prior)speed=Math.max(speed,wrist.distanceTo(prior))
  reach=Math.max(reach,wrist.x)
  low=Math.min(low,wrist.z)
  high=Math.max(high,wrist.z)
  vowels=Math.max(vowels,data[11])
  prior=wrist
 }
 assert.ok(high-low>17&&reach<39&&speed<3.3&&vowels>.21,JSON.stringify({low,high,reach,speed,vowels}))
})

test('seating in the shipped island catalogue is eligible without storing transient state',()=>{
 const src=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData','Hosts.json')
 const hosts=JSON.parse(readFileSync(src,'utf8'))
 const before=JSON.stringify(hosts)
 const n=hosts.reduce((v:number,t:{people:Walker[]})=>v+arrangeTables(t.people),0)
 assert.equal(JSON.stringify(hosts),before)
 console.log({pairs:n})
 assert.ok(n>=10)
})
