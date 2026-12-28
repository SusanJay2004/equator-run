import test from 'node:test'
import assert from 'node:assert/strict'
import {wire,request,marker} from '../Sim/wire'
import {StorageSlot} from '../Sim/saveSlot'
import {join} from 'node:path'
import {rmSync,mkdtempSync,writeFileSync,readFileSync} from 'node:fs'
test('a Windows frame has a length and aligned binary pose data after UTF-8 Chinese strings',()=>{
 const nums=new Float32Array([1,3,7,-2.5,8,14])
 const bytes=wire({a:'林岚 · 罗敏申路',n:12},[nums,nums.subarray(2,5)])
 assert.equal(bytes.readUInt32LE(0),marker)
 assert.equal(bytes.readUInt32LE(4)+12,bytes.length)
 const size=bytes.readUInt32LE(8)
 assert.equal(JSON.parse(bytes.toString('utf8',12,12+size)).a,'林岚 · 罗敏申路')
 assert.equal(bytes.length%4,0)
 assert.equal(bytes.readFloatLE(bytes.length-8),-2.5)
 assert.throws(()=>wire({a:1},[new Float32Array([1,Infinity])]),/finite/)
})
test('a malformed request cannot inject a non-finite camera',()=>{
 assert.throws(()=>request('{"dt":0.16,"dx":"NaN"}'))
 const msg=request('{"id":7,"dt":1,"keys":["Q"],"held":24,"dx":0.36,"aspect":1.78}')
 assert.equal(msg.id,7)
 assert.equal(msg.held,24)
 assert.equal(msg.dt,.15)
 assert.deepEqual(msg.keys,['Q'])
})
test('the on-disk SG-4 journey survives a round trip; a bad import is never overwritten',t=>{
 const work=mkdtempSync(join(process.env.EQUATOR_WORK!,'profile-test-'))
 t.after(()=>rmSync(work,{recursive:true,force:true,maxRetries:2}))
 const db=new StorageSlot(work)
 const run=db.read()
 run.actor=2;run.profile.money=10341
 db.write(JSON.stringify(run))
 assert.equal(new StorageSlot(work).read().profile.money,10341)
 assert.equal(new StorageSlot(work).read().actor,2)
 writeFileSync(db.file,'broken')
 const old=new StorageSlot(work)
 old.read()
 assert.equal(old.blocked,true)
 assert.equal(old.write(JSON.stringify(run)),false)
 assert.equal(readFileSync(db.file,'utf8'),'broken')
})
