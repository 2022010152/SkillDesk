const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {match, run} = require('./router.cjs')

const examples = {
 'brainstorming':'先帮我头脑风暴，梳理需求',
 'diagnosing-superpowers':'查一下上次技能为什么没触发',
 'dispatching-parallel-agents':'并行派多个智能体处理独立任务',
 'executing-plans':'按现有计划逐步执行',
 'finishing-a-development-branch':'完成分支开发并准备合并',
 'receiving-code-review':'帮我分析收到的代码审查意见',
 'requesting-code-review':'请审查我的代码改动',
 'subagent-driven-development':'用子代理分步开发',
 'systematic-debugging':'排查登录失败的问题',
 'test-driven-development':'先写失败测试再实现功能',
 'using-git-worktrees':'创建独立工作树隔离开发',
 'using-superpowers':'开始前检查适用的技能',
 'verification-before-completion':'交付前跑测试验证结果',
 'writing-plans':'制定详细的实施计划',
 'writing-skills':'帮我编写一个新技能',
 humanizer:'帮我把这句话改得更像人写的',
 'nature-paper-trans':'请帮我翻译一篇英文论文'
}
const items = Object.keys(examples).map(name => ({
  name, id:name, g:'fixture', source:'fixture', desc:'', on:false, f:'fixtures/'+name+'/SKILL.md'
}))
const state = {items, scenes:[]}
for (const [name, prompt] of Object.entries(examples)) {
  test('Temporary match: '+name, () => {
    assert.ok(match(prompt, state).some(hit => hit.name === name && hit.temporary))
  })
}

test('Smart routing respects exclusions and does not log prompts', () => {
  const input = {hook_event_name:'UserPromptSubmit', prompt:examples.humanizer}
  let rows
  const store = {settings:()=>({mode:'smart'}), state:()=>state, history:()=>[], record:r=>{rows=r}}
  assert.match(run(input,store).hookSpecificOutput.additionalContext, /humanizer/)
  assert.ok(!JSON.stringify(rows).includes(input.prompt))
  for (const mode of ['scene','manual']) {
    assert.deepEqual(run(input,{...store,settings:()=>({mode})}),{})
  }
  assert.deepEqual(match('不要调用技能，'+input.prompt,state),[])
  for (const flags of [{blocked:true},{explicitOnly:true}]) {
    assert.deepEqual(match(input.prompt,{...state,items:items.map(i=>({...i,...flags}))}),[])
  }
})

test('Changing and restoring a skill preserves MCP settings', t => {
  const tmp = fs.mkdtempSync(path.join(__dirname,'test-'))
  const env = {...process.env}
  t.after(()=>{
    process.env = env
    fs.rmSync(tmp,{recursive:true,force:true})
  })
  process.env.CODEX_HOME = process.env.HOME = process.env.USERPROFILE = tmp
  const dir = path.join(tmp,'skills','demo')
  fs.mkdirSync(dir,{recursive:true})
  fs.writeFileSync(path.join(dir,'SKILL.md'),'---\nname: demo\n---\n')
  const config = path.join(tmp,'config.toml')
  const sentinel = '[mcp_servers.demo]\ncommand = "example"\n'
  fs.writeFileSync(config,sentinel)
  fs.copyFileSync(require.resolve('./server.cjs'),path.join(tmp,'server.cjs'))
  const {action} = require(path.join(tmp,'server.cjs'))
  const before = action({op:'read'})
  const id = before.items.find(i=>i.name==='demo').id
  const off = action({op:'apply',rev:before.rev,changes:{[id]:false}})
  assert.equal(off.items.find(i=>i.id===id).on,false)
  assert.ok(off.backups[0].on.includes(id))
  assert.throws(()=>action({op:'apply',rev:before.rev,changes:{[id]:true}}))
  const restored = action({op:'apply',rev:off.rev,changes:{[id]:off.backups[0].on.includes(id)}})
  assert.ok(restored.items.find(i=>i.id===id).on)
  assert.ok(fs.readFileSync(config,'utf8').startsWith(sentinel))
})
