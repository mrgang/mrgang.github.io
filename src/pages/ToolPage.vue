<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  RotateCcw,
  ShieldCheck,
} from 'lucide-vue-next';
import CodeHighlight from '../components/CodeHighlight.vue';
import JsonFieldPicker from '../components/JsonFieldPicker.vue';
import ImageEditor from '../components/ImageEditor.vue';
import LottiePreview from '../components/LottiePreview.vue';
import JsonTreeView from '../components/JsonTreeView.vue';
import type { ToolDefinition } from '../data/tools';
import { getCalculatorFields } from '../utils/calculators';
import {
  convertToolInput,
  getDefaultToolOptions,
  getToolControls,
  type ToolResult,
} from '../utils/tools';

const props = defineProps<{ activeTool?: ToolDefinition }>();
const route = useRoute();
const input = ref('');
const output = ref('');
const error = ref('');
const notice = ref('');
const busy = ref(false);
const options = ref(getDefaultToolOptions(props.activeTool?.id ?? ''));
const selectedFile = ref<File>();
const selectedFilePreview = ref('');
const ownedResultPreview = ref('');
const fileInput = ref<HTMLInputElement>();
const resultMeta = ref<ToolResult>();
const title = computed(() => props.activeTool?.name ?? '工具');
const calculatorFields = computed(() =>
  props.activeTool ? getCalculatorFields(props.activeTool.id) : [],
);
const controls = computed(() =>
  props.activeTool ? getToolControls(props.activeTool.id) : [],
);
const isCalculator = computed(() => props.activeTool?.kind === 'calculator');
const isGenerator = computed(() =>
  props.activeTool?.kind === 'generator' && props.activeTool.id !== 'hash',
);
const isReference = computed(() => props.activeTool?.kind === 'reference');
const isJsonOutput = computed(() =>
  ['json-format', 'json-schema', 'jsonpath', 'sql-to-json', 'sql-to-layui']
    .includes(props.activeTool?.id ?? ''),
);
const inputPanelLabel = computed(() => {
  if (isCalculator.value) return '计算参数';
  if (isGenerator.value) return '生成选项';
  if (isReference.value) return '查询条件';
  if (props.activeTool?.kind === 'image') return '选择文件';
  if (props.activeTool?.id === 'text-diff') return '对比内容';
  if (props.activeTool?.id === 'calendar') return '日期';
  if (props.activeTool?.id === 'regex') return '待测试文本';
  if (props.activeTool?.id === 'qr') return '二维码内容';
  return '输入';
});
const actionLabel = computed(() => {
  if (busy.value) return '处理中…';
  if (isCalculator.value) return '计算';
  if (isGenerator.value) return '生成';
  if (isReference.value) return '查询';
  if (props.activeTool?.id === 'qr') return '生成二维码';
  if (props.activeTool?.id === 'text-diff') return '比较文本';
  if (props.activeTool?.id === 'regex') return '测试匹配';
  if (props.activeTool?.id === 'calendar') return '查看日期';
  if (props.activeTool?.kind === 'image') return '处理图片';
  if (props.activeTool?.id === 'json-schema') return '生成';
  if (props.activeTool?.id === 'json-to-typescript') return '生成类型';
  if (props.activeTool?.id === 'jsonpath') return '查询';
  if (props.activeTool?.kind === 'converter') return '转换';
  if (props.activeTool?.kind === 'markdown') return '预览';
  return '处理';
});
const outputLabel = computed(() => {
  if (isCalculator.value) return '估算结果';
  if (isReference.value) return '查询结果';
  if (isGenerator.value) return '生成结果';
  if (props.activeTool?.id === 'qr') return '二维码';
  if (props.activeTool?.id === 'text-diff') return '差异结果';
  if (props.activeTool?.id === 'calendar') return '日期信息';
  if (props.activeTool?.id === 'hash') return '摘要';
  return '处理结果';
});
const colorPreview = computed(() => {
  const value = input.value.trim();
  return value && CSS.supports('color', value) ? value : '';
});

watch(
  () => route.params.toolId,
  () => {
    releaseSelectedPreview();
    releaseResultPreview();
    input.value = '';
    output.value = '';
    error.value = '';
    notice.value = '';
    const toolId = typeof route.params.toolId === 'string' ? route.params.toolId : '';
    options.value = getDefaultToolOptions(toolId);
    selectedFile.value = undefined;
    resultMeta.value = undefined;
    if (fileInput.value) fileInput.value.value = '';
  },
);

async function runTool() {
  error.value = '';
  notice.value = '';
  releaseResultPreview();
  resultMeta.value = undefined;
  busy.value = true;
  try {
    const result = await convertToolInput(
      props.activeTool,
      input.value,
      options.value,
      selectedFile.value,
    );
    if (props.activeTool?.kind === 'image' && result.blob?.type.startsWith('image/')) {
      ownedResultPreview.value = URL.createObjectURL(result.blob);
      result.imageUrl = ownedResultPreview.value;
    }
    output.value = result.output;
    resultMeta.value = result;
    if (result.message) notice.value = result.message;
  } catch (caught) {
    output.value = '';
    error.value = caught instanceof Error ? caught.message : '处理失败，请检查输入内容。';
  } finally {
    busy.value = false;
  }
}

async function copyOutput() {
  try {
    await navigator.clipboard.writeText(output.value);
    notice.value = '已复制到剪贴板';
  } catch {
    error.value = '无法访问剪贴板，请检查浏览器权限。';
  }
}

function downloadOutput() {
  const blob =
    resultMeta.value?.blob ?? new Blob([output.value], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = resultMeta.value?.filename ?? `${props.activeTool?.id ?? 'output'}.txt`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function clearAll() {
  releaseSelectedPreview();
  releaseResultPreview();
  input.value = '';
  output.value = '';
  error.value = '';
  notice.value = '';
  selectedFile.value = undefined;
  resultMeta.value = undefined;
  options.value = getDefaultToolOptions(props.activeTool?.id ?? '');
  if (fileInput.value) fileInput.value.value = '';
}

function onFileChange(event: Event) {
  const target = event.target as HTMLInputElement;
  releaseSelectedPreview();
  releaseResultPreview();
  error.value = '';
  notice.value = '';
  output.value = '';
  resultMeta.value = undefined;
  selectedFile.value = target.files?.[0];
  if (selectedFile.value?.type.startsWith('image/')) {
    selectedFilePreview.value = URL.createObjectURL(selectedFile.value);
  }
}

function releaseSelectedPreview() {
  if (selectedFilePreview.value) URL.revokeObjectURL(selectedFilePreview.value);
  selectedFilePreview.value = '';
}

function releaseResultPreview() {
  if (ownedResultPreview.value) URL.revokeObjectURL(ownedResultPreview.value);
  ownedResultPreview.value = '';
}

onUnmounted(() => {
  releaseSelectedPreview();
  releaseResultPreview();
});

const inputPlaceholder = computed(() => {
  switch (props.activeTool?.kind) {
    case 'json':
      return '{\n  "hello": "world",\n  "count": 3\n}';
    case 'regex':
      return '把要匹配的文本放在这里…';
    case 'calculator':
      return '填写下方参数后计算。';
    default:
      return '在此输入或粘贴内容…';
  }
});
</script>

<template>
  <div v-if="!activeTool" class="not-found">
    <h1>找不到这个工具</h1>
    <RouterLink to="/">回到工具目录</RouterLink>
  </div>
  <div v-else class="tool-page">
    <div class="tool-breadcrumb">
      <RouterLink to="/"><ArrowLeft :size="15" /> 全部工具</RouterLink>
      <span>/</span>
      <span>{{ activeTool.category }}</span>
    </div>
    <header class="tool-heading">
      <div class="tool-heading-icon"><component :is="activeTool.icon" :size="22" /></div>
      <div>
        <h1>{{ title }}</h1>
        <p>{{ activeTool.description }}</p>
      </div>
      <div class="tool-local"><ShieldCheck :size="14" /> 本地运行</div>
    </header>

    <JsonFieldPicker v-if="activeTool.id === 'json-field-picker'" />
    <ImageEditor v-else-if="activeTool.id === 'image-editor'" />
    <div v-else class="tool-workspace" :class="[`kind-${activeTool.kind}`, `tool-${activeTool.id}`]">
      <section class="editor-panel">
        <div class="panel-topline">
          <span id="input-panel-label">
            {{ inputPanelLabel }}
          </span>
          <button class="text-action" type="button" @click="clearAll"><RotateCcw :size="14" /> 清空</button>
        </div>

        <div v-if="controls.length" class="control-row">
          <label v-for="control in controls" :key="control.key" class="control-field">
            <span>{{ control.label }}</span>
            <select
              v-if="control.options"
              v-model="options[control.key]"
              :aria-label="control.label"
            >
              <option
                v-for="option in control.options"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </option>
            </select>
            <input
              v-else
              v-model="options[control.key]"
              :type="control.type ?? 'text'"
              :placeholder="control.placeholder"
              :aria-label="control.label"
            />
          </label>
        </div>

        <p v-if="isGenerator" class="panel-hint">
          在本地按设置生成结果，不会上传或保存输入。
        </p>
        <p v-if="isReference && !controls.length" class="panel-hint">
          常用公共 DNS 地址速查，无需输入查询条件。
        </p>

        <div v-if="isCalculator" class="field-grid">
          <label
            v-for="field in calculatorFields"
            :key="field.key"
            class="form-field"
            :for="`field-${field.key}`"
          >
            <span>{{ field.label }}</span>
            <input
              :id="`field-${field.key}`"
              v-model="options[field.key]"
              type="number"
              :min="field.min ?? 0"
              :max="field.max"
              :step="field.step ?? 'any'"
              :placeholder="field.placeholder ?? '0'"
            />
          </label>
        </div>
        <template v-else-if="activeTool.kind === 'image'">
          <label class="file-drop">
            <input
              ref="fileInput"
              type="file"
              :accept="activeTool.id === 'lottie-viewer' ? 'application/json,.json' : 'image/*'"
              @change="onFileChange"
            />
            <span class="file-drop-title">{{ selectedFile?.name ?? '选择本地文件' }}</span>
            <span>文件只在当前浏览器中读取</span>
          </label>
          <div v-if="selectedFilePreview" class="selected-image-preview">
            <img :src="selectedFilePreview" alt="已选择图片预览" />
            <div>
              <strong>{{ selectedFile?.name }}</strong>
              <span>原图预览 · {{ selectedFile ? (selectedFile.size / 1024).toFixed(1) : '0' }} KB</span>
            </div>
          </div>
          <textarea
            v-if="activeTool.id === 'image-base64' || activeTool.id === 'lottie-viewer'"
            id="tool-input"
            v-model="input"
            class="code-input secondary-editor"
            aria-labelledby="input-panel-label"
            spellcheck="false"
            :placeholder="activeTool.id === 'lottie-viewer' ? '或粘贴 Lottie JSON…' : inputPlaceholder"
          ></textarea>
        </template>
        <template v-else-if="isGenerator || isReference"></template>
        <template v-else-if="activeTool.id === 'calendar'">
          <label class="date-input-wrap" for="tool-input">
            <span>选择公历日期</span>
            <input id="tool-input" v-model="input" type="date" />
          </label>
        </template>
        <template v-else-if="activeTool.id === 'json-format' || activeTool.id === 'json-to-yaml'">
          <textarea
            id="tool-input"
            v-model="input"
            class="code-input"
            aria-labelledby="input-panel-label"
            spellcheck="false"
            autocapitalize="off"
            autocomplete="off"
            :placeholder="inputPlaceholder"
          ></textarea>
        </template>
        <template v-else-if="activeTool.id === 'text-diff'">
          <div class="diff-input-grid">
            <label>
              <span>原始文本</span>
              <textarea id="tool-input" v-model="input" class="code-input" spellcheck="false" placeholder="粘贴原始文本…"></textarea>
            </label>
            <label>
              <span>对比文本</span>
              <textarea v-model="options.compareText" class="code-input" spellcheck="false" placeholder="粘贴要比较的文本…"></textarea>
            </label>
          </div>
        </template>
        <template v-else>
          <textarea
            id="tool-input"
            v-model="input"
            class="code-input"
            aria-labelledby="input-panel-label"
            spellcheck="false"
            :placeholder="inputPlaceholder"
          ></textarea>
        </template>
        <div v-if="!isGenerator && !isReference" class="editor-footnote">
          <span v-if="input.length">{{ input.length.toLocaleString() }} 个字符</span>
          <span v-else>支持直接粘贴内容</span>
          <span>浏览器本地处理</span>
        </div>
      </section>

      <div class="workspace-actions">
        <button class="run-button" type="button" :disabled="busy" @click="runTool">
          <span class="run-button-content">{{ actionLabel }} <span>↗</span></span>
        </button>
        <p v-if="error" class="error-message" role="alert">{{ error }}</p>
        <p v-if="notice" class="success-message" role="status"><Check :size="14" /> {{ notice }}</p>
      </div>

      <section class="output-panel">
        <div class="panel-topline">
          <span id="output-panel-label">{{ outputLabel }}</span>
          <div class="output-actions">
            <button v-if="output" class="text-action" type="button" @click="copyOutput"><Copy :size="14" /> 复制</button>
            <button
              v-if="output || resultMeta?.blob"
              class="text-action"
              type="button"
              @click="downloadOutput"
            >
              <Download :size="14" /> 下载
            </button>
          </div>
        </div>
        <LottiePreview
          v-if="activeTool.id === 'lottie-viewer' && output"
          :json="output"
        />
        <div
          v-else-if="resultMeta?.imageUrl"
          class="generated-image"
          :class="{ 'image-preview-result': activeTool.kind === 'image' }"
        >
          <img :src="resultMeta.imageUrl" :alt="activeTool.kind === 'image' ? '处理后的图片预览' : '生成的二维码'" />
          <p>{{ activeTool.kind === 'image' ? '处理后的图片预览，可下载保存。' : '扫描二维码即可读取输入内容。' }}</p>
        </div>
        <JsonTreeView
          v-else-if="activeTool.id === 'json-format' && options.mode === 'tree' && output"
          :json="output"
        />
        <div v-else-if="activeTool.kind === 'markdown' && output" class="markdown-output" role="region" aria-labelledby="output-panel-label" v-html="output"></div>
        <div v-else-if="isReference" class="reference-results" role="region" aria-labelledby="output-panel-label">{{ output || '查询结果会显示在这里。' }}</div>
        <CodeHighlight v-else-if="isJsonOutput && output" :code="output" :label="outputLabel" />
        <div v-else-if="activeTool.kind === 'color' && colorPreview" class="color-result">
          <span class="color-swatch" :style="{ backgroundColor: colorPreview }"></span>
          <textarea
            id="tool-output"
            :value="output"
            class="code-output color-output"
            aria-labelledby="output-panel-label"
            readonly
            spellcheck="false"
            :placeholder="error || '颜色格式结果会显示在这里…'"
          ></textarea>
        </div>
        <textarea
          v-else
          id="tool-output"
          :value="output"
          class="code-output"
          aria-labelledby="output-panel-label"
          readonly
          spellcheck="false"
          :placeholder="error || '处理结果会显示在这里…'"
        ></textarea>
        <div class="editor-footnote">
          <span v-if="output">{{ output.length.toLocaleString() }} 个字符</span>
          <span v-else>等待处理</span>
          <span v-if="resultMeta?.details">{{ resultMeta.details }}</span>
        </div>
      </section>
    </div>

    <aside v-if="activeTool.kind === 'calculator'" class="calculator-disclaimer">
      <strong>结果仅供估算。</strong>
      <span>利率、政策和法律规则可能变化，请核对适用地区、计算口径与最新官方信息。</span>
    </aside>
  </div>
</template>
