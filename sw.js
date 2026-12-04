const CACHE = 'iranGame-v24';
const SHELL = ['./', './index.html', './manifest.json'];

self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
    e.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', e => {
    const r = e.request;
    if (r.method !== 'GET') return;
    const url = new URL(r.url);

    // صفحه‌ها: اول اینترنت، اگر نبود نسخه‌ی ذخیره‌شده
    if (r.mode === 'navigate') {
        e.respondWith(
            fetch(r).then(res => {
                const copy = res.clone();
                caches.open(CACHE).then(c => c.put('./index.html', copy));
                return res;
            }).catch(() => caches.match('./index.html'))
        );
        return;
    }

    // بقیه (فونت و ...): اول ذخیره‌شده
    e.respondWith(
        caches.match(r).then(hit => hit || fetch(r).then(res => {
            if (url.origin === location.origin || url.hostname === 'cdn.jsdelivr.net') {
                const copy = res.clone();
                caches.open(CACHE).then(c => c.put(r, copy));
            }
            return res;
        }).catch(() => hit))
    );
});

function renderOrders() {
    const list = document.getElementById('ordersList');
    const orders = JSON.parse(localStorage.getItem('iranGameOrders')) || [];
    if(list) list.innerHTML = orders.length ? orders.map(o => `<div class="order-card"><b>کد: ${o.code}</b><br>مبلغ: ${o.total}</div>`).join('') : 'هنوز سفارشی ندارید.';
}

// ================= سیستم احراز هویت (Auth) =================
let isLoginMode = true;
const supabaseUrl = 'https://einlxuhgruftfvptsoxs.supabase.co';
const supabaseKey = 'sb_publishable_3C7sEaSxjm25Jg4LSvU-CQ_Gg-L4IFk';
const _supabase = supabase.createClient(supabaseUrl, supabaseKey);

document.getElementById('authToggleLink').addEventListener('click', (e) => {
    e.preventDefault();
    isLoginMode = !isLoginMode;
    document.getElementById('authTitle').innerText = isLoginMode ? 'ورود به ایران گیم' : 'ثبت‌نام در ایران گیم';
    document.getElementById('authSubmitBtn').innerText = isLoginMode ? 'ورود به حساب' : 'ساخت حساب جدید';
    document.getElementById('authToggleText').innerText = isLoginMode ? 'حساب کاربری ندارید؟' : 'قبلاً ثبت‌نام کرده‌اید؟';
    document.getElementById('authToggleLink').innerText = isLoginMode ? 'ثبت‌نام کنید' : 'وارد شوید';
    document.getElementById('authMessage').innerText = '';
});

document.getElementById('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('authEmail').value;
    const password = document.getElementById('authPassword').value;
    const msgEl = document.getElementById('authMessage');
    const btn = document.getElementById('authSubmitBtn');

    btn.innerText = 'لطفا صبر کنید...';
    btn.disabled = true;
    msgEl.innerText = '';

    try {
        if (isLoginMode) {
            const { data, error } = await _supabase.auth.signInWithPassword({ email, password });
            if (error) throw error;
            msgEl.style.color = 'var(--green)';
            msgEl.innerText = '✅ با موفقیت وارد شدید!';
            setTimeout(() => { updateLoginUI(data.user); showPage('dashboard'); }, 1000);
        } else {
            const { data, error } = await _supabase.auth.signUp({ email, password });
            if (error) throw error;
            msgEl.style.color = 'var(--green)';
            msgEl.innerText = '✅ ثبت‌نام موفق! حالا می‌توانید وارد شوید.';
            isLoginMode = true;
            document.getElementById('authTitle').innerText = 'ورود به ایران گیم';
            document.getElementById('authSubmitBtn').innerText = 'ورود به حساب';
        }
    } catch (error) {
        msgEl.style.color = 'var(--red)';
        if(error.message.includes('Invalid login credentials')) msgEl.innerText = '❌ ایمیل یا رمز عبور اشتباه است.';
        else if(error.message.includes('already registered')) msgEl.innerText = '❌ این ایمیل قبلاً ثبت‌نام کرده است.';
        else msgEl.innerText = '❌ خطا: ' + error.message;
    } finally {
        btn.innerText = isLoginMode ? 'ورود به حساب' : 'ساخت حساب جدید';
        btn.disabled = false;
    }
});

function updateLoginUI(user) {
    const loginBtn = document.getElementById('loginBtn');
    if (user) {
        loginBtn.innerText = 'پروفایل کاربری';
        loginBtn.onclick = () => showPage('dashboard');
        loginBtn.style.background = 'var(--green)';
        loginBtn.style.color = 'white';
    } else {
        loginBtn.innerText = 'ورود / ثبت‌نام';
        loginBtn.onclick = () => showPage('login');
        loginBtn.style.background = 'transparent';
        loginBtn.style.color = 'var(--primary)';
    }
}

_supabase.auth.getSession().then(({ data: { session } }) => {
    updateLoginUI(session ? session.user : null);
});
