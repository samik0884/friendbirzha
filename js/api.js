// API wrapper for FastAPI backend (relative paths for Vercel deployment)
const BASE_URL = '/api';

function getTgUserId() {
    const tgId = window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
    if (tgId) return String(tgId);
    let gid = localStorage.getItem('fb_browser_guest_id');
    if (!gid) {
        gid = 'guest_' + Math.floor(100000 + Math.random() * 900000);
        localStorage.setItem('fb_browser_guest_id', gid);
    }
    return gid;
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
