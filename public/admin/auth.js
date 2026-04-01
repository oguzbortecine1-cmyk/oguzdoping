// Admin Panel Login System
const ADMIN_PASSWORD = 'admin123'; // Şifreyi buradan değiştirebilirsiniz
const LOGIN_KEY = 'catli_admin_logged_in';

// Check if already logged in
function checkAuth() {
    const loggedIn = sessionStorage.getItem(LOGIN_KEY);
    if (loggedIn === 'true') {
        return true;
    }
    return false;
}

// Show login screen
function showLoginScreen() {
    const loginHTML = `
    <div style="position: fixed; inset: 0; background: linear-gradient(135deg, #050505 0%, #0A0F1E 50%, #0F1729 100%); display: flex; align-items: center; justify-content: center; z-index: 9999;">
      <div style="background: rgba(255, 255, 255, 0.05); backdrop-filter: blur(20px); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 1.5rem; padding: 3rem; max-width: 400px; width: 100%;">
        <h2 style="font-size: 2rem; font-weight: 900; text-align: center; margin-bottom: 2rem; background: linear-gradient(to right, #22D3EE, #9333EA); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent;">
          🔐 Admin Girişi
        </h2>
        <form id="login-form" style="display: flex; flex-direction: column; gap: 1.5rem;">
          <div>
            <label style="display: block; margin-bottom: 0.5rem; color: #94a3b8; font-weight: 600; font-size: 0.875rem;">Şifre</label>
            <input type="password" id="password-input" placeholder="Admin şifresini girin" required style="width: 100%; padding: 0.75rem 1rem; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 0.75rem; color: white; font-family: 'Outfit', sans-serif; font-size: 0.95rem;">
          </div>
          <button type="submit" style="padding: 0.75rem 1.5rem; background: linear-gradient(to right, #9333EA, #06B6D4); color: white; border: none; border-radius: 0.75rem; font-family: 'Outfit', sans-serif; font-weight: 700; font-size: 0.95rem; cursor: pointer;">
            Giriş Yap
          </button>
          <p id="error-message" style="color: #f87171; text-align: center; font-size: 0.875rem; display: none;"></p>
        </form>
      </div>
    </div>
  `;

    document.body.insertAdjacentHTML('beforeend', loginHTML);

    document.getElementById('login-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const password = document.getElementById('password-input').value;

        if (password === ADMIN_PASSWORD) {
            sessionStorage.setItem(LOGIN_KEY, 'true');
            location.reload();
        } else {
            const errorMsg = document.getElementById('error-message');
            errorMsg.textContent = 'Hatalı şifre!';
            errorMsg.style.display = 'block';
            document.getElementById('password-input').value = '';
        }
    });
}

// Initialize auth on page load
if (!checkAuth()) {
    showLoginScreen();
}
