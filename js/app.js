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
const sidebar = document.getElementById('sidebar');
const openSidebarBtn = document.getElementById('openSidebar');
const closeSidebarBtn = document.getElementById('closeSidebar');
const overlay = document.getElementById('overlay');

function openSidebar() {
    sidebar.classList.add('open');
    overlay.classList.add('open');
}

function closeSidebar() {
    sidebar.classList.remove('open');
    overlay.classList.remove('open');
}

// Клик по кнопке меню — открываем шторку
if (openSidebarBtn) {
    openSidebarBtn.addEventListener('click', () => {
        openSidebar();
    });
}

// Клик по крестику в sidebar — закрываем
if (closeSidebarBtn) {
    closeSidebarBtn.addEventListener('click', () => {
        closeSidebar();
    });
}

// Клик по затемнению — тоже закрываем
if (overlay) {
    overlay.addEventListener('click', () => {
        closeSidebar();
    });
}

// Bottom Sheet (всплывающая карточка друга)
const bottomSheet = document.getElementById('bottomSheet');
let sheetOpen = false;

function openBottomSheet() {
    if (!sheetOpen) {
        bottomSheet.style.display = 'block';
        setTimeout(() => { bottomSheet.style.bottom = '0', 10 }); // плавное появление снизу
        sheetOpen = true;
    }
}

function closeBottomSheet() {
    if (sheetOpen) {
        bottomSheet.style.bottom = '-100%';
        setTimeout(() => { 
            bottomSheet.style.display = 'none'; 
            sheetOpen = false; 
        }, 300);
    }
}

// Клик по крестику в Bottom Sheet — закрываем
const closeSheetBtn = document.getElementById('closeSheet');
if (closeSheetBtn) {
    closeSheetBtn.addEventListener('click', () => {
        closeBottomSheet();
    });
}

// Обновляем пульс биржи в Bottom Sheet при клике на карточку участника
const mainPulseBar = document.getElementById('pulseBar');
if (mainPulseBar) {
    const sheetPulseBar = document.getElementById('sheetPulseBar');
    if (sheetPulseBar) {
        // Ждём, пока main pulse обновится
        setTimeout(() => {
            sheetPulseBar.innerHTML = `<span id="sheetPulseValue">${currentPulseValue} CR</span>`;
        }, 100);
    }
}
