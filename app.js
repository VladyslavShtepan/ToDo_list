/**
 * ToDo List PWA Application
 * Funkcje natywne: Notifications API, Vibration API, Web Share API
 * Obsługa offline, 3 widoki, localStorage
 */

(function() {
    'use strict';

    // ========================================
    // Konfiguracja
    // ========================================
    const CONFIG = {
        STORAGE_KEY: 'todo-pwa-tasks',
        SETTINGS_KEY: 'todo-pwa-settings',
        APP_VERSION: '1.0.0',
        VIBRATION_PATTERNS: {
            short: [50],
            success: [50, 50, 100],
            delete: [100, 50, 100]
        }
    };

    // ========================================
    // Stan aplikacji
    // ========================================
    const state = {
        tasks: [],
        currentView: 'tasks',
        currentFilter: 'all',
        settings: {
            notifications: false,
            vibration: true
        },
        isOnline: navigator.onLine,
        deferredInstallPrompt: null,
        swRegistration: null
    };

    // ========================================
    // Elementy DOM
    // ========================================
    const DOM = {};

    function cacheDOMElements() {
        DOM.offlineIndicator = document.getElementById('offline-indicator');
        DOM.installPrompt = document.getElementById('install-prompt');
        DOM.installBtn = document.getElementById('install-btn');
        DOM.installDismiss = document.getElementById('install-dismiss');
        DOM.viewTitle = document.getElementById('view-title');
        DOM.mainContent = document.getElementById('main-content');
        DOM.bottomNav = document.querySelector('.bottom-nav');

        DOM.viewTasks = document.getElementById('view-tasks');
        DOM.form = document.getElementById('todo-form');
        DOM.input = document.getElementById('todo-input');
        DOM.todoList = document.getElementById('todo-list');
        DOM.totalCount = document.getElementById('total-count');
        DOM.completedCount = document.getElementById('completed-count');
        DOM.clearCompletedBtn = document.getElementById('clear-completed');
        DOM.actionsContainer = document.getElementById('actions');
        DOM.emptyState = document.getElementById('empty-state');
        DOM.filtersContainer = DOM.viewTasks.querySelector('.filters');

        DOM.viewStats = document.getElementById('view-stats');
        DOM.statsTotal = document.getElementById('stats-total');
        DOM.statsCompleted = document.getElementById('stats-completed');
        DOM.statsActive = document.getElementById('stats-active');
        DOM.statsPercent = document.getElementById('stats-percent');
        DOM.progressFill = document.getElementById('progress-fill');
        DOM.recentTasks = document.getElementById('recent-tasks');
        DOM.shareStatsBtn = document.getElementById('share-stats');

        DOM.viewSettings = document.getElementById('view-settings');
        DOM.notificationsToggle = document.getElementById('notifications-toggle');
        DOM.vibrationToggle = document.getElementById('vibration-toggle');
        DOM.testNotificationBtn = document.getElementById('test-notification');
        DOM.exportDataBtn = document.getElementById('export-data');
        DOM.importDataBtn = document.getElementById('import-data');
        DOM.importFile = document.getElementById('import-file');
        DOM.clearAllDataBtn = document.getElementById('clear-all-data');
        DOM.appVersion = document.getElementById('app-version');
        DOM.swStatus = document.getElementById('sw-status');
        DOM.connectionStatus = document.getElementById('connection-status');
    }

    // ========================================
    // Utility Functions
    // ========================================

    function generateId() {
        if (typeof crypto !== 'undefined' && crypto.randomUUID) {
            return crypto.randomUUID();
        }
        return Date.now().toString(36) + Math.random().toString(36).substring(2);
    }

    function formatDate(timestamp) {
        return new Intl.DateTimeFormat('pl-PL', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }).format(new Date(timestamp));
    }

    function formatRelativeDate(timestamp) {
        const now = Date.now();
        const diff = now - timestamp;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (minutes < 1) return 'Przed chwilą';
        if (minutes < 60) return `${minutes} min temu`;
        if (hours < 24) return `${hours} godz. temu`;
        if (days < 7) return `${days} dni temu`;
        return formatDate(timestamp);
    }

    function createElement(tag, attributes = {}, children = []) {
        const element = document.createElement(tag);
        
        for (const [key, value] of Object.entries(attributes)) {
            if (key === 'className') {
                element.className = value;
            } else if (key === 'dataset') {
                for (const [dataKey, dataValue] of Object.entries(value)) {
                    element.dataset[dataKey] = dataValue;
                }
            } else {
                element[key] = value;
            }
        }
        
        for (const child of children) {
            if (typeof child === 'string') {
                element.appendChild(document.createTextNode(child));
            } else if (child instanceof Node) {
                element.appendChild(child);
            }
        }
        
        return element;
    }

    // ========================================
    // Native Features: Vibration API
    // ========================================

    function vibrate(pattern = 'short') {
        if (!state.settings.vibration) return;
        if (!('vibrate' in navigator)) return;
        
        const vibrationPattern = CONFIG.VIBRATION_PATTERNS[pattern] || CONFIG.VIBRATION_PATTERNS.short;
        
        try {
            navigator.vibrate(vibrationPattern);
        } catch (error) {
            // Vibration not supported
        }
    }

    // ========================================
    // Native Features: Notifications API
    // ========================================

    async function requestNotificationPermission() {
        if (!('Notification' in window)) {
            alert('Ta przeglądarka nie obsługuje powiadomień.');
            return false;
        }

        if (Notification.permission === 'granted') {
            return true;
        }

        if (Notification.permission === 'denied') {
            alert('Powiadomienia są zablokowane. Zmień ustawienia w przeglądarce.');
            return false;
        }

        const permission = await Notification.requestPermission();
        return permission === 'granted';
    }

    async function showNotification(title, options = {}, force = false) {
        if (!force && !state.settings.notifications) return;
        
        const hasPermission = await requestNotificationPermission();
        if (!hasPermission) return;

        const defaultOptions = {
            icon: 'icons/icon.svg',
            badge: 'icons/icon.svg',
            vibrate: [200, 100, 200],
            tag: 'todo-notification',
            renotify: true
        };

        try {
            const swReady = state.swRegistration && 
                           (state.swRegistration.active || state.swRegistration.waiting || state.swRegistration.installing);
            
            if (swReady) {
                await state.swRegistration.showNotification(title, { ...defaultOptions, ...options });
            } else {
                new Notification(title, { ...defaultOptions, ...options });
            }
        } catch (error) {
            try {
                new Notification(title, { ...defaultOptions, ...options });
            } catch (fallbackError) {
                alert('Nie można wyświetlić powiadomienia. Sprawdź uprawnienia przeglądarki.');
            }
        }
    }

    // ========================================
    // Native Features: Web Share API
    // ========================================

    async function shareContent(data) {
        if (!navigator.share) {
            fallbackShare(data);
            return;
        }

        try {
            await navigator.share(data);
            vibrate('success');
        } catch (error) {
            if (error.name !== 'AbortError') {
                fallbackShare(data);
            }
        }
    }

    function fallbackShare(data) {
        const text = `${data.title}\n\n${data.text}`;
        
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text)
                .then(() => {
                    alert('Skopiowano do schowka!');
                    vibrate('success');
                })
                .catch(() => {
                    prompt('Skopiuj tekst:', text);
                });
        } else {
            prompt('Skopiuj tekst:', text);
        }
    }

    // ========================================
    // Storage Operations
    // ========================================

    function saveTasks() {
        try {
            localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(state.tasks));
        } catch (error) {
            // Storage full or not available
        }
    }

    function loadTasks() {
        try {
            const stored = localStorage.getItem(CONFIG.STORAGE_KEY);
            if (stored) {
                const parsed = JSON.parse(stored);
                if (Array.isArray(parsed)) {
                    state.tasks = parsed.filter(task => 
                        task && 
                        typeof task.id === 'string' && 
                        typeof task.text === 'string' &&
                        typeof task.completed === 'boolean'
                    );
                }
            }
        } catch (error) {
            state.tasks = [];
        }
    }

    function saveSettings() {
        try {
            localStorage.setItem(CONFIG.SETTINGS_KEY, JSON.stringify(state.settings));
        } catch (error) {
            // Storage full or not available
        }
    }

    function loadSettings() {
        try {
            const stored = localStorage.getItem(CONFIG.SETTINGS_KEY);
            if (stored) {
                const parsed = JSON.parse(stored);
                state.settings = { ...state.settings, ...parsed };
            }
        } catch (error) {
            // Use default settings
        }
    }

    // ========================================
    // Task Operations
    // ========================================

    function addTask(text) {
        const trimmedText = text.trim();
        if (!trimmedText) return;

        const task = {
            id: generateId(),
            text: trimmedText,
            completed: false,
            createdAt: Date.now()
        };
        
        state.tasks.unshift(task);
        saveTasks();
        renderTasksView();
        
        vibrate('short');
        
        if (state.settings.notifications && state.tasks.length === 1) {
            showNotification('Nowe zadanie dodane!', {
                body: `"${trimmedText}" zostało dodane do listy.`
            });
        }
    }

    function toggleTask(id) {
        const task = state.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            saveTasks();
            renderTasksView();
            
            vibrate(task.completed ? 'success' : 'short');
            
            if (task.completed && state.settings.notifications) {
                const completedCount = state.tasks.filter(t => t.completed).length;
                const totalCount = state.tasks.length;
                
                if (completedCount === totalCount && totalCount > 0) {
                    showNotification('Wszystkie zadania ukończone! 🎉', {
                        body: 'Gratulacje! Wykonałeś wszystkie zadania.'
                    });
                }
            }
        }
    }

    function deleteTask(id) {
        const taskElement = DOM.todoList.querySelector(`[data-id="${id}"]`);
        
        if (taskElement) {
            vibrate('delete');
            taskElement.classList.add('removing');
            
            taskElement.addEventListener('animationend', () => {
                state.tasks = state.tasks.filter(task => task.id !== id);
                saveTasks();
                renderTasksView();
            }, { once: true });
        }
    }

    function clearCompleted() {
        const completedElements = DOM.todoList.querySelectorAll('.todo-item.completed');
        
        if (completedElements.length === 0) return;

        vibrate('delete');
        
        let animationsRemaining = completedElements.length;
        
        completedElements.forEach(element => {
            element.classList.add('removing');
            
            element.addEventListener('animationend', () => {
                animationsRemaining--;
                if (animationsRemaining === 0) {
                    state.tasks = state.tasks.filter(task => !task.completed);
                    saveTasks();
                    renderTasksView();
                }
            }, { once: true });
        });
    }

    function clearAllData() {
        if (!confirm('Czy na pewno chcesz usunąć wszystkie dane? Ta operacja jest nieodwracalna.')) {
            return;
        }
        
        vibrate('delete');
        state.tasks = [];
        saveTasks();
        renderTasksView();
        renderStatsView();
        
        showNotification('Dane usunięte', {
            body: 'Wszystkie zadania zostały usunięte.'
        });
    }

    // ========================================
    // Filter & Sort
    // ========================================

    function getFilteredTasks() {
        switch (state.currentFilter) {
            case 'active':
                return state.tasks.filter(task => !task.completed);
            case 'completed':
                return state.tasks.filter(task => task.completed);
            default:
                return state.tasks;
        }
    }

    function sortTasks(tasksToSort) {
        return [...tasksToSort].sort((a, b) => {
            if (a.completed !== b.completed) {
                return a.completed ? 1 : -1;
            }
            return b.createdAt - a.createdAt;
        });
    }

    function setFilter(filter) {
        if (state.currentFilter === filter) return;
        
        state.currentFilter = filter;
        vibrate('short');
        
        const filterButtons = DOM.filtersContainer.querySelectorAll('.filter-btn');
        filterButtons.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === filter);
        });
        
        renderTaskList();
    }

    // ========================================
    // Router
    // ========================================

    const VIEW_TITLES = {
        tasks: 'ToDo List',
        stats: 'Statystyki',
        settings: 'Ustawienia'
    };

    function navigateTo(viewName) {
        if (state.currentView === viewName) return;
        
        vibrate('short');
        state.currentView = viewName;
        
        const url = new URL(window.location);
        url.searchParams.set('view', viewName);
        history.pushState({ view: viewName }, '', url);
        
        document.querySelectorAll('.view').forEach(view => {
            view.classList.toggle('active', view.dataset.view === viewName);
        });
        
        DOM.bottomNav.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.view === viewName);
        });
        
        DOM.viewTitle.textContent = VIEW_TITLES[viewName] || 'ToDo List';
        
        if (viewName === 'stats') {
            renderStatsView();
        } else if (viewName === 'settings') {
            renderSettingsView();
        }
    }

    function handlePopState(event) {
        const viewName = event.state?.view || getViewFromURL();
        state.currentView = viewName;
        
        document.querySelectorAll('.view').forEach(view => {
            view.classList.toggle('active', view.dataset.view === viewName);
        });
        
        DOM.bottomNav.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.view === viewName);
        });
        
        DOM.viewTitle.textContent = VIEW_TITLES[viewName] || 'ToDo List';
    }

    function getViewFromURL() {
        const params = new URLSearchParams(window.location.search);
        return params.get('view') || 'tasks';
    }

    // ========================================
    // Rendering: Tasks View
    // ========================================

    const DELETE_ICON = '×';

    function createTaskElement(task) {
        const checkboxInput = createElement('input', {
            type: 'checkbox',
            checked: task.completed
        });

        const checkboxCustom = createElement('span', { className: 'checkbox-custom' });
        
        const checkboxLabel = createElement('label', { className: 'todo-checkbox' }, [
            checkboxInput,
            checkboxCustom
        ]);

        const todoText = createElement('span', { className: 'todo-text' }, [task.text]);
        const todoDate = createElement('div', { className: 'todo-date' }, [formatDate(task.createdAt)]);
        
        const todoContent = createElement('div', { className: 'todo-content' }, [
            todoText,
            todoDate
        ]);

        const deleteBtn = createElement('button', {
            className: 'btn-delete',
            title: 'Usuń zadanie',
            type: 'button'
        }, [DELETE_ICON]);

        const li = createElement('li', {
            className: task.completed ? 'todo-item completed' : 'todo-item',
            dataset: { id: task.id }
        }, [checkboxLabel, todoContent, deleteBtn]);

        return li;
    }

    function renderTaskList() {
        const filteredTasks = getFilteredTasks();
        const sortedTasks = sortTasks(filteredTasks);
        
        const fragment = document.createDocumentFragment();
        
        sortedTasks.forEach(task => {
            fragment.appendChild(createTaskElement(task));
        });
        
        DOM.todoList.replaceChildren(fragment);
        
        const isEmpty = filteredTasks.length === 0;
        DOM.emptyState.classList.toggle('hidden', !isEmpty);
        DOM.todoList.classList.toggle('hidden', isEmpty);
    }

    function renderTasksView() {
        const total = state.tasks.length;
        const completed = state.tasks.filter(task => task.completed).length;
        
        DOM.totalCount.textContent = total;
        DOM.completedCount.textContent = completed;
        DOM.actionsContainer.classList.toggle('hidden', completed === 0);
        
        renderTaskList();
    }

    // ========================================
    // Rendering: Stats View
    // ========================================

    function renderStatsView() {
        const total = state.tasks.length;
        const completed = state.tasks.filter(t => t.completed).length;
        const active = total - completed;
        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
        
        DOM.statsTotal.textContent = total;
        DOM.statsCompleted.textContent = completed;
        DOM.statsActive.textContent = active;
        DOM.statsPercent.textContent = `${percent}%`;
        DOM.progressFill.style.width = `${percent}%`;
        
        const recentTasks = [...state.tasks]
            .sort((a, b) => b.createdAt - a.createdAt)
            .slice(0, 5);
        
        if (recentTasks.length === 0) {
            DOM.recentTasks.replaceChildren(
                createElement('li', { className: 'recent-empty' }, ['Brak zadań'])
            );
        } else {
            const fragment = document.createDocumentFragment();
            
            recentTasks.forEach(task => {
                const item = createElement('li', { className: 'recent-item' }, [
                    createElement('span', { className: 'recent-item-icon' }, [task.completed ? '✅' : '⏳']),
                    createElement('span', { className: 'recent-item-text' }, [task.text]),
                    createElement('span', { className: 'recent-item-date' }, [formatRelativeDate(task.createdAt)])
                ]);
                fragment.appendChild(item);
            });
            
            DOM.recentTasks.replaceChildren(fragment);
        }
    }

    // ========================================
    // Rendering: Settings View
    // ========================================

    function renderSettingsView() {
        DOM.notificationsToggle.checked = state.settings.notifications;
        DOM.vibrationToggle.checked = state.settings.vibration;
        DOM.appVersion.textContent = CONFIG.APP_VERSION;
        DOM.connectionStatus.textContent = state.isOnline ? 'Online' : 'Offline';
        
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.getRegistration()
                .then(reg => {
                    DOM.swStatus.textContent = reg ? 'Aktywny' : 'Nieaktywny';
                })
                .catch(() => {
                    DOM.swStatus.textContent = 'Błąd';
                });
        } else {
            DOM.swStatus.textContent = 'Nie obsługiwany';
        }
    }

    // ========================================
    // Export / Import
    // ========================================

    function exportData() {
        const data = {
            version: CONFIG.APP_VERSION,
            exportedAt: new Date().toISOString(),
            tasks: state.tasks
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const link = createElement('a', {
            href: url,
            download: `todo-backup-${Date.now()}.json`
        });
        
        link.click();
        URL.revokeObjectURL(url);
        
        vibrate('success');
    }

    function importData(file) {
        const reader = new FileReader();
        
        reader.onload = (event) => {
            try {
                const data = JSON.parse(event.target.result);
                
                if (!Array.isArray(data.tasks)) {
                    throw new Error('Invalid format');
                }
                
                const validTasks = data.tasks.filter(task =>
                    task &&
                    typeof task.id === 'string' &&
                    typeof task.text === 'string' &&
                    typeof task.completed === 'boolean'
                );
                
                if (confirm(`Importować ${validTasks.length} zadań? Obecne zadania zostaną zastąpione.`)) {
                    state.tasks = validTasks;
                    saveTasks();
                    renderTasksView();
                    renderStatsView();
                    
                    vibrate('success');
                    alert('Import zakończony pomyślnie!');
                }
            } catch (error) {
                alert('Błąd importu: nieprawidłowy format pliku.');
            }
        };
        
        reader.readAsText(file);
    }

    // ========================================
    // Share Stats
    // ========================================

    function shareStats() {
        const total = state.tasks.length;
        const completed = state.tasks.filter(t => t.completed).length;
        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
        
        shareContent({
            title: 'Moje statystyki ToDo List',
            text: `📊 Moje statystyki zadań:\n\n✅ Ukończone: ${completed}\n⏳ Aktywne: ${total - completed}\n📈 Postęp: ${percent}%\n\nZarządzaj zadaniami z ToDo List PWA!`,
            url: window.location.origin
        });
    }

    // ========================================
    // Offline Detection
    // ========================================

    function updateOnlineStatus() {
        state.isOnline = navigator.onLine;
        DOM.offlineIndicator.classList.toggle('hidden', state.isOnline);
        
        if (DOM.connectionStatus) {
            DOM.connectionStatus.textContent = state.isOnline ? 'Online' : 'Offline';
        }
    }

    // ========================================
    // PWA Install
    // ========================================

    function handleInstallPrompt(event) {
        event.preventDefault();
        state.deferredInstallPrompt = event;
        DOM.installPrompt.classList.remove('hidden');
    }

    async function installApp() {
        if (!state.deferredInstallPrompt) return;
        
        state.deferredInstallPrompt.prompt();
        
        const { outcome } = await state.deferredInstallPrompt.userChoice;
        
        if (outcome === 'accepted') {
            vibrate('success');
        }
        
        state.deferredInstallPrompt = null;
        DOM.installPrompt.classList.add('hidden');
    }

    function dismissInstallPrompt() {
        DOM.installPrompt.classList.add('hidden');
    }

    // ========================================
    // Service Worker
    // ========================================

    async function registerServiceWorker() {
        if (!('serviceWorker' in navigator)) return;
        
        try {
            const registration = await navigator.serviceWorker.register('/sw.js');
            state.swRegistration = registration;
        } catch (error) {
            // SW registration failed
        }
    }

    // ========================================
    // Event Handlers
    // ========================================

    function handleFormSubmit(event) {
        event.preventDefault();
        
        const text = DOM.input.value;
        if (text.trim()) {
            addTask(text);
            DOM.input.value = '';
            DOM.input.focus();
        }
    }

    function handleTodoListClick(event) {
        const { target } = event;
        const taskItem = target.closest('.todo-item');
        
        if (!taskItem) return;
        
        const taskId = taskItem.dataset.id;
        
        if (target.matches('input[type="checkbox"]')) {
            toggleTask(taskId);
            return;
        }
        
        if (target.closest('.btn-delete')) {
            deleteTask(taskId);
            return;
        }
    }

    function handleFiltersClick(event) {
        const filterBtn = event.target.closest('.filter-btn');
        if (filterBtn) {
            setFilter(filterBtn.dataset.filter);
        }
    }

    function handleNavClick(event) {
        const navItem = event.target.closest('.nav-item');
        if (navItem) {
            navigateTo(navItem.dataset.view);
        }
    }

    async function handleNotificationsToggle() {
        const enabled = DOM.notificationsToggle.checked;
        
        if (enabled) {
            const granted = await requestNotificationPermission();
            if (!granted) {
                DOM.notificationsToggle.checked = false;
                return;
            }
        }
        
        state.settings.notifications = enabled;
        saveSettings();
        vibrate('short');
    }

    function handleVibrationToggle() {
        state.settings.vibration = DOM.vibrationToggle.checked;
        saveSettings();
        
        if (state.settings.vibration) {
            vibrate('success');
        }
    }

    async function handleTestNotification() {
        vibrate('short');
        await showNotification('Testowe powiadomienie', {
            body: 'Powiadomienia działają poprawnie! 🎉'
        }, true);
    }

    // ========================================
    // Event Listeners Setup
    // ========================================

    function setupEventListeners() {
        DOM.form.addEventListener('submit', handleFormSubmit);
        
        DOM.todoList.addEventListener('click', handleTodoListClick);
        DOM.todoList.addEventListener('change', handleTodoListClick);
        
        DOM.filtersContainer.addEventListener('click', handleFiltersClick);
        DOM.clearCompletedBtn.addEventListener('click', clearCompleted);
        DOM.bottomNav.addEventListener('click', handleNavClick);
        
        DOM.notificationsToggle.addEventListener('change', handleNotificationsToggle);
        DOM.vibrationToggle.addEventListener('change', handleVibrationToggle);
        DOM.testNotificationBtn.addEventListener('click', handleTestNotification);
        DOM.exportDataBtn.addEventListener('click', exportData);
        DOM.importDataBtn.addEventListener('click', () => DOM.importFile.click());
        DOM.importFile.addEventListener('change', (e) => {
            if (e.target.files[0]) {
                importData(e.target.files[0]);
                e.target.value = '';
            }
        });
        DOM.clearAllDataBtn.addEventListener('click', clearAllData);
        
        DOM.shareStatsBtn.addEventListener('click', shareStats);
        
        window.addEventListener('beforeinstallprompt', handleInstallPrompt);
        DOM.installBtn.addEventListener('click', installApp);
        DOM.installDismiss.addEventListener('click', dismissInstallPrompt);
        
        window.addEventListener('online', updateOnlineStatus);
        window.addEventListener('offline', updateOnlineStatus);
        
        window.addEventListener('popstate', handlePopState);
    }

    // ========================================
    // Initialization
    // ========================================

    function init() {
        cacheDOMElements();
        loadTasks();
        loadSettings();
        setupEventListeners();
        
        const initialView = getViewFromURL();
        state.currentView = initialView;
        
        document.querySelectorAll('.view').forEach(view => {
            view.classList.toggle('active', view.dataset.view === initialView);
        });
        
        DOM.bottomNav.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.view === initialView);
        });
        
        DOM.viewTitle.textContent = VIEW_TITLES[initialView] || 'ToDo List';
        
        renderTasksView();
        updateOnlineStatus();
        registerServiceWorker();
        
        if (initialView === 'tasks') {
            DOM.input.focus();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
