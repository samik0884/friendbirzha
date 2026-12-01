// Quiz Tournament logic (MVP 1.1)
const quizContainer = document.getElementById('quizContainer');
const startQuizBtn = document.getElementById('startQuizBtn');
let currentQuestionIndex = 0;
let correctAnswersCount = 0;
let timerInterval = null;
let timeLeft = 30;

const questionsData = [
    {
        question: "Какая биржа работает прямо внутри Telegram?",
        options: ["Биржа друзей", "CoinMarketCap", "Binance", "FTX"],
        correct: 0
    },
    {
        question: "Какая стартовая цена 1 акции участника?",
        options: ["1 TRS", "10 TRS", "50 TRS", "100 TRS"],
        correct: 1
    },
    {
        question: "Что такое Вексель на нашей бирже?",
        options: ["Долговая расписка или спор", "Банковская карта", "Криптовалюта", "Скидочный купон"],
        correct: 0
    },
    {
        question: "Сколько цифр в PIN-коде подтверждения явки на общий сбор?",
        options: ["2 цифры", "4 цифры", "6 цифр", "8 цифр"],
        correct: 1
    },
    {
        question: "Какой стартовый баланс получает каждый новый участник?",
        options: ["100 TRS", "500 TRS", "1000 TRS", "5000 TRS"],
        correct: 2
    }
];

function showQuestion() {
    if (currentQuestionIndex >= questionsData.length) {
        endQuiz(false);
        return;
    }

    const q = questionsData[currentQuestionIndex];
    let html = `
        <div style="max-width:500px;width:100%;background:var(--card-bg);border-radius:24px;padding:24px;border:1px solid rgba(255,255,255,0.08);margin-bottom:16px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
                <span style="color:var(--accent-gold);font-weight:bold">Вопрос ${currentQuestionIndex + 1}/${questionsData.length}</span>
                <span class="quiz-timer" style="color:var(--accent-green);font-weight:bold">⏱ ${timeLeft} сек</span>
            </div>
            <p style="text-align:center;font-size:18px;line-height:1.5;margin:0">${q.question}</p>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px">
    `;

    q.options.forEach((opt, i) => {
        html += `<button class="quiz-option" onclick="handleQuizAnswer(${i}, this)" style="padding:16px 20px;background:var(--bg-secondary);border-radius:12px;color:var(--text-primary);font-size:16px;text-align:left;cursor:pointer;border:1px solid rgba(255,255,255,0.08)">${opt}</button>`;
    });

    html += '</div>';
    quizContainer.innerHTML = html;
}

function handleQuizAnswer(selectedIndex, btn) {
    document.querySelectorAll('.quiz-option').forEach(b => b.disabled = true);

    if (selectedIndex === questionsData[currentQuestionIndex].correct) {
        correctAnswersCount++;
        btn.style.background = '#0ECB81';
        btn.style.color = '#0B0E11';
        btn.innerHTML += ' ✔';
        window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
    } else {
        btn.style.background = '#F6465D';
        btn.style.color = '#FFFFFF';
        btn.innerHTML += ' ✕';
        window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('error');
    }

    setTimeout(() => {
        currentQuestionIndex++;
        showQuestion();
    }, 650);
}

function startTimer() {
    timeLeft = 30;
    timerInterval = setInterval(() => {
        timeLeft--;
        const timerEl = document.querySelector('.quiz-timer');
        if (timerEl) {
            timerEl.textContent = `⏱ ${timeLeft} сек`;
            if (timeLeft <= 5) timerEl.style.color = '#F6465D';
            else if (timeLeft <= 15) timerEl.style.color = '#F0B90B';
        }
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            endQuiz(true);
        }
    }, 1000);
}

function endQuiz(timeOut = false) {
    clearInterval(timerInterval);
    const maxScore = questionsData.length;
    const percentage = Math.round((correctAnswersCount / maxScore) * 100);

    quizContainer.innerHTML = `
        <div style="max-width:500px;width:100%;background:var(--card-bg);border-radius:24px;padding:28px;border:1px solid rgba(255,255,255,0.08);text-align:center">
            <h2 style="margin-top:0;color:var(--accent-gold);font-size:24px">${timeOut ? '⏰ Время вышло!' : '🏆 Спринт завершён!'}</h2>
            <div style="height:60px;background:${correctAnswersCount >= 3 ? '#0ECB81' : '#F0B90B'};margin:20px 0;border-radius:16px;display:flex;align-items:center;justify-content:center;font-weight:bold;color:#0B0E11;font-size:28px">
                ${percentage}%
            </div>
            <p style="color:var(--text-muted);font-size:16px;margin-bottom:24px">
                Правильных ответов: <b>${correctAnswersCount} из ${maxScore}</b>
            </p>
            <button class="btn-primary" style="width:100%;padding:14px;font-size:16px" onclick="startNewSprint()">
                🚀 Сыграть ещё раз
            </button>
        </div>
    `;
}

function startNewSprint() {
    currentQuestionIndex = 0;
    correctAnswersCount = 0;
    startTimer();
    showQuestion();
}

if (startQuizBtn) {
    startQuizBtn.addEventListener('click', () => {
        window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('medium');
        startNewSprint();
    });
}
