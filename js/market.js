// Market tab logic — REAL TRADING, WISH COST & SPO (MVP 1.1)
const pulseBar = document.getElementById('pulseBar');

async function loadMarketData(roomId) {
    const activeRoomId = roomId || currentRoomId || Number(localStorage.getItem('currentRoomId'));
    if (!activeRoomId) return;

    const tgId = getTgUserId();
    try {
        const data = await apiRequest(`/market/users?room_id=${activeRoomId}&telegramUserId=${tgId}`);

        const balance = data.user?.balance ?? 1000;
        const balanceEl = document.getElementById('userBalance');
        if (balanceEl) balanceEl.textContent = `${balance} TRS`;

        const pulseText = data.pulse_text || '📈 Рынок открыт — торги идут!';
        if (pulseBar) pulseBar.innerHTML = `<span id="pulseValue">${pulseText}</span>`;
        const sheetPulseValue = document.getElementById('sheetPulseValue');
        if (sheetPulseValue) sheetPulseValue.textContent = pulseText;

        renderParticipants(data.members || []);
    } catch (error) {
        console.error('Ошибка загрузки рынка:', error.message);
    }
}

function renderParticipants(members) {
    const listEl = document.getElementById('participantsList');
    if (!listEl) return;

    if (!members.length) {
        listEl.innerHTML = '<p style="color:var(--text-muted)">Пока в комнате никого нет. Нажмите 📤 сверху, чтобы позвать друзей!</p>';
        return;
    }

    listEl.innerHTML = members.map(m => {
        const isMe = String(m.telegram_id) === String(getTgUserId());
        const meBadge = isMe ? ' <span style="font-size:12px;color:var(--accent-gold)">(Вы • настроить)</span>' : '';
        const wishCost = m.wish_cost || 10;
        const ownedBadge = (!isMe && m.owned_qty > 0)
            ? `<div style="font-size:12px;color:var(--accent-gold);margin-top:2px">В портфеле: ${m.owned_qty} шт. • В стакане: ${m.in_market ?? 20} шт.</div>`
            : `<div style="font-size:11px;color:var(--text-muted);margin-top:2px">В стакане: ${m.in_market ?? 20} из ${m.total_supply ?? 100} шт.</div>`;

        const pct = Number(m.change_pct || 0);
        const pctColor = pct >= 0 ? 'var(--accent-green)' : 'var(--accent-red)';
        const pctArrow = pct >= 0 ? '▲' : '▼';

        return `
        <article class="card participant-card" style="cursor:pointer;display:flex;justify-content:space-between;align-items:center;padding:16px"
                 onclick='openBottomSheet(${JSON.stringify(m).replace(/'/g, "&apos;")})'>
            <div style="display:flex;align-items:center;gap:12px">
                <span style="font-size:32px">${m.avatar_url || '🚀'}</span>
                <div>
                    <div style="font-weight:bold;font-size:16px;color:var(--text-primary)">${m.nickname}${meBadge}</div>
                    <div style="font-size:13px;color:var(--text-muted)">🎁 за ${wishCost} шт.: ${m.wish || 'Не задано'}</div>
                    ${ownedBadge}
                    ${getTrustBadge(m)}
                </div>
  
            </div>
            <div style="text-align:right">
                <div style="font-weight:bold;color:var(--accent-gold);font-size:16px">${m.share_price || '10.0'} TRS</div>
                <div style="font-size:12px;color:${pctColor}">${pctArrow} ${Math.abs(pct)}%</div>
            </div>
        </article>`;
    }).join('');
}

async function executeTrade(issuerId, action) {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    const tgId = getTgUserId();
    try {
        const res = await apiRequest('/market/trade', 'POST', {
            room_id: activeRoomId,
            telegramUserId: tgId,
            issuer_id: String(issuerId),
            action: action,
            quantity: 1
        });
        if (res.detail) {
            alert(res.detail);
            window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('error');
            return;
        }
        window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
        if (action === 'redeem' && res.message) alert(res.message);
        closeBottomSheet();
        await loadMarketData(activeRoomId);
    } catch (e) {
        alert('Ошибка сделки: ' + e.message);
    }
}

async function saveMyWish() {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    const tgId = getTgUserId();
    const input = document.getElementById('myWishInput');
    const costInput = document.getElementById('myWishCostInput');
    const wishText = input ? input.value.trim() : '';
    const wishCost = costInput ? Math.max(1, Math.min(50, Number(costInput.value) || 10)) : 10;

    if (!wishText) {
        alert('Напишите, на что можно обменять ваши акции (например: чашка кофе)');
        return;
    }
    try {
        const res = await apiRequest('/market/wish', 'POST', {
            room_id: activeRoomId,
            telegramUserId: tgId,
            wish: wishText,
            wish_cost: wishCost
        });
        if (res.detail) {
            alert(res.detail);
            return;
        }
        window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
        closeBottomSheet();
        await loadMarketData(activeRoomId);
    } catch (e) {
        alert('Ошибка сохранения: ' + e.message);
    }
}

async function issueMyShares(mode, amount) {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    const tgId = getTgUserId();
    try {
        const res = await apiRequest('/market/issue', 'POST', {
            room_id: activeRoomId,
            telegramUserId: tgId,
            amount: amount,
            mode: mode
        });
        if (res.detail) {
            alert(res.detail);
            window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('error');
            return;
        }
        window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
        alert(res.message);
        closeBottomSheet();
        await loadMarketData(activeRoomId);
    } catch (e) {
        alert('Ошибка выпуска: ' + e.message);
    }
}
function getTrustBadge(m) {
    const done = Number(m.done_count || 0);
    const active = Number(m.active_debts || 0);
    let label = '🆕 Стажёр';
    let color = 'var(--text-muted)';
    if (done >= 7) { label = `👑 Легенда (${done})`; color = '#F0B90B'; }
    else if (done >= 3) { label = `🛡️ Профи (${done})`; color = '#0ECB81'; }
    else if (done >= 1) { label = `🤝 Игрок (${done})`; color = '#60A5FA'; }

    const activeStr = active > 0 ? ` • <span style="color:#F0B90B">⏳ Долгов: ${active}</span>` : '';
    return `<div style="font-size:11px;margin-top:4px;color:${color};font-weight:600">${label}${activeStr}</div>`;
}
