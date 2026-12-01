// Theme Switcher — переключение Crypto-Gold ↔ Light Office
(function() {
    const STORAGE_KEY = 'clearing_theme';
    const DEFAULT_THEME = 'gold';

    function applyTheme(theme) {
        const body = document.body;
        const btn = document.getElementById('themeToggle');

        if (theme === 'light') {
            body.setAttribute('data-theme', 'light');
            if (btn) btn.textContent = '☀️';
        } else {
            body.removeAttribute('data-theme');
            if (btn) btn.textContent = '🌙';
        }
    }

    function initTheme() {
        const saved = localStorage.getItem(STORAGE_KEY) || DEFAULT_THEME;
        applyTheme(saved);
    }

    function toggleTheme() {
        const current = document.body.getAttribute('data-theme') || DEFAULT_THEME;
        const next = (current === 'gold') ? 'light' : 'gold';
        applyTheme(next);
        localStorage.setItem(STORAGE_KEY, next);
        window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
    }

    document.addEventListener('DOMContentLoaded', function() {
        initTheme();
        const btn = document.getElementById('themeToggle');
        if (btn) {
            btn.addEventListener('click', toggleTheme);
        }
    });
})();
