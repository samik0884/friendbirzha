// Veksels tab logic
const vekselCard = document.querySelector('.veksel-card');
if (vekselCard) {
    // Клик по карточке векселя открывает Bottom Sheet с настройкой обеспечения
    vekselCard.addEventListener('click', () => {
        openBottomSheet();
        
        // Показываем форму настройки обеспечения пользователя
        const sheetContent = document.querySelector('#bottomSheet .card');
        if (sheetContent) {
            sheetContent.innerHTML = `
                <div style="text-align:center;">
                    <h2>⚙️ Настройка обеспечения</h2>
                    <p style="margin:16px 0;opacity:0.8">Ваш текущий залог в векселях:</p>
                    
                    <div class="pulse-bar" style="height:50px;background:rgba(234,179,8,0.1);margin-bottom:24px;border-radius:12px">
                        <span id="vekselBalance">+2.3 CR</span>
                    </div>
                    
                    <label style="display:block;margin-bottom:8px;color:var(--text-primary);font-weight:bold">Увеличить залог:</label>
                    <input type="number" min="0" step="1" value="5" placeholder="Сумма в CR">
                    
                    <button class="btn-primary mt-4" style="width:90%;padding:16px;font-size:18px">✔ Подтвердить залог</button>
                </div>
            `;
        }
    });
}

// Клик по кнопке "Создать Вексель" открывает Bottom Sheet с формой
const createVekselsBtn = document.querySelector('.veksel-card button');
if (createVekselsBtn) {
    createVekselsBtn.addEventListener('click', () => {
        openBottomSheet();
        
        const sheetContent = document.querySelector('#bottomSheet .card');
        if (sheetContent) {
            sheetContent.innerHTML = `
                <div style="text-align:center;">
                    <h2>📜 Создать Вексель</h2>
                    <p style="margin:16px 0;opacity:0.8">Вызови друга на долг или испытание.</p>
                    
                    <label style="display:block;margin-bottom:8px;color:var(--text-primary);font-weight:bold">Название:</label>
                    <input type="text" id="vekselNameInput" placeholder="Флеш-сейл в 18:00">
                    
                    <label style="display:block;margin-top:16px;margin-bottom:8px;color:var(--text-primary);font-weight:bold">Сумма (CR):</label>
                    <input type="number" id="vekselAmountInput" placeholder="5">
                    
                    <div class="pulse-bar" style="height:40px;background:#2ecc71;margin-bottom:24px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-weight:bold;color:white">
                        <span>🟢 Активен</span>
                    </div>
                    
                    <button class="btn-primary" style="width:90%;padding:16px;font-size:18px">✔ Подписать вексель</button>
                </div>
            `;
        }
    });
}

// Закрытие Bottom Sheet при клике вне карточки (по желанию)
const mainContent = document.getElementById('appContent');
if (mainContent) {
    mainContent.addEventListener('click', () => {
        // Если клик был не на самой карточке — закрываем sheet
        if (!event.target.closest('.card')) {
            closeBottomSheet();
        }
    });
}
