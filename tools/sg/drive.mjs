import {run} from './harness.mjs'
const [, , name='road',script='cbd',size='1280']=process.argv
const width=Number(size),height=Math.round(width*9/16)
await run('tools/sg/roadTest.ts',async(p,shot)=>{
 await p.waitForFunction(()=>window.loaded,undefined,{timeout:120000})
 const step=async(fn,title)=>{
  const result=await p.evaluate(fn)
  if(title)await shot(title)
  return result
 }
 if(script==='cbd'){
  await step(()=>lab.shoot(32),'street')
  await step(()=>{lab.i.follow.change(2);return lab.shoot(23)},'interior')
  await step(()=>{lab.i.follow.change(0);lab.toggle();return lab.shoot(21)},'exit')
  await step(()=>{lab.i.active=2;lab.i.follow.look(-2.61,.028,true);return lab.shoot(22)},'driver')
  await step(()=>{lab.toggle();return lab.shoot(64,{gas:1})},'forward')
  await step(()=>{lab.sky(19.433,'after');lab.i.follow.look(2.78,.09,false);return lab.shoot(27)},'moving')
  await step(()=>{lab.sky(12.6,'clear');lab.i.active=1;lab.i.applyCar(3);lab.i.follow.change(3);return lab.shoot(54,{gas:1,boost:true})},'running')
 }else if(script==='heavy'){
  for(const id of [8,13]){
   await p.evaluate(id=>{
    lab.i.active=id===8?0:3
    lab.sky(id===8?17.3:18.988,'after')
    lab.place(-412.46,887.1,31.791,'car',id)
    lab.i.p.siren=id===13
    lab.i.follow.set(lab.i.p.yaw,0)
    lab.i.follow.look(2.326,.127,false)
   },id)
   await step(()=>lab.shoot(26),'front'+id)
   await step(()=>{lab.i.follow.change(2);return lab.shoot(21)},'cab'+id)
   await step(()=>{lab.i.follow.change(0);return lab.shoot(23,{gas:1})},'trail'+id)
   await step(()=>{lab.i.follow.set(lab.i.p.yaw,3);lab.i.follow.look(1.319,.262,false);lab.i.follow.scroll(-262);return lab.shoot(25,{gas:1,steer:.048})},'side'+id)
  }
 }else if(script==='fountain'){
  await step(()=>{lab.sky(18.695);lab.place(491,274,58,'heli',0,84);lab.i.follow.set(lab.i.p.yaw,2);return lab.shoot(26)},'above')
  await step(()=>{lab.place(692.29,215.51,-53);lab.i.follow.change(0);return lab.shoot(22)},'plaza')
  await step(()=>{lab.sky(20.24);return lab.shoot(39)},'lights')
  await step(()=>{lab.sky(12.391,'cloud');lab.place(732.92,226.86,98);lab.i.follow.look(0,.204,true);return lab.shoot(21)},'bowl')
  await step(()=>{lab.sky(19.977);lab.i.follow.change(2);lab.i.follow.look(0,.221,true);return lab.shoot(21)},'swirl')
  await step(()=>{lab.sky(18.98);lab.place(756.43,137.22,-42);return lab.shoot(24)},'prism')
  await step(()=>{lab.sky(19.432);lab.place(568,196,75,'boat');lab.i.follow.set(lab.i.p.yaw,0);lab.i.follow.look(0,-.213,false);return lab.shoot(38)},'maine')
  await step(()=>{lab.sky(19.28);lab.place(531,293,54,'heli',0,36);lab.i.follow.change(0);lab.i.follow.look(.423,-.071,false);return lab.shoot(26)},'gallery')
 }else if(script==='title'){
  const list=JSON.parse(process.argv[5])
  for(const [key,shotSpec] of Object.entries(list)){
   await p.evaluate(async(spec)=>lab.title(spec),shotSpec)
   await shot(key)
  }
 }else if(script==='roofs'){
  const cases=[
   ['campus',-8910,-1969,51,151,.698,.281,12.24,'cloud'],
   ['kallang',2221,-2056,73,116,.116,.717,16.483,'after'],
   ['queen',-5624,-1825,-88,132,.486,.372,11.51,'cloud'],
   ['orchard',-2194,-1534,-103,218,.077,.539,17.851,'clear'],
   ['boatquay',247,-143,-139,215,.025,.711,14.074,'after'],
   ['garden',-1344,428,-139,130,-.25,.692,13.029,'after'],
   ['central',-359,1181,29,257,.107,.334,20.259,'after'],
   ['sentosa',-2992,4113,36,152,-.692,.263,19.38,'after']
  ]
  for(const [title,...args] of cases){
   await p.evaluate(([x,z,heading,h,pan,tilt,t,w])=>{
    lab.sky(t,w);lab.place(x,z,heading,'heli',0,h);lab.i.follow.change(1);lab.i.follow.look(pan,tilt,false)
   },args)
   await step(()=>lab.shoot(26),title)
  }
 }else if(script==='flight'){
  await step(()=>{lab.i.active=3;lab.sky(17.681,'after');lab.place(432,220,56,'heli',0,61);lab.i.follow.set(lab.i.p.yaw,3);lab.i.follow.look(-2.217,-.085,false);return lab.shoot(29)},'fly')
  await step(()=>{lab.i.follow.change(0);lab.i.follow.look(1.333,.176,false);lab.i.follow.scroll(-349);return lab.shoot(23)},'blade')
  await step(()=>{lab.sky(16.32,'clear');lab.i.follow.change(2);return lab.shoot(22)},'flightdeck')
  await step(()=>lab.shoot(36,{gas:1,lift:1,steer:.166},65),'takeoff')
  await step(()=>{lab.sky(18.735);lab.i.follow.change(0);return lab.shoot(41,{gas:1,steer:-.21,lift:1})},'bay')
  await step(()=>{lab.sky(19.38);lab.place(-2992,4113,36,'heli',0,152);lab.i.follow.change(1);lab.i.follow.look(-.692,.263,false);return lab.shoot(34,{gas:1})},'sentosa')
  await step(()=>{lab.sky(12.24,'cloud');lab.place(-8910,-1969,51,'heli',0,151);lab.i.follow.change(1);lab.i.follow.look(.698,.281,false);return lab.shoot(24)},'campus')
 }else if(script==='marine'){
  await step(()=>{lab.sky(18.713,'after');lab.place(467,220,46,'boat');lab.i.follow.look(-1.14,.136,false);return lab.shoot(22)},'boat')
  await step(()=>{lab.i.follow.set(lab.i.p.yaw,3);lab.i.follow.look(2.472,.128,false);return lab.shoot(18)},'prow')
  await step(()=>{lab.i.follow.change(2);return lab.shoot(18)},'helm')
  await step(()=>{lab.sky(16.32,'clear');return lab.shoot(37,{gas:1},51)},'helm2')
  await step(()=>{lab.i.follow.change(0);return lab.shoot(51,{gas:1,steer:-.26,boost:true},58)},'planing')
  await step(()=>{lab.i.follow.change(1);lab.i.follow.look(1.013,.451,false);return lab.shoot(43,{gas:1,steer:-.36})},'churn')
 }else if(script==='wheels'){
  for(const id of [7,9,10,11]){
   await p.evaluate(id=>{
    lab.i.active=id%4
    lab.sky(18.76,'after')
    lab.i.applyCar(id)
    lab.i.follow.set(lab.i.p.yaw,id===7?2:3)
    lab.i.follow.look(id===7?0:1.289,id===7?0:.037,false)
    lab.d.invalidate()
   },id)
   await step(()=>lab.shoot(19),'side'+id)
   if(id===7)continue
   await step(()=>{lab.i.follow.change(0);lab.i.follow.look(-2.52,.095,false);return lab.shoot(31,{gas:1})},'bike'+id)
   await step(()=>{lab.i.follow.change(2);return lab.shoot(21)},'visor'+id)
   await step(()=>{lab.i.follow.change(3);return lab.shoot(17)},'chase'+id)
  }
 }else if(script==='touring'){
  for(const [j,id] of [1,2,4,5,6,7,12].entries()){
   await step(()=>lab.shoot(6))
   await p.evaluate(({id,j})=>{
    lab.i.active=(j+1)%4
    lab.sky(16.4,'after')
    lab.i.applyCar(id)
    lab.i.p.siren=id===6
    lab.i.follow.set(lab.i.p.yaw,3)
    lab.i.follow.look(-2.34,-.027,false)
    lab.d.invalidate()
   },{id,j})
   await step(()=>lab.shoot(22),'car'+id)
   if(id===1||id===7||id===12||id===5)await step(()=>{lab.i.follow.change(2);return lab.shoot(19)},'dash'+id)
   if(id===12)await step(()=>{lab.i.follow.change(0);lab.i.follow.look(.761,.128,false);return lab.shoot(24)},'tail'+id)
  }
 }else if(script==='sights'){
  await step(()=>{lab.sky(11.4,'cloud');lab.place(267,-74,38);return lab.shoot()},'merlion')
  await step(()=>{lab.sky(18.97);lab.place(-18827,-6291,-25);return lab.shoot(20)},'ntu')
  await step(()=>{lab.sky(15.61,'clear');lab.place(-3427,3225,178);return lab.shoot(24)},'park')
  await step(()=>{lab.place(-3443.5,3231.6,134);lab.i.follow.look(0,-.196,true);return lab.shoot(17)},'globe')
  await step(()=>{lab.sky(17.2,'rain');lab.place(15324,-8212,171);return lab.shoot(24)},'jewel')
  await step(()=>{lab.sky(20.67,'storm');lab.place(-408,880,32);return lab.shoot(45)},'storm')
 }
},width,height,name,{hash:script==="times"?"#times":""})
