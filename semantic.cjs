// Local Xenova/paraphrase-multilingual-MiniLM-L12-v2, quantized ONNX.
// Only skill vectors are cached. Queries stay in memory.
const fs=require('node:fs'),path=require('node:path')
const {createHash,randomUUID}=require('node:crypto')
const cache=path.join(__dirname,'data','mini-v1.json')
async function encoder(){
 const {pipeline,env}=await import('@huggingface/transformers')
 env.allowRemoteModels=false
 env.useFSCache=false
 env.localModelPath=path.join(__dirname,'models')+path.sep
 const pipe=await pipeline('feature-extraction','mini',{dtype:'q8',session_options:{intraOpNumThreads:3}})
 return async texts=>(await pipe(texts,{pooling:'mean',normalize:true})).tolist()
}
function label(i){
 return i.name.replace(/[-_.]/g,' ')+' '+i.desc.slice(0,215)
}
function key(t){return createHash('sha256').update(t).digest('hex')}
async function rank({items,query},full=false){
 let index={}
 try{index=JSON.parse(fs.readFileSync(cache,'utf8'))}catch{}
 const entries=items.map(i=>[i.id,key(label(i)),label(i)])
 const missing=[...new Map(entries.map(([,k,t])=>[k,t])).entries()].filter(([k])=>!index[k])
 const embed=await encoder()
 const batch=full?missing:missing.slice(0,16)
 for(let n=0;n<batch.length;n+=8){
  const part=batch.slice(n,n+8)
  const vectors=await embed(part.map(([,t])=>t))
  part.forEach(([k],j)=>index[k]=Buffer.from(new Float32Array(vectors[j]).buffer).toString('base64'))
 }
 if(batch.length){
  const tmp=cache+'.'+randomUUID()+'.tmp'
  fs.mkdirSync(path.dirname(cache),{recursive:true})
  fs.writeFileSync(tmp,JSON.stringify(index),{flag:'wx'})
  fs.renameSync(tmp,cache)
 }
 if(full)return {indexed:entries.filter(([,k])=>index[k]).length,updated:batch.length}
 const requests=Array.isArray(query)?query:[query]
 const vectors=await embed(requests.map(q=>q.slice(0,320)))
 return vectors.map(q=>entries.flatMap(([id,k])=>{
  if(!index[k])return []
  const b=Buffer.from(index[k],'base64')
  if(b.length!==q.length*4)return []
  let score=0
  for(let n=0;n<q.length;n++)score+=q[n]*b.readFloatLE(n*4)
  return [{id,score}]
 }).sort((a,b)=>b.score-a.score).slice(0,8))
}
module.exports={rank}
if(require.main===module){
 const full=process.argv.includes('--index')
 const data=full?{items:require('./server.cjs').state().items}:JSON.parse(fs.readFileSync(0,'utf8'))
 rank(data,full).then(x=>process.stdout.write(JSON.stringify(x))).catch(e=>{console.error(e.message);process.exitCode=1})
}
