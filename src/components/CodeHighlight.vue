<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  code: string;
  label: string;
}>();

const tokens = computed(() => {
  const result: Array<{ value: string; className: string }> = [];
  const pattern = /"(?:\\.|[^"\\])*"(?=\s*:)|"(?:\\.|[^"\\])*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|\b(?:true|false|null)\b|[{}\[\],:]/g;
  let cursor = 0;

  for (const match of props.code.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > cursor) result.push({ value: props.code.slice(cursor, index), className: '' });

    const value = match[0];
    let className = 'json-punctuation';
    if (value.startsWith('"')) {
      className = /^\s*:/.test(props.code.slice(index + value.length)) ? 'json-key' : 'json-string';
    } else if (/^-?\d/.test(value)) {
      className = 'json-number';
    } else if (value === 'null') {
      className = 'json-null';
    } else if (value === 'true' || value === 'false') {
      className = 'json-boolean';
    }

    result.push({ value, className });
    cursor = index + value.length;
  }

  if (cursor < props.code.length) {
    result.push({ value: props.code.slice(cursor), className: '' });
  }
  return result;
});
</script>

<template>
  <pre class="code-highlight" role="region" :aria-label="label"><code><span
    v-for="(token, index) in tokens"
    :key="index"
    :class="token.className"
  >{{ token.value }}</span></code></pre>
</template>
