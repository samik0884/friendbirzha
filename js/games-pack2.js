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
        var shareUrl = 'https://t.me' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text);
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
