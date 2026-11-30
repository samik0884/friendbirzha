// Market module: Participants + Pulse bar
const pulseEl = document.getElementById('pulseValue');

// Update pulse value (simulated market movement)
async function updatePulse() {
    try {
        const value = await getMarketPulse();  // from api.js
        pulseEl.textContent = value;
        
        // Add glowing effect when value rises
        if (/\d+\.?\d*$/.test(value) && parseFloat(value) > 102.5) {
            pulseEl.style.boxShadow = `0 0 30px rgba(46, 204, 113, 0.8)`;
        } else {
            pulseEl.style.boxShadow = 'none';
        }
    } catch (e) {
        console.log('Market data not ready yet');
    }
}

// Auto-refresh every 5 seconds
setInterval(updatePulse, 5000);
updatePulse();  // Initial load

// Participants list (stub - would fetch from DB)
const participants = [
    { id: 'U-421', name: 'Алексей K.', balance: '+2.3 CR' },
    { id: 'U-890', name: 'Марина S.', balance: '-1.5 CR' }
];

// Popup card for friend (example interaction)
document.querySelectorAll('.card').forEach(card => {
    card.addEventListener('click', () => {
        const popup = document.createElement('div');
        popup.className = 'popup-card';
        popup.innerHTML = `
            <h3>Друг из биржи</h3>
            <p><b>${participants[0].name}</b></p>
            <span style="color:var(--accent-green)">${participants[0].balance}</span>
            <button>Обменяться акциями</button>
        `;
        document.body.appendChild(popup);
        
        setTimeout(() => popup.remove(), 3000);
    });
});