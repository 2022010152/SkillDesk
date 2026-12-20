# SkillDesk

在本机管理 Codex 技能，按任务挑选本轮要用的技能。

写作时说「帮我把这句话改得更像人写的」，调试时说「排查登录失败的问题」。安装了对应技能并接入 Hook 后，SkillDesk 会分别推荐 Humanizer 和 Superpowers 的 `systematic-debugging`。你可以在「匹配记录」查看结果。

![SkillDesk 智能模式，使用示例技能数据](preview.png)

## 选择工作方式

| 模式 | 适合什么任务 | 工作方式 |
| --- | --- | --- |
| 智能（默认） | 写作、编程、科研来回切换 | 每次提交提示词时选出最多 4 个候选，保留全局开关状态 |
| 场景 | 一段时间专注同类工作 | 使用预设组合，或选好技能后点「保存场景」并设置关键词 |
| 手动 | 精确控制常驻技能 | 按分类、名称和状态筛选，批量调整后点「应用更改」 |

**关掉全局开关后，智能模式仍可临时推荐按路径停用的技能。** 按名称禁用的技能和已禁用插件中的技能会被排除。要求显式调用的技能请用 `$技能名` 点名。单轮可以写「不要调用技能」，要持续暂停 SkillDesk 的推荐，请切到手动或场景模式。

## 快速开始

已在 Windows 和 Node.js 24 环境测试。需要已有可读取的 Codex 配置和本地技能。仓库不附带第三方技能、个人配置或模型权重。

```powershell
git clone https://github.com/2022010152/SkillDesk.git
cd SkillDesk
npm.cmd ci --ignore-scripts
npm.cmd test
npm.cmd start
```

打开 [本地管理器](http://127.0.0.1:17863/)，先用「备份与恢复」保存当前开关。关闭服务可按 Ctrl+C。若端口已占用，先检查是否已有实例运行。

默认读取用户目录下的 `.codex/config.toml`。自定义了 `CODEX_HOME` 时，管理器与 Hook 需要使用相同的值。扫描范围包括 Codex 技能目录、用户目录的 `.agents/skills` 和部分插件缓存结构。安装技能后点击重新扫描。系统技能和受保护条目会锁定。

## 接入聊天框

管理界面可以独立使用。自动匹配还需要支持并已启用 `UserPromptSubmit` 的 Codex 客户端。

1. 在 Codex 配置目录备份现有的 `hooks.json` 和 `config.toml`。
2. 将下面的示例路径换成实际安装目录。若已有 Hook，只向 `hooks.UserPromptSubmit` 数组追加相应对象，保留其他条目。确保客户端能找到 `node`。
3. 在客户端检查并信任该命令。首次注册后若没有生效，请重新加载客户端。Hook 生效后可关闭管理页面和服务。

```json
{
  "hooks": {
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node \"D:/Tools/SkillDesk/router.cjs\"",
            "timeout": 5
          }
        ]
      }
    ]
  }
}
```

**验证方法**　安装 Humanizer 后在聊天框发送「帮我把这句话改得更像人写的」，刷新管理器并打开「匹配记录」。没有新记录时，检查智能模式、Hook 信任状态、Node 路径和配置目录。记录存在但没命中时，先确认技能在列表中，再试 `$humanizer`。

Hook 通过 `additionalContext` 提供候选路径，符合条件时附上首项技能全文。命中记录只能证明匹配发生过。是否实际读取并执行技能，还要看本轮工具记录和客户端权限。

## 可选的本地语义匹配

默认可使用规则、名称和场景关键词。要增加多语言语义匹配，请从 [Xenova/paraphrase-multilingual-MiniLM-L12-v2](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2/tree/main) 获取以下文件，保留目录结构。

```text
models/mini/
  config.json
  tokenizer.json
  tokenizer_config.json
  onnx/model_quantized.onnx
```

在项目目录运行 `npm.cmd run index` 生成本地索引。模型缺失、加载失败或超时时会回退到规则匹配。新增技能会在后续扫描中纳入，批量新增后可重新建立索引。

## 备份、隐私和卸载

- 服务只监听 `127.0.0.1:17863`。应用开关前会检查配置版本、校验 TOML 内容并保存快照。出现配置冲突时请重新扫描再操作。
- 快照只保存技能标识与开关状态。恢复依赖技能路径，无法找回已删除的技能文件。MCP 配置不在管理范围内。
- `data/` 保存场景、模式、备份、索引及最近 40 条匹配记录。记录含时间、会话哈希片段和匹配信息，不保存原始提示词。技能路径和可能附带的正文会进入 Codex 模型上下文，请只使用可信技能。
- 卸载前按需恢复开关，从 `hooks.json` 移除 SkillDesk 对应条目，停止服务后再移走项目目录。需要保留场景和备份时，请单独保存 `data/`。

## 开发与测试

`server.cjs` 负责目录扫描、配置校验和本地服务。`router.cjs` 处理 Hook，`semantic.cjs` 负责可选的向量检索。界面由 `index.html`、`app.js` 和 `style.css` 构成。

`npm.cmd test` 使用示例技能和临时配置，覆盖中文意图、模式切换、禁用策略、备份恢复、并发修改防护和 MCP 配置保留。测试无需真实技能库或模型。
