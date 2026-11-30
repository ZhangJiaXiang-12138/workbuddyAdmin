/**
 * ============================================================
 * 公司级接口（/api/v1-web/tenant/*）—— 对齐后端 v0.6.3
 * ------------------------------------------------------------
 * 公司内部的成员、角色、部门、权限、审计日志、公司信息。
 * 全部需要 X-Tenant-ID 头，由 request 拦截器统一注入。
 *
 * 登录会话已绑定公司，不存在"切换公司"，
 * 请求头必须与登录返回的 tenant_id 一致。
 *
 * v0.6.3 变更：
 * - 部门接口返回完整嵌套树，不分页
 * - 新增成员/角色的不分页接口（/members/all、/roles/all）
 * ============================================================
 */
import request from './request'
import type {
  TenantOut,
  CompanyProfilePatch,
  PermissionOut,
  PermissionCode,
  MemberOut,
  MemberCreate,
  MemberPatch,
  RoleOut,
  RoleInput,
  DepartmentOut,
  DepartmentInput,
  MenuTree,
  AuditOut,
  PageQuery,
  PageResult
} from '@/types'

/* -------------------- 公司信息 / 权限 -------------------- */

/** 当前公司信息 */
export function getTenantProfile(): Promise<TenantOut> {
  return request.get('/api/v1-web/tenant/profile')
}

/** 编辑当前公司资料（v0.5.0）：PATCH /api/v1-web/tenant/profile */
export function updateTenantProfile(data: CompanyProfilePatch): Promise<TenantOut> {
  return request.patch('/api/v1-web/tenant/profile', data)
}

/** 我在当前公司的权限编码（string[]） */
export function getMyPermissions(): Promise<PermissionCode[]> {
  return request.get('/api/v1-web/tenant/my-permissions')
}

/** 系统权限字典（建角色勾选用） */
export function listPermissions(): Promise<PermissionOut[]> {
  return request.get('/api/v1-web/tenant/permissions')
}

/** 角色可授权的菜单树（建角色勾选菜单用） */
export function listRoleMenuOptions(): Promise<MenuTree[]> {
  return request.get('/api/v1-web/tenant/role-menu-options')
}

/* -------------------- 成员管理 -------------------- */

export function listMembers(params: PageQuery): Promise<PageResult<MemberOut>> {
  return request.get('/api/v1-web/tenant/members', { params })
}

/**
 * 不分页获取本公司全部成员（含停用）。
 * GET /api/v1-web/tenant/members/all —— 后端 v0.6.3 新增，直接返回数组。
 * 适合下拉选择、批量操作；数据量大时仍用 listMembers 分页。
 */
export function listAllMembers(): Promise<MemberOut[]> {
  return request.get('/api/v1-web/tenant/members/all')
}

export function createMember(data: MemberCreate): Promise<MemberOut> {
  return request.post('/api/v1-web/tenant/members', data)
}

export function updateMember(
  memberId: string,
  data: MemberPatch
): Promise<MemberOut> {
  return request.patch(`/api/v1-web/tenant/members/${memberId}`, data)
}

/** 删除离职成员（含停用账号与撤销会话）；成功返回 204 */
export function deleteMember(memberId: string): Promise<void> {
  return request.delete(`/api/v1-web/tenant/members/${memberId}`)
}

/** 重置成员密码为初始密码 123456，无需请求体；成功返回 204 */
export function resetMemberPassword(memberId: string): Promise<void> {
  return request.post(`/api/v1-web/tenant/members/${memberId}/reset-password`)
}

/* -------------------- 角色管理 -------------------- */

export function listRoles(params: PageQuery): Promise<PageResult<RoleOut>> {
  return request.get('/api/v1-web/tenant/roles', { params })
}

/**
 * 不分页获取本公司全部角色（含各自完整权限）。
 * GET /api/v1-web/tenant/roles/all —— 后端 v0.6.3 新增，直接返回数组。
 * 适合成员表单的角色下拉，替代 listRoles 分页拉取。
 */
export function listAllRoles(): Promise<RoleOut[]> {
  return request.get('/api/v1-web/tenant/roles/all')
}

export function createRole(data: RoleInput): Promise<RoleOut> {
  return request.post('/api/v1-web/tenant/roles', data)
}

export function replaceRole(
  roleId: string,
  data: RoleInput
): Promise<RoleOut> {
  return request.put(`/api/v1-web/tenant/roles/${roleId}`, data)
}

export function deleteRole(roleId: string): Promise<void> {
  return request.delete(`/api/v1-web/tenant/roles/${roleId}`)
}

/* -------------------- 部门管理 -------------------- */

/**
 * 获取本公司完整部门树（v0.6.3：后端已组装好 children，不分页）。
 * GET /api/v1-web/tenant/departments —— 直接返回树数组，不再有 items/total。
 */
export function listDepartments(): Promise<DepartmentOut[]> {
  return request.get('/api/v1-web/tenant/departments')
}

export function createDepartment(data: DepartmentInput): Promise<DepartmentOut> {
  return request.post('/api/v1-web/tenant/departments', data)
}

export function replaceDepartment(
  departmentId: string,
  data: DepartmentInput
): Promise<DepartmentOut> {
  return request.put(`/api/v1-web/tenant/departments/${departmentId}`, data)
}

export function deleteDepartment(departmentId: string): Promise<void> {
  return request.delete(`/api/v1-web/tenant/departments/${departmentId}`)
}

/* -------------------- 审计日志 -------------------- */

export function listTenantLogs(
  params: PageQuery
): Promise<PageResult<AuditOut>> {
  return request.get('/api/v1-web/tenant/audit-logs', { params })
}
