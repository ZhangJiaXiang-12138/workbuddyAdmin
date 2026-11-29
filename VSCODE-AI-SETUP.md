# VSCode + Cline 本地 AI 工作流（当前实际配置）

适用机器：RTX 3060 12GB / Windows
项目：`C:/Users/admin/Desktop/hunAdmin/frontend`
状态：**Ollama / 模型 / VSCode / Cline 均已安装，Ollama 侧已配置完成（2026-11-29）**
当前模型：**`qwen3.5:9b-32k`**（已验证工具调用正常，Cline 可真正读写文件）

---

## 一、当前实际配置（已装好）

| 项 | 实际值 |
|---|---|
| Ollama | 0.40.19，安装路径 `C:\Users\admin\AppData\Local\Programs\Ollama\ollama.exe`，服务已在运行 |
| 在用模型 | `qwen3.5:9b`（6.6GB，原生 256K 上下文） |
| 已建 32K 版本 | `qwen3.5:9b-32k`（用 `Modelfile.ollama` 创建，32K 上下文，工具调用已实测正常） |
| 旧模型（保留不用） | `qwen2.5-coder:7b` / `qwen2.5-coder:7b-32k` |
| VSCode | 已安装，中文语言包已装 |
| Cline | 4.1.28（`saoudrizwan.claude-dev`） |
| 项目规则 | `.clinerules` 已建，Cline 每次对话自动读取，内含 `AGENTS.md` 契约要点 |
| Git 推送 | 仓库本地已配 `http://127.0.0.1:7897` 代理，改完 `git commit` 后直接 `git push` |

> **为什么换掉 7B**：`qwen2.5-coder:7b` 在 Ollama 下有个已知 bug——它把工具调用输出成裸 JSON 文本，
> 不带 `<tool_call>` 标签，Cline 无法执行（表现为"模型说要读文件，但什么都没做"）。
> Cline 官方修复 PR #15734 截至 2026-11-29 仍未合并，4.1.28 不含该修复。
> `qwen3.5:9b` 工具调用实测正常，**只用这 1 个模型**，旧的 7B 留着别用即可（想省磁盘可卸载）。

---

## 二、还差一步：Cline 里选模型（需要你点几下，约 1 分钟）

> **最容易踩的坑：VSCode 的工作区根目录必须是 `C:/Users/admin/Desktop/hunAdmin/frontend`，不能是父目录 `hunAdmin`。**
> 打开父目录时，Cline 的当前目录是 `hunAdmin`，它找不到根目录的 `AGENTS.md` 和 `.clinerules`，
> 相对路径 `src/api/tenant.ts` 也会失效，模型就会回答"我无法访问项目文件"。
> 验证方法：看编辑器顶部面包屑，第一个字必须是 `frontend`，不能是 `hunAdmin`。
> 切换方法：`Ctrl+K` 再按 `Ctrl+O` → 选 `hunAdmin/frontend` 文件夹 → 重新打开 Cline 对话。

Cline 4.x 的 API 配置不在 VSCode 的 settings.json 里，必须在它自己的设置面板点选，这一步没法替你做：

1. 用 `Ctrl+K` `Ctrl+O` 打开**项目根目录** `C:/Users/admin/Desktop/hunAdmin/frontend`（不是父目录 `hunAdmin`）
2. 左侧找到 Cline 图标（没看到就按 `Ctrl+Shift+P` 输入 `Cline: Open in New Tab`）
3. 点 Cline 面板顶部的 **齿轮（Settings）**
4. **API Provider** 选 `Ollama`
5. **Base URL** 填 `http://localhost:11434`（默认就是）
6. **Model** 改成 `qwen3.5:9b-32k`（手动输入或下拉选；**别选成 `qwen2.5-coder:7b-32k` 或 `nomic-embed-text`**——前者有工具调用 bug，后者是嵌入模型不能聊天）
7. **Context Window** 填 `32768`（必须和模型的 num_ctx 一致）
8. 把 **Auto-approve**（自动批准）相关的开关全部关掉：读文件可以自动，改文件和执行命令必须每次问你
9. 关掉设置面板，回到对话输入框

配置完成后，在 Cline 输入框里发第一条测试消息（**必须是具体任务，不要问"你能不能读文件"这类是非题——模型会直接聊天而不调用工具**）：

```text
请读取 src/api/tenant.ts 文件，
列出里面每个导出函数对应的后端接口路径（HTTP 方法和 URL）。
只读分析，不要修改任何文件。
```

能准确列出来 → 链路通了，可以开始干活。
**成功的标志**：Cline 会显示一个工具调用卡片（写着 `read_files` 和文件路径），而不是一段 JSON 文本。
如果它只输出一段 `{"name": ...}` 的 JSON 而没有执行，说明 Model 还选在旧的 7B——回设置改成 `qwen3.5:9b-32k`。
如果提示"无法访问文件"，确认 VSCode 标题/面包屑显示的是 `frontend` 而不是 `hunAdmin`。

---

## 三、以后具体怎么工作（核心流程）

### 角色分工

- **我（WorkBuddy）**：出「规格」——告诉你改哪个文件、改成什么样、验收标准是什么。只输出文字，不读整份代码，省你的 ChatGPT 额度。
- **Cline（本地模型）**：干活的——按规格读文件、改代码、跑构建。免费，但每次改动要你审批。
- **你**：把关的——看 diff 对不对、跑不跑命令、提交不提交。

### 标准流程（每次改动都走这 6 步）

1. **在这里说需求**：例如「给成员列表加一个按手机号搜索的条件」。我会输出一份明确规格：改哪个文件、加什么字段、调哪个接口、怎么验收。
2. **把规格贴进 Cline**：它读代码、给出改动 diff，你在编辑器里逐个文件点批准。**别让它一次改一大堆文件**，一次一个点。
3. **跑构建**：让它执行 `npm run build`（或你自己跑）。构建过了才算完成；失败就把报错原样贴回 Cline 让它自修，最多两轮。
4. **审查 diff**：VSCode 左侧 Source Control 里看它到底改了什么。重点盯权限、套餐、组织字段这几处（AGENTS.md 第 4 节列了坑）。
5. **提交并推送**：你确认没问题后执行：
   ```bash
   git add 具体文件        # 不要 git add . 一把梭
   git commit -m "feat: 加了手机号搜索"
   git push
   ```
   每次改完都提交一次（AGENTS.md 第 8 节）。前提：你的代理软件（7897 端口）开着。
6. **两轮还修不好**：`git reset --hard HEAD~1` 回滚，带着 diff 和报错回到这里，我重新出更细的规格。

### 用 Cline 的注意事项

- `.clinerules` 已自动加载项目契约，不用每次重复叮嘱；但复杂任务开头仍可补一句「先读 AGENTS.md」。
- 它执行任何命令前都会问你，**看清楚再点批准**，尤其是带删除、reset、force 的命令。
- 不要让它一次改 3 个以上文件，也不要让它碰权限/套餐/租户隔离逻辑——这些不确定就停下来问我。
- 本地 9B 模型仍会犯错，这是正常的。架构决策和最终把关还是由我来做。
- `qwen3.5:9b` 默认开启 thinking（思考链），复杂任务会慢一些但更准；响应里看到思考过程是正常的。

---

## 四、常用命令速查

```bash
# 构建验收（每次改完必跑）
cd C:/Users/admin/Desktop/hunAdmin/frontend
npm run build

# 提交与推送
git status
git add 具体文件
git commit -m "feat: 说明"
git push

# 回滚最近一次提交
git reset --hard HEAD~1

# Ollama 运维
ollama list                                  # 已装模型
ollama ps                                    # 当前加载的模型和显存占用
ollama run qwen3.5:9b-32k                    # 直接对话测试
ollama rm qwen2.5-coder:7b                   # 旧模型不用了，可卸载省磁盘（可选）
```

---

## 五、不要交给本地模型的活

- 权限、套餐、租户隔离逻辑（AGENTS.md 第 4 节）——不确定就停下来问
- 跨 3 个以上文件的重构
- 任何删数据的操作
- git 提交、推送、强推、回滚
