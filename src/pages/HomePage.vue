<script setup lang="ts">
import { computed, ref } from 'vue';
import { ArrowRight, Clock3, Sparkles } from 'lucide-vue-next';
import { categories, tools } from '../data/tools';

const activeCategory = ref('all');
const visibleTools = computed(() =>
  activeCategory.value === 'all'
    ? tools
    : tools.filter((tool) => tool.categoryId === activeCategory.value),
);
const featuredTools = ['json-format', 'text-diff', 'loan-payment']
  .map((id) => tools.find((tool) => tool.id === id))
  .filter((tool) => tool !== undefined);
</script>

<template>
  <div class="home-page">
    <section class="home-heading">
      <div class="heading-copy">
        <h1>把琐碎的事，<span>就地处理。</span></h1>
        <p>开发、文件和日常计算工具。输入留在浏览器，不用登录，也不上传。</p>
      </div>
      <div class="local-illustration" aria-hidden="true">
        <div class="orbit orbit-one"></div>
        <div class="orbit orbit-two"></div>
        <div class="orbit-core"><Sparkles :size="27" /></div>
        <span class="orbit-dot"></span>
      </div>
    </section>

    <section class="featured-section">
      <div class="section-title-row">
        <h2>从这里开始</h2>
        <span class="section-note"><Clock3 :size="14" /> 常用工具</span>
      </div>
      <div class="featured-list">
        <RouterLink
          v-for="tool in featuredTools"
          :key="tool.id"
          :to="`/tool/${tool.id}`"
          class="featured-item"
        >
          <span class="featured-icon"><component :is="tool.icon" :size="19" /></span>
          <span class="featured-text">
            <strong>{{ tool.name }}</strong>
            <small>{{ tool.description }}</small>
          </span>
          <ArrowRight :size="17" class="featured-arrow" />
        </RouterLink>
      </div>
    </section>

    <section class="catalog-section">
      <div class="section-title-row catalog-heading">
        <h2>全部工具</h2>
        <span>{{ visibleTools.length }} 项</span>
      </div>
      <div class="filter-row" role="tablist" aria-label="按分类筛选">
        <button
          type="button"
          role="tab"
          :aria-selected="activeCategory === 'all'"
          :class="{ selected: activeCategory === 'all' }"
          @click="activeCategory = 'all'"
        >
          全部
        </button>
        <button
          v-for="category in categories"
          :key="category.id"
          type="button"
          role="tab"
          :aria-selected="activeCategory === category.id"
          :class="{ selected: activeCategory === category.id }"
          @click="activeCategory = category.id"
        >
          {{ category.name }}
        </button>
      </div>
      <div class="tool-directory">
        <RouterLink
          v-for="tool in visibleTools"
          :key="tool.id"
          :to="`/tool/${tool.id}`"
          class="tool-row"
        >
          <component :is="tool.icon" :size="17" :stroke-width="1.7" />
          <span class="tool-row-name">{{ tool.name }}</span>
          <span class="tool-row-description">{{ tool.description }}</span>
          <ArrowRight :size="15" class="tool-row-arrow" />
        </RouterLink>
      </div>
    </section>
    <footer class="home-footer">
      <p>无需账号。输入内容默认只在当前浏览器里处理。</p>
      <span>小事工具所 · 2026</span>
    </footer>
  </div>
</template>
