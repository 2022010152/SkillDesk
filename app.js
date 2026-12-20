const $=id=>document.getElementById(id),dialog=document.querySelector('dialog')
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=x=>'<i data-lucide="'+x+'"></i>'
const groups={'全部技能':'layout-grid','科研文献':'book-open','文档演示':'presentation','小说写作':'feather','Blender':'box','美术风格':'palette','游戏类型':'gamepad-2','视频动画':'film','界面设计':'panels-top-left','GStack':'layers','ECC':'terminal','Superpowers':'zap','其他插件':'puzzle','系统':'settings'}
const presets=[
 ['科研学习','论文 文献 研究生 科研 课程 作业 汇报 ppt 统计 数据分析 开题 答辩 实验报告 Zotero','科研文献 文档演示','book-open'],
 ['小说创作','小说 网文 章节 人物 对白 故事 情节 剧情 润色 改写 续写 写作 番茄','小说写作 文档演示','feather'],
 ['三维制作','3d 三维 blender 建模 绑定 骨骼 渲染 贴图 材质 mod 动作 游戏','Blender 美术风格 游戏类型','box'],
 ['视频剪辑','视频 剪辑 剪映 动画 字幕 remotion 分镜 短片','视频动画','film'],
 ['软件开发','开发 编程 代码 Python 调试 网站 网页 bug 重构 接口','Superpowers 界面设计 GStack','code-xml']]
let db,scenes=[],draft={},group='全部技能',filtered=[],busy=false,timer
const val=i=>draft[i.id]??i.on
function toast(s){$('notice').textContent=s;$('notice').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('notice').hidden=true,5000)}
function modal(title,body){$('heading').textContent=title;$('body').innerHTML=body;dialog.showModal();lucide.createIcons()}
$('close').onclick=()=>dialog.close()
async function request(op,extra={}){
 if(busy)return
 busy=true;document.body.classList.add('busy')
 try{
 const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,rev:db?.rev,...extra})})
 const r=await res.json()
 if(r.error)throw Error(r.error)
 db=r
 if(op==='apply'||op==='read')draft={}
 dialog.close()
 scenes=presets.map(([name,keys,gs,symbol])=>({name,keys,symbol,on:db.items.filter(i=>gs.split(' ').includes(i.g)||i.lock||i.g==='ECC'&&i.on||i.name==='humanizer').map(i=>i.id)})).concat(db.scenes)
 $('matches').replaceChildren()
 draw()
 if(op==='apply')toast('已应用并备份。'+(db.mode==='smart'?'下条消息将按需匹配。':''))
 if(op==='backup')historyList()
 if(op==='clear'||op==='recent')showRecent()
 if(op==='save')toast('场景已保存')
 }catch(e){toast(e.message);if(dialog.open)dialog.close()}finally{busy=false;document.body.classList.remove('busy')}
}
function change(i,v){if(!i.lock){if(i.on===v)delete draft[i.id];else draft[i.id]=v}}
function draw(){
 document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('primary',b.dataset.mode===db.mode))
 $('scenePanel').hidden=db.mode!=='scene'
 $('modeStatus').textContent={smart:'本地语义匹配 · 已关闭的技能可按需临时调用 · 全局开关不变',scene:'场景组合 · 智能推荐已暂停',manual:'手动选择 · 智能推荐已暂停'}[db.mode]
 $('modeStatus').parentElement.style.marginTop='16px'
 const all=db.items
 $('groups').innerHTML=Object.entries(groups).map(([g,ic])=>{
 const rows=all.filter(i=>g==='全部技能'||i.g===g)
 return '<button data-g="'+g+'" class="'+(group===g?'current':'')+'">'+icon(ic)+g+'<small>'+rows.filter(val).length+' / '+rows.length+'</small></button>'
 }).join('')
 $('summary').textContent='启用 '+all.filter(val).length+' / '+all.length
 $('scenes').innerHTML=scenes.map((x,j)=>{
 const on=new Set(x.on),active=all.every(i=>i.lock||(x.all&&!x.all.includes(i.id))||on.has(i.id)===val(i))
 return '<div class="pair '+(active?'selected':'')+'"><button data-scene="'+j+'" title="立即切换 · '+esc(x.keys)+'">'+icon(x.symbol||'bookmark')+esc(x.name)+'</button>'+(x.symbol?'':'<button data-edit="'+j+'" title="编辑场景">'+icon('ellipsis')+'</button>')+'</div>'
 }).join('')
 $('title').textContent=group
 const n=Object.keys(draft).length
 $('dock').hidden=!n;$('delta').textContent=n+' 项待应用'
 drawList()
}
function drawList(){
 const key=$('query').value.trim().toLowerCase(),f=$('filter').value
 filtered=db.items.filter(i=>(group==='全部技能'||i.g===group)&&(f==='all'||val(i)===(f==='on'))&&[i.name,i.source,i.desc,i.g].join(' ').toLowerCase().includes(key)).sort((a,b)=>a.name.localeCompare(b.name))
 $('count').textContent=filtered.length+' 项 · 已启用 '+filtered.filter(val).length
 $('list').innerHTML=filtered.map(i=>'<article class="'+(i.id in draft?'changed':'')+'"><div class="tile">'+icon(groups[i.g])+'</div><button class="detail" data-info="'+i.id+'"><strong>'+esc(i.name)+'</strong><small>'+esc(i.g)+' · '+esc(i.source)+'</small></button><button role="switch" aria-label="'+esc(i.name)+'" aria-checked="'+val(i)+'" data-skill="'+i.id+'" '+(i.lock?'disabled title="系统或名称规则保护"':'')+'></button></article>').join('')||'<p>没有符合条件的技能</p>'
 lucide.createIcons()
}
$('groups').onclick=e=>{const g=e.target.closest('button')?.dataset.g;if(g){group=g;$('query').value='';$('filter').value='all';draw()}}
$('query').oninput=$('filter').onchange=drawList
$('list').onclick=e=>{
 const b=e.target.closest('button')?.dataset;if(!b)return
 const i=db.items.find(x=>x.id===(b.skill||b.info))
 if(b.info)return modal(esc(i.name),'<p>'+esc(i.desc)+'</p><small>'+esc(i.f)+'</small>')
 const y=scrollY;change(i,!val(i));draw();scrollTo(0,y)
}
$('enable').onclick=$('disable').onclick=e=>{filtered.forEach(i=>change(i,e.currentTarget.id==='enable'));draw()}
$('undo').onclick=()=>{draft={};draw()}
$('apply').onclick=()=>request('apply',{changes:draft})
function clearDraft(){return !Object.keys(draft).length||confirm('放弃尚未应用的修改？')}
$('reload').onclick=()=>{if(clearDraft())request('read')}
function use(x){
 if(!clearDraft())return
 const on=new Set(x.on),all=new Set(x.all||db.items.map(i=>i.id))
 draft={}
 db.items.filter(i=>all.has(i.id)).forEach(i=>change(i,on.has(i.id)))
 if(!Object.keys(draft).length){dialog.close();draw();return toast('当前配置已匹配')}
 request('apply',{changes:draft})
}
function edit(j){
 const s=scenes[j]
 modal(s?'编辑场景':'保存当前选择','<form id="editor"><label>场景名称<input id="name" required maxlength="24" value="'+esc(s?.name||'')+'"></label><label>匹配词（空格或逗号分隔）<input id="keys" maxlength="250" value="'+esc(s?.keys||'')+'"></label>'+(s?'<label><input type="checkbox" id="overwrite">用当前选择替换原技能组合</label><button type="button" id="remove">删除场景</button>':'<p>保存 '+db.items.filter(val).length+' 项启用选择，包含待应用更改。</p>')+' <button class="primary">保存</button></form>')
 const next=db.scenes.slice(),idx=s?j-presets.length:next.length
 if(s)$('remove').onclick=()=>{if(confirm('删除这个自定义场景？')){next.splice(idx,1);request('save',{scenes:next})}}
 $('editor').onsubmit=e=>{
 e.preventDefault()
 const name=$('name').value.trim()
 if(!name||scenes.some(x=>x!==s&&x.name===name))return alert('请填写不同的场景名称')
 const keep=s&&!$('overwrite').checked
 next[idx]={name,keys:$('keys').value.trim(),on:keep?s.on:db.items.filter(val).map(i=>i.id),all:keep?s.all:db.items.map(i=>i.id)}
 request('save',{scenes:next})
 }
}
$('save').onclick=()=>edit()
$('scenes').onclick=e=>{const b=e.target.closest('button')?.dataset;if(b)b.edit?edit(+b.edit):use(scenes[b.scene])}
$('intent').onsubmit=e=>{
 e.preventDefault()
 const q=$('phrase').value.toLowerCase().trim()
 const hits=scenes.filter(s=>[s.name,...s.keys.split(/[\s,，、]+/)].some(k=>k&&q.includes(k.toLowerCase())))
 if(hits.length===1&&$('auto').checked&&!/不要|别|取消|不想|不用|不做|不需要/.test(q))return use(hits[0])
 $('matches').textContent=hits.length?'匹配场景  ':'未匹配到场景'
 for(const s of hits){const b=document.createElement('button');b.textContent=s.name;b.onclick=()=>use(s);$('matches').append(b)}
}
function historyList(){
 modal('备份与恢复','<button id="backup" class="primary">备份当前生效配置</button><p>仅恢复技能开关，未收录的新技能保持不变。</p>'+db.backups.map((b,j)=>'<article><div>'+b.label+' · '+b.on.length+' 项启用<br><small>'+new Date(Number(b.id.split('-')[0])).toLocaleString()+'</small></div><button data-restore="'+j+'">恢复</button></article>').join(''))
 $('backup').onclick=()=>request('backup')
 document.querySelectorAll('[data-restore]').forEach(b=>b.onclick=()=>{if(confirm('恢复此备份？当前技能开关将自动备份。'))use(db.backups[b.dataset.restore])})
}
$('history').onclick=historyList
$('modes').onclick=e=>{
 const mode=e.target.closest('button')?.dataset.mode
 if(mode&&mode!==db.mode)request('mode',{mode})
}
$('recent').onclick=async()=>{
 if(busy)return
 try{
 const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'read'})})
 db.recent=(await r.json()).recent
 showRecent()
 }catch{toast('未能读取匹配记录')}
}
function showRecent(){
 modal('Hook 匹配记录','<p>本机最近 40 条 · 载入全文表示 Hook 已提供说明，实际使用以聊天为准</p>'+(db.recent.length?db.recent.map(r=>'<article><small>'+new Date(r.time).toLocaleString()+'<br>'+esc(r.session?'会话 '+r.session:'未标记会话')+(r.engine==='fallback'?' · 语义不可用，使用规则':r.engine==='local'?' · 本地模型':'')+'</small><div>'+esc(r.skills.map(i=>[i.category,i.group===i.category?'':i.group,i.name,i.temporary?'本轮临时':'',i.loaded?'已载入全文':''].filter(Boolean).join(' · ')).join('、')||'已触发，无匹配')+'</div></article>').join('')+'<button id="empty">清空记录</button>':'<p>暂无记录</p>'))
 if($('empty'))$('empty').onclick=()=>request('clear')
}
request('read')
