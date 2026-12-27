<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, shallowRef, watch } from 'vue';
import { Download, RotateCcw, Upload } from 'lucide-vue-next';
import Cropper from 'cropperjs';
import 'cropperjs/dist/cropper.css';

type ExportFormat = 'image/png' | 'image/jpeg' | 'image/webp';

const fileInput = ref<HTMLInputElement>();
const previewCanvas = ref<HTMLCanvasElement>();
const cropperImage = ref<HTMLImageElement>();
const sourceFile = shallowRef<File>();
const sourceBitmap = shallowRef<ImageBitmap>();
const sourceUrl = ref('');
const cropSelection = shallowRef({ x: 0, y: 0, width: 0, height: 0 });
const error = ref('');
const notice = ref('');
const busy = ref(false);
const aspectRatio = ref('original');
const previewMode = ref<'crop' | 'result'>('crop');
const rotation = ref(0);
const flipHorizontal = ref(false);
const flipVertical = ref(false);
const brightness = ref(100);
const contrast = ref(100);
const saturation = ref(100);
const grayscale = ref(false);
const sepia = ref(false);
const blur = ref(0);
const outputWidth = ref(0);
const outputHeight = ref(0);
const lockAspectRatio = ref(true);
const sizeWasEdited = ref(false);
const exportFormat = ref<ExportFormat>('image/png');
const quality = ref(0.92);

let cropper: Cropper | undefined;
let sourceObjectUrl: string | undefined;

const rotatedCropSize = computed(() => {
  const crop = getCropRect();
  return rotation.value % 180 === 0
    ? { width: crop.width, height: crop.height }
    : { width: crop.height, height: crop.width };
});

const dimensionsLabel = computed(() => {
  if (!sourceBitmap.value) return '';
  return `${sourceBitmap.value.width} × ${sourceBitmap.value.height} px`;
});

function getCropRect() {
  return cropSelection.value;
}

function getCropperAspectRatio() {
  if (aspectRatio.value === 'original') return Number.NaN;
  const [ratioWidth, ratioHeight] = aspectRatio.value.split(':').map(Number);
  const ratio = ratioWidth / ratioHeight;
  return rotation.value % 180 === 0 ? ratio : 1 / ratio;
}

function onCrop(event: Cropper.CropEvent<HTMLImageElement>) {
  const { x, y, width, height } = event.detail;
  cropSelection.value = { x, y, width, height };
  if (!sizeWasEdited.value) setDefaultDimensions();
  else if (lockAspectRatio.value) syncHeightFromWidth();
  renderPreview();
}

function destroyCropper() {
  cropper?.destroy();
  cropper = undefined;
}

function createCropper() {
  if (!cropperImage.value) return;
  destroyCropper();
  cropper = new Cropper(cropperImage.value, {
    aspectRatio: getCropperAspectRatio(),
    autoCropArea: 1,
    background: false,
    checkOrientation: true,
    crop: onCrop,
    cropBoxMovable: true,
    cropBoxResizable: true,
    dragMode: 'crop',
    movable: false,
    responsive: true,
    rotatable: false,
    scalable: false,
    viewMode: 1,
    zoomOnTouch: false,
    zoomOnWheel: false,
    zoomable: false,
  });
}

function setDefaultDimensions() {
  const crop = getCropRect();
  if (!crop.width || !crop.height) return;
  const rotated = rotation.value % 180 === 0
    ? { width: crop.width, height: crop.height }
    : { width: crop.height, height: crop.width };
  outputWidth.value = Math.max(1, Math.round(rotated.width));
  outputHeight.value = Math.max(1, Math.round(rotated.height));
}

function syncHeightFromWidth(width = outputWidth.value) {
  const ratio = rotatedCropSize.value.width / rotatedCropSize.value.height;
  if (Number.isFinite(width) && width > 0 && ratio > 0) {
    outputHeight.value = Math.max(1, Math.round(width / ratio));
  }
}

function syncWidthFromHeight(height = outputHeight.value) {
  const ratio = rotatedCropSize.value.width / rotatedCropSize.value.height;
  if (Number.isFinite(height) && height > 0 && ratio > 0) {
    outputWidth.value = Math.max(1, Math.round(height * ratio));
  }
}

function onWidthInput(event: Event) {
  previewMode.value = 'result';
  sizeWasEdited.value = true;
  if (lockAspectRatio.value) {
    syncHeightFromWidth(Number((event.target as HTMLInputElement).value));
  }
}

function onHeightInput(event: Event) {
  previewMode.value = 'result';
  sizeWasEdited.value = true;
  if (lockAspectRatio.value) {
    syncWidthFromHeight(Number((event.target as HTMLInputElement).value));
  }
}

function updateAspectLockedSize() {
  if (lockAspectRatio.value) syncHeightFromWidth();
}

function drawImage(canvas: HTMLCanvasElement, width: number, height: number) {
  const bitmap = sourceBitmap.value;
  if (!bitmap) throw new Error('请先选择图片。');
  if (width < 1 || height < 1 || width * height > 40000000) {
    throw new Error('导出尺寸需大于 0，且总像素不能超过 4000 万。');
  }

  const context = canvas.getContext('2d');
  if (!context) throw new Error('当前浏览器无法创建图片画布。');
  canvas.width = width;
  canvas.height = height;

  if (exportFormat.value === 'image/jpeg') {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
  }

  const crop = getCropRect();
  const rotated = rotation.value % 180 === 0
    ? { width: crop.width, height: crop.height }
    : { width: crop.height, height: crop.width };
  context.filter = [
    `brightness(${brightness.value}%)`,
    `contrast(${contrast.value}%)`,
    `saturate(${saturation.value}%)`,
    `grayscale(${grayscale.value ? 100 : 0}%)`,
    `sepia(${sepia.value ? 100 : 0}%)`,
    `blur(${blur.value}px)`,
  ].join(' ');
  context.translate(width / 2, height / 2);
  context.scale(width / rotated.width, height / rotated.height);
  context.rotate(rotation.value * Math.PI / 180);
  context.scale(flipHorizontal.value ? -1 : 1, flipVertical.value ? -1 : 1);
  context.drawImage(
    bitmap,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    -crop.width / 2,
    -crop.height / 2,
    crop.width,
    crop.height,
  );
  context.filter = 'none';
}

function renderPreview() {
  if (!sourceBitmap.value || !previewCanvas.value) return;
  if (!Number.isInteger(outputWidth.value) || !Number.isInteger(outputHeight.value)
    || outputWidth.value < 1 || outputHeight.value < 1
    || outputWidth.value * outputHeight.value > 40000000) return;

  const scale = Math.min(1, 1200 / Math.max(outputWidth.value, outputHeight.value));
  try {
    drawImage(
      previewCanvas.value,
      Math.max(1, Math.round(outputWidth.value * scale)),
      Math.max(1, Math.round(outputHeight.value * scale)),
    );
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : '无法预览图片。';
  }
}

function resetEdits() {
  aspectRatio.value = 'original';
  rotation.value = 0;
  flipHorizontal.value = false;
  flipVertical.value = false;
  brightness.value = 100;
  contrast.value = 100;
  saturation.value = 100;
  grayscale.value = false;
  sepia.value = false;
  blur.value = 0;
  lockAspectRatio.value = true;
  sizeWasEdited.value = false;
  exportFormat.value = 'image/png';
  quality.value = 0.92;
  previewMode.value = 'result';
  const bitmap = sourceBitmap.value;
  if (bitmap) cropSelection.value = { x: 0, y: 0, width: bitmap.width, height: bitmap.height };
  setDefaultDimensions();
  cropper?.setAspectRatio(Number.NaN).reset();
  notice.value = '';
  error.value = '';
}

async function loadFile(file?: File) {
  if (!file) return;
  error.value = '';
  notice.value = '';
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    error.value = '请选择 JPEG、PNG 或 WebP 图片。';
    return;
  }

  busy.value = true;
  try {
    const bitmap = await createImageBitmap(file);
    if (bitmap.width * bitmap.height > 40000000) {
      bitmap.close();
      throw new Error('图片超过 4000 万像素，当前设备不处理以避免内存占用过高。');
    }
    destroyCropper();
    if (sourceObjectUrl) URL.revokeObjectURL(sourceObjectUrl);
    sourceObjectUrl = URL.createObjectURL(file);
    sourceUrl.value = sourceObjectUrl;
    sourceBitmap.value?.close();
    sourceBitmap.value = bitmap;
    sourceFile.value = file;
    cropSelection.value = { x: 0, y: 0, width: bitmap.width, height: bitmap.height };
    resetEdits();
    await nextTick();
    createCropper();
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    renderPreview();
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : '图片读取失败。';
  } finally {
    busy.value = false;
  }
}

function onFileChange(event: Event) {
  const target = event.target as HTMLInputElement;
  void loadFile(target.files?.[0]);
  target.value = '';
}

function onDrop(event: DragEvent) {
  void loadFile(event.dataTransfer?.files[0]);
}

function rotateBy(degrees: number) {
  rotation.value = (rotation.value + degrees + 360) % 360;
}

function resetEditor() {
  if (!sourceBitmap.value) return;
  resetEdits();
}

function getValidatedOutputSize() {
  if (!Number.isInteger(outputWidth.value) || !Number.isInteger(outputHeight.value)
    || outputWidth.value < 1 || outputHeight.value < 1
    || outputWidth.value > 10000 || outputHeight.value > 10000
    || outputWidth.value * outputHeight.value > 40000000) {
    throw new Error('导出宽高需为 1–10000 的整数，且总像素不能超过 4000 万。');
  }
  return { width: outputWidth.value, height: outputHeight.value };
}

function createBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(new Error('图片编码失败，请尝试其他导出格式。')),
      exportFormat.value,
      quality.value,
    );
  });
}

async function exportImage() {
  if (!sourceBitmap.value || !sourceFile.value) return;
  error.value = '';
  notice.value = '';
  busy.value = true;
  try {
    const { width, height } = getValidatedOutputSize();
    const canvas = document.createElement('canvas');
    drawImage(canvas, width, height);
    const blob = await createBlob(canvas);
    const actualFormat = blob.type || 'image/png';
    const extension = actualFormat === 'image/jpeg' ? 'jpg' : actualFormat.slice('image/'.length);
    const baseName = sourceFile.value.name.replace(/\.[^.]+$/, '');
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${baseName}-edited.${extension}`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    notice.value = `${width} × ${height} px · ${extension.toUpperCase()} · ${(blob.size / 1024).toFixed(1)} KB`;
    if (actualFormat !== exportFormat.value) {
      notice.value = `浏览器不支持所选格式，已导出 ${extension.toUpperCase()}。${notice.value}`;
    }
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : '图片导出失败。';
  } finally {
    busy.value = false;
  }
}

watch(
  [aspectRatio, rotation],
  ([nextAspectRatio, nextRotation], [previousAspectRatio, previousRotation]) => {
    if (!sourceBitmap.value) return;
    cropper?.setAspectRatio(getCropperAspectRatio());
    if (nextRotation !== previousRotation) previewMode.value = 'result';
    else if (nextAspectRatio !== previousAspectRatio) previewMode.value = 'crop';
  },
);

watch(
  [flipHorizontal, flipVertical, brightness, contrast, saturation, grayscale, sepia, blur],
  () => {
    if (sourceBitmap.value) previewMode.value = 'result';
  },
);

watch(
  [
    sourceBitmap,
    outputWidth,
    outputHeight,
    flipHorizontal,
    flipVertical,
    brightness,
    contrast,
    saturation,
    grayscale,
    sepia,
    blur,
  ],
  renderPreview,
);

onUnmounted(() => {
  destroyCropper();
  if (sourceObjectUrl) URL.revokeObjectURL(sourceObjectUrl);
  sourceBitmap.value?.close();
});
</script>

<template>
  <div class="image-editor">
    <input
      ref="fileInput"
      class="image-editor-file"
      type="file"
      accept="image/jpeg,image/png,image/webp"
      @change="onFileChange"
    />

    <header class="image-editor-toolbar">
      <div class="image-editor-file-meta">
        <strong>{{ sourceFile?.name ?? '尚未选择图片' }}</strong>
        <span>{{ sourceFile ? `${dimensionsLabel} · ${(sourceFile.size / 1024).toFixed(1)} KB` : '支持 JPEG、PNG、WebP；文件只在本地处理。' }}</span>
      </div>
      <div class="image-editor-toolbar-actions">
        <button class="editor-button editor-button-secondary" type="button" @click="fileInput?.click()">
          <Upload :size="15" /> {{ sourceFile ? '更换图片' : '选择图片' }}
        </button>
        <button class="editor-button editor-button-secondary" type="button" :disabled="!sourceBitmap" @click="resetEditor">
          <RotateCcw :size="15" /> 重置
        </button>
      </div>
    </header>

    <div v-if="!sourceBitmap" class="image-editor-empty" @dragover.prevent @drop.prevent="onDrop">
      <div class="image-editor-empty-icon">IMG</div>
      <h2>从一张图片开始</h2>
      <p>拖放图片到这里，或选择本地文件。编辑过程不会上传图片。</p>
      <button class="editor-button editor-button-primary" type="button" @click="fileInput?.click()">
        <Upload :size="15" /> 选择图片
      </button>
    </div>

    <div v-else class="image-editor-layout">
      <section class="image-editor-preview-card">
        <div class="image-editor-section-heading">
          <div>
            <strong>实时预览</strong>
            <span>{{ previewMode === 'crop' ? '拖动选区并调整边缘，精确选择裁剪位置' : '裁剪与调整会即时显示' }}</span>
          </div>
          <div class="image-editor-preview-heading-actions">
            <div class="image-preview-tabs" role="tablist" aria-label="预览模式">
              <button
                type="button"
                role="tab"
                :aria-selected="previewMode === 'crop'"
                :class="{ active: previewMode === 'crop' }"
                @click="previewMode = 'crop'"
              >裁剪选区</button>
              <button
                type="button"
                role="tab"
                :aria-selected="previewMode === 'result'"
                :class="{ active: previewMode === 'result' }"
                @click="previewMode = 'result'"
              >效果预览</button>
            </div>
            <span class="preview-dimensions">{{ outputWidth }} × {{ outputHeight }}</span>
          </div>
        </div>
        <div class="image-editor-stage">
          <div
            class="image-editor-crop-stage"
            :class="{ 'image-preview-hidden': previewMode !== 'crop' }"
            role="group"
            aria-label="裁剪图片区域；拖动裁剪框移动，拖动边缘调整大小"
          >
            <img ref="cropperImage" :src="sourceUrl" alt="" />
          </div>
          <canvas
            ref="previewCanvas"
            :class="{ 'image-preview-hidden': previewMode !== 'result' }"
            aria-label="图片编辑效果预览"
          ></canvas>
        </div>
        <div class="image-editor-preview-footer">
          <span>{{ previewMode === 'crop' ? '拖动裁剪框移动 · 拖动边角调整大小' : `原图 ${dimensionsLabel}` }}</span>
          <span>输出 {{ outputWidth }} × {{ outputHeight }} px</span>
        </div>
      </section>

      <aside class="image-editor-controls">
        <section class="editor-card">
          <div class="editor-card-heading">
            <strong>裁剪与尺寸</strong>
            <span>可自由移动与缩放裁剪框</span>
          </div>
          <label class="editor-field">
            <span>宽高比例</span>
            <select v-model="aspectRatio">
              <option value="original">原图比例</option>
              <option value="1:1">1:1 方形</option>
              <option value="4:3">4:3 横向</option>
              <option value="16:9">16:9 横向</option>
              <option value="3:2">3:2 横向</option>
              <option value="9:16">9:16 竖向</option>
            </select>
          </label>
          <div class="editor-dimensions">
            <label class="editor-field">
              <span>宽度 (px)</span>
              <input v-model.number="outputWidth" type="number" min="1" max="10000" @input="onWidthInput" />
            </label>
            <label class="editor-field">
              <span>高度 (px)</span>
              <input v-model.number="outputHeight" type="number" min="1" max="10000" @input="onHeightInput" />
            </label>
          </div>
          <label class="editor-check">
            <input v-model="lockAspectRatio" type="checkbox" @change="updateAspectLockedSize" />
            <span>锁定宽高比例</span>
          </label>
        </section>

        <section class="editor-card">
          <div class="editor-card-heading">
            <strong>旋转与翻转</strong>
            <span>以 90° 为单位旋转</span>
          </div>
          <div class="editor-transform-grid">
            <button class="editor-button editor-button-secondary" type="button" @click="rotateBy(-90)">↶ 左转 90°</button>
            <button class="editor-button editor-button-secondary" type="button" @click="rotateBy(90)">↷ 右转 90°</button>
            <button class="editor-button editor-button-secondary" :class="{ active: flipHorizontal }" type="button" @click="flipHorizontal = !flipHorizontal">↔ 水平翻转</button>
            <button class="editor-button editor-button-secondary" :class="{ active: flipVertical }" type="button" @click="flipVertical = !flipVertical">↕ 垂直翻转</button>
          </div>
        </section>

        <section class="editor-card">
          <div class="editor-card-heading">
            <strong>色彩调整</strong>
            <span>滑块可实时预览</span>
          </div>
          <label class="editor-range-field">
            <span>亮度 <output>{{ brightness }}%</output></span>
            <input v-model.number="brightness" type="range" min="0" max="200" />
          </label>
          <label class="editor-range-field">
            <span>对比度 <output>{{ contrast }}%</output></span>
            <input v-model.number="contrast" type="range" min="0" max="200" />
          </label>
          <label class="editor-range-field">
            <span>饱和度 <output>{{ saturation }}%</output></span>
            <input v-model.number="saturation" type="range" min="0" max="200" />
          </label>
          <label class="editor-range-field">
            <span>模糊 <output>{{ blur }} px</output></span>
            <input v-model.number="blur" type="range" min="0" max="10" step="0.5" />
          </label>
          <div class="editor-check-row">
            <label class="editor-check"><input v-model="grayscale" type="checkbox" /><span>黑白</span></label>
            <label class="editor-check"><input v-model="sepia" type="checkbox" /><span>复古色</span></label>
          </div>
        </section>

        <section class="editor-card editor-export-card">
          <div class="editor-card-heading">
            <strong>导出设置</strong>
            <span>按需选择格式与质量</span>
          </div>
          <label class="editor-field">
            <span>图片格式</span>
            <select v-model="exportFormat">
              <option value="image/png">PNG · 无损</option>
              <option value="image/jpeg">JPEG · 照片</option>
              <option value="image/webp">WebP · 体积更小</option>
            </select>
          </label>
          <label v-if="exportFormat !== 'image/png'" class="editor-range-field">
            <span>导出质量 <output>{{ Math.round(quality * 100) }}%</output></span>
            <input v-model.number="quality" type="range" min="0.1" max="1" step="0.01" />
          </label>
          <button class="editor-button editor-button-primary export-button" type="button" :disabled="busy" @click="exportImage">
            <Download :size="16" /> {{ busy ? '处理中…' : '导出图片' }}
          </button>
          <p v-if="error" class="editor-message editor-error" role="alert">{{ error }}</p>
          <p v-if="notice" class="editor-message editor-notice" role="status">{{ notice }}</p>
        </section>
      </aside>
    </div>
    <p v-if="!sourceBitmap && error" class="editor-message editor-error empty-editor-error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.image-editor {
  display: grid;
  gap: 14px;
}

.image-editor-file {
  display: none;
}

.image-editor-toolbar {
  min-height: 68px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 16px;
  border: 1px solid var(--line);
  border-radius: 9px;
  background: var(--surface);
}

.image-editor-file-meta {
  min-width: 0;
  display: grid;
  gap: 4px;
}

.image-editor-file-meta strong,
.image-editor-file-meta span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.image-editor-file-meta strong {
  color: var(--ink);
  font-size: 0.9rem;
}

.image-editor-file-meta span {
  color: var(--muted);
  font-size: var(--small);
}

.image-editor-toolbar-actions {
  display: flex;
  flex: none;
  gap: 8px;
}

.image-editor-empty {
  min-height: 400px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 30px;
  border: 1px dashed #b5c3d3;
  border-radius: 10px;
  background: var(--surface);
  text-align: center;
}

.image-editor-empty-icon {
  width: 58px;
  height: 48px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  background: #edf1ff;
  color: var(--blue);
  font-size: 0.8rem;
  font-weight: 800;
  letter-spacing: 0.08em;
}

.image-editor-empty h2 {
  margin: 3px 0 0;
  font-size: 1.15rem;
}

.image-editor-empty p {
  max-width: 44ch;
  margin: 0 0 5px;
  color: var(--muted);
  font-size: var(--small);
  line-height: 1.6;
}

.image-editor-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(330px, 0.8fr);
  align-items: start;
  gap: 14px;
}

.image-editor-preview-card,
.editor-card {
  min-width: 0;
  border: 1px solid var(--line);
  border-radius: 9px;
  background: var(--surface);
}

.image-editor-preview-card {
  position: sticky;
  top: 16px;
  overflow: hidden;
}

.image-editor-section-heading {
  min-height: 61px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 16px;
  border-bottom: 1px solid #e8edf2;
}

.image-editor-section-heading > div {
  display: grid;
  gap: 3px;
}

.image-editor-preview-heading-actions {
  display: flex !important;
  align-items: center;
  gap: 12px;
}

.image-preview-tabs {
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  border: 1px solid var(--line);
  border-radius: 7px;
  background: #f5f7fa;
}

.image-preview-tabs button {
  min-height: 27px;
  padding: 0 8px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: #64758a;
  font: inherit;
  font-size: 0.7rem;
  white-space: nowrap;
  cursor: pointer;
}

.image-preview-tabs button.active {
  background: #fff;
  color: var(--blue);
  box-shadow: 0 1px 3px rgba(28, 42, 58, 0.12);
}

.image-editor-section-heading strong {
  font-size: 0.9rem;
}

.image-editor-section-heading span {
  color: var(--muted);
  font-size: 0.75rem;
}

.preview-dimensions {
  flex: none;
  color: var(--ink) !important;
  font-family: var(--mono);
}

.image-editor-stage {
  position: relative;
  height: min(68vh, 760px);
  min-height: 460px;
  overflow: hidden;
  background-color: #f7f9fc;
  background-image:
    linear-gradient(45deg, #e8edf3 25%, transparent 25%),
    linear-gradient(-45deg, #e8edf3 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #e8edf3 75%),
    linear-gradient(-45deg, transparent 75%, #e8edf3 75%);
  background-size: 18px 18px;
  background-position: 0 0, 0 9px, 9px -9px, -9px 0;
}

.image-editor-crop-stage {
  position: absolute;
  inset: 20px;
}

.image-editor-crop-stage > img {
  display: block;
  max-width: 100%;
  max-height: 100%;
}

.image-editor-crop-stage :deep(.cropper-container) {
  width: 100% !important;
  height: 100% !important;
}

.image-preview-hidden {
  visibility: hidden;
  pointer-events: none;
}

.image-editor-stage canvas {
  position: absolute;
  inset: 20px;
  width: auto;
  height: auto;
  margin: auto;
  display: block;
  max-width: calc(100% - 40px);
  max-height: calc(100% - 40px);
  object-fit: contain;
  box-shadow: 0 5px 24px rgba(22, 38, 58, 0.18);
}

.image-editor-preview-footer {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 15px;
  border-top: 1px solid #e8edf2;
  color: var(--muted);
  font-size: 0.75rem;
}

.image-editor-controls {
  display: grid;
  gap: 10px;
}

.editor-card {
  display: grid;
  gap: 13px;
  padding: 15px;
}

.editor-card-heading {
  display: grid;
  gap: 3px;
  padding-bottom: 1px;
}

.editor-card-heading strong {
  font-size: 0.88rem;
}

.editor-card-heading span {
  color: var(--muted);
  font-size: 0.73rem;
}

.editor-field {
  min-width: 0;
  display: grid;
  gap: 6px;
  color: #53677d;
  font-size: 0.75rem;
}

.editor-field input,
.editor-field select {
  width: 100%;
  min-width: 0;
  min-height: 36px;
  padding: 0 9px;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: #fbfcfe;
  color: var(--ink);
  font-size: 0.8rem;
}

.editor-dimensions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
}

.editor-range-field {
  display: grid;
  gap: 7px;
  color: #53677d;
  font-size: 0.75rem;
}

.editor-range-field > span {
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

.editor-range-field output {
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

.editor-range-field input[type='range'] {
  width: 100%;
  height: 18px;
  margin: 0;
  accent-color: var(--blue);
}

.editor-check,
.editor-check-row {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #53677d;
  font-size: 0.75rem;
}

.editor-check input {
  width: 15px;
  height: 15px;
  margin: 0;
  accent-color: var(--blue);
}

.editor-check-row {
  gap: 20px;
}

.editor-transform-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}

.editor-button {
  min-height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 0 10px;
  border: 1px solid transparent;
  border-radius: 6px;
  font-size: 0.75rem;
  font-weight: 650;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 140ms ease-out, border-color 140ms ease-out, color 140ms ease-out;
}

.editor-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.editor-button-secondary {
  border-color: var(--line);
  background: #fff;
  color: #4d6278;
}

.editor-button-secondary:hover:not(:disabled),
.editor-button-secondary.active {
  border-color: #b7c5ff;
  background: #f1f3ff;
  color: var(--blue);
}

.editor-button-primary {
  background: var(--blue);
  color: #fff;
}

.editor-button-primary:hover:not(:disabled) {
  background: var(--blue-dark);
}

.export-button {
  justify-self: start;
  min-height: 38px;
  padding: 0 15px;
}

.editor-message {
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.editor-error { color: var(--red); }
.editor-notice { color: var(--green); }
.empty-editor-error { text-align: center; }

@media (max-width: 980px) {
  .image-editor-layout {
    grid-template-columns: minmax(0, 1fr) minmax(290px, 0.75fr);
  }
}

@media (max-width: 760px) {
  .image-editor-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .image-editor-toolbar-actions {
    width: 100%;
  }

  .image-editor-layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .image-editor-preview-card {
    position: static;
  }

  .image-editor-stage {
    height: 55vh;
    min-height: 280px;
  }

  .image-editor-crop-stage {
    inset: 12px;
  }

  .image-editor-stage canvas {
    inset: 12px;
    max-width: calc(100% - 24px);
    max-height: calc(100% - 24px);
  }

  .image-editor-preview-heading-actions {
    gap: 6px;
  }

  .image-preview-tabs button {
    padding: 0 6px;
    font-size: 0.65rem;
  }

  .image-editor-preview-footer {
    flex-wrap: wrap;
  }
}
</style>
