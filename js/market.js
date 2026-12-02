// Market tab logic — REAL TRADING, WISH COST, FRAMES & CUSTOM CURRENCY
let currentRoomCurrency = 'TRS';
let currentRoomTicker = 'TRS';

const pulseBar = document.getElementById('pulseBar');

function getFrameStyle(frame) {
    if (frame === 'blue') return 'border: 2px solid #3B82F6; box-shadow: 0 0 12px rgba(59,130,246,0.22);';
    if (frame === 'purple') return 'border: 2px solid #A855F7; box-shadow: 0 0 12px rgba(168,85,247,0.22);';
    if (frame === 'gold') return 'border: 2px solid #F0B90B; box-shadow: 0 0 14px rgba(240,185,11,0.3);';
    if (frame === 'ruby') return 'border: 2px solid #F6465D; box-shadow: 0 0 14px rgba(246,70,93,0.3);';
    if (frame === 'emerald') return 'border: 2px solid #0ECB81; box-shadow: 0 0 14px rgba(14,203,129,0.3);';
    return '';
}

async function loadMarketData(roomId) {
    const activeRoomId = roomId || currentRoomId || Number(localStorage.getItem('currentRoomId'));
    if (!activeRoomId) return;

    const tgId = getTgUserId();
    try {
        const data = await apiRequest(`/market/users?room_id=${activeRoomId}&telegramUserId=${tgId}`);
        const meta = data.room_meta || {};
        currentRoomCurrency = meta.curr || 'TRS';
        currentRoomTicker = (meta.ticker || 'TRS').toUpperCase();

        const balance = data.user?.balance ?? 1000;
        const balanceEl = document.getElementById('userBalance');
        if (balanceEl) balanceEl.textContent = `${balance} ${currentRoomCurrency}`;


        const members = data.members || [];
        const me = members.find(x => String(x.telegram_id) === String(tgId));
        if (me) {
            const sAv = document.getElementById('sideProfileAvatar');
            const sNm = document.getElementById('sideProfileName');
            const sBio = document.getElementById('sideProfileBio');
            if (sAv) sAv.textContent = me.avatar_url || '🚀';
            if (sNm) sNm.textContent = me.nickname || 'Игрок';
            if (sBio) sBio.textContent = me.bio || 'Статус не задан';

            const selAv = document.getElementById('profAvatarSel');
            const selFr = document.getElementById('profFrameSel');
            const inpBio = document.getElementById('profBioInput');
            if (selAv) selAv.value = me.avatar_url || '🚀';
            if (selFr) selFr.value = me.card_frame || 'default';
            if (inpBio) inpBio.value = me.bio || '';
        }

        const creatorBox = document.getElementById('roomCreatorSettingsBox');
        if (creatorBox) {
            const isRoomCreator = !meta.cid || String(meta.cid) === String(tgId);
            creatorBox.style.display = isRoomCreator ? 'block' : 'none';
            if (isRoomCreator) {
                const re = document.getElementById('roomEmojiInput');
                const rc = document.getElementById('roomCurrInput');
                const rt = document.getElementById('roomTickerInput');
                const rm = document.getElementById('roomMottoInput');
                if (re && document.activeElement !== re) re.value = meta.remoji || '🏛';
                if (rc && document.activeElement !== rc) rc.value = currentRoomCurrency;
                if (rt && document.activeElement !== rt) rt.value = currentRoomTicker;
                if (rm && document.activeElement !== rm) rm.value = meta.rmotto || '';
            }
        }

        const mText = (meta.rmotto || '').trim();
        const rEmoji = meta.remoji || '🏛';
        const topEmojiEl = document.getElementById('currentRoomEmoji');
        const topMottoEl = document.getElementById('currentRoomMotto');
        if (topEmojiEl) topEmojiEl.textContent = rEmoji;
        if (topMottoEl) {
            if (mText) {
                topMottoEl.textContent = `«${mText}»`;
                topMottoEl.style.display = 'block';
            } else {
                topMottoEl.style.display = 'none';
            }
        }

        const sideMottoEl = document.getElementById('sidebarRoomMotto');
        if (sideMottoEl) {
            if (mText) {
                sideMottoEl.textContent = `«${mText}»`;
                sideMottoEl.style.display = 'block';
            } else {
                sideMottoEl.style.display = 'none';
            }
        }

        const pulseText = data.pulse_text || '📈 Рынок открыт — торги идут!';

        if (pulseBar) pulseBar.innerHTML = `<span id="pulseValue">${pulseText}</span>`;
        const sheetPulseValue = document.getElementById('sheetPulseValue');
        if (sheetPulseValue) sheetPulseValue.textContent = pulseText;

        renderParticipants(members);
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

        const frameCss = getFrameStyle(m.card_frame);
        const bioHtml = m.bio ? `<div style="font-size:11px;color:var(--accent-gold);font-style:italic;margin-top:2px">«${m.bio}»</div>` : '';

        return `
        <article class="card participant-card" style="cursor:pointer;display:flex;justify-content:space-between;align-items:center;padding:16px;${frameCss}"
                 onclick='openBottomSheet(${JSON.stringify(m).replace(/'/g, "&apos;")})'>
            <div style="display:flex;align-items:center;gap:12px">
                <span style="font-size:32px">${m.avatar_url || '🚀'}</span>
                <div>
                    <div style="font-weight:bold;font-size:16px;color:var(--text-primary)">${m.nickname}${meBadge}</div>
                    ${bioHtml}
                    <div style="font-size:13px;color:var(--text-muted)">🎁 за ${wishCost} шт.: ${m.wish || 'Не задано'}</div>
                    ${ownedBadge}
                    ${getTrustBadge(m)}
                </div>
            </div>
            <div style="text-align:right">
                <div style="font-weight:bold;color:var(--accent-gold);font-size:16px">${m.share_price || '10.0'} ${currentRoomTicker}</div>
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

function toggleSidebarProfileEdit() {
    const f = document.getElementById('sideProfileForm');
    if (f) f.style.display = (f.style.display === 'none' || !f.style.display) ? 'block' : 'none';
}

function checkProFrameSelect(sel) {
    if (['gold', 'ruby', 'emerald'].includes(sel.value)) {
        alert('🔒 Золотая, Рубиновая и Изумрудная рамки скоро откроются в PRO-магазине (за коины на 1 биржу или за Telegram Stars ⭐ на все биржи)!');
        sel.value = 'default';
    }
}

async function saveMyProfileAPI() {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    const res = await apiRequest('/profile/update', 'POST', {
        telegramUserId: getTgUserId(),
        avatar_url: document.getElementById('profAvatarSel')?.value || '🚀',
        card_frame: document.getElementById('profFrameSel')?.value || 'default',
        bio: document.getElementById('profBioInput')?.value.trim() || ''
    });
    if (res.detail) return alert(res.detail);
    alert(res.message);
    toggleSidebarProfileEdit();
    await loadMarketData(activeRoomId);
}

function toggleRoomSettingsForm() {
    const body = document.getElementById('roomSettingsFormBody');
    const arrow = document.getElementById('roomSettingsArrow');
    if (!body) return;
    const isHidden = body.style.display === 'none' || !body.style.display;
    body.style.display = isHidden ? 'block' : 'none';
    if (arrow) arrow.textContent = isHidden ? '▴' : '▾';
}

async function saveRoomSettingsAPI() {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    const currName = document.getElementById('roomCurrInput')?.value.trim() || 'TRS';
    const rawTicker = document.getElementById('roomTickerInput')?.value.trim() || '';
    const res = await apiRequest('/rooms/settings', 'POST', {
        room_id: activeRoomId,
        telegramUserId: getTgUserId(),
        room_emoji: document.getElementById('roomEmojiInput')?.value.trim() || '🏛',
        currency_name: currName,
        currency_ticker: rawTicker || 'TRS',
        room_motto: document.getElementById('roomMottoInput')?.value.trim() || ''
    });
    if (res.detail) return alert(res.detail);
    alert(res.message);
    if (typeof getMyRooms === 'function' && typeof renderRoomList === 'function') {
        roomsList = await getMyRooms();
        renderRoomList();
    }
    await loadMarketData(activeRoomId);
}
