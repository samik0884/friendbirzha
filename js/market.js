// Market tab logic — REAL DATA INTEGRATION (MVP 1.1)
const pulseBar = document.getElementById('pulseBar');

/** Загрузка баланса, пульса и участников текущей комнаты */
async function loadMarketData(roomId) {
    const activeRoomId = roomId || currentRoomId || Number(localStorage.getItem('currentRoomId'));
    if (!activeRoomId) return;

    const tgId = getTgUserId();
    try {
        const data = await apiRequest(`/market/users?room_id=${activeRoomId}&telegramUserId=${tgId}`);

        // Обновляем баланс в шапке
        const balance = data.user?.balance ?? 1000;
        const balanceEl = document.getElementById('userBalance');
        if (balanceEl) balanceEl.textContent = `${balance} TRS`;

        // Обновляем пульс биржи
        const pulseText = data.pulse_text || '📈 Рынок открыт — торги идут!';
        if (pulseBar) {
            pulseBar.innerHTML = `<span id="pulseValue">${pulseText}</span>`;
        }
        const sheetPulseValue = document.getElementById('sheetPulseValue');
        if (sheetPulseValue) {
            sheetPulseValue.textContent = pulseText;
        }

        // Отрисовываем список участников комнаты
        renderParticipants(data.members || []);
    } catch (error) {
        console.error('Ошибка загрузки рынка:', error.message);
    }
}

/** Отрисовка карточек участников комнаты */
function renderParticipants(members) {
    const listEl = document.getElementById('participantsList');
    if (!listEl) return;

    if (!members.length) {
        listEl.innerHTML = '<p style="color:var(--text-muted)">Пока в комнате никого нет. Нажмите 📤 сверху, чтобы позвать друзей!</p>';
        return;
    }

    listEl.innerHTML = members.map(m => {
        const isMe = String(m.telegram_id) === String(getTgUserId());
        const meBadge = isMe ? ' <span style="font-size:12px;color:var(--accent-gold)">(Вы)</span>' : '';
        return `
        <article class="card participant-card" style="cursor:pointer;display:flex;justify-content:space-between;align-items:center;padding:16px"
                 onclick='openBottomSheet(${JSON.stringify(m).replace(/'/g, "&apos;")})'>
            <div style="display:flex;align-items:center;gap:12px">
                <span style="font-size:32px">${m.avatar_url || '🚀'}</span>
                <div>
                    <div style="font-weight:bold;font-size:16px;color:var(--text-primary)">${m.nickname}${meBadge}</div>
                    <div style="font-size:13px;color:var(--text-muted)">${m.wish || 'Обеспечение не задано'}</div>
                </div>
            </div>
            <div style="text-align:right">
                <div style="font-weight:bold;color:var(--accent-gold);font-size:16px">${m.share_price || '10.0'} TRS</div>
                <div style="font-size:12px;color:var(--accent-green)">▲ 0.0%</div>
            </div>
        </article>`;
    }).join('');
}
