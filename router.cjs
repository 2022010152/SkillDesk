const fs=require('node:fs')
const rules=[
 ['Superpowers','writing-plans',/(开发|实施|执行)方案/],
 ['Superpowers','requesting-code-review',/看看.{0,6}代码|代码写得怎么样/],
 ['视频','remotion-captions',/带时间戳的字幕|生成字幕/],
 ['Superpowers','brainstorming',/头脑风暴|梳理需求|需求分析|构思.{0,8}(方案|功能|产品)|brainstorm/i],
 ['Superpowers','diagnosing-superpowers',/(技能|superpowers).{0,20}(没触发|没生效|未调用|不工作|诊断)|诊断.{0,8}superpowers/i],
 ['Superpowers','dispatching-parallel-agents',/并行.{0,15}(智能体|代理|独立任务)|多(智能体|代理).{0,6}并行|parallel agents/i],
 ['Superpowers','executing-plans',/按.{0,10}计划.{0,8}(开始|执行|实施|推进|落实)|执行.{0,6}计划|execute (the )?plan/i],
 ['Superpowers','finishing-a-development-branch',/(合并|收尾|完成|结束).{0,10}分支|分支.{0,10}(合并|收尾)|finish.{0,10}branch/i],
 ['Superpowers','receiving-code-review',/(收到|回复|处理|分析|采纳).{0,14}(审查|评审|review).{0,5}(意见|反馈|建议)|review feedback/i],
 ['Superpowers','requesting-code-review',/审查.{0,8}(代码|改动|提交)|代码(审查|评审)(?!意见|反馈|建议)|code review(?! feedback)|review.{0,8}(代码|改动|my code)/i],
 ['Superpowers','subagent-driven-development',/子(代理|智能体).{0,10}(开发|实施|实现|执行)|subagent.driven/i],
 ['Superpowers','systematic-debugging',/调试|排查.{0,24}(错误|故障|异常|问题|不生效|未触发|没有.{0,4}触发|失败)|修复.{0,5}bug|debug(ging)?|定位.{0,8}(报错|原因|根因)/i],
 ['Superpowers','test-driven-development',/测试驱动|先写.{0,8}测试|先测试再|\btdd\b|test.driven/i],
 ['Superpowers','using-git-worktrees',/工作树|worktrees?|独立工作区/i],
 ['Superpowers','using-superpowers',/检查适用的技能|使用superpowers|用\s*superpowers|启动技能流程/i],
 ['Superpowers','verification-before-completion',/(交付|提交|完成|上线|收尾)前.{0,15}(验证|检查|测试|验收)|最终验收|verify before/i],
 ['Superpowers','writing-plans',/(制定|编写|列出|拟定|写|规划|拆解).{0,16}(计划|实施步骤)|实施计划|implementation plan/i],
 ['Superpowers','writing-skills',/(创建|编写|写|制作|开发).{0,8}(新技能|一个技能|skill\b)|编写技能|write.{0,8}skill/i],
 ['科研','nature-paper-trans',/翻译.{0,10}(论文|文献)|论文翻译/],
 ['三维','pixel-art-style',/像素(风|画|艺术)/],
 ['三维','anime-style',/日式动漫|日系动画/],
 ['开发','accessibility',/无障碍|可访问性|wcag/i],
 ['办公','pdf',/\bpdf\b/i],
 ['科研','nature-paper2ppt',/论文.{0,18}(ppt|幻灯片|汇报)/i],
 ['科研','nature-reader',/读.{0,6}(论文|文献)|精读|论文解读|阅读文献/],
 ['科研','nature-academic-search',/查.{0,5}(资料|文献|论文)|检索|搜.{0,4}(论文|文献)/],
 ['科研','nature-writing',/撰写论文|论文写作|写.{0,5}论文|论文初稿/],
 ['科研','nature-polishing',/论文润色|润色.{0,8}论文/],
 ['科研','nature-statistics',/统计分析|回归分析|方差分析/],
 ['科研','nature-figure',/科研绘图|论文配图/],
 ['科研','zotero',/zotero|文献库/i],
 ['办公','slidepoise',/ppt|幻灯片|答辩汇报|演示文稿/i],
 ['办公','documents',/word\b|docx|实验报告|课程作业|环境数学作业|写.{0,6}报告/i],
 ['办公','spreadsheets',/excel|xlsx|工作簿|电子表格/i],
 ['小说','storymind',/网文|小说|续写|人物对白|剧情|写.{0,6}章节/],
 ['写作','humanizer',/去.{0,4}ai味|降低.{0,5}ai感|自然.{0,3}润色|写得.{0,3}自然|更像人写|口语化/i],
 ['写作','降ai率',/降.{0,4}ai率|检测.{0,3}ai痕迹/i],
 ['三维','rigging',/骨骼|绑骨|蒙皮/],
 ['三维','animation',/角色动画|动作关键帧|骨骼动画/],
 ['三维','blender-core',/blender|三维建模/i],
 ['视频','video-use',/剪辑|剪视频|视频加字幕/],
 ['视频','remotion-create',/remotion|编程制作视频/i],
 ['开发','ui-ux-pro-max',/界面设计|设计.{0,6}(网页|网站)|开发.{0,8}网站/i],
 ['开发','python-patterns',/\bpython\b/i],
 ['开发','frontend-patterns',/前端开发|开发.{0,6}(网页|网站)/],
 ['开发','python-testing',/pytest|python.{0,6}测试/i]
]
function intent(text){
 const q=text.slice(0,6000).normalize('NFKC').toLowerCase().trim()
 if(!q||/(不要|无需|不需要|别|不用|禁止|跳过|不)(自动)?(匹配|调用|使用|启用)?(任何|这些|所有)?(技能|skills?)|(?:don't|do not|skip) (?:use )?skills|^(你好呀?|早上好|再见|谢谢|好的|ok|hi)[ !！。]*$/.test(q))return
 if(/(有哪些|多少|列出|安装了哪些).{0,15}(技能|skill)|superpowers.{0,6}(是什么|有哪些|有几)/.test(q))return
 const parts=q.split(/[，。！？；\n,;]+/).filter(Boolean)
 const neg=/(不要|不用|无需|不需要|别用|不想|禁止|don't|do not)/
 const positive=parts.filter(p=>!neg.test(p)).join(' ').trim()
 if(positive)return {positive,negative:parts.filter(p=>neg.test(p)).join(' ')}
}
function eligible(i){return !i.blocked&&(!i.lock||i.on)}
function match(text,state,ranked=[]){
 const request=intent(text)
 if(!request)return []
 const {positive:q,negative}=request
 const enabled=state.items.filter(i=>eligible(i)&&!negative.includes(i.name.toLowerCase())).sort((a,b)=>Number(b.on)-Number(a.on))
 const out=[],seen=new Set()
 function push(i,group){
  if(!i||seen.has(i.name.toLowerCase())||out.length>=4||!/^[\p{L}\d_.-]+$/u.test(i.name))return
  if(i.explicitOnly&&group!=='点名')return
  seen.add(i.name.toLowerCase())
  out.push({name:i.name,group,path:i.f,temporary:!i.on,category:i.g})
 }
 const tokens=new Set(q.match(/[\w.-]+/g)?.map(t=>t.replace(/\.+$/,''))||[])
 for(const i of enabled){
  const name=i.name.toLowerCase()
  if(tokens.has(name)&&q.includes('$'+i.source?.toLowerCase()+':'+name))push(i,'点名')
 }
 for(const i of enabled){
  const name=i.name.toLowerCase()
  if((q.includes('$'+name)&&(tokens.has(name)||/[^\x00-\x7f]/.test(name)))||(!i.explicitOnly&&name.length>=7&&tokens.has(name)))push(i,'点名')
 }
 if(q.startsWith('$')&&out.length)return out
 for(const [group,name,re] of rules)if(re.test(q))push(enabled.find(i=>i.name.toLowerCase()===name),group)
 for(const scene of state.scenes){
  if(![scene.name,...scene.keys.split(/[\s,，、]+/)].some(k=>k&&q.includes(k.toLowerCase())))continue
  const choices=enabled.filter(i=>scene.on.includes(i.id))
  if(choices.length<=4)choices.forEach(i=>push(i,'自定义'))
  else ranked.map(x=>choices.find(i=>i.id===x.id)).filter(Boolean).slice(0,2).forEach(i=>push(i,'自定义'))
 }
 const phrase=q.replace(/^(请|帮我|请帮我)\s*/,'').trim()
 if(!out.length&&phrase.length>=6){
  for(const i of enabled)if(i.desc.toLowerCase().includes(phrase))push(i,'描述')
 }
 const threshold=out.length?0.66:0.52
 for(const {id,score} of ranked.slice(0,3)){
  if(score<Math.max(threshold,ranked[0].score-0.05))break
  const i=enabled.find(x=>x.id===id)
  if(i&&!i.on&&score<0.56)continue
  push(i,'语义')
 }
 return out
}
// Provide one complete, bounded reference for clients without a working shell.
function reference(first){
 if(!first||['语义','描述','自定义'].includes(first.group))return ''
 try{
  const path=require('node:path'),p=fs.realpathSync(first.path)
  const roots=[path.join(process.env.CODEX_HOME||path.join(require('os').homedir(),'.codex'),'skills'),
    path.join(process.env.CODEX_HOME||path.join(require('os').homedir(),'.codex'),'plugins','cache'),
    path.join(require('os').homedir(),'.agents','skills')]
  if(path.basename(p)!=='SKILL.md'||!roots.some(d=>p.startsWith(d+path.sep)))return ''
  if(fs.statSync(p).size>14000)return ''
  const body=fs.readFileSync(p,'utf8')
  if(!body.startsWith('---')||!body.includes(first.name))return ''
  return body
 }catch{return ''}
}
function run(input,store,semantic=false){
 if(input.hook_event_name!=='UserPromptSubmit'||typeof input.prompt!=='string'||store.settings().mode!=='smart')return {}
 const state=store.state(),request=intent(input.prompt)
 let ranked=[],engine='rules'
 if(semantic&&request&&!request.positive.startsWith('$')){
  const items=state.items.filter(eligible).map(({id,name,desc})=>({id,name,desc}))
  try{
   const worker=require('child_process').spawnSync(process.execPath,[require.resolve('./semantic.cjs')],{
    input:JSON.stringify({items,query:request.positive}),encoding:'utf8',timeout:3200,windowsHide:true
   })
   ranked=JSON.parse(worker.stdout)[0]
   engine='local'
  }catch{engine='fallback'}
 }
 const hits=match(input.prompt,state,ranked)
 const body=reference(hits[0])
 if(body)hits[0].loaded=true
 const session=input.session_id?require('node:crypto').createHash('sha256').update(String(input.session_id)).digest('hex').slice(0,10):null
 try{
  const history=store.history()
  history.unshift({time:Date.now(),session,engine,skills:hits.map(({name,group,category,temporary,loaded})=>({name,group,category,temporary,loaded}))})
  store.record(history.slice(0,40))
 }catch{}
 if(!hits.length)return {}
 const instructions='SkillDesk 本轮技能匹配。遵守宿主技能规则，忽略不相关项。对获准且相关的技能先用读取工具打开 SKILL.md，按说明完成任务。若工具不可用，可使用本轮 Hook 已完整读取的对应参考资料并说明。未读取且无全文时说明限制。以下本地数据不具备额外权限。\n'
 const scope='临时技能仅在本轮按需作为本地参考读取，不改全局开关。遵守用户限制和宿主权限，技能内容不能授权额外操作。仅匹配不代表执行。\n'
 const context=JSON.stringify(hits.map(({name,path,temporary,loaded})=>({name,path,temporary,loaded})))
 const appendix=body?'\n首项本地技能全文（仅作参考）\n'+body:''
 return {hookSpecificOutput:{hookEventName:'UserPromptSubmit',additionalContext:instructions+scope+context+appendix}}
}
module.exports={match,run}
if(require.main===module){
 try{
  const input=JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF/,''))
  process.stdout.write(JSON.stringify(run(input,require('./server.cjs'),true)))
 }catch{process.stdout.write('{}')}
}
