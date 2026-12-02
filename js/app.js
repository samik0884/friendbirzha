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
        html += `<div class="room-item" onclick="switchToRoom(${room.id}); document.getElementById('roomsModal').style.display='none';" style="cursor:pointer;padding:10px 8px;border-radius:8px;font-weight:${isActive ? 'bold' : 'normal'};color:${isActive ? 'var(--accent-gold)' : 'var(--text-primary)'}">
            ${badge}${roomLabel}
        </div>`;
    });

    html += `<div onclick="openNewRoomOnboarding()" style="cursor:pointer;padding:10px 8px;margin-top:6px;border-top:1px solid rgba(255,255,255,0.08);color:var(--accent-green);font-weight:bold;font-size:14px">
        ➕ Создать новую биржу
    </div>
    <div onclick="leaveOrDeleteCurrentRoom()" style="cursor:pointer;padding:10px 8px;color:var(--accent-red);font-weight:bold;font-size:13px">
        🚪 Выйти / Удалить текущую биржу
    </div>`;

    container.innerHTML = html;
    const sideSel = document.getElementById("sidebarRoomSelect");
    if (sideSel) {
        sideSel.innerHTML = roomsList.map((room, idx) => {
            const rLabel = room.name || room.title || `Биржа #${idx + 1}`;
            return `<option value="${room.id}" ${currentRoomId === room.id ? "selected" : ""}>🏛 ${rLabel}</option>`;
        }).join("");
    }

}
async function leaveOrDeleteCurrentRoom(newCreatorId = '') {
    if (!currentRoomId) return;
    const room = roomsList.find(r => r.id === currentRoomId);
    const rName = room?.name || room?.title || 'эту биржу';

    if (!newCreatorId) {
        if (!confirm(`Выйти из биржи «${rName}»?`)) return;
    }

    try {
        const res = await apiRequest('/rooms/leave_or_delete', 'POST', {
            room_id: currentRoomId,
            telegramUserId: getTgUserId(),
            new_creator_id: newCreatorId
        });
        if (res.detail) return alert(res.detail);

        if (res.status === 'need_successor') {
            const container = document.getElementById('roomsListContainer');
            const opts = (res.others || []).map(o => `<option value="${o.telegram_id}">${o.nickname}</option>`).join('');
            if (container) {
                container.innerHTML = `
                    <div style="padding:8px">
                        <div style="font-weight:bold;color:var(--accent-gold);margin-bottom:8px">👑 Передайте права достойному</div>
                        <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px">В бирже есть участники, поэтому перед выходом выберите нового создателя:</div>
                        <select id="successorSelect" style="width:100%;padding:10px;border-radius:8px;margin-bottom:10px">${opts}</select>
                        <button onclick="confirmTransferAndLeave()" class="btn-primary" style="width:100%;padding:10px">👑 Передать права и выйти</button>
                    </div>`;
            }
            return;
        }

        alert(res.message || 'Готово');
        const rm = document.getElementById('roomsModal');
        if (rm) rm.style.display = 'none';
        localStorage.removeItem('currentRoomId');
        currentRoomId = null;

        roomsList = await getMyRooms();
        if (roomsList.length > 0) {
            await switchToRoom(roomsList[0].id);
        } else {
            openNewRoomOnboarding();
        }
    } catch (e) {
        alert('Ошибка: ' + e.message);
    }
}

function confirmTransferAndLeave() {
    const sel = document.getElementById('successorSelect');
    if (!sel || !sel.value) return;
    leaveOrDeleteCurrentRoom(sel.value);
}

/** Переход к созданию новой биржи из левой шторки */
function openNewRoomOnboarding() {
    closeSidebar();
    const rm = document.getElementById('roomsModal');
    if (rm) rm.style.display = 'none';
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    document.getElementById('onboardingTab').classList.add('active');
    document.getElementById('onboardingStep1').style.display = 'block';
    document.getElementById('onboardingStep2').style.display = 'none';

    const tgName = (window.Telegram?.WebApp?.initDataUnsafe?.user?.first_name || '').slice(0, 15);
    let history = [];
    try { history = JSON.parse(localStorage.getItem('savedNicknames') || '[]'); } catch (e) {}
    if (tgName && !history.includes(tgName)) history.push(tgName);

    const nickInput = document.getElementById('nicknameInput');
    const chipsBox = document.getElementById('pastNickChips');
    if (nickInput && history.length > 0) nickInput.value = history[0];
    if (chipsBox) {
        chipsBox.innerHTML = history.map(n =>
            `<span onclick="document.getElementById('nicknameInput').value='${n.replace(/'/g, '')}'" style="padding:5px 10px;border-radius:8px;background:rgba(240,185,11,0.15);color:var(--accent-gold);font-size:12px;cursor:pointer;border:1px solid rgba(240,185,11,0.3)">${n}</span>`
        ).join('');
    }

}

/** Переключение между комнатами */
async function switchToRoom(roomId) {
    if (!roomId) return;
    currentRoomId = Number(roomId);
    localStorage.setItem('currentRoomId', String(currentRoomId));

    const room = roomsList.find(r => r.id === currentRoomId);
    const roomLabel = room?.name || room?.title || `Биржа #${currentRoomId}`;
    document.getElementById('currentRoomTitle').textContent = `${roomLabel} ▾`;

    renderRoomList();
    if (typeof loadMarketData === 'function') {
        await loadMarketData(currentRoomId);
    }
    if (typeof loadRoomFeed === 'function') {
        await loadRoomFeed();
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
            if ((targetTab === 'veksels' || targetTab === 'createAction') && typeof loadVekselsAndDuels === 'function') loadVekselsAndDuels();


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
    const cardEl = document.getElementById('friendCardContainer') || bottomSheet.querySelector('article');

    if (cardEl) {
        if (isMe) {
            const wCost = member.wish_cost || 10;
            const totalS = member.total_supply ?? 100;
            const inM = member.in_market ?? 20;
            const inV = member.in_vault ?? 80;
            const spo5Cost = Math.round((member.share_price || 10) * 3 * 5);

            const issueBtnHtml = inV > 0
                ? `<button onclick="issueMyShares('release', ${Math.min(10, inV)})" style="width:100%;padding:12px;border-radius:10px;border:1px solid #0B0E11;background:transparent;color:#0B0E11;font-weight:bold;font-size:14px;cursor:pointer;margin-top:8px">
                       📤 Выставить из сейфа (+${Math.min(10, inV)} шт., бесплатно)
                   </button>`
                : `<button onclick="issueMyShares('spo', 5)" style="width:100%;padding:12px;border-radius:10px;border:1px solid #0B0E11;background:transparent;color:#0B0E11;font-weight:bold;font-size:14px;cursor:pointer;margin-top:8px">
                       🏛 Допэмиссия (+5 шт. за ${spo5Cost} TRS • тариф ×3)
                   </button>`;

            cardEl.innerHTML = `
                <h2 style="margin:0 0 6px 0;color:#0B0E11">${member.avatar_url || '🚀'} ${member.nickname} (Ваш профиль)</h2>
                <p style="margin:0 0 10px 0;color:#1E2329;font-size:13px;line-height:1.4">
                    Курс: <b>${member.share_price || '10.0'} TRS</b> • Всего: <b>${totalS} шт.</b><br>
                    В стакане (на продаже): <b>${inM} шт.</b> • В сейфе: <b>${inV} шт.</b>
                </p>
                <div style="display:flex;gap:8px;margin-bottom:8px">
                    <input type="text" id="myWishInput" value="${(member.wish && member.wish !== 'Не задано' && member.wish !== 'Обеспечение не задано') ? member.wish.replace(/"/g, '&quot;') : ''}"
                           placeholder="Обещание (напр.: угощаю кофе)"
                           style="flex:2;padding:11px;border-radius:10px;border:1px solid #0B0E11;background:#FFFFFF;color:#0B0E11;font-size:14px;box-sizing:border-box">
                    <input type="number" id="myWishCostInput" min="1" max="50" value="${wCost}"
                           title="Максимум 50 акций"
                           style="flex:1;padding:11px;border-radius:10px;border:1px solid #0B0E11;background:#FFFFFF;color:#0B0E11;font-size:14px;text-align:center;box-sizing:border-box">
                </div>
                <div style="font-size:11px;color:#1E2329;margin-bottom:10px">Слева — обещание, справа — цена в акциях (от 1 до 50 шт.)</div>
                <button onclick="saveMyWish()" style="width:100%;padding:13px;border-radius:12px;border:none;background:#0B0E11;color:#F0B90B;font-weight:bold;font-size:15px;cursor:pointer">
                    💾 Сохранить обеспечение
                </button>
                ${issueBtnHtml}
            `;
        } else {
            const owned = member.owned_qty || 0;
            const wCost = member.wish_cost || 10;
            const inM = member.in_market ?? 20;
            cardEl.innerHTML = `
                <h2 style="margin:0 0 8px 0;color:#0B0E11">${member.avatar_url || '🚀'} ${member.nickname}</h2>
                <p style="margin:0 0 14px 0;color:#1E2329;font-size:14px;line-height:1.4">
                    🎁 <b>Обеспечение (за ${wCost} шт.):</b> ${member.wish || 'Не задано'}<br>
                    💰 <b>Цена 1 акции:</b> ${member.share_price || '10.0'} TRS • <b>В стакане:</b> ${inM} шт. • <b>У вас:</b> ${owned} шт.
                </p>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                    <button onclick="executeTrade('${member.telegram_id}', 'buy')" style="flex:1;padding:12px;border-radius:10px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;font-size:14px;cursor:pointer">
                        🟢 Купить (1 шт.)
                    </button>
                    <button onclick="executeTrade('${member.telegram_id}', 'sell')" style="flex:1;padding:12px;border-radius:10px;border:none;background:#F6465D;color:#FFFFFF;font-weight:bold;font-size:14px;cursor:pointer">
                        🔴 Продать (1 шт.)
                    </button>
                    <button onclick="executeTrade('${member.telegram_id}', 'redeem')" style="width:100%;padding:12px;border-radius:10px;border:none;background:#0B0E11;color:#F0B90B;font-weight:bold;font-size:14px;cursor:pointer;margin-top:4px">
                        🎁 Обналичить (нужно ${wCost} шт.)
                    </button>
                    <button onclick="quickDuelWithMember('${member.telegram_id}')" style="width:100%;padding:11px;border-radius:10px;border:1px solid #0B0E11;background:transparent;color:#0B0E11;font-weight:bold;font-size:14px;cursor:pointer;margin-top:4px">
    ⚔️ Вызвать на дуэль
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
