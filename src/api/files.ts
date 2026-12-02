/**
 * 文件管理接口（由 OpenAPI 契约自动生成，请勿手改）
 * 来源：GET http://127.0.0.1:8000/openapi.json（2026-12-02）
 */
import request from './request'
import type {

  FileOut, Page_FileOut_, Page_UploaderOut_
} from '@/types/bpm'

/** 生成写命令幂等键：POST 写命令重试必须使用原键与原正文 */
export function makeIdempotencyKey(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

/** 上传本地文件 */
export function upload(data: FormData, headers?: Record<string, string>): Promise<FileOut> {
  return request.post(`/api/v1-web/files/upload`, data, { headers: { ...(headers || {}) } })
}

export interface FilesParams {
  scope?: "mine" | "all" | null
  tenant_id?: string | null
  user_id?: string | null
  name?: string | null
  page?: number
  page_size?: number
}

/** 分页查询文件信息 */
export function files(params: FilesParams = {}): Promise<Page_FileOut_> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { scope: p.scope, tenant_id: p.tenant_id, user_id: p.user_id, name: p.name, page: p.page, page_size: p.page_size }
  return request.get(`/api/v1-web/files`, { params: apiParams })
}

export interface UploadersParams {
  tenant_id?: string | null
  name?: string | null
  page?: number
  page_size?: number
}

/** 查询文件上传人选项 */
export function uploaders(params: UploadersParams = {}): Promise<Page_UploaderOut_> {
  const p = params as Record<string, unknown>
  const apiParams: Record<string, unknown> = { tenant_id: p.tenant_id, name: p.name, page: p.page, page_size: p.page_size }
  return request.get(`/api/v1-web/files/uploaders`, { params: apiParams })
}

/** 删除文件及本地内容 */
export function deleteFile(fileId: string): Promise<void> {
  return request.delete(`/api/v1-web/files/${fileId}`)
}
