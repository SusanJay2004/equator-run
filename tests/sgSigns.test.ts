import {strict as assert} from 'node:assert'
import {test} from 'node:test'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import ts from 'typescript'
import {signText} from '../src/sg/wordmarks'

test('Every literal sign, including both sides of conditional titles, has a slot in the city atlas',()=>{
 const keys=new Set(signText)
 const missing=new Set<string>()
 let labels=0
 const root='src/sg'
 for(const file of readdirSync(root,{recursive:true,encoding:'utf8'})){
  if(!file.endsWith('.ts'))continue
  const code=readFileSync(join(root,file),'utf8')
  if(!code.includes('.name('))continue
  const src=ts.createSourceFile(file,code,ts.ScriptTarget.Latest,false)
  const inspect=(v:ts.Expression)=>{
   if(ts.isStringLiteralLike(v)){
    labels++
    if(v.text&&!keys.has(v.text))missing.add(v.text+' @ '+file)
   }
   if(ts.isParenthesizedExpression(v))inspect(v.expression)
   if(ts.isConditionalExpression(v)){inspect(v.whenTrue);inspect(v.whenFalse)}
  }
  const visit=(n:ts.Node)=>{
   if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='name'&&n.arguments.length>=7)inspect(n.arguments[1])
   ts.forEachChild(n,visit)
  }
  visit(src)
 }
 assert.ok(labels>86)
 assert.deepEqual(Array.from(missing),[])
})
