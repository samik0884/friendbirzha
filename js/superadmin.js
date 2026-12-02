(function () {
    let adminTab = 'stats';
    let adminCache = null;

    async function adminApiRequest(endpoint, method = 'GET', body = null) {
        const initData = window.Telegram?.WebApp?.initData || '';
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json',
                'X-Telegram-Init-Data': initData
            }
        };
        if (body) options.body = JSON.stringify(body);

        const res = await fetch(`${BASE_URL}${endpoint}`, options);
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || `Ошибка ${res.status}`);
        return data;
    }

    async function checkAndInjectAdminUI() {
        const initData = window.Telegram?.WebApp?.initData || '';
        if (!initData) return;

        try {
            adminCache = await adminApiRequest('/admin/overview');
        } catch (e) {
            return;
        }

        const sidebarEl = document.getElementById('sidebar');
        if (sidebarEl && !document.getElementById('openSuperAdminBtn')) {
            const btn = document.createElement('button');
            btn.id = 'openSuperAdminBtn';
            btn.type = 'button';
            btn.textContent = '🛡 Супер-админка';
            btn.style.cssText = 'width:100%;margin-top:12px;padding:12px;'
                + 'border-radius:12px;border:1px solid #F0B90B;'
                + 'background:rgba(240,185,11,0.15);color:#F0B90B;'
                + 'font-weight:bold;font-size:14px;cursor:pointer';
            btn.onclick = () => {
                if (typeof closeSidebar === 'function') closeSidebar();
                openSuperAdminModal();
            };
            sidebarEl.appendChild(btn);
        }

        if (!document.getElementById('superAdminModal')) {
            const modal = document.createElement('div');
            modal.id = 'superAdminModal';
            modal.style.cssText = 'display:none;position:fixed;inset:0;'
                + 'z-index:9999;background:rgba(0,0,0,0.85);'
                + 'padding:14px;overflow-y:auto';

            const box = document.createElement('div');
            box.style.cssText = 'max-width:480px;margin:20px auto;'
                + 'background:var(--card-bg,#161A1E);border:1px solid #F0B90B;'
                + 'border-radius:18px;padding:16px;color:var(--text-primary,#fff)';
            box.innerHTML = [
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">',
                '  <div><div style="font-weight:bold;font-size:17px;color:#F0B90B">🛡 Супер-админка</div>',
                '  <div style="font-size:11px;color:var(--text-muted)">Защищено Telegram initData</div></div>',
                '  <button onclick="closeSuperAdminModal()" style="padding:6px 12px;border-radius:8px;border:none;background:rgba(255,255,255,0.12);color:#fff;cursor:pointer">✕</button>',
                '</div>',
                '<div id="saToast" style="display:none;padding:10px;border-radius:10px;background:rgba(240,185,11,0.18);color:#F0B90B;font-size:12px;margin-bottom:10px"></div>',
                '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:14px">',
                '  <button id="saTab_stats" onclick="switchSuperAdminTab(\'stats\')" style="padding:8px 4px;border-radius:8px;border:none;font-weight:bold;font-size:12px;cursor:pointer">Обзор</button>',
                '  <button id="saTab_rooms" onclick="switchSuperAdminTab(\'rooms\')" style="padding:8px 4px;border-radius:8px;border:none;font-weight:bold;font-size:12px;cursor:pointer">Биржи</button>',
                '  <button id="saTab_wallet" onclick="switchSuperAdminTab(\'wallet\')" style="padding:8px 4px;border-radius:8px;border:none;font-weight:bold;font-size:12px;cursor:pointer">Баланс</button>',
                '  <button id="saTab_broadcast" onclick="switchSuperAdminTab(\'broadcast\')" style="padding:8px 4px;border-radius:8px;border:none;font-weight:bold;font-size:12px;cursor:pointer">Рассылка</button>',
                '</div>',
                '<div id="superAdminBody" style="font-size:13px">Загрузка...</div>'
            ].join('');
            modal.appendChild(box);
            document.body.appendChild(modal);
        }
    }
    function showSaToast(msg) {
        const el = document.getElementById('saToast');
        if (!el) return;
        el.textContent = msg;
        el.style.display = 'block';
        setTimeout(() => { el.style.display = 'none'; }, 4000);
    }

    function updateTabButtons() {
        ['stats', 'rooms', 'wallet', 'broadcast'].forEach(t => {
            const btn = document.getElementById(`saTab_${t}`);
            if (!btn) return;
            btn.style.background = (t === adminTab) ? '#F0B90B' : 'rgba(255,255,255,0.08)';
            btn.style.color = (t === adminTab) ? '#0B0E11' : 'var(--text-primary,#fff)';
        });
    }

    function makeField(labelText, id, type, placeholder, defaultVal) {
        const wrap = document.createElement('div');
        wrap.style.marginBottom = '8px';
        const lbl = document.createElement('div');
        lbl.textContent = labelText;
        lbl.style.cssText = 'font-size:12px;color:var(--text-muted);margin-bottom:4px';
        const inp = document.createElement(type === 'textarea' ? 'textarea' : 'input');
        inp.id = id;
        if (type !== 'textarea') inp.type = type;
        else inp.rows = 4;
        inp.placeholder = placeholder;
        if (defaultVal) inp.value = defaultVal;
        inp.style.cssText = 'width:100%;box-sizing:border-box;padding:10px;border-radius:10px;'
            + 'border:1px solid rgba(255,255,255,0.15);background:var(--bg-secondary);color:var(--text-primary)';
        wrap.appendChild(lbl);
        wrap.appendChild(inp);
        return wrap;
    }

    function renderSuperAdminTab() {
        updateTabButtons();
        const body = document.getElementById('superAdminBody');
        if (!body) return;
        body.innerHTML = '';

        if (adminTab === 'stats') {
            if (!adminCache) { body.textContent = 'Загрузка...'; return; }
            const s = adminCache.stats || {};
            const usersHtml = (adminCache.users || []).map(u =>
                `<div onclick="saFillWallet('','${u.telegram_id}')" style="cursor:pointer;display:flex;justify-content:space-between;padding:8px;border-radius:8px;background:rgba(255,255,255,0.05);margin-bottom:5px">`
                + `<span>${u.nickname} ${u.username ? '(@' + u.username + ')' : ''}</span>`
                + `<span style="color:#F0B90B;font-family:monospace">${u.telegram_id}</span></div>`
            ).join('');

            body.innerHTML = [
                '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px">',
                `  <div style="padding:10px;border-radius:10px;background:rgba(255,255,255,0.06)"><div style="font-size:11px;color:var(--text-muted)">Игроков</div><div style="font-size:20px;font-weight:bold">${s.users ?? 0}</div></div>`,
                `  <div style="padding:10px;border-radius:10px;background:rgba(255,255,255,0.06)"><div style="font-size:11px;color:var(--text-muted)">Бирж</div><div style="font-size:20px;font-weight:bold">${s.rooms ?? 0}</div></div>`,
                `  <div style="padding:10px;border-radius:10px;background:rgba(255,255,255,0.06)"><div style="font-size:11px;color:var(--text-muted)">Векселей</div><div style="font-size:20px;font-weight:bold">${s.veksels ?? 0}</div></div>`,
                `  <div style="padding:10px;border-radius:10px;background:rgba(255,255,255,0.06)"><div style="font-size:11px;color:var(--text-muted)">Ставок</div><div style="font-size:20px;font-weight:bold">${s.bets ?? 0}</div></div>`,
                '</div>',
                '<button onclick="saTriggerBackup()" style="width:100%;padding:11px;border-radius:10px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;cursor:pointer;margin-bottom:12px">🗄 Скачать бэкап БД в Telegram</button>',
                '<div style="font-size:12px;color:var(--text-muted);margin-bottom:6px">Последние игроки (нажмите для выбора):</div>',
                `<div style="max-height:190px;overflow-y:auto">${usersHtml}</div>`
            ].join('');
        } else if (adminTab === 'rooms') {
            const rooms = adminCache?.rooms || [];
            body.innerHTML = '<div style="max-height:320px;overflow-y:auto">' + rooms.map(r =>
                `<div style="padding:10px;border-radius:10px;background:rgba(255,255,255,0.05);margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:8px">`
                + `<div style="min-width:0"><div style="font-weight:bold">#${r.id} ${r.room_emoji} ${r.name}</div>`
                + `<div style="font-size:11px;color:var(--text-muted)">Участников: ${r.members_count} • Банк: ${Math.round(r.total_balance)} ${r.currency_name}</div></div>`
                + `<div style="display:flex;gap:6px;flex-shrink:0">`
                + `<button onclick="saFillWallet('${r.id}','')" style="padding:6px 8px;border-radius:7px;border:none;background:#F0B90B;color:#0B0E11;font-weight:bold;font-size:11px;cursor:pointer">+Баланс</button>`
                + `<button onclick="saDeleteRoom(${r.id},'${String(r.name).replace(/'/g, '')}')" style="padding:6px 8px;border-radius:7px;border:none;background:#F6465D;color:#fff;font-weight:bold;font-size:11px;cursor:pointer">Удалить</button>`
                + `</div></div>`
            ).join('') + '</div>';
        } else if (adminTab === 'wallet') {
            body.appendChild(makeField('ID Биржи (room_id)', 'saRoomId', 'number', 'Например: 3', ''));
            body.appendChild(makeField('Telegram ID игрока', 'saUserId', 'text', 'Например: 123456789', ''));
            body.appendChild(makeField('Сумма (+/-)', 'saDelta', 'number', '1000 или -500', '1000'));
            const btn = document.createElement('button');
            btn.textContent = '💰 Применить изменение баланса';
            btn.onclick = saAdjustWallet;
            btn.style.cssText = 'width:100%;margin-top:6px;padding:12px;border-radius:10px;border:none;background:#F0B90B;color:#0B0E11;font-weight:bold;cursor:pointer';
            body.appendChild(btn);
        } else if (adminTab === 'broadcast') {
            body.appendChild(makeField('Текст рассылки всем игрокам (HTML)', 'saBroadcastText', 'textarea', 'Введите сообщение...', ''));
            const btn = document.createElement('button');
            btn.textContent = '📢 Отправить всем пользователям';
            btn.onclick = saSendBroadcast;
            btn.style.cssText = 'width:100%;margin-top:6px;padding:12px;border-radius:10px;border:none;background:#F0B90B;color:#0B0E11;font-weight:bold;cursor:pointer';
            body.appendChild(btn);
        }
    }
    window.openSuperAdminModal = async function () {
        const modal = document.getElementById('superAdminModal');
        if (modal) modal.style.display = 'block';
        renderSuperAdminTab();
        try {
            adminCache = await adminApiRequest('/admin/overview');
            renderSuperAdminTab();
        } catch (e) {
            const body = document.getElementById('superAdminBody');
            if (body) body.textContent = '❌ ' + e.message;
        }
    };

    window.closeSuperAdminModal = function () {
        const modal = document.getElementById('superAdminModal');
        if (modal) modal.style.display = 'none';
    };

    window.switchSuperAdminTab = function (tab) {
        adminTab = tab;
        renderSuperAdminTab();
    };

    window.saFillWallet = function (rId, uId) {
        adminTab = 'wallet';
        renderSuperAdminTab();
        if (rId) document.getElementById('saRoomId').value = rId;
        if (uId) document.getElementById('saUserId').value = uId;
    };

    window.saAdjustWallet = async function () {
        const room_id = Number(document.getElementById('saRoomId')?.value);
        const user_id = String(document.getElementById('saUserId')?.value || '').trim();
        const delta = Number(document.getElementById('saDelta')?.value);
        if (!room_id || !user_id || !delta) return showSaToast('Заполните все поля');

        try {
            const res = await adminApiRequest('/admin/wallet/adjust', 'POST', { room_id, user_id, delta });
            showSaToast('✅ Новый баланс: ' + res.new_balance);
            if (typeof loadMarketData === 'function' && currentRoomId) await loadMarketData(currentRoomId);
            adminCache = await adminApiRequest('/admin/overview');
        } catch (e) {
            showSaToast('❌ ' + e.message);
        }
    };

    window.saDeleteRoom = async function (room_id, name) {
        if (!confirm(`Удалить биржу «${name}» (#${room_id}) безвозвратно?`)) return;
        try {
            await adminApiRequest('/admin/room/delete', 'POST', { room_id });
            showSaToast(`🗑 Биржа #${room_id} удалена`);
            adminCache = await adminApiRequest('/admin/overview');
            renderSuperAdminTab();
        } catch (e) {
            showSaToast('❌ ' + e.message);
        }
    };

    window.saTriggerBackup = async function () {
        try {
            await adminApiRequest('/admin/backup', 'POST');
            showSaToast('🗄 Бэкап БД отправлен вам в Telegram!');
        } catch (e) {
            showSaToast('❌ ' + e.message);
        }
    };

    window.saSendBroadcast = async function () {
        const text = document.getElementById('saBroadcastText')?.value.trim();
        if (!text) return showSaToast('Введите текст рассылки');
        if (!confirm('Отправить сообщение всем пользователям бота?')) return;
        try {
            const res = await adminApiRequest('/admin/broadcast', 'POST', { text });
            showSaToast(`📢 Отправлено: ${res.sent}, ошибок: ${res.failed}`);
            document.getElementById('saBroadcastText').value = '';
        } catch (e) {
            showSaToast('❌ ' + e.message);
        }
    };

    document.addEventListener('DOMContentLoaded', checkAndInjectAdminUI);
})();
// === Вкладка «Банк и AdsGram» в Супер-админке ===
(function () {
    var origOpen = window.openSuperAdminModal;
    window.openSuperAdminModal = function () {
        if (origOpen) origOpen();
        var tabsRow = document.getElementById('saTab_broadcast')?.parentElement;
        if (tabsRow && !document.getElementById('saTab_bank')) {
            tabsRow.style.gridTemplateColumns = 'repeat(5, 1fr)';
            var b = document.createElement('button');
            b.id = 'saTab_bank';
            b.type = 'button';
            b.textContent = '🏦 Банк';
            b.style.cssText = 'padding:8px 2px;border-radius:8px;border:none;font-weight:bold;font-size:11px;cursor:pointer;background:rgba(255,255,255,0.08);color:var(--text-primary,#fff)';
            b.onclick = function () { openAdminBankTab(); };
            tabsRow.appendChild(b);
        }
    };

    var origSwitch = window.switchSuperAdminTab;
    window.switchSuperAdminTab = function (tab) {
        var bBtn = document.getElementById('saTab_bank');
        if (bBtn) {
            bBtn.style.background = 'rgba(255,255,255,0.08)';
            bBtn.style.color = 'var(--text-primary,#fff)';
        }
        if (origSwitch) origSwitch(tab);
    };

    window.openAdminBankTab = function () {
        ['stats', 'rooms', 'wallet', 'broadcast'].forEach(function (t) {
            var el = document.getElementById('saTab_' + t);
            if (el) { el.style.background = 'rgba(255,255,255,0.08)'; el.style.color = 'var(--text-primary,#fff)'; }
        });
        var bBtn = document.getElementById('saTab_bank');
        if (bBtn) { bBtn.style.background = '#F0B90B'; bBtn.style.color = '#0B0E11'; }

        var body = document.getElementById('superAdminBody');
        if (!body) return;
        body.textContent = 'Загрузка настроек Банка...';

        var initData = (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || '';
        fetch(BASE_URL + '/admin/bank/config', {
            headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': initData }
        })
        .then(function (r) { return r.json(); })
        .then(function (res) {
            var c = res.config || {};
            var fields = [
                ['adsgram_block_id', 'AdsGram Block ID (число из кабинета)'],
                ['ad_pack_reward', 'Награда за 3 рекламы (коинов)'],
                ['ads_per_pack', 'Кол-во роликов в серии (3)'],
                ['ad_cooldown_sec', 'Антифрод-пауза между роликами (сек)'],
                ['ad_daily_cap', 'Макс. роликов в сутки на игрока'],
                ['stars_p1_coins', 'Пакет 1: коинов'],
                ['stars_p1_price', 'Пакет 1: цена в Stars'],
                ['stars_p2_coins', 'Пакет 2: коинов'],
                ['stars_p2_price', 'Пакет 2: цена в Stars'],
                ['stars_p3_coins', 'Пакет 3: коинов'],
                ['stars_p3_price', 'Пакет 3: цена в Stars'],
                ['loan_max', 'Макс. сумма кредита'],
                ['loan_interest_pct', 'Процент по кредиту (%)'],
                ['loan_days', 'Срок кредита (дней)']
            ];
            body.innerHTML = '';
            fields.forEach(function (f) {
                var row = document.createElement('div');
                row.style.marginBottom = '7px';
                var lbl = document.createElement('div');
                lbl.textContent = f[1];
                lbl.style.cssText = 'font-size:11px;color:var(--text-muted);margin-bottom:2px';
                var inp = document.createElement('input');
                inp.id = 'sabank_' + f[0];
                inp.value = c[f[0]] !== undefined ? c[f[0]] : '';
                inp.style.cssText = 'width:100%;box-sizing:border-box;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,0.15);background:var(--bg-secondary);color:var(--text-primary);font-size:13px';
                row.appendChild(lbl);
                row.appendChild(inp);
                body.appendChild(row);
            });
            var saveBtn = document.createElement('button');
            saveBtn.textContent = '💾 Сохранить настройки Банка';
            saveBtn.style.cssText = 'width:100%;margin-top:8px;padding:12px;border-radius:10px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;cursor:pointer';
            saveBtn.onclick = function () {
                var newCfg = {};
                fields.forEach(function (f) {
                    newCfg[f[0]] = document.getElementById('sabank_' + f[0]).value.trim();
                });
                fetch(BASE_URL + '/admin/bank/config', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': initData },
                    body: JSON.stringify({ config: newCfg })
                }).then(function () {
                    var t = document.getElementById('saToast');
                    if (t) { t.textContent = '✅ Настройки Банка и AdsGram сохранены!'; t.style.display = 'block'; }
                });
            };
            body.appendChild(saveBtn);
        });
    };
})();
// === Отображение результатов голосования за Командные игры в Супер-админке ===
(function () {
    var origOpen2 = window.openSuperAdminModal;
    window.openSuperAdminModal = function () {
        if (origOpen2) origOpen2();
        var initData = (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || '';
        fetch(BASE_URL + '/admin/votes', {
            headers: { 'Content-Type': 'application/json', 'X-Telegram-Init-Data': initData }
        })
        .then(function (r) { return r.json(); })
        .then(function (v) {
            var modalBox = document.querySelector('#superAdminModal > div');
            if (!modalBox) return;
            var old = document.getElementById('saVotesBanner');
            if (old) old.remove();
            var banner = document.createElement('div');
            banner.id = 'saVotesBanner';
            banner.style.cssText = 'padding:8px 10px;border-radius:10px;background:rgba(14,203,129,0.12);border:1px solid rgba(14,203,129,0.35);font-size:12px;margin-bottom:10px;display:flex;justify-content:space-between';
            banner.innerHTML = '<span>🎭 Голоса за Мафию/Монополию:</span><b>👍 ' + (v.yes || 0) + '  |  👎 ' + (v.no || 0) + '</b>';
            var body = document.getElementById('superAdminBody');
            if (body) modalBox.insertBefore(banner, body);
        })
        .catch(function () {});
    };
})();
