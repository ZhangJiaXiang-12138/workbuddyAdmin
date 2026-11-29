/**
 * ============================================================
 * 公司级接口（/api/v1-web/tenant/*）—— 对齐后端 v0.4.0
 * ------------------------------------------------------------
 * 公司内部的成员、角色、部门、权限、审计日志、公司信息。
 * 全部需要 X-Tenant-ID 头，由 request 拦截器统一注入。
 *
 * v0.4.0：登录会话已绑定公司，不存在"切换公司"，
 * 请求头必须与登录返回的 tenant_id 一致。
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

export function createMember(data: MemberCreate): Promise<MemberOut> {
  return request.post('/api/v1-web/tenant/members', data)
}

export function updateMember(
  memberId: string,
  data: MemberPatch
): Promise<MemberOut> {
  return request.patch(`/api/v1-web/tenant/members/${memberId}`, data)
}

/* -------------------- 角色管理 -------------------- */

export function listRoles(params: PageQuery): Promise<PageResult<RoleOut>> {
  return request.get('/api/v1-web/tenant/roles', { params })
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

export function listDepartments(
  params: PageQuery
): Promise<PageResult<DepartmentOut>> {
  return request.get('/api/v1-web/tenant/departments', { params })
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
