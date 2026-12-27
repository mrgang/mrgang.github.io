<script setup lang="ts">
import { computed } from 'vue';
import JsonTreeNode from './JsonTreeNode.vue';

const props = defineProps<{ json: string }>();
const value = computed(() => JSON.parse(props.json) as unknown);
</script>

<template>
  <div class="json-tree">
    <JsonTreeNode :value="value" label="root" />
  </div>
</template>
