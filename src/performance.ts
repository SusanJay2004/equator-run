import * as T from 'three'
import {beat,Concert,laneColors,laneKeys,leadIn,songDuration} from './concert'
import {hall} from './airfield'
import {clamp,cos,floor,max,min,mod,round,sin,smooth,TAU} from './math'
import {Display,FX} from './render'
import {icon} from './icons'

export class ShowLights{
 private beams:T.InstancedMesh
 private circles:T.InstancedMesh
 private color=new T.Color()
 private pose=new T.Object3D()
 private aim=new T.Vector3()
 private up=new T.Vector3(0,1,0)
 constructor(private d:Display){
  const shader=new T.ShaderMaterial({
   vertexShader:`varying vec4 tone;void main(){
    tone=vec4(instanceColor,.131*(1.-uv.y)*(1.-uv.y));
    gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec4 tone;void main(){gl_FragColor=tone;}`,
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
  })
  const lights=new T.CylinderGeometry(1.99,.082,1,16,1,true)
  this.beams=new T.InstancedMesh(lights,shader,24)
  this.circles=new T.InstancedMesh(new T.TorusGeometry(1,.008,4,96),new T.MeshBasicMaterial({
   transparent:true,opacity:.83,depthWrite:false,blending:T.AdditiveBlending
  }),4)
  for(const obj of [this.beams,this.circles]){
   obj.visible=false;obj.frustumCulled=false;obj.layers.set(FX);obj.renderOrder=9;d.scene.add(obj)
  }
 }
 draw(show?:Concert,photo=false){
  const d=this.d
  this.beams.visible=this.circles.visible=!!show
  if(!show){d.uniforms.uShow.value.set(0,0,0,0);return}
  const t=show.elapsed,pulse=1-mod(t/beat,1),energy=show.energy
  d.uniforms.uShow.value.set(1,t,energy,show.lastLane)
  const {x,z}=hall
  for(let i=0;i<24;i++){
   const a=TAU*(i+.5)/24,b=a+.31*sin(t*.826+i%2*Math.PI)
   const lane=i%4,c=clamp(1-(t-show.lights[lane])/.62)
   const radius=13+3.7*sin(t*1.2+a)+5.4*c
   const q=this.pose
   q.position.set(x+sin(a)*8.17,1.19,z+cos(a)*8.17)
   this.aim.set(x+radius*sin(b),22.5,z+radius*cos(b)).sub(q.position)
   q.position.addScaledVector(this.aim,.5)
   q.scale.set(.86+c*.51,this.aim.length(),.86+c*.51)
   q.quaternion.setFromUnitVectors(this.up,this.aim.normalize())
   q.updateMatrix()
   this.beams.setMatrixAt(i,q.matrix)
   this.beams.setColorAt(i,this.color.set(laneColors[lane]).multiplyScalar(.79+1.77*c+pulse*.41))
  }
  for(let i=0;i<4;i++){
   const age=clamp((t-show.lights[i])/1.16),p=this.pose
   p.position.set(x,.313+age*.13,z)
   p.rotation.set(-Math.PI/2,0,0)
   p.scale.setScalar(age===1?.01:8.47+age*27)
   p.updateMatrix();this.circles.setMatrixAt(i,p.matrix)
   this.circles.setColorAt(i,this.color.set(laneColors[i]).multiplyScalar(2*(1-age)))
  }
  for(const obj of [this.beams,this.circles]){
   obj.instanceMatrix.needsUpdate=true
   if(obj.instanceColor)obj.instanceColor.needsUpdate=true
  }
  if(photo)return
  const cam=d.camera,a=.31+t*.142,r=17.1+.68*cos(t*.72)
  cam.position.set(x+r*sin(a),3.16+1.94*(1-cos(t*.49)),z+r*cos(a))
  cam.fov=73+4.36*cos(t*.71)+(cam.aspect<1?4:0)
  cam.lookAt(x,10.11+2.22*sin(t*.36),z)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
}

const get=(id:string)=>document.getElementById(id)!
const topInk='#fff5dd'
export class Scoreboard{
 private panel=get('stage')
 private canvas=document.createElement('canvas')
 private ctx=this.canvas.getContext('2d')!
 private progress:HTMLElement
 private percent:HTMLElement
 private combo:HTMLElement
 constructor(hit:(i:number)=>void){
  this.panel.innerHTML='<div class="stageTitle"><small>CHANGI　 /　120 BPM</small><strong>雨幕合奏</strong></div>'+
    '<div class="stageProgress"><div><i id="stageFill"></i></div><small>CASCADE　　 ·　　 LIVE AT THE VORTEX</small></div>'+
    '<div class="stageScore"><b id="stagePercent">0.00%</b><small id="stageCombo">目标　72%</small></div>'+
    '<button id="stagePause" data-action="jobs" aria-label="暂停演奏">'+icon('pause',22)+'</button>'
  this.canvas.setAttribute('aria-label','四轨节奏演出，按 D F J K、数字键 1 到 4 或点触对应音轨')
  this.panel.append(this.canvas)
  this.progress=get('stageFill');this.percent=get('stagePercent');this.combo=get('stageCombo')
  this.canvas.addEventListener('pointerdown',e=>{
   e.preventDefault()
   const rect=this.canvas.getBoundingClientRect(),center=rect.width/2
   const pad=min(rect.width*.224,rect.height*.171)
   const h=rect.height,height=min(h*.539,Math.max(h*.465,264)),bottom=h-pad*.67
   const factor=clamp(1+(e.clientY-rect.top-bottom)/height)
   const lane=pad*(.419+.581*factor)
   const u=e.clientX-rect.left-center
   if(Math.abs(u)>lane*2.22)return
   hit(clamp(floor(2+u/lane),0,3))
  })
 }
 active(show:boolean){this.panel.hidden=!show}
 draw(c:Concert){
  const canvas=this.canvas,ctx=this.ctx,w=innerWidth,h=innerHeight,dpi=min(2,devicePixelRatio||1)
  if(canvas.width!==round(w*dpi)||canvas.height!==round(h*dpi)){canvas.width=round(w*dpi);canvas.height=round(h*dpi)}
  ctx.setTransform(dpi,0,0,dpi,0,0)
  ctx.clearRect(0,0,w,h)
  const t=c.elapsed
  this.progress.style.width=100*clamp(c.clock/songDuration)+'%'
  this.percent.textContent=(c.score/100).toFixed(2)+'%'
  this.combo.textContent=c.clock<0?'目标 72%':c.combo+' 连击　·　最佳 '+c.best
  const pad=min(w*.224,h*.171),bottom=h-pad*.67,height=min(h*.539,Math.max(h*.465,264)),top=bottom-height
  const cx=w/2,pulse=(1-mod(t/beat,1))**2
  const laneX=(i:number,f:number)=>cx+(i-2)*pad*(.419+.581*f)
  const laneY=(f:number)=>top+height*f
  const q=(x:number,y:number,w:number,h:number,r:number,color:string)=>{
   ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill()
  }
  const text=(label:string,x:number,y:number,size:number,color=topInk,face='Space',weight='600')=>{
   ctx.font=weight+' '+size+'px '+face+', "Microsoft YaHei", sans-serif';ctx.fillStyle=color;ctx.fillText(label,x,y)
  }
  ctx.textAlign='center';ctx.textBaseline='middle'
  const shade=ctx.createLinearGradient(0,top,0,bottom)
  shade.addColorStop(0,'#04142208');shade.addColorStop(.26,'#041422a8');shade.addColorStop(1,'#061523ec')
  ctx.fillStyle=shade;ctx.beginPath();ctx.moveTo(laneX(0,0),top);ctx.lineTo(laneX(4,0),top)
  ctx.lineTo(laneX(4,1),bottom);ctx.lineTo(laneX(0,1),bottom);ctx.fill()
  const line=(a:number,b:number,x:number,y:number,color:string,thickness=1)=>{
   ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(x,y);ctx.strokeStyle=color;ctx.lineWidth=thickness;ctx.stroke()
  }
  for(let i=0;i<=4;i++)line(laneX(i,0),top,laneX(i,1),bottom,'#dcfff84d',1.35)
  const fly=1.59
  for(let i=0;i<4;i++){
   const f=1-(i+1-mod(t/beat,1))*beat/fly
   if(f>0)line(laneX(0,f),laneY(f),laneX(4,f),laneY(f),'#b3ede72b',1)
  }
  for(let i=0;i<4;i++){
   const x=laneX(i,1)+pad*.036,v=clamp(1-(t-c.pulses[i])/.212)
   const a=laneColors[i]
   if(v>0){
    ctx.globalAlpha=v*.33
    ctx.fillStyle=a
    ctx.beginPath();ctx.moveTo(laneX(i,.41),laneY(.41));ctx.lineTo(laneX(i+1,.41),laneY(.41))
    ctx.lineTo(laneX(i+1,1),bottom);ctx.lineTo(laneX(i,1),bottom);ctx.fill()
    ctx.globalAlpha=1
   }
   q(x,bottom+pad*.065,pad*.93,pad*.45,7,'#051823ed')
   q(x,bottom+pad*.065,pad*.93,Math.max(3,pad*.036),2,a)
   ctx.globalAlpha=.37*v
   q(x,bottom+pad*.065,pad*.93,pad*.45,7,a);ctx.globalAlpha=1
   text(laneKeys[i],laneX(i+.5,1),bottom+.318*pad,max(16,pad*.218),a)
  }
  line(laneX(0,1),bottom,laneX(4,1),bottom,'#ffffed',2.5+1.48*pulse)
  for(const n of c.notes){
   if(n.judgement)continue
   const f=1-(n.time-t)/fly
   if(f<0||f>1.081)continue
   const x=laneX(n.lane,f),width=laneX(n.lane+1,f)-x,a=laneColors[n.lane]
   const size=max(9,width*.151),y=laneY(f)
   ctx.shadowBlur=13;ctx.shadowColor=a
   q(x+.076*width,y-size*.5,width*.848,size,size*.37,a)
   ctx.shadowBlur=0;q(x+.14*width,y-size*.27,width*.72,size*.18,3,'#ffffffcc')
  }
  if(t<leadIn-.081){
   const title=t<1?'READY':String(Math.ceil((leadIn-t)/beat))
   const label=w<500?'点击对应音轨　·　也可同时按两键':'音符落到白线时按 D　F　J　K　·　双音同时按'
   const width=min(w*.91,460)
   q(cx-width*.5,top-52,width,37,9,'#041421db')
   text(title,cx,top-92+6*pulse,max(34,h*.093),topInk,'Drive','italic 800')
   text(label,cx,top-33,w<500?12:15)
  }else if(t-c.last<.52){
   const bad=c.verdict==='MISS'||c.verdict==='空拍'
   const c1=bad?'#ff8064':c.verdict==='GOOD'?'#b2ffef':'#ffdf80'
   ctx.globalAlpha=1-smooth(.198,.52,t-c.last)
   ctx.shadowBlur=7;ctx.shadowColor='#031626'
   text(c.verdict,cx,top-37-16*clamp((t-c.last)*4.37),max(29,min(h*.078,57)),c1,'Drive','italic 800')
   if(!bad)text(c.combo+'  COMBO'+(Math.abs(c.offset)>70?(c.offset<0?'    EARLY':'    LATE'):''),cx,top-5,14)
   ctx.shadowBlur=0;ctx.globalAlpha=1
  }else if(t>leadIn+songDuration){
   text('FINALE',cx,top-45,max(30,h*.078),topInk,'Drive','italic 800')
  }
 }
}
