# 前端适配后端 v0.6.3 —— 任务计划书

> 给本地 Cline（qwen3.5:9b-32k）执行。按任务顺序做，**一个任务一个 commit**。
> 后端实时文档：`http://127.0.0.1:8000/openapi.json`（version 0.6.3，52 个接口）。
> 已完成基线：前端 52 个 API 全覆盖，**唯一差异是 v0.6.3 改了 2 个响应/路径结构**。
> 不要重构无关代码，不要碰权限/套餐/租户隔离逻辑。

## 总验收标准（每个任务都要满足）

- `npm run build` 零错误（TS 开启 `noUnusedLocals`，未使用变量会失败）
- 不修改 `node_modules`、`dist`、`package-lock.json`
- 改完由用户审 diff 并提交，Cline 不要自行 git commit/push
- 注释用中文解释「为什么」，接口注释标注对应后端路径

---

## 任务 1：部门接口改为树结构（破坏性变更，必须做）

### 背景（为什么改）

v0.6.3 把 `GET /api/v1-web/tenant/departments` 从**分页扁平列表**改成**完整嵌套树数组**：
- 不再有 `items` / `total` / `page` / `page_size`，分页参数被忽略
- 直接返回 `DepartmentTree[]`，每个节点 `{ id, name, parent_id, children }`
- 顶级 `parent_id = null`，叶子 `children = []`，无部门返回 `[]`
- 不要新增 `/departments/tree` 之类的接口，后端没有这个路径

### 改动文件 1：`src/types/index.ts`

把部门类型改为：

```ts
/** 部门树节点（v0.6.3：GET /tenant/departments 直接返回此结构，不再分页） */
export interface DepartmentOut {
  id: string
  name: string
  parent_id: string | null
  /** 子节点；叶子为 []，由后端组装好，不需要前端再建树 */
  children: DepartmentOut[]
}
```

删除原来的 `DepartmentNode` 别名（如果全项目不再引用；先 grep 确认再删）。
`DepartmentInput` 保持不变（`name` + 可选 `parent_id`）。

### 改动文件 2：`src/api/tenant.ts`

```ts
/** v0.6.3：部门改为完整树数组，不分页 */
export function listDepartments(): Promise<DepartmentOut[]> {
  return request.get('/api/v1-web/tenant/departments')
}
```

注意：签名去掉 `params: PageQuery`，返回类型从 `PageResult<DepartmentOut>` 改成 `DepartmentOut[]`。

### 改动文件 3：`src/views/tenant/DepartmentView.vue`

- 删掉 `buildTree()` 函数（后端已组装好 children，前端不要再建树）
- `loadDepartments()` 改为：
  ```ts
  const res = await tenantApi.listDepartments()
  list.value = res
  total.value = res.length   // 如果保留“共 N 个部门”显示
  ```
- `total` 若只用于那一行显示，保留并改成树数组长度即可；不用分页组件的地方不要引入
- 树形表格的 `:tree-props="{ children: 'children' }"` 保持，现在数据自带 children 正好用上
- 顶部注释里「列表（分页）」「后端返回扁平列表」改为「完整树，不分页」

### 改动文件 4：`src/views/tenant/MemberView.vue`

第 100~105 行附近，原来：

```ts
const [roles, departments] = await Promise.all([
  ...
  tenantApi.listDepartments({ page: 1, page_size: 100 })
])
departmentOptions.value = departments.items
```

改为：

```ts
const [roles, departments] = await Promise.all([
  ...
  tenantApi.listDepartments()   // v0.6.3 返回完整树，不再分页
])
departmentOptions.value = departments
```

注意：`departmentOptions` 的用途如果只是 el-select 的普通下拉，树结构可能需要用 `el-tree-select` 才能展示层级；**先确认它当前绑定的组件**：
- 如果是 `el-select` + `el-option`：只取 `v-for="d in departmentOptions"` 仍能显示（children 被忽略），可以保持原样
- 如果要展示层级：改用 `el-tree-select`，props 配 `{ label: 'name', value: 'id', children: 'children' }`
优先保持简单：能编译、能选部门即可，不要顺手改 UI 风格。

### 验收

- `grep -rn "listDepartments" src/` 确认所有调用点都不再传 `PageQuery`、不再用 `.items`
- `npm run build` 通过
- 页面打开部门管理，能看到层级缩进（后端已给 children）

---

## 任务 2：字典 by-code 接口路径与响应字段变更

### 背景（为什么改）

v0.6.3 把 `GET /api/v1-web/platform/dictionaries/by-code/{code}/items` 改成：

**`GET /api/v1-web/platform/dictionaries/by-code/items`**
- `code` 改为**可选查询参数** `?code=xxx`（不是路径参数）
- 不传 `code` 返回所有分类的字典项（空字符串 `''` 会 422）
- 返回完整 `DictionaryItemOut[]`，不分页
- 每个字典项**新增 `code` 字段**（所属分类编码，只读派生）
- 包含停用分类下的项和停用项，按 sort_order、id 升序
- 仍是平台接口，需要 `X-Tenant-ID: 00001`

### 改动文件 1：`src/types/index.ts`

`DictionaryItemOut` 新增 `code` 字段：

```ts
export interface DictionaryItemOut {
  id: string
  dictionary_id: string
  /** v0.6.3 新增：所属分类编码（只读派生字段，创建/更新时不传） */
  code: string
  label: string
  value: string
  is_active: boolean
  sort_order: number
  remark: string
  created_at: string
}
```

`DictionaryItemInput` 保持不变（**不要**加 `code`，后端不接受）。

### 改动文件 2：`src/api/platform.ts`

```ts
/**
 * v0.6.3：按分类编码查询全部字典项（含停用项）。
 * code 可选：不传返回所有分类；传空字符串后端会 422，调用方需自行 trim。
 */
export function listDictionaryItemsByCode(code?: string): Promise<DictionaryItemOut[]> {
  return request.get('/api/v1-web/platform/dictionaries/by-code/items', {
    params: code ? { code } : undefined
  })
}
```

### 改动文件 3：`src/views/platform/DictionaryView.vue`

- 顶部注释里的路径改为 `/platform/dictionaries/by-code/items`
- `loadItemsByCode()` 调用保持 `platformApi.listDictionaryItemsByCode(code)`，签名兼容
- 查询结果表格增加一列显示 `code`（所属分类），因为现在返回的数据带这个字段，方便核对
- 空字符串校验保持（现在前端拦住，避免后端 422）

### 验收

- `npm run build` 通过
- 弹窗输入 `customer_level` 查询能返回结果；不传 code 能返回所有字典项（可在 API 里手动测）
- 表格显示新增的「所属分类」列

---

## 任务 3：业务表单改用字典选项接口（功能补全，非破坏性）

### 背景

v0.6.3 文档明确要求：**租户业务表单读取下拉选项应使用 `GET /auth/dictionaries/{code}/options`，不要用平台接口**。
前端 `authApi.getDictionaryOptions` 已封装但**没有任何页面在用**。
本任务把它接到实际业务表单，让字典真正发挥作用。

### 先确认再做

先 grep 一下项目里哪些表单字段适合用字典（例如成员/公司资料里的「客户等级」「行业」之类）。
**如果当前表单没有明显的字典型字段，就跳过本任务，不要硬造字段。**

### 如果做，改动方式

1. 在对应表单组件 import `authApi`
2. `onMounted` 时调用 `authApi.getDictionaryOptions('字典编码')`
3. 返回值结构 `{ code, name, items }`，用 `items` 渲染 `el-option`
4. 退出登录时清理缓存（如果有做缓存）

### 验收

- 不硬造业务字段；没有合适场景就明确报告"跳过，原因：xxx"
- 若做了，`npm run build` 通过

---

## 任务 4：全量接口一致性复核（只读，不改代码）

按顺序核对 `http://127.0.0.1:8000/openapi.json`（v0.6.3，52 个接口）与 `src/api/*.ts`：

- [ ] 52 个接口都有对应前端函数（含 2 个 health）
- [ ] 所有路径、HTTP 方法、路径参数名一致
- [ ] 请求体字段与后端 schema 一致（特别注意密码 6~128、组织字段禁止 null）
- [ ] 响应类型与后端 schema 一致（任务 1、2 已修的除外）

输出一份清单：哪些已对齐、哪些有差异。**只报告，不改代码。**

---

## 任务 0：修复菜单点击无反应（最高优先级，先做这个）

### 现象

平台管理员点「字典管理」「全系统操作日志」没反应（跳回工作台）；公司账号还有更多菜单点不动。

### 根因（已查证，不要重新调查）

后端数据库 `chat_admin.menus` 里所有菜单的 `route_path` 是**简短路径**，前端路由表还是**旧的长路径**，点击后匹配不到路由 → 落到 `/:pathMatch(.*)*` → 重定向回 `/`。

数据库真实路径（权威，2026-11-29 查询结果）：

| 菜单名 | 数据库 route_path | 前端当前 path | 是否匹配 |
|---|---|---|---|
| 工作台 | `/dashboard` | `dashboard` | ✅ |
| 租户管理 | `/tenants` | `tenants` | ✅ |
| 租户套餐 | `/package` | `package` | ✅ |
| 菜单管理 | `/menus` | `menus` | ✅ |
| 个人中心 | `/profile` | `profile` | ✅ |
| **字典管理** | `/dictionaries` | `platform/dictionary` | ❌ |
| **全系统操作日志** | `/platform-logs` | `platform/audit` | ❌ |
| 公司信息 | `/company` | `tenant/profile` | ❌ |
| 人员管理 | `/users` | `tenant/member` | ❌ |
| 角色管理 | `/roles` | `tenant/role` | ❌ |
| 部门管理 | `/departments` | `tenant/department` | ❌ |
| 操作日志 | `/logs` | `tenant/audit` | ❌ |

注意：`/account`、`/organization`、`/overview`、`/system` 是 directory（分组标题），不需要注册路由；
`/profile/password` 是头像菜单入口，不在数据库菜单里，保持原样。

### 改动文件 1：`src/router/index.ts`

把 children 里这 7 个路由的 `path` 改成数据库真实值（`meta`、组件、name 全部不动）：

| 原 path | 改成 |
|---|---|
| `tenant/profile` | `company` |
| `tenant/member` | `users` |
| `tenant/role` | `roles` |
| `tenant/department` | `departments` |
| `tenant/audit` | `logs` |
| `platform/dictionary` | `dictionaries` |
| `platform/audit` | `platform-logs` |

保留 `platform/package → /package` 的重定向兼容规则。
更新文件顶部注释里的示例路径（改成 `/dashboard`、`/users`、`/menus` 等真实值）。

### 改动文件 2：`src/views/DashboardView.vue`

这里所有 `hasMenuPath()` 和 `router.push()` 都用了旧路径，必须同步改，否则快捷按钮点了没反应：

| 原路径 | 改成 |
|---|---|
| `/tenant/profile` | `/company` |
| `/tenant/member` | `/users` |
| `/tenant/role` | `/roles` |
| `/tenant/department` | `/departments` |
| `/tenant/audit` | `/logs` |
| `/platform/dictionary` | `/dictionaries` |

涉及位置：第 26、60、62、127、128、134、135、139、140、144、145、149、150、154、155 行（先 grep 确认）。

### 不要做的事

- 不要改数据库中的 route_path（前端适配后端，不是反过来）
- 不要新增路由别名把旧路径也留着（保持干净；内部系统没有历史链接兼容需求）
- 不要改 `stores/user.ts` 的 `hasMenuPath` / `homePath` 逻辑——它们已经正确读取数据库返回的 route_path，路径对齐后自动生效
- 不要碰 `MainLayout.vue` 的 `ensureLandingPage`——同样是路径对齐后自动生效

### 验收

- `grep -rn "tenant/profile\|tenant/member\|tenant/role\|tenant/department\|tenant/audit\|platform/dictionary\|platform/audit" src/` 无残留（注释里说明历史原因的除外）
- `npm run build` 通过
- 重新登录（确保菜单数据刷新）后，逐个点击所有菜单都能进入对应页面，标题正确
- 特别是「字典管理」「全系统操作日志」能打开

---

## 执行顺序与提交

| 顺序 | 任务 | 是否必须 | commit 建议 |
|---|---|---|---|
| 0 | **菜单路径对齐（当前最急）** | 必须（不改菜单点不动） | `fix: 对齐数据库菜单 route_path，修复菜单无法进入` |
| 1 | 部门树结构 | 必须（不改会显示不出部门） | `fix: 适配 v0.6.3 部门接口树结构` |
| 2 | 字典 by-code | 必须（不改查询会 404） | `fix: 适配 v0.6.3 字典 by-code 接口变更` |
| 3 | 业务表单字典选项 | 条件执行 | `feat: 业务表单接入字典选项` |
| 4 | 全量复核 | 必须（只读） | 不需要提交 |

每个任务改完：跑 `npm run build` → 审 diff → 由用户提交推送。
**不要一次改完所有任务再提交**，每完成一个就停一次。
