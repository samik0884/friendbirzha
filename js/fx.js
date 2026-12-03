(function () {
    // 1. Салют — только для побед и рекордов
    window.launchFireworks = function () {
        var cv = document.createElement('canvas');
        cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99999';
        cv.width = window.innerWidth;
        cv.height = window.innerHeight;
        document.body.appendChild(cv);

        var ctx = cv.getContext('2d');
        var colors = ['#F0B90B', '#0ECB81', '#FFFFFF', '#3B82F6', '#A855F7'];
        var parts = [];
        for (var i = 0; i < 85; i++) {
            var ang = Math.random() * Math.PI * 2;
            var spd = 3 + Math.random() * 7;
            parts.push({ x: cv.width / 2, y: cv.height * 0.42, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 3, c: colors[i % colors.length], s: 4 + Math.random() * 5, life: 75 });
        }
        function tick() {
            ctx.clearRect(0, 0, cv.width, cv.height);
            var alive = false;
            parts.forEach(function (p) {
                if (p.life <= 0) return;
                alive = true; p.x += p.vx; p.y += p.vy; p.vy += 0.22; p.life--;
                ctx.globalAlpha = Math.max(0, p.life / 75);
                ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.s, p.s);
            });
            if (alive) requestAnimationFrame(tick); else cv.remove();
        }
        requestAnimationFrame(tick);
    };

    // 2. Всплывающие золотые монетки — для покупок, сделок и бонусов Банка
    window.launchCoinPop = function () {
        for (var i = 0; i < 10; i++) {
            (function (idx) {
                setTimeout(function () {
                    var el = document.createElement('div');
                    el.textContent = idx % 2 === 0 ? '🪙' : '✨';
                    var startX = (window.innerWidth * 0.35) + Math.random() * (window.innerWidth * 0.3);
                    el.style.cssText = 'position:fixed;left:' + startX + 'px;top:52%;font-size:22px;pointer-events:none;z-index:99999;transition:transform 0.9s ease-out,opacity 0.9s ease-out';
                    document.body.appendChild(el);
                    requestAnimationFrame(function () {
                        el.style.transform = 'translateY(-130px) scale(1.25)';
                        el.style.opacity = '0';
                    });
                    setTimeout(function () { el.remove(); }, 950);
                }, idx * 45);
            })(i);
        }
    };

    var origAlert = window.alert;
    window.alert = function (msg) {
        var txt = String(msg || '');
        if (/побед|рекорд|выиграл/i.test(txt)) {
            window.launchFireworks();
        } else if (/купил|начислен|выкупили|погашен|обналичил/i.test(txt)) {
            window.launchCoinPop();
        }
        return origAlert.apply(this, arguments);
    };

    document.addEventListener('click', function (e) {
        var btn = e.target.closest('button');
        if (btn && /Купить\s*\(1\s*шт/i.test(btn.textContent || '')) {
            window.launchCoinPop();
        }
    });
})();
