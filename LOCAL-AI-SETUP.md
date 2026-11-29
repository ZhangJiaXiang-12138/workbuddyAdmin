# 本地 AI 编码方案：WorkBuddy 决策 + 本地模型干活

> **已更新（2026-11-29）：改用 VS Code + Cline 方案，请优先看 `VSCODE-AI-SETUP.md`。**
> 本文是旧的 Aider 终端方案，保留作参考，不再作为默认工作流。

适用机器：RTX 3060 12GB / 113GB 磁盘 / Windows
实验对象：本目录（hunAdmin/frontend），已建好 git 基线和 AGENTS.md

---

## 一、选型结论

### 本地模型：qwen3.5:9b

| 维度 | 说明 |
|---|---|
| 显存 | Q4_K_M 约 6.6GB 权重 + 64K 上下文缓存约 2GB ≈ 8.6GB，**12GB 卡全量装得下** |
| 速度 | RTX 3060 上约 30~50 tok/s |
| 能力 | 工具调用强（BFCL-V4 66.1 分），LiveCodeBench 65.6，能读代码截图 |
| 为什么不是更大的 | qwen3-coder:30b / 27b 需 16GB+，会溢出到内存掉到个位数速度 |
| 为什么不是 qwen2.5-coder:7b | 它更适合行内补全；agent 改多文件任务 9b 更稳 |

备选：`qwen2.5-coder:7b`（4.7GB，更轻，纯代码补全/小改可用）。两个都拉也行，Ollama 按需切换。

### 调用工具：Aider（终端版）

| 工具 | 判断 |
|---|---|
| **Aider（选它）** | 终端运行，**git 原生：每次改动自动 commit**，改坏了 `git reset` 一键回滚；原生支持 Ollama；不需要 VS Code |
| Cline | 能力相近但**必须装 VS Code**（你机器没装），且默认每步审批较繁琐 |
| Roo Code | 同 Cline，多模式更强但更重，留到熟练后再说 |
| Continue | 仓库已只读、不再维护，排除 |

**为什么 Aider 最适合你**：它是终端工具，跟 git 深度绑定——每次 AI 改动自动生成一个 commit。
配合我们刚建的 git 基线，你随时能 `git log` 看它改了什么、`git diff` 审查、`git reset --hard` 回滚。
这正好落实了"机器验证 + 可回滚"的质量保障思路。

---

## 二、安装步骤（按顺序执行）

### 第 1 步：装 Ollama
官网 https://ollama.com/download 下载 Windows 安装包，一路下一步。
装完打开新的终端，验证：
```bash
ollama --version
```

### 第 2 步：拉模型
```bash
ollama pull qwen3.5:9b
```
（约 6.6GB，113GB 磁盘随便放。想加备选就再执行 `ollama pull qwen2.5-coder:7b`）

### 第 3 步：装 Aider
用 Python 的 venv 隔离，别污染系统环境：
```bash
python -m venv C:/Users/admin/ai-venv
C:/Users/admin/ai-venv/Scripts/activate
python -m pip install aider-install -i https://pypi.tuna.tsinghua.edu.cn/simple
aider-install
```

### 第 4 步：设置 Ollama 地址（永久）
```cmd
setx OLLAMA_API_BASE http://127.0.0.1:11434
```
设完**必须重开终端**才生效。

### 第 5 步：启动 Aider
```bash
cd C:/Users/admin/Desktop/hunAdmin/frontend
C:/Users/admin/ai-venv/Scripts/activate
aider --model ollama_chat/qwen3.5:9b
```
- 注意是 `ollama_chat/` 前缀，不是 `ollama/`，否则代码编辑质量明显变差
- 首次会问是否读 `AGENTS.md`，选 yes；它会把项目契约纳入上下文
- 看到 `Unknown context window size` 警告可忽略，Aider 会自动放大窗口

---

## 三、第一个实验任务（低风险、可回滚）

目标不是解决复杂问题，是**验证链路通不通、它读不读得懂项目**。

在 Aider 对话框里输入（可直接复制）：

```
只读分析，不要修改任何文件。
请阅读 AGENTS.md 和 src/api/tenant.ts，
列出这个文件的每个函数对应后端哪个接口路径，
并指出有没有哪个函数缺少 JSDoc 注释。
只输出清单，不要动代码。
```

**判断标准**：
- 能准确列出函数名和接口路径 → 它读懂了项目，可以进行下一步
- 列错或答非所问 → 先换 `qwen2.5-coder:7b` 或把上下文调大，别急着让它改代码

第二步（确认读懂后再做，单文件、易回滚）：
```
给 src/api/tenant.ts 里缺少 JSDoc 的函数补上注释，
说明函数用途和对应接口路径。只改这一个文件，不要改其他文件。
改完告诉我改了什么。
```

改完后你亲自验收：
```bash
npm run build                    # 必须通过
git diff                         # 看它到底改了什么
git log --oneline -3             # 看它生成的 commit
```
不满意就回滚：`git reset --hard HEAD~1`

---

## 四、日常协作的正确姿势

1. **WorkBuddy 出规格**：在这里把需求说清楚，让我输出"改哪个文件、改成什么样、验收标准"的文字规格
2. **复制到 Aider 执行**：把规格贴进 Aider，让它改
3. **机器验证**：`npm run build` 通过才算完，不通过把报错原样贴回 Aider 自修（最多两轮）
4. **人工审查**：`git diff` 看改动，重点看权限/套餐/组织字段这几处（AGENTS.md 里标了坑）
5. **两轮还不行**：带着 `git diff` 和报错回到 WorkBuddy，让我重新出更细的规格

省额度的关键：**WorkBuddy 只输出文字规格（几百 token），不读整份代码；
Aider 负责读写文件和跑 build（本地免费）。**

---

## 五、不要交给本地模型的活

- 权限、套餐、租户隔离逻辑（AGENTS.md 第 4 节）——不确定就停下来问
- 跨 3 个以上文件的重构
- 任何删数据的操作

---

## 六、常用命令速查

```bash
# 看 AI 改了什么
cd C:/Users/admin/Desktop/hunAdmin/frontend
git diff                          # 未提交的改动
git log --oneline -5              # 最近的提交（Aider 每次改动都会生成）

# 回滚
git reset --hard HEAD~1           # 撤销最后一次提交
git reset --hard fe5d1d7          # 回到最初的基线

# 验收
npm run build

# Ollama 运维
ollama list                       # 已装模型
ollama ps                         # 当前加载的模型占多少显存
```
