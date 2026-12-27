import { createApp } from 'vue';
import { createRouter, createWebHashHistory } from 'vue-router';
import App from './App.vue';
import HomePage from './pages/HomePage.vue';
import PrivacyPage from './pages/PrivacyPage.vue';
import ToolPage from './pages/ToolPage.vue';
import './styles.css';

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: HomePage },
    { path: '/tool/:toolId', component: ToolPage },
    { path: '/privacy', component: PrivacyPage },
  ],
});

createApp(App).use(router).mount('#app');
