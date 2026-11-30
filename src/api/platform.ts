/**
 * ============================================================
 * 平台级接口（/api/v1-web/platform/*）—— 对齐后端 v0.4.0
 * ------------------------------------------------------------
 * 只有平台管理员可用：租户管理、菜单管理、套餐管理、字典管理、平台审计。
 * 所有平台接口必须带固定平台 ID（00001），由 request 拦截器自动注入。
 * ============================================================
 */
import request from './request'
import type {
  TenantOut,
  TenantCreate,
  TenantPatch,
  AuditOut,
  MenuOut,
  MenuTree,
  MenuInput,
  PermissionOut,
  PackageOut,
  PackageInput,
  PackageAssignment,
  DictionaryOut,
  DictionaryInput,
  DictionaryItemOut,
  DictionaryItemInput,
  PageQuery,
  PageResult
} from '@/types'

/* -------------------- 租户管理 -------------------- */

/** 公司列表（支持 name 包含匹配、is_active 筛选） */
export function listTenants(
  params: PageQuery & { name?: string; is_active?: boolean }
): Promise<PageResult<TenantOut>> {
  return request.get('/api/v1-web/platform/tenants', { params })
}

/** 开通公司及所有者 */
export function createTenant(data: TenantCreate): Promise<TenantOut> {
  return request.post('/api/v1-web/platform/tenants', data)
}

/** 修改公司状态与到期时间 */
export function updateTenant(
  tenantId: string,
  data: TenantPatch
): Promise<TenantOut> {
  return request.patch(`/api/v1-web/platform/tenants/${tenantId}`, data)
}

/** 平台审计日志 */
export function listPlatformLogs(
  params: PageQuery
): Promise<PageResult<AuditOut>> {
  return request.get('/api/v1-web/platform/audit-logs', { params })
}

/* -------------------- 菜单管理 -------------------- */

/** 完整菜单树 */
export function listMenuTree(): Promise<MenuTree[]> {
  return request.get('/api/v1-web/platform/menus')
}

/** 后端支持的权限标识（新增菜单时绑定用） */
export function listPlatformPermissions(): Promise<PermissionOut[]> {
  return request.get('/api/v1-web/platform/permissions')
}

/** 新增菜单/目录/按钮 */
export function createMenu(data: MenuInput): Promise<MenuOut> {
  return request.post('/api/v1-web/platform/menus', data)
}

/** 全量替换菜单配置 */
export function replaceMenu(
  menuId: string,
  data: MenuInput
): Promise<MenuOut> {
  return request.put(`/api/v1-web/platform/menus/${menuId}`, data)
}

/** 删除未使用的菜单 */
export function deleteMenu(menuId: string): Promise<void> {
  return request.delete(`/api/v1-web/platform/menus/${menuId}`)
}

/* -------------------- 套餐管理 -------------------- */

/** 套餐列表（支持 name / is_active 筛选） */
export function listPackages(
  params: PageQuery & { name?: string; is_active?: boolean }
): Promise<PageResult<PackageOut>> {
  return request.get('/api/v1-web/platform/packages', { params })
}

/** 创建套餐 */
export function createPackage(data: PackageInput): Promise<PackageOut> {
  return request.post('/api/v1-web/platform/packages', data)
}

/** 套餐详情 */
export function getPackage(packageId: string): Promise<PackageOut> {
  return request.get(`/api/v1-web/platform/packages/${packageId}`)
}

/** 全量替换套餐 */
export function replacePackage(
  packageId: string,
  data: PackageInput
): Promise<PackageOut> {
  return request.put(`/api/v1-web/platform/packages/${packageId}`, data)
}

/** 删除未分配套餐 */
export function deletePackage(packageId: string): Promise<void> {
  return request.delete(`/api/v1-web/platform/packages/${packageId}`)
}

/** 查看公司已绑定套餐 */
export function getTenantPackages(tenantId: string): Promise<PackageOut[]> {
  return request.get(`/api/v1-web/platform/tenants/${tenantId}/packages`)
}

/** 分配公司套餐（整体替换） */
export function assignTenantPackages(
  tenantId: string,
  data: PackageAssignment
): Promise<PackageOut[]> {
  return request.put(`/api/v1-web/platform/tenants/${tenantId}/packages`, data)
}

/* -------------------- 字典管理 -------------------- */

/** 字典分类列表 */
export function listDictionaries(
  params: PageQuery & { name?: string }
): Promise<PageResult<DictionaryOut>> {
  return request.get('/api/v1-web/platform/dictionaries', { params })
}

/** 新增字典分类 */
export function createDictionary(data: DictionaryInput): Promise<DictionaryOut> {
  return request.post('/api/v1-web/platform/dictionaries', data)
}

/** 全量替换字典分类 */
export function replaceDictionary(
  dictionaryId: string,
  data: DictionaryInput
): Promise<DictionaryOut> {
  return request.put(`/api/v1-web/platform/dictionaries/${dictionaryId}`, data)
}

/** 删除空字典分类 */
export function deleteDictionary(dictionaryId: string): Promise<void> {
  return request.delete(`/api/v1-web/platform/dictionaries/${dictionaryId}`)
}

/** 字典项列表 */
export function listDictionaryItems(
  dictionaryId: string,
  params: PageQuery
): Promise<PageResult<DictionaryItemOut>> {
  return request.get(`/api/v1-web/platform/dictionaries/${dictionaryId}/items`, { params })
}

/**
 * 按编码查询全部字典项（不分页，v0.6.3）。
 * GET /api/v1-web/platform/dictionaries/by-code/items?code=xxx
 * code 是可选查询参数：不传返回所有分类，传空字符串后端会 422（调用方先 trim）。
 * 包含停用分类与停用项；业务表单应改用 authApi.getDictionaryOptions 只取启用项。
 */
export function listDictionaryItemsByCode(code?: string): Promise<DictionaryItemOut[]> {
  return request.get('/api/v1-web/platform/dictionaries/by-code/items', {
    params: code ? { code } : undefined
  })
}

/** 新增字典项 */
export function createDictionaryItem(
  dictionaryId: string,
  data: DictionaryItemInput
): Promise<DictionaryItemOut> {
  return request.post(`/api/v1-web/platform/dictionaries/${dictionaryId}/items`, data)
}

/** 全量替换字典项 */
export function replaceDictionaryItem(
  dictionaryId: string,
  itemId: string,
  data: DictionaryItemInput
): Promise<DictionaryItemOut> {
  return request.put(
    `/api/v1-web/platform/dictionaries/${dictionaryId}/items/${itemId}`,
    data
  )
}

/** 删除字典项 */
export function deleteDictionaryItem(
  dictionaryId: string,
  itemId: string
): Promise<void> {
  return request.delete(
    `/api/v1-web/platform/dictionaries/${dictionaryId}/items/${itemId}`
  )
}
