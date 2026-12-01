// API wrapper for FastAPI backend (relative paths for Vercel deployment)
const BASE_URL = '/api';

function getTgUserId() {
    return window.Telegram?.WebApp?.initDataUnsafe?.user?.id || 905521855;
}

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

async function getMyRooms() {
    const tgId = getTgUserId();
    const data = await apiRequest(`/user/rooms?telegramUserId=${tgId}`);
    return data.rooms || [];
}
