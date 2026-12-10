import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'

// Hash-ruting (#/jobber) virker på GitHub Pages uten egen 404-håndtering.
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { title: 'Hjem' } },
    { path: '/jobber', name: 'jobs', component: () => import('./views/JobsView.vue'), meta: { title: 'Jobber' } },
    { path: '/jobb/:id', name: 'job', component: () => import('./views/JobDetailView.vue'), meta: { title: 'Jobb' } },
    { path: '/jobb/:id/rediger', name: 'job-edit', component: () => import('./views/JobEditView.vue'), meta: { title: 'Rediger jobb' } },
    { path: '/ny', name: 'new-job', component: () => import('./views/NewJobView.vue'), meta: { title: 'Ny jobb' } },
    { path: '/kunder', name: 'customers', component: () => import('./views/CustomersView.vue'), meta: { title: 'Kunder' } },
    { path: '/kunde/ny', name: 'customer-new', component: () => import('./views/CustomerFormView.vue'), meta: { title: 'Ny kunde' } },
    { path: '/kunde/:id', name: 'customer', component: () => import('./views/CustomerDetailView.vue'), meta: { title: 'Kunde' } },
    { path: '/kunde/:id/rediger', name: 'customer-edit', component: () => import('./views/CustomerFormView.vue'), meta: { title: 'Rediger kunde' } },
    { path: '/paaminnelser', name: 'reminders', component: () => import('./views/RemindersView.vue'), meta: { title: 'Påminnelser' } },
    { path: '/innstillinger', name: 'settings', component: () => import('./views/SettingsView.vue'), meta: { title: 'Firmaopplysninger' } },
    { path: '/info', name: 'info', component: () => import('./views/InfoView.vue'), meta: { title: 'Om appen' } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: () => ({ top: 0 }),
})
