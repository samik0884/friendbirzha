// Veksels, Duels & Events live board (MVP 1.1)
let roomMembersCache = [];

async function loadVekselsAndDuels() {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    const boardEl = document.getElementById('obligationsBoard');
    if (!activeRoomId || !boardEl) return;

    const tgId = String(getTgUserId());
    try {
        const [mData, vData] = await Promise.all([
            apiRequest(`/market/users?room_id=${activeRoomId}&telegramUserId=${tgId}`),
            apiRequest(`/veksels/list?room_id=${activeRoomId}`)
        ]);
        roomMembersCache = mData.members || [];
        fillSelectsWithMembers();
        renderObligationsBoard(vData, tgId);
    } catch (e) {
        console.error('Ошибка загрузки обязательств:', e);
    }
}

function fillSelectsWithMembers() {
    const tgId = String(getTgUserId());
    const others = roomMembersCache.filter(m => String(m.telegram_id) !== tgId);
    const optsHtml = others.map(m => `<option value="${m.telegram_id}">${m.avatar_url || '🚀'} ${m.nickname}</option>`).join('');

    const duelSel = document.getElementById('duelOpponentSelect');
    const vekselSel = document.getElementById('vekselDebtorSelect');
    if (duelSel) duelSel.innerHTML = optsHtml;
    if (vekselSel) {
        vekselSel.innerHTML = optsHtml + `<option value="guest">➕ Другой друг (отправить в Telegram)</option>`;
        toggleGuestNameInput();
    }
}

function toggleGuestNameInput() {
    const sel = document.getElementById('vekselDebtorSelect');
    const guestInput = document.getElementById('vekselGuestNameInput');
    if (!sel || !guestInput) return;
    guestInput.style.display = (sel.value === 'guest') ? 'block' : 'none';
}

function shareVekselInvite(vekselId, title) {
    const botUrl = 'https://' + 't.me/' + 'friendbirzha_bot?start=veksel_' + vekselId;
    const text = encodeURIComponent(`📜 Я зафиксировал наш вексель «${title}» на Бирже Друзей! Зайди по ссылке и подтверди:`);
    const shareUrl = 'https://' + 't.me/' + 'share/url?url=' + encodeURIComponent(botUrl) + '&text=' + text;

    try {
        navigator.clipboard?.writeText(botUrl);
    } catch (e) {}

    if (window.Telegram?.WebApp?.openTelegramLink) {
        window.Telegram.WebApp.openTelegramLink(shareUrl);
    } else {
        window.open(shareUrl, '_blank');
    }
}

function renderObligationsBoard(data, tgId) {
    const boardEl = document.getElementById('obligationsBoard');
    if (!boardEl) return;
    let html = '';

    // 1. Дуэли
    const duels = (data.duels || []).filter(d => d.status === 'pending' || d.status === 'active');
    if (duels.length) {
        html += `<h3 style="margin:16px 0 8px;color:var(--accent-gold)">⚔️ Активные дуэли (${duels.length})</h3>`;
        duels.forEach(d => {
            const isChallenger = String(d.challenger_id) === tgId;
            const isOpponent = String(d.opponent_id) === tgId;
            const bank = Math.round(Number(d.stake) * 2);
            const oppName = isChallenger ? d.opponent_name : d.challenger_name;
            let btns = '';

            if (d.status === 'pending' && isOpponent) {
                btns = `
                    <button onclick="actDuel(${d.id}, 'accept')" style="flex:1;padding:10px;border-radius:8px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;cursor:pointer">⚔️ Принять (-${d.stake} TRS)</button>
                    <button onclick="actDuel(${d.id}, 'decline')" style="padding:10px;border-radius:8px;border:none;background:#F6465D;color:#fff;font-weight:bold;cursor:pointer">✕</button>`;
            } else if (d.status === 'pending' && isChallenger) {
                btns = `<span style="font-size:12px;color:var(--text-muted)">⏳ Ожидаем подтверждения от ${d.opponent_name}...</span>`;
            } else if (d.status === 'active' && (isChallenger || isOpponent)) {
                btns = `
                    <button onclick="actDuel(${d.id}, '${isChallenger ? 'win_opponent' : 'win_challenger'}')" style="flex:1;padding:10px;border-radius:8px;border:none;background:#F0B90B;color:#0B0E11;font-weight:bold;cursor:pointer">🏆 Победил ${oppName}</button>
                    <button onclick="actDuel(${d.id}, 'draw')" style="padding:10px;border-radius:8px;border:1px solid var(--text-muted);background:transparent;color:var(--text-primary);cursor:pointer">🤝 Ничья (-4%)</button>`;
            }

            html += `
            <article class="card" style="padding:14px;margin-bottom:10px;border-left:4px solid #F0B90B">
                <div style="font-weight:bold;color:var(--text-primary)">⚔️ ${d.challenger_name} vs ${d.opponent_name} • Банк: <span style="color:#F0B90B">${bank} TRS</span></div>
                <div style="font-size:14px;color:var(--text-muted);margin:6px 0">Условие: «${d.condition}»</div>
                <div style="display:flex;gap:8px;margin-top:8px">${btns}</div>
            </article>`;
        });
    }

    // 2. Векселя (ожидающие подписи + активные)
    const veksels = data.veksels || [];
    if (veksels.length) {
        html += `<h3 style="margin:16px 0 8px;color:var(--accent-green)">📜 Долговые векселя (${veksels.length})</h3>`;
        veksels.forEach(v => {
            const isCreditor = String(v.creditor_id) === tgId;
            const isDebtor = String(v.debtor_id) === tgId;
            const isGuest = String(v.debtor_id).startsWith('guest_');
            const amtText = Number(v.amount_trs) > 0 ? ` (${v.amount_trs} TRS)` : '';
            let actionHtml = '';

            if (v.status === 'pending') {
                if (isDebtor) {
                    actionHtml = `
                        <div style="display:flex;gap:8px;margin-top:8px">
                            <button onclick="confirmVeksel(${v.id}, true)" style="flex:1;padding:8px 12px;border-radius:8px;border:none;background:#F0B90B;color:#0B0E11;font-weight:bold;cursor:pointer">✍️ Подтвердить долг</button>
                            <button onclick="confirmVeksel(${v.id}, false)" style="padding:8px 12px;border-radius:8px;border:none;background:#F6465D;color:#fff;font-weight:bold;cursor:pointer">✕</button>
                        </div>`;
                } else if (isGuest && isCreditor) {
                    actionHtml = `<button onclick="shareVekselInvite(${v.id}, '${v.title.replace(/'/g, '')}')" style="margin-top:8px;padding:8px 12px;border-radius:8px;border:none;background:#F0B90B;color:#0B0E11;font-weight:bold;cursor:pointer">📤 Отправить ссылку ${v.debtor_name}</button>`;
                } else {
                    actionHtml = `<div style="font-size:12px;color:var(--accent-gold);margin-top:6px">⏳ Ожидает подписи от ${v.debtor_name}...</div>`;
                }
            } else if (v.status === 'active' && isCreditor) {
                actionHtml = `<button onclick="closeVeksel(${v.id})" style="margin-top:8px;padding:8px 14px;border-radius:8px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;cursor:pointer">✅ Выполнено (закрыть)</button>`;
            }

            html += `
            <article class="card" style="padding:14px;margin-bottom:10px;border-left:4px solid ${v.status === 'pending' ? '#F0B90B' : '#0ECB81'}">
                <div style="font-weight:bold">${v.debtor_name} → должен ${v.creditor_name}${amtText}</div>
                <div style="font-size:14px;color:var(--text-muted);margin-top:4px">«${v.title}»</div>
                ${actionHtml}
            </article>`;
        });
    }

    // 3. Общие сборы
    const events = data.events || [];
    if (events.length) {
        html += `<h3 style="margin:16px 0 8px;color:var(--text-primary)">🎯 Общие сборы (${events.length})</h3>`;
        events.forEach(ev => {
            const isCreator = String(ev.creator_id) === tgId;
            const pinBadge = isCreator ? `<div style="color:#F0B90B;font-weight:bold;margin-top:4px">🔑 PIN для друзей: ${ev.pin_code}</div>` : '';
            html += `
            <article class="card" style="padding:14px;margin-bottom:10px">
                <div style="font-weight:bold">🎯 ${ev.title} (Организатор: ${ev.creator_name})</div>
                <div style="font-size:12px;color:var(--text-muted)">Отметились: ${ev.checkins || 0} чел. • Бонус +2% к курсу</div>
                ${pinBadge}
                <div style="display:flex;gap:8px;margin-top:8px">
                    <input type="text" id="pinInput_${ev.id}" maxlength="4" placeholder="4-значный PIN" style="width:120px;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:var(--bg-secondary);color:var(--text-primary)">
                    <button onclick="checkinEvent(${ev.id})" style="padding:8px 14px;border-radius:8px;border:none;background:#F0B90B;color:#0B0E11;font-weight:bold;cursor:pointer">Я пришёл!</button>
                </div>
            </article>`;
        });
    }

    if (!html) {
        html = '<p style="color:var(--text-muted);text-align:center;margin-top:20px">Пока нет активных дуэлей, векселей или сборов. Создайте первый выше!</p>';
    }
    boardEl.innerHTML = html;
}
async function createDuelAPI() {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    const opponentId = document.getElementById('duelOpponentSelect')?.value;
    const condition = document.getElementById('duelConditionInput')?.value.trim();
    const stake = Number(document.getElementById('duelStakeInput')?.value || 0);

    if (!opponentId || !condition || stake <= 0) {
        alert('Выберите соперника, введите условие спора и ставку в TRS!');
        return;
    }
    const res = await apiRequest('/duels/create', 'POST', {
        room_id: activeRoomId,
        challenger_id: getTgUserId(),
        opponent_id: opponentId,
        condition: condition,
        stake: stake
    });
    if (res.detail) return alert(res.detail);
    document.getElementById('duelConditionInput').value = '';
    window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
    alert('⚔️ Вызов на дуэль отправлен!');
    await loadVekselsAndDuels();
    if (typeof loadMarketData === 'function') await loadMarketData(activeRoomId);
}

async function actDuel(duelId, action) {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    const res = await apiRequest('/duels/action', 'POST', {
        duel_id: duelId,
        actor_id: getTgUserId(),
        action: action
    });
    if (res.detail) return alert(res.detail);
    if (res.message) alert(res.message);
    await loadVekselsAndDuels();
    if (typeof loadMarketData === 'function') await loadMarketData(activeRoomId);
}

async function createVekselAPI() {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    const debtorId = document.getElementById('vekselDebtorSelect')?.value;
    const guestName = document.getElementById('vekselGuestNameInput')?.value.trim() || 'Друг';
    const title = document.getElementById('vekselTitleInput')?.value.trim();
    const amount = Number(document.getElementById('vekselAmountInput')?.value || 0);

    if (!debtorId || !title) {
        alert('Напишите суть обязательства (например: Должен за кофе)!');
        return;
    }
    const res = await apiRequest('/veksels/create', 'POST', {
        room_id: activeRoomId,
        debtor_id: debtorId,
        guest_name: guestName,
        creditor_id: String(getTgUserId()),
        title: title,
        amount_trs: amount
    });
    if (res.detail) return alert(res.detail);
    document.getElementById('vekselTitleInput').value = '';
    if (document.getElementById('vekselGuestNameInput')) document.getElementById('vekselGuestNameInput').value = '';

    await loadVekselsAndDuels();
    if (res.is_guest && res.veksel_id) {
        shareVekselInvite(res.veksel_id, title);
    } else {
        alert('📜 Вексель отправлен другу на подтверждение!');
    }
}

async function confirmVeksel(vekselId, accept) {
    const res = await apiRequest('/veksels/confirm', 'POST', {
        veksel_id: vekselId,
        telegramUserId: getTgUserId(),
        accept: accept
    });
    if (res.detail) return alert(res.detail);
    if (res.message) alert(res.message);
    await loadVekselsAndDuels();
}

async function closeVeksel(vekselId) {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    const res = await apiRequest('/veksels/close', 'POST', {
        veksel_id: vekselId,
        telegramUserId: getTgUserId()
    });
    if (res.detail) return alert(res.detail);
    alert(res.message || '✅ Вексель закрыт!');
    await loadVekselsAndDuels();
    if (typeof loadMarketData === 'function') await loadMarketData(activeRoomId);
}

async function createEventAPI() {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    const title = document.getElementById('eventTitleInput')?.value.trim();
    if (!title) return alert('Введите название сбора!');
    const res = await apiRequest('/events/create', 'POST', {
        room_id: activeRoomId,
        creator_id: getTgUserId(),
        title: title
    });
    if (res.detail) return alert(res.detail);
    document.getElementById('eventTitleInput').value = '';
    alert(`🎯 Сбор создан! Ваш PIN-код для друзей: ${res.pin_code}`);
    await loadVekselsAndDuels();
}

async function checkinEvent(eventId) {
    const pin = document.getElementById(`pinInput_${eventId}`)?.value.trim();
    if (!pin) return alert('Введите 4-значный PIN-код!');
    const res = await apiRequest('/events/checkin', 'POST', {
        event_id: eventId,
        user_id: getTgUserId(),
        pin_code: pin
    });
    if (res.detail) return alert(res.detail);
    alert(res.message);
    await loadVekselsAndDuels();
}

function quickDuelWithMember(opponentId) {
    closeBottomSheet();
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    document.getElementById('vekselsTab').classList.add('active');
    loadVekselsAndDuels().then(() => {
        const sel = document.getElementById('duelOpponentSelect');
        if (sel) sel.value = String(opponentId);
        document.getElementById('duelConditionInput')?.focus();
    });
}
