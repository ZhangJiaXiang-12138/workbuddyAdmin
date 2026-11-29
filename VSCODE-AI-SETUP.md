# VSCode + 本地模型方案（2026-11-29 版）

适用机器：RTX 3060 12GB / Windows / 113GB 磁盘
适用项目：`C:/Users/admin/Desktop/hunAdmin/frontend`
本文件取代 `LOCAL-AI-SETUP.md` 的 Aider 终端优先方案；旧文件保留作参考。

---

## 一、先回答你的两个问题

### 1）要不要装两个本地模型？

**不用。先装 1 个就够：`qwen3.5:9b`。**

| 场景 | 模型数量 | 说明 |
|---|---|---|
| 日常改代码、跨文件重构、看 build 报错 | 1 个 | `qwen3.5:9b`（Q4，约 6.6GB），工具调用和多文件编辑都够 |
| 额外想要 Copilot 式 Tab 灰色补全 | +1 个小模型 | 再加 `qwen2.5-coder:1.5b`（约 1GB）专门做补全，不是再装一个 9B |

关键提醒：
- 12GB 显存**同时只跑得动一个主力模型**。两个 9B 轮流切也可以，但没意义，还占磁盘。
- Ollama 默认上下文只有 4096，**必须手动调到 32768**，否则 Cline 读长文件会丢上下文。
- 如果以后加了小补全模型，设 `OLLAMA_MAX_LOADED_MODELS=1`，避免两个模型抢显存。

### 2）为什么改用 VSCode？

之前的 Aider 是终端工具，每次改动自动 commit，适合「全自动信任 AI」。
你现在的需求是「改完我先看 diff、确认了再提交」，VSCode + Cline 更合适：

- Cline 在编辑器里给出 **diff 预览**，每个文件改动要你点批准才写入；
- 跑命令（比如 `npm run build`）也要你批准，不会偷偷执行；
- VSCode 自带 Source Control 面板，`git diff` / `git log` / 回滚都是图形化；
- 不用换编辑器，终端、代码、AI 对话在一个窗口里。

---

## 二、工具选型结论

| 角色 | 选择 | 理由 |
|---|---|---|
| 编辑器 | VS Code 1.146+ | 安装扩展方便，git 集成好 |
| AI 编程插件 | **Cline**（扩展 ID：`saoudrizwan.claude-dev`） | 开源免费、支持 Ollama、agent 读写文件、diff 审批、工具调用强 |
| 本地推理 | Ollama | `qwen3.5:9b` 官方 tag，6.6GB，原生工具调用，32K 上下文约 8~9GB 显存，12GB 卡放得下 |
| 可选补全 | Continue + `qwen2.5-coder:1.5b` | Continue 已被 Cursor 收购、停止维护但本地功能仍可用；不急，先用 Cline 跑顺再说 |

不推荐一开始就上 Continue 的原因：它现在处于冻结维护状态，配置容易踩到已失效的云端 `uses:` 写法；而且 Cline 本身已经能完成「读代码—改代码—跑 build」的闭环。

---

## 三、安装步骤

### 第 1 步：装 VS Code

官网 https://code.visualstudio.com/ 下载 Windows 安装包，一路下一步。
装完验证：

```bash
code --version
```

### 第 2 步：装 Cline 扩展

VS Code 里按 `Ctrl+Shift+X`，搜索 `Cline`，认准发布者 `saoudrizwan`（扩展 ID `saoudrizwan.claude-dev`），点安装。
或者命令行：

```bash
code --install-extension saoudrizwan.claude-dev
```

装完左侧活动栏会出现 Cline 图标；没出现就按 `Ctrl+Shift+P` 输入 `Cline: Open in New Tab`。

### 第 3 步：装 Ollama + 拉模型

官网 https://ollama.com/download 下载安装，然后：

```bash
ollama pull qwen3.5:9b
ollama list
```

### 第 4 步：把上下文调到 32K（关键）

在项目根目录建一个 `Modelfile`（内容如下），再基于它建一个 32K 版本：

```text
FROM qwen3.5:9b
PARAMETER num_ctx 32768
```

```bash
ollama create qwen3.5:9b-32k -f Modelfile
ollama list        # 确认出现 qwen3.5:9b-32k
```

> 模型名必须和 `ollama list` 输出的完全一致，Cline 里填错一个字符就会静默加载失败。

可选（中文 Windows 全局设环境变量，设完重开终端）：

```cmd
setx OLLAMA_MAX_LOADED_MODELS 1
```

### 第 5 步：Cline 设置

点 Cline 面板顶部齿轮：

| 设置项 | 填什么 |
|---|---|
| API Provider | `Ollama` |
| Base URL | `http://localhost:11434`（默认就是这个） |
| Model | `qwen3.5:9b-32k`（**不要选到 `nomic-embed-text`，那是嵌入模型，不能聊天**） |
| Context Window | `32768`，必须和上面的 `num_ctx` 一致 |
| Auto-approve | 全部关掉：读文件可自动，写文件/执行命令必须逐次批准 |

首次进入可能让选四种模式，选 **Bring my own API key / 自己配置 provider**，本地 Ollama 不需要付费 Key。

### 第 6 步：加 `.clineignore`

项目根目录已有 `.gitignore`，再建一个 `.clineignore`：

```text
node_modules/
dist/
package-lock.json
```

防止本地模型把几十 MB 的依赖目录读进上下文。

---

## 四、日常协作流程（省 ChatGPT 额度的关键）

1. **在 WorkBuddy 出规格**：把需求说清楚，让我输出「改哪个文件、改成什么样、验收标准」的文字规格（几百 token，不读整份代码）。
2. **把规格贴进 Cline**：它读文件、给 diff，你逐个批准。
3. **跑构建**：在 VS Code 终端执行 `npm run build`，必须通过；失败就把报错原样贴回 Cline 自修，最多两轮。
4. **人工审查**：Source Control 里看 `git diff`，重点盯权限、套餐、租户隔离、组织字段这几处（`AGENTS.md` 第 4 节列了坑）。
5. **提交并推送**：每完成一次改动，按 `AGENTS.md` 第 8 节提交一次，推送到 GitHub。
6. **两轮还不行**：`git reset --hard HEAD~1` 回滚，带着 diff 和报错回 WorkBuddy 重新出更细的规格。

---

## 五、第一次实验任务（低风险，验证链路）

在 Cline 对话框里输入：

```text
只读分析，不要修改任何文件。
请阅读 AGENTS.md 和 src/api/tenant.ts，
列出这个文件的每个函数对应后端哪个接口路径，
并指出有没有哪个函数缺少 JSDoc 注释。
只输出清单，不要动代码。
```

判断标准：能准确列出函数名和接口路径 → 链路通了；列错或答非所问 → 先检查模型是不是选成了 `nomic-embed-text`、上下文是不是 32K。

第二步（确认读懂后再做）：

```text
给 src/api/tenant.ts 里缺少 JSDoc 的函数补上注释，
说明函数用途和对应接口路径。只改这一个文件，不要改其他文件。
```

验收：

```bash
npm run build
git diff
```

---

## 六、不要交给本地模型的活

- 权限、套餐、租户隔离逻辑（`AGENTS.md` 第 4 节）——不确定就停下来问
- 跨 3 个以上文件的重构
- 任何删数据的操作
- 改 git remote / 强推 / 回滚到很远的历史

---

## 七、常用命令速查

```bash
# 构建验收
npm run build

# 看改动
git diff
git log --oneline -5

# 回滚最近一次提交
git reset --hard HEAD~1

# Ollama 运维
ollama list                       # 已装模型
ollama ps                         # 当前加载的模型和显存占用
ollama run qwen3.5:9b-32k         # 直接对话测试
```
