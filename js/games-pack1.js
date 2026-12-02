(function () {
    function gpFetch(ep, method, body) {
        var opts = { method: method || 'GET', headers: { 'Content-Type': 'application/json' } };
        if (body) opts.body = JSON.stringify(body);
        return fetch(BASE_URL + ep, opts).then(function (r) {
            return r.json().then(function (d) {
                if (!r.ok) throw new Error(d.detail || ('Ошибка ' + r.status));
                return d;
            });
        });
    }

    window.gpBoardMove = function (matchId, r, c) {
        gpFetch('/games/match/action', 'POST', {
            match_id: matchId,
            user_id: String(getTgUserId()),
            action: 'move',
            r: r,
            c: c
        }).then(function (res) {
            if (res.message && res.message.indexOf('Победа') !== -1) alert(res.message);
            if (typeof loadGamesOverview === 'function') loadGamesOverview();
        }).catch(function (e) { alert(e.message); });
    };

    var origCreate = window.createGameMatch;
    window.createGameMatch = function () {
        var gtype = document.getElementById('gmTypeSel')?.value || 'rps';
        if (gtype === 'rps' && origCreate) return origCreate();
        var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
        var p2 = document.getElementById('gmOppSel')?.value;
        var stake = Number(document.getElementById('gmStakeInp')?.value || 0);
        if (!p2 || stake <= 0) return alert('Выберите соперника и ставку!');
        gpFetch('/games/match/create', 'POST', {
            room_id: rid, game_type: gtype, p1_id: String(getTgUserId()), p2_id: String(p2), stake: stake
        }).then(function (r) {
            alert(r.message);
            if (typeof loadGamesOverview === 'function') loadGamesOverview();
        }).catch(function (e) { alert(e.message); });
    };

    function enhanceDuelCards() {
        var sel = document.getElementById('gmTypeSel');
        if (sel) {
            for (var i = 0; i < sel.options.length; i++) sel.options[i].disabled = false;
        }
        var sub = document.getElementById('gamesSubBody');
        if (!sub) return;
        var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
        if (!rid) return;

        gpFetch('/games/overview?room_id=' + rid + '&telegramUserId=' + getTgUserId()).then(function (data) {
            var myId = String(getTgUserId());
            var tk = (typeof currentRoomTicker !== 'undefined' && currentRoomTicker) ? currentRoomTicker : 'TRS';
            var extraBox = document.getElementById('gpExtraMatches');
            if (!extraBox) {
                extraBox = document.createElement('div');
                extraBox.id = 'gpExtraMatches';
                sub.appendChild(extraBox);
            }
            extraBox.innerHTML = '';

            (data.matches || []).forEach(function (m) {
                if (m.game_type === 'rps') return;
                var st = JSON.parse(m.state_json || '{}');
                var isP1 = String(m.p1_id) === myId;
                var isP2 = String(m.p2_id) === myId;
                var myTurn = String(m.turn_id) === myId;

                var card = document.createElement('article');
                card.className = 'card';
                card.style.cssText = 'padding:12px;margin-top:10px;border-left:4px solid #0ECB81';

                var title = document.createElement('div');
                title.style.fontWeight = 'bold';
                title.textContent = (m.game_type === 'gomoku' ? '⭕ 5 в ряд: ' : '🛳️ Морской бой: ') + m.p1_name + ' vs ' + m.p2_name;
                card.appendChild(title);

                var info = document.createElement('div');
                info.style.cssText = 'font-size:12px;color:var(--accent-gold);margin:3px 0 8px 0';
                info.textContent = 'Банк: ' + (m.stake * 2) + ' ' + tk + ' • ' + (m.status === 'pending' ? 'Ожидает принятия' : (myTurn ? '🟢 ВАШ ХОД' : '⏳ Ход соперника'));
                card.appendChild(info);

                if (m.status === 'pending' && isP2) {
                    var b1 = document.createElement('button');
                    b1.textContent = '⚔️ Принять вызов (-' + m.stake + ' ' + tk + ')';
                    b1.style.cssText = 'width:100%;padding:9px;border-radius:8px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;cursor:pointer';
                    b1.onclick = function () { actGameMatch(m.id, 'accept'); };
                    card.appendChild(b1);
                } else if (m.status === 'active' && (isP1 || isP2)) {
                    if (m.game_type === 'gomoku') renderGomokuGrid(card, m, st, myTurn);
                    if (m.game_type === 'battleship') renderBattleshipGrid(card, m, st, isP1, myTurn);
                }
                extraBox.appendChild(card);
            });
        }).catch(function () {});
    }
    function renderGomokuGrid(card, m, st, myTurn) {
        var grid = document.createElement('div');
        grid.style.cssText = 'display:grid;grid-template-columns:repeat(10,1fr);gap:2px;max-width:300px;margin:6px auto';
        var b = st.board || [];
        for (var r = 0; r < 10; r++) {
            for (var c = 0; c < 10; c++) {
                var cell = document.createElement('button');
                var val = (b[r] && b[r][c]) || '';
                cell.textContent = val === 'X' ? '❌' : (val === 'O' ? '⭕' : '');
                cell.style.cssText = 'aspect-ratio:1;padding:0;font-size:12px;border-radius:4px;border:1px solid rgba(255,255,255,0.15);background:rgba(255,255,255,0.05);cursor:pointer';
                if (myTurn && !val) {
                    (function (rr, cc) { cell.onclick = function () { gpBoardMove(m.id, rr, cc); }; })(r, c);
                }
                grid.appendChild(cell);
            }
        }
        card.appendChild(grid);
    }

    function renderBattleshipGrid(card, m, st, isP1, myTurn) {
        var shots = isP1 ? st.s1 : st.s2;
        var myFleet = isP1 ? st.f1 : st.f2;
        var enemyShots = isP1 ? st.s2 : st.s1;

        var lbl = document.createElement('div');
        lbl.style.cssText = 'font-size:11px;color:var(--text-muted);margin-bottom:4px';
        lbl.textContent = 'Поле соперника (попаданий: ' + (isP1 ? st.h1 : st.h2) + '/10):';
        card.appendChild(lbl);

        var grid = document.createElement('div');
        grid.style.cssText = 'display:grid;grid-template-columns:repeat(8,1fr);gap:3px;max-width:270px;margin:0 auto 8px auto';
        for (var r = 0; r < 8; r++) {
            for (var c = 0; c < 8; c++) {
                var btn = document.createElement('button');
                var v = shots[r][c];
                btn.textContent = v === 2 ? '💥' : (v === 1 ? '•' : '');
                btn.style.cssText = 'aspect-ratio:1;padding:0;font-size:13px;border-radius:4px;border:1px solid rgba(255,255,255,0.18);background:' + (v === 2 ? 'rgba(246,70,93,0.35)' : 'rgba(59,130,246,0.15)') + ';color:#fff;cursor:pointer';
                if (myTurn && v === 0) {
                    (function (rr, cc) { btn.onclick = function () { gpBoardMove(m.id, rr, cc); }; })(r, c);
                }
                grid.appendChild(btn);
            }
        }
        card.appendChild(grid);

        var myLbl = document.createElement('div');
        myLbl.style.cssText = 'font-size:11px;color:var(--text-muted);margin-bottom:3px';
        myLbl.textContent = 'Ваш флот (попаданий по вам: ' + (isP1 ? st.h2 : st.h1) + '/10):';
        card.appendChild(myLbl);

        var myGrid = document.createElement('div');
        myGrid.style.cssText = 'display:grid;grid-template-columns:repeat(8,1fr);gap:2px;max-width:190px;margin:0 auto';
        for (var r2 = 0; r2 < 8; r2++) {
            for (var c2 = 0; c2 < 8; c2++) {
                var d = document.createElement('div');
                var ship = myFleet[r2][c2] === 1;
                var hit = enemyShots[r2][c2] === 2;
                d.style.cssText = 'aspect-ratio:1;border-radius:3px;background:' + (hit ? '#F6465D' : (ship ? '#0ECB81' : 'rgba(255,255,255,0.06)'));
                myGrid.appendChild(d);
            }
        }
        card.appendChild(myGrid);
    }
    function submitSoloScore(score, usePaid) {
        var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
        gpFetch('/games/solo/submit', 'POST', {
            room_id: rid, telegramUserId: String(getTgUserId()), score: score, use_paid: usePaid
        }).then(function (res) {
            alert('🏁 Игра окончена! Счёт: ' + score + (res.is_record ? ' (🎉 Новый рекорд!)' : ''));
            if (typeof loadGamesOverview === 'function') loadGamesOverview();
        }).catch(function (e) {
            alert(e.message);
            if (typeof loadGamesOverview === 'function') loadGamesOverview();
        });
    }

    function launchSnake(stage, usePaid) {
        var cv = document.createElement('canvas');
        cv.width = 240; cv.height = 240;
        cv.style.cssText = 'background:#0B0E11;border:1px solid #F0B90B;border-radius:12px;display:block;margin:0 auto';
        stage.appendChild(cv);

        var pad = document.createElement('div');
        pad.style.cssText = 'display:grid;grid-template-columns:repeat(3,56px);gap:6px;justify-content:center;margin-top:8px';
        var dirs = [['', 0, 0], ['⬆️', 0, -1], ['', 0, 0], ['⬅️', -1, 0], ['⬇️', 0, 1], ['➡️', 1, 0]];
        var dx = 1, dy = 0;
        dirs.forEach(function (item) {
            var b = document.createElement('button');
            b.textContent = item[0];
            b.style.cssText = 'height:44px;border-radius:10px;border:none;background:' + (item[0] ? 'rgba(255,255,255,0.14)' : 'transparent') + ';color:#fff;font-size:18px';
            if (item[0]) b.onclick = function () { if (dx !== -item[1] || dy !== -item[2]) { dx = item[1]; dy = item[2]; } };
            pad.appendChild(b);
        });
        stage.appendChild(pad);

        var ctx = cv.getContext('2d');
        var snake = [{ x: 6, y: 8 }, { x: 5, y: 8 }], food = { x: 11, y: 8 }, score = 0;
        var timer = setInterval(function () {
            var head = { x: snake[0].x + dx, y: snake[0].y + dy };
            if (head.x < 0 || head.x >= 16 || head.y < 0 || head.y >= 16 || snake.some(function (s) { return s.x === head.x && s.y === head.y; })) {
                clearInterval(timer);
                submitSoloScore(score, usePaid);
                return;
            }
            snake.unshift(head);
            if (head.x === food.x && head.y === food.y) {
                score += 15;
                food = { x: Math.floor(Math.random() * 16), y: Math.floor(Math.random() * 16) };
            } else {
                snake.pop();
            }
            ctx.clearRect(0, 0, 240, 240);
            ctx.fillStyle = '#F6465D';
            ctx.fillRect(food.x * 15, food.y * 15, 14, 14);
            ctx.fillStyle = '#0ECB81';
            snake.forEach(function (s) { ctx.fillRect(s.x * 15, s.y * 15, 14, 14); });
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 12px sans-serif';
            ctx.fillText('Счёт: ' + score, 8, 16);
        }, 170);
    }

    function launch2048(stage, usePaid) {
        var g = [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]], score = 0;
        function addTile() {
            var empty = [];
            for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) if (!g[r][c]) empty.push([r, c]);
            if (empty.length) { var p = empty[Math.floor(Math.random() * empty.length)]; g[p[0]][p[1]] = Math.random() < 0.9 ? 2 : 4; }
        }
        addTile(); addTile();

        var box = document.createElement('div');
        box.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:6px;max-width:250px;margin:0 auto;background:#1E2329;padding:8px;border-radius:12px';
        stage.appendChild(box);

        function draw() {
            box.innerHTML = '';
            for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) {
                var d = document.createElement('div');
                var v = g[r][c];
                d.textContent = v || '';
                d.style.cssText = 'aspect-ratio:1;display:flex;align-items:center;justify-content:center;border-radius:8px;font-weight:bold;font-size:16px;background:' + (v ? '#F0B90B' : 'rgba(255,255,255,0.06)') + ';color:#0B0E11';
                box.appendChild(d);
            }
        }
        draw();

        function slide(row) {
            var arr = row.filter(Boolean);
            for (var i = 0; i < arr.length - 1; i++) if (arr[i] === arr[i + 1]) { arr[i] *= 2; score += arr[i]; arr.splice(i + 1, 1); }
            while (arr.length < 4) arr.push(0);
            return arr;
        }
        function move(dir) {
            var prev = JSON.stringify(g);
            for (var i = 0; i < 4; i++) {
                var line = [0,1,2,3].map(function (k) { return dir === 'L' ? g[i][k] : dir === 'R' ? g[i][3-k] : dir === 'U' ? g[k][i] : g[3-k][i]; });
                var res = slide(line);
                for (var k = 0; k < 4; k++) {
                    if (dir === 'L') g[i][k] = res[k]; else if (dir === 'R') g[i][3-k] = res[k];
                    else if (dir === 'U') g[k][i] = res[k]; else g[3-k][i] = res[k];
                }
            }
            if (JSON.stringify(g) !== prev) { addTile(); draw(); }
        }

        var ctrl = document.createElement('div');
        ctrl.style.cssText = 'display:flex;gap:6px;justify-content:center;margin-top:8px';
        [['⬅️', 'L'], ['⬆️', 'U'], ['⬇️', 'D'], ['➡️', 'R']].forEach(function (x) {
            var b = document.createElement('button');
            b.textContent = x[0];
            b.style.cssText = 'padding:10px 14px;border-radius:8px;border:none;background:rgba(255,255,255,0.14);color:#fff;font-size:16px';
            b.onclick = function () { move(x[1]); };
            ctrl.appendChild(b);
        });
        var fin = document.createElement('button');
        fin.textContent = '🏁 Завершить';
        fin.style.cssText = 'padding:10px;border-radius:8px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;font-size:12px';
        fin.onclick = function () { submitSoloScore(score, usePaid); };
        ctrl.appendChild(fin);
        stage.appendChild(ctrl);
    }

    var origRunner = window.startSoloRunner;
    window.startSoloRunner = function (usePaid) {
        var titleText = document.querySelector('#gamesSubBody h3')?.textContent || '';
        if (titleText.indexOf('Змейка') === -1 && titleText.indexOf('2048') === -1) {
            if (origRunner) return origRunner(usePaid);
        }
        var stage = document.getElementById('soloGameStage');
        var btn = document.getElementById('soloStartBtn');
        if (!stage) return;
        if (btn) btn.style.display = 'none';
        stage.innerHTML = '';
        if (titleText.indexOf('Змейка') !== -1) launchSnake(stage, usePaid);
        else launch2048(stage, usePaid);
    };

    var origSwitch = window.switchGamesSubTab;
    window.switchGamesSubTab = function (tab) {
        if (origSwitch) origSwitch(tab);
        if (tab === 'duel') enhanceDuelCards();
    };
    var origLoad = window.loadGamesOverview;
    window.loadGamesOverview = function () {
        if (origLoad) origLoad();
        setTimeout(enhanceDuelCards, 450);
    };
})();
