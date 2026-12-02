<script setup lang="ts">
/**
 * 流程设计器（数据库 menu ID 37）
 * 说明：后端契约 v2 结构为 JSON DSL（start/policy/nodes）。
 * 本页提供 JSON 编辑 + 服务端校验 + 保存 + 发布的可用实现。
 * 节点结构参见 cahtAdmin/docs/bpm/definition.schema.json。
 */
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft, Check, Refresh } from '@element-plus/icons-vue'
import { bpmApi } from '@/api'
import { makeIdempotencyKey } from '@/api/bpm'
import { useUserStore } from '@/stores/user'
import type { BpmValidation } from '@/types/bpm'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const definitionId = computed(() => String(route.query.definition_id || ''))
const versionId = computed(() => String(route.query.version_id || ''))
const mode = computed(() => route.query.form_id ? 'form' : 'definition')

const loading = ref(false)
const revision = ref(1)
const jsonText = ref('')
const validation = ref<BpmValidation | null>(null)

const canUpdate = () => userStore.hasPerm('bpm:definition:update') || userStore.hasPerm('bpm:form:update')
const canPublish = () => userStore.hasPerm('bpm:definition:publish') || userStore.hasPerm('bpm:form:publish')

async function load() {
  if (!versionId.value) { ElMessage.warning('缺少版本 ID，请从版本列表进入'); return }
  loading.value = true
  try {
    if (mode.value === 'form') {
      const v = await bpmApi.formVersionDetail(versionId.value)
      revision.value = v.revision || 1
      jsonText.value = JSON.stringify(v.schema_json || {}, null, 2)
    } else {
      const v = await bpmApi.definitionVersionDetail(versionId.value)
      revision.value = v.revision || 1
      jsonText.value = JSON.stringify(v.definition_json || {}, null, 2)
    }
  } catch { /* 统一错误处理 */ } finally { loading.value = false }
}

function parseJson(): Record<string, unknown> | null {
  try {
    const obj = JSON.parse(jsonText.value)
    if (typeof obj !== 'object' || obj === null) throw new Error('根节点必须是对象')
    return obj
  } catch (e) {
    ElMessage.error(`JSON 格式错误：${(e as Error).message}`)
    return null
  }
}

async function save() {
  const obj = parseJson()
  if (!obj) return
  try {
    if (mode.value === 'form') {
      await bpmApi.formVersionUpdate(versionId.value, { expected_revision: revision.value, schema_json: obj })
    } else {
      await bpmApi.definitionVersionUpdate(versionId.value, { expected_revision: revision.value, definition_json: obj })
    }
    ElMessage.success('已保存草稿')
    load()
  } catch { /* 统一错误处理 */ }
}

async function validateFlow() {
  const obj = parseJson()
  if (!obj) return
  // 先保存再校验，确保校验的是最新内容
  try {
    if (mode.value === 'form') {
      await bpmApi.formVersionUpdate(versionId.value, { expected_revision: revision.value, schema_json: obj })
      validation.value = await bpmApi.formVersionValidate(versionId.value)
    } else {
      await bpmApi.definitionVersionUpdate(versionId.value, { expected_revision: revision.value, definition_json: obj })
      validation.value = await bpmApi.definitionVersionValidate(versionId.value)
    }
    if (validation.value?.valid) ElMessage.success('校验通过')
    else ElMessage.warning('校验未通过，请看右侧结果')
    load()
  } catch { /* 统一错误处理 */ }
}

async function publish() {
  if (!validation.value?.valid) {
    ElMessage.warning('请先校验通过再发布')
    return
  }
  try {
    const obj = parseJson()
    if (!obj) return
    if (mode.value === 'form') {
      await bpmApi.formVersionUpdate(versionId.value, { expected_revision: revision.value, schema_json: obj })
      await bpmApi.formVersionPublish(versionId.value, { expected_revision: revision.value + 1 }, { 'Idempotency-Key': makeIdempotencyKey() })
    } else {
      await bpmApi.definitionVersionUpdate(versionId.value, { expected_revision: revision.value, definition_json: obj })
      // 流程发布需要模板版本锁，取模板详情
      const def = await bpmApi.definitionDetail(definitionId.value)
      await bpmApi.definitionVersionPublish(versionId.value, {
        expected_revision: revision.value + 1,
        expected_definition_revision: def.revision || 1
      }, { 'Idempotency-Key': makeIdempotencyKey() })
    }
    ElMessage.success('已发布')
    load()
  } catch { /* 统一错误处理 */ }
}

async function preview() {
  const obj = parseJson()
  if (!obj) return
  try {
    // 保存后预览：preview 需传入结构
    const res = await bpmApi.preview(versionId.value, { form_data: {} }, { 'Idempotency-Key': makeIdempotencyKey() })
    ElMessage.info(`预览路径含 ${res.path?.length || 0} 个节点`)
    console.log('preview result', res)
  } catch { /* 统一错误处理 */ }
}

onMounted(load)
</script>

<template>
  <div class="page">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span>流程设计器（{{ mode === 'form' ? '表单版本' : '流程版本' }} {{ versionId }}）</span>
          <div>
            <el-button :icon="ArrowLeft" @click="router.back()">返回</el-button>
            <el-button :icon="Refresh" @click="load">重新加载</el-button>
            <el-button v-if="canUpdate()" type="primary" @click="save">保存草稿</el-button>
            <el-button v-if="canUpdate()" @click="validateFlow">校验</el-button>
            <el-button v-if="canUpdate()" @click="preview">预览</el-button>
            <el-button v-if="canPublish()" type="success" :icon="Check" @click="publish">发布</el-button>
          </div>
        </div>
      </template>
      <el-alert type="info" :closable="false" show-icon style="margin-bottom: 12px"
        text="流程结构以 JSON DSL 保存（start / policy / nodes）。结构契约见后端 docs/bpm/definition.schema.json；保存后由服务端校验跨租户引用、条件、默认分支与字段权限。" />
      <el-row :gutter="12">
        <el-col :span="14">
          <div class="editor-label">版本 JSON（revision {{ revision }}）</div>
          <el-input v-model="jsonText" type="textarea" :rows="28" class="json-editor" spellcheck="false" />
        </el-col>
        <el-col :span="10">
          <div class="editor-label">校验结果</div>
          <el-empty v-if="!validation" description="点击「校验」查看结果" :image-size="60" />
          <template v-else>
            <el-alert :type="validation.valid ? 'success' : 'error'" :closable="false" :title="validation.valid ? '校验通过' : '校验未通过'" />
            <div v-if="validation.errors?.length" class="issues">
              <div v-for="(e, i) in validation.errors" :key="i" class="issue">
                <el-tag type="danger" size="small">{{ e.code }}</el-tag>
                <span>{{ e.message }}</span>
                <code v-if="e.path">{{ e.path }}</code>
              </div>
            </div>
            <div v-if="validation.warnings?.length" class="issues">
              <div v-for="(w, i) in validation.warnings" :key="i" class="issue">
                <el-tag type="warning" size="small">提示</el-tag>
                <span>{{ JSON.stringify(w) }}</span>
              </div>
            </div>
          </template>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<style scoped>
.page { padding: 16px; }
.card-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }
.editor-label { font-size: 13px; color: #606266; margin-bottom: 8px; }
.json-editor :deep(textarea) { font-family: 'Courier New', monospace; font-size: 12px; line-height: 1.5; }
.issues { margin-top: 12px; max-height: 480px; overflow: auto; }
.issue { display: flex; gap: 8px; align-items: flex-start; padding: 6px 0; border-bottom: 1px solid #f0f0f0; font-size: 12px; }
.issue code { color: #909399; font-size: 11px; word-break: break-all; }
</style>
