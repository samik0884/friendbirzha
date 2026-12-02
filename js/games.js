(function () {
    var gamesSubTab = 'duel';
    var gamesData = null;
    var runnerAnim = null;

    function gamesFetch(endpoint, method, body) {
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

    function initGamesNav() {
        var navItem = document.querySelector('.tab-item[data-tab="quiz"]');
        if (navItem) {
            navItem.innerHTML = '<span>🎮 Игры</span>';
            navItem.addEventListener('click', loadGamesOverview);
        }
    }

    window.loadGamesOverview = function () {
        var container = document.getElementById('quizTab');
        if (!container) return;
        var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
        if (!rid) return;

        gamesFetch('/games/overview?room_id=' + rid + '&telegramUserId=' + getTgUserId())
            .then(function (d) {
                gamesData = d;
                renderGamesScreen();
            })
            .catch(function (e) {
                container.innerHTML = '<p style="color:#F6465D">Ошибка загрузки игр: ' + e.message + '</p>';
            });
    };

    window.switchGamesSubTab = function (tab) {
        if (runnerAnim) cancelAnimationFrame(runnerAnim);
        gamesSubTab = tab;
        renderGamesScreen();
    };

    function renderGamesScreen() {
        var container = document.getElementById('quizTab');
        if (!container || !gamesData) return;
        var tk = (typeof currentRoomTicker !== 'undefined' && currentRoomTicker) ? currentRoomTicker : 'TRS';

        var tabsHtml = [
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">',
            '  <h2 style="margin:0;font-size:20px">🎮 Игровая биржи</h2>',
            '  <button onclick="backToHomeTab()" style="background:none;border:1px solid var(--accent-gold);color:var(--accent-gold);border-radius:8px;padding:6px 10px;font-size:12px;cursor:pointer">← На главную</button>',
            '</div>',
            '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:14px">',
            '  <button onclick="switchGamesSubTab(\'duel\')" style="padding:10px 4px;border-radius:10px;border:none;font-weight:bold;font-size:12px;cursor:pointer;background:' + (gamesSubTab === 'duel' ? '#F0B90B' : 'rgba(255,255,255,0.08)') + ';color:' + (gamesSubTab === 'duel' ? '#0B0E11' : 'var(--text-primary)') + '">⚔️ Парные</button>',
            '  <button onclick="switchGamesSubTab(\'solo\')" style="padding:10px 4px;border-radius:10px;border:none;font-weight:bold;font-size:12px;cursor:pointer;background:' + (gamesSubTab === 'solo' ? '#F0B90B' : 'rgba(255,255,255,0.08)') + ';color:' + (gamesSubTab === 'solo' ? '#0B0E11' : 'var(--text-primary)') + '">🏆 Одиночные</button>',
            '  <button onclick="switchGamesSubTab(\'team\')" style="padding:10px 4px;border-radius:10px;border:none;font-weight:bold;font-size:12px;cursor:pointer;background:' + (gamesSubTab === 'team' ? '#F0B90B' : 'rgba(255,255,255,0.08)') + ';color:' + (gamesSubTab === 'team' ? '#0B0E11' : 'var(--text-primary)') + '">👥 Командные</button>',
            '</div>',
            '<div id="gamesSubBody"></div>'
        ].join('');

        container.innerHTML = tabsHtml;
        var body = document.getElementById('gamesSubBody');
        if (gamesSubTab === 'duel') renderDuelTab(body, tk);
        else if (gamesSubTab === 'solo') renderSoloTab(body, tk);
        else renderTeamTab(body);
    }
    function renderDuelTab(body, tk) {
        var myId = String(getTgUserId());
        var members = (typeof roomMembersCache !== 'undefined' && roomMembersCache.length) ? roomMembersCache : [];
        var oppOpts = members.filter(function (m) { return String(m.telegram_id) !== myId; })
            .map(function (m) { return '<option value="' + m.telegram_id + '">' + (m.avatar_url || '🚀') + ' ' + m.nickname + '</option>'; }).join('');

        var matchesHtml = (gamesData.matches || []).map(function (m) {
            var st = JSON.parse(m.state_json || '{}');
            var isP1 = String(m.p1_id) === myId;
            var isP2 = String(m.p2_id) === myId;
            var actHtml = '';
            if (m.status === 'pending' && isP2) {
                actHtml = '<div style="display:flex;gap:8px;margin-top:8px">' +
                    '<button onclick="actGameMatch(' + m.id + ',\'accept\')" style="flex:1;padding:9px;border-radius:8px;border:none;background:#0ECB81;color:#0B0E11;font-weight:bold;cursor:pointer">⚔️ Принять (-' + m.stake + ' ' + tk + ')</button>' +
                    '<button onclick="actGameMatch(' + m.id + ',\'decline\')" style="padding:9px 12px;border-radius:8px;border:none;background:#F6465D;color:#fff;font-weight:bold;cursor:pointer">✕</button></div>';
            } else if (m.status === 'pending') {
                actHtml = '<div style="font-size:12px;color:var(--text-muted);margin-top:6px">⏳ Ждём принятия вызова от ' + m.p2_name + '...</div>';
            } else if (m.status === 'active' && (isP1 || isP2)) {
                var myMoved = isP1 ? st.m1 : st.m2;
                actHtml = myMoved
                    ? '<div style="font-size:12px;color:var(--accent-gold);margin-top:6px">✅ Вы выбрали знак! Ждём ход соперника...</div>'
                    : '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px">' +
                      '<button onclick="actGameMatch(' + m.id + ',\'move\',\'rock\')" style="padding:10px;border-radius:8px;border:none;background:rgba(255,255,255,0.12);color:#fff;font-weight:bold;cursor:pointer">✊ Камень</button>' +
                      '<button onclick="actGameMatch(' + m.id + ',\'move\',\'scissors\')" style="padding:10px;border-radius:8px;border:none;background:rgba(255,255,255,0.12);color:#fff;font-weight:bold;cursor:pointer">✌️ Ножницы</button>' +
                      '<button onclick="actGameMatch(' + m.id + ',\'move\',\'paper\')" style="padding:10px;border-radius:8px;border:none;background:rgba(255,255,255,0.12);color:#fff;font-weight:bold;cursor:pointer">✋ Бумага</button></div>';
            }
            return '<article class="card" style="padding:12px;margin-bottom:8px;border-left:4px solid #F0B90B">' +
                '<div style="font-weight:bold">✊ КНБ: ' + m.p1_name + ' (' + (st.s1 || 0) + ') vs ' + m.p2_name + ' (' + (st.s2 || 0) + ')</div>' +
                '<div style="font-size:12px;color:var(--accent-gold);margin-top:2px">Ставка: ' + m.stake + ' ' + tk + (st.last ? ' • ' + st.last : '') + '</div>' +
                actHtml + '</article>';
        }).join('');

        body.innerHTML = [
            '<article class="card" style="padding:14px;margin-bottom:12px">',
            '  <div style="font-weight:bold;color:var(--accent-gold);margin-bottom:8px">⚔️ Вызвать друга (1 на 1)</div>',
            '  <select id="gmTypeSel" style="width:100%;padding:10px;border-radius:10px;margin-bottom:8px">',
            '    <option value="rps">✊ Камень-ножницы-бумага (до 3 побед)</option>',
            '    <option value="gomoku" disabled>⭕ Крестики-нолики 10×10 (скоро)</option>',
            '    <option value="battleship" disabled>🛳️ Морской бой (скоро)</option>',
            '  </select>',
            '  <select id="gmOppSel" style="width:100%;padding:10px;border-radius:10px;margin-bottom:8px">' + (oppOpts || '<option value="">Сначала позовите друзей в комнату</option>') + '</select>',
            '  <div style="display:flex;gap:8px">',
            '    <input id="gmStakeInp" type="number" value="50" min="1" style="width:100px;padding:10px;border-radius:10px">',
            '    <button onclick="createGameMatch()" class="btn-primary" style="flex:1;padding:10px">🎮 Бросить вызов</button>',
            '  </div>',
            '</article>',
            matchesHtml || '<div style="text-align:center;color:var(--text-muted);font-size:13px">Активных дуэлей пока нет. Бросьте вызов первым!</div>'
        ].join('');
    }
    function renderSoloTab(body, tk) {
        var s = gamesData.solo || {};
        var g = s.game || { title: '🏃 Раннер', desc: 'Набери максимум очков!' };
        var leadersHtml = (s.leaders || []).map(function (l, i) {
            return '<div style="display:flex;justify-content:space-between;padding:7px 8px;border-radius:8px;background:rgba(255,255,255,0.05);margin-bottom:4px;font-size:13px">' +
                '<span><b>#' + (i + 1) + '</b> ' + (l.avatar_url || '🚀') + ' ' + l.nickname + '</span>' +
                '<span style="color:#F0B90B;font-weight:bold">' + l.best_score + ' очков</span></div>';
        }).join('');

        var playBtnText = s.free_left > 0
            ? ('▶ Играть бесплатно (осталось ' + s.free_left + ' из 2)')
            : ('▶ Играть за 15 ' + tk + ' (в банк дня)');

        body.innerHTML = [
            '<article class="card" style="padding:14px;margin-bottom:12px;text-align:center">',
            '  <div style="font-size:12px;color:var(--accent-green);font-weight:bold">🏆 ИГРА ДНЯ • ПРИЗОВОЙ БАНК: ' + (s.pot || 0) + ' ' + tk + '</div>',
            '  <h3 style="margin:6px 0;font-size:18px;color:var(--accent-gold)">' + g.title + '</h3>',
            '  <p style="margin:0 0 12px 0;font-size:12px;color:var(--text-muted)">' + g.desc + ' • Ваш рекорд сегодня: <b>' + (s.my_best || 0) + '</b></p>',
            '  <div id="soloGameStage" style="margin-bottom:10px"></div>',
            '  <button id="soloStartBtn" onclick="startSoloRunner(' + (s.free_left <= 0) + ')" class="btn-primary" style="width:100%;padding:12px;font-size:14px">' + playBtnText + '</button>',
            '</article>',
            '<div style="font-weight:bold;font-size:13px;margin-bottom:6px">📊 Таблица лидеров комнаты за сегодня:</div>',
            leadersHtml || '<div style="color:var(--text-muted);font-size:12px">Сегодня рекордов ещё нет — станьте первым!</div>'
        ].join('');
    }

    function renderTeamTab(body) {
        var tv = gamesData.team_vote || { yes: 0, no: 0, my_vote: null };
        body.innerHTML = [
            '<article class="card" style="padding:18px;text-align:center">',
            '  <div style="font-size:36px;margin-bottom:6px">🎭 🎲</div>',
            '  <h3 style="margin:0 0 8px 0;color:var(--accent-gold)">Командные столы: Мафия и Монополия</h3>',
            '  <p style="font-size:13px;color:var(--text-muted);line-height:1.45;margin-bottom:16px">',
            '    Мы готовим большой режим для всей компании: <b>Мафия</b> (с ботом-ведущим и тайными ролями в личке) и <b>Монополия</b> на акциях друзей.<br><br>',
            '    <b>Вам будет интересен такой режим в вашей бирже?</b>',
            '  </p>',
            '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px">',
            '    <button onclick="sendTeamVote(\'yes\')" style="padding:13px;border-radius:12px;border:' + (tv.my_vote === 'yes' ? '2px solid #fff' : 'none') + ';background:#0ECB81;color:#0B0E11;font-weight:bold;font-size:14px;cursor:pointer">👍 Да, ждём! (' + tv.yes + ')</button>',
            '    <button onclick="sendTeamVote(\'no\')" style="padding:13px;border-radius:12px;border:' + (tv.my_vote === 'no' ? '2px solid #fff' : 'none') + ';background:rgba(255,255,255,0.12);color:#fff;font-weight:bold;font-size:14px;cursor:pointer">👎 Пока не надо (' + tv.no + ')</button>',
            '  </div>',
            (tv.my_vote ? '<div style="font-size:12px;color:var(--accent-gold)">✅ Ваш голос учтён! Спасибо за участие.</div>' : ''),
            '</article>'
        ].join('');
    }

    window.createGameMatch = function () {
        var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
        var p2 = document.getElementById('gmOppSel')?.value;
        var stake = Number(document.getElementById('gmStakeInp')?.value || 0);
        if (!p2 || stake <= 0) return alert('Выберите соперника и ставку!');
        gamesFetch('/games/match/create', 'POST', { room_id: rid, game_type: 'rps', p1_id: String(getTgUserId()), p2_id: String(p2), stake: stake })
            .then(function (r) { alert(r.message); loadGamesOverview(); })
            .catch(function (e) { alert(e.message); });
    };

    window.actGameMatch = function (matchId, action, move) {
        gamesFetch('/games/match/action', 'POST', { match_id: matchId, user_id: String(getTgUserId()), action: action, move: move || null })
            .then(function (r) { alert(r.message); loadGamesOverview(); })
            .catch(function (e) { alert(e.message); });
    };

    window.sendTeamVote = function (vote) {
        gamesFetch('/games/team-vote', 'POST', { telegramUserId: String(getTgUserId()), vote: vote })
            .then(function () { loadGamesOverview(); })
            .catch(function (e) { alert(e.message); });
    };

    window.startSoloRunner = function (usePaid) {
        var stage = document.getElementById('soloGameStage');
        var btn = document.getElementById('soloStartBtn');
        if (!stage) return;
        if (btn) btn.style.display = 'none';
        stage.innerHTML = '';

        var cv = document.createElement('canvas');
        cv.width = 320;
        cv.height = 150;
        cv.style.cssText = 'width:100%;max-width:340px;background:#0B0E11;border:1px solid #F0B90B;border-radius:12px;touch-action:manipulation';
        var hint = document.createElement('div');
        hint.textContent = 'Нажимайте на экран, чтобы прыгать!';
        hint.style.cssText = 'font-size:11px;color:var(--text-muted);margin-top:4px';
        stage.appendChild(cv);
        stage.appendChild(hint);

        var ctx = cv.getContext('2d');
        var y = 110, vy = 0, obsX = 320, score = 0, alive = true, speed = 4.2;

        function jump() { if (y >= 108) vy = -10.5; }
        cv.onpointerdown = jump;

        function loop() {
            if (!alive) return;
            ctx.clearRect(0, 0, 320, 150);
            ctx.fillStyle = '#333';
            ctx.fillRect(0, 132, 320, 2);

            vy += 0.55;
            y = Math.min(110, y + vy);
            ctx.fillStyle = '#F0B90B';
            ctx.fillRect(36, y, 22, 22);

            obsX -= speed;
            if (obsX < -16) { obsX = 320; score += 10; speed = Math.min(9.5, speed + 0.15); }
            ctx.fillStyle = '#F6465D';
            ctx.fillRect(obsX, 112, 16, 20);

            ctx.fillStyle = '#fff';
            ctx.font = 'bold 14px sans-serif';
            ctx.fillText('Счёт: ' + score, 10, 22);

            if (obsX < 56 && obsX + 16 > 38 && y + 22 > 114) {
                alive = false;
                var rid = currentRoomId || Number(localStorage.getItem('currentRoomId'));
                gamesFetch('/games/solo/submit', 'POST', { room_id: rid, telegramUserId: String(getTgUserId()), score: score, use_paid: usePaid })
                    .then(function (res) {
                        alert('🏁 Игра окончена! Ваш счёт: ' + score + (res.is_record ? ' (🎉 Новый личный рекорд!)' : ''));
                        loadGamesOverview();
                    })
                    .catch(function (e) { alert(e.message); loadGamesOverview(); });
                return;
            }
            runnerAnim = requestAnimationFrame(loop);
        }
        runnerAnim = requestAnimationFrame(loop);
    };

    document.addEventListener('DOMContentLoaded', initGamesNav);
})();
