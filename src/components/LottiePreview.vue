<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { AnimationItem } from 'lottie-web';

const props = defineProps<{ json: string }>();
const host = ref<HTMLDivElement>();
const error = ref('');
const playing = ref(false);
let animation: AnimationItem | undefined;
let generation = 0;

async function loadAnimation() {
  const currentGeneration = ++generation;
  animation?.destroy();
  animation = undefined;
  error.value = '';
  playing.value = false;
  try {
    const data = JSON.parse(props.json) as { assets?: Array<Record<string, unknown>> };
    if (data.assets?.some((asset) => typeof asset.p === 'string' || typeof asset.u === 'string')) {
      throw new Error('动画包含外部图片资源，预览已阻止加载以保护隐私。');
    }
    const module = await import('lottie-web/build/player/lottie_light.js');
    if (currentGeneration !== generation || !host.value) return;
    animation = module.default.loadAnimation({
      container: host.value,
      renderer: 'svg',
      loop: true,
      autoplay: true,
      animationData: data,
    });
    playing.value = true;
  } catch (caught) {
    if (currentGeneration === generation) {
      error.value = caught instanceof Error ? caught.message : '无法预览这个动画。';
    }
  }
}

function togglePlayback() {
  if (!animation) return;
  if (playing.value) animation.pause();
  else animation.play();
  playing.value = !playing.value;
}

watch(() => props.json, loadAnimation);
onMounted(loadAnimation);
onBeforeUnmount(() => {
  generation++;
  animation?.destroy();
});
</script>

<template>
  <section class="lottie-preview">
    <div v-if="error" class="lottie-error" role="alert">{{ error }}</div>
    <div v-else ref="host" class="lottie-stage" aria-label="Lottie 动画预览"></div>
    <button v-if="!error" class="text-action lottie-playback" type="button" @click="togglePlayback">
      {{ playing ? '暂停动画' : '播放动画' }}
    </button>
  </section>
</template>
