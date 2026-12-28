import {test} from 'node:test'
import assert from 'node:assert/strict'
import type {Walker} from '../../src/sg/parade'
import {rememberWalk,walkAt,guestAt,rememberGuest} from '../../src/sg/inbetween'
import type {TrafficPose} from '../../src/sg/traffic'

test('a character render snapshot carries all accessories after interpolation and never makes the live actor a prototype',()=>{
 const a:Walker={x:0,y:3,z:9,yaw:3.13,look:.1,phase:3,speed:1.22,seed:110}
 rememberWalk(a,2,.04)
 a.x=.084;a.umbrella=true;a.yaw=-3.13;a.style=15;a.seat=.54
 const near=walkAt(a,2.02)
 assert.notEqual(near,a)
 assert.ok(Math.abs(near.x-.042)<1e-7)
 assert.ok(Math.abs(Math.abs(near.yaw)-Math.PI)<1e-5)
 assert.equal(near.umbrella,true);assert.equal(near.style,15);assert.equal(near.seat,.54)
 assert.equal(Object.getPrototypeOf(near),Object.prototype)
 a.phone=true;a.umbrella=false;a.seat=undefined;a.officer=true
 const next=walkAt(a,2.03)
 assert.equal(near,next);assert.equal(next.officer,true);assert.equal(near.umbrella,false)
 assert.equal(next.phone,true);assert.equal(next.seat,undefined)
})

test('a newly emitted chase car has a finite complete first pose before the first remembered tick',()=>{
 const a:TrafficPose={x:8001,y:.18,z:-8642,yaw:3.13,half:2,width:.8,speed:17.2,model:6,id:121,color:765,
   wheel:1.17,steering:.014,pitch:.017,roll:.023,brake:1,indicate:0,lights:1,siren:true}
 const view=guestAt(a,0,.2)
 for(const key of Object.keys(a) as (keyof TrafficPose)[])assert.equal(view[key],a[key])
 rememberGuest(a,10)
 a.x+=2;a.brake=0;a.speed=23;a.siren=false
 const sample=guestAt(a,10,.75)
 assert.equal(sample.x,8002.5)
 assert.equal(sample.speed,a.speed)
 assert.equal(sample.brake,a.brake)
 assert.equal(sample.siren,a.siren)
 assert.equal(Object.getPrototypeOf(view),Object.prototype)
})
