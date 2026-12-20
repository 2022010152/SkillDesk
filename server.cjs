const fs=require('fs'), path=require('path'), http=require('http'), {parse}=require('smol-toml')
const {randomUUID,createHash}=require('crypto'),{isDeepStrictEqual:equal}=require('util')
const home=require('os').homedir(), root=process.env.CODEX_HOME||path.join(home,'.codex')
const sandbox=process.argv.includes('--test-copy')?fs.mkdtempSync(path.resolve('work','sandbox-')):null
const file=path.join(sandbox||root,'config.toml'), data=path.join(sandbox||__dirname,'data'), prefs=path.join(data,'scenes.json')
if(sandbox){
 const rules=parse(fs.readFileSync(path.join(root,'config.toml'),'utf8')).skills.config
 fs.writeFileSync(file,require('smol-toml').stringify({skills:{config:rules},mcp_servers:{sentinel:{enabled:true}},model:'test'}))
 console.log(file)
}
const read=f=>fs.readFileSync(f,'utf8'), norm=p=>p.replaceAll('\\','/').toLowerCase()
const digest=s=>createHash('sha256').update(s).digest('hex')
function check(ok,msg='数据无效'){if(!ok)throw Error(msg)}
function atomic(f,text,prior){
 const temp=f+'.'+randomUUID()+'.tmp'
 fs.writeFileSync(temp,text,{flag:'wx',flush:true,mode:0o600})
 try{
  if(prior!==undefined)check(read(f)===prior,'配置已变化，请刷新后重试')
  fs.renameSync(temp,f)
 }finally{if(fs.existsSync(temp))fs.unlinkSync(temp)}
}
function scan(){
 const items=[], dirs=d=>fs.existsSync(d)?fs.readdirSync(d,{withFileTypes:true}).filter(x=>x.isDirectory()||x.isSymbolicLink()).map(x=>x.name):[]
 function add(dir,g,source,plugin){
  const f=path.join(dir,'SKILL.md').replaceAll('\\','/')
  if(!fs.existsSync(f))return
  const md=read(f).slice(0,6000), name=md.match(/^name:\s*["']?([^"'\r\n]+)/m)?.[1].trim()||path.basename(dir)
  const desc=(md.match(/^description:\s*([^\n]*(?:\n[ \t]+[^\n]+)*)/m)?.[1]||'').replace(/^[>|+-]+\s*|^["']|["']$/g,'').replace(/\s+/g,' ').slice(0,420)
  const policy=path.join(dir,'agents','openai.yaml')
  const explicitOnly=fs.existsSync(policy)&&/^\s*allow_implicit_invocation:\s*false\b/m.test(read(policy))
  items.push({id:digest(norm(f)),f,name,g,source,desc,plugin,explicitOnly})
 }
 const local=path.join(root,'skills')
 for(const n of dirs(local)){
  const d=path.join(local,n)
  if(n==='.system'){for(const x of dirs(d))add(path.join(d,x),'系统','Codex');continue}
  if(n.startsWith('.')||n==='nature-shared')continue
  if(['blender-skills','gstack','video-use'].includes(n)||!fs.existsSync(path.join(d,'SKILL.md'))){
   const sub=fs.existsSync(path.join(d,'skills'))?path.join(d,'skills'):d
   for(const x of dirs(sub))add(path.join(sub,x),n==='gstack'?'GStack':n==='video-use'?'视频动画':n!=='blender-skills'?'其他插件':x.startsWith('genre-')?'游戏类型':/style|mood|worlds|horror|neon-|visual-console/.test(x)?'美术风格':'Blender',n)
  }
  add(d,n.startsWith('nature-')?'科研文献':n.startsWith('blender-')?'Blender':n.startsWith('gstack')?'GStack':/^(storymind|降ai率)/.test(n)?'小说写作':/^(video|seedance|remotion)/.test(n)?'视频动画':'文档演示','本地')
 }
 const agent=path.join(home,'.agents/skills')
 for(const n of dirs(agent))add(path.join(agent,n),n==='slides'?'文档演示':'界面设计','Agents')
 const cache=path.join(root,'plugins/cache')
 for(const market of dirs(cache)){
  if(market==='openai-curated')continue
  for(const n of dirs(path.join(cache,market))){
   if(n==='openai-templates')continue
   const d=path.join(cache,market,n), v=dirs(d).sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).at(-1)
   if(!v)continue
   for(const segment of ['skills','.codex-plugin/migrated-command-skills']){
    const sub=path.join(d,v,segment)
    for(const x of dirs(sub))add(path.join(sub,x),n==='ecc'?'ECC':n==='superpowers'?'Superpowers':n==='humanizer'?'小说写作':n==='zotero'?'科研文献':/remotion|hyperframes|video-tool/.test(n)?'视频动画':market==='openai-primary-runtime'?'文档演示':'其他插件',n==='zotero'&&market.startsWith('codex-plus')?'Codex++':n,n+'@'+market.replace(/^openai-curated-remote$/,'openai-curated'))
   }
  }
 }
 return items
}
const modeFile=path.join(data,'mode.json'),logFile=path.join(data,'recent.json')
const settings=()=>fs.existsSync(modeFile)?JSON.parse(read(modeFile)):{mode:'smart'}
const history=()=>fs.existsSync(logFile)?JSON.parse(read(logFile)):[]
function record(rows){
 fs.mkdirSync(data,{recursive:true})
 atomic(logFile,JSON.stringify(rows))
}
function state(){
 const raw=read(file),cfg=parse(raw),rules=cfg.skills?.config||[],items=scan()
 const byPath=new Map(rules.filter(x=>x.path).map(x=>[norm(x.path),x]))
 for(const i of items){
  const named=rules.find(r=>r.name&&[i.source+':'+i.name,i.name].includes(r.name))
  i.blocked=named?.enabled===false||!!(i.plugin&&cfg.plugins?.[i.plugin]?.enabled===false)
  i.lock=i.g==='系统'||!!named||i.blocked
  i.on=!i.blocked&&(named||byPath.get(norm(i.f)))?.enabled!==false
 }
 const saved=fs.existsSync(prefs)?read(prefs):'[]'
 const {mode}=settings()
 return {raw,cfg,items,mode,scenes:JSON.parse(saved),rev:digest(raw+saved+mode+JSON.stringify(items.map(i=>i.id)))}
}
function snapshot(s,label){
 const id=Date.now()+'-'+randomUUID()
 const b={id,label,on:s.items.filter(i=>i.on).map(i=>i.id),all:s.items.map(i=>i.id)}
 fs.writeFileSync(path.join(data,id+'.json'),JSON.stringify(b),{flag:'wx',flush:true})
 return b
}
function update(s,changes){
 const {raw,cfg,items}=s, rules=cfg.skills?.config||[]
 const blocks=[...raw.matchAll(/^[ \t]*\[\[skills\.config\]\][ \t]*(?:#.*)?\r?$/gm)]
 check(blocks.length===rules.length,'配置格式变化，已停止写入')
 const edits=[],added=[],nl=raw.includes('\r\n')?'\r\n':'\n'
 for(const item of items){
  const val=changes[item.id]
  if(item.lock||val===undefined||val===item.on)continue
  check(typeof val==='boolean')
  const idx=rules.findIndex(r=>r.path&&norm(r.path)===norm(item.f))
  if(idx<0){
   added.push('[[skills.config]]','path = '+JSON.stringify(item.f),'enabled = false')
   continue
  }
  check(rules.filter(r=>r.path&&norm(r.path)===norm(item.f)).length===1,'存在重复路径，已停止写入')
  const start=blocks[idx].index, part=raw.slice(start).split(/\n(?=[ \t]*\[)/)[0]
  const match=/^([ \t]*enabled\s*=\s*)(true|false)\b/m.exec(part)
  check(match,'无法识别开关格式')
  edits.push([start+match.index+match[1].length,match[2].length,String(val)])
  rules[idx].enabled=val
 }
 if(!added.length&&!edits.length)return
 let next=raw
 for(const [pos,len,str] of edits.sort((a,b)=>b[0]-a[0]))next=next.slice(0,pos)+str+next.slice(pos+len)
 if(added.length){
  const text=added.join(nl)+nl
  next+=nl+text
  const additions=parse(text).skills
  if(!cfg.skills)cfg.skills=additions
  else cfg.skills.config=rules.concat(additions.config)
 }
 // Reject any change outside the requested skill flags, including MCP configuration.
 check(equal(parse(next),cfg),'配置校验失败，未写入')
 snapshot(s,'切换前自动备份')
 atomic(file,next,raw)
}
function action(b){
 const s=state()
 fs.mkdirSync(data,{recursive:true})
 if(b.op!=='read')check(s.rev===b.rev,'配置或场景已变化，请刷新')
 if(b.op==='mode'){
  check(['smart','scene','manual'].includes(b.mode))
  atomic(modeFile,JSON.stringify({mode:b.mode}))
 }else if(b.op==='clear')record([])
 else if(b.op==='save'){
  check(Array.isArray(b.scenes)&&b.scenes.every(x=>typeof x.name==='string'&&typeof x.keys==='string'&&Array.isArray(x.on)&&x.on.every(id=>typeof id==='string')))
  atomic(prefs,JSON.stringify(b.scenes))
 }else if(b.op==='apply')update(s,b.changes)
 else if(b.op==='backup')snapshot(s,'手动备份')
 else check(b.op==='read')
 const t=b.op==='read'?s:state()
 const backups=fs.readdirSync(data).filter(n=>/^\d+-[a-f0-9-]+\.json$/.test(n)).sort().reverse().map(n=>JSON.parse(read(path.join(data,n))))
 return {items:t.items,scenes:t.scenes,rev:t.rev,backups,mode:t.mode,recent:history()}
}
module.exports={state,action,settings,record,history}
if(require.main===module){
 const port=sandbox?17864:17863,host='127.0.0.1:'+port
 const files={'/':'index.html','/app.js':'app.js','/style.css':'style.css','/icons.js':'node_modules/lucide/dist/umd/lucide.min.js'}
 http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
  if(req.headers.host!==host)return res.writeHead(403).end()
  if(req.method==='GET'&&Object.hasOwn(files,req.url)){
   res.setHeader('Content-Type',(req.url==='/'?'text/html':req.url.endsWith('.css')?'text/css':'text/javascript')+'; charset=utf-8')
   return res.end(read(path.join(__dirname,files[req.url])))
  }
  if(req.method!=='POST'||req.url!=='/api'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return res.writeHead(403).end()
  try{
   let body=''
   req.setEncoding('utf8')
   for await(const chunk of req){body+=chunk;check(body.length<4000000)}
   res.end(JSON.stringify(action(JSON.parse(body))))
  }catch(e){res.writeHead(400).end(JSON.stringify({error:e.message.length<80?e.message:'配置解析失败，请检查配置文件'}))}
 }).listen(port,'127.0.0.1')
}
