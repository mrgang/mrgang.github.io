<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ value: unknown; label: string }>();
const entries = computed(() => Object.entries(props.value as Record<string, unknown>));
const isArray = computed(() => Array.isArray(props.value));
const isObject = computed(() => props.value !== null && typeof props.value === 'object');
const branchSummary = computed(() => isArray.value ? `[${children.value.length}]` : `{${children.value.length}}`);
const children = computed(() => isArray.value
  ? (props.value as unknown[]).map((value, index) => ({ key: String(index), value }))
  : entries.value.map(([key, value]) => ({ key, value })));
</script>

<template>
  <details v-if="isObject" class="json-tree-branch" open>
    <summary>
      <span class="json-tree-key">{{ label }}</span>
      <span class="json-tree-count">{{ branchSummary }}</span>
    </summary>
    <div class="json-tree-children">
      <JsonTreeNode
        v-for="child in children"
        :key="child.key"
        :label="child.key"
        :value="child.value"
      />
    </div>
  </details>
  <div v-else class="json-tree-leaf">
    <span class="json-tree-key">{{ label }}:</span>
    <span :class="`json-tree-value json-tree-${value === null ? 'null' : typeof value}`">
      {{ JSON.stringify(value) }}
    </span>
  </div>
</template>
