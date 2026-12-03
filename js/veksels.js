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
    }
}
function toggleGuestNameInput() {
    const sel = document.getElementById('vekselDebtorSelect');
    const guestInput = document.getElementById('vekselGuestNameInput');
    if (!sel || !guestInput) return;
    guestInput.style.display = (sel.value === 'guest') ? 'block' : 'none';
}

function shareVekselInvite(vekselId, title) {
    if (window.Telegram?.WebApp?.switchInlineQuery) {
        window.Telegram.WebApp.switchInlineQuery(`veksel_${vekselId}`, ['users', 'groups']);
        return;
    }
    const botUrl = 'https://' + 't.me/' + 'friendbirzha_bot?start=veksel_' + vekselId;
    navigator.clipboard?.writeText(botUrl);
    alert(`Ссылка на вексель скопирована:\n${botUrl}`);
}

function renderObligationsBoard(data, tgId) {
    const boardEl = document.getElementById('obligationsBoard');
    if (!boardEl) return;
    let html = '';

    // 0. Тотализатор (ставки Да/Нет)
    const bets = data.bets || [];
    if (bets.length) {
        html += `<h3 style="margin:8px 0;color:var(--text-primary)">🎲 Тотализатор (${bets.length})</h3>`;
        bets.forEach(b => {
            const isCreator = String(b.creator_id) === tgId;
            const myStake = b.stakes_map && b.stakes_map[tgId];
            let actionHtml = '';
            if (myStake) {
                const sLabel = myStake.side === 'yes' ? '✅ ДА' : '❌ НЕТ';
                actionHtml = `<div style="font-size:13px;color:var(--accent-gold);margin-top:6px">Ваша ставка: <b>${myStake.amount} ${currentRoomTicker || 'TRS'}</b> на ${sLabel}</div>`;
            } else {
                actionHtml = `
                    <div style="display:flex;gap:6px;margin-top:8px">
                        <input type="number" id="betStake_${b.id}" value="50" min="1" style="width:85px;padding:8px;border-radius:8px">
                        <button onclick="placeBetStake(${b.id}, 'yes')" style="flex:1;padding:8px;border-radius:8px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;cursor:pointer">✅ ДА</button>
                        <button onclick="placeBetStake(${b.id}, 'no')" style="flex:1;padding:8px;border-radius:8px;border:none;background:#F6465D;color:#fff;font-weight:bold;cursor:pointer">❌ НЕТ</button>
                    </div>`;
            }
            const resolveHtml = isCreator ? `
                <div style="display:flex;gap:8px;margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.08)">
                    <button onclick="resolveBet(${b.id}, 'yes')" style="flex:1;padding:7px;border-radius:8px;border:1px solid #0ECB81;background:transparent;color:#0ECB81;font-size:12px;cursor:pointer">Итог: Победило ДА</button>
                    <button onclick="resolveBet(${b.id}, 'no')" style="flex:1;padding:7px;border-radius:8px;border:1px solid #F6465D;background:transparent;color:#F6465D;font-size:12px;cursor:pointer">Итог: Победило НЕТ</button>
                </div>` : '';

            html += `
            <article class="card board-item" data-kind="bet" style="padding:14px;margin-bottom:10px;border-left:4px solid #A855F7">
                <div style="font-weight:bold">🎲 ${b.question}</div>
                <div style="font-size:12px;color:var(--text-muted);margin-top:2px">Автор: ${b.creator_name} • Комиссия биржи: 10% 🔥</div>
                <div style="display:flex;justify-content:space-between;margin-top:6px;font-size:13px">
                    <span style="color:var(--accent-green)">✅ ДА: <b>${b.yes_pool} ${currentRoomTicker || 'TRS'}</b></span>
                    <span style="color:var(--accent-red)">❌ НЕТ: <b>${b.no_pool} ${currentRoomTicker || 'TRS'}</b></span>
                </div>
                ${actionHtml}
                ${resolveHtml}
            </article>`;
        });
    }
async function createBetAPI() {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    const question = document.getElementById('betQuestionInput')?.value.trim();
    const side = document.getElementById('betMySideSelect')?.value || 'yes';
    const amount = Number(document.getElementById('betAmountInput')?.value || 0);
    if (!question || amount <= 0) return alert('Введите вопрос и размер ставки!');
    const res = await apiRequest('/bets/create', 'POST', {
        room_id: activeRoomId, creator_id: getTgUserId(), question, side, amount
    });
    if (res.detail) return alert(res.detail);
    document.getElementById('betQuestionInput').value = '';
    openObligationsTab();
    if (typeof loadMarketData === 'function') await loadMarketData(activeRoomId);
}

async function placeBetStake(betId, side) {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    const amount = Number(document.getElementById(`betStake_${betId}`)?.value || 0);
    if (amount <= 0) return alert(`Укажите ставку в ${currentRoomTicker || 'TRS'}!`);

    const res = await apiRequest('/bets/stake', 'POST', {
        bet_id: betId, user_id: getTgUserId(), side, amount
    });
    if (res.detail) return alert(res.detail);
    alert(res.message);
    await loadVekselsAndDuels();
    if (typeof loadMarketData === 'function') await loadMarketData(activeRoomId);
}

async function resolveBet(betId, winnerSide) {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    if (!confirm('Подвести итог тотализатора и выплатить банк победителям (минус 10% комиссии)?')) return;
    const res = await apiRequest('/bets/resolve', 'POST', {
        bet_id: betId, actor_id: getTgUserId(), winner_side: winnerSide
    });
    if (res.detail) return alert(res.detail);
    alert(res.message);
    await loadVekselsAndDuels();
    if (typeof loadMarketData === 'function') await loadMarketData(activeRoomId);
}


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
                    <button onclick="actDuel(${d.id}, 'accept')" style="flex:1;padding:10px;border-radius:8px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;cursor:pointer">⚔️ Принять (-${d.stake} ${currentRoomTicker || 'TRS'})</button>
                    <button onclick="actDuel(${d.id}, 'decline')" style="padding:10px;border-radius:8px;border:none;background:#F6465D;color:#fff;font-weight:bold;cursor:pointer">✕</button>`;
            } else if (d.status === 'pending' && isChallenger) {
                btns = `<span style="font-size:12px;color:var(--text-muted)">⏳ Ожидаем подтверждения от ${d.opponent_name}...</span>`;
            } else if (d.status === 'active' && (isChallenger || isOpponent)) {
                btns = `
                    <button onclick="actDuel(${d.id}, '${isChallenger ? 'win_opponent' : 'win_challenger'}')" style="flex:1;padding:10px;border-radius:8px;border:none;background:#F0B90B;color:#0B0E11;font-weight:bold;cursor:pointer">🏆 Победил ${oppName}</button>
                    <button onclick="actDuel(${d.id}, 'draw')" style="padding:10px;border-radius:8px;border:1px solid var(--text-muted);background:transparent;color:var(--text-primary);cursor:pointer">🤝 Ничья (-4%)</button>`;
            }
            
            html += `
            <article class="card board-item" data-kind="duel" style="padding:14px;margin-bottom:10px;border-left:4px solid #F0B90B">

                <div style="font-weight:bold;color:var(--text-primary)">⚔️ ${d.challenger_name} vs ${d.opponent_name} • Банк: <span style="color:#F0B90B">${bank} ${currentRoomTicker || 'TRS'}</span></div>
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
            const amtText = Number(v.amount_trs) > 0 ? ` (${v.amount_trs} ${currentRoomTicker || 'TRS'})` : '';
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

            const vKind = String(v.title || '').startsWith('🎁') ? 'obligation' : 'veksel';
            html += `
            <article class="card board-item" data-kind="${vKind}" style="padding:14px;margin-bottom:10px;border-left:4px solid ${v.status === 'pending' ? '#F0B90B' : '#0ECB81'}">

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
        const now = new Date();
        events.forEach(ev => {
            const isHost = String(ev.creator_id) === tgId;
            const isPendingHost = String(ev.pending_host_id) === tgId;
            const myStatus = (ev.rsvp_map && ev.rsvp_map[tgId]) || 'none';
            const startDt = ev.event_time ? new Date(ev.event_time) : null;
            const started = !startDt || isNaN(startDt.getTime()) || now >= startDt;
            const timeStr = startDt && !isNaN(startDt.getTime())
                ? startDt.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
                : 'Сейчас';
            const goingStr = (ev.going_list && ev.going_list.length) ? ev.going_list.join(', ') : 'Пока никого';

            let controlsHtml = '';
            if (isPendingHost) {
                controlsHtml = `
                    <div style="background:rgba(240,185,11,0.15);padding:10px;border-radius:8px;margin-top:8px">
                        <div style="font-size:13px;color:var(--accent-gold);margin-bottom:6px">👑 Вам передают права организатора!</div>
                        <div style="display:flex;gap:8px">
                            <button onclick="hostEventAction(${ev.id}, 'accept_host')" style="flex:1;padding:8px;border-radius:8px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;cursor:pointer">✅ Подтвердить</button>
                            <button onclick="hostEventAction(${ev.id}, 'decline_host')" style="padding:8px 12px;border-radius:8px;border:none;background:#F6465D;color:#fff;cursor:pointer">✕</button>
                        </div>
                    </div>`;
            } else if (isHost) {
                const others = roomMembersCache.filter(m => String(m.telegram_id) !== tgId);
                const opts = others.map(m => `<option value="${m.telegram_id}">${m.nickname}</option>`).join('');
                const pinBtnStyle = started
                    ? 'background:#F0B90B;color:#0B0E11;cursor:pointer'
                    : 'background:rgba(255,255,255,0.1);color:var(--text-muted);cursor:not-allowed';
                const transferHtml = opts ? `
                    <div style="display:flex;gap:6px;margin-top:8px">
                        <select id="transferSel_${ev.id}" style="flex:1;padding:8px;border-radius:8px;background:var(--bg-secondary);color:var(--text-primary);border:1px solid rgba(255,255,255,0.15)">${opts}</select>
                        <button onclick="transferEventHost(${ev.id})" style="padding:8px 10px;border-radius:8px;border:1px solid var(--accent-gold);background:transparent;color:var(--accent-gold);font-size:12px;cursor:pointer">👑 Назначить другого</button>
                    </div>` : '';

                controlsHtml = `
                    <button onclick="hostEventAction(${ev.id}, 'reveal_pin')" style="width:100%;margin-top:8px;padding:10px;border-radius:8px;border:none;font-weight:bold;${pinBtnStyle}">
                        🔑 Показать PIN-код ${started ? `(+100 ${currentRoomTicker || 'TRS'} и +2%)` : '(доступно после старта)'}

                    </button>
                    ${transferHtml}`;
            } else if (myStatus === 'checked_in') {
                controlsHtml = `<div style="margin-top:8px;color:var(--accent-green);font-weight:bold;font-size:13px">✅ Вы подтвердили присутствие (+2% к курсу)</div>`;
            } else if (myStatus === 'going') {
                controlsHtml = `
                    <div style="display:flex;gap:8px;margin-top:8px">
                        <button onclick="clickArrived(${ev.id}, ${started})" style="flex:1;padding:9px;border-radius:8px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;cursor:pointer">📍 Я пришёл</button>
                        <button onclick="rsvpEvent(${ev.id}, 'cancel_going')" style="padding:9px 10px;border-radius:8px;border:none;background:#F6465D;color:#fff;font-size:12px;cursor:pointer">✕ У меня не получилось</button>
                    </div>
                    <div id="pinBox_${ev.id}" style="display:none;margin-top:8px;gap:8px">
                        <input type="text" id="pinInput_${ev.id}" maxlength="4" placeholder="4-значный PIN" style="width:120px;padding:8px;border-radius:8px;border:1px solid var(--accent-gold);background:var(--bg-secondary);color:var(--text-primary)">
                        <button onclick="checkinEvent(${ev.id})" style="padding:8px 14px;border-radius:8px;border:none;background:#F0B90B;color:#0B0E11;font-weight:bold;cursor:pointer">Ввести</button>
                    </div>`;
            } else if (myStatus === 'declined') {
                controlsHtml = `
                    <button onclick="rsvpEvent(${ev.id}, 'not_leaving')" style="width:100%;margin-top:8px;padding:9px;border-radius:8px;border:1px solid var(--accent-gold);background:transparent;color:var(--accent-gold);font-weight:bold;cursor:pointer">
                        🍻 Я друзей не бросаю
                    </button>
                    <div id="pinBox_${ev.id}" style="display:none;margin-top:8px;gap:8px">
                        <input type="text" id="pinInput_${ev.id}" maxlength="4" placeholder="4-значный PIN" style="width:120px;padding:8px;border-radius:8px;border:1px solid var(--accent-gold);background:var(--bg-secondary);color:var(--text-primary)">
                        <button onclick="checkinEvent(${ev.id})" style="padding:8px 14px;border-radius:8px;border:none;background:#F0B90B;color:#0B0E11;font-weight:bold;cursor:pointer">Ввести</button>
                    </div>`;
            } else {
                controlsHtml = `
                    <div style="display:flex;gap:8px;margin-top:8px">
                        <button onclick="rsvpEvent(${ev.id}, 'going')" style="flex:1;padding:9px;border-radius:8px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;cursor:pointer">✅ Я приду</button>
                        <button onclick="rsvpEvent(${ev.id}, 'declined')" style="flex:1;padding:9px;border-radius:8px;border:1px solid var(--text-muted);background:transparent;color:var(--text-primary);cursor:pointer">❌ Не приду</button>
                    </div>`;
            }

            html += `
            <article class="card board-item" data-kind="event" style="padding:14px;margin-bottom:10px;border-left:4px solid #3B82F6">

                <div style="font-weight:bold">🎯 ${ev.title}</div>
                <div style="font-size:12px;color:var(--text-muted);margin-top:2px">🕒 Начало: <b>${timeStr}</b> • Организатор: ${ev.creator_name}</div>
                <div style="font-size:13px;color:var(--text-primary);margin-top:6px">👥 Подписались: <b>${goingStr}</b></div>
                ${controlsHtml}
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
        alert(`Выберите соперника, введите условие спора и ставку в ${currentRoomTicker || 'TRS'}!`);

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
    openObligationsTab();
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
    const title = document.getElementById('vekselTitleInput')?.value.trim();
    const amount = Number(document.getElementById('vekselAmountInput')?.value || 0);

    if (!debtorId || !title) {
        alert('Напишите суть обязательства (например: Должен за кофе)!');
        return;
    }

    const res = await apiRequest('/veksels/create', 'POST', {
        room_id: activeRoomId,
        debtor_id: debtorId,
        guest_name: 'Друг из Telegram',
        creditor_id: String(getTgUserId()),
        title: title,
        amount_trs: amount
    });

    if (res.detail) return alert(res.detail);
    document.getElementById('vekselTitleInput').value = '';

    openObligationsTab();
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
    const rawTime = document.getElementById('eventTimeInput')?.value || '';
    if (!title || !rawTime) return alert('Укажите описание сбора и дату/время начала!');
    const isoTime = new Date(rawTime).toISOString();

    const res = await apiRequest('/events/create', 'POST', {
        room_id: activeRoomId,
        creator_id: getTgUserId(),
        title: title,
        event_time_iso: isoTime
    });
    if (res.detail) return alert(res.detail);
    document.getElementById('eventTitleInput').value = '';
    document.getElementById('eventTimeInput').value = '';
    alert('🎯 Сбор создан и отправлен участникам!');
    openObligationsTab();
}

function clickArrived(eventId, started) {
    if (!started) {
        alert('⏳ Сбор ещё не начался! Вы сможете подтвердить явку по PIN-коду после времени старта.');
        return;
    }
    const box = document.getElementById(`pinBox_${eventId}`);
    if (box) box.style.display = 'flex';
}

async function rsvpEvent(eventId, action) {
    const res = await apiRequest('/events/rsvp', 'POST', {
        event_id: eventId,
        user_id: getTgUserId(),
        action: action
    });
    if (res.detail) return alert(res.detail);
    if (res.open_pin) {
        const box = document.getElementById(`pinBox_${eventId}`);
        if (box) box.style.display = 'flex';
        return;
    }
    if (res.message && action === 'not_leaving') alert(res.message);
    await loadVekselsAndDuels();
}

async function hostEventAction(eventId, action) {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    const res = await apiRequest('/events/host', 'POST', {
        event_id: eventId,
        actor_id: getTgUserId(),
        action: action
    });
    if (res.detail) return alert(res.detail);
    if (res.message) alert(res.message);
    await loadVekselsAndDuels();
    if (typeof loadMarketData === 'function') await loadMarketData(activeRoomId);
}

async function transferEventHost(eventId) {
    const targetId = document.getElementById(`transferSel_${eventId}`)?.value;
    if (!targetId) return;
    const res = await apiRequest('/events/host', 'POST', {
        event_id: eventId,
        actor_id: getTgUserId(),
        target_user_id: targetId,
        action: 'transfer'
    });
    if (res.detail) return alert(res.detail);
    if (res.message) alert(res.message);
    await loadVekselsAndDuels();
}

async function checkinEvent(eventId) {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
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
    if (typeof loadMarketData === 'function') await loadMarketData(activeRoomId);
}
        // === НОВАЯ ГЛАВНАЯ: ПЕРЕКЛЮЧАТЕЛЬ БИРЖ, ФИЛЬТР ИНСТРУМЕНТОВ И ЧАТ-ЛЕНТА ===
function toggleRoomsModal() {
    const m = document.getElementById('roomsModal');
    if (!m) return;
    m.style.display = (m.style.display === 'none' || !m.style.display) ? 'block' : 'none';
}

function toggleHomeView() {
    const block = document.getElementById('homeMembersBlock');
    const btn = document.getElementById('btnShowMembers');
    if (!block) return;
    const isHidden = block.style.display === 'none';
    block.style.display = isHidden ? 'block' : 'none';
    if (btn) {
        btn.style.border = isHidden ? '2px solid var(--accent-gold)' : '1px solid rgba(255,255,255,0.08)';
    }
}

function openObligationsTab() {
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    document.getElementById('vekselsTab')?.classList.add('active');
    loadVekselsAndDuels();
}

function backToHomeTab() {
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    document.getElementById('marketTab')?.classList.add('active');
    loadRoomFeed();
}

function toggleCreateBox(boxId) {
    const target = document.getElementById(boxId);
    if (!target) return;
    const wasVisible = target.style.display === 'block';
    document.querySelectorAll('.create-box').forEach(b => b.style.display = 'none');
    target.style.display = wasVisible ? 'none' : 'block';
}

function applyInstrumentFilter() {
    const val = document.getElementById('instrumentFilterSelect')?.value || 'all';
    document.querySelectorAll('.board-item').forEach(el => {
        const k = el.dataset.kind || 'all';
        el.style.display = (val === 'all' || val === k) ? 'block' : 'none';
    });
}

let lastFeedHash = '';
let feedPollTimer = null;

async function loadRoomFeed(forceScroll = false) {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    const listEl = document.getElementById('roomFeedList');
    if (!activeRoomId || !listEl) return;
    try {
        const res = await apiRequest(`/room/feed?room_id=${activeRoomId}`);
        const msgs = res.messages || [];
        const newHash = msgs.map(m => `${m.id}:${m.text}`).join('|');

        if (newHash === lastFeedHash && !forceScroll) return;
        lastFeedHash = newHash;

        if (!msgs.length) {
            listEl.innerHTML = '<div style="color:var(--text-muted);font-size:12px;text-align:center">Лента пока пуста. Напишите первое сообщение!</div>';
            return;
        }
        listEl.innerHTML = msgs.map(m => {
            const isSys = m.kind === 'system';
            const bg = isSys ? 'rgba(240,185,11,0.12)' : 'rgba(128,128,128,0.12)';
            const authorColor = isSys ? 'var(--accent-gold)' : 'var(--accent-green)';
            return `<div style="background:${bg};padding:8px 10px;border-radius:10px;font-size:13px">
                <span style="color:${authorColor};font-weight:bold">${m.author_name}</span>
                <span style="color:var(--text-muted);font-size:11px;margin-left:6px">${m.time_str || ''}</span>
                <div style="margin-top:2px;color:var(--text-primary)">${m.text}</div>
            </div>`;
        }).join('');
        listEl.scrollTop = listEl.scrollHeight;
    } catch (e) {}
}

async function sendFeedMessage() {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    const inp = document.getElementById('feedChatInput');
    const txt = inp ? inp.value.trim() : '';
    if (!txt || !activeRoomId) return;
    inp.value = '';
    await apiRequest('/room/feed', 'POST', {
        room_id: activeRoomId,
        telegramUserId: getTgUserId(),
        text: txt
    });
    await loadRoomFeed(true);
}

// Автообновление чата каждые 3 секунды, когда открыта главная вкладка
function startLiveFeedPolling() {
    if (feedPollTimer) clearInterval(feedPollTimer);
    let tick = 0;
    feedPollTimer = setInterval(() => {
        if (document.hidden) return;
        const marketTab = document.getElementById('marketTab');
        if (marketTab && marketTab.classList.contains('active')) {
            loadRoomFeed(false);
            tick++;
            if (tick % 4 === 0 && typeof loadMarketData === 'function' && currentRoomId) {
                loadMarketData(currentRoomId);
            }
        }
    }, 3000);
}

document.addEventListener('DOMContentLoaded', startLiveFeedPolling);
async function createBetAPI() {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    const question = document.getElementById('betQuestionInput')?.value.trim();
    const side = document.getElementById('betMySideSelect')?.value || 'yes';
    const amount = Number(document.getElementById('betAmountInput')?.value || 0);
    if (!question || amount <= 0) return alert('Введите вопрос и размер ставки!');
    const res = await apiRequest('/bets/create', 'POST', {
        room_id: activeRoomId, creator_id: getTgUserId(), question, side, amount
    });
    if (res.detail) return alert(res.detail);
    document.getElementById('betQuestionInput').value = '';
    openObligationsTab();
    if (typeof loadMarketData === 'function') await loadMarketData(activeRoomId);
}

async function placeBetStake(betId, side) {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    const amount = Number(document.getElementById(`betStake_${betId}`)?.value || 0);
    if (amount <= 0) return alert(`Укажите ставку в ${currentRoomTicker || 'TRS'}!`);

    const res = await apiRequest('/bets/stake', 'POST', {
        bet_id: betId, user_id: getTgUserId(), side, amount
    });
    if (res.detail) return alert(res.detail);
    alert(res.message);
    await loadVekselsAndDuels();
    if (typeof loadMarketData === 'function') await loadMarketData(activeRoomId);
}

async function resolveBet(betId, winnerSide) {
    const activeRoomId = currentRoomId || Number(localStorage.getItem('currentRoomId'));
    if (!confirm('Подвести итог тотализатора и выплатить банк победителям (минус 10% комиссии)?')) return;
    const res = await apiRequest('/bets/resolve', 'POST', {
        bet_id: betId, actor_id: getTgUserId(), winner_side: winnerSide
    });
    if (res.detail) return alert(res.detail);
    alert(res.message);
    await loadVekselsAndDuels();
    if (typeof loadMarketData === 'function') await loadMarketData(activeRoomId);
}
