// The Windows splash and the in-engine arrival screen share a single
// illustration. Plot real roads and building footprints from the SG extract.
// Render one flat, opaque Windows DIB for the earliest, pre-RHI startup.
import {join,resolve} from 'node:path'
import {createRequire} from 'node:module'
import {writeFileSync,mkdirSync} from 'node:fs'
import {loadCity} from '../../tools/sg/read'
import {xy,unitHash} from '../../src/sg/atlas'
const {createCanvas,GlobalFonts}=createRequire(resolve('Native/package.json'))('@napi-rs/canvas') as typeof import('@napi-rs/canvas')
const work=process.env.EQUATOR_WORK!
const fonts=join(process.env.EQUATOR_CONTENT||join(work,'..','Equator','Content'),'IsleData','Type')
for(const [file,name] of [['BarlowCondensed-BoldItalic.ttf','LaunchTilt'],['BarlowCondensed-SemiBold.ttf','LaunchType'],['NotoSansCJKsc-Bold.otf','LaunchHan']])
 if(!GlobalFonts.registerFromPath(join(fonts,file),name))throw Error('Missing type '+file)
const map=loadCity(false,false)
const width=1152,height=648
const art=createCanvas(width,height),g=art.getContext('2d')
const dark='#050d12',acid='#caff46',white='#f7f9ed',ice='#6af1dd'
const bg=g.createRadialGradient(773,268,8,773,268,707)
bg.addColorStop(0,'#123543');bg.addColorStop(.736,'#071824');bg.addColorStop(1,dark)
g.fillStyle=bg
g.fillRect(0,0,width,height)
const path=(x:number,y:number,a:number,b:number,c:string,r=1)=>{
 g.strokeStyle=c;g.lineWidth=r;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()
}
const circle=(x:number,y:number,r:number,c:string,t=0,k=2*Math.PI,w=1)=>{
 g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(x,y,r,t,k);g.stroke()
}
for(let i=0;i<27;i++)path(i*48,0,i*48,height,'#36657933',.67)
for(let j=0;j<14;j++)path(0,j*48,width,j*48,'#36657933',.67)
for(let k=0;k<1633;k++){
 const v=.39+.91*unitHash(908+k)
 g.fillStyle=k%8===0?'#7af6e377':'#aad3cd48'
 g.fillRect(width*unitHash(401+k),height*unitHash(k+2755),v,v)
}
const origin=xy(103.8131,1.349)
const sc=.0161,cx=805,cy=305
const project=(x:number,z:number):[number,number]=>{
 const a=x-origin.x,b=z-origin.z
 return [cx+sc*(.993*a+.142*b),cy+sc*(.911*b-.144*a)]
}
const coordinate=(lon:number,lat:number)=>{const p=xy(lon,lat);return project(p.x,p.z)}
const outline=(a:Float32Array)=>{
 g.moveTo(...project(a[0],a[1]))
 for(let j=2;j<a.length;j+=2)g.lineTo(...project(a[j],a[j+1]))
}
for(const q of map.areas){
 if(q.kind!==0)continue
 g.beginPath();outline(q.points);g.closePath()
 if(q.holes)for(const hole of q.holes){outline(hole);g.closePath()}
 g.fillStyle='#09232a';g.fill('evenodd')
 g.lineWidth=1.08;g.strokeStyle='#48d5cbaf';g.stroke()
}
for(const k of [8,7,6,5,4,3,2,1,0]){
 g.lineWidth=[1.42,1.12,.86,.79,.71,.59,.43,.36,.35][k]
 g.strokeStyle=['#b0fbeece','#91f7ebbb','#67e4d6ab','#35c9c799','#36b5c398','#57cce294','#3693aa89','#35b4c064','#35b4c035'][k]
 g.beginPath()
 for(const a of map.streets)if(a.kind===k&&!(a.flags&32))outline(a.points)
 g.stroke()
}
for(const q of map.towers){
 const [x,y]=project(q.x,q.z)
 const r=unitHash(q.id+292)
 const side=r>.86?1.1:.72
 g.fillStyle=r>.89?'#fff2aeaa':r>.796?'#f9c28289':r>.5?'#88f7e758':'#8addd13a'
 g.fillRect(x,y,side,side)
}
for(const [lon,lat,rad] of [[103.855,1.288,178],[103.783,1.301,107],[103.9,1.319,121],[103.737,1.338,95]]){
 const [x,y]=coordinate(lon,lat)
 const shine=g.createRadialGradient(x,y,0,x,y,rad)
 shine.addColorStop(0,'#4fd5cd4a');shine.addColorStop(1,'#0a3d4900')
 g.fillStyle=shine;g.fillRect(x-rad,y-rad,rad*2,rad*2)
}
const hub=coordinate(103.8545,1.2869)
for(const r of [99,202,305,408])circle(...hub,r,'#bdeee636',0,Math.PI*2,.8)
g.setLineDash([2,4])
circle(...hub,286,'#bdeee679')
g.setLineDash([])
for(let j=0;j<120;j++){
 const a=Math.PI*j/60,x=Math.cos(a),y=Math.sin(a),b=j%5===0?314:309
 path(hub[0]+305*x,hub[1]+305*y,hub[0]+b*x,hub[1]+b*y,'#c2eee48e')
}
const way=(a:[number,number],b:[number,number],arc:number,c:string)=>{
 g.strokeStyle=c;g.beginPath();g.moveTo(...a)
 g.quadraticCurveTo((a[0]+b[0])*.5,(a[1]+b[1])*.5-arc,...b);g.stroke()
}
for(const [lon,lat,arc] of [[103.684,1.349,176],[103.776,1.296,66],[103.819,1.255,27],[103.991,1.359,41],[103.789,1.435,81]]){
 const p=coordinate(lon,lat)
 g.lineWidth=1.17
 way(p,hub,arc,'#d8ff9095')
 circle(...p,5,acid,0,Math.PI*2,1.34)
 g.fillStyle=acid;g.fillRect(p[0]-1,p[1]-1,2,2)
}
circle(...hub,41,'#caff4666');circle(...hub,24,'#caff4688')
circle(...hub,10,acid,0,Math.PI*2,2.11)
g.fillStyle=acid;g.fillRect(hub[0]-4,hub[1]-4,8,8)
const ink=g.createLinearGradient(0,0,699,0)
ink.addColorStop(0,dark);ink.addColorStop(.427,'#050d12f5');ink.addColorStop(.75,'#050d12b5');ink.addColorStop(1,'#050d1200')
g.fillStyle=ink;g.fillRect(0,0,699,height)
const under=g.createLinearGradient(0,462,0,height)
under.addColorStop(0,'#050d1200');under.addColorStop(1,'#030b10fd')
g.fillStyle=under;g.fillRect(0,462,width,height-462)
const text=(x:number,y:number,value:string,size:number,c=white,f='LaunchType')=>{
 g.fillStyle=c;g.font=size+'px "'+f+'"';g.fillText(value,x,y)
}
const logo=(x:number,y:number,r:number)=>{
 for(const a of [0,Math.PI])circle(x,y,.446*r,acid,a-1.26,a+1.26,r*.113)
 path(x-.591*r,y,x+.591*r,y,acid,.091*r);path(x-.277*r,y+.333*r,x+.295*r,y-.35*r,acid,.102*r)
}
logo(80,74,36)
text(120,81,'E Q U A T O R    R U N',20)
text(59,336,'赤道',107,white,'LaunchHan')
text(288,338,'2070',142,acid,'LaunchTilt')
text(70,391,'S   I   N   G   A   P   O   R   E',24)
path(335,384,491,384,ice,1.28)
const plus=(x:number,y:number,r:number,c:string)=>{path(x-r,y,x+r,y,c);path(x,y-r,x,y+r,c)}
plus(1093,73,9,ice);plus(1093,567,9,ice)
text(70,570,'01° 17′ N    /    103° 51′ E',18,'#bcd0d0')
text(946,606,'© OpenStreetMap contributors',13,'#b7d1ce')
const px=g.getImageData(0,0,width,height).data
const stride=(3*width+3)&~3
const out=Buffer.alloc(54+height*stride)
out.write('BM');out.writeUInt32LE(out.length,2);out.writeUInt32LE(54,10)
out.writeUInt32LE(40,14);out.writeInt32LE(width,18);out.writeInt32LE(height,22)
out.writeUInt16LE(1,26);out.writeUInt16LE(24,28);out.writeUInt32LE(height*stride,34)
for(let i=0;i<height;i++)for(let j=0;j<width;j++){
 const k=4*(i*width+j),d=54+(height-1-i)*stride+j*3
 out[d]=px[k+2];out[d+1]=px[k+1];out[d+2]=px[k]
}
const dir='Native/Equator/Content/Splash'
mkdirSync(dir,{recursive:true})
writeFileSync(join(dir,'Splash.bmp'),out)
writeFileSync(join(work,'launch.png'),art.toBuffer('image/png'))
console.log('Splash bitmap',width,height,out.length,'bytes')
