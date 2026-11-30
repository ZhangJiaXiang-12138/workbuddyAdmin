<script setup lang="ts">
/**
 * ============================================================
 * 平台字典管理页（仅平台管理员）
 * ------------------------------------------------------------
 * 两层结构：分类（Dictionary）+ 分类内的选项（DictionaryItem）。
 * 对应接口：/platform/dictionaries 及 /{id}/items 的增删改查，
 *           以及 v0.6.3 的 /platform/dictionaries/by-code/items?code=xxx（code 可选）。
 * 注意：
 *   - 分类 code、选项 value 创建后不可改（编辑时禁用）
 *   - 分类下有选项 / 选项被使用时删除返回 409，建议改用停用
 *   - 按编码查询会返回停用项，适合运维排查；业务表单请用只返回启用项的选项接口
 * ============================================================
 */
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus, Refresh, Search } from '@element-plus/icons-vue'
import { platformApi } from '@/api'
import type {
  DictionaryOut,
  DictionaryInput,
  DictionaryItemOut,
  DictionaryItemInput,
  PageQuery
} from '@/types'

const loading = ref(false)
const list = ref<DictionaryOut[]>([])
const total = ref(0)
const query = reactive<PageQuery & { name?: string }>({ page: 1, page_size: 20 })

/* -------------------- 分类弹窗 -------------------- */
const dialogVisible = ref(false)
const dialogTitle = ref('')
const editingId = ref<string>('')
const formRef = ref<FormInstance>()
const form = reactive({
  name: '', code: '', description: '', sort_order: 0, is_active: true
})
const rules: FormRules = {
  name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }],
  code: [
    { required: true, message: '请输入分类编码', trigger: 'blur' },
    { pattern: /^[a-z][a-z0-9_]*$/, message: '编码需小写字母开头，仅字母数字下划线', trigger: 'blur' }
  ]
}

/* -------------------- 字典项抽屉 -------------------- */
const itemDrawerVisible = ref(false)
const currentDict = ref<DictionaryOut | null>(null)
const itemList = ref<DictionaryItemOut[]>([])
const itemLoading = ref(false)

const itemDialogVisible = ref(false)
const itemEditingId = ref<string>('')
const itemFormRef = ref<FormInstance>()
const itemForm = reactive({
  label: '', value: '', sort_order: 0, remark: '', is_active: true
})
const itemRules: FormRules = {
  label: [{ required: true, message: '请输入显示名称', trigger: 'blur' }],
  value: [{ required: true, message: '请输入值', trigger: 'blur' }]
}

/* -------------------- 按编码查询全部字典项 -------------------- */
const byCodeVisible = ref(false)
const byCode = ref('')
const byCodeLoading = ref(false)
const byCodeItems = ref<DictionaryItemOut[]>([])
const byCodeSearched = ref(false)

function openByCodeDialog() {
  byCode.value = ''
  byCodeItems.value = []
  byCodeSearched.value = false
  byCodeVisible.value = true
}

async function loadItemsByCode() {
  const code = byCode.value.trim()
  if (!code) {
    ElMessage.warning('请输入字典编码')
    return
  }
  byCodeLoading.value = true
  byCodeSearched.value = true
  try {
    byCodeItems.value = await platformApi.listDictionaryItemsByCode(code)
  } catch {
    byCodeItems.value = []
  } finally {
    byCodeLoading.value = false
  }
}

/* -------------------- 分类 CRUD -------------------- */

async function loadList() {
  loading.value = true
  try {
    const res = await platformApi.listDictionaries(query)
    list.value = res.items
    total.value = res.total
  } catch {
    // 统一错误处理
  } finally {
    loading.value = false
  }
}

function handlePageChange(page: number) { query.page = page; loadList() }
function handleSizeChange(size: number) { query.page = 1; query.page_size = size; loadList() }

function openCreateDialog() {
  editingId.value = ''
  dialogTitle.value = '新建字典分类'
  Object.assign(form, { name: '', code: '', description: '', sort_order: 0, is_active: true })
  dialogVisible.value = true
}

function openEditDialog(row: DictionaryOut) {
  editingId.value = row.id
  dialogTitle.value = `编辑分类 - ${row.name}`
  Object.assign(form, {
    name: row.name, code: row.code, description: row.description || '',
    sort_order: row.sort_order, is_active: row.is_active
  })
  dialogVisible.value = true
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  const data: DictionaryInput = {
    name: form.name, code: form.code, description: form.description,
    sort_order: form.sort_order, is_active: form.is_active
  }
  try {
    if (editingId.value) {
      await platformApi.replaceDictionary(editingId.value, data)
      ElMessage.success('修改成功')
    } else {
      await platformApi.createDictionary(data)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    loadList()
  } catch {
    // 统一错误处理
  }
}

async function handleDelete(row: DictionaryOut) {
  try {
    await ElMessageBox.confirm(
      `确定删除分类「${row.name}」吗？分类下有选项或已被使用时无法删除。`,
      '警告',
      { type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消' }
    )
    await platformApi.deleteDictionary(row.id)
    ElMessage.success('删除成功')
    loadList()
  } catch {
    // 取消就不处理
  }
}

/* -------------------- 字典项 CRUD -------------------- */

async function openItemDrawer(row: DictionaryOut) {
  currentDict.value = row
  itemDrawerVisible.value = true
  await loadItems()
}

async function loadItems() {
  if (!currentDict.value) return
  itemLoading.value = true
  try {
    const res = await platformApi.listDictionaryItems(currentDict.value.id, { page: 1, page_size: 100 })
    itemList.value = res.items
  } catch {
    // 统一错误处理
  } finally {
    itemLoading.value = false
  }
}

function openItemCreate() {
  itemEditingId.value = ''
  Object.assign(itemForm, { label: '', value: '', sort_order: 0, remark: '', is_active: true })
  itemDialogVisible.value = true
}

function openItemEdit(row: DictionaryItemOut) {
  itemEditingId.value = row.id
  Object.assign(itemForm, {
    label: row.label, value: row.value, sort_order: row.sort_order,
    remark: row.remark || '', is_active: row.is_active
  })
  itemDialogVisible.value = true
}

async function handleItemSubmit() {
  const valid = await itemFormRef.value?.validate().catch(() => false)
  if (!valid || !currentDict.value) return
  const data: DictionaryItemInput = {
    label: itemForm.label, value: itemForm.value,
    sort_order: itemForm.sort_order, remark: itemForm.remark, is_active: itemForm.is_active
  }
  try {
    if (itemEditingId.value) {
      await platformApi.replaceDictionaryItem(currentDict.value.id, itemEditingId.value, data)
      ElMessage.success('修改成功')
    } else {
      await platformApi.createDictionaryItem(currentDict.value.id, data)
      ElMessage.success('新增成功')
    }
    itemDialogVisible.value = false
    loadItems()
  } catch {
    // 统一错误处理
  }
}

async function handleItemDelete(row: DictionaryItemOut) {
  if (!currentDict.value) return
  try {
    await ElMessageBox.confirm(`确定删除选项「${row.label}」吗？`, '警告', {
      type: 'warning', confirmButtonText: '确定删除', cancelButtonText: '取消'
    })
    await platformApi.deleteDictionaryItem(currentDict.value.id, row.id)
    ElMessage.success('删除成功')
    loadItems()
  } catch {
    // 取消就不处理
  }
}

onMounted(loadList)
</script>

<template>
  <div class="page-container">
    <div class="page-card">
      <div class="table-toolbar">
        <div class="toolbar-left">
          <span class="table-title">字典管理</span>
          <span class="text-secondary">共 {{ total }} 个分类</span>
        </div>
        <div class="toolbar-right">
          <el-button :icon="Search" @click="openByCodeDialog">按编码查询</el-button>
          <el-button :icon="Refresh" @click="loadList">刷新</el-button>
          <el-button type="primary" :icon="Plus" @click="openCreateDialog">新建分类</el-button>
        </div>
      </div>

      <el-table :data="list" v-loading="loading" border stripe style="width: 100%">
        <el-table-column prop="name" label="分类名称" min-width="150" />
        <el-table-column prop="code" label="编码" min-width="150" />
        <el-table-column prop="description" label="说明" min-width="180" show-overflow-tooltip />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.is_active ? 'success' : 'info'" size="small">
              {{ row.is_active ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openItemDrawer(row)">管理选项</el-button>
            <el-button link type="primary" @click="openEditDialog(row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-bar">
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.page_size"
          :total="total"
          :page-sizes="[20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          background
          @current-change="handlePageChange"
          @size-change="handleSizeChange"
        />
      </div>
    </div>

    <!-- 分类弹窗 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="520px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="form.name" placeholder="如：客户等级" />
        </el-form-item>
        <el-form-item label="编码" prop="code">
          <el-input v-model="form.code" placeholder="如：customer_level" :disabled="!!editingId" />
          <div class="text-secondary" style="font-size: 12px">创建后不可修改</div>
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="form.description" placeholder="分类用途说明" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort_order" :min="0" />
        </el-form-item>
        <el-form-item label="启用">
          <el-switch v-model="form.is_active" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <!-- 按编码查询全部字典项（v0.6.2，含停用项） -->
    <el-dialog v-model="byCodeVisible" title="按编码查询字典项" width="640px" destroy-on-close>
      <div class="by-code-bar">
        <el-input
          v-model="byCode"
          placeholder="输入分类编码，如 customer_level"
          clearable
          @keyup.enter="loadItemsByCode"
        />
        <el-button type="primary" :icon="Search" :loading="byCodeLoading" @click="loadItemsByCode">
          查询
        </el-button>
      </div>
      <div class="text-secondary" style="font-size: 12px; margin: 4px 0 10px">
        返回该编码下全部字典项（含停用项），按排序升序；编码不存在时返回错误。
      </div>
      <el-table :data="byCodeItems" v-loading="byCodeLoading" border stripe size="small">
        <!-- v0.6.3：每项新增所属分类编码 code（只读派生字段） -->
        <el-table-column prop="code" label="所属分类" min-width="110" />
        <el-table-column prop="label" label="显示名称" min-width="110" />
        <el-table-column prop="value" label="值" min-width="110" />
        <el-table-column prop="sort_order" label="排序" width="70" />
        <el-table-column prop="remark" label="备注" min-width="120" show-overflow-tooltip />
        <el-table-column label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.is_active ? 'success' : 'info'" size="small">
              {{ row.is_active ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <template #empty>
          {{ byCodeSearched ? '没有查询到字典项' : '请输入编码后点击查询' }}
        </template>
      </el-table>
    </el-dialog>

    <!-- 字典项抽屉 -->
    <el-drawer v-model="itemDrawerVisible" :title="`选项管理 - ${currentDict?.name || ''}`" size="560px">
      <div class="drawer-toolbar">
        <el-button type="primary" :icon="Plus" @click="openItemCreate">新增选项</el-button>
      </div>
      <el-table :data="itemList" v-loading="itemLoading" border stripe size="small">
        <el-table-column prop="label" label="显示名称" min-width="120" />
        <el-table-column prop="value" label="值" min-width="120" />
        <el-table-column label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.is_active ? 'success' : 'info'" size="small">
              {{ row.is_active ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="130" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openItemEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="handleItemDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-drawer>

    <!-- 字典项弹窗 -->
    <el-dialog v-model="itemDialogVisible" :title="itemEditingId ? '编辑选项' : '新增选项'" width="480px" destroy-on-close append-to-body>
      <el-form ref="itemFormRef" :model="itemForm" :rules="itemRules" label-width="90px">
        <el-form-item label="显示名称" prop="label">
          <el-input v-model="itemForm.label" placeholder="如：重点客户" />
        </el-form-item>
        <el-form-item label="值" prop="value">
          <el-input v-model="itemForm.value" placeholder="如：vip" :disabled="!!itemEditingId" />
          <div class="text-secondary" style="font-size: 12px">创建后不可修改</div>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="itemForm.sort_order" :min="0" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="itemForm.remark" placeholder="选项备注" />
        </el-form-item>
        <el-form-item label="启用">
          <el-switch v-model="itemForm.is_active" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="itemDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleItemSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.toolbar-left, .toolbar-right { display: flex; align-items: center; gap: 12px; }
.table-title { font-size: 16px; font-weight: 600; }
.drawer-toolbar { margin-bottom: 12px; }
.by-code-bar { display: flex; gap: 8px; margin-bottom: 4px; }
</style>
