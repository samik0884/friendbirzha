(function () {
    // 0. CSS для тряски, 3D-наклона, ауры и плавных тостов
    var st = document.createElement('style');
    st.textContent = [
        '@keyframes fbShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}',
        '.fb-shake{animation:fbShake 0.35s ease}',
        '@keyframes fbPulseGlow{0%,100%{box-shadow:0 0 8px rgba(240,185,11,0.35)}50%{box-shadow:0 0 18px rgba(240,185,11,0.85)}}',
        '.fb-hot-aura{border:1px solid rgba(240,185,11,0.75)!important;animation:fbPulseGlow 2.2s infinite}',
        '.card{transition:transform 0.16s ease-out,box-shadow 0.2s ease}'
    ].join('');
    document.head.appendChild(st);

    // 1. Салют на победы и рекорды
    window.launchFireworks = function () {
        var cv = document.createElement('canvas');
        cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99999';
        cv.width = window.innerWidth; cv.height = window.innerHeight;
        document.body.appendChild(cv);
        var ctx = cv.getContext('2d'), colors = ['#F0B90B', '#0ECB81', '#FFFFFF', '#3B82F6', '#A855F7'], parts = [];
        for (var i = 0; i < 85; i++) {
            var ang = Math.random() * Math.PI * 2, spd = 3 + Math.random() * 7;
            parts.push({ x: cv.width / 2, y: cv.height * 0.42, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 3, c: colors[i % colors.length], s: 4 + Math.random() * 5, life: 75 });
        }
        function tick() {
            ctx.clearRect(0, 0, cv.width, cv.height);
            var alive = false;
            parts.forEach(function (p) {
                if (p.life <= 0) return;
                alive = true; p.x += p.vx; p.y += p.vy; p.vy += 0.22; p.life--;
                ctx.globalAlpha = Math.max(0, p.life / 75); ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.s, p.s);
            });
            if (alive) requestAnimationFrame(tick); else cv.remove();
        }
        requestAnimationFrame(tick);
    };

    // 2. Всплывающие монетки на покупки и сделки
    window.launchCoinPop = function () {
        for (var i = 0; i < 10; i++) {
            (function (idx) {
                setTimeout(function () {
                    var el = document.createElement('div');
                    el.textContent = idx % 2 === 0 ? '🪙' : '✨';
                    var startX = (window.innerWidth * 0.35) + Math.random() * (window.innerWidth * 0.3);
                    el.style.cssText = 'position:fixed;left:' + startX + 'px;top:52%;font-size:22px;pointer-events:none;z-index:99999;transition:transform 0.9s ease-out,opacity 0.9s ease-out';
                    document.body.appendChild(el);
                    requestAnimationFrame(function () { el.style.transform = 'translateY(-130px) scale(1.25)'; el.style.opacity = '0'; });
                    setTimeout(function () { el.remove(); }, 950);
                }, idx * 45);
            })(i);
        }
    };

    // 3. Тряска экрана + красный импульс на проигрыш / ошибку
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
    // 4. Красивые всплывающие тосты вместо системных alert()
    window.showFxToast = function (text, kind) {
        var box = document.getElementById('fbToastContainer');
        if (!box) {
            box = document.createElement('div');
            box.id = 'fbToastContainer';
            box.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);width:92%;max-width:410px;z-index:100000;display:flex;flex-direction:column;gap:6px;pointer-events:none';
            document.body.appendChild(box);
        }
        var colors = { win: '#0ECB81', err: '#F6465D', info: '#F0B90B' };
        var border = colors[kind] || colors.info;
        var t = document.createElement('div');
        t.style.cssText = 'background:rgba(22,26,30,0.96);color:#fff;padding:11px 14px;border-radius:14px;border-left:4px solid ' + border + ';box-shadow:0 8px 24px rgba(0,0,0,0.55);font-size:13px;line-height:1.35;opacity:0;transform:translateY(-12px);transition:all 0.25s ease';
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
        } else if (/купил|начислен|выкупили|погашен|обналичил/i.test(txt)) {
            window.launchCoinPop();
            window.showFxToast(txt, 'win');
        } else {
            window.showFxToast(txt, 'info');
        }
    };

    // 5. Плавная «прокрутка» цифр баланса в шапке + золотая аура лидеров
    var lastBalVal = null;
    setInterval(function () {
        var balEl = document.getElementById('userBalance') || document.querySelector('[id*="Balance"]');
        if (balEl) {
            var m = (balEl.textContent || '').match(/([\d.]+)\s*(\S*)/);
            if (m) {
                var num = parseFloat(m[1]), unit = m[2] || '';
                if (!isNaN(num) && lastBalVal !== null && Math.abs(num - lastBalVal) >= 0.01 && !balEl.dataset.animating) {
                    var start = lastBalVal, diff = num - start, steps = 14, curStep = 0;
                    balEl.dataset.animating = '1';
                    balEl.style.color = diff > 0 ? '#0ECB81' : '#F6465D';
                    var iv = setInterval(function () {
                        curStep++;
                        var v = start + diff * (curStep / steps);
                        balEl.textContent = v.toFixed(2) + (unit ? ' ' + unit : '');
                        if (curStep >= steps) {
                            clearInterval(iv);
                            balEl.textContent = num.toFixed(2) + (unit ? ' ' + unit : '');
                            balEl.style.color = '';
                            delete balEl.dataset.animating;
                        }
                    }, 28);
                }
                if (!balEl.dataset.animating) lastBalVal = num;
            }
        }
        document.querySelectorAll('#marketList .card').forEach(function (c, i) {
            if (i === 0) c.classList.add('fb-hot-aura');
            else c.classList.remove('fb-hot-aura');
        });
    }, 500);

    // 6. 3D-наклон карточек при касании пальцем + монетки при покупке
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
