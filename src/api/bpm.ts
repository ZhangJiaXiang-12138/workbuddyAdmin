/**
 * BPM 审批接口（由 OpenAPI 契约自动生成，请勿手改）
 * 来源：GET http://127.0.0.1:8000/openapi.json（2026-12-02）
 */
import request from './request'
import type {

  BpmActionResult, BpmAttachment, BpmBadges, BpmCapabilities, BpmCategory, BpmCategoryPage, BpmCcDetail, BpmCcReceipt, BpmCcReceiptPage, BpmDefinition, BpmDefinitionPage, BpmDefinitionVersion, BpmDefinitionVersionSummaryPage, BpmDownload, BpmDraft, BpmDraftSummaryPage, BpmEventPage, BpmForm, BpmFormPage, BpmFormVersion, BpmFormVersionSummaryPage, BpmGraph, BpmIncidentPage, BpmInstance, BpmInstanceDetail, BpmInstancePage, BpmManager, BpmManagersResult, BpmNotification, BpmNotificationPage, BpmOptionPage, BpmPreview, BpmResolve, BpmReturnDraft, BpmStartDetail, BpmStartItemPage, BpmTaskDetail, BpmTaskPage, BpmUploadIntent, BpmUploadResult, BpmUrge, BpmValidation, CategoryCreate, CategoryUpdate, CopyDraft, DefinitionCreate, DefinitionPublish, DefinitionUpdate, DefinitionVersionUpdate, DraftCreate, DraftUpdate, FormCreate, FormUpdate, FormVersionUpdate, InstanceCommand, ManagersUpdate, Preview, ResolveIncident, Retire, Revision, TaskCommand, Transfer, UploadIntent, VersionCreate
} from '@/types/bpm'

/** 生成写命令幂等键：POST 写命令重试必须使用原键与原正文 */
export function makeIdempotencyKey(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

/** 查询审批首版能力 */
export function capabilities(): Promise<BpmCapabilities> {
  return request.get(`/api/v1-web/tenant/bpm/capabilities`)
}

export interface CategoriesParams {
  page?: number
  page_size?: number
  keyword?: string | null
  is_active?: boolean | null
}

/** 分页查询流程分类 */
export function categories(params: CategoriesParams = {}): Promise<BpmCategoryPage> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { page: p.page, page_size: p.page_size, keyword: p.keyword, is_active: p.is_active }
  return request.get(`/api/v1-web/tenant/bpm/categories`, { params: apiParams })
}

/** 新增流程分类 */
export function categoryCreate(data: CategoryCreate, headers?: Record<string, string>): Promise<BpmCategory> {
  return request.post(`/api/v1-web/tenant/bpm/categories`, data, { headers: { ...(headers || {}) } })
}

/** 修改流程分类 */
export function categoryUpdate(id: string, data: CategoryUpdate): Promise<BpmCategory> {
  return request.put(`/api/v1-web/tenant/bpm/categories/${id}`, data)
}

export interface CategoryDeleteParams {
  expected_revision?: number
}

/** 删除未引用流程分类 */
export function categoryDelete(id: string, params: CategoryDeleteParams = {}): Promise<void> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { expected_revision: p.expected_revision }
  return request.delete(`/api/v1-web/tenant/bpm/categories/${id}`, { params: apiParams })
}

export interface FormListParams {
  page?: number
  page_size?: number
  keyword?: string | null
  is_active?: boolean | null
  category_id?: string | null
}

/** 分页查询流程表单 */
export function formList(params: FormListParams = {}): Promise<BpmFormPage> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { page: p.page, page_size: p.page_size, keyword: p.keyword, is_active: p.is_active, category_id: p.category_id }
  return request.get(`/api/v1-web/tenant/bpm/forms`, { params: apiParams })
}

/** 新增流程表单 */
export function formCreate(data: FormCreate, headers?: Record<string, string>): Promise<BpmForm> {
  return request.post(`/api/v1-web/tenant/bpm/forms`, data, { headers: { ...(headers || {}) } })
}

/** 修改流程表单 */
export function formUpdate(id: string, data: FormUpdate): Promise<BpmForm> {
  return request.put(`/api/v1-web/tenant/bpm/forms/${id}`, data)
}

export interface FormDeleteParams {
  expected_revision?: number
}

/** 删除未发布流程表单 */
export function formDelete(id: string, params: FormDeleteParams = {}): Promise<void> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { expected_revision: p.expected_revision }
  return request.delete(`/api/v1-web/tenant/bpm/forms/${id}`, { params: apiParams })
}

export interface FormVersionsParams {
  page?: number
  page_size?: number
  status?: string | null
}

/** 分页查询流程表单版本 */
export function formVersions(id: string, params: FormVersionsParams = {}): Promise<BpmFormVersionSummaryPage> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { page: p.page, page_size: p.page_size, status: p.status }
  return request.get(`/api/v1-web/tenant/bpm/forms/${id}/versions`, { params: apiParams })
}

/** 创建流程表单版本草稿 */
export function formNewVersion(id: string, data: VersionCreate, headers?: Record<string, string>): Promise<BpmFormVersion> {
  return request.post(`/api/v1-web/tenant/bpm/forms/${id}/versions`, data, { headers: { ...(headers || {}) } })
}

/** 查询流程表单版本详情 */
export function formVersionDetail(id: string): Promise<BpmFormVersion> {
  return request.get(`/api/v1-web/tenant/bpm/form-versions/${id}`)
}

/** 保存流程表单版本草稿 */
export function formVersionUpdate(id: string, data: FormVersionUpdate): Promise<BpmFormVersion> {
  return request.put(`/api/v1-web/tenant/bpm/form-versions/${id}`, data)
}

export interface FormVersionDeleteParams {
  expected_revision?: number
}

/** 删除未引用的版本草稿 */
export function formVersionDelete(id: string, params: FormVersionDeleteParams = {}): Promise<void> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { expected_revision: p.expected_revision }
  return request.delete(`/api/v1-web/tenant/bpm/form-versions/${id}`, { params: apiParams })
}

/** 校验流程表单版本 */
export function formVersionValidate(id: string, headers?: Record<string, string>): Promise<BpmValidation> {
  return request.post(`/api/v1-web/tenant/bpm/form-versions/${id}/validate`, { headers: { ...(headers || {}) } })
}

/** 发布流程表单版本 */
export function formVersionPublish(id: string, data: Revision, headers?: Record<string, string>): Promise<BpmFormVersion> {
  return request.post(`/api/v1-web/tenant/bpm/form-versions/${id}/publish`, data, { headers: { ...(headers || {}) } })
}

/** 停用流程表单版本 */
export function formVersionRetire(id: string, data: Retire, headers?: Record<string, string>): Promise<BpmFormVersion> {
  return request.post(`/api/v1-web/tenant/bpm/form-versions/${id}/retire`, data, { headers: { ...(headers || {}) } })
}

export interface DefinitionListParams {
  page?: number
  page_size?: number
  keyword?: string | null
  is_active?: boolean | null
  category_id?: string | null
}

/** 分页查询流程模板 */
export function definitionList(params: DefinitionListParams = {}): Promise<BpmDefinitionPage> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { page: p.page, page_size: p.page_size, keyword: p.keyword, is_active: p.is_active, category_id: p.category_id }
  return request.get(`/api/v1-web/tenant/bpm/definitions`, { params: apiParams })
}

/** 新增流程模板 */
export function definitionCreate(data: DefinitionCreate, headers?: Record<string, string>): Promise<BpmDefinition> {
  return request.post(`/api/v1-web/tenant/bpm/definitions`, data, { headers: { ...(headers || {}) } })
}

/** 修改流程模板 */
export function definitionUpdate(id: string, data: DefinitionUpdate): Promise<BpmDefinition> {
  return request.put(`/api/v1-web/tenant/bpm/definitions/${id}`, data)
}

export interface DefinitionDeleteParams {
  expected_revision?: number
}

/** 删除未发布流程模板 */
export function definitionDelete(id: string, params: DefinitionDeleteParams = {}): Promise<void> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { expected_revision: p.expected_revision }
  return request.delete(`/api/v1-web/tenant/bpm/definitions/${id}`, { params: apiParams })
}

/** 查询流程模板详情 */
export function definitionDetail(id: string): Promise<BpmDefinition> {
  return request.get(`/api/v1-web/tenant/bpm/definitions/${id}`)
}

export interface DefinitionVersionsParams {
  page?: number
  page_size?: number
  status?: string | null
}

/** 分页查询流程模板版本 */
export function definitionVersions(id: string, params: DefinitionVersionsParams = {}): Promise<BpmDefinitionVersionSummaryPage> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { page: p.page, page_size: p.page_size, status: p.status }
  return request.get(`/api/v1-web/tenant/bpm/definitions/${id}/versions`, { params: apiParams })
}

/** 创建流程模板版本草稿 */
export function definitionNewVersion(id: string, data: VersionCreate, headers?: Record<string, string>): Promise<BpmDefinitionVersion> {
  return request.post(`/api/v1-web/tenant/bpm/definitions/${id}/versions`, data, { headers: { ...(headers || {}) } })
}

/** 查询流程模板版本详情 */
export function definitionVersionDetail(id: string): Promise<BpmDefinitionVersion> {
  return request.get(`/api/v1-web/tenant/bpm/definition-versions/${id}`)
}

/** 保存流程模板版本草稿 */
export function definitionVersionUpdate(id: string, data: DefinitionVersionUpdate): Promise<BpmDefinitionVersion> {
  return request.put(`/api/v1-web/tenant/bpm/definition-versions/${id}`, data)
}

export interface DefinitionVersionDeleteParams {
  expected_revision?: number
}

/** 删除未引用的版本草稿 */
export function definitionVersionDelete(id: string, params: DefinitionVersionDeleteParams = {}): Promise<void> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { expected_revision: p.expected_revision }
  return request.delete(`/api/v1-web/tenant/bpm/definition-versions/${id}`, { params: apiParams })
}

/** 校验流程模板版本 */
export function definitionVersionValidate(id: string, headers?: Record<string, string>): Promise<BpmValidation> {
  return request.post(`/api/v1-web/tenant/bpm/definition-versions/${id}/validate`, { headers: { ...(headers || {}) } })
}

/** 发布流程模板版本 */
export function definitionVersionPublish(id: string, data: DefinitionPublish, headers?: Record<string, string>): Promise<BpmDefinitionVersion> {
  return request.post(`/api/v1-web/tenant/bpm/definition-versions/${id}/publish`, data, { headers: { ...(headers || {}) } })
}

/** 停用流程模板版本 */
export function definitionVersionRetire(id: string, data: Retire, headers?: Record<string, string>): Promise<BpmDefinitionVersion> {
  return request.post(`/api/v1-web/tenant/bpm/definition-versions/${id}/retire`, data, { headers: { ...(headers || {}) } })
}

/** 申请私有附件上传 */
export function uploadIntent(data: UploadIntent, headers?: Record<string, string>): Promise<BpmUploadIntent> {
  return request.post(`/api/v1-web/tenant/bpm/attachments/upload-intent`, data, { headers: { ...(headers || {}) } })
}

export interface UploadContentParams {
  token?: string
}

/** 上传私有附件内容 */
export function uploadContent(id: string, content: Blob | ArrayBuffer, params: UploadContentParams = {}): Promise<BpmUploadResult> {
  const p = params as Record<string, unknown>
  return request.put(`/api/v1-web/tenant/bpm/attachments/${id}/content`, content, { params: { token: p.token }, headers: { 'Content-Type': 'application/octet-stream' } })
}

export interface DownloadContentParams {
  token?: string
}

/** 读取私有附件内容 */
export function downloadContent(id: string, params: DownloadContentParams = {}): Promise<string> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { token: p.token }
  return request.get(`/api/v1-web/tenant/bpm/attachments/${id}/content`, { params: apiParams })
}

/** 完成上传并扫描私有附件 */
export function complete(id: string, data: Revision, headers?: Record<string, string>): Promise<BpmAttachment> {
  return request.post(`/api/v1-web/tenant/bpm/attachments/${id}/complete`, data, { headers: { ...(headers || {}) } })
}

export interface DownloadParams {
  context_type?: string
  context_id?: string
}

/** 获取私有附件限时下载链接 */
export function download(id: string, params: DownloadParams = {}): Promise<BpmDownload> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { context_type: p.context_type, context_id: p.context_id }
  return request.get(`/api/v1-web/tenant/bpm/attachments/${id}/download`, { params: apiParams })
}

export interface RemoveParams {
  expected_revision?: number
}

/** 删除本人未引用私有附件 */
export function remove(id: string, params: RemoveParams = {}): Promise<void> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { expected_revision: p.expected_revision }
  return request.delete(`/api/v1-web/tenant/bpm/attachments/${id}`, { params: apiParams })
}

/** 查询流程模板管理人 */
export function managers(id: string): Promise<BpmManager[]> {
  return request.get(`/api/v1-web/tenant/bpm/definitions/${id}/managers`)
}

/** 配置流程模板管理人 */
export function setManagers(id: string, data: ManagersUpdate): Promise<BpmManagersResult> {
  return request.put(`/api/v1-web/tenant/bpm/definitions/${id}/managers`, data)
}

export interface DesignerOptionsParams {
  kind?: string
  page?: number
  page_size?: number
  keyword?: string | null
}

/** 查询流程设计候选人员角色部门 */
export function designerOptions(params: DesignerOptionsParams = {}): Promise<BpmOptionPage> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { kind: p.kind, page: p.page, page_size: p.page_size, keyword: p.keyword }
  return request.get(`/api/v1-web/tenant/bpm/designer-options`, { params: apiParams })
}

/** 只读预览流程路径和审批人员 */
export function preview(id: string, data: Preview, headers?: Record<string, string>): Promise<BpmPreview> {
  return request.post(`/api/v1-web/tenant/bpm/definition-versions/${id}/preview`, data, { headers: { ...(headers || {}) } })
}

/** 读取本人退回修改草稿 */
export function returned(id: string): Promise<BpmReturnDraft> {
  return request.get(`/api/v1-web/tenant/bpm/instances/${id}/return-draft`)
}

/** 保存本人退回修改草稿 */
export function saveReturned(id: string, data: DraftUpdate): Promise<BpmReturnDraft> {
  return request.put(`/api/v1-web/tenant/bpm/instances/${id}/return-draft`, data)
}

/** 撤回申请 */
export function instanceWithdraw(id: string, data: InstanceCommand, headers?: Record<string, string>): Promise<BpmInstance> {
  return request.post(`/api/v1-web/tenant/bpm/instances/${id}/withdraw`, data, { headers: { ...(headers || {}) } })
}

/** 终止实例 */
export function instanceTerminate(id: string, data: Retire, headers?: Record<string, string>): Promise<BpmInstance> {
  return request.post(`/api/v1-web/tenant/bpm/instances/${id}/terminate`, data, { headers: { ...(headers || {}) } })
}

/** 催办本人运行中的流程 */
export function urge(id: string, data: InstanceCommand, headers?: Record<string, string>): Promise<BpmUrge> {
  return request.post(`/api/v1-web/tenant/bpm/instances/${id}/urge`, data, { headers: { ...(headers || {}) } })
}

export interface CcReceiptsListParams {
  page?: number
  page_size?: number
  is_read?: boolean | null
  created_from?: string | null
  created_to?: string | null
  definition_id?: string | null
}

/** 分页查询本人cc-receipts */
export function ccReceiptsList(params: CcReceiptsListParams = {}): Promise<BpmCcReceiptPage> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { page: p.page, page_size: p.page_size, is_read: p.is_read, created_from: p.created_from, created_to: p.created_to, definition_id: p.definition_id }
  return request.get(`/api/v1-web/tenant/bpm/cc-receipts`, { params: apiParams })
}

/** 标记本人记录已读 */
export function ccReceiptsRead(id: string, headers?: Record<string, string>): Promise<BpmCcReceipt> {
  return request.post(`/api/v1-web/tenant/bpm/cc-receipts/${id}/read`, { headers: { ...(headers || {}) } })
}

export interface NotificationsListParams {
  page?: number
  page_size?: number
  is_read?: boolean | null
  created_from?: string | null
  created_to?: string | null
  definition_id?: string | null
}

/** 分页查询本人notifications */
export function notificationsList(params: NotificationsListParams = {}): Promise<BpmNotificationPage> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { page: p.page, page_size: p.page_size, is_read: p.is_read, created_from: p.created_from, created_to: p.created_to, definition_id: p.definition_id }
  return request.get(`/api/v1-web/tenant/bpm/notifications`, { params: apiParams })
}

/** 标记本人记录已读 */
export function notificationsRead(id: string, headers?: Record<string, string>): Promise<BpmNotification> {
  return request.post(`/api/v1-web/tenant/bpm/notifications/${id}/read`, { headers: { ...(headers || {}) } })
}

/** 读取本人抄送快照 */
export function ccDetail(id: string): Promise<BpmCcDetail> {
  return request.get(`/api/v1-web/tenant/bpm/cc-receipts/${id}`)
}

/** 查询本人审批待处理数量 */
export function badges(): Promise<BpmBadges> {
  return request.get(`/api/v1-web/tenant/bpm/badges`)
}

export interface EventsParams {
  page?: number
  page_size?: number
  round_no?: number | null
}

/** 查询可见实例事件 */
export function events(id: string, params: EventsParams = {}): Promise<BpmEventPage> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { page: p.page, page_size: p.page_size, round_no: p.round_no }
  return request.get(`/api/v1-web/tenant/bpm/instances/${id}/events`, { params: apiParams })
}

export interface InstancesParams {
  page?: number
  page_size?: number
  status?: string | null
  definition_id?: string | null
  initiator_id?: string | null
  has_incident?: boolean | null
  keyword?: string | null
  created_from?: string | null
  created_to?: string | null
}

/** 分页查询管理范围内流程实例 */
export function instances(params: InstancesParams = {}): Promise<BpmInstancePage> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { page: p.page, page_size: p.page_size, status: p.status, definition_id: p.definition_id, initiator_id: p.initiator_id, has_incident: p.has_incident, keyword: p.keyword, created_from: p.created_from, created_to: p.created_to }
  return request.get(`/api/v1-web/tenant/bpm/instances`, { params: apiParams })
}

export interface IncidentsParams {
  page?: number
  page_size?: number
  status?: string | null
  definition_id?: string | null
  instance_id?: string | null
}

/** 分页查询管理范围内审批异常 */
export function incidents(params: IncidentsParams = {}): Promise<BpmIncidentPage> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { page: p.page, page_size: p.page_size, status: p.status, definition_id: p.definition_id, instance_id: p.instance_id }
  return request.get(`/api/v1-web/tenant/bpm/incidents`, { params: apiParams })
}

/** 处理审批阻塞异常 */
export function resolveIncident(id: string, data: ResolveIncident, headers?: Record<string, string>): Promise<BpmResolve> {
  return request.post(`/api/v1-web/tenant/bpm/incidents/${id}/resolve`, data, { headers: { ...(headers || {}) } })
}

/** 读取可见流程图及运行标记 */
export function graph(id: string): Promise<BpmGraph> {
  return request.get(`/api/v1-web/tenant/bpm/instances/${id}/graph`)
}

/** 从可见实例复制申请草稿 */
export function copyDraft(id: string, data: CopyDraft, headers?: Record<string, string>): Promise<BpmDraft> {
  return request.post(`/api/v1-web/tenant/bpm/instances/${id}/copy-draft`, data, { headers: { ...(headers || {}) } })
}

export interface CatalogParams {
  page?: number
  page_size?: number
  keyword?: string | null
  category_id?: string | null
}

/** 查询可发起流程 */
export function catalog(params: CatalogParams = {}): Promise<BpmStartItemPage> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { page: p.page, page_size: p.page_size, keyword: p.keyword, category_id: p.category_id }
  return request.get(`/api/v1-web/tenant/bpm/start-catalog`, { params: apiParams })
}

/** 查询发起表单及字段权限 */
export function catalogDetail(definitionId: string): Promise<BpmStartDetail> {
  return request.get(`/api/v1-web/tenant/bpm/start-catalog/${definitionId}`)
}

/** 保存申请草稿 */
export function draftCreate(data: DraftCreate, headers?: Record<string, string>): Promise<BpmDraft> {
  return request.post(`/api/v1-web/tenant/bpm/drafts`, data, { headers: { ...(headers || {}) } })
}

export interface DraftsParams {
  page?: number
  page_size?: number
  keyword?: string | null
  definition_id?: string | null
}

/** 分页查询本人申请草稿 */
export function drafts(params: DraftsParams = {}): Promise<BpmDraftSummaryPage> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { page: p.page, page_size: p.page_size, keyword: p.keyword, definition_id: p.definition_id }
  return request.get(`/api/v1-web/tenant/bpm/drafts`, { params: apiParams })
}

/** 查询本人草稿详情 */
export function draftDetail(id: string): Promise<BpmDraft> {
  return request.get(`/api/v1-web/tenant/bpm/drafts/${id}`)
}

/** 更新本人申请草稿 */
export function draftUpdate(id: string, data: DraftUpdate): Promise<BpmDraft> {
  return request.put(`/api/v1-web/tenant/bpm/drafts/${id}`, data)
}

export interface DraftDeleteParams {
  expected_revision?: number
}

/** 删除本人未提交草稿 */
export function draftDelete(id: string, params: DraftDeleteParams = {}): Promise<void> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { expected_revision: p.expected_revision }
  return request.delete(`/api/v1-web/tenant/bpm/drafts/${id}`, { params: apiParams })
}

/** 提交申请并启动审批 */
export function draftSubmit(id: string, data: Revision, headers?: Record<string, string>): Promise<BpmInstance> {
  return request.post(`/api/v1-web/tenant/bpm/drafts/${id}/submit`, data, { headers: { ...(headers || {}) } })
}

export interface MyInstancesParams {
  page?: number
  page_size?: number
  status?: string | null
  definition_id?: string | null
  keyword?: string | null
  created_from?: string | null
  created_to?: string | null
}

/** 分页查询本人发起的流程 */
export function myInstances(params: MyInstancesParams = {}): Promise<BpmInstancePage> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { page: p.page, page_size: p.page_size, status: p.status, definition_id: p.definition_id, keyword: p.keyword, created_from: p.created_from, created_to: p.created_to }
  return request.get(`/api/v1-web/tenant/bpm/my-instances`, { params: apiParams })
}

export interface TasksTodoParams {
  page?: number
  page_size?: number
  definition_id?: string | null
  decision?: string | null
  initiator_id?: string | null
  overdue?: boolean | null
  activated_from?: string | null
  activated_to?: string | null
  completed_from?: string | null
  completed_to?: string | null
}

/** 分页查询本人待办 */
export function tasksTodo(params: TasksTodoParams = {}): Promise<BpmTaskPage> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { page: p.page, page_size: p.page_size, definition_id: p.definition_id, decision: p.decision, initiator_id: p.initiator_id, overdue: p.overdue, activated_from: p.activated_from, activated_to: p.activated_to, completed_from: p.completed_from, completed_to: p.completed_to }
  return request.get(`/api/v1-web/tenant/bpm/tasks/todo`, { params: apiParams })
}

export interface TasksDoneParams {
  page?: number
  page_size?: number
  definition_id?: string | null
  decision?: string | null
  initiator_id?: string | null
  overdue?: boolean | null
  activated_from?: string | null
  activated_to?: string | null
  completed_from?: string | null
  completed_to?: string | null
}

/** 分页查询本人已办 */
export function tasksDone(params: TasksDoneParams = {}): Promise<BpmTaskPage> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { page: p.page, page_size: p.page_size, definition_id: p.definition_id, decision: p.decision, initiator_id: p.initiator_id, overdue: p.overdue, activated_from: p.activated_from, activated_to: p.activated_to, completed_from: p.completed_from, completed_to: p.completed_to }
  return request.get(`/api/v1-web/tenant/bpm/tasks/done`, { params: apiParams })
}

/** 查询审批任务详情 */
export function taskDetail(id: string): Promise<BpmTaskDetail> {
  return request.get(`/api/v1-web/tenant/bpm/tasks/${id}`)
}

/** 审批任务approve */
export function taskApprove(id: string, data: TaskCommand, headers?: Record<string, string>): Promise<BpmActionResult> {
  return request.post(`/api/v1-web/tenant/bpm/tasks/${id}/approve`, data, { headers: { ...(headers || {}) } })
}

/** 审批任务reject */
export function taskReject(id: string, data: TaskCommand, headers?: Record<string, string>): Promise<BpmActionResult> {
  return request.post(`/api/v1-web/tenant/bpm/tasks/${id}/reject`, data, { headers: { ...(headers || {}) } })
}

/** 审批任务return */
export function taskReturn(id: string, data: TaskCommand, headers?: Record<string, string>): Promise<BpmActionResult> {
  return request.post(`/api/v1-web/tenant/bpm/tasks/${id}/return`, data, { headers: { ...(headers || {}) } })
}

/** 审批任务transfer */
export function taskTransfer(id: string, data: Transfer, headers?: Record<string, string>): Promise<BpmActionResult> {
  return request.post(`/api/v1-web/tenant/bpm/tasks/${id}/transfer`, data, { headers: { ...(headers || {}) } })
}

export interface TransferCandidatesParams {
  page?: number
  page_size?: number
  keyword?: string | null
}

/** 查询当前任务可转交人员 */
export function transferCandidates(id: string, params: TransferCandidatesParams = {}): Promise<BpmOptionPage> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { page: p.page, page_size: p.page_size, keyword: p.keyword }
  return request.get(`/api/v1-web/tenant/bpm/tasks/${id}/transfer-candidates`, { params: apiParams })
}

export interface InstanceDetailParams {
  receipt_id?: string | null
}

/** 查询可见流程实例详情 */
export function instanceDetail(id: string, params: InstanceDetailParams = {}): Promise<BpmInstanceDetail> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { receipt_id: p.receipt_id }
  return request.get(`/api/v1-web/tenant/bpm/instances/${id}`, { params: apiParams })
}

/** 重新提交退回申请 */
export function instanceResubmit(id: string, data: Revision, headers?: Record<string, string>): Promise<BpmInstance> {
  return request.post(`/api/v1-web/tenant/bpm/instances/${id}/resubmit`, data, { headers: { ...(headers || {}) } })
}
