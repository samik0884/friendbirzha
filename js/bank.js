(function () {
    var bankState = null;
    var adCooldownTimer = null;

    function getTzOffset() {
        return new Date().getTimezoneOffset();
    }

    function bankFetch(endpoint, method, body) {
        var opts = {
            method: method || 'GET',
            headers: { 'Content-Type': 'application/json' }
        };
        if (body) opts.body = JSON.stringify(body);
        return fetch(BASE_URL + endpoint, opts).then(function (r) {
            return r.json().then(function (d) {
                if (!r.ok) throw new Error(d.detail || ('Ошибка ' + r.status));
                return d;
            });
        });
    }

    function injectBankUI() {
        var sidebar = document.getElementById('sidebar');
        if (sidebar && !document.getElementById('openBankSidebarBtn')) {
            var btn = document.createElement('button');
            btn.id = 'openBankSidebarBtn';
            btn.type = 'button';
            btn.innerHTML = '<span>🏦</span><span>Банк биржи</span>';
            btn.style.cssText = 'width:calc(100% - 32px);margin:10px 16px 0 16px;padding:11px 12px;'
                + 'border-radius:12px;border:1px solid rgba(240,185,11,0.5);'
                + 'background:rgba(240,185,11,0.12);color:var(--accent-gold);'
                + 'font-weight:bold;font-size:13px;cursor:pointer;'
                + 'display:flex;align-items:center;justify-content:center;gap:8px';
            btn.onclick = function () {
                if (typeof closeSidebar === 'function') closeSidebar();
                openBankModal();
            };
            var nav = document.getElementById('tabNav');
            if (nav) sidebar.insertBefore(btn, nav);
            else sidebar.appendChild(btn);
        }

        var balEl = document.getElementById('userBalance');
        if (balEl) {
            balEl.style.cursor = 'pointer';
            balEl.title = 'Открыть Банк биржи';
            balEl.onclick = openBankModal;
        }

        if (!document.getElementById('bankModal')) {
            var modal = document.createElement('div');
            modal.id = 'bankModal';
            modal.style.cssText = 'display:none;position:fixed;inset:0;z-index:9990;background:rgba(0,0,0,0.85);padding:14px;overflow-y:auto';
            modal.innerHTML = [
                '<div style="max-width:460px;margin:16px auto;background:var(--card-bg,#161A1E);border:1px solid var(--accent-gold);border-radius:20px;padding:16px;color:var(--text-primary,#fff)">',
                '  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">',
                '    <div><div style="font-weight:bold;font-size:18px;color:var(--accent-gold)">🏦 Банк биржи</div>',
                '    <div id="bankBalSub" style="font-size:12px;color:var(--text-muted)">Баланс: ...</div></div>',
                '    <button onclick="closeBankModal()" style="padding:6px 12px;border-radius:8px;border:none;background:rgba(255,255,255,0.12);color:#fff;cursor:pointer">✕</button>',
                '  </div>',
                '  <div id="bankBody">Загрузка...</div>',
                '</div>'
            ].join('');
            document.body.appendChild(modal);
        }

        if (!document.getElementById('lowFundsModal')) {
            var lf = document.createElement('div');
            lf.id = 'lowFundsModal';
            lf.style.cssText = 'display:none;position:fixed;inset:0;z-index:9995;background:rgba(0,0,0,0.8);padding:20px';
            lf.innerHTML = [
                '<div style="max-width:380px;margin:22vh auto;background:var(--card-bg,#161A1E);border:1px solid #F0B90B;border-radius:18px;padding:18px;text-align:center;color:var(--text-primary,#fff)">',
                '  <div style="font-size:32px;margin-bottom:6px">💸</div>',
                '  <div style="font-weight:bold;font-size:16px;color:#F0B90B;margin-bottom:6px">Недостаточно средств!</div>',
                '  <div id="lowFundsText" style="font-size:13px;color:var(--text-muted);margin-bottom:14px">У вас не хватает средств на эту операцию. Можете заглянуть в Банк биржи!</div>',
                '  <div style="display:flex;gap:8px">',
                '    <button onclick="closeLowFundsModal();openBankModal();" style="flex:2;padding:11px;border-radius:10px;border:none;background:#F0B90B;color:#0B0E11;font-weight:bold;cursor:pointer">🏦 Банк биржи</button>',
                '    <button onclick="closeLowFundsModal()" style="flex:1;padding:11px;border-radius:10px;border:none;background:rgba(255,255,255,0.1);color:#fff;cursor:pointer">Закрыть</button>',
                '  </div>',
                '</div>'
            ].join('');
            document.body.appendChild(lf);
        }

        // Перехват стандартных alert о нехватке средств
        var origAlert = window.alert;
        window.alert = function (msg) {
            var s = String(msg || '');
            if (s.toLowerCase().indexOf('недостаточно') !== -1 || s.toLowerCase().indexOf('не хватает') !== -1) {
                showLowFundsModal(s);
                return;
            }
            origAlert(msg);
        };
    }

    window.showLowFundsModal = function (msg) {
        var el = document.getElementById('lowFundsModal');
        var tx = document.getElementById('lowFundsText');
        if (tx && msg) tx.textContent = msg + ' — загляните в Банк биржи!';
        if (el) el.style.display = 'block';
    };

    window.closeLowFundsModal = function () {
        var el = document.getElementById('lowFundsModal');
        if (el) el.style.display = 'none';
    };
    function renderBankModal() {
        var body = document.getElementById('bankBody');
        var sub = document.getElementById('bankBalSub');
        if (!body || !bankState) return;
        var tk = bankState.ticker || 'TRS';
        if (sub) sub.textContent = 'Ваш баланс: ' + bankState.balance + ' ' + tk;

        var pkgsHtml = (bankState.packages || []).map(function (p) {
            return '<button onclick="bankBuyStars(\'' + p.id + '\')" style="padding:10px 6px;border-radius:12px;border:1px solid rgba(240,185,11,0.4);background:rgba(240,185,11,0.08);color:var(--text-primary);cursor:pointer;text-align:center">' +
                '<div style="font-weight:bold;font-size:15px;color:#F0B90B">+' + p.coins + ' ' + tk + '</div>' +
                '<div style="margin-top:4px;font-size:12px;font-weight:bold;color:#0ECB81">' + p.stars + ' ⭐</div>' +
                '</button>';
        }).join('');

        var sl = bankState.slot || {};
        var gd = bankState.guard || {};
        var adDisabled = sl.claimed || sl.name === 'night' || gd.wait_sec > 0 || gd.daily_used >= gd.daily_cap;
        var adSubLine = sl.claimed
            ? ('✅ Получено! Следующий слот в ' + sl.next_time)
            : (gd.wait_sec > 0 ? ('⏳ Антифрод-пауза: ' + gd.wait_sec + ' сек.') : (sl.progress + ' / ' + sl.target + '  •  Награда: +' + sl.reward + ' ' + tk));

        var ln = bankState.active_loan;
        var lcfg = bankState.loan_cfg || { max_amount: 300, interest_pct: 20, days: 3 };
        var loanHtml = '';

        if (!ln) {
            loanHtml = [
                '<div style="font-weight:bold;font-size:14px;margin-bottom:6px">💳 Взять кредит (до ' + lcfg.max_amount + ' ' + tk + ' под ' + lcfg.interest_pct + '% на ' + lcfg.days + ' дн.)</div>',
                '<div style="display:flex;gap:8px;align-items:center">',
                '  <input id="bankLoanAmt" type="number" min="50" max="' + lcfg.max_amount + '" value="150" style="width:100px;padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,0.15);background:var(--bg-secondary);color:var(--text-primary)">',
                '  <button onclick="bankTakeLoan()" style="flex:1;padding:11px;border-radius:10px;border:none;background:#3B82F6;color:#fff;font-weight:bold;cursor:pointer">💳 Взять кредит</button>',
                '</div>'
            ].join('');
        } else {
            var stBadge = ln.status === 'for_sale' ? '🚨 Просрочен (выставлен на продажу на 24ч!)' : (ln.status === 'defaulted' ? '⛔ Санкции: -10% к курсу акций!' : '⏳ Активный займ');
            var adRepayBtn = (ln.status === 'defaulted' || ln.status === 'for_sale')
                ? '<button onclick="bankWatchAd(\'repay_loan\')" ' + (gd.wait_sec > 0 ? 'disabled' : '') + ' style="width:100%;margin-top:8px;padding:10px;border-radius:10px;border:1px solid #F0B90B;background:rgba(240,185,11,0.12);color:#F0B90B;font-weight:bold;cursor:pointer">🎬 Отработать долг за рекламу (осталось ~' + ln.ads_needed + ' роликов)</button>'
                : '';
            loanHtml = [
                '<div style="font-weight:bold;color:#F6465D;margin-bottom:4px">' + stBadge + '</div>',
                '<div style="font-size:13px;margin-bottom:8px">Остаток долга: <b>' + ln.remaining_due + ' ' + tk + '</b></div>',
                '<button onclick="bankRepayLoan()" style="width:100%;padding:10px;border-radius:10px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;cursor:pointer">💸 Погасить долг (' + ln.remaining_due + ' ' + tk + ')</button>',
                adRepayBtn
            ].join('');
        }

        body.innerHTML = [
            '<div style="font-size:12px;color:var(--text-muted);margin-bottom:6px">⭐ Мгновенное пополнение за Telegram Stars:</div>',
            '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px">' + pkgsHtml + '</div>',
            '<button onclick="bankWatchAd(\'slot\')" ' + (adDisabled ? 'disabled' : '') + ' style="width:100%;padding:14px 12px;border-radius:14px;border:none;background:' + (adDisabled ? 'rgba(255,255,255,0.08)' : 'linear-gradient(135deg,#0ECB81,#059669)') + ';color:' + (adDisabled ? 'var(--text-muted)' : '#0B0E11') + ';cursor:' + (adDisabled ? 'not-allowed' : 'pointer') + ';text-align:center;margin-bottom:14px">',
            '  <div style="font-weight:bold;font-size:15px">🎬 ' + (sl.label || 'Рекламный бонус') + '</div>',
            '  <div style="font-size:13px;font-weight:bold;margin-top:4px">' + adSubLine + '</div>',
            '</button>',
            '<div style="padding:12px;border-radius:14px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08)">' + loanHtml + '</div>'
        ].join('');

        if (adCooldownTimer) clearInterval(adCooldownTimer);
        if (gd.wait_sec > 0) {
            adCooldownTimer = setInterval(function () {
                if (!bankState || !bankState.guard) return;
                bankState.guard.wait_sec = Math.max(0, bankState.guard.wait_sec - 1);
                if (bankState.guard.wait_sec === 0) clearInterval(adCooldownTimer);
                renderBankModal();
            }, 1000);
        }
    }

    window.openBankModal = function () {
        injectBankUI();
        var m = document.getElementById('bankModal');
        if (m) m.style.display = 'block';
        var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
        if (!rid) return;
        bankFetch('/bank/info?room_id=' + rid + '&telegramUserId=' + getTgUserId() + '&tz_offset=' + getTzOffset())
            .then(function (d) { bankState = d; renderBankModal(); })
            .catch(function (e) { document.getElementById('bankBody').textContent = '❌ ' + e.message; });
    };

    window.closeBankModal = function () {
        if (adCooldownTimer) clearInterval(adCooldownTimer);
        var m = document.getElementById('bankModal');
        if (m) m.style.display = 'none';
    };

    window.bankWatchAd = function (mode) {
        var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
        var sendStep = function () {
            bankFetch('/bank/ad-step', 'POST', { room_id: rid, telegramUserId: String(getTgUserId()), tz_offset: getTzOffset(), mode: mode })
                .then(function (res) {
                    if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.HapticFeedback) {
                        window.Telegram.WebApp.HapticFeedback.notificationOccurred('success');
                    }
                    if (res.claimed && typeof loadMarketData === 'function') loadMarketData(rid);
                    openBankModal();
                })
                .catch(function (e) { alert(e.message); });
        };

        var blockId = bankState && bankState.adsgram_block_id;
        if (blockId && window.Adsgram) {
            try {
                var AdController = window.Adsgram.init({ blockId: String(blockId) });
                AdController.show().then(sendStep).catch(function () {
                    alert('Реклама не досмотрена до конца или временно недоступна.');
                });
                return;
            } catch (err) {}
        }
        sendStep();
    };

    window.bankBuyStars = function (pkgId) {
        var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
        bankFetch('/bank/stars/invoice', 'POST', { room_id: rid, telegramUserId: String(getTgUserId()), package_id: pkgId })
            .then(function (res) {
                if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.openInvoice) {
                    window.Telegram.WebApp.openInvoice(res.invoice_link, function (status) {
                        if (status === 'paid') {
                            if (typeof loadMarketData === 'function') loadMarketData(rid);
                            openBankModal();
                        }
                    });
                }
            })
            .catch(function (e) { alert(e.message); });
    };

    window.bankTakeLoan = function () {
        var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
        var amt = Number(document.getElementById('bankLoanAmt').value || 0);
        bankFetch('/bank/loan/take', 'POST', { room_id: rid, telegramUserId: String(getTgUserId()), amount: amt })
            .then(function (res) {
                alert(res.message);
                if (typeof loadMarketData === 'function') loadMarketData(rid);
                openBankModal();
            })
            .catch(function (e) { alert(e.message); });
    };

    window.bankRepayLoan = function () {
        var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
        bankFetch('/bank/loan/repay', 'POST', { room_id: rid, telegramUserId: String(getTgUserId()) })
            .then(function (res) {
                alert(res.message);
                if (typeof loadMarketData === 'function') loadMarketData(rid);
                openBankModal();
            })
            .catch(function (e) { alert(e.message); });
    };

    document.addEventListener('DOMContentLoaded', injectBankUI);
})();
// === Витрина продажи банковских долгов (24ч) в «Событиях и долгах» ===
(function () {
    function loadForSaleLoansIntoBoard() {
        var board = document.getElementById('obligationsBoard');
        var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
        if (!board || !rid) return;

        fetch(BASE_URL + '/bank/loans/for-sale?room_id=' + rid)
            .then(function (r) { return r.json(); })
            .then(function (data) {
                var oldBox = document.getElementById('bankForSaleLoansBox');
                if (oldBox) oldBox.remove();

                var loans = data.loans || [];
                if (!loans.length) return;

                var myId = String(getTgUserId());
                var tk = (typeof currentRoomTicker !== 'undefined' && currentRoomTicker) ? currentRoomTicker : 'TRS';
                var box = document.createElement('div');
                box.id = 'bankForSaleLoansBox';
                box.style.marginBottom = '14px';

                var title = document.createElement('h3');
                title.textContent = '🏦 Продажа долгов Банка (24ч) — ' + loans.length;
                title.style.cssText = 'margin:8px 0;color:#F6465D';
                box.appendChild(title);

                loans.forEach(function (ln) {
                    var leftSec = Math.max(0, Math.floor(Number(ln.sale_end_ts || 0) - Date.now() / 1000));
                    var hrs = Math.floor(leftSec / 3600);
                    var mins = Math.floor((leftSec % 3600) / 60);
                    var isMe = String(ln.user_id) === myId;

                    var card = document.createElement('article');
                    card.className = 'card board-item';
                    card.dataset.kind = 'veksel';
                    card.style.cssText = 'padding:14px;margin-bottom:10px;border-left:4px solid #F6465D;background:rgba(246,70,93,0.08)';
                    card.innerHTML = [
                        '<div style="font-weight:bold;color:#F6465D">🚨 Должник: ' + ln.debtor_name + ' • Сумма: ' + ln.remaining_due + ' ' + tk + '</div>',
                        '<div style="font-size:12px;color:var(--text-muted);margin-top:4px">⏳ До санкций (-10% к курсу акций): <b>' + hrs + 'ч ' + mins + 'м</b></div>',
                        isMe
                            ? '<button onclick="openBankModal()" style="width:100%;margin-top:8px;padding:9px;border-radius:8px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;cursor:pointer">💸 Погасить или отработать за рекламу в Банке</button>'
                            : '<button onclick="buyoutBankLoan(' + ln.id + ',' + ln.remaining_due + ')" style="width:100%;margin-top:8px;padding:9px;border-radius:8px;border:none;background:#F0B90B;color:#0B0E11;font-weight:bold;cursor:pointer">🤝 Выкупить долг за ' + ln.remaining_due + ' ' + tk + ' (получить вексель)</button>'
                    ].join('');
                    box.appendChild(card);
                });

                board.insertBefore(box, board.firstChild);
            })
            .catch(function () {});
    }

    window.buyoutBankLoan = function (loanId, price) {
        if (!confirm('Выкупить долг за ' + price + '? Должник получит спасение от санкций, а вам оформится официальный Вексель на эту сумму.')) return;
        fetch(BASE_URL + '/bank/loan/buyout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ loan_id: loanId, buyer_id: String(getTgUserId()) })
        })
        .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.detail || 'Ошибка'); return d; }); })
        .then(function (res) {
            alert(res.message);
            if (typeof loadVekselsAndDuels === 'function') loadVekselsAndDuels();
            if (typeof loadMarketData === 'function' && currentRoomId) loadMarketData(currentRoomId);
        })
        .catch(function (e) { alert(e.message); });
    };

    var origLoadVD = window.loadVekselsAndDuels;
    window.loadVekselsAndDuels = async function () {
        if (origLoadVD) await origLoadVD();
        loadForSaleLoansIntoBoard();
    };
})();
