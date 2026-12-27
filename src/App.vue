<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  Menu,
  Search,
  ShieldCheck,
  X,
} from 'lucide-vue-next';
import { categories, tools } from './data/tools';

const route = useRoute();
const router = useRouter();
const query = ref('');
const mobileMenuOpen = ref(false);
const searchInput = ref<HTMLInputElement>();
const activeToolId = computed(() => String(route.params.toolId ?? ''));
const activeTool = computed(() => tools.find((tool) => tool.id === activeToolId.value));

watch(
  () => route.fullPath,
  () => {
    mobileMenuOpen.value = false;
    query.value = '';
  },
);

function openTool(id: string) {
  router.push(`/tool/${id}`);
}

function handleSearchKeydown(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    searchInput.value?.focus();
  }
  if (event.key === 'Escape') {
    query.value = '';
    searchInput.value?.blur();
  }
}

const filteredTools = computed(() => {
  const search = query.value.trim().toLocaleLowerCase();
  if (!search) return [];
  return tools.filter((tool) =>
    `${tool.name} ${tool.description} ${tool.keywords.join(' ')}`
      .toLocaleLowerCase()
      .includes(search),
  );
});

onMounted(() => window.addEventListener('keydown', handleSearchKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', handleSearchKeydown));
</script>

<template>
  <div class="app-shell">
    <header class="topbar">
      <button
        class="mobile-menu icon-button"
        type="button"
        :aria-label="mobileMenuOpen ? '关闭菜单' : '打开菜单'"
        @click="mobileMenuOpen = !mobileMenuOpen"
      >
        <X v-if="mobileMenuOpen" :size="19" />
        <Menu v-else :size="19" />
      </button>
      <RouterLink class="brand" to="/" aria-label="小事工具所首页">
        <span class="brand-mark" aria-hidden="true"><span></span><span></span><span></span></span>
        <span>小事工具所</span>
      </RouterLink>
      <nav class="top-links" aria-label="主导航">
        <RouterLink to="/">工具</RouterLink>
        <RouterLink to="/privacy">隐私说明</RouterLink>
      </nav>
      <div class="privacy-note"><ShieldCheck :size="15" /> 本地处理，不上传</div>
    </header>

    <div class="workspace">
      <aside class="sidebar" :class="{ 'sidebar-open': mobileMenuOpen }">
        <div class="sidebar-top">
          <label class="search-box">
            <Search :size="16" />
            <input
              ref="searchInput"
              v-model="query"
              type="search"
              placeholder="搜索工具"
              aria-label="搜索工具"
            />
            <kbd>⌘ K</kbd>
          </label>
          <div v-if="query" class="search-results">
            <button
              v-for="tool in filteredTools"
              :key="tool.id"
              class="search-result"
              type="button"
              @click="openTool(tool.id)"
            >
              <span>{{ tool.name }}</span>
              <small>{{ tool.category }}</small>
            </button>
            <p v-if="filteredTools.length === 0" class="empty-search">没有找到匹配工具</p>
          </div>
          <nav v-else class="category-nav" aria-label="工具分类">
            <section v-for="category in categories" :key="category.id" class="nav-group">
              <h2>{{ category.name }}</h2>
              <RouterLink
                v-for="tool in tools.filter((item) => item.categoryId === category.id).slice(0, 5)"
                :key="tool.id"
                :to="`/tool/${tool.id}`"
                class="nav-link"
                :class="{ 'nav-link-active': activeToolId === tool.id }"
              >
                <component :is="tool.icon" :size="15" :stroke-width="1.7" />
                <span>{{ tool.name }}</span>
              </RouterLink>
            </section>
          </nav>
        </div>
        <div class="sidebar-footer">
          <div class="local-status"><span></span> 当前会话只在此设备</div>
          <RouterLink to="/privacy"><ShieldCheck :size="15" /> 隐私说明</RouterLink>
        </div>
      </aside>

      <main class="main-content">
        <RouterView v-slot="{ Component }">
          <component :is="Component" :active-tool="activeTool" />
        </RouterView>
      </main>
    </div>
  </div>
</template>
