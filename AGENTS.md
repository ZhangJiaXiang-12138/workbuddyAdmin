# 项目契约（AI 编码前必读）

本文件是 hunAdmin 前端的**唯一事实来源**。任何 AI 助手（本地模型或云端）在修改本项目代码前，
必须先完整阅读本文件，并严格遵守以下约定。违反约定的改动一律视为无效。

---

## 1. 项目定位

多租户 SaaS 后台管理系统的前端。本公司自用，后期卖给其他公司。
- 平台端：管理租户、套餐、菜单、字典、平台日志
- 租户端：公司信息、人员、角色、部门、操作日志、个人中心

后端由独立项目 `C:/Users/admin/Desktop/cahtAdmin` 提供（Python + FastAPI，v0.6.2）。

---

## 2. 技术栈（禁止引入其他 UI 库或状态管理库）

| 项 | 版本/选择 |
|---|---|
| 框架 | Vue 3.5（Composition API + `<script setup lang="ts">`） |
| 语言 | TypeScript 5.7（strict 模式） |
| 构建 | Vite 6.2 |
| UI 组件 | **Element Plus 2.9，所有 UI 必须用 Element Plus 组件，禁止手写原生 input/button/table** |
| 图标 | @element-plus/icons-vue |
| 状态管理 | Pinia 2.3 |
| HTTP | axios 1.8（统一走 `src/api/request.ts`） |
| 路由 | vue-router 4.5 |

TS 配置开启了 `noUnusedLocals` 和 `noUnusedParameters`：
**任何未使用的变量、导入、参数都会导致构建失败。写完必须自查。**

---

## 3. 目录结构

```
src/
├── api/          # 接口封装：request.ts(拦截器) / auth.ts / platform.ts / tenant.ts
├── router/       # 路由表，路径必须与后端菜单 route_path 对齐
├── stores/       # Pinia：user.ts 是登录态/权限/菜单的唯一来源
├── types/        # 所有 TS 类型，对应后端 OpenAPI Schema
├── layout/       # MainLayout.vue 动态侧边栏
├── views/        # 页面：auth / platform / tenant / profile
└── main.ts
```

新增 API 函数时：**先加类型到 `types/index.ts`，再加函数到对应 `api/*.ts`，用 `@/api` 出口暴露。**

---

## 4. 接口契约（后端 v0.6.2）

- 前缀：`/api/v1-web`，开发代理已在 `vite.config.ts` 配好，代码中写相对路径
- 分页Param：`page=1`、`page_size=20`，**page_size 上限 100**
- 错误格式：`{ error: { code, message, request_id } }`，`message` 可能是字符串，也可能是 `[{field, message}]`
- 完整接口清单：后端 `docs/handoff/openapi.json`（共 52 个操作），**改接口前先查它**

### 登录流程（两步，不可简化）
1. `POST /auth/resolve-tenant`，body `{ name }`（公司全名），拿 `tenant_id`
2. `POST /auth/login`，body `{ username, password }`，**必须带 header `X-Tenant-ID`**
3. 平台入口公司名填 `admin`，平台 tenant_id 固定 `00001`

### 身份与权限
- 身份用 `identity` 字符串：`平台管理员` / `租户管理` / `普通员工`
- 权限码三段式：`tenant:member:query` 这类
- **v0.6.1 起：租户菜单严格等于套餐，所有者没有默认菜单，不要写"所有者默认全权限"逻辑**

### 组织字段（v0.5 起，坑最多）
- 字段：`credit_code`、`legal_representative`、`contact_name`、`contact_phone`、`address`、
  `company_email`、`introduction`、`logo_url`、`package_ids`
- **后端拒绝所有组织字段传 `null`**，只有 `introduction` 和 `logo_url` 能用空字符串清空
- 表单里这些字段必须设为必填，直接提交字符串，**不要写空串转 null 的转换**

### 密码规则
- 新建成员 / 修改密码 / 新建公司初始密码：长度 **6~128**（不是 12）

### 套餐与菜单
- 平台改租户套餐后，租户菜单立即生效；菜单只由套餐决定，无基础菜单兜底
- 套餐弹窗里 `el-tree` 必须带 `check-strictly`，**不要提交 `getHalfCheckedKeys()`**，
  后端 `ancestors()` 会自动补上级目录
- 数据库菜单路径：`/tenants`、`/menus`、`/package`（不是 `/platform/tenant` 这类）

---

## 5. 编码规范

1. 每个文件顶部写 JSDoc 注释块，说明职责、对应接口、关键约束
2. 关键逻辑写行内中文注释，解释「为什么」而不是「做了什么」
3. 函数命名用动词开头：`loadList`、`openEditDialog`、`handleSubmit`
4. 缩进 2 空格，语句末尾加分号风格保持与现有文件一致（现有文件多数无分号，跟随即可）
5. 新增页面后同步在 `router/index.ts` 注册，`meta.title` 用中文
6. 禁止硬编码 API base URL，一律走 `src/api/request.ts`

---

## 6. 验收命令（每次改完必须自己跑）

```bash
cd C:/Users/admin/Desktop/hunAdmin/frontend
npm run build
```

**构建通过才算完成。** 常见失败原因：未使用的导入/变量、类型不匹配、组织字段传了 null。

---

## 7. AI 协作规则

- 一次只改一个明确的点，不要顺手重构无关代码
- 改之前先读相关文件，不要凭猜测写字段
- 遇到权限、套餐、租户隔离相关逻辑，**不确定就停下来问，不要自己拿主意**
- 不要修改 `node_modules`、`dist`、`package-lock.json`
- 改完执行 `npm run build`，把结果如实报告
- 本地 AI 工具用 VS Code + Cline + Ollama，详细配置见 `VSCODE-AI-SETUP.md`

---

## 8. Git 提交与同步规则（每次改完必须执行）

**用户要求：每次改完都提交一次。** 顺序不可颠倒：

1. `npm run build` 通过（不通过不算完成）
2. `git status` 确认改动范围，只看本次该改的文件
3. `git add` 只加相关文件，不要 `git add .` 一把梭
4. `git commit -m "类型: 简短说明"`（类型用 `feat` / `fix` / `docs` / `chore` / `refactor`）
5. 推送到 GitHub 仓库 `ZhangJiaXiang-12138/workbuddyAdmin` 的 `main` 分支
6. 推送失败要如实报告，不要假装成功，也不要跳过提交

当前远端地址：

```bash
https://github.com/ZhangJiaXiang-12138/workbuddyAdmin.git
```

推送方式（已验证可用）：本机 git 直接走 WorkBuddy 代理会被 502 拦截，
但用户自己的本地代理 `http://127.0.0.1:7897` 可用，已写入仓库本地配置
（`http.proxy` / `https.proxy`），并设 `push.default=upstream`。
所以正常提交后直接执行：

```bash
git push
```

即可推送到 `origin/main`（本地分支名 `master` 跟踪远端 `main`）。
若 7897 代理没开，git 会连不上 GitHub，先启动代理软件再推。
