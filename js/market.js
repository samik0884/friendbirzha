// Market tab logic
const pulseBar = document.getElementById('pulseBar');
let currentPulseValue = 102.5;

// Обновляем пульс биржи (в реальном приложении — через WebSocket или poll API)
function updatePulse(value) {
    if (value !== null && value !== undefined) {
        currentPulseValue = parseFloat(value);
        pulseBar.innerHTML = `<span>${currentPulseValue} CR</span>`;
        
        // Также обновляем пульс в Bottom Sheet
        const sheetPulseValue = document.getElementById('sheetPulseValue');
        if (sheetPulseValue) {
            sheetPulseValue.textContent = currentPulseValue + ' CR';
        }
    }
}

// Имитация обновления (для демо)
function simulateMarketUpdates() {
    setInterval(() => {
        const change = (Math.random() - 0.48) * 1.5; // небольшое колебание
        currentPulseValue += change;
        updatePulse(currentPulseValue.toFixed(1));
    }, 3000); // каждые 3 сек
}

// Запуск симуляции при загрузке (если нет реального API)
simulateMarketUpdates();