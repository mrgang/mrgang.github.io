<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue';
import { Check, ChevronDown, ChevronRight, Clipboard, Download, ListChecks, RotateCcw } from 'lucide-vue-next';
import CodeHighlight from './CodeHighlight.vue';
import {
  filterJsonFields,
  getJsonFieldDescendantIds,
  parseJsonFieldTree,
  type JsonFieldNode,
  type JsonFieldTree,
} from '../utils/json-fields';

const input = ref('');
const tree = shallowRef<JsonFieldTree>();
const selectedIds = shallowRef(new Set<string>());
const expandedIds = shallowRef(new Set<string>());
const output = ref('');
const error = ref('');
const notice = ref('');

const selectionStates = computed(() => {
  const states = new Map<string, 'checked' | 'mixed' | 'unchecked'>();

  function summarize(node: JsonFieldNode) {
    let total = 1;
    let selected = selectedIds.value.has(node.id) ? 1 : 0;
    for (const child of node.children) {
      const childSummary = summarize(child);
      total += childSummary.total;
      selected += childSummary.selected;
    }
    states.set(node.id, selected === total ? 'checked' : selected === 0 ? 'unchecked' : 'mixed');
    return { total, selected };
  }

  tree.value?.roots.forEach(summarize);
  return states;
});

const nodesById = computed(() => {
  const nodes = new Map<string, JsonFieldNode>();
  function collect(items: JsonFieldNode[]) {
    for (const node of items) {
      nodes.set(node.id, node);
      collect(node.children);
    }
  }
  collect(tree.value?.roots ?? []);
  return nodes;
});

const visibleNodes = computed(() => {
  const nodes: JsonFieldNode[] = [];
  function append(children: JsonFieldNode[]) {
    for (const node of children) {
      nodes.push(node);
      if (expandedIds.value.has(node.id)) append(node.children);
    }
  }
  append(tree.value?.roots ?? []);
  return nodes;
});

function invalidateParsedTree() {
  tree.value = undefined;
  selectedIds.value = new Set();
  expandedIds.value = new Set();
  output.value = '';
  error.value = '';
  notice.value = '';
}

function parseInput() {
  error.value = '';
  notice.value = '';
  output.value = '';
  try {
    const parsed = parseJsonFieldTree(input.value);
    tree.value = parsed;
    selectedIds.value = new Set(parsed.ids);
    const expanded = new Set<string>();
    function expandUsefulNodes(nodes: JsonFieldNode[]) {
      for (const node of nodes) {
        if (node.children.length && (node.depth === 0 || node.typeLabel === '数组' || node.isArrayItem)) {
          expanded.add(node.id);
        }
        expandUsefulNodes(node.children);
      }
    }
    expandUsefulNodes(parsed.roots);
    expandedIds.value = expanded;
    notice.value = `已识别 ${parsed.ids.length.toLocaleString()} 个字段，默认全选。`;
  } catch (caught) {
    tree.value = undefined;
    selectedIds.value = new Set();
    expandedIds.value = new Set();
    error.value = caught instanceof Error ? caught.message : 'JSON 解析失败。';
  }
}

function toggleNode(node: JsonFieldNode) {
  const next = new Set(selectedIds.value);
  const remove = selectionStates.value.get(node.id) === 'checked';
  for (const id of getJsonFieldDescendantIds(node)) {
    if (remove) next.delete(id);
    else next.add(id);
  }
  if (!remove) {
    let parentId = node.parentId;
    while (parentId) {
      next.add(parentId);
      parentId = nodesById.value.get(parentId)?.parentId;
    }
  }
  selectedIds.value = next;
  output.value = '';
  notice.value = '';
}

function setAllSelected(selected: boolean) {
  selectedIds.value = selected ? new Set(tree.value?.ids ?? []) : new Set();
  output.value = '';
  notice.value = '';
}

function toggleExpanded(node: JsonFieldNode) {
  const next = new Set(expandedIds.value);
  if (next.has(node.id)) next.delete(node.id);
  else next.add(node.id);
  expandedIds.value = next;
}

function setAllExpanded(expanded: boolean) {
  const next = new Set<string>();
  if (expanded) {
    function collect(nodes: JsonFieldNode[]) {
      for (const node of nodes) {
        if (node.children.length) next.add(node.id);
        collect(node.children);
      }
    }
    collect(tree.value?.roots ?? []);
  }
  expandedIds.value = next;
}

function generateOutput() {
  if (!tree.value) return;
  error.value = '';
  try {
    output.value = JSON.stringify(filterJsonFields(tree.value.value, selectedIds.value), null, 2);
    notice.value = `已生成结果，保留 ${selectedIds.value.size.toLocaleString()} / ${tree.value.ids.length.toLocaleString()} 个字段。`;
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : '生成筛选结果失败。';
  }
}

async function copyOutput() {
  if (!output.value) return;
  try {
    await navigator.clipboard.writeText(output.value);
    notice.value = '结果已复制到剪贴板。';
    error.value = '';
  } catch (caught) {
    error.value = caught instanceof Error ? `复制失败：${caught.message}` : '复制失败，请检查浏览器剪贴板权限。';
  }
}

function downloadOutput() {
  if (!output.value) return;
  const url = URL.createObjectURL(new Blob([output.value], { type: 'application/json' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'filtered.json';
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
</script>

<template>
  <div class="json-field-picker">
    <section class="json-picker-card json-picker-input">
      <div class="json-picker-heading">
        <div>
          <strong>JSON 数据</strong>
          <span>数组取字段最多对象的字段；并列合并，逐项筛选，空对象自动省略</span>
        </div>
        <button class="json-picker-button" type="button" :disabled="!input.trim()" @click="parseInput">
          <ListChecks :size="15" /> 分析字段
        </button>
      </div>
      <textarea
        v-model="input"
        aria-label="输入 JSON 数据"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        placeholder='粘贴 JSON，例如：{"user":{"name":"Ada"},"items":[{"id":1}]}'
        @input="invalidateParsedTree"
      ></textarea>
      <div class="json-picker-footnote">
        <span>{{ input.length.toLocaleString() }} 个字符</span>
        <span v-if="notice" role="status">{{ notice }}</span>
        <span v-else>支持嵌套对象、数组与混合结构</span>
      </div>
    </section>

    <p v-if="error" class="json-picker-error" role="alert">{{ error }}</p>

    <div v-if="tree" class="json-picker-workspace">
      <section class="json-picker-card json-picker-fields">
        <div class="json-picker-heading">
          <div>
            <strong>选择要保留的字段</strong>
            <span>{{ selectedIds.size.toLocaleString() }} / {{ tree.ids.length.toLocaleString() }} 已选</span>
          </div>
          <div class="json-picker-actions">
            <button class="json-picker-text-button" type="button" @click="setAllSelected(true)">
              <Check :size="14" /> 全选
            </button>
            <button class="json-picker-text-button" type="button" @click="setAllSelected(false)">
              <RotateCcw :size="14" /> 清空
            </button>
          </div>
        </div>
        <div class="json-picker-tree-actions">
          <button class="json-picker-text-button" type="button" @click="setAllExpanded(true)">全部展开</button>
          <button class="json-picker-text-button" type="button" @click="setAllExpanded(false)">全部收起</button>
        </div>
        <div class="json-picker-tree" role="group" aria-label="JSON 字段列表">
          <div v-if="!visibleNodes.length" class="json-picker-empty-tree">当前 JSON 没有可选择的字段。</div>
          <div
            v-for="node in visibleNodes"
            :key="node.id"
            class="json-picker-node"
            :style="{ paddingLeft: `${node.depth * 18 + 10}px` }"
          >
            <button
              class="json-picker-expander"
              type="button"
              :disabled="!node.children.length"
              :aria-label="`${expandedIds.has(node.id) ? '收起' : '展开'} ${node.pathLabel}`"
              @click="toggleExpanded(node)"
            >
              <ChevronDown v-if="expandedIds.has(node.id)" :size="14" />
              <ChevronRight v-else :size="14" />
            </button>
            <input
              :id="`json-field-${node.id}`"
              type="checkbox"
              :checked="selectionStates.get(node.id) === 'checked'"
              :indeterminate="selectionStates.get(node.id) === 'mixed'"
              :aria-checked="selectionStates.get(node.id) === 'mixed' ? 'mixed' : selectionStates.get(node.id) === 'checked'"
              :aria-label="`${node.pathLabel}，${node.typeLabel}`"
              @change="toggleNode(node)"
            />
            <label :for="`json-field-${node.id}`" :title="node.pathLabel">{{ node.label }}</label>
            <span class="json-picker-type">{{ node.typeLabel }}</span>
          </div>
        </div>
      </section>

      <section class="json-picker-card json-picker-output">
        <div class="json-picker-heading">
          <div>
            <strong>筛选结果</strong>
            <span>{{ output ? `${output.length.toLocaleString()} 个字符` : '选择字段后生成 JSON' }}</span>
          </div>
          <div class="json-picker-actions">
            <button class="json-picker-text-button" type="button" :disabled="!output" @click="copyOutput">
              <Clipboard :size="14" /> 复制
            </button>
            <button class="json-picker-text-button" type="button" :disabled="!output" @click="downloadOutput">
              <Download :size="14" /> 下载
            </button>
          </div>
        </div>
        <CodeHighlight v-if="output" class="json-picker-code" :code="output" label="筛选后的 JSON" />
        <div v-else class="json-picker-output-empty">生成后的结构化结果会显示在这里。</div>
        <button class="json-picker-generate" type="button" :disabled="!tree" @click="generateOutput">
          生成筛选 JSON
        </button>
      </section>
    </div>
  </div>
</template>

<style scoped>
.json-field-picker {
  display: grid;
  gap: 12px;
}

.json-picker-card {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 9px;
  background: var(--surface);
}

.json-picker-heading {
  min-height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 14px;
  border-bottom: 1px solid #e8edf2;
}

.json-picker-heading > div:first-child {
  min-width: 0;
  display: grid;
  gap: 3px;
}

.json-picker-heading strong {
  color: var(--ink);
  font-size: 0.85rem;
}

.json-picker-heading span {
  color: var(--muted);
  font-size: 0.72rem;
}

.json-picker-input textarea {
  width: 100%;
  min-height: 150px;
  display: block;
  resize: vertical;
  padding: 13px 15px;
  border: 0;
  outline: 0;
  background: #fbfcfe;
  color: var(--ink);
  font-family: var(--mono);
  font-size: 0.78rem;
  line-height: 1.65;
  tab-size: 2;
}

.json-picker-input textarea:focus {
  box-shadow: inset 0 0 0 2px #cbd6ff;
}

.json-picker-input textarea::placeholder {
  color: #97a5b4;
}

.json-picker-footnote {
  min-height: 34px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 0 14px;
  border-top: 1px solid #edf0f4;
  color: var(--muted);
  font-size: 0.7rem;
}

.json-picker-workspace {
  display: grid;
  grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
  align-items: stretch;
  gap: 12px;
}

.json-picker-fields,
.json-picker-output {
  display: flex;
  flex-direction: column;
}

.json-picker-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 10px;
}

.json-picker-button,
.json-picker-text-button,
.json-picker-generate {
  min-height: 32px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 0 9px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: #fff;
  color: #52677e;
  font: inherit;
  font-size: 0.72rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}

.json-picker-button:hover,
.json-picker-text-button:hover:not(:disabled) {
  border-color: #b7c5ff;
  background: #f4f6ff;
  color: var(--blue);
}

.json-picker-text-button {
  min-height: 28px;
  padding: 0 3px;
  border-color: transparent;
  background: transparent;
}

.json-picker-button:disabled,
.json-picker-text-button:disabled,
.json-picker-generate:disabled {
  opacity: 0.48;
  cursor: not-allowed;
}

.json-picker-tree-actions {
  min-height: 34px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  padding: 0 11px;
  border-bottom: 1px solid #edf0f4;
}

.json-picker-tree {
  flex: 1;
  min-height: 300px;
  max-height: 440px;
  overflow: auto;
  padding: 7px 8px 10px 0;
}

.json-picker-node {
  min-height: 32px;
  display: flex;
  align-items: center;
  gap: 7px;
  padding-right: 10px;
  border-radius: 5px;
}

.json-picker-node:hover {
  background: #f6f8fb;
}

.json-picker-expander {
  width: 20px;
  height: 24px;
  flex: none;
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  background: transparent;
  color: #7d8da0;
  cursor: pointer;
}

.json-picker-expander:disabled {
  opacity: 0.22;
  cursor: default;
}

.json-picker-node input {
  width: 14px;
  height: 14px;
  flex: none;
  margin: 0;
  accent-color: var(--blue);
}

.json-picker-node label {
  min-width: 0;
  overflow: hidden;
  color: #33475e;
  font-family: var(--mono);
  font-size: 0.74rem;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}

.json-picker-type {
  flex: none;
  margin-left: auto;
  color: #8b99a8;
  font-size: 0.65rem;
}

.json-picker-empty-tree,
.json-picker-output-empty {
  min-height: 260px;
  display: grid;
  place-items: center;
  padding: 20px;
  color: #8b99a8;
  font-size: 0.75rem;
  text-align: center;
}

.json-picker-code {
  min-height: 300px;
  max-height: 440px;
  overflow: auto;
}

.json-picker-generate {
  min-height: 37px;
  align-self: flex-start;
  margin: 0 14px 14px;
  padding: 0 12px;
  border-color: transparent;
  background: var(--blue);
  color: #fff;
}

.json-picker-generate:hover:not(:disabled) {
  background: var(--blue-dark);
}

.json-picker-error {
  margin: 0;
  color: var(--red);
  font-size: 0.76rem;
}

@media (max-width: 760px) {
  .json-picker-workspace {
    grid-template-columns: minmax(0, 1fr);
  }

  .json-picker-tree,
  .json-picker-code {
    min-height: 240px;
    max-height: 360px;
  }
}

@media (max-width: 480px) {
  .json-picker-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .json-picker-actions {
    align-self: flex-end;
  }

  .json-picker-footnote {
    align-items: flex-start;
    flex-direction: column;
    justify-content: center;
    padding: 7px 12px;
  }
}
</style>
