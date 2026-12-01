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
    if (!bottomSheet || !member) return;

    const isMe = String(member.telegram_id) === String(getTgUserId());
    просто пиши const cardEl = document.getElementById('friendCardContainer'); bottomSheet.querySelector('div[style*="background"]');

    if (cardEl) {
        if (isMe) {
            cardEl.innerHTML = `
                <h2 style="margin:0 0 8px 0;color:#0B0E11">${member.avatar_url || '🚀'} ${member.nickname} (Ваш профиль)</h2>
                <p style="margin:0 0 12px 0;color:#1E2329;font-size:14px">
                    Текущий курс ваших акций: <b>${member.share_price || '10.0'} TRS</b><br>
                    Укажите, что вы обязуетесь сделать за <b>10 ваших акций</b>:
                </p>
                <input type="text" id="myWishInput" value="${(member.wish && member.wish !== 'Обеспечение не задано') ? member.wish.replace(/"/g, '&quot;') : ''}"
                       placeholder="Например: угощаю кофе / 15 мин массажа"
                       style="width:100%;padding:12px;border-radius:10px;border:1px solid #0B0E11;background:#FFFFFF;color:#0B0E11;font-size:15px;margin-bottom:12px;box-sizing:border-box">
                <button onclick="saveMyWish()" style="width:100%;padding:14px;border-radius:12px;border:none;background:#0B0E11;color:#F0B90B;font-weight:bold;font-size:16px;cursor:pointer">
                    💾 Сохранить обеспечение
                </button>
            `;
        } else {
            const owned = member.owned_qty || 0;
            cardEl.innerHTML = `
                <h2 style="margin:0 0 8px 0;color:#0B0E11">${member.avatar_url || '🚀'} ${member.nickname}</h2>
                <p style="margin:0 0 14px 0;color:#1E2329;font-size:14px;line-height:1.4">
                    🎁 <b>Обеспечение (за 10 шт.):</b> ${member.wish || 'Не задано'}<br>
                    💰 <b>Цена 1 акции:</b> ${member.share_price || '10.0'} TRS • <b>У вас:</b> ${owned} шт.
                </p>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                    <button onclick="executeTrade('${member.telegram_id}', 'buy')" style="flex:1;padding:12px;border-radius:10px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;font-size:14px;cursor:pointer">
                        🟢 Купить (1 шт.)
                    </button>
                    <button onclick="executeTrade('${member.telegram_id}', 'sell')" style="flex:1;padding:12px;border-radius:10px;border:none;background:#F6465D;color:#FFFFFF;font-weight:bold;font-size:14px;cursor:pointer">
                        🔴 Продать (1 шт.)
                    </button>
                    <button onclick="executeTrade('${member.telegram_id}', 'redeem')" style="width:100%;padding:12px;border-radius:10px;border:none;background:#0B0E11;color:#F0B90B;font-weight:bold;font-size:14px;cursor:pointer;margin-top:4px">
                        🎁 Обналичить (нужно 10 шт.)
                    </button>
                </div>
            `;
        }
    }

    bottomSheet.style.display = 'block';
    setTimeout(() => { bottomSheet.style.bottom = '0'; }, 10);
    sheetOpen = true;
}
function closeBottomSheet() {
    if (!bottomSheet) return;
    bottomSheet.style.bottom = '-100%';
    setTimeout(() => {
        bottomSheet.style.display = 'none';
        sheetOpen = false;
    }, 300);
}

const closeSheetBtn = document.getElementById('closeSheet');
if (closeSheetBtn) closeSheetBtn.addEventListener('click', closeBottomSheet);
