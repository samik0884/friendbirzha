// Initialize Telegram WebApp
if (window.Telegram?.WebApp) {
    window.Telegram.WebApp.ready();
    window.Telegram.WebApp.expand();
}

let currentRoomId = null;
let roomsList = [];
let currentPulseValue = 10.0;

/** Загрузка списка комнат пользователя */
/** Загрузка списка комнат пользователя */
async function loadUserRooms() {
    try {
        roomsList = await getMyRooms();
        renderRoomList();

        if (roomsList.length > 0) {
            const urlParams = new URLSearchParams(window.location.search);
            const inviteCode = urlParams.get('invite');
            const byInvite = inviteCode ? roomsList.find(r => r.invite_code === inviteCode) : null;
            const savedId = Number(localStorage.getItem('currentRoomId'));
            const found = byInvite || roomsList.find(r => r.id === savedId) || roomsList[0];
            await switchToRoom(found.id);
        }
    } catch (error) {
        console.error('Ошибка загрузки комнат:', error.message);
    }
}

/** Отрисовка списка комнат в левой шторке */
function renderRoomList() {
    const container = document.getElementById('roomsListContainer');
    if (!container) return;

    let html = '<span style="color:var(--text-muted);font-size:12px;font-weight:bold;padding:4px 8px">Ваши биржи:</span>';

    roomsList.forEach((room, idx) => {
        const isActive = currentRoomId === room.id;
        const badge = isActive ? '🟢 ' : '🏠 ';
        const roomLabel = room.name || room.title || `Биржа #${idx + 1}`;
        html += `<div class="room-item" onclick="switchToRoom(${room.id}); closeSidebar();" style="cursor:pointer;padding:10px 8px;border-radius:8px;font-weight:${isActive ? 'bold' : 'normal'};color:${isActive ? 'var(--accent-gold)' : 'var(--text-primary)'}">
            ${badge}${roomLabel}
        </div>`;
    });

    html += `<div onclick="openNewRoomOnboarding()" style="cursor:pointer;padding:10px 8px;margin-top:6px;border-top:1px solid rgba(255,255,255,0.08);color:var(--accent-green);font-weight:bold;font-size:14px">
        ➕ Создать новую биржу
    </div>`;

    container.innerHTML = html;
}

/** Переход к созданию новой биржи из левой шторки */
function openNewRoomOnboarding() {
    closeSidebar();
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    document.getElementById('onboardingTab').classList.add('active');
    document.getElementById('onboardingStep1').style.display = 'block';
    document.getElementById('onboardingStep2').style.display = 'none';
}

/** Переключение между комнатами */
async function switchToRoom(roomId) {
    if (!roomId) return;
    currentRoomId = Number(roomId);
    localStorage.setItem('currentRoomId', String(currentRoomId));

    const room = roomsList.find(r => r.id === currentRoomId);
    const roomLabel = room?.name || room?.title || `Биржа #${currentRoomId}`;
    document.getElementById('currentRoomTitle').textContent = roomLabel;

    renderRoomList();
    if (typeof loadMarketData === 'function') {
        await loadMarketData(currentRoomId);
    }
}

/** Инвайт-кнопка: формирует ссылку на бота и делится / копирует */
async function shareInviteLink(roomIdParam) {
    const targetId = Number(roomIdParam || currentRoomId);
    if (!roomsList.length) {
        roomsList = await getMyRooms();
    }
    const room = roomsList.find(r => r.id === targetId) || roomsList[0];
    if (!room || !room.invite_code) {
        alert('Сначала создайте или выберите биржу!');
        return;
    }

    const inviteUrl = 'https://' + 't.me/' + 'friendbirzha_bot?start=room_' + room.invite_code;

    const roomLabel = room.name || room.title || 'Биржу друзей';

    try {
        await navigator.clipboard.writeText(inviteUrl);
        window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
    } catch (e) {
        console.warn('Clipboard fallback:', e);
    }

    if (window.Telegram?.WebApp?.openTelegramLink) {
        const shareText = encodeURIComponent(`Залетай в нашу закрытую биржу «${roomLabel}»! Поторгуем акциями друзей 📈`);
window.Telegram.WebApp.openTelegramLink('https://' + 't.me/' + 'share/url?url=' + encodeURIComponent(inviteUrl) + '&text=' + shareText);

    } else {
        alert(`Ссылка скопирована:\n${inviteUrl}\n\nОтправьте её друзьям!`);
    }
}

// ====== INITIALIZATION ======
document.addEventListener('DOMContentLoaded', async () => {
    await loadUserRooms();

    const tabItems = document.querySelectorAll('.tab-item');
    tabItems.forEach(item => {
        item.addEventListener('click', () => {
            tabItems.forEach(t => t.classList.remove('active'));
            item.classList.add('active');

            const targetTab = item.dataset.tab;
            document.querySelectorAll('.tab-content').forEach(content => {
                content.classList.toggle('active', content.id === `${targetTab}Tab`);
            });
            closeSidebar();
        });
    });
});

// ====== SIDEBAR LOGIC ======
const sidebar = document.getElementById('sidebar');
const openSidebarBtn = document.getElementById('openSidebar');
const closeSidebarBtn = document.getElementById('closeSidebar');
const overlay = document.getElementById('overlay');

function openSidebar() {
    if (sidebar) sidebar.classList.add('open');
    if (overlay) overlay.classList.add('open');
}

function closeSidebar() {
    if (sidebar) sidebar.classList.remove('open');
    if (overlay) overlay.classList.remove('open');
}

if (openSidebarBtn) openSidebarBtn.addEventListener('click', openSidebar);
if (closeSidebarBtn) closeSidebarBtn.addEventListener('click', closeSidebar);
if (overlay) overlay.addEventListener('click', closeSidebar);

// ====== BOTTOM SHEET (Карточка друга) ======
const bottomSheet = document.getElementById('bottomSheet');
let sheetOpen = false;

function openBottomSheet(member) {
    if (!bottomSheet) return;
    if (member) {
        const titleEl = bottomSheet.querySelector('h2');
        const infoEl = bottomSheet.querySelector('p');
        if (titleEl) titleEl.textContent = `${member.avatar_url || '🚀'} ${member.nickname}`;
        if (infoEl) infoEl.textContent = `Обеспечение: ${member.wish || 'Не задано'} • Цена: ${member.share_price || '10.0'} TRS`;
    }
    bottomSheet.style.display = 'block';
    setTimeout(() => { bottomSheet.style.bottom = '0'; }, 10);
    sheetOpen = true;
}

function closeBottomSheet() {
    if (!bottomSheet || !sheetOpen) return;
    bottomSheet.style.bottom = '-100%';
    setTimeout(() => {
        bottomSheet.style.display = 'none';
        sheetOpen = false;
    }, 300);
}

const closeSheetBtn = document.getElementById('closeSheet');
if (closeSheetBtn) closeSheetBtn.addEventListener('click', closeBottomSheet);
