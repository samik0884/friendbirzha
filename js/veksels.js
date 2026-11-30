// Veksels & Events module
const eventModal = document.getElementById('eventModal');
const pinDisplay = document.getElementById('pinDisplay');
let generatedPin = '';

// Generate random PIN on modal open
eventModal.addEventListener('open', (e) => {
    e.preventDefault();  // Prevent actual dialog behavior for now
    const newPin = Math.random().toString(36).substring(2, 6).toUpperCase();  // A1B2 style
    pinDisplay.textContent = newPin;
    generatedPin = newPin;
});

// Handle form submission (create event)
eventModal.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nameInput = e.target.elements.name.value;
    if (!nameInput) return alert('Введите название сбора');
    
    // Call API to create event
    try {
        const result = await createEvent(nameInput, 'Флеш-сейл в 18:00');
        alert(`Сбор создан! PIN для явки: ${result.pin_code}`);
        e.target.reset();
        // In real app: close modal with .close()
    } catch (err) {
        console.error('Error creating event:', err);
    }
});

// Auto-close button to trigger modal
document.getElementById('openEventModal').addEventListener('click', () => {
    eventModal.showModal();
});