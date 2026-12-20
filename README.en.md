# SkillDesk

**Keep your AI Skills organized.**

> More Skills. Less Chaos.
>
> Give every Skill its moment to shine.

[简体中文](README.md) | [English](README.en.md)

![SkillDesk dashboard](preview.png)

*Dashboard preview: Smart mode with sample skill data*

## 👋 Why SkillDesk?

Are your Skills getting harder and harder to keep track of?

Have you installed hundreds of Skills, only to find that Codex can discover and use just a fraction of them?

Do you keep finding interesting Skills on GitHub, installing them excitedly, and then never touching them again?

Agent Skills are exploding in number. Whether you work in software development, academic research, data analysis, writing, web design, or video production, there is always another Skill worth trying. But once your collection grows from dozens to hundreds, things start to get messy:

- Skills are scattered across different directories and plugins, with no single place to manage them.
- The more you install, the harder it is to remember what you actually have.
- Many Skills overlap in what they do.
- Context budgets are limited, so some installed Skills never make it into the model's initial visible list.
- You end up spending more time managing your AI's tools than doing the work you wanted AI to help with.

I am a heavy Codex user who loves collecting Skills. When my collection reached hundreds, I realized I needed a tool to manage them more than I needed to find the next great Skill.

So I built **SkillDesk**.

## 🚀 What is SkillDesk?

SkillDesk is a local Skills manager and matcher for Codex. It gathers Skills scattered across local directories and plugin caches into one dashboard where you can toggle them in bulk, and on every prompt it picks at most four candidate Skills for the model to consider.

The idea is simple:

**You can own a lot of Skills without cramming all of them onto your AI's desk at once.**

Just as you would not pile every app in your computer onto your desktop, your AI does not need to face hundreds of possibly irrelevant Skills on every task. SkillDesk looks for a healthier balance between a rich Skills ecosystem and a limited model context.

## 💡 Problems we want to solve

### 01. Messy Skill management

Installing Skills should be fun, not a maintenance burden for your future self. SkillDesk brings local skills, `.agents` directories, and plugin caches into one list that you can filter by category, name, and status, then toggle in batches.

### 02. Installed does not mean available

A Skill sitting on disk does not guarantee that your AI will discover it, let alone use it at the right moment. SkillDesk listens through the `UserPromptSubmit` Hook, reads the current prompt, and hands the model the candidate Skills and their paths for this turn.

### 03. Context is a finite resource

Context is precious. Rather than letting dozens of unrelated Skills compete for it, SkillDesk's Smart mode recommends at most four candidates per prompt, so you do not need to put your entire library on the table.

### 04. Different tasks need different capabilities

Coding calls for developer tools; paper writing calls for research tools; video work calls for creative tools. SkillDesk offers three working modes — Smart, Scene, and Manual — and lets you save your current toggle selection as a custom Scene with keywords for quick switching.

## 🎯 Our vision

- Make Skill management simple.
- Keep valuable Skills from being forgotten.
- Make your AI's toolbox cleaner and more efficient.
- Let you explore great open-source Skills with confidence.

I hope that one day we will no longer obsess over whether we have installed 100, 300, or 1,000 Skills, and only ask:

**What do I want AI to help me accomplish today?**

Let SkillDesk handle the rest.

## ✨ Features

### 🗂️ Unified scanning and categorized management

- Scans the Codex skills directory, `~/.agents/skills`, and common plugin cache layouts (see Compatibility).
- Reads each `SKILL.md` for its name and description, and groups Skills into categories such as Research & Literature, Docs & Slides, Fiction Writing, Blender, Superpowers, and Other Plugins.
- Browse by category, search by keyword, filter by enabled state, and enable or disable Skills in batches.
- Changes are staged for review first, can be undone, and are only written after you click Apply Changes.
- System skills and protected entries are locked to prevent accidental edits.

### 🎛️ Three working modes

| Mode | Best for | How it works |
| --- | --- | --- |
| Smart (default) | Switching between writing, coding, research, and more | Picks at most 4 candidates on every prompt while preserving global toggles |
| Scene | Focusing on one kind of work for a while | Applies preset or custom Scenes with one click, or finds a Scene by keyword |
| Manual | Precise control over always-on Skills | Filters by category, name, and status, then applies batch changes |

- **Smart mode**: the Hook matches intent from your prompt. Skills disabled by path can still be recommended as "temporary for this turn" candidates without changing their global toggle. Skills disabled by name and Skills inside disabled plugins are excluded.
- **Scene mode**: includes sample combinations for research study, fiction writing, 3D production, video editing, and software development. You can also save the current selection as a custom Scene with matching keywords.
- **Manual mode**: pauses smart recommendations entirely so you decide which Skills stay enabled.
- In Scene and Manual modes, the Hook returns no recommendations.

### 🎬 Scene combinations and keyword auto-switch

- Click any Scene to apply its combination. Custom Scenes can be edited (name, keywords, whether to overwrite the Skill set with the current selection) or deleted.
- Type a phrase in the Scene panel to search for matching Scenes. With Auto-switch enabled, a Scene is applied only when it is the sole match and the phrase contains no negation.

### 🧠 Intent-based smart matching (Hook)

- Reads the current prompt through Codex's `UserPromptSubmit` Hook, so you do not have to pick Skills by hand.
- Recognizes explicit mentions (`$skill` / `$source:name`), built-in intent rules, names and keywords of saved Scenes, substring matches against Skill descriptions, and optional local semantic matching.
- Supports single-turn opt-outs such as "don't use any skills", and ignores pure greetings, thanks, and list-style questions such as "what skills do I have".
- Respects `allow_implicit_invocation: false` in `agents/openai.yaml`: those Skills are only recommended when explicitly named.
- Returns at most 4 deduplicated candidates per turn. When eligible, it appends the full `SKILL.md` of the top candidate to `additionalContext` (with size and directory limits; see How It Works).

### 🔍 Optional local semantic matching

- Can run the quantized `Xenova/paraphrase-multilingual-MiniLM-L12-v2` model locally for better multilingual and paraphrase matching.
- You place the model files yourself; inference stays entirely on your machine. Only Skill vectors are cached, and queries remain in memory.
- If the model is missing, fails to load, or times out, SkillDesk falls back to rule matching automatically.

### 🛡️ Safe writes, backup, and restore

- Only touches Skill toggles under `skills.config` in `config.toml`; MCP and other configuration stay untouched.
- Validates that the resulting TOML matches expectations exactly, writes via a temporary file and atomic rename, and detects external configuration changes.
- Creates a snapshot automatically before every apply; you can also back up manually or restore historical snapshots from Backup & Restore.
- Snapshots store only Skill IDs and toggle states, not Skill files, and cannot bring back deleted Skills.

### 📋 Match history

- Keeps the last 40 Hook invocations with category, time, a session hash fragment (first 10 hex characters of the SHA-256 of `session_id`), matching engine, and matched Skills.
- Never stores the raw prompt. A history entry only proves that matching happened; whether a Skill was actually read and executed still depends on the tool log and client permissions for that turn.

## 🖥️ Interface

The dashboard is built from `index.html`, `app.js`, and `style.css`, using only local static assets with no external CDN dependency. The left sidebar shows categories and enabled counts; the top bar switches modes and opens Backup & Restore and Match History; the list area supports search, status filters, batch actions, and Skill details.

## 📦 Installation

**Requirements**

- Node.js 24 (tested on Windows; other versions and platforms are unverified)
- An existing readable Codex configuration and local Skills
- The repository does not bundle third-party Skills, personal configuration, or model weights

```bash
git clone https://github.com/2022010152/SkillDesk.git
cd SkillDesk
npm ci --ignore-scripts
npm test
npm start
```

> On Windows PowerShell, if `npm.ps1` is blocked by the execution policy, use `npm.cmd` instead, for example `npm.cmd ci --ignore-scripts`.

Then open [http://127.0.0.1:17863/](http://127.0.0.1:17863/). Press `Ctrl+C` to stop the service. If the port is already in use, check whether another instance is already running.

## 📖 Quick Start

1. **Start the manager**: run `npm start` and open the address above.
2. **Back up first**: open Backup & Restore and click "Back up current active configuration" to save your starting toggles.
3. **Browse and adjust**: pick a category on the left, use search and status filters to find Skills, flip switches, then click Apply Changes at the bottom.
4. **Save a reusable combination**: pick a set of Skills, click Save Scene, and give it a name and keywords for one-click switching later.
5. **Choose a working mode**: pick Smart, Scene, or Manual according to your habits.
6. **(Optional) Install the Hook**: configure `hooks.json` as described below to enable Smart mode in the chat box.
7. **(Optional) Enable semantic matching**: place the model files and build the index as described in Optional Local Semantic Matching.

**About configuration directories**

- By default, SkillDesk reads `.codex/config.toml` under your home directory.
- If `CODEX_HOME` is set, the manager and the Hook must use the same value.
- Scanning covers the Codex skills directory (`skills/`), `~/.agents/skills`, and common plugin cache layouts.
- After installing new Skills, click the refresh button at the top right to rescan.

## 🔌 Hook Setup (enable smart recommendations)

The dashboard works on its own. Automatic matching also requires a Codex client that supports and has enabled `UserPromptSubmit`.

1. Back up your existing `hooks.json` and `config.toml` in the Codex configuration directory.
2. Replace the path in the example below with your actual installation directory. If you already have Hooks, append the object to the `hooks.UserPromptSubmit` array and keep your other entries.
3. Make sure the client can find `node`.
4. Review and trust the command in your client. If it does not take effect after registration, reload the client.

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

Once the Hook is active, you can close the dashboard and stop the local service; smart matching does not require the manager to stay running.

**How to verify**

Install Humanizer, then send "帮我把这句话改得更像人写的" (make this sentence sound more human) in the chat box, refresh the manager, and open Match History. If no new entry appears, check Smart mode, Hook trust status, the Node path, and the configuration directory in that order. If an entry appears but the expected Skill is missing, confirm the Skill is in the list and try naming it explicitly with `$humanizer`.

> The Hook supplies candidate paths through `additionalContext` and appends the top Skill's full text when eligible. A history entry only proves that matching happened; actual reading and execution depend on the tool log and client permissions for that turn.

## 🧠 Optional Local Semantic Matching

Matching works out of the box with rules, names, and Scene keywords — no model required. For multilingual semantic matching, download the following files from [Xenova/paraphrase-multilingual-MiniLM-L12-v2](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2/tree/main) and keep this directory layout inside the project:

```text
models/mini/
  config.json
  tokenizer.json
  tokenizer_config.json
  onnx/model_quantized.onnx
```

Then run this from the project directory:

```bash
npm run index
```

This builds the local index. If the model is missing, fails to load, or times out, matching falls back to rules. Newly added Skills are picked up in later scans; after adding many at once, rebuild the index. Both `models/` and `data/` are listed in `.gitignore` and will not be committed.

## ⚙️ How It Works

```text
Prompt
  └─ UserPromptSubmit Hook
       └─ router.cjs
            ├─ Intent parsing (ignore small talk, list requests, and negated clauses)
            ├─ Candidate sources: explicit mention → built-in rules → saved Scenes → description substring → optional local semantics
            ├─ Filtering: disabled entries, plugin-level disables, explicitOnly Skills unless named
            ├─ Deduplicate, keep at most 4 candidates
            └─ additionalContext (names, paths, temporary flags, loaded flags + full text of the top Skill)
```

**Matching priority (highest first)**

1. **Explicit mention**: `$skill`, `$source:source-name`, or an English Skill name of at least 7 characters appearing in the prompt.
2. **Built-in intent rules**: the `rules` regex table in `router.cjs`, covering common intents across Superpowers workflows, research writing, Docs & Slides, fiction, video, and 3D.
3. **Saved Scenes**: when a Scene name or keyword matches, its selected Skills are pushed (if more than 4, the top 2 by semantic ranking are taken).
4. **Description substring**: after stripping common leading phrases, match the remaining prompt against Skill descriptions.
5. **Optional semantic matching**: local vector similarity must clear a threshold (0.66 when other matches exist, 0.52 otherwise; stop once the score is more than 0.05 below the top score; temporary recommendations need at least 0.56).

**Language of the built-in rules**

The `rules` table is written mainly for Chinese intent phrases and also recognizes some English keywords. When nothing matches, it returns an empty result instead of forcing a recommendation.

**Limits on attaching the top Skill's full text**

The full text is attached only when the top hit comes from explicit mention or rule matching, its `SKILL.md` sits inside an allowed root (`.codex/skills`, `.codex/plugins/cache`, `.agents/skills`), is no larger than 14 KB, starts with `---`, and contains the Skill name. Otherwise only the path is provided.

**Where data lives**

The `data/` directory stores Scenes (`scenes.json`), mode (`mode.json`), backup snapshots, the semantic index (`mini-v1.json`), and the last 40 match records (`recent.json`).

## 🔌 Compatibility

| Item | Current status |
| --- | --- |
| Operating system | Tested on Windows; macOS / Linux unverified |
| Runtime | Tested on Node.js 24 (`npm test`: 19 tests, all passing) |
| Codex configuration | Supports default `~/.codex/config.toml` or a custom `CODEX_HOME` |
| Skill sources | `skills/`, `.system` system Skills, `.agents/skills`, plugin-cache `skills/` and `.codex-plugin/migrated-command-skills/` |
| Codex++ | Scans and classifies `codex-plus` plugin cache paths; Hook availability depends on whether the client supports and trusts `UserPromptSubmit` |
| UI language | Simplified Chinese only at the moment |

**Out of scope for now**: MCP server configuration, installing or uninstalling Skills, editing `SKILL.md` content, and cross-device sync. SkillDesk only handles Skill toggles, Scene combinations, and matching recommendations.

## 🛡️ Data and Safety

- **Localhost only**: the service binds to `127.0.0.1:17863`, validates `Host`, `Origin`, and `Content-Type`, sets a CSP, and enforces a request body size limit.
- **Guarded config writes**: validates TOML structure before applying, modifies only Skill toggles, compares against the original content to avoid clobbering external edits, and replaces files atomically through a temporary file.
- **Automatic backups**: a snapshot is taken before every write; restoring a snapshot also backs up the current toggles first.
- **Local first**: no telemetry, analytics, or cloud requests. The semantic model is downloaded manually from Hugging Face and runs locally; remote model loading is disabled at runtime.
- **No prompt logging**: match records store only time, session hash fragment, engine, and Skill names — never the raw prompt.
- **Mind the context boundary**: Skill paths and any appended `SKILL.md` full text enter the Codex model context, so only use Skills from trusted sources.
- **Snapshot limits**: restore only reverts Skill toggles. It cannot restore deleted Skill files, leaves newly discovered Skills unchanged, and does not manage MCP configuration.
- **Uninstall**: restore toggles as needed, remove the SkillDesk entry from `hooks.json`, stop the service, then move the project directory away. Keep a copy of `data/` separately if you want to preserve Scenes and backups.

## 🧪 Development and Tests

| File | Responsibility |
| --- | --- |
| `server.cjs` | Directory scanning, config validation and atomic writes, backup snapshots, local HTTP service, and `--test-copy` sandbox |
| `router.cjs` | `UserPromptSubmit` Hook, intent parsing, rule / Scene / description / semantic matching, and context output |
| `semantic.cjs` | Optional local vector index and similarity ranking (`npm run index` builds the full index) |
| `index.html` / `app.js` / `style.css` | Local dashboard |
| `skilldesk.test.cjs` | 19 automated tests |

`npm test` uses sample Skills and a temporary configuration to cover Chinese intent matching, temporary recommendations, mode switching, disable policies, explicit-only restrictions, no prompt logging, backup and restore, concurrent modification protection, and MCP configuration preservation. It needs neither a real Skill library nor model files.

## 🗺️ Roadmap

Possible directions for future work — not commitments to specific features or dates:

- One-click Hook installation and self-check to reduce manual `hooks.json` editing;
- Custom matching rules and more built-in Scene templates;
- Guided model download and index management for semantic matching;
- Dashboard localization (Simplified Chinese only today);
- Compatibility validation for macOS / Linux and more Codex clients;
- A demo GIF and more real screenshots.

## ❓ FAQ

**Q: I installed a Skill, but Smart mode does not recommend it. Why?**

First confirm you are in Smart mode, the Hook is trusted by the client, and the Node path is correct. Then check whether the Skill is disabled by name, whether its plugin is disabled, and whether it sets `allow_implicit_invocation: false` (such Skills must be named with `$skill-name`). If you are simply using different wording, try enabling optional local semantic matching.

**Q: Match history shows an entry, but the model does not seem to use the Skill.**

A record only proves that the Hook returned a candidate. Whether the model reads `SKILL.md` and follows it depends on client tool permissions, model judgment, and the context of that turn.

**Q: Does it need internet access or an API key?**

No. Management, rule matching, and history all run locally. The optional semantic model is downloaded manually from Hugging Face once and then runs offline. If the model is missing, rule matching is used as a fallback.

**Q: Will SkillDesk modify my MCP configuration?**

No. Writes only touch `skills.config` in `config.toml`, and the TOML is validated before writing to ensure nothing else changed. The test suite includes a case for preserving MCP configuration.

**Q: I disabled a Skill, but Smart mode still recommends it. Why?**

If it was disabled through a path rule, Smart mode may still pass it to the model as a "temporary for this turn" candidate, along with a note that global toggles are not changed; the toggle in the configuration stays as it is. To exclude it completely, disable it by name in `skills.config` in `config.toml` (`name = "skill-name"`, `enabled = false`), or switch to Scene / Manual mode. System Skills and protected entries cannot be turned off from the dashboard.

**Q: How do I stop SkillDesk from recommending Skills?**

Include "don't use any skills" in the prompt to skip matching for that turn. To pause recommendations persistently, switch to Scene or Manual mode, or remove the Hook from `hooks.json`.

**Q: Does it support macOS / Linux?**

The code is written in Node.js and aims to stay cross-platform, but it has only been verified on Windows with Node.js 24. Feedback from other platforms is welcome.

## 📄 License

This repository does not include a `LICENSE` file yet, so all rights are reserved by default. If you intend to release it under MIT, Apache-2.0, or another license, add the corresponding `LICENSE` file at the repository root first and update this section accordingly.

## ⭐ Support the Project

If you are a heavy AI user who loves collecting Skills, or you have been frustrated by messy Skill management, I hope SkillDesk helps you.

If you like this project, a Star would mean a lot! Feel free to share your experience, feature ideas, and issues through Issues.

Let's build a better AI Skills management tool together.

**Collect freely. Manage smartly. Work efficiently.**

---

[简体中文](README.md) | [English](README.en.md)
