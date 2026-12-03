(function () {
    function finishPack2(score, isFree, usePaid) {
        if (isFree) {
            alert('🕹 Тренировка окончена! Счёт: ' + score);
            if (typeof loadGamesOverview === 'function') loadGamesOverview();
            return;
        }
        var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
        fetch(BASE_URL + '/games/solo/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ room_id: rid, telegramUserId: String(getTgUserId()), score: score, use_paid: usePaid })
        })
        .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.detail || 'Ошибка'); return d; }); })
        .then(function (res) {
            alert('🏁 Игра окончена! Счёт: ' + score + (res.is_record ? ' (🎉 Новый рекорд!)' : ''));
            if (typeof loadGamesOverview === 'function') loadGamesOverview();
        })
        .catch(function (e) {
            alert(e.message);
            if (typeof loadGamesOverview === 'function') loadGamesOverview();
        });
    }

    window.launchMinesGame = function (stage, isFree, usePaid) {
        var rows = 8, cols = 8, minesCnt = 10, score = 0, flagMode = false, over = false;
        var board = Array.from({ length: rows }, function () { return Array(cols).fill(0); });
        var state = Array.from({ length: rows }, function () { return Array(cols).fill(0); }); // 0 закрыто, 1 открыто, 2 флаг
        var placed = 0;
        while (placed < minesCnt) {
            var rr = Math.floor(Math.random() * rows), cc = Math.floor(Math.random() * cols);
            if (board[rr][cc] !== -1) { board[rr][cc] = -1; placed++; }
        }
        for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
            if (board[r][c] === -1) continue;
            var cnt = 0;
            for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
                if (board[r + dr] && board[r + dr][c + dc] === -1) cnt++;
            }
            board[r][c] = cnt;
        }

        var topBar = document.createElement('div');
        topBar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:8px';
        var scLbl = document.createElement('b');
        scLbl.textContent = '💣 Очки: 0';
        var flagBtn = document.createElement('button');
        flagBtn.textContent = '🚩 Режим флага: ВЫКЛ';
        flagBtn.style.cssText = 'padding:6px 10px;border-radius:8px;border:none;background:rgba(255,255,255,0.12);color:#fff;font-size:12px;cursor:pointer';
        flagBtn.onclick = function () {
            flagMode = !flagMode;
            flagBtn.textContent = flagMode ? '🚩 Режим флага: ВКЛ' : '🚩 Режим флага: ВЫКЛ';
            flagBtn.style.background = flagMode ? '#F0B90B' : 'rgba(255,255,255,0.12)';
            flagBtn.style.color = flagMode ? '#0B0E11' : '#fff';
        };
        topBar.appendChild(scLbl);
        topBar.appendChild(flagBtn);
        stage.appendChild(topBar);

        var grid = document.createElement('div');
        grid.style.cssText = 'display:grid;grid-template-columns:repeat(8,1fr);gap:3px;max-width:270px;margin:0 auto';
        stage.appendChild(grid);

        function openCell(r, c) {
            if (r < 0 || r >= rows || c < 0 || c >= cols || state[r][c] !== 0) return;
            state[r][c] = 1;
            score += 10;
            if (board[r][c] === 0) {
                for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) openCell(r + dr, c + dc);
            }
        }

        function draw() {
            grid.innerHTML = '';
            scLbl.textContent = '💣 Очки: ' + score;
            var safeClosed = 0;
            for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
                if (board[r][c] !== -1 && state[r][c] !== 1) safeClosed++;
                var b = document.createElement('button');
                b.style.cssText = 'aspect-ratio:1;padding:0;font-weight:bold;font-size:13px;border-radius:5px;border:none;cursor:pointer';
                if (state[r][c] === 0) { b.style.background = 'rgba(255,255,255,0.16)'; }
                else if (state[r][c] === 2) { b.style.background = 'rgba(240,185,11,0.3)'; b.textContent = '🚩'; }
                else {
                    b.style.background = board[r][c] === -1 ? '#F6465D' : 'rgba(255,255,255,0.05)';
                    b.style.color = '#0ECB81';
                    b.textContent = board[r][c] === -1 ? '💥' : (board[r][c] || '');
                }
                (function (rr, cc) {
                    b.onclick = function () {
                        if (over) return;
                        if (flagMode) { if (state[rr][cc] !== 1) state[rr][cc] = state[rr][cc] === 2 ? 0 : 2; draw(); return; }
                        if (state[rr][cc] !== 0) return;
                        if (board[rr][cc] === -1) { state[rr][cc] = 1; over = true; draw(); setTimeout(function () { finishPack2(score, isFree, usePaid); }, 500); return; }
                        openCell(rr, cc);
                        draw();
                    };
                })(r, c);
                grid.appendChild(b);
            }
            if (!over && safeClosed === 0) { over = true; score += 150; setTimeout(function () { finishPack2(score, isFree, usePaid); }, 400); }
        }
        draw();
    };
    window.launchTetrisGame = function (stage, isFree, usePaid) {
        var cv = document.createElement('canvas');
        cv.width = 180; cv.height = 300;
        cv.style.cssText = 'background:#0B0E11;border:1px solid #F0B90B;border-radius:10px;display:block;margin:0 auto';
        stage.appendChild(cv);
        var ctx = cv.getContext('2d');
        var W = 10, H = 18, S = 16, score = 0;
        var field = Array.from({ length: H }, function () { return Array(W).fill(0); });
        var shapes = [[[1,1,1,1]], [[1,1],[1,1]], [[0,1,0],[1,1,1]], [[1,0,0],[1,1,1]], [[0,0,1],[1,1,1]], [[1,1,0],[0,1,1]], [[0,1,1],[1,1,0]]];
        var cur = shapes[Math.floor(Math.random() * shapes.length)], px = 3, py = 0;

        function valid(sh, nx, ny) {
            for (var r = 0; r < sh.length; r++) for (var c = 0; c < sh[r].length; c++) {
                if (!sh[r][c]) continue;
                var x = nx + c, y = ny + r;
                if (x < 0 || x >= W || y >= H || (y >= 0 && field[y][x])) return false;
            }
            return true;
        }
        function rotate(sh) {
            return sh[0].map(function (_, i) { return sh.map(function (row) { return row[i]; }).reverse(); });
        }

        var ctrl = document.createElement('div');
        ctrl.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:6px;max-width:260px;margin:8px auto 0 auto';
        [['⬅️', function () { if (valid(cur, px - 1, py)) px--; }],
         ['🔄', function () { var r = rotate(cur); if (valid(r, px, py)) cur = r; }],
         ['⬇️', function () { if (valid(cur, px, py + 1)) py++; }],
         ['➡️', function () { if (valid(cur, px + 1, py)) px++; }]].forEach(function (x) {
            var b = document.createElement('button');
            b.textContent = x[0];
            b.style.cssText = 'padding:10px;border-radius:8px;border:none;background:rgba(255,255,255,0.14);color:#fff;font-size:16px';
            b.onclick = function () { x[1](); draw(); };
            ctrl.appendChild(b);
        });
        stage.appendChild(ctrl);

        function draw() {
            ctx.clearRect(0, 0, 180, 300);
            for (var r = 0; r < H; r++) for (var c = 0; c < W; c++) if (field[r][c]) {
                ctx.fillStyle = '#0ECB81'; ctx.fillRect(c * S + 10, r * S + 8, S - 1, S - 1);
            }
            for (var r2 = 0; r2 < cur.length; r2++) for (var c2 = 0; c2 < cur[r2].length; c2++) if (cur[r2][c2]) {
                ctx.fillStyle = '#F0B90B'; ctx.fillRect((px + c2) * S + 10, (py + r2) * S + 8, S - 1, S - 1);
            }
            ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.fillText('Очки: ' + score, 10, 14);
        }

        var t = setInterval(function () {
            if (valid(cur, px, py + 1)) { py++; }
            else {
                for (var r = 0; r < cur.length; r++) for (var c = 0; c < cur[r].length; c++) if (cur[r][c] && py + r >= 0) field[py + r][px + c] = 1;
                for (var y = H - 1; y >= 0; y--) if (field[y].every(Boolean)) { field.splice(y, 1); field.unshift(Array(W).fill(0)); score += 100; y++; }
                cur = shapes[Math.floor(Math.random() * shapes.length)]; px = 3; py = 0;
                if (!valid(cur, px, py)) { clearInterval(t); finishPack2(score, isFree, usePaid); return; }
            }
            draw();
        }, 420);
        draw();
    };

    window.launchArkanoidGame = function (stage, isFree, usePaid) {
        var cv = document.createElement('canvas');
        cv.width = 280; cv.height = 240;
        cv.style.cssText = 'background:#0B0E11;border:1px solid #F0B90B;border-radius:12px;display:block;margin:0 auto;touch-action:none';
        stage.appendChild(cv);
        var ctx = cv.getContext('2d');
        var padX = 110, bx = 140, by = 180, vx = 2.6, vy = -2.8, score = 0, alive = true;
        var bricks = [];
        for (var r = 0; r < 4; r++) for (var c = 0; c < 6; c++) bricks.push({ x: c * 44 + 10, y: r * 18 + 26, ok: true });

        cv.onpointermove = function (e) {
            var rect = cv.getBoundingClientRect();
            padX = Math.max(0, Math.min(220, ((e.clientX - rect.left) / rect.width) * 280 - 30));
        };

        function loop() {
            if (!alive) return;
            ctx.clearRect(0, 0, 280, 240);
            bx += vx; by += vy;
            if (bx < 6 || bx > 274) vx = -vx;
            if (by < 6) vy = -vy;
            if (by > 212 && bx > padX && bx < padX + 60) { vy = -Math.abs(vy); }
            if (by > 238) { alive = false; finishPack2(score, isFree, usePaid); return; }

            var left = 0;
            bricks.forEach(function (b) {
                if (!b.ok) return;
                left++;
                if (bx > b.x && bx < b.x + 40 && by > b.y && by < b.y + 14) { b.ok = false; vy = -vy; score += 20; }
                ctx.fillStyle = '#0ECB81'; ctx.fillRect(b.x, b.y, 40, 13);
            });
            if (left === 0) { alive = false; score += 100; finishPack2(score, isFree, usePaid); return; }

            ctx.fillStyle = '#F0B90B'; ctx.fillRect(padX, 216, 60, 8);
            ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
            ctx.fillText('Счёт: ' + score, 10, 16);
            requestAnimationFrame(loop);
        }
        requestAnimationFrame(loop);
    };
    window.launchSudokuGame = function (stage, isFree, usePaid) {
        var sol = [
            [1,2,3,4,5,6],[4,5,6,1,2,3],[2,3,1,5,6,4],
            [5,6,4,2,3,1],[3,1,2,6,4,5],[6,4,5,3,1,2]
        ];
        var cur = sol.map(function (row) {
            return row.map(function (v) { return Math.random() < 0.45 ? 0 : v; });
        });
        var t0 = Date.now();
        var grid = document.createElement('div');
        grid.style.cssText = 'display:grid;grid-template-columns:repeat(6,1fr);gap:3px;max-width:260px;margin:0 auto 10px auto';
        stage.appendChild(grid);

        for (var r = 0; r < 6; r++) for (var c = 0; c < 6; c++) {
            var cell = document.createElement('button');
            var fixed = cur[r][c] !== 0;
            cell.textContent = fixed ? cur[r][c] : '';
            cell.style.cssText = 'aspect-ratio:1;font-weight:bold;font-size:15px;border-radius:6px;border:1px solid rgba(255,255,255,0.2);background:' + (fixed ? 'rgba(255,255,255,0.1)' : 'rgba(240,185,11,0.12)') + ';color:' + (fixed ? '#fff' : '#F0B90B');
            if (!fixed) {
                (function (rr, cc, el) {
                    el.onclick = function () {
                        cur[rr][cc] = (cur[rr][cc] % 6) + 1;
                        el.textContent = cur[rr][cc];
                    };
                })(r, c, cell);
            }
            grid.appendChild(cell);
        }

        var chk = document.createElement('button');
        chk.textContent = '✅ Проверить решение';
        chk.style.cssText = 'width:100%;padding:11px;border-radius:10px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;cursor:pointer';
        chk.onclick = function () {
            for (var r = 0; r < 6; r++) for (var c = 0; c < 6; c++) {
                if (cur[r][c] !== sol[r][c]) return alert('❌ Есть ошибка в сетке! Проверьте строки и столбцы (цифры 1–6 не должны повторяться).');
            }
            var sec = Math.max(1, Math.floor((Date.now() - t0) / 1000));
            var score = Math.max(50, 400 - sec * 2);
            finishPack2(score, isFree, usePaid);
        };
        stage.appendChild(chk);
    };

    var origStart = window.startSoloRunner;
    window.startSoloRunner = function (usePaid) {
        var t = document.querySelector('#gamesSubBody h3')?.textContent || '';
        var map = { 'Сапёр': launchMinesGame, 'Тетрис': launchTetrisGame, 'Арканоид': launchArkanoidGame, 'Судоку': launchSudokuGame };
        for (var k in map) {
            if (t.indexOf(k) !== -1) {
                var st = document.getElementById('soloGameStage'), btn = document.getElementById('soloStartBtn');
                if (btn) btn.style.display = 'none';
                st.innerHTML = '';
                return map[k](st, false, usePaid);
            }
        }
        if (origStart) origStart(usePaid);
    };

    var origFree = window.startFreeSoloGame;
    window.startFreeSoloGame = function (g) {
        var map = { mines: launchMinesGame, tetris: launchTetrisGame, arkanoid: launchArkanoidGame, sudoku: launchSudokuGame };
        if (map[g]) {
            var st = document.getElementById('soloGameStage'), btn = document.getElementById('soloStartBtn');
            if (btn) btn.style.display = 'none';
            st.innerHTML = '';
            return map[g](st, true, false);
        }
        if (origFree) origFree(g);
    };

    setInterval(function () {
        var box = document.getElementById('freePlayBox');
        if (!box || document.getElementById('fpExtraRow')) return;
        var row = document.createElement('div');
        row.id = 'fpExtraRow';
        row.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-top:6px';
        row.innerHTML = [
            '<button onclick="startFreeSoloGame(\'mines\')" style="padding:9px 2px;border-radius:9px;border:none;background:rgba(255,255,255,0.1);color:#fff;font-weight:bold;font-size:11px;cursor:pointer">💣 Сапёр</button>',
            '<button onclick="startFreeSoloGame(\'tetris\')" style="padding:9px 2px;border-radius:9px;border:none;background:rgba(255,255,255,0.1);color:#fff;font-weight:bold;font-size:11px;cursor:pointer">🧱 Тетрис</button>',
            '<button onclick="startFreeSoloGame(\'arkanoid\')" style="padding:9px 2px;border-radius:9px;border:none;background:rgba(255,255,255,0.1);color:#fff;font-weight:bold;font-size:11px;cursor:pointer">🏓 Арканоид</button>',
            '<button onclick="startFreeSoloGame(\'sudoku\')" style="padding:9px 2px;border-radius:9px;border:none;background:rgba(255,255,255,0.1);color:#fff;font-weight:bold;font-size:11px;cursor:pointer">🔢 Судоку</button>'
        ].join('');
        box.appendChild(row);
    }, 650);
})();
// === Завершённые партии (24ч) + вирусный репост результата в чат ===
(function () {
    window.shareGameFlex = function (text) {
        var url = window.location.origin;
        var shareUrl = 'https://' + 't.me/' + 'share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text);

        if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.openTelegramLink) {
            window.Telegram.WebApp.openTelegramLink(shareUrl);
        } else {
            window.open(shareUrl, '_blank');
        }
    };

    function renderFinishedAndShare() {
        var sub = document.getElementById('gamesSubBody');
        var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
        if (!sub || !rid) return;

        // Кнопка «Поделиться рекордом» во вкладке Одиночные
        var soloBtn = document.getElementById('soloStartBtn');
        if (soloBtn && !document.getElementById('shareSoloFlexBtn')) {
            var sb = document.createElement('button');
            sb.id = 'shareSoloFlexBtn';
            sb.type = 'button';
            sb.textContent = '📤 Похвастаться рекордом в чате';
            sb.style.cssText = 'width:100%;margin-top:8px;padding:10px;border-radius:10px;border:1px solid rgba(240,185,11,0.45);background:rgba(240,185,11,0.1);color:#F0B90B;font-weight:bold;font-size:12px;cursor:pointer';
            sb.onclick = function () {
                var gName = document.querySelector('#gamesSubBody h3')?.textContent || 'Турнире дня';
                shareGameFlex('🏆 Рублюсь в «' + gName + '» на Бирже друзей! Попробуй побить мой рекорд в нашей комнате!');
            };
            soloBtn.parentElement.appendChild(sb);
        }

        // Завершённые парные матчи во вкладке Парные
        if (!document.getElementById('gmTypeSel') || document.getElementById('finishedMatchesBox')) return;
        fetch(BASE_URL + '/games/overview?room_id=' + rid + '&telegramUserId=' + getTgUserId())
            .then(function (r) { return r.json(); })
            .then(function (d) {
                var fin = d.finished || [];
                if (!fin.length || document.getElementById('finishedMatchesBox')) return;
                var box = document.createElement('div');
                box.id = 'finishedMatchesBox';
                box.style.marginTop = '14px';
                var hdr = document.createElement('div');
                hdr.textContent = '🏁 Завершённые партии за 24ч:';
                hdr.style.cssText = 'font-weight:bold;font-size:13px;color:var(--text-muted);margin-bottom:6px';
                box.appendChild(hdr);

                var names = { rps: '✊ КНБ', gomoku: '⭕ 5 в ряд', battleship: '🛳️ Морской бой' };
                fin.forEach(function (m) {
                    var winName = String(m.winner_id) === String(m.p1_id) ? m.p1_name : m.p2_name;
                    var row = document.createElement('div');
                    row.style.cssText = 'padding:10px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);margin-bottom:6px;font-size:12px;display:flex;justify-content:space-between;align-items:center;gap:8px';
                    row.innerHTML = '<div><b>' + (names[m.game_type] || '🎮 Игра') + ':</b> ' + m.p1_name + ' vs ' + m.p2_name + '<br><span style="color:#0ECB81">🏆 Победил: ' + winName + ' (+' + (m.stake * 1.9).toFixed(0) + ')</span></div>';
                    var sh = document.createElement('button');
                    sh.textContent = '📤';
                    sh.title = 'Поделиться победой в чат';
                    sh.style.cssText = 'padding:8px 10px;border-radius:8px;border:none;background:rgba(240,185,11,0.18);color:#F0B90B;cursor:pointer';
                    sh.onclick = function () {
                        shareGameFlex('🏆 ' + winName + ' победил в «' + (names[m.game_type] || 'дуэли') + '» на Бирже друзей! Кто готов сыграть следующий раунд?');
                    };
                    row.appendChild(sh);
                    box.appendChild(row);
                });
                sub.appendChild(box);
            })
            .catch(function () {});
    }

    setInterval(renderFinishedAndShare, 700);
})();
// === Единый диспетчер всех 7 одиночных игр (Свободная игра + Турнир дня) ===
(function () {
    function runSoloByKey(key, isFree, usePaid) {
        var st = document.getElementById('soloGameStage');
        var btn = document.getElementById('soloStartBtn');
        if (!st) return;
        if (btn) btn.style.display = 'none';
        st.innerHTML = '';

        if (key === 'mines' && window.launchMinesGame) return window.launchMinesGame(st, isFree, usePaid);
        if (key === 'tetris' && window.launchTetrisGame) return window.launchTetrisGame(st, isFree, usePaid);
        if (key === 'arkanoid' && window.launchArkanoidGame) return window.launchArkanoidGame(st, isFree, usePaid);
        if (key === 'sudoku' && window.launchSudokuGame) return window.launchSudokuGame(st, isFree, usePaid);

        if (key === 'snake') {
            var cv = document.createElement('canvas');
            cv.width = 240; cv.height = 240;
            cv.style.cssText = 'background:#0B0E11;border:1px solid #0ECB81;border-radius:12px;display:block;margin:0 auto';
            st.appendChild(cv);
            var pad = document.createElement('div');
            pad.style.cssText = 'display:grid;grid-template-columns:repeat(3,56px);gap:6px;justify-content:center;margin-top:8px';
            var dx = 1, dy = 0;
            [['',0,0],['⬆️',0,-1],['',0,0],['⬅️',-1,0],['⬇️',0,1],['➡️',1,0]].forEach(function (it) {
                var b = document.createElement('button');
                b.textContent = it[0];
                b.style.cssText = 'height:44px;border-radius:10px;border:none;background:' + (it[0] ? 'rgba(255,255,255,0.14)' : 'transparent') + ';color:#fff;font-size:18px';
                if (it[0]) b.onclick = function () { if (dx !== -it[1] || dy !== -it[2]) { dx = it[1]; dy = it[2]; } };
                pad.appendChild(b);
            });
            st.appendChild(pad);
            var ctx = cv.getContext('2d'), snake = [{x:6,y:8},{x:5,y:8}], food = {x:11,y:8}, score = 0;
            var t = setInterval(function () {
                var h = {x: snake[0].x + dx, y: snake[0].y + dy};
                if (h.x < 0 || h.x >= 16 || h.y < 0 || h.y >= 16 || snake.some(function (s) { return s.x === h.x && s.y === h.y; })) {
                    clearInterval(t);
                    alert('🏁 Змейка окончена! Счёт: ' + score);
                    if (typeof loadGamesOverview === 'function') loadGamesOverview();
                    return;
                }
                snake.unshift(h);
                if (h.x === food.x && h.y === food.y) { score += 15; food = {x: Math.floor(Math.random()*16), y: Math.floor(Math.random()*16)}; }
                else snake.pop();
                ctx.clearRect(0, 0, 240, 240);
                ctx.fillStyle = '#F6465D'; ctx.fillRect(food.x*15, food.y*15, 14, 14);
                ctx.fillStyle = '#0ECB81'; snake.forEach(function (s) { ctx.fillRect(s.x*15, s.y*15, 14, 14); });
                ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.fillText('Счёт: ' + score, 8, 16);
            }, 170);
            return;
        }

        if (key === 'g2048') {
            var g = [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]], sc = 0;
            function addT() {
                var em = [];
                for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) if (!g[r][c]) em.push([r,c]);
                if (em.length) { var p = em[Math.floor(Math.random()*em.length)]; g[p[0]][p[1]] = Math.random() < 0.9 ? 2 : 4; }
            }
            addT(); addT();
            var box = document.createElement('div');
            box.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:6px;max-width:250px;margin:0 auto;background:#1E2329;padding:8px;border-radius:12px';
            st.appendChild(box);
            function draw2048() {
                box.innerHTML = '';
                for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) {
                    var d = document.createElement('div'), v = g[r][c];
                    d.textContent = v || '';
                    d.style.cssText = 'aspect-ratio:1;display:flex;align-items:center;justify-content:center;border-radius:8px;font-weight:bold;font-size:16px;background:' + (v ? '#F0B90B' : 'rgba(255,255,255,0.06)') + ';color:#0B0E11';
                    box.appendChild(d);
                }
            }
            draw2048();
            function slide(row) {
                var arr = row.filter(Boolean);
                for (var i = 0; i < arr.length - 1; i++) if (arr[i] === arr[i+1]) { arr[i] *= 2; sc += arr[i]; arr.splice(i+1, 1); }
                while (arr.length < 4) arr.push(0);
                return arr;
            }
            function mv(dir) {
                var prev = JSON.stringify(g);
                for (var i = 0; i < 4; i++) {
                    var line = [0,1,2,3].map(function (k) { return dir === 'L' ? g[i][k] : dir === 'R' ? g[i][3-k] : dir === 'U' ? g[k][i] : g[3-k][i]; });
                    var res = slide(line);
                    for (var k = 0; k < 4; k++) {
                        if (dir === 'L') g[i][k] = res[k]; else if (dir === 'R') g[i][3-k] = res[k];
                        else if (dir === 'U') g[k][i] = res[k]; else g[3-k][i] = res[k];
                    }
                }
                if (JSON.stringify(g) !== prev) { addT(); draw2048(); }
            }
            var ctrl = document.createElement('div');
            ctrl.style.cssText = 'display:flex;gap:6px;justify-content:center;margin-top:8px';
            [['⬅️','L'],['⬆️','U'],['⬇️','D'],['➡️','R']].forEach(function (x) {
                var b = document.createElement('button');
                b.textContent = x[0];
                b.style.cssText = 'padding:10px 14px;border-radius:8px;border:none;background:rgba(255,255,255,0.14);color:#fff;font-size:16px';
                b.onclick = function () { mv(x[1]); };
                ctrl.appendChild(b);
            });
            var fin = document.createElement('button');
            fin.textContent = '🏁 Готово';
            fin.style.cssText = 'padding:10px;border-radius:8px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;font-size:12px';
            fin.onclick = function () { alert('🏁 2048 окончена! Счёт: ' + sc); if (typeof loadGamesOverview === 'function') loadGamesOverview(); };
            ctrl.appendChild(fin);
            st.appendChild(ctrl);
            return;
        }

        // Иначе запускаем Раннер
        var cv2 = document.createElement('canvas');
        cv2.width = 320; cv2.height = 150;
        cv2.style.cssText = 'width:100%;max-width:340px;background:#0B0E11;border:1px solid #0ECB81;border-radius:12px;touch-action:manipulation';
        st.appendChild(cv2);
        var ctx2 = cv2.getContext('2d'), y = 110, vy = 0, obsX = 320, score2 = 0, alive = true, speed = 4.2;
        cv2.onpointerdown = function () { if (y >= 108) vy = -10.5; };
        function loop2() {
            if (!alive) return;
            ctx2.clearRect(0, 0, 320, 150);
            ctx2.fillStyle = '#333'; ctx2.fillRect(0, 132, 320, 2);
            vy += 0.55; y = Math.min(110, y + vy);
            ctx2.fillStyle = '#0ECB81'; ctx2.fillRect(36, y, 22, 22);
            obsX -= speed;
            if (obsX < -16) { obsX = 320; score2 += 10; speed = Math.min(9.5, speed + 0.15); }
            ctx2.fillStyle = '#F6465D'; ctx2.fillRect(obsX, 112, 16, 20);
            ctx2.fillStyle = '#fff'; ctx2.font = 'bold 13px sans-serif'; ctx2.fillText('Счёт: ' + score2, 10, 22);
            if (obsX < 56 && obsX + 16 > 38 && y + 22 > 114) {
                alive = false;
                alert('🏁 Игра окончена! Счёт: ' + score2);
                if (typeof loadGamesOverview === 'function') loadGamesOverview();
                return;
            }
            requestAnimationFrame(loop2);
        }
        requestAnimationFrame(loop2);
    }

    window.startFreeSoloGame = function (gameKey) {
        runSoloByKey(gameKey, true, false);
    };

    window.startSoloRunner = function (usePaid) {
        var t = document.querySelector('#gamesSubBody h3')?.textContent || '';
        var key = 'runner';
        if (t.indexOf('Змейка') !== -1) key = 'snake';
        else if (t.indexOf('2048') !== -1) key = 'g2048';
        else if (t.indexOf('Сапёр') !== -1) key = 'mines';
        else if (t.indexOf('Тетрис') !== -1) key = 'tetris';
        else if (t.indexOf('Арканоид') !== -1) key = 'arkanoid';
        else if (t.indexOf('Судоку') !== -1) key = 'sudoku';
        runSoloByKey(key, false, usePaid);
    };
})();
// === Авторазблокировка Морского боя/5 в ряд и загрузка списка друзей (без мигания select) ===
(function () {
    var membersLoadedForRoom = null;

    function syncDuelSelectsAndOptions() {
        var sel = document.getElementById('gmTypeSel');
        if (sel) {
            for (var i = 0; i < sel.options.length; i++) {
                if (sel.options[i].disabled) {
                    sel.options[i].disabled = false;
                }
                if (sel.options[i].textContent.indexOf(' (скоро)') !== -1) {
                    sel.options[i].textContent = sel.options[i].textContent.replace(' (скоро)', '');
                }
            }
        }

        var oppSel = document.getElementById('gmOppSel');
        var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
        if (!oppSel || !rid || oppSel.dataset.synced === String(rid)) return;

        var myId = String(getTgUserId());
        if (typeof roomMembersCache !== 'undefined' && roomMembersCache.length > 1) {
            var others = roomMembersCache.filter(function (m) { return String(m.telegram_id) !== myId; });
            if (others.length) {
                oppSel.innerHTML = others.map(function (m) {
                    return '<option value="' + m.telegram_id + '">' + (m.avatar_url || '🚀') + ' ' + m.nickname + '</option>';
                }).join('');
                oppSel.dataset.synced = String(rid);
            }
            return;
        }

        if (membersLoadedForRoom === rid) return;
        membersLoadedForRoom = rid;

        fetch(BASE_URL + '/market/users?room_id=' + rid + '&telegramUserId=' + myId)
            .then(function (r) { return r.json(); })
            .then(function (d) {
                if (typeof roomMembersCache !== 'undefined') roomMembersCache = d.members || [];
                var others2 = (d.members || []).filter(function (m) { return String(m.telegram_id) !== myId; });
                var targetSel = document.getElementById('gmOppSel');
                if (others2.length && targetSel) {
                    targetSel.innerHTML = others2.map(function (m) {
                        return '<option value="' + m.telegram_id + '">' + (m.avatar_url || '🚀') + ' ' + m.nickname + '</option>';
                    }).join('');
                    targetSel.dataset.synced = String(rid);
                }
            })
            .catch(function () { membersLoadedForRoom = null; });
    }

    setInterval(syncDuelSelectsAndOptions, 500);
})();
// === Живой автоопрос парных игр каждые 2.5 сек (обновляет доску только при новом ходе) ===
(function () {
    var lastMatchesHash = '';
    var pollBusy = false;

    setInterval(function () {
        if (document.hidden || pollBusy) return;
        var sel = document.getElementById('gmTypeSel');
        var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
        if (!sel || !rid) return;

        pollBusy = true;
        fetch(BASE_URL + '/games/overview?room_id=' + rid + '&telegramUserId=' + getTgUserId())
            .then(function (r) { return r.json(); })
            .then(function (d) {
                var list = d.matches || [];
                var hash = list.map(function (m) {
                    return m.id + ':' + m.status + ':' + m.turn_id + ':' + m.updated_ts;
                }).join('|');

                if (lastMatchesHash && hash !== lastMatchesHash) {
                    if (typeof loadGamesOverview === 'function') loadGamesOverview();
                    try { window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light'); } catch (e) {}
                }
                lastMatchesHash = hash;
            })
            .catch(function () {})
            .finally(function () { pollBusy = false; });
    }, 2500);
})();
// === Надёжный переход в нужную комнату и в «🎮 Игры -> Парные» по кнопке из уведомления ===
(function () {
    var params = new URLSearchParams(window.location.search);
    var targetRoom = params.get('room_id');
    var targetTab = params.get('tab');
    if (targetTab !== 'games' && !targetRoom) return;

    var attempts = 0;
    var timer = setInterval(function () {
        attempts++;
        if (attempts > 40) return clearInterval(timer);

        // 1. Если в ссылке передан room_id и мы сейчас в другой комнате — переключаем комнату
        if (targetRoom && typeof roomsList !== 'undefined' && roomsList.length > 0) {
            if (String(currentRoomId) !== String(targetRoom) && typeof switchToRoom === 'function') {
                switchToRoom(Number(targetRoom));
                return;
            }
        }

        // 2. Как только комната открыта и функция openGamesTab готова — открываем Игры -> Парные
        if (targetTab === 'games' && currentRoomId && typeof openGamesTab === 'function') {
            clearInterval(timer);
            openGamesTab();
            setTimeout(function () {
                if (typeof switchGamesSubTab === 'function') switchGamesSubTab('duel');
            }, 300);
        }
    }, 250);
})();
// === Защита от случайного двойного вызова при клике на «Бросить вызов» ===
(function () {
    var lockCreate = false;
    var origCreate = window.createGameMatch;
    if (typeof origCreate === 'function') {
        window.createGameMatch = function () {
            if (lockCreate) return;
            lockCreate = true;
            setTimeout(function () { lockCreate = false; }, 1800);
            return origCreate.apply(this, arguments);
        };
    }
})();
// === Автопереход в «🎮 Игры -> Парные» ПОСЛЕ полной загрузки главной страницы ===
(function () {
    var qs = window.location.search || '';
    if (qs.indexOf('tab=games') === -1) return;

    var done = false;
    var t = setInterval(function () {
        if (done) return clearInterval(t);
        var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
        var gamesBtn = document.querySelector('[onclick*="openGamesTab"]');
        if (rid && gamesBtn && typeof openGamesTab === 'function') {
            done = true;
            clearInterval(t);
            setTimeout(function () {
                openGamesTab();
                setTimeout(function () {
                    if (typeof switchGamesSubTab === 'function') switchGamesSubTab('duel');
                }, 400);
            }, 600);
        }
    }, 300);
})();
// === Скрываем фейковую карточку КНБ, которую старый games.js рисует для 5 в ряд и Морского боя ===
(function () {
    setInterval(function () {
        var extra = document.getElementById('gpExtraMatches');
        if (!extra || !extra.children.length) return;

        var extraTexts = Array.from(extra.children).map(function (c) { return c.textContent || ''; }).join(' ');
        if (extraTexts.indexOf('5 в ряд') === -1 && extraTexts.indexOf('Морской бой') === -1) return;

        document.querySelectorAll('#gamesSubBody .card').forEach(function (card) {
            if (card.closest('#gpExtraMatches')) return;
            var txt = card.textContent || '';
            if (txt.indexOf('✊ КНБ:') !== -1 && (txt.indexOf('(0) vs') !== -1)) {
                // Проверяем через сервер, есть ли реальный КНБ или это фантом от gomoku/battleship
                var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
                if (!rid) return;
                fetch(BASE_URL + '/games/overview?room_id=' + rid + '&telegramUserId=' + getTgUserId())
                    .then(function (r) { return r.json(); })
                    .then(function (d) {
                        var hasRealRps = (d.matches || []).some(function (m) { return m.game_type === 'rps'; });
                        if (!hasRealRps) {
                            document.querySelectorAll('#gamesSubBody .card').forEach(function (c2) {
                                if (!c2.closest('#gpExtraMatches') && (c2.textContent || '').indexOf('✊ КНБ:') !== -1) {
                                    c2.style.display = 'none';
                                }
                            });
                        }
                    })
                    .catch(function () {});
            }
        });
    }, 500);
})();
// === Железный переход в «🎮 Игры -> Парные» после полной загрузки главной страницы ===
(function () {
    var fullUrl = window.location.href || '';
    var mRoom = fullUrl.match(/[?&]room_id=(\d+)/);
    var hasGames = fullUrl.indexOf('tab=games') !== -1 || (window.Telegram?.WebApp?.initDataUnsafe?.start_param || '').indexOf('games') !== -1;

    if (hasGames) {
        sessionStorage.setItem('fb_goto_games_room', mRoom ? mRoom[1] : 'auto');
    }

    var targetRoom = sessionStorage.getItem('fb_goto_games_room');
    if (!targetRoom) return;

    var tries = 0;
    var navIv = setInterval(function () {
        tries++;
        if (tries > 50) {
            sessionStorage.removeItem('fb_goto_games_room');
            return clearInterval(navIv);
        }

        // Ждём, пока главная страница полностью отрисует список участников
        var marketReady = document.getElementById('marketList') && document.getElementById('marketList').children.length > 0;
        if (!marketReady || typeof openGamesTab !== 'function') return;

        // Если нужно переключить биржу — переключаем и ждём следующий тик
        if (targetRoom !== 'auto' && String(currentRoomId) !== String(targetRoom) && typeof switchToRoom === 'function') {
            switchToRoom(Number(targetRoom));
            targetRoom = 'auto';
            sessionStorage.setItem('fb_goto_games_room', 'auto');
            return;
        }

        // Главная полностью загружена — переходим в Игры -> Парные и чистим флаг
        sessionStorage.removeItem('fb_goto_games_room');
        clearInterval(navIv);
        openGamesTab();
        setTimeout(function () {
            if (typeof switchGamesSubTab === 'function') switchGamesSubTab('duel');
        }, 350);
    }, 300);
})();
// === Официальный переход по Telegram startapp=games_<roomId> ===
(function () {
    var sp = String(window.Telegram?.WebApp?.initDataUnsafe?.start_param || '');
    if (sp.indexOf('games_') !== 0) return;

    var targetRoom = sp.split('_')[1] || '';
    var done = false;
    var iv = setInterval(function () {
        if (done) return clearInterval(iv);
        if (typeof openGamesTab !== 'function') return;

        if (targetRoom && targetRoom !== '0' && typeof switchToRoom === 'function' && typeof roomsList !== 'undefined' && roomsList.length > 0) {
            if (String(currentRoomId) !== String(targetRoom)) {
                switchToRoom(Number(targetRoom));
                return;
            }
        }

        if (currentRoomId) {
            done = true;
            clearInterval(iv);
            setTimeout(function () {
                openGamesTab();
                setTimeout(function () {
                    if (typeof switchGamesSubTab === 'function') switchGamesSubTab('duel');
                }, 300);
            }, 450);
        }
    }, 300);
})();
// === Исправление отмены вызова создателем ('cancel' -> корректный запрос с возвратом ставки) ===
(function () {
    var origAct = window.actGameMatch;
    window.actGameMatch = function (matchId, action) {
        if (action === 'cancel') {
            var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
            return fetch(BASE_URL + '/games/match/action', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    room_id: rid,
                    match_id: Number(matchId),
                    user_id: String(getTgUserId()),
                    action: 'decline'
                })
            })
            .then(function (r) { return r.json(); })
            .then(function (d) {
                alert((d && d.message) || '❌ Вызов отменён, ставка возвращена!');
                if (typeof loadGamesOverview === 'function') loadGamesOverview();
            })
            .catch(function (e) {
                alert('Ошибка отмены: ' + (e.message || 'попробуйте снова'));
            });
        }
        if (typeof origAct === 'function') {
            return origAct.apply(this, arguments);
        }
    };
})();
// === Гибрид: 1. Надёжный переход по пушу (quizTab / vekselsTab) + 2. Красные счётчики внутри кнопок ===
(function () {
    var href = window.location.href || '';
    var mTab = href.match(/[?&#]tab=([a-zA-Z0-9_]+)/);
    var wantTab = mTab ? mTab[1] : '';

    if (wantTab === 'games' || wantTab === 'veksels') {
        var startWait = Date.now();
        var switchedOnce = false;

        var jumpIv = setInterval(function () {
            if (Date.now() - startWait > 6500) return clearInterval(jumpIv);
            var homeLoaded = document.getElementById('marketList') && currentRoomId;
            if (!homeLoaded) return;

            if (wantTab === 'games') {
                var qTab = document.getElementById('quizTab');
                var qNav = document.querySelector('.tab-item[data-tab="quiz"]');
                if ((qTab && !qTab.classList.contains('active')) || !switchedOnce) {
                    switchedOnce = true;
                    if (qNav) qNav.click();
                    else if (qTab) {
                        document.querySelectorAll('.tab-content').forEach(function (c) { c.classList.remove('active'); });
                        qTab.classList.add('active');
                    }
                    if (typeof loadGamesOverview === 'function') loadGamesOverview();
                    setTimeout(function () {
                        if (typeof switchGamesSubTab === 'function') switchGamesSubTab('duel');
                    }, 350);
                }
            } else if (wantTab === 'veksels' && typeof openObligationsTab === 'function') {
                var obTab = document.getElementById('vekselsTab');
                if ((obTab && !obTab.classList.contains('active')) || !switchedOnce) {
                    switchedOnce = true;
                    openObligationsTab();
                }
            }
        }, 350);
    }

    // 2. Красный счётчик внутри угла кнопки (не вылезает за границы)
    function setActionBadge(btn, count) {
        if (!btn) return;
        btn.style.position = 'relative';
        var b = btn.querySelector('.fb-action-badge');
        if (count > 0) {
            if (!b) {
                b = document.createElement('span');
                b.className = 'fb-action-badge';
                b.style.cssText = 'position:absolute;top:5px;right:6px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#F6465D;color:#fff;font-size:11px;font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.6);z-index:10;pointer-events:none';
                btn.appendChild(b);
            }
            b.textContent = count;
        } else if (b) {
            b.remove();
        }
    }

    function updateHomeActionBadges() {
        if (document.hidden) return;
        var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
        var uid = String(getTgUserId() || '');
        if (!rid || !uid || uid.indexOf('guest_') === 0) return;

        fetch(BASE_URL + '/games/overview?room_id=' + rid + '&telegramUserId=' + uid)
            .then(function (r) { return r.json(); })
            .then(function (d) {
                var gameActions = (d.matches || []).filter(function (m) {
                    return (m.status === 'pending' && String(m.p2_id) === uid)
                        || (m.status === 'active' && String(m.turn_id) === uid);
                }).length;
                var gamesBtn = document.querySelector('[onclick*="quizTab"], .tab-item[data-tab="quiz"]');
                setActionBadge(gamesBtn, gameActions);
            })
            .catch(function () {});

        fetch(BASE_URL + '/veksels/list?room_id=' + rid + '&telegramUserId=' + uid)
            .then(function (r) { return r.json(); })
            .then(function (d) {
                var items = d.items || d.veksels || [];
                var vekActions = items.filter(function (v) {
                    return v.status === 'pending' && (String(v.debtor_id) === uid || String(v.opponent_id) === uid);
                }).length;
                var obBtn = document.querySelector('[onclick*="openObligationsTab"]');
                setActionBadge(obBtn, vekActions);
            })
            .catch(function () {});
    }

    setInterval(updateHomeActionBadges, 6000);
    setTimeout(updateHomeActionBadges, 1800);
})();


