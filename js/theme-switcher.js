// Theme Switcher — переключение Crypto-Gold ↔ Light Office с persist и обновлением профиля
(function() {
    const STORAGE_KEY = 'clearing_theme';
    const DEFAULT_THEME = 'gold';

    // 1. Инициализация при загрузке страницы
    function initTheme() {
        const saved = localStorage.getItem(STORAGE_KEY);
        const body = document.body;

        if (saved && (saved === 'gold' || saved === 'light')) {
            applyTheme(saved);
            updateProfileTheme(saved);
        } else {
            // Первый запуск — установить дефолтную тему через data-theme атрибут
            if (!body.hasAttribute('data-theme')) {
                body.setAttribute('data-theme', DEFAULT_THEME);
                localStorage.setItem(STORAGE_KEY, DEFAULT_THEME);
            }
        }
    }

    function applyTheme(theme) {
        const body = document.body;
        
        // Устанавливаем data-theme атрибут на <body>
        if (theme === 'light') {
            body.setAttribute('data-theme', 'light');
        } else {
            body.removeAttribute('data-theme');
        }
    }

    function toggleTheme() {
        const current = document.body.getAttribute('data-theme') || DEFAULT_THEME;
        const next = (current === 'gold') ? 'light' : 'gold';
        
        applyTheme(next);
        localStorage.setItem(STORAGE_KEY, next);
        updateProfileTheme(next);
    }

    // 2. Обновление профиля пользователя через API (если пользователь авторизован)
    async function updateProfileTheme(theme) {
        try {
            const response = await fetch('/api/v1/users/update', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    action: 'set_active_theme',
                    active_theme: theme,
                    // Используем initData для авторизации (Telegram WebApp API)
                    init_data: window.Telegram.WebApp.initData
                })
            });

            if (response.ok) {
                console.log('Theme updated in profile:', theme);
            } else if (!response.ok && response.status === 401) {
                console.warn('Not authenticated — skipping profile update');
            }
        } catch (err) {
            console.error('Failed to update active_theme in database:', err);
        }
    }

    // 3. Обработчик клика по кнопке переключения темы
    document.addEventListener('DOMContentLoaded', function() {
        initTheme();

        const themeToggle = document.createElement('button');
        themeToggle.className = 'theme-toggle';
        themeToggle.textContent = '🌙'; // Иконка луны по умолчанию (светлая тема включена)
        
        themeToggle.addEventListener('click', toggleTheme);
        
        const sidebarHeader = document.querySelector('.sidebar-header');
        if (sidebarHeader) {
            const spacer = document.createElement('div');
            spacer.className = 'theme-spacer';
            spacer.style.display = 'flex';
            spacer.style.gap = '8px';
            
            // Вставляем кнопку перед крестиком
            sidebarHeader.insertBefore(themeToggle, document.getElementById('closeSidebar')?.previousElementSibling);
        }
    });
})();