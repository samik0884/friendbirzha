// Quiz module: Timer + Question display
const startBtn = document.getElementById('startQuizBtn');
let quizSessionId = null;
let timerInterval = null;

startBtn.addEventListener('click', async () => {
    // Start new session via API
    const session = await startQuiz();  // from api.js
    quizSessionId = session.session_id;  
    
    document.getElementById('quizStatus').textContent = `🚀 Спринт открыт! ${session.timer_seconds} сек на вопрос`;
    startBtn.disabled = true;
    startBtn.textContent = 'Вопросы загружаются...';
    
    // Load first question (stub - would use questions.json)
    const questions = [
        { id: 1, text: "Столица Австралии?", options: ["Сидней", "Канберра", "Мельбурн"] },
        { id: 2, text: "Формула воды?", options: ["H2O", "CO2", "NaCl"] }
    ];
    
    renderQuestion(questions[0]);
    startTimer(session.timer_seconds);
});

function renderQuestion(question) {
    const container = document.getElementById('quizContainer');
    let html = `<h3 style="margin-top:24px">${question.text}</h3>`;
    question.options.forEach((opt, idx) => {
        html += `<button class="btn-option" data-index="${idx}">${opt}</button>`;
    });
    container.innerHTML = html;
}

function startTimer(seconds) {
    let timeLeft = seconds;
    const timerEl = document.createElement('div');
    timerEl.className = 'quiz-timer';
    timerEl.style.cssText = 'font-size:48px;color:var(--accent-gold);margin:20px 0;'
    
    timerInterval = setInterval(() => {
        timeLeft--;
        timerEl.textContent = `Время: ${timeLeft} сек`;
        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            alert('⏰ Время вышло!');
            startBtn.disabled = false;
            startBtn.textContent = '🚀 Старт спринта';
            document.getElementById('quizStatus').textContent = 'Спринт завершен. Счёт: 0 из 2';
        }
    }, 1000);
}

// Handle answer submission
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('btn-option')) {
        const index = e.target.dataset.index;
        submitAnswer(index);  // from api.js
    }
});

async function submitAnswer(selectedOption) {
    try {
        const result = await submitAnswer(quizSessionId, 0, selectedOption);
        alert(result.is_correct ? '✅ Верно!' : '❌ Ошибка');
        // Load next question or end quiz
    } catch (err) {
        console.error('Submit error:', err);
    }
}