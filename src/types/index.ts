/**
 * ============================================================
 * 全局类型定义（对齐后端 v0.4.0 OpenAPI）
 * ------------------------------------------------------------
 * 这里的每个 interface 都对应后端 OpenAPI 的一个 Schema。
 * 字段名严格按后端来，写错在编译期就会报错。
 *
 * 命名约定：
 *   XxxIn    —— 请求体
 *   XxxOut   —— 响应体
 *   XxxInput —— 创建/全量更新请求体（后端命名）
 *   Page<T>  —— 分页响应通用结构
 * ============================================================
 */

/* -------------------- 通用 -------------------- */

/** 分页请求参数：默认 page=1、page_size=20，最大 100 */
export interface PageQuery {
  page?: number
  page_size?: number
}

/** 分页响应通用结构 */
export interface PageResult<T> {
  items: T[]
  total: number
  page: number
  page_size: number
}

/** 健康检查响应（公开接口） */
export interface HealthOut {
  status: string
  database?: string
}

/**
 * 身份取值（后端 UserOut.identity / TokenOut.identity）
 * 注意：平台管理员不自动获得公司内权限；跨公司必须重新登录。
 */
export type Identity = '平台管理员' | '租户管理' | '普通员工'

/** 权限编码：字符串，如 tenant:member:query */
export type PermissionCode = string

/* -------------------- 认证 -------------------- */

/** 登录请求体 POST /api/v1-web/auth/login */
export interface LoginIn {
  /** 登录名（公司内唯一），不是邮箱 */
  username: string
  password: string
}

/** 登录前查询公司 GET /api/v1-web/auth/resolve-tenant */
export interface TenantLookup {
  tenant_id: string
  tenant_name: string
}

/** 登录响应 */
export interface TokenOut {
  tenant_id: string
  tenant_name: string
  access_token: string
  /** v0.5.0：一次性刷新令牌，续期后必须用新值替换旧值 */
  refresh_token: string
  /** 本次登录剩余可续期秒数 */
  refresh_expires_in: number
  token_type?: string
  expires_in: number
  identity: Identity
}

/** 续期请求体 POST /api/v1-web/auth/refresh */
export interface RefreshIn {
  refresh_token: string
}

/** 当前账号 GET /api/v1-web/auth/me */
export interface UserOut {
  tenant_id: string
  tenant_name: string
  id: string
  email: string
  username: string
  display_name: string
  identity: Identity
}

/** 修改密码 POST /api/v1-web/auth/change-password（成功后所有会话失效） */
export interface PasswordChange {
  current_password: string
  new_password: string
}

/* -------------------- 公司 / 租户 -------------------- */

/**
 * 公司信息（平台视角 / 公司视角共用）
 * v0.5.0：新增组织资料字段（信用代码、法人、联系人、地址、邮箱、介绍、logo）
 * 以及已绑定套餐摘要。
 */
export interface TenantOut {
  id: string
  name: string
  slug: string
  /** 统一社会信用代码：18 位大写字母或数字 */
  credit_code: string
  /** 法人姓名 */
  legal_representative: string
  /** 公司联系人（与所有者账号显示名独立） */
  contact_name: string
  /** 联系电话 */
  contact_phone: string
  /** 单位地址 */
  address: string
  /** 公司邮箱（与所有者账号邮箱独立） */
  company_email: string
  /** 企业介绍，最多 2000 字 */
  introduction: string
  /** logo 的 http/https 地址；空串表示未设置，只存地址不提供上传 */
  logo_url: string
  /** 已绑定套餐 ID 列表 */
  package_ids: string[]
  /** 已绑定套餐摘要（含停用套餐） */
  packages: TenantPackageSummary[]
  is_active: boolean
  /** 到期时间，UTC ISO 8601；null 表示不限 */
  expires_at: string | null
  created_at: string
}

/** 套餐摘要（嵌套在 TenantOut.packages 中） */
export interface TenantPackageSummary {
  id: string
  name: string
  is_active: boolean
}

/** 组织资料字段（公司信息编辑 / 开通公司共用） */
export interface CompanyProfileFields {
  name?: string | null
  credit_code?: string | null
  legal_representative?: string | null
  contact_name?: string | null
  contact_phone?: string | null
  address?: string | null
  company_email?: string | null
  introduction?: string | null
  logo_url?: string | null
}

/** 开通公司 POST /api/v1-web/platform/tenants */
export interface TenantCreate extends CompanyProfileFields {
  name: string
  /** 公司唯一标识：小写字母、数字、中划线，2~64 位 */
  slug: string
  credit_code: string
  legal_representative: string
  contact_name: string
  contact_phone: string
  address: string
  company_email: string
  owner_username: string
  owner_email: string
  owner_name: string
  /** 初始密码必填，6~128 位 */
  owner_password: string
  /** 套餐 ID；省略=分配启用的默认套餐，[]=不分配 */
  package_ids?: string[] | null
  is_active?: boolean
  expires_at?: string | null
}

/** 修改公司 PATCH /api/v1-web/platform/tenants/{tenant_id} */
export interface TenantPatch extends CompanyProfileFields {
  is_active?: boolean | null
  /** 必须带时区；null 表示取消到期限制 */
  expires_at?: string | null
  package_ids?: string[] | null
}

/**
 * 公司自己编辑组织资料 PATCH /api/v1-web/tenant/profile
 * v0.5.0 新增：只有组织资料字段，不能改 is_active / expires_at / package_ids
 */
export type CompanyProfilePatch = CompanyProfileFields

/* -------------------- 成员 -------------------- */

/** 公司成员 GET /api/v1-web/tenant/members */
export interface MemberOut {
  username: string
  /** 成员记录 ID（不是用户 ID） */
  id: string
  user_id: string
  email: string
  display_name: string
  department_id: string | null
  is_active: boolean
  is_owner: boolean
  role_ids: string[]
}

/** 新增成员 POST /api/v1-web/tenant/members（password 必填且 6~128 位） */
export interface MemberCreate {
  username: string
  email: string
  display_name: string
  password: string
  role_ids?: string[]
  department_id?: string | null
}

/** 修改成员 PATCH /api/v1-web/tenant/members/{member_id} */
export interface MemberPatch {
  is_active?: boolean | null
  role_ids?: string[] | null
  department_id?: string | null
}

/* -------------------- 角色 -------------------- */

/** 角色 GET /api/v1-web/tenant/roles */
export interface RoleOut {
  id: string
  name: string
  description: string
  /** 完整权限编码列表 */
  permissions: string[]
  /** 菜单及按钮授权 ID（必须在套餐范围内） */
  menu_ids: string[]
}

/**
 * 角色创建/全量更新 PUT / POST
 * permissions 在 PUT 中省略会清空；menu_ids 与 permissions 合并生效。
 */
export interface RoleInput {
  name: string
  description?: string
  permissions?: string[] | null
  menu_ids?: string[] | null
}

/** 权限项：code + 中文名 */
export interface PermissionOut {
  code: string
  name: string
}

/* -------------------- 部门 -------------------- */

/**
 * 部门树节点（v0.6.3：GET /tenant/departments 直接返回此结构，不分页）。
 * 后端已组装好 children，前端无需再建树；叶子 children=[]，顶级 parent_id=null。
 */
export interface DepartmentOut {
  id: string
  name: string
  parent_id: string | null
  /** 子节点；叶子为 [] */
  children: DepartmentOut[]
}

/** 部门创建/全量更新 */
export interface DepartmentInput {
  name: string
  parent_id?: string | null
}

/* -------------------- 菜单 -------------------- */

/** 菜单类型：目录 / 页面 / 按钮 */
export type MenuType = 'directory' | 'menu' | 'button'
/** 可见范围：平台专属 / 租户专属 / 两端共用 */
export type MenuAudience = 'platform' | 'tenant' | 'shared'

/** 菜单节点（平台完整列表 / 单个菜单） */
export interface MenuOut {
  id: string
  name: string
  parent_id: string | null
  type: MenuType
  audience: MenuAudience
  route_path: string
  component_path: string
  icon: string
  is_active: boolean
  sort_order: number
  permission_code: string | null
  /** 内置菜单只读，功能绑定受保护 */
  built_in: boolean
  /** 基础登录入口，不依赖套餐授权 */
  base_access: boolean
  created_at: string
}

/** 菜单树节点（/auth/menus、/tenant/role-menu-options 返回） */
export interface MenuTree extends MenuOut {
  children?: MenuTree[]
}

/** 菜单创建/全量更新 */
export interface MenuInput {
  name: string
  parent_id?: string | null
  type: MenuType
  audience: MenuAudience
  route_path?: string
  component_path?: string
  icon?: string
  is_active?: boolean
  sort_order?: number
  permission_code?: string | null
}

/* -------------------- 套餐 -------------------- */

/** 套餐 GET /api/v1-web/platform/packages */
export interface PackageOut {
  id: string
  name: string
  description: string
  is_active: boolean
  /** 人民币元，仅展示 */
  price: string
  /** 有效天数，null 永久；本期不执行到期控制 */
  validity_days: number | null
  menu_ids: string[]
  /** 系统默认套餐，只读 */
  is_default: boolean
  created_at: string
}

/** 套餐创建/全量更新 */
export interface PackageInput {
  name: string
  description?: string
  is_active?: boolean
  price?: number | string
  validity_days?: number | null
  menu_ids?: string[]
}

/** 给公司分配套餐 PUT /api/v1-web/platform/tenants/{tenant_id}/packages */
export interface PackageAssignment {
  /** 整体替换，[] 清空，重合功能合并去重 */
  package_ids: string[]
}

/* -------------------- 字典 -------------------- */

/** 字典分类 GET /api/v1-web/platform/dictionaries */
export interface DictionaryOut {
  id: string
  name: string
  /** 全局唯一编码，创建后不可改 */
  code: string
  description: string
  is_active: boolean
  sort_order: number
  created_at: string
}

/** 字典分类创建/全量更新 */
export interface DictionaryInput {
  name: string
  code: string
  description?: string
  is_active?: boolean
  sort_order?: number
}

/** 字典项 */
export interface DictionaryItemOut {
  id: string
  dictionary_id: string
  /** v0.6.3 新增：所属分类编码（只读派生字段，创建/更新时不传） */
  code: string
  label: string
  /** 分类内唯一，创建后不可改 */
  value: string
  is_active: boolean
  sort_order: number
  remark: string
  created_at: string
}

/** 字典项创建/全量更新 */
export interface DictionaryItemInput {
  label: string
  value: string
  is_active?: boolean
  sort_order?: number
  remark?: string
}

/** 按编码读取字典选项 GET /api/v1-web/auth/dictionaries/{code}/options */
export interface DictionaryOptions {
  code: string
  name: string
  items: DictionaryItemOut[]
}

/* -------------------- 审计日志 -------------------- */

/** 审计日志（平台与租户共用） */
export interface AuditOut {
  id: string
  tenant_id: string | null
  actor_id: string | null
  action: string
  target_id: string | null
  details: Record<string, unknown>
  created_at: string
}
