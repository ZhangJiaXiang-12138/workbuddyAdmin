/**
 * API 统一出口：其他模块从这里导入，不用关心具体分了几个文件
 *
 * 用法示例：
 *   import { authApi, tenantApi } from '@/api'
 *   await authApi.login({ username, password })
 */
import * as auth from './auth'
import * as platform from './platform'
import * as tenant from './tenant'

export const authApi = auth
export const platformApi = platform
export const tenantApi = tenant
