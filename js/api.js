// API wrapper for FastAPI backend (relative paths for Vercel deployment)
const BASE_URL = '/api';  // Works with HTTPS on Vercel, proxy to /api/(.*)

async function apiRequest(endpoint, method = 'GET', body = null) {
    const options = { 
        method, 
        headers: { 'Content-Type': 'application/json' }
    };
    if (body) options.body = JSON.stringify(body);
    
    try {
        const response = await fetch(`${BASE_URL}${endpoint}`, options);
        return await response.json();
    } catch (error) {
        console.error('API error:', endpoint, error);
        throw error;
    }
}

// Market module exports
export async function getMarketPulse() {
    const data = await apiRequest('/market/pulse');
    return data.pulse_value;  // e.g., "102.5 CR"
}

export async function buyStock(userId, symbol, amount) {
    return apiRequest(`/market/buy?user_id=${userId}&symbol=${symbol}&amount=${amount}`, 'POST');
}

// Veksels module exports
export async function createVeksels(amount, dueDate, friendId) {
    return apiRequest('/veksels/create', 'POST', {
        amount, due_date: dueDate, target_user_id: friendId
    });
}

// Events module exports
export async function createEvent(name, description) {
    const result = await apiRequest('/events/create', 'POST', { name, description });
    return result;  // Returns pin_code and timing
}

export async function confirmAttendance(eventId, userId) {
    return apiRequest(`/events/${eventId}/confirm`, 'POST', { user_id: userId });
}

// Quiz module exports
export async function startQuiz() {
    const session = await apiRequest('/quiz/start');
    return session;  // Returns session_token and timer
}

export async function submitAnswer(sessionId, questionIndex, selectedOption) {
    return apiRequest(`/quiz/answer/${sessionId}/${questionIndex}`, 'POST', { 
        answer: selectedOption 
    });
}
