(function () {
    var st = document.createElement('style');
    st.textContent = [
        '@keyframes fbShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}',
        '.fb-shake{animation:fbShake 0.35s ease}',
        '@keyframes fbPulseGlow{0%,100%{box-shadow:0 0 8px rgba(240,185,11,0.35)}50%{box-shadow:0 0 18px rgba(240,185,11,0.85)}}',
        '.fb-hot-aura{border:1px solid rgba(240,185,11,0.75)!important;animation:fbPulseGlow 2.2s infinite}',
        '.card{transition:transform 0.16s ease-out,box-shadow 0.2s ease}'
    ].join('');
    document.head.appendChild(st);

    // 1. Салют на победы и рекорды (Canvas 60 FPS)
    window.launchFireworks = function () {
        var cv = document.createElement('canvas');
        cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99999';
        cv.width = window.innerWidth; cv.height = window.innerHeight;
        document.body.appendChild(cv);
        var ctx = cv.getContext('2d'), colors = ['#F0B90B', '#0ECB81', '#FFFFFF', '#3B82F6', '#A855F7'], parts = [];
        for (var i = 0; i < 95; i++) {
            var ang = Math.random() * Math.PI * 2, spd = 3 + Math.random() * 7.5;
            parts.push({ x: cv.width / 2, y: cv.height * 0.42, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 3, c: colors[i % colors.length], s: 4 + Math.random() * 5, life: 80 });
        }
        function tick() {
            ctx.clearRect(0, 0, cv.width, cv.height);
            var alive = false;
            parts.forEach(function (p) {
                if (p.life <= 0) return;
                alive = true; p.x += p.vx; p.y += p.vy; p.vy += 0.22; p.life--;
                ctx.globalAlpha = Math.max(0, p.life / 80); ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.s, p.s);
            });
            if (alive) requestAnimationFrame(tick); else cv.remove();
        }
        requestAnimationFrame(tick);
    };

    // 2. Богатый фонтан из 32 золотых монет с физикой (Canvas 60 FPS)
    window.launchCoinPop = function () {
        var cv = document.createElement('canvas');
        cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99999';
        cv.width = window.innerWidth; cv.height = window.innerHeight;
        document.body.appendChild(cv);
        var ctx = cv.getContext('2d'), coins = [];
        for (var i = 0; i < 32; i++) {
            coins.push({
                x: cv.width * 0.5 + (Math.random() - 0.5) * 90,
                y: cv.height * 0.56,
                vx: (Math.random() - 0.5) * 8,
                vy: -6 - Math.random() * 7,
                r: 8 + Math.random() * 5,
                spin: Math.random() * Math.PI,
                life: 65 + Math.random() * 20
            });
        }
        function tickCoins() {
            ctx.clearRect(0, 0, cv.width, cv.height);
            var alive = false;
            coins.forEach(function (c) {
                if (c.life <= 0) return;
                alive = true;
                c.x += c.vx; c.y += c.vy; c.vy += 0.34; c.spin += 0.18; c.life--;
                ctx.save();
                ctx.globalAlpha = Math.max(0, c.life / 70);
                ctx.translate(c.x, c.y);
                ctx.scale(Math.max(0.25, Math.abs(Math.cos(c.spin))), 1);
                ctx.beginPath();
                ctx.arc(0, 0, c.r, 0, Math.PI * 2);
                ctx.fillStyle = '#F0B90B';
                ctx.fill();
                ctx.lineWidth = 2;
                ctx.strokeStyle = '#FFF3B0';
                ctx.stroke();
                ctx.fillStyle = '#0B0E11';
                ctx.font = 'bold ' + Math.round(c.r * 1.1) + 'px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('₽', 0, 1);
                ctx.restore();
            });
            if (alive) requestAnimationFrame(tickCoins); else cv.remove();
        }
        requestAnimationFrame(tickCoins);
    };

    // 3. Тряска экрана + красный импульс
    window.launchScreenShake = function () {
        document.body.classList.remove('fb-shake');
        void document.body.offsetWidth;
        document.body.classList.add('fb-shake');
        try { window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('error'); } catch (e) {}
        var flash = document.createElement('div');
        flash.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:99998;box-shadow:inset 0 0 42px rgba(246,70,93,0.75);opacity:1;transition:opacity 0.45s ease';
        document.body.appendChild(flash);
        requestAnimationFrame(function () { flash.style.opacity = '0'; });
        setTimeout(function () { flash.remove(); }, 500);
    };
    // 4. Стильные тосты вместо системных alert()
    window.showFxToast = function (text, kind) {
        var box = document.getElementById('fbToastContainer');
        if (!box) {
            box = document.createElement('div');
            box.id = 'fbToastContainer';
            box.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);width:92%;max-width:410px;z-index:100000;display:flex;flex-direction:column;gap:6px;pointer-events:none';
            document.body.appendChild(box);
        }
        var colors = { win: '#0ECB81', err: '#F6465D', info: '#F0B90B' };
        var t = document.createElement('div');
        t.style.cssText = 'background:rgba(22,26,30,0.96);color:#fff;padding:11px 14px;border-radius:14px;border-left:4px solid ' + (colors[kind] || colors.info) + ';box-shadow:0 8px 24px rgba(0,0,0,0.55);font-size:13px;line-height:1.35;opacity:0;transform:translateY(-12px);transition:all 0.25s ease';
        t.textContent = text;
        box.appendChild(t);
        requestAnimationFrame(function () { t.style.opacity = '1'; t.style.transform = 'translateY(0)'; });
        setTimeout(function () {
            t.style.opacity = '0'; t.style.transform = 'translateY(-10px)';
            setTimeout(function () { t.remove(); }, 260);
        }, 2800);
    };

    window.alert = function (msg) {
        var txt = String(msg || '');
        if (/побед|рекорд|выиграл/i.test(txt)) {
            window.launchFireworks();
            window.showFxToast(txt, 'win');
        } else if (/ошибк|недостаточно|просроч|запрещ|нельзя|некоррект|не найдено|подорвал|не получилось/i.test(txt)) {
            window.launchScreenShake();
            window.showFxToast(txt, 'err');
        } else if (/купил|начислен|выкупили|погашен|обналичил|продал/i.test(txt)) {
            window.launchCoinPop();
            window.showFxToast(txt, 'win');
        } else {
            window.showFxToast(txt, 'info');
        }
    };

    // 5. Импульс баланса при изменении (без перезаписи цифр) + аура лидера
    var lastBalVal = null;
    setInterval(function () {
        var balEl = document.getElementById('userBalance');
        if (balEl) {
            var m = (balEl.textContent || '').match(/([\d.]+)/);
            var num = m ? parseFloat(m[1]) : NaN;
            if (!isNaN(num)) {
                if (lastBalVal !== null && Math.abs(num - lastBalVal) >= 0.01) {
                    balEl.style.transition = 'transform 0.25s ease, color 0.25s ease';
                    balEl.style.color = num > lastBalVal ? '#0ECB81' : '#F6465D';
                    balEl.style.transform = 'scale(1.14)';
                    setTimeout(function () {
                        balEl.style.color = '';
                        balEl.style.transform = 'scale(1)';
                    }, 550);
                }
                lastBalVal = num;
            }
        }
        document.querySelectorAll('#marketList .card').forEach(function (c, i) {
            if (i === 0) c.classList.add('fb-hot-aura');
            else c.classList.remove('fb-hot-aura');
        });
    }, 600);

    // 6. 3D-наклон карточек при касании + монетки при покупке
    document.addEventListener('pointermove', function (e) {
        var card = e.target.closest('.card');
        if (!card) return;
        var rect = card.getBoundingClientRect();
        var dx = ((e.clientX - rect.left) / rect.width - 0.5) * 7;
        var dy = ((e.clientY - rect.top) / rect.height - 0.5) * -7;
        card.style.transform = 'perspective(600px) rotateX(' + dy.toFixed(1) + 'deg) rotateY(' + dx.toFixed(1) + 'deg)';
    });
    document.addEventListener('pointerout', function (e) {
        var card = e.target.closest('.card');
        if (card) card.style.transform = '';
    });
    document.addEventListener('click', function (e) {
        var btn = e.target.closest('button');
        if (btn && /Купить\s*\(1\s*шт/i.test(btn.textContent || '')) window.launchCoinPop();
    });
})();
// === Переключатель «Магии» (анимаций и эффектов) в левой шторке ===
(function () {
    function isFxDisabled() {
        return localStorage.getItem('fb_fx_off') === '1';
    }

    ['launchFireworks', 'launchCoinPop', 'launchScreenShake'].forEach(function (fnName) {
        var orig = window[fnName];
        if (typeof orig === 'function') {
            window[fnName] = function () {
                if (isFxDisabled()) return;
                return orig.apply(this, arguments);
            };
        }
    });

    function syncFxState() {
        var off = isFxDisabled();
        document.body.dataset.fxOff = off ? '1' : '0';
        var btn = document.getElementById('toggleFxMagicBtn');
        if (btn) {
            btn.innerHTML = off ? '<span>🌑</span><span>Эффекты и салют: ВЫКЛ</span>' : '<span>✨</span><span>Эффекты и салют: ВКЛ</span>';
            btn.style.borderColor = off ? 'rgba(255,255,255,0.15)' : 'rgba(240,185,11,0.45)';
            btn.style.color = off ? 'var(--text-muted)' : 'var(--accent-gold,#F0B90B)';
        }
        if (off) {
            document.querySelectorAll('.card').forEach(function (c) {
                c.style.transform = '';
                c.classList.remove('fb-hot-aura');
            });
        }
    }

    function injectFxToggleBtn() {
        var sidebar = document.getElementById('sidebar');
        if (!sidebar || document.getElementById('toggleFxMagicBtn')) return;

        var btn = document.createElement('button');
        btn.id = 'toggleFxMagicBtn';
        btn.type = 'button';
        btn.style.cssText = 'width:calc(100% - 32px);margin:6px 16px 6px 16px;padding:10px 12px;'
            + 'border-radius:12px;border:1px solid rgba(240,185,11,0.45);'
            + 'background:rgba(255,255,255,0.05);font-size:12px;font-weight:bold;'
            + 'cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px';

        btn.onclick = function () {
            var nextOff = !isFxDisabled();
            localStorage.setItem('fb_fx_off', nextOff ? '1' : '0');
            syncFxState();
            if (!nextOff && window.launchCoinPop) window.launchCoinPop();
        };

        var supBtn = document.getElementById('openSupportSidebarBtn');
        if (supBtn) sidebar.insertBefore(btn, supBtn);
        else sidebar.appendChild(btn);
        syncFxState();
    }

    var st = document.createElement('style');
    st.textContent = 'body[data-fx-off="1"] .card{transform:none!important;animation:none!important;box-shadow:none!important}';
    document.head.appendChild(st);

    setInterval(injectFxToggleBtn, 600);
})();
// === Усиленный 3D-наклон и световой блик на карточках при касании (16°) ===
(function () {
    function tiltCard(e) {
        if (document.body.dataset.fxOff === '1') return;
        var card = e.target.closest('.card');
        if (!card) return;
        var rect = card.getBoundingClientRect();
        var px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        var py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
        var rotY = ((px - 0.5) * 18).toFixed(1);
        var rotX = ((0.5 - py) * 18).toFixed(1);
        card.style.transform = 'perspective(500px) rotateX(' + rotX + 'deg) rotateY(' + rotY + 'deg) scale(1.015)';
        card.style.backgroundImage = 'radial-gradient(circle at ' + (px * 100).toFixed(0) + '% ' + (py * 100).toFixed(0) + '%, rgba(255,255,255,0.14), transparent 65%)';
    }

    function resetCard(e) {
        var card = e.target.closest('.card');
        if (!card) return;
        card.style.transform = '';
        card.style.backgroundImage = '';
    }

    document.addEventListener('pointerdown', tiltCard, { passive: true });
    document.addEventListener('pointermove', tiltCard, { passive: true });
    document.addEventListener('pointerup', resetCard, { passive: true });
    document.addEventListener('pointercancel', resetCard, { passive: true });
})();
// === Визуальный пакет v2: 3D-монетка у баланса, Shimmer-блик, всплывающие % курса и фоновые частицы ===
(function () {
    // 1. CSS для вращающейся 3D-монетки и светового блика (Shimmer) по карточкам
    var st = document.createElement('style');
    st.textContent = [
        '@keyframes fbCoinSpin{0%{transform:rotateY(0deg)}100%{transform:rotateY(360deg)}}',
        '@keyframes fbCoinFlipFast{0%{transform:rotateY(0deg) scale(1)}50%{transform:rotateY(540deg) scale(1.4)}100%{transform:rotateY(1080deg) scale(1)}}',
        '.fb-header-coin{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;margin-right:5px;vertical-align:middle;background:radial-gradient(circle at 30% 30%,#FFF3B0,#F0B90B 60%,#B8860B);color:#0B0E11;font-weight:900;font-size:11px;box-shadow:0 0 8px rgba(240,185,11,0.6);animation:fbCoinSpin 4.5s linear infinite;cursor:pointer;user-select:none}',
        '.fb-header-coin.flipping{animation:fbCoinFlipFast 0.65s ease-out}',
        '@keyframes fbShimmerSweep{0%{transform:translateX(-140%) skewX(-20deg)}100%{transform:translateX(260%) skewX(-20deg)}}',
        'body:not([data-fx-off="1"]) #marketList .card{position:relative;overflow:hidden}',
        'body:not([data-fx-off="1"]) #marketList .card::after{content:"";position:absolute;top:0;left:0;width:45%;height:100%;background:linear-gradient(90deg,transparent,rgba(255,255,255,0.08),transparent);pointer-events:none;animation:fbShimmerSweep 4.8s infinite}',
        'body[data-fx-off="1"] .fb-header-coin,body[data-fx-off="1"] #fbAmbientCanvas{display:none!important}'
    ].join('');
    document.head.appendChild(st);

    // 2. Живая 3D-монетка рядом с балансом в шапке
    function mountHeaderCoin() {
        var balEl = document.getElementById('userBalance');
        if (!balEl || document.getElementById('fbHeaderCoin')) return;
        var coin = document.createElement('span');
        coin.id = 'fbHeaderCoin';
        coin.className = 'fb-header-coin';
        coin.textContent = '₽';
        coin.title = 'Нажми для флипа!';
        coin.onclick = function (e) {
            e.stopPropagation();
            coin.classList.remove('flipping');
            void coin.offsetWidth;
            coin.classList.add('flipping');
            try { window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light'); } catch (err) {}
            setTimeout(function () { coin.classList.remove('flipping'); }, 680);
        };
        balEl.parentElement.insertBefore(coin, balEl);
    }

    // 3. Всплывающие проценты изменения курса (+2.5% ▲ / -1.2% ▼) над карточками
    var prevPrices = {};
    function trackCourseDeltas() {
        if (document.body.dataset.fxOff === '1') return;
        document.querySelectorAll('#marketList .card').forEach(function (card, idx) {
            var txt = card.textContent || '';
            var nameEl = card.querySelector('b, strong, [style*="font-weight:bold"]');
            var key = (nameEl ? nameEl.textContent.trim() : '') || ('card_' + idx);
            var m = txt.match(/(\d+(?:\.\d+)?)\s*(?:SHR|TRS|CR|[A-Z]{2,5})/);
            if (!m) return;
            var price = parseFloat(m[1]);
            if (isNaN(price) || price <= 0) return;

            if (prevPrices[key] !== undefined && Math.abs(price - prevPrices[key]) >= 0.05) {
                var pct = ((price - prevPrices[key]) / prevPrices[key]) * 100;
                var up = pct > 0;
                var badge = document.createElement('div');
                badge.textContent = (up ? '+' : '') + pct.toFixed(1) + '% ' + (up ? '▲' : '▼');
                badge.style.cssText = 'position:absolute;right:14px;top:10px;font-weight:900;font-size:13px;pointer-events:none;z-index:20;color:'
                    + (up ? '#0ECB81' : '#F6465D') + ';text-shadow:0 2px 8px rgba(0,0,0,0.8);transition:transform 1.1s ease-out,opacity 1.1s ease-out';
                card.appendChild(badge);
                requestAnimationFrame(function () {
                    badge.style.transform = 'translateY(-26px) scale(1.15)';
                    badge.style.opacity = '0';
                });
                setTimeout(function () { badge.remove(); }, 1150);
            }
            prevPrices[key] = price;
        });
    }

    // 4. Мягкие парящие частицы на фоне (Ambient Dust)
    function initAmbientDust() {
        if (document.getElementById('fbAmbientCanvas')) return;
        var cv = document.createElement('canvas');
        cv.id = 'fbAmbientCanvas';
        cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;opacity:0.45';
        document.body.insertBefore(cv, document.body.firstChild);

        var ctx = cv.getContext('2d');
        function resize() { cv.width = window.innerWidth; cv.height = window.innerHeight; }
        resize();
        window.addEventListener('resize', resize);

        var dots = [];
        for (var i = 0; i < 26; i++) {
            dots.push({
                x: Math.random() * cv.width,
                y: Math.random() * cv.height,
                r: 1 + Math.random() * 1.8,
                vx: (Math.random() - 0.5) * 0.25,
                vy: -0.15 - Math.random() * 0.3,
                c: i % 3 === 0 ? '#0ECB81' : '#F0B90B'
            });
        }

        function loopDust() {
            if (!document.hidden && document.body.dataset.fxOff !== '1') {
                ctx.clearRect(0, 0, cv.width, cv.height);
                dots.forEach(function (d) {
                    d.x += d.vx; d.y += d.vy;
                    if (d.y < -5) { d.y = cv.height + 5; d.x = Math.random() * cv.width; }
                    if (d.x < -5) d.x = cv.width + 5;
                    if (d.x > cv.width + 5) d.x = -5;
                    ctx.beginPath();
                    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
                    ctx.fillStyle = d.c;
                    ctx.fill();
                });
            }
            requestAnimationFrame(loopDust);
        }
        requestAnimationFrame(loopDust);
    }

    setInterval(function () {
        mountHeaderCoin();
        trackCourseDeltas();
    }, 800);
    document.addEventListener('DOMContentLoaded', initAmbientDust);
})();
// === Премиальный стиль: Shimmer-блик на ВСЕХ карточках + Dark Glass для карточки друга и левой шторки ===
(function () {
    var st = document.createElement('style');
    st.textContent = [
        // 1. Заметный световой блик (Shimmer) по всем карточкам на экране
        '@keyframes fbCardShimmer{0%{left:-75%}35%,100%{left:135%}}',
        'body:not([data-fx-off="1"]) .card{position:relative!important;overflow:hidden!important}',
        'body:not([data-fx-off="1"]) .card::after{content:"";position:absolute;top:0;left:-75%;width:50%;height:100%;background:linear-gradient(115deg,transparent,rgba(255,255,255,0.16),transparent);transform:skewX(-20deg);pointer-events:none;animation:fbCardShimmer 4.2s ease-in-out infinite}',

        // 2. Левая шторка в стиле матового тёмного стекла (Glassmorphism)
        '#sidebar{background:rgba(16,20,24,0.84)!important;backdrop-filter:blur(18px)!important;-webkit-backdrop-filter:blur(18px)!important;border-right:1px solid rgba(240,185,11,0.28)!important;box-shadow:8px 0 32px rgba(0,0,0,0.65)!important}',
        '#sidebar .tab-item{margin:4px 12px!important;border-radius:12px!important;transition:background 0.2s ease}',

        // 3. Нижняя карточка друга (Bottom Sheet) в едином тёмном премиум-стиле вместо сплошного жёлтого
        '#bottomSheet{background:rgba(18,22,27,0.92)!important;backdrop-filter:blur(18px)!important;-webkit-backdrop-filter:blur(18px)!important;border-top:2px solid rgba(240,185,11,0.55)!important;border-radius:24px 24px 0 0!important;box-shadow:0 -12px 40px rgba(0,0,0,0.75)!important;color:#fff!important}',
        '#bottomSheet article, #friendCardContainer{background:linear-gradient(145deg,rgba(255,255,255,0.06),rgba(240,185,11,0.08))!important;border:1px solid rgba(240,185,11,0.35)!important;border-radius:18px!important;padding:16px!important;color:#fff!important}',
        '#bottomSheet h2{color:#F0B90B!important}',
        '#bottomSheet p, #bottomSheet div{color:#EAECEF!important}',
        '#bottomSheet input{background:rgba(11,14,17,0.85)!important;color:#fff!important;border:1px solid rgba(240,185,11,0.45)!important}',
        '#bottomSheet button[onclick*="redeem"]{background:linear-gradient(135deg,#F0B90B,#D9A306)!important;color:#0B0E11!important}',
        '#bottomSheet button[onclick*="quickDuel"]{border:1px solid rgba(240,185,11,0.55)!important;color:#F0B90B!important;background:rgba(240,185,11,0.08)!important}'
    ].join('');
    document.head.appendChild(st);
})();
// === Нативная рекламная плашка AdsGram внизу левой шторки (скрывается для VIP) ===
(function () {
    var BANNER_BLOCK_ID = 'task-63368'; // замени на ID нового блока из AdsGram

    function mountSidebarBanner() {
        var sidebar = document.getElementById('sidebar');
        if (!sidebar || document.getElementById('fbSidebarAdBox')) return;
        if (BANNER_BLOCK_ID.indexOf('ВСТАВЬ') !== -1) return;

        // Проверяем, не отключена ли реклама у пользователя (VIP / Супер-админ)
        if (window.isVipNoAds) return;

        var box = document.createElement('div');
        box.id = 'fbSidebarAdBox';
        box.style.cssText = 'margin:10px 14px 14px 14px;padding:8px;border-radius:14px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);overflow:hidden';
        box.innerHTML = '<adsgram-task data-block-id="' + BANNER_BLOCK_ID + '" data-debug="false" style="width:100%;display:block;border-radius:10px"></adsgram-task>';
        sidebar.appendChild(box);
    }

    setInterval(mountSidebarBanner, 1000);
})();
