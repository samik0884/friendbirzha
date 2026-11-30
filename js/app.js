// Initialize Telegram WebApp
window.Telegram.WebApp.ready();
window.Telegram.WebApp.expand();

// Tab switching logic
const tabItems = document.querySelectorAll('.tab-item');
tabItems.forEach(item => {
    item.addEventListener('click', () => {
        // Remove active class from all tabs
        tabItems.forEach(t => t.classList.remove('active'));
        // Add to clicked
        item.classList.add('active');
        
        const targetTab = item.dataset.tab;
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.id === `${targetTab}Tab`);
        });
    });
});

// Sidebar toggle (mobile-friendly)
document.getElementById('closeSidebar').addEventListener('click', () => {
    document.getElementById('sidebar').classList.remove('open');
});