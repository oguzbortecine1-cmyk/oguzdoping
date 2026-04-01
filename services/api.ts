export const API_URL = 'http://localhost:3001/api';

export const api = {
    async login(username, password) {
        const res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        return res.json();
    },

    async register(username, password) {
        const res = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        return res.json();
    },

    async getUsers() {
        const res = await fetch(`${API_URL}/admin/users`);
        return res.json();
    },

    async updatedCredits(userId, amount) {
        const res = await fetch(`${API_URL}/admin/credits`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, amount })
        });
        return res.json();
    }
};
