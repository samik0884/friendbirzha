(function () {
    function supFetch(ep, method, body) {
        var opts = { method: method || 'GET', headers: { 'Content-Type': 'application/json' } };
        if (body) opts.body = JSON.stringify(body);
        return fetch(BASE_URL + ep, opts).then(function (r) {
            return r.json().then(function (d) {
                if (!r.ok) throw new Error(d.detail || ('Ошибка ' + r.status));
                return d;
            });
        });
    }

    function injectSupportUI() {
        var sidebar = document.getElementById('sidebar');
        if (sidebar && !document.getElementById('installBirzhaShortcutBtn')) {
            var instBtn = document.createElement('button');
            instBtn.id = 'installBirzhaShortcutBtn';
            instBtn.type = 'button';
            instBtn.innerHTML = '<span>📲</span><span>Вынести иконку на экран</span>';
            instBtn.style.cssText = 'width:calc(100% - 32px);margin:8px 16px 0 16px;padding:10px 12px;'
                + 'border-radius:12px;border:1px solid rgba(240,185,11,0.45);'
                + 'background:rgba(240,185,11,0.12);color:var(--accent-gold,#F0B90B);'
                + 'font-weight:bold;font-size:12px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px';

            var tg = window.Telegram && window.Telegram.WebApp;
            if (tg && typeof tg.checkHomeScreenStatus === 'function') {
                tg.checkHomeScreenStatus(function (status) {
                    if (status === 'added') {
                        instBtn.innerHTML = '<span>✅</span><span>Биржа установлена на экран</span>';
                        instBtn.style.color = 'var(--accent-green,#0ECB81)';
                        instBtn.style.borderColor = 'rgba(14,203,129,0.45)';
                    }
                });
            }
            instBtn.onclick = function () {
                if (typeof closeSidebar === 'function') closeSidebar();
                if (tg && typeof tg.addToHomeScreen === 'function') {
                    tg.addToHomeScreen();
                } else {
                    alert('📲 Чтобы вынести иконку на рабочий стол, нажми на три точки (⋮) в правом верхнем углу и выбери «Добавить на экран „Домой“».');
                }
            };
            sidebar.appendChild(instBtn);
        }

        if (sidebar && !document.getElementById('openSupportSidebarBtn')) {
            var btn = document.createElement('button');

            btn.id = 'openSupportSidebarBtn';
            btn.type = 'button';
            btn.innerHTML = '<span>ℹ️</span><span>Правила, пуши и связь</span>';
            btn.style.cssText = 'width:calc(100% - 32px);margin:10px 16px 16px 16px;padding:10px 12px;'
                + 'border-radius:12px;border:1px solid rgba(255,255,255,0.15);'
                + 'background:rgba(255,255,255,0.05);color:var(--text-muted);'
                + 'font-size:12px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px';
            btn.onclick = function () {
                if (typeof closeSidebar === 'function') closeSidebar();
                openSupportModal('rules');
            };
            sidebar.appendChild(btn);
        }

        if (!document.getElementById('supportModal')) {
            var m = document.createElement('div');
            m.id = 'supportModal';
            m.style.cssText = 'display:none;position:fixed;inset:0;z-index:9992;background:rgba(0,0,0,0.88);padding:14px;overflow-y:auto';
            m.innerHTML = [
                '<div style="max-width:460px;margin:14px auto;background:var(--card-bg,#161A1E);border:1px solid rgba(255,255,255,0.2);border-radius:20px;padding:16px;color:var(--text-primary,#fff)">',
                '  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">',
                '    <div style="font-weight:bold;font-size:17px;color:var(--accent-gold)">ℹ️ Правила, пуши и связь</div>',
                '    <button onclick="closeSupportModal()" style="padding:6px 12px;border-radius:8px;border:none;background:rgba(255,255,255,0.12);color:#fff;cursor:pointer">✕</button>',
                '  </div>',
                '  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:12px">',
                '    <button id="supTab_rules" onclick="switchSupportTab(\'rules\')" style="padding:8px 4px;border-radius:8px;border:none;font-weight:bold;font-size:12px;cursor:pointer">📜 Правила</button>',
                '    <button id="supTab_notify" onclick="switchSupportTab(\'notify\')" style="padding:8px 4px;border-radius:8px;border:none;font-weight:bold;font-size:12px;cursor:pointer">🔔 Пуши</button>',
                '    <button id="supTab_feedback" onclick="switchSupportTab(\'feedback\')" style="padding:8px 4px;border-radius:8px;border:none;font-weight:bold;font-size:12px;cursor:pointer">💬 Связь</button>',
                '  </div>',
                '  <div id="supportBody"></div>',
                '</div>'
            ].join('');
            document.body.appendChild(m);
        }
    }
    var curSupTab = 'rules';
    var supPrefs = { notify_enabled: true, terms_accepted: false };

    window.openSupportModal = function (tab) {
        injectSupportUI();
        curSupTab = tab || 'rules';
        var m = document.getElementById('supportModal');
        if (m) m.style.display = 'block';
        supFetch('/support/prefs?telegramUserId=' + getTgUserId())
            .then(function (d) { supPrefs = d; renderSupportBody(); })
            .catch(function () { renderSupportBody(); });
    };

    window.closeSupportModal = function () {
        var m = document.getElementById('supportModal');
        if (m) m.style.display = 'none';
    };

    window.switchSupportTab = function (tab) {
        curSupTab = tab;
        renderSupportBody();
    };

    function renderSupportBody() {
        ['rules', 'notify', 'feedback'].forEach(function (t) {
            var b = document.getElementById('supTab_' + t);
            if (b) {
                b.style.background = (t === curSupTab) ? '#F0B90B' : 'rgba(255,255,255,0.08)';
                b.style.color = (t === curSupTab) ? '#0B0E11' : 'var(--text-primary,#fff)';
            }
        });
        var body = document.getElementById('supportBody');
        if (!body) return;

        if (curSupTab === 'rules') {
            body.innerHTML = [
                '<div style="font-size:12px;line-height:1.45;color:var(--text-muted);max-height:58vh;overflow-y:auto;padding-right:4px">',
                '  <p style="margin-top:0"><b style="color:#fff">1. Возраст и развлекательный статус (18+):</b> Приложение «Биржа друзей» предназначено для пользователей старше 18 лет и носит исключительно игровой, развлекательный характер.</p>',
                '  <p><b style="color:#fff">2. Виртуальные единицы (не деньги):</b> Все коины, акции друзей, векселя, кредиты и игровые ставки являются внутриигровыми условными единицами. Они не имеют денежной стоимости, не являются ценными бумагами, электронными деньгами или азартной игрой и не подлежат обмену на реальные деньги или криптовалюту.</p>',
                '  <p><b style="color:#fff">3. Обещания и векселя:</b> Игроки самостоятельно и добровольно формулируют и исполняют шуточные или бытовые дружеские договорённости (кофе, угощение и т.п.). Администрация не выступает стороной таких договорённостей.</p>',
                '  <p><b style="color:#fff">4. Персональные данные (ФЗ-152):</b> Для работы приложения обрабатываются минимальные технические данные аккаунта Telegram (Telegram ID, имя, аватар и игровой прогресс). Данные используются только для функционирования сервиса, не передаются третьим лицам и могут быть удалены по запросу пользователя через вкладку «💬 Связь».</p>',
                '  <p><b style="color:#fff">5. Telegram Stars и реклама AdsGram:</b> Приобретение пакетов коинов за Telegram Stars является оплатой доступа к цифровому игровому контенту и возврату после зачисления не подлежит. В приложении может демонстрироваться реклама партнёрской сети AdsGram за добровольное вознаграждение; использование автокликеров и накрутка запрещены.</p>',
                '</div>',
                '<button onclick="acceptTermsAndPrefs(true)" style="width:100%;margin-top:10px;padding:11px;border-radius:10px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;cursor:pointer">' +
                (supPrefs.terms_accepted ? '✅ Вы приняли правила и соглашение' : '✅ Принимаю правила и соглашение') + '</button>'
            ].join('');
        

        } else if (curSupTab === 'notify') {
            body.innerHTML = [
                '<div style="font-size:13px;line-height:1.5;color:var(--text-muted);margin-bottom:12px">',
                '  <b style="color:#fff">Какие уведомления может присылать бот:</b>',
                '  <ul style="padding-left:18px;margin:6px 0">',
                '    <li>Покупка, продажа или обналичивание ваших акций друзьями;</li>',
                '    <li>Входящие вызовы на дуэль, парные игры и передача хода;</li>',
                '    <li>Выставление просроченного долга на 24-часовой аукцион;</li>',
                '    <li>Победа и зачисление призового банка «Турнира дня».</li>',
                '  </ul>',
                '  Бот не присылает сторонний рекламный спам и ставит паузы между однотипными событиями.',
                '</div>',
                '<label style="display:flex;align-items:center;gap:10px;padding:12px;border-radius:12px;background:rgba(255,255,255,0.06);cursor:pointer;margin-bottom:12px">',
                '  <input id="supNotifyChk" type="checkbox" ' + (supPrefs.notify_enabled ? 'checked' : '') + ' style="width:18px;height:18px">',
                '  <span style="font-size:13px;font-weight:bold">Согласен получать игровые пуши от бота</span>',
                '</label>',
                '<button onclick="saveNotifyChoice()" style="width:100%;padding:11px;border-radius:10px;border:none;background:#F0B90B;color:#0B0E11;font-weight:bold;cursor:pointer">💾 Сохранить настройку уведомлений</button>'
            ].join('');
        } else {
            body.innerHTML = [
                '<div style="font-size:12px;color:var(--text-muted);margin-bottom:8px">Нашли ошибку, есть идея для новой игры или вопрос по бирже? Напишите напрямую создателю:</div>',
                '<select id="supFbCat" style="width:100%;padding:10px;border-radius:10px;margin-bottom:8px;background:var(--bg-secondary);color:var(--text-primary);border:1px solid rgba(255,255,255,0.15)">',
                '  <option value="idea">💡 Предложить идею</option>',
                '  <option value="bug">🐞 Сообщить об ошибке</option>',
                '  <option value="question">❓ Задать вопрос</option>',
                '</select>',
                '<textarea id="supFbText" rows="4" placeholder="Опишите ситуацию или предложение..." style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;margin-bottom:10px;background:var(--bg-secondary);color:var(--text-primary);border:1px solid rgba(255,255,255,0.15)"></textarea>',
                '<button onclick="sendFeedbackMsg()" style="width:100%;padding:12px;border-radius:10px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;cursor:pointer">📩 Отправить сообщение</button>'
            ].join('');
        }
    }

    window.acceptTermsAndPrefs = function (accepted) {
        supPrefs.terms_accepted = accepted;
        supFetch('/support/prefs', 'POST', {
            telegramUserId: String(getTgUserId()),
            notify_enabled: supPrefs.notify_enabled,
            terms_accepted: true
        }).then(function () {
            alert('✅ Условия приняты! Приятной игры.');
            renderSupportBody();
        });
    };

    window.saveNotifyChoice = function () {
        var chk = document.getElementById('supNotifyChk');
        supPrefs.notify_enabled = chk ? chk.checked : true;
        supFetch('/support/prefs', 'POST', {
            telegramUserId: String(getTgUserId()),
            notify_enabled: supPrefs.notify_enabled,
            terms_accepted: true
        }).then(function () {
            alert(supPrefs.notify_enabled ? '🔔 Уведомления включены!' : '🔕 Игровые уведомления отключены.');
            closeSupportModal();
        });
    };

    window.sendFeedbackMsg = function () {
        var cat = document.getElementById('supFbCat')?.value || 'idea';
        var txt = document.getElementById('supFbText')?.value.trim() || '';
        var rid = currentRoomId || Number(localStorage.getItem('currentRoomId')) || 0;
        if (txt.length < 3) return alert('Напишите хотя бы пару слов!');
        supFetch('/support/feedback', 'POST', {
            telegramUserId: String(getTgUserId()),
            room_id: rid,
            category: cat,
            message: txt
        }).then(function (r) {
            alert(r.message);
            document.getElementById('supFbText').value = '';
            closeSupportModal();
        }).catch(function (e) { alert(e.message); });
    };

    document.addEventListener('DOMContentLoaded', injectSupportUI);
})();
// === Приветственное согласие 18+ и 152-ФЗ при первом входе ===
(function () {
    function checkFirstVisitConsent() {
        var uid = String(getTgUserId() || '');
        if (!uid || uid.indexOf('guest_') === 0) return;
        if (localStorage.getItem('fb_terms_ok_' + uid) === '1') return;

        fetch(BASE_URL + '/support/prefs?telegramUserId=' + uid)
            .then(function (r) { return r.json(); })
            .then(function (d) {
                if (d && d.terms_accepted) {
                    localStorage.setItem('fb_terms_ok_' + uid, '1');
                    return;
                }
                showConsentSheet(uid);
            })
            .catch(function () {});
    }

    function showConsentSheet(uid) {
        if (document.getElementById('firstConsentOverlay')) return;
        var ov = document.createElement('div');
        ov.id = 'firstConsentOverlay';
        ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.85);display:flex;align-items:flex-end;justify-content:center;padding:12px';

        var box = document.createElement('div');
        box.style.cssText = 'max-width:460px;width:100%;background:var(--card-bg,#161A1E);border:1px solid var(--accent-gold,#F0B90B);border-radius:20px;padding:18px;color:var(--text-primary,#fff);box-shadow:0 -8px 30px rgba(0,0,0,0.6)';
        box.innerHTML = [
            '<div style="font-weight:bold;font-size:17px;color:var(--accent-gold,#F0B90B);margin-bottom:8px">📜 Добро пожаловать в «Биржу друзей» (18+)</div>',
            '<div style="font-size:12px;line-height:1.45;color:var(--text-muted);margin-bottom:12px">',
            '  Нажимая кнопку ниже, вы подтверждаете, что вам исполнилось <b>18 лет</b>, принимаете ',
            '  <a href="#" onclick="event.preventDefault();openSupportModal(\'rules\');" style="color:#0ECB81;text-decoration:underline">Правила игры и Политику обработки ПДн (152-ФЗ)</a>, ',
            '  а также соглашаетесь получать игровые уведомления от бота (их можно отключить в меню).',
            '</div>',
            '<button id="acceptFirstConsentBtn" style="width:100%;padding:13px;border-radius:12px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;font-size:14px;cursor:pointer">✅ Принимаю (18+) и продолжаю</button>'
        ].join('');

        ov.appendChild(box);
        document.body.appendChild(ov);

        document.getElementById('acceptFirstConsentBtn').onclick = function () {
            localStorage.setItem('fb_terms_ok_' + uid, '1');
            ov.remove();
            fetch(BASE_URL + '/support/prefs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ telegramUserId: uid, notify_enabled: true, terms_accepted: true })
            }).catch(function () {});
        };
    }

    document.addEventListener('DOMContentLoaded', function () {
        setTimeout(checkFirstVisitConsent, 900);
    });
})();
