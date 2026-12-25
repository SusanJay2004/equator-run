import ts from 'typescript'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {readFile,readdir} from 'node:fs/promises'
import {resolve} from 'node:path'

// Compile the real, interpolated sources individually before the streaming
// renderer selects them. In particular, this catches shader errors at sites
// that the player may not visit until an hour after loading the city.
const root='src/sg'
const only=process.argv.slice(2)
const list=(await readdir(root,{recursive:true})).filter(f=>f.endsWith('.ts')&&(!only.length||only.some(id=>f.includes(id))))
const files=new Map()
const search=async f=>{
 const path=resolve(root,f)
 const data=await readFile(path,'utf8')
 if(!data.includes('void main'))return
 const parsed=ts.createSourceFile(f,data,ts.ScriptTarget.Latest,false)
 const names=[]
 for(const node of parsed.statements){
  if(!ts.isVariableStatement(node))continue
  for(const v of node.declarationList.declarations){
   if(!v.initializer||!ts.isIdentifier(v.name))continue
   const text=v.initializer.getText(parsed)
   if(!/void\s+main\s*\(/.test(text))continue
   if(ts.isArrowFunction(v.initializer)||ts.isFunctionExpression(v.initializer))continue
   names.push(v.name.text)
  }
 }
 if(names.length)files.set(path,{names,data,f:f.replaceAll('\\','/')})
}
await Promise.all(list.sort().map(search))
const entries=Array.from(files.values()).sort((a,b)=>a.f.localeCompare(b.f))
const body=entries.map(({f,names},i)=>
 'import {__shaderList as q'+i+'} from "./src/sg/'+f+'"; Object.assign(window.materials, Object.fromEntries(Object.entries(q'+i+').map(([k,v])=>['+JSON.stringify(f+' ')+ '+k,v])));'
).join('\n')
const source=await build({stdin:{contents:'window.materials={};\n'+body,resolveDir:process.cwd()},write:false,format:'iife',bundle:true,
 platform:'browser',target:'es2022',loader:{'.webp':'dataurl','.jpg':'dataurl'},define:{__DEV__:'true'},plugins:[{
  name:'shader-list',setup(b){
   b.onLoad({filter:/\.ts$/},({path})=>{
    const f=files.get(path)
    if(f)return {contents:f.data+'\n export const __shaderList={'+f.names.join(',')+'}',loader:'ts'}
   })
  }
 }]})
const browser=await chromium.launch({channel:process.env.ER_BROWSER||'chrome',headless:true})
try{
 const p=await browser.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.setContent('<canvas></canvas>')
 await p.addScriptTag({content:source.outputFiles[0].text})
 const result=await p.evaluate(()=>{
  const gl=document.querySelector('canvas').getContext('webgl2')
  if(!gl)throw Error('WebGL 2 unavailable')
  const warnings=[]
  const header=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler2DArray;
#define texture2D texture
#define textureCube texture
#define texture2DProj textureProj
uniform mat4 viewMatrix;
uniform vec3 cameraPosition;
uniform bool isOrthographic;
`
  const vert=`#define attribute in
#define varying out
uniform mat4 modelMatrix;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform mat3 normalMatrix;
attribute vec3 position;
attribute vec3 normal;
attribute vec2 uv;
`
  const frag=`#define varying in
layout(location = 0) out highp vec4 pc_fragColor;
#define gl_FragColor pc_fragColor
`
  const sources=[]
  for(const [name,text] of Object.entries(window.materials)){
   if(typeof text!=='string'||!text.includes('void main'))continue
   const vertex=text.includes('gl_Position')
   const variants=['']
   if(text.includes('#ifdef USE_INSTANCING'))variants.push('#define USE_INSTANCING\n#define USE_INSTANCING_COLOR\nin mat4 instanceMatrix;\nin vec3 instanceColor;\n')
   if(vertex&&text.includes('instanceMatrix')&&variants.length===1)variants[0]='in mat4 instanceMatrix;\nin vec3 instanceColor;\n'
   if(text.includes('#ifdef TIDELINE'))variants.push('#define TIDELINE\n')
   if(text.includes('#ifdef SWAY'))variants.push('#define SWAY\n')
   for(const v of variants){
    const code=header+(vertex?vert:frag)+v+text
    const shader=gl.createShader(vertex?gl.VERTEX_SHADER:gl.FRAGMENT_SHADER)
    gl.shaderSource(shader,code)
    gl.compileShader(shader)
    sources.push({shader,code,name})
   }
  }
  for(const {shader,code,name} of sources){
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
    const log=gl.getShaderInfoLog(shader)
    const num=Number(log.match(/ERROR: 0:(\d+)/)?.[1])
    warnings.push([name,log.slice(0,390),code.split('\n')[num-1]])
   }
   gl.deleteShader(shader)
  }
  return {shaders:sources.length,names:Object.keys(window.materials).length,warnings}
 })
 console.log('GLSL',result.shaders,'variants from',result.names,'named sources')
 for(const entry of result.warnings)console.log(entry.join('  '))
 if(errors.length)throw Error(errors.slice(0,5).join('\n'))
 if(!result.shaders||result.warnings.length)process.exitCode=1
}finally{await browser.close()}
