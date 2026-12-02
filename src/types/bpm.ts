/**
 * ============================================================
 * BPM 审批与文件管理类型（由 OpenAPI 契约自动生成，请勿手改）
 * ------------------------------------------------------------
 * 来源：GET http://127.0.0.1:8000/openapi.json（2026-12-02）
 * 约定：
 *  - 业务 ID 均为数字字符串，禁止 parseFloat
 *  - 时间均为 UTC RFC3339 字符串
 *  - revision 为乐观锁版本，写操作需带 expected_revision
 * ============================================================
 */


export interface Body_upload_api_v1_web_files_upload_post {
  file: string;  // 图片、文档或 ZIP 文件
  purpose?: "general" | "tenant_logo";  // Purpose
  tenant_id?: string | null;  // 平台可指定归属公司；公司用户自动绑定本公司
}

export interface BpmActionResult {
  task?: BpmTask;
  instance?: BpmInstance;
  created_task_ids?: string[];
  request_id?: string;
}

export interface BpmAttachment {
  id?: string;  // 数字字符串 ID（不得转换为浮点数）
  original_name?: string;
  mime_type?: string;
  size_bytes?: number;
  sha256?: string;
  upload_status?: string;
  scan_status?: string;
  revision?: number;  // 乐观锁版本；修改时作为 expected_revision 提交
  created_at?: string | null;  // RFC3339 UTC 时间
}

export interface BpmBadges {
  todo_count?: number;
  cc_unread_count?: number;
  notice_unread_count?: number;
  returned_count?: number;
}

export interface BpmCapabilities {
  schema_versions?: number[];
  publish_schema_versions?: number[];
  node_types?: string[];
  actions?: string[];
  form_types?: string[];
  parallel?: boolean;
  delegation?: boolean;
  limits?: Record<string, unknown>;
}

export interface BpmCategory {
  id?: string;  // 数字字符串 ID（不得转换为浮点数）
  created_at?: string | null;  // RFC3339 UTC 时间
  updated_at?: string | null;  // RFC3339 UTC 时间
  revision?: number;  // 乐观锁版本；修改时作为 expected_revision 提交
  name?: string;
  sort_order?: number;
  is_active?: boolean;
}

export interface BpmCategoryPage {
  items?: BpmCategory[];
  total?: number;
  page?: number;
  page_size?: number;
}

export interface BpmCcDetail {
  id?: string;  // 数字字符串 ID（不得转换为浮点数）
  instance_no?: string;
  definition_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  definition_version_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  title?: string;
  status?: string;
  current_round?: number;
  revision?: number;  // 乐观锁版本；修改时作为 expected_revision 提交
  initiator_member_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  initiator_snapshot?: Record<string, unknown>;
  start_at?: string | null;  // RFC3339 UTC 时间
  end_at?: string | null;  // RFC3339 UTC 时间
  has_incident?: boolean;
  summary?: BpmInstance;
  form_schema?: Record<string, unknown>;  // 按绑定的已发布表单及当前读取上下文投影；隐藏字段不返回。金额为十进制字符串。
  form_data?: Record<string, unknown>;  // 按绑定的已发布表单及当前读取上下文投影；隐藏字段不返回。金额为十进制字符串。
  form_revision_id?: string;
  field_permissions?: Record<string, "EDIT" | "READ" | "HIDDEN">;
  visible_round?: number;
  display_snapshot?: Record<string, unknown>;  // 按绑定的已发布表单及当前读取上下文投影；隐藏字段不返回。金额为十进制字符串。
  allowed_actions?: string[];
  rounds?: Record<string, unknown>[];
  receipt?: BpmCcReceipt;
}

export interface BpmCcReceipt {
  id?: string;  // 数字字符串 ID（不得转换为浮点数）
  instance_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  round_no?: number;
  node_run_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  recipient_member_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  read_at?: string | null;  // RFC3339 UTC 时间
  created_at?: string | null;  // RFC3339 UTC 时间
}

export interface BpmCcReceiptPage {
  items?: BpmCcReceipt[];
  total?: number;
  page?: number;
  page_size?: number;
}

export interface BpmDefinition {
  id?: string;  // 数字字符串 ID（不得转换为浮点数）
  created_at?: string | null;  // RFC3339 UTC 时间
  updated_at?: string | null;  // RFC3339 UTC 时间
  revision?: number;  // 乐观锁版本；修改时作为 expected_revision 提交
  code?: string;
  name?: string;
  description?: string;
  is_active?: boolean;
  current_version_id?: string | null;  // 数字字符串 ID（不得转换为浮点数）
  category_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  icon?: string;
  current_version?: BpmDefinitionVersion;
  allowed_actions?: string[];
}

export interface BpmDefinitionPage {
  items?: BpmDefinition[];
  total?: number;
  page?: number;
  page_size?: number;
}

export interface BpmDefinitionVersion {
  id?: string;  // 数字字符串 ID（不得转换为浮点数）
  created_at?: string | null;  // RFC3339 UTC 时间
  updated_at?: string | null;  // RFC3339 UTC 时间
  revision?: number;  // 乐观锁版本；修改时作为 expected_revision 提交
  version_no?: number;
  status?: string;
  published_by?: string | null;
  published_at?: string | null;  // RFC3339 UTC 时间
  definition_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  form_version_id?: string | null;  // 数字字符串 ID（不得转换为浮点数）
  schema_version?: number;
  definition_json?: Record<string, unknown>;
  content_hash?: string | null;
  definition_revision?: number;
}

export interface BpmDefinitionVersionSummary {
  id?: string;  // 数字字符串 ID（不得转换为浮点数）
  created_at?: string | null;  // RFC3339 UTC 时间
  updated_at?: string | null;  // RFC3339 UTC 时间
  revision?: number;  // 乐观锁版本；修改时作为 expected_revision 提交
  version_no?: number;
  status?: string;
  published_by?: string | null;
  published_at?: string | null;  // RFC3339 UTC 时间
  definition_id?: string;  // 数字字符串 ID（不得转换为浮点数）
}

export interface BpmDefinitionVersionSummaryPage {
  items?: BpmDefinitionVersionSummary[];
  total?: number;
  page?: number;
  page_size?: number;
}

export interface BpmDownload {
  download_url?: string;
  expires_at?: string | null;  // RFC3339 UTC 时间
}

export interface BpmDraft {
  id?: string;  // 数字字符串 ID（不得转换为浮点数）
  definition_version_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  title?: string;
  status?: string;
  revision?: number;  // 乐观锁版本；修改时作为 expected_revision 提交
  created_at?: string | null;  // RFC3339 UTC 时间
  updated_at?: string | null;  // RFC3339 UTC 时间
  form_schema?: Record<string, unknown>;  // 按绑定的已发布表单及当前读取上下文投影；隐藏字段不返回。金额为十进制字符串。
  form_data?: Record<string, unknown>;  // 按绑定的已发布表单及当前读取上下文投影；隐藏字段不返回。金额为十进制字符串。
  field_permissions?: Record<string, "EDIT" | "READ" | "HIDDEN">;
}

export interface BpmDraftSummary {
  id?: string;  // 数字字符串 ID（不得转换为浮点数）
  definition_version_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  title?: string;
  status?: string;
  revision?: number;  // 乐观锁版本；修改时作为 expected_revision 提交
  created_at?: string | null;  // RFC3339 UTC 时间
  updated_at?: string | null;  // RFC3339 UTC 时间
}

export interface BpmDraftSummaryPage {
  items?: BpmDraftSummary[];
  total?: number;
  page?: number;
  page_size?: number;
}

export interface BpmError {
  error?: Record<string, unknown>;
}

export interface BpmEvent {
  id?: string;  // 数字字符串 ID（不得转换为浮点数）
  sequence_no?: number;
  round_no?: number;
  event_type?: string;
  node_run_id?: string | null;  // 数字字符串 ID（不得转换为浮点数）
  task_id?: string | null;  // 数字字符串 ID（不得转换为浮点数）
  occurred_at?: string | null;  // RFC3339 UTC 时间
}

export interface BpmEventPage {
  items?: BpmEvent[];
  total?: number;
  page?: number;
  page_size?: number;
}

export interface BpmForm {
  id?: string;  // 数字字符串 ID（不得转换为浮点数）
  created_at?: string | null;  // RFC3339 UTC 时间
  updated_at?: string | null;  // RFC3339 UTC 时间
  revision?: number;  // 乐观锁版本；修改时作为 expected_revision 提交
  code?: string;
  name?: string;
  description?: string;
  is_active?: boolean;
  current_version_id?: string | null;  // 数字字符串 ID（不得转换为浮点数）
}

export interface BpmFormPage {
  items?: BpmForm[];
  total?: number;
  page?: number;
  page_size?: number;
}

export interface BpmFormVersion {
  id?: string;  // 数字字符串 ID（不得转换为浮点数）
  created_at?: string | null;  // RFC3339 UTC 时间
  updated_at?: string | null;  // RFC3339 UTC 时间
  revision?: number;  // 乐观锁版本；修改时作为 expected_revision 提交
  version_no?: number;
  status?: string;
  published_by?: string | null;
  published_at?: string | null;  // RFC3339 UTC 时间
  form_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  schema_json?: Record<string, unknown>;
  schema_hash?: string;
}

export interface BpmFormVersionSummary {
  id?: string;  // 数字字符串 ID（不得转换为浮点数）
  created_at?: string | null;  // RFC3339 UTC 时间
  updated_at?: string | null;  // RFC3339 UTC 时间
  revision?: number;  // 乐观锁版本；修改时作为 expected_revision 提交
  version_no?: number;
  status?: string;
  published_by?: string | null;
  published_at?: string | null;  // RFC3339 UTC 时间
  form_id?: string;  // 数字字符串 ID（不得转换为浮点数）
}

export interface BpmFormVersionSummaryPage {
  items?: BpmFormVersionSummary[];
  total?: number;
  page?: number;
  page_size?: number;
}

export interface BpmGraph {
  definition_json?: Record<string, unknown>;  // 按绑定的已发布表单及当前读取上下文投影；隐藏字段不返回。金额为十进制字符串。
  node_runs?: Record<string, unknown>[];
}

export interface BpmIncident {
  id?: string;  // 数字字符串 ID（不得转换为浮点数）
  instance_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  round_no?: number;
  node_run_id?: string | null;  // 数字字符串 ID（不得转换为浮点数）
  code?: string;
  status?: string;
  detail?: Record<string, unknown>;
  revision?: number;  // 乐观锁版本；修改时作为 expected_revision 提交
  created_at?: string | null;  // RFC3339 UTC 时间
  resolved_at?: string | null;  // RFC3339 UTC 时间
}

export interface BpmIncidentPage {
  items?: BpmIncident[];
  total?: number;
  page?: number;
  page_size?: number;
}

export interface BpmInstance {
  id?: string;  // 数字字符串 ID（不得转换为浮点数）
  instance_no?: string;
  definition_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  definition_version_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  title?: string;
  status?: string;
  current_round?: number;
  revision?: number;  // 乐观锁版本；修改时作为 expected_revision 提交
  initiator_member_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  initiator_snapshot?: Record<string, unknown>;
  start_at?: string | null;  // RFC3339 UTC 时间
  end_at?: string | null;  // RFC3339 UTC 时间
  has_incident?: boolean;
}

export interface BpmInstanceDetail {
  id?: string;  // 数字字符串 ID（不得转换为浮点数）
  instance_no?: string;
  definition_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  definition_version_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  title?: string;
  status?: string;
  current_round?: number;
  revision?: number;  // 乐观锁版本；修改时作为 expected_revision 提交
  initiator_member_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  initiator_snapshot?: Record<string, unknown>;
  start_at?: string | null;  // RFC3339 UTC 时间
  end_at?: string | null;  // RFC3339 UTC 时间
  has_incident?: boolean;
  summary?: BpmInstance;
  form_schema?: Record<string, unknown>;  // 按绑定的已发布表单及当前读取上下文投影；隐藏字段不返回。金额为十进制字符串。
  form_data?: Record<string, unknown>;  // 按绑定的已发布表单及当前读取上下文投影；隐藏字段不返回。金额为十进制字符串。
  form_revision_id?: string;
  field_permissions?: Record<string, "EDIT" | "READ" | "HIDDEN">;
  visible_round?: number;
  display_snapshot?: Record<string, unknown>;  // 按绑定的已发布表单及当前读取上下文投影；隐藏字段不返回。金额为十进制字符串。
  allowed_actions?: string[];
  rounds?: Record<string, unknown>[];
}

export interface BpmInstancePage {
  items?: BpmInstance[];
  total?: number;
  page?: number;
  page_size?: number;
}

export interface BpmManager {
  member_id?: string;
  can_design?: boolean;
  can_publish?: boolean;
  can_operate?: boolean;
}

export interface BpmManagersResult {
  grants?: BpmManager[];
  definition_revision?: number;
}

export interface BpmNotification {
  id?: string;  // 数字字符串 ID（不得转换为浮点数）
  instance_id?: string | null;  // 数字字符串 ID（不得转换为浮点数）
  task_id?: string | null;  // 数字字符串 ID（不得转换为浮点数）
  title?: string;
  summary?: string;
  recipient_member_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  read_at?: string | null;  // RFC3339 UTC 时间
  created_at?: string | null;  // RFC3339 UTC 时间
}

export interface BpmNotificationPage {
  items?: BpmNotification[];
  total?: number;
  page?: number;
  page_size?: number;
}

export interface BpmOption {
  id?: string;
  label?: string;
  department_id?: string;
}

export interface BpmOptionPage {
  items?: BpmOption[];
  total?: number;
  page?: number;
  page_size?: number;
}

export interface BpmPreview {
  path?: Record<string, unknown>[];
  warnings?: Record<string, unknown>[];
}

export interface BpmResolve {
  incident?: Record<string, unknown>;
  instance?: BpmInstance;
}

export interface BpmReturnDraft {
  instance_id?: string;
  title?: string;
  form_schema?: Record<string, unknown>;  // 按绑定的已发布表单及当前读取上下文投影；隐藏字段不返回。金额为十进制字符串。
  form_data?: Record<string, unknown>;  // 按绑定的已发布表单及当前读取上下文投影；隐藏字段不返回。金额为十进制字符串。
  field_permissions?: Record<string, "EDIT" | "READ" | "HIDDEN">;
  revision?: number;
  instance_revision?: number;
}

export interface BpmStartDetail {
  definition_id?: string;
  definition_version_id?: string;
  form_schema?: Record<string, unknown>;  // 按绑定的已发布表单及当前读取上下文投影；隐藏字段不返回。金额为十进制字符串。
  field_permissions?: Record<string, "EDIT" | "READ" | "HIDDEN">;
  initial_values?: Record<string, unknown>;  // 按绑定的已发布表单及当前读取上下文投影；隐藏字段不返回。金额为十进制字符串。
  limits?: Record<string, unknown>;
}

export interface BpmStartItem {
  id?: string;
  code?: string;
  name?: string;
  description?: string;
  icon?: string;
  category_id?: string;
  definition_version_id?: string;
  category_name?: string;
}

export interface BpmStartItemPage {
  items?: BpmStartItem[];
  total?: number;
  page?: number;
  page_size?: number;
}

export interface BpmTask {
  id?: string;  // 数字字符串 ID（不得转换为浮点数）
  instance_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  node_run_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  round_no?: number;
  assignee_member_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  assignee_snapshot?: Record<string, unknown>;
  slot_no?: number;
  attempt_no?: number;
  status?: string;
  revision?: number;  // 乐观锁版本；修改时作为 expected_revision 提交
  cancel_reason?: string | null;
  activated_at?: string | null;  // RFC3339 UTC 时间
  due_at?: string | null;  // RFC3339 UTC 时间
  completed_at?: string | null;  // RFC3339 UTC 时间
  comment?: string | null;
}

export interface BpmTaskDetail {
  id?: string;  // 数字字符串 ID（不得转换为浮点数）
  instance_no?: string;
  definition_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  definition_version_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  title?: string;
  status?: string;
  current_round?: number;
  revision?: number;  // 乐观锁版本；修改时作为 expected_revision 提交
  initiator_member_id?: string;  // 数字字符串 ID（不得转换为浮点数）
  initiator_snapshot?: Record<string, unknown>;
  start_at?: string | null;  // RFC3339 UTC 时间
  end_at?: string | null;  // RFC3339 UTC 时间
  has_incident?: boolean;
  summary?: BpmInstance;
  form_schema?: Record<string, unknown>;  // 按绑定的已发布表单及当前读取上下文投影；隐藏字段不返回。金额为十进制字符串。
  form_data?: Record<string, unknown>;  // 按绑定的已发布表单及当前读取上下文投影；隐藏字段不返回。金额为十进制字符串。
  form_revision_id?: string;
  field_permissions?: Record<string, "EDIT" | "READ" | "HIDDEN">;
  visible_round?: number;
  display_snapshot?: Record<string, unknown>;  // 按绑定的已发布表单及当前读取上下文投影；隐藏字段不返回。金额为十进制字符串。
  allowed_actions?: string[];
  rounds?: Record<string, unknown>[];
  task?: BpmTask;
  instance_id?: string;
  instance_summary?: BpmInstance;
}

export interface BpmTaskPage {
  items?: BpmTask[];
  total?: number;
  page?: number;
  page_size?: number;
}

export interface BpmUploadIntent {
  attachment_id?: string;
  revision?: number;
  upload_url?: string;
  expires_at?: string | null;  // RFC3339 UTC 时间
  required_headers?: Record<string, unknown>;
}

export interface BpmUploadResult {
  attachment_id?: string;
  revision?: number;
  upload_status?: string;
}

export interface BpmUrge {
  queued?: boolean;
  next_allowed_at?: string | null;  // RFC3339 UTC 时间
  instance_revision?: number;
}

export interface BpmValidation {
  valid?: boolean;
  errors?: Record<string, unknown>[];
  warnings?: Record<string, unknown>[];
}

export interface CategoryCreate {
  name: string;  // 名称；长度限制见字段约束。
  sort_order?: number;  // 显示排序，同层数字小的在前。
  is_active?: boolean;  // 是否启用。PATCH 省略表示不修改；POST/PUT 的默认值见模型，不接受 null。
}

export interface CategoryUpdate {
  expected_revision: number;  // 当前资源版本，冲突时返回 409
  name: string;  // 名称；长度限制见字段约束。
  sort_order?: number;  // 显示排序，同层数字小的在前。
  is_active?: boolean;  // 是否启用。PATCH 省略表示不修改；POST/PUT 的默认值见模型，不接受 null。
}

export interface CopyDraft {
  target_version_id: string;  // Target Version Id
}

export interface DefinitionCreate {
  code: string;  // 权限编码或错误编码，具体含义以所在对象为准。
  name: string;  // 名称；长度限制见字段约束。
  description?: string;  // 说明文字。PUT 中省略会清空。
  category_id: string;  // Category Id
  icon?: string;  // Icon
}

export interface DefinitionPublish {
  expected_revision: number;  // 当前资源版本，冲突时返回 409
  expected_definition_revision: number;  // Expected Definition Revision
}

export interface DefinitionUpdate {
  expected_revision: number;  // 当前资源版本，冲突时返回 409
  name: string;  // 名称；长度限制见字段约束。
  description?: string;  // 说明文字。PUT 中省略会清空。
  is_active?: boolean;  // 是否启用。PATCH 省略表示不修改；POST/PUT 的默认值见模型，不接受 null。
  category_id: string;  // Category Id
  icon?: string;  // Icon
}

export interface DefinitionVersionUpdate {
  expected_revision: number;  // 当前资源版本，冲突时返回 409
  definition_json: Record<string, unknown>;  // JSON 草稿可以不完整；发布时校验全部结构、引用和权限。示例 ID 须替换为本租户真实 ID。
}

export interface DraftCreate {
  definition_version_id: string;  // Definition Version Id
  title: string;  // Title
  form_data?: Record<string, unknown>;  // Form Data
}

export interface DraftUpdate {
  expected_revision: number;  // 当前资源版本，冲突时返回 409
  title: string;  // Title
  form_data: Record<string, unknown>;  // Form Data
}

export interface ErrorDetail {
  code: string;  // 权限编码或错误编码，具体含义以所在对象为准。
  message: string | ValidationIssue[];  // 中文提示；参数错误时为字段错误数组。
  request_id: string;  // 请求跟踪编号，与响应头 X-Request-ID 对应。
}

export interface ErrorResponse {
  error: ErrorDetail;  // 统一错误对象。
}

export interface FileOut {
  id: string;  // 记录 ID，各表独立从 1 自增，以数字字符串返回，不额外设置业务上限。
  tenant_id: string | null;  // 自增正整数字符串，无需补零；平台为 1，公司从 2 递增。不能代替权限校验。
  user_id: string;  // 上传人账号 ID，不是成员 ID
  tenant_name: string | null;  // 当前租户名称；平台文件无归属租户时为 null
  user_name: string;  // 上传人当前姓名；姓名为空时使用登录用户名
  original_name: string;  // Original Name
  content_type: string;  // Content Type
  size: number;  // 字节数
  purpose: "general" | "tenant_logo";  // Purpose
  created_at: string;  // 创建时间，UTC，ISO 8601 格式。
  url: string;  // 公开访问地址；图片可直接用于 img，其他文件下载
}

export interface FormCreate {
  code: string;  // 权限编码或错误编码，具体含义以所在对象为准。
  name: string;  // 名称；长度限制见字段约束。
  description?: string;  // 说明文字。PUT 中省略会清空。
}

export interface FormUpdate {
  expected_revision: number;  // 当前资源版本，冲突时返回 409
  name: string;  // 名称；长度限制见字段约束。
  description?: string;  // 说明文字。PUT 中省略会清空。
  is_active?: boolean;  // 是否启用。PATCH 省略表示不修改；POST/PUT 的默认值见模型，不接受 null。
}

export interface FormVersionUpdate {
  expected_revision: number;  // 当前资源版本，冲突时返回 409
  schema_json: Record<string, unknown>;  // JSON 草稿可以不完整；发布时校验全部结构、引用和权限。示例 ID 须替换为本租户真实 ID。
}

export interface InstanceCommand {
  expected_revision: number;  // 当前资源版本，冲突时返回 409
  comment?: string;  // Comment
}

export interface ManagerGrant {
  member_id: string;  // 用户在公司的成员身份 ID，不是全局 user_id。
  can_design?: boolean;  // Can Design
  can_publish?: boolean;  // Can Publish
  can_operate?: boolean;  // Can Operate
}

export interface ManagersUpdate {
  expected_revision: number;  // 当前资源版本，冲突时返回 409
  members: ManagerGrant[];  // Members
}

export interface Page_FileOut_ {
  items: FileOut[];  // 当前页的数据列表。
  total: number;  // 符合查询条件的总条数。
  page: number;  // 页码，从 1 开始，默认 1。
  page_size: number;  // 每页条数，默认 20，最大 100。
}

export interface Page_UploaderOut_ {
  items: UploaderOut[];  // 当前页的数据列表。
  total: number;  // 符合查询条件的总条数。
  page: number;  // 页码，从 1 开始，默认 1。
  page_size: number;  // 每页条数，默认 20，最大 100。
}

export interface Preview {
  form_data: Record<string, unknown>;  // Form Data
  initiator_member_id?: string | null;  // Initiator Member Id
}

export interface ResolveIncident {
  expected_revision: number;  // 当前资源版本，冲突时返回 409
  expected_instance_revision: number;  // Expected Instance Revision
  resolution: "retry" | "reassign";  // Resolution
  member_ids?: string[];  // Member Ids
  reason: string;  // Reason
}

export interface Retire {
  expected_revision: number;  // 当前资源版本，冲突时返回 409
  reason: string;  // Reason
}

export interface Revision {
  expected_revision: number;  // 当前资源版本，冲突时返回 409
}

export interface TaskCommand {
  expected_task_revision: number;  // Expected Task Revision
  expected_instance_revision: number;  // Expected Instance Revision
  comment?: string;  // Comment
  attachment_ids?: string[];  // Attachment Ids
}

export interface Transfer {
  expected_task_revision: number;  // Expected Task Revision
  expected_instance_revision: number;  // Expected Instance Revision
  comment?: string;  // Comment
  attachment_ids?: string[];  // Attachment Ids
  target_member_id: string;  // Target Member Id
}

export interface UploadIntent {
  file_name: string;  // File Name
  mime_type: string;  // Mime Type
  size_bytes: number;  // Size Bytes
  sha256: string;  // Sha256
  context_type: "draft" | "return_draft" | "task_action";  // Context Type
  context_id: string;  // Context Id
  field_path: string;  // Field Path
}

export interface UploaderOut {
  user_id: string;  // 账号自增 ID。不同公司的同名、同邮箱账号拥有不同 ID。
  tenant_id: string | null;  // 自增正整数字符串，无需补零；平台为 1，公司从 2 递增。不能代替权限校验。
  username: string;
  display_name: string;  // 账号显示姓名，最多 80 字符。
}

export interface ValidationIssue {
  field: string;  // 参数出错位置，例如 body.email。
  message: string;  // 中文提示；参数错误时为字段错误数组。
}

export interface VersionCreate {
  source_version_id?: string | null;  // Source Version Id
}
