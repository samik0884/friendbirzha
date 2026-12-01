// Quiz Tournament logic
const quizContainer = document.getElementById('quizContainer');
const startQuizBtn = document.getElementById('startQuizBtn');
let currentQuestionIndex = 0;
let timerInterval = null;
let timeLeft = 30; // 30 сек на спринт

// База вопросов (можно заменить на fetch('/api/quiz/sprint'))
const questionsData = [
    {
        question: "Какая биржа работает в Telegram?",
        options: ["Биржа друзей", "CoinMarketCap", "Binance", "FTX"],
        correct: 0
    },
    {
        question: "Сколько CR нужно для покупки акции?",
        options: ["1 CR", "2.3 CR", "5 CR", "10 CR"],
        correct: 1
    },
    {
        question: "Что такое Вексель?",
        options: ["Долговая расписка", "Банковская карта", "Криптовалюта", "Облигация"],
        correct: 0
    },
    {
        question: "Какой минимальный залог для участия?",
        options: ["1 CR", "+2.3 CR", "5 CR", "Бесплатно"],
        correct: 1
    },
    {
        question: "Как часто сбрасывается турнир?",
        options: ["Каждый день в 00:00", "Раз в неделю", "По желанию администратора", "Никогда"],
        correct: 0
    }
];

// Отображаем вопрос
function showQuestion() {
    if (currentQuestionIndex >= questionsData.length) {
        // Конец спринта — показываем результат
        endQuiz();
        return;
    }
    
    const q = questionsData[currentQuestionIndex];
    let html = `
        <div style="max-width:500px;width:100%;background:var(--card-bg);border-radius:24px;padding:32px;border:1px solid rgba(255,255,255,0.08)"
             style="background:linear-gradient(135deg,var(--bg-secondary),var(--bg-primary));margin-bottom:16px">
            <h2 style="margin-top:0;color:var(--accent-gold);font-size:20px;margin-bottom:24px">Вопрос ${currentQuestionIndex + 1}/${questionsData.length}</h2>
            <p style="text-align:center;font-size:18px;line-height:1.5;min-height:60px">
                ${q.question}
            </p>
        </div>
    `;
    
    // Опции
    html += '<div style="display:flex;flex-direction:column;gap:12px">
';
    q.options.forEach((opt, i) => {
        html += `<button class="quiz-option" data-index="${i}" style="padding:16px 20px;background:rgba(255,255,255,0.03);border-radius:12px;color:white;font-size:16px;text-align:left;cursor:pointer;border:none">
            ${opt}
        </button>`;
    });
    html += '</div>';

    quizContainer.innerHTML = html;
}

// Обработка выбора ответа
const quizOptions = quizContainer.querySelectorAll('.quiz-option');
if (quizOptions.length) {
    quizOptions.forEach(btn => {
        btn.addEventListener('click', () => {
            const selectedIndex = parseInt(btn.dataset.index);
            
            // Проверка правильности
            if (selectedIndex === questionsData[currentQuestionIndex].correct) {
                btn.style.background = '#2ecc71';
                btn.innerHTML += ' ✔';
                window.Telegram.WebApp.HapticFeedback.notificationOccurred('success');
            } else {
                btn.style.background = '#e74c3c';
                btn.innerHTML += ' ❌';
                window.Telegram.WebApp.HapticFeedback.notificationOccurred('error');
            }

            // Ждём 1 сек, затем переходим к следующему вопросу
            setTimeout(() => {
                currentQuestionIndex++;
                showQuestion();
            }, 800);
        });
    });
}

// Таймер спринта
function startTimer() {
    timeLeft = 30; // 30 сек
    updateTimerDisplay();
    
    timerInterval = setInterval(() => {
        timeLeft--;
        updateTimerDisplay();
        
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            endQuiz(true); // Вре́мя вышло
        }
    }, 1000);
}

function updateTimerDisplay() {
    const timerEl = document.querySelector('.quiz-timer');
    if (timerEl) {
        timerEl.textContent = `⏱ Осталось: ${timeLeft} сек`;
        
        // Цвет меняется в зависимости от времени
        if (timeLeft > 15) {
            timerEl.style.color = '#2ecc71';
        } else if (timeLeft > 5) {
            timerEl.style.color = '#f39c12';
        } else {
            timerEl.style.color = '#e74c3c';
        }
    }
}

// Завершение спринта
function endQuiz(timeOut = false) {
    clearInterval(timerInterval);
    
    let score = currentQuestionIndex; // количество правильных ответов
    const maxScore = questionsData.length;
    const percentage = (score / maxScore * 100).toFixed(0);
    
    let html = `
        <div style="max-width:500px;width:100%;background:var(--card-bg);border-radius:24px;padding:32px;border:1px solid rgba(255,255,255,0.08)"
             style="background:linear-gradient(135deg,var(--bg-secondary),var(--bg-primary))">
            <h2 style="margin-top:0;color:var(--accent-gold);font-size:24px;text-align:center">🏆 Результат спринта</h2>
            
            <div class="pulse-bar" style="height:60px;background:${timeOut ? '#e74c3c' : '#2ecc71'};
                 margin-bottom:24px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-weight:bold;color:white;font-size:28px">
                ${percentage}%
            </div>
            
            <p style="text-align:center;color:var(--text-muted);font-size:16px;margin-bottom:32px">
                Вы ответили правильно на ${score} из ${maxScore} вопросов
            </p>
            
            <button class="btn-primary" style="width:90%;padding:16px;font-size:18px;cursor:pointer"
                    onclick="startNewSprint()">
                🚀 Ещё раз
            </button>
        </div>
    `;
    
    // Добавляем таймер в конец спринта
    html += `<p class="quiz-timer" style="text-align:center;color:var(--accent-gold);font-weight:bold;margin-top:24px">
        ⏱ Осталось: ${timeLeft} сек
    </p>`;
    
    quizContainer.innerHTML = html;
}

// Новый спринт
function startNewSprint() {
    currentQuestionIndex = 0;
    quizContainer.innerHTML = '';
    startTimer();
    showQuestion();
}

// Клик по кнопке "Старт" — запускает викторину
if (startQuizBtn) {
    startQuizBtn.addEventListener('click', () => {
        window.Telegram.WebApp.HapticFeedback.impactOccurred('medium');
        startTimer();
        showQuestion();
    });
}

// Ограничение: один спринт в день (localStorage)
const today = new Date().toDateString();
if (localStorage.getItem('quizLastRun') !== today) {
    // Сегодня ещё не играли — всё ок
    localStorage.setItem('quizLastRun', today);
} else {
    // Сегодня уже играли — показываем предупреждение
    quizContainer.innerHTML = `
        <div style="max-width:500px;width:100%;background:#e74c3c;border-radius:24px;padding:32px;text-align:center">
            <h2 style="margin-top:0;color:white;font-size:28px">🚫 Турнир уже проведён сегодня!</h2>
            <p style="color:white;margin-top:16px;font-size:16px">Новый спринт начнётся завтра в 00:00 (МСК).</p>
        </div>
    `;
}
