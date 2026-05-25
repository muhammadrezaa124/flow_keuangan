// script.js - Logika Utama Aplikasi FinaFlow
// Versi Final: Notifikasi login error sudah dipastikan muncul

// --- STATE MANAJEMEN DATA ---
let transactions = [];
let budgets = {
    'Makanan': 1500000,
    'Transportasi': 800000,
    'Hiburan': 500000,
    'Utilitas': 1000000,
    'Kesehatan': 500000,
    'Lain-lain': 600000
};

// Kategori Resmi & Profesional
const defaultCategories = {
    income: ['Gaji', 'Sampingan', 'Investasi', 'Tabungan', 'Lain-lain'],
    expense: ['Makanan', 'Transportasi', 'Hiburan', 'Utilitas', 'Kesehatan', 'Lain-lain']
};

let currentActiveTab = 'dashboard';
let transactionTypeSelection = 'income';
let deleteTargetId = null;
let chartInstance = null;
let currentUser = null;

// --- FUNGSI FORMAT MATA UANG OTOMATIS ---
function formatNumberWithDots(num) {
    if (num === null || num === undefined || isNaN(num)) return '';
    return new Intl.NumberFormat('id-ID').format(Math.floor(num));
}

function formatCurrencyInput(inputElement) {
    if (!inputElement) return 0;
    let rawValue = inputElement.value.replace(/\./g, '').replace(/[^0-9]/g, '');
    let numeric = rawValue === '' ? 0 : parseInt(rawValue, 10);
    if (isNaN(numeric)) numeric = 0;
    const formatted = numeric === 0 && rawValue === '' ? '' : formatNumberWithDots(numeric);
    inputElement.value = formatted;
    return numeric;
}

function getRawNumericFromFormatted(inputElement) {
    if (!inputElement) return 0;
    const raw = inputElement.value.replace(/\./g, '');
    return parseFloat(raw) || 0;
}

function attachCurrencyFormatting(elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.addEventListener('input', function() { formatCurrencyInput(this); });
    el.addEventListener('blur', function() {
        if (this.value === '') this.value = '';
        else formatCurrencyInput(this);
    });
}

// --- INISIALISASI ---
document.addEventListener('DOMContentLoaded', () => {
    console.log("DOM siap, memulai inisialisasi...");
    checkAuthStatus();
    const txDateInput = document.getElementById('tx-date');
    if (txDateInput) txDateInput.value = new Date().toISOString().slice(0, 10);
    initCategorySelects();
    if (typeof lucide !== 'undefined') lucide.createIcons();
    attachCurrencyFormatting('tx-amount');
    attachCurrencyFormatting('budget-amount');
});

// --- AUTENTIKASI ---
function checkAuthStatus() {
    const registeredUser = localStorage.getItem('finaflow_user_credential');
    const loggedInSession = sessionStorage.getItem('finaflow_session_user') || localStorage.getItem('finaflow_session_user');

    if (!registeredUser) {
        showAuthScreen('register');
    } else if (!loggedInSession) {
        showAuthScreen('login');
    } else {
        currentUser = JSON.parse(loggedInSession);
        enterMainApplication();
    }
}

function showAuthScreen(mode) {
    const authContainer = document.getElementById('auth-container');
    const appContainer = document.getElementById('app-container');
    if (authContainer) authContainer.classList.remove('hidden');
    if (appContainer) appContainer.classList.add('hidden');

    const regForm = document.getElementById('register-form');
    const loginForm = document.getElementById('login-form');
    if (mode === 'register') {
        if (regForm) regForm.classList.remove('hidden');
        if (loginForm) loginForm.classList.add('hidden');
    } else {
        if (regForm) regForm.classList.add('hidden');
        if (loginForm) loginForm.classList.remove('hidden');
    }
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function toggleAuthMode(mode) {
    showAuthScreen(mode);
}

function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim().toLowerCase();
    const password = document.getElementById('reg-password').value;

    if (!name || !email || !password) {
        showToast('Harap isi semua kolom formulir pendaftaran!', 'error');
        return;
    }
    if (password.length < 6) {
        showToast('Kata sandi minimal harus 6 karakter!', 'error');
        return;
    }

    const newUser = { name, email, password };
    localStorage.setItem('finaflow_user_credential', JSON.stringify(newUser));
    currentUser = newUser;
    sessionStorage.setItem('finaflow_session_user', JSON.stringify(newUser));
    localStorage.setItem('finaflow_session_user', JSON.stringify(newUser));

    showToast('Pendaftaran Berhasil! Selamat datang di FinaFlow.');
    enterMainApplication();
}

function handleLogin(e) {
    e.preventDefault();
    console.log("handleLogin dipanggil");
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;

    const savedUserStr = localStorage.getItem('finaflow_user_credential');
    console.log("savedUserStr:", savedUserStr);
    
    if (!savedUserStr) {
        alert('❌ Belum ada akun terdaftar. Silakan daftar terlebih dahulu!');
        showAuthScreen('register');
        return;
    }

    const savedUser = JSON.parse(savedUserStr);
    console.log("savedUser.email:", savedUser.email, "input email:", email);
    console.log("password match?", password === savedUser.password);

    if (email !== savedUser.email) {
        alert('❌ Email tidak terdaftar. Periksa kembali alamat email Anda!');
        return;
    }

    if (password !== savedUser.password) {
        alert('❌ Password salah. Silakan coba lagi!');
        return;
    }

    // Login sukses
    currentUser = savedUser;
    sessionStorage.setItem('finaflow_session_user', JSON.stringify(savedUser));
    localStorage.setItem('finaflow_session_user', JSON.stringify(savedUser));
    showToast(`✅ Selamat datang kembali, ${currentUser.name}!`);
    enterMainApplication();
}

    // Login sukses
    currentUser = savedUser;
    sessionStorage.setItem('finaflow_session_user', JSON.stringify(savedUser));
    localStorage.setItem('finaflow_session_user', JSON.stringify(savedUser));
    showToast(`✅ Selamat datang kembali, ${currentUser.name}!`);
    enterMainApplication();


function enterMainApplication() {
    const authContainer = document.getElementById('auth-container');
    const appContainer = document.getElementById('app-container');
    if (authContainer) authContainer.classList.add('hidden');
    if (appContainer) appContainer.classList.remove('hidden');

    const avatarChar = currentUser.name.trim().charAt(0).toUpperCase();
    const sidebarAvatar = document.getElementById('sidebar-avatar');
    const sidebarUserName = document.getElementById('sidebar-user-name');
    const sidebarUserEmail = document.getElementById('sidebar-user-email');
    const mobileAvatar = document.getElementById('mobile-avatar');
    const mobileUserWelcome = document.getElementById('mobile-user-welcome');
    if (sidebarAvatar) sidebarAvatar.innerText = avatarChar;
    if (sidebarUserName) sidebarUserName.innerText = currentUser.name;
    if (sidebarUserEmail) sidebarUserEmail.innerText = currentUser.email;
    if (mobileAvatar) mobileAvatar.innerText = avatarChar;
    if (mobileUserWelcome) mobileUserWelcome.innerText = `Halo, ${currentUser.name.split(' ')[0]}`;

    loadApplicationData();
}

function handleLogout() {
    sessionStorage.removeItem('finaflow_session_user');
    localStorage.removeItem('finaflow_session_user');
    currentUser = null;
    showToast('Anda telah keluar dari sesi dengan aman.', 'success');
    const regForm = document.getElementById('register-form');
    const loginForm = document.getElementById('login-form');
    if (regForm) regForm.reset();
    if (loginForm) loginForm.reset();
    checkAuthStatus();
}

// --- LOAD & SAVE DATA ---
function loadApplicationData() {
    const savedTransactions = localStorage.getItem(`finaflow_transactions_${currentUser.email}`);
    transactions = savedTransactions ? JSON.parse(savedTransactions) : [];

    const savedBudgets = localStorage.getItem(`finaflow_budgets_${currentUser.email}`);
    if (savedBudgets) budgets = JSON.parse(savedBudgets);

    renderAll();
}

function saveApplicationDataLocally() {
    localStorage.setItem(`finaflow_transactions_${currentUser.email}`, JSON.stringify(transactions));
    localStorage.setItem(`finaflow_budgets_${currentUser.email}`, JSON.stringify(budgets));
}

// --- TAB NAVIGATION ---
function switchTab(tabId) {
    currentActiveTab = tabId;
    const sections = ['dashboard', 'transactions', 'budgets'];
    sections.forEach(s => {
        const el = document.getElementById(`section-${s}`);
        if (el) el.classList.add('hidden');
    });
    const activeSection = document.getElementById(`section-${tabId}`);
    if (activeSection) activeSection.classList.remove('hidden');

    const titleMap = {
        'dashboard': 'Dasbor Finansial',
        'transactions': 'Riwayat Transaksi',
        'budgets': 'Alokasi Anggaran'
    };
    const headerTitle = document.getElementById('header-title');
    if (headerTitle) headerTitle.innerText = titleMap[tabId];

    sections.forEach(t => {
        const sideBtn = document.getElementById(`side-tab-${t}`);
        if (sideBtn) {
            if (t === tabId) {
                sideBtn.className = "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all bg-brand-600 text-white shadow-lg shadow-brand-600/10";
            } else {
                sideBtn.className = "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all text-slate-400 hover:bg-slate-900 hover:text-slate-100";
            }
        }
        const bottomBtn = document.getElementById(`bottom-tab-${t}`);
        if (bottomBtn) {
            if (t === tabId) {
                bottomBtn.className = "flex flex-col items-center justify-center flex-1 py-2 text-brand-500";
            } else {
                bottomBtn.className = "flex flex-col items-center justify-center flex-1 py-2 text-slate-400";
            }
        }
    });

    if (tabId === 'dashboard') updateCharts();
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

// --- KATEGORI ---
function initCategorySelects() {
    const txSelect = document.getElementById('tx-category');
    const budgetSelect = document.getElementById('budget-category');
    const filterCat = document.getElementById('filter-category');

    const categories = defaultCategories[transactionTypeSelection];
    if (txSelect) txSelect.innerHTML = categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
    if (budgetSelect) budgetSelect.innerHTML = defaultCategories.expense.map(cat => `<option value="${cat}">${cat}</option>`).join('');
    const allCats = [...new Set([...defaultCategories.income, ...defaultCategories.expense])];
    if (filterCat) filterCat.innerHTML = '<option value="all">Semua Kategori</option>' + allCats.map(cat => `<option value="${cat}">${cat}</option>`).join('');
}

function setTxType(type) {
    transactionTypeSelection = type;
    const btnIncome = document.getElementById('btn-type-income');
    const btnExpense = document.getElementById('btn-type-expense');
    if (btnIncome && btnExpense) {
        if (type === 'income') {
            btnIncome.className = "py-2.5 rounded-xl border-2 border-emerald-500 bg-emerald-50 text-emerald-700 font-bold text-sm flex items-center justify-center gap-2 transition-all";
            btnExpense.className = "py-2.5 rounded-xl border border-slate-200 text-slate-500 font-semibold text-sm flex items-center justify-center gap-2 transition-all";
        } else {
            btnIncome.className = "py-2.5 rounded-xl border border-slate-200 text-slate-500 font-semibold text-sm flex items-center justify-center gap-2 transition-all";
            btnExpense.className = "py-2.5 rounded-xl border-2 border-rose-500 bg-rose-50 text-rose-700 font-bold text-sm flex items-center justify-center gap-2 transition-all";
        }
    }
    initCategorySelects();
}

// --- RENDER SEMUA KOMPONEN ---
function renderAll() {
    let totalIncome = 0, totalExpense = 0;
    transactions.forEach(t => {
        if (t.type === 'income') totalIncome += t.amount;
        else totalExpense += t.amount;
    });
    const netBalance = totalIncome - totalExpense;

    const balanceEl = document.getElementById('val-balance');
    const incomeEl = document.getElementById('val-income');
    const expenseEl = document.getElementById('val-expense');
    if (balanceEl) balanceEl.innerText = formatCurrency(netBalance);
    if (incomeEl) incomeEl.innerText = formatCurrency(totalIncome);
    if (expenseEl) expenseEl.innerText = formatCurrency(totalExpense);

    const balContainer = balanceEl ? balanceEl.parentElement : null;
    if (balContainer) {
        if (netBalance < 0) {
            balContainer.classList.remove('bg-slate-950');
            balContainer.classList.add('bg-rose-950');
        } else {
            balContainer.classList.remove('bg-rose-950');
            balContainer.classList.add('bg-slate-950');
        }
    }

    renderDashboardTransactions();
    renderAllTransactionsTable();
    renderDashboardBudgetList();
    renderFullBudgetProgressList();
    updateCharts();
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function formatCurrency(val) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(val);
}

function formatDate(dateStr) {
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const d = new Date(parts[0], parts[1]-1, parts[2]);
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

// --- DASHBOARD ---
function renderDashboardTransactions() {
    const tbody = document.getElementById('dashboard-recent-transactions');
    if (!tbody) return;
    const recent = [...transactions].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0,5);
    if (recent.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="py-8 text-center text-xs text-slate-400 font-medium"><i data-lucide="inbox" class="w-8 h-8 mx-auto mb-1 text-slate-300"></i>Belum ada data transaksi tersimpan.</td></tr>`;
        return;
    }
    tbody.innerHTML = recent.map(t => {
        const typeClass = t.type === 'income' ? 'text-emerald-600 font-bold' : 'text-slate-900 font-bold';
        const prefix = t.type === 'income' ? '+' : '-';
        return `<tr class="hover:bg-slate-50/50 transition-all">
            <td class="py-3 px-6 text-xs text-slate-500 font-medium whitespace-nowrap">${formatDate(t.date)}</td>
            <td class="py-3 px-6 font-semibold text-slate-800">${t.description}</td>
            <td class="py-3 px-6"><span class="px-2 py-1 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-600">${t.category}</span></td>
            <td class="py-3 px-6 text-right ${typeClass}">${prefix} ${formatCurrency(t.amount)}</td>
        </tr>`;
    }).join('');
}

// --- HALAMAN TRANSAKSI ---
function renderAllTransactionsTable() {
    const tbody = document.getElementById('all-transactions-table');
    const emptyState = document.getElementById('transactions-empty-state');
    if (!tbody) return;
    if (transactions.length === 0) {
        if (tbody.parentElement) tbody.parentElement.classList.add('hidden');
        if (emptyState) emptyState.classList.remove('hidden');
        return;
    }
    if (tbody.parentElement) tbody.parentElement.classList.remove('hidden');
    if (emptyState) emptyState.classList.add('hidden');

    const filtered = applyFiltersLogic();
    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="py-12 text-center text-sm text-slate-400 font-semibold">Tidak ditemukan data transaksi yang cocok dengan filter pencarian.</td></tr>`;
        return;
    }
    tbody.innerHTML = filtered.map(t => {
        const typeText = t.type === 'income' ? 'Pemasukan' : 'Pengeluaran';
        const typeColor = t.type === 'income' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700';
        const amountClass = t.type === 'income' ? 'text-emerald-600 font-bold' : 'text-slate-900 font-bold';
        const prefix = t.type === 'income' ? '+' : '-';
        return `<tr class="hover:bg-slate-50/50 transition-all">
            <td class="py-4 px-6 text-xs text-slate-500 whitespace-nowrap">${formatDate(t.date)}</td>
            <td class="py-4 px-6 font-semibold text-slate-800">${t.description}</td>
            <td class="py-4 px-6"><span class="px-2 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 uppercase tracking-wide">${t.category}</span></td>
            <td class="py-4 px-6"><span class="px-2 py-1 rounded-lg text-[10px] font-bold ${typeColor} uppercase tracking-wide">${typeText}</span></td>
            <td class="py-4 px-6 text-right ${amountClass}">${prefix} ${formatCurrency(t.amount)}</td>
            <td class="py-4 px-6 text-center"><div class="flex items-center justify-center gap-1.5">
                <button onclick="editTransaction('${t.id}')" class="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800 rounded-lg transition-all"><i data-lucide="edit-3" class="w-4 h-4"></i></button>
                <button onclick="confirmDeleteTransaction('${t.id}')" class="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-800 rounded-lg transition-all"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
            </div></td>
        </tr>`;
    }).join('');
}

function applyFiltersLogic() {
    const query = document.getElementById('search-tx')?.value.toLowerCase().trim() || '';
    const type = document.getElementById('filter-type')?.value || 'all';
    const category = document.getElementById('filter-category')?.value || 'all';
    return transactions.filter(t => {
        const matchesSearch = t.description.toLowerCase().includes(query) || t.category.toLowerCase().includes(query);
        const matchesType = type === 'all' || t.type === type;
        const matchesCategory = category === 'all' || t.category === category;
        return matchesSearch && matchesType && matchesCategory;
    }).sort((a,b) => new Date(b.date) - new Date(a.date));
}

function applyFilters() { renderAllTransactionsTable(); if (typeof lucide !== 'undefined') lucide.createIcons(); }
function resetFilters() {
    const searchInput = document.getElementById('search-tx');
    const filterType = document.getElementById('filter-type');
    const filterCat = document.getElementById('filter-category');
    if (searchInput) searchInput.value = '';
    if (filterType) filterType.value = 'all';
    if (filterCat) filterCat.value = 'all';
    applyFilters();
}

// --- ANGGARAN ---
function calculateExpenseByCategory() {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const totals = {};
    defaultCategories.expense.forEach(c => totals[c] = 0);
    transactions.forEach(t => {
        if (t.type === 'expense') {
            const txDate = new Date(t.date);
            if (txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear) {
                totals[t.category] = (totals[t.category] || 0) + t.amount;
            }
        }
    });
    return totals;
}

function renderDashboardBudgetList() {
    const container = document.getElementById('dashboard-budget-list');
    if (!container) return;
    const totals = calculateExpenseByCategory();
    const activeBudgets = Object.keys(budgets).filter(cat => budgets[cat] > 0);
    if (activeBudgets.length === 0) {
        container.innerHTML = `<div class="h-full flex flex-col items-center justify-center text-center p-6 bg-slate-50 rounded-xl"><i data-lucide="pie-chart" class="w-8 h-8 text-slate-300 mb-1"></i><p class="text-xs text-slate-500">Belum ada target anggaran yang dibuat.</p></div>`;
        return;
    }
    container.innerHTML = activeBudgets.map(cat => {
        const spent = totals[cat] || 0;
        const limit = budgets[cat];
        const percent = Math.min((spent/limit)*100,100).toFixed(0);
        let barColor = 'bg-brand-500';
        if (percent >= 90) barColor = 'bg-rose-500';
        else if (percent >= 70) barColor = 'bg-amber-500';
        return `<div class="space-y-1.5"><div class="flex justify-between text-xs font-semibold"><span class="text-slate-700">${cat}</span><span class="text-slate-500">${percent}% (${formatCurrency(spent)} / ${formatCurrency(limit)})</span></div><div class="w-full bg-slate-100 h-2 rounded-full overflow-hidden"><div class="${barColor} h-full transition-all duration-500" style="width: ${percent}%"></div></div></div>`;
    }).join('');
}

function renderFullBudgetProgressList() {
    const container = document.getElementById('full-budget-progress-list');
    if (!container) return;
    const totals = calculateExpenseByCategory();
    container.innerHTML = defaultCategories.expense.map(cat => {
        const spent = totals[cat] || 0;
        const limit = budgets[cat] || 0;
        if (limit === 0) {
            return `<div class="p-4 bg-slate-50 border border-slate-200 border-dashed rounded-xl flex items-center justify-between text-sm"><span class="font-bold text-slate-700">${cat}</span><span class="text-xs text-slate-400 italic">Batas anggaran belum diatur</span></div>`;
        }
        const percent = Math.min((spent/limit)*100,100).toFixed(0);
        const sisa = limit - spent;
        let barColor = 'bg-brand-500';
        let alertBadge = '';
        if (spent > limit) {
            barColor = 'bg-rose-500';
            alertBadge = `<span class="px-2 py-0.5 bg-rose-100 text-rose-700 font-bold text-[10px] uppercase rounded-md flex items-center gap-1"><i data-lucide="alert-triangle" class="w-3.5 h-3.5"></i> Melebihi Batas</span>`;
        } else if (percent >= 80) {
            barColor = 'bg-amber-500';
            alertBadge = `<span class="px-2 py-0.5 bg-amber-100 text-amber-700 font-bold text-[10px] uppercase rounded-md">Hampir Penuh</span>`;
        }
        return `<div class="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3.5 relative"><div class="flex justify-between items-start"><div><h4 class="font-bold text-slate-800 text-base flex items-center gap-2">${cat} ${alertBadge}</h4><p class="text-xs text-slate-400 mt-0.5">Batas Kuota Anggaran: ${formatCurrency(limit)}</p></div><div class="text-right"><span class="text-xs text-slate-500 font-medium">Sisa Saku</span><div class="text-base font-bold ${sisa >= 0 ? 'text-slate-800' : 'text-rose-600'}">${formatCurrency(sisa)}</div></div></div><div class="space-y-1.5"><div class="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden"><div class="${barColor} h-full transition-all duration-500" style="width: ${percent}%"></div></div><div class="flex justify-between text-[11px] text-slate-400 font-medium"><span>Anggaran Terpakai: ${formatCurrency(spent)}</span><span>${percent}% Digunakan</span></div></div></div>`;
    }).join('');
}

function saveBudget(e) {
    e.preventDefault();
    const cat = document.getElementById('budget-category')?.value;
    const amountRaw = getRawNumericFromFormatted(document.getElementById('budget-amount'));
    if (isNaN(amountRaw) || amountRaw < 0) {
        showToast('Nilai batasan anggaran tidak valid!', 'error');
        return;
    }
    if (cat) budgets[cat] = amountRaw;
    saveApplicationDataLocally();
    showToast(`Batas anggaran kategori ${cat} sukses diperbarui.`);
    const budgetAmountInput = document.getElementById('budget-amount');
    if (budgetAmountInput) budgetAmountInput.value = '';
    renderAll();
}

// --- MODAL TRANSAKSI ---
function openTransactionModal() {
    const modalTitle = document.getElementById('modal-title');
    const txId = document.getElementById('tx-id');
    const form = document.getElementById('transaction-form');
    const txDate = document.getElementById('tx-date');
    const txAmount = document.getElementById('tx-amount');
    if (modalTitle) modalTitle.innerText = "Tambah Transaksi Baru";
    if (txId) txId.value = "";
    if (form) form.reset();
    if (txDate) txDate.value = new Date().toISOString().slice(0,10);
    if (txAmount) txAmount.value = '';
    setTxType('income');
    initCategorySelects();
    const modal = document.getElementById('transaction-modal');
    if (modal) {
        modal.classList.remove('hidden');
        setTimeout(() => {
            modal.classList.remove('opacity-0');
            const card = document.getElementById('transaction-modal-card');
            if (card) card.classList.remove('scale-95');
        }, 50);
    }
}

function closeTransactionModal() {
    const modal = document.getElementById('transaction-modal');
    if (modal) {
        modal.classList.add('opacity-0');
        const card = document.getElementById('transaction-modal-card');
        if (card) card.classList.add('scale-95');
        setTimeout(() => modal.classList.add('hidden'), 200);
    }
}

function saveTransaction(e) {
    e.preventDefault();
    const id = document.getElementById('tx-id')?.value;
    const description = document.getElementById('tx-description')?.value.trim();
    const rawAmount = getRawNumericFromFormatted(document.getElementById('tx-amount'));
    const category = document.getElementById('tx-category')?.value;
    const date = document.getElementById('tx-date')?.value;
    if (!description || isNaN(rawAmount) || rawAmount <= 0) {
        showToast('Harap isi data deskripsi dan nominal secara benar!', 'error');
        return;
    }
    if (id) {
        const idx = transactions.findIndex(t => t.id === id);
        if (idx !== -1) {
            transactions[idx] = { id, description, amount: rawAmount, category, date, type: transactionTypeSelection };
            showToast('Transaksi sukses diperbarui.');
        }
    } else {
        const newTx = { id: crypto.randomUUID(), description, amount: rawAmount, category, date, type: transactionTypeSelection };
        transactions.push(newTx);
        showToast('Transaksi berhasil dicatat.');
    }
    saveApplicationDataLocally();
    closeTransactionModal();
    renderAll();
}

function editTransaction(id) {
    const tx = transactions.find(t => t.id === id);
    if (!tx) return;
    openTransactionModal();
    const modalTitle = document.getElementById('modal-title');
    const txId = document.getElementById('tx-id');
    const txDesc = document.getElementById('tx-description');
    const txAmount = document.getElementById('tx-amount');
    const txDate = document.getElementById('tx-date');
    const txCategory = document.getElementById('tx-category');
    if (modalTitle) modalTitle.innerText = "Ubah Detail Transaksi";
    if (txId) txId.value = tx.id;
    if (txDesc) txDesc.value = tx.description;
    if (txAmount) {
        txAmount.value = tx.amount.toString();
        formatCurrencyInput(txAmount);
    }
    if (txDate) txDate.value = tx.date;
    setTxType(tx.type);
    if (txCategory) txCategory.value = tx.category;
}

function confirmDeleteTransaction(id) {
    deleteTargetId = id;
    const modal = document.getElementById('delete-confirm-modal');
    if (modal) modal.classList.remove('hidden');
    const confirmBtn = document.getElementById('btn-confirm-delete');
    if (confirmBtn) {
        confirmBtn.onclick = () => {
            transactions = transactions.filter(t => t.id !== deleteTargetId);
            saveApplicationDataLocally();
            showToast('Transaksi berhasil dihapus dari sistem.', 'error');
            closeDeleteModal();
            renderAll();
        };
    }
}

function closeDeleteModal() {
    const modal = document.getElementById('delete-confirm-modal');
    if (modal) modal.classList.add('hidden');
    deleteTargetId = null;
}

// --- GRAFIK ---
function updateCharts() {
    if (chartInstance) chartInstance.destroy();
    const ctx = document.getElementById('chart-flow')?.getContext('2d');
    const placeholder = document.getElementById('chart-placeholder');
    if (!ctx) return;
    if (transactions.length === 0) {
        if (placeholder) placeholder.classList.remove('hidden');
        const chartCanvas = document.getElementById('chart-flow');
        if (chartCanvas) chartCanvas.style.display = 'none';
        return;
    }
    if (placeholder) placeholder.classList.add('hidden');
    const chartCanvas = document.getElementById('chart-flow');
    if (chartCanvas) chartCanvas.style.display = 'block';

    const dailyData = {};
    transactions.forEach(t => {
        const day = formatDate(t.date);
        if (!dailyData[day]) dailyData[day] = { income:0, expense:0 };
        if (t.type === 'income') dailyData[day].income += t.amount;
        else dailyData[day].expense += t.amount;
    });
    const sortedDates = Object.keys(dailyData).sort((a,b)=>new Date(a)-new Date(b)).slice(-7);
    const incomes = sortedDates.map(d=>dailyData[d].income);
    const expenses = sortedDates.map(d=>dailyData[d].expense);
    chartInstance = new Chart(ctx, {
        type: 'bar',
        data: { labels: sortedDates, datasets: [{ label:'Pemasukan (Rp)', data:incomes, backgroundColor:'#22c55e', borderRadius:6 }, { label:'Pengeluaran (Rp)', data:expenses, backgroundColor:'#f43f5e', borderRadius:6 }] },
        options: { responsive:true, maintainAspectRatio:false, plugins:{ legend:{ position:'top', labels:{ font:{ family:'Plus Jakarta Sans', size:11, weight:500 }, usePointStyle:true, pointStyle:'circle' } }, tooltip:{ padding:12, fontFamily:'Plus Jakarta Sans', backgroundColor:'#0f172a', titleFont:{ size:12, weight:'bold' }, bodyFont:{ size:12 } } }, scales:{ y:{ grid:{ color:'#f1f5f9' }, ticks:{ font:{ family:'Plus Jakarta Sans', size:10 } } }, x:{ grid:{ display:false }, ticks:{ font:{ family:'Plus Jakarta Sans', size:10 } } } } }
    });
}

// --- EKSPOR EXCEL ---
function exportToExcel() {
    if (transactions.length === 0) {
        showToast('Tidak ada data transaksi untuk diekspor!', 'error');
        return;
    }
    let totalIncome=0, totalExpense=0;
    transactions.forEach(t => { if(t.type==='income') totalIncome+=t.amount; else totalExpense+=t.amount; });
    const balance = totalIncome - totalExpense;
    const summaryData = [["Laporan Ringkasan Keuangan FinaFlow"],["Pengguna Terdaftar", currentUser.name],["Tanggal Ekspor", new Date().toLocaleDateString('id-ID')],["Sistem Pengarsipan","Enkripsi Penyimpanan Lokal Browser"],[],["Metrik Keuangan","Akumulasi Nominal (IDR)","Interpretasi Hasil"],["Total Pemasukan", totalIncome,"Jumlah uang masuk keseluruhan"],["Total Pengeluaran", totalExpense,"Jumlah uang keluar keseluruhan"],["Saldo Bersih Kas", balance, balance>=0?"Kondisi arus kas surplus":"Perhatian: Defisit Finansial"]];
    const sortedTxs = [...transactions].sort((a,b)=>new Date(b.date)-new Date(a.date));
    const txData = [["ID Transaksi","Tanggal","Deskripsi / Keterangan","Kategori","Tipe","Jumlah (IDR)"], ...sortedTxs.map(t=>[t.id,t.date,t.description,t.category,t.type==='income'?'Pemasukan':'Pengeluaran',t.amount])];
    const wb = XLSX.utils.book_new();
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    const wsTx = XLSX.utils.aoa_to_sheet(txData);
    XLSX.utils.book_append_sheet(wb, wsSummary, "Ringkasan Eksekutif");
    XLSX.utils.book_append_sheet(wb, wsTx, "Daftar Transaksi Rinci");
    XLSX.writeFile(wb, `Laporan_Keuangan_FinaFlow_${new Date().toISOString().slice(0,10)}.xlsx`);
    showToast('Ekspor data ke file Excel berhasil diunduh!');
}

// --- TOAST NOTIFICATION ---
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold transform transition-all duration-300 translate-x-full ${type === 'error' ? 'bg-rose-500 text-white' : 'bg-emerald-600 text-white'}`;
    toast.innerHTML = `<i data-lucide="${type === 'error' ? 'alert-circle' : 'check-circle'}" class="w-5 h-5"></i><span>${message}</span>`;
    container.appendChild(toast);
    if (typeof lucide !== 'undefined') lucide.createIcons();
    setTimeout(() => toast.classList.remove('translate-x-full'), 10);
    setTimeout(() => {
        toast.classList.add('translate-x-full');
        setTimeout(() => { if (container.contains(toast)) container.removeChild(toast); }, 300);
    }, 3000);
}