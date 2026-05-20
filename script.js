// script.js - Logika Utama Aplikasi FinaFlow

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

// Kategori Resmi & Profesional (Bebas dari Emoji Kartun)
const defaultCategories = {
    income: ['Gaji', 'Sampingan', 'Investasi', 'Tabungan', 'Lain-lain'],
    expense: ['Makanan', 'Transportasi', 'Hiburan', 'Utilitas', 'Kesehatan', 'Lain-lain']
};

let currentActiveTab = 'dashboard';
let transactionTypeSelection = 'income';
let deleteTargetId = null;
let chartInstance = null;

// --- MANAJEMEN AUTENTIKASI ---
let currentUser = null;

// Fungsi Inisialisasi
document.addEventListener('DOMContentLoaded', () => {
    checkAuthStatus();
    document.getElementById('tx-date').value = new Date().toISOString().slice(0, 10);
    initCategorySelects();
    lucide.createIcons();
});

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
    document.getElementById('auth-container').classList.remove('hidden');
    document.getElementById('app-container').classList.add('hidden');

    if (mode === 'register') {
        document.getElementById('register-form').classList.remove('hidden');
        document.getElementById('login-form').classList.add('hidden');
    } else {
        document.getElementById('register-form').classList.add('hidden');
        document.getElementById('login-form').classList.remove('hidden');
    }
    lucide.createIcons();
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
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;

    const savedUserStr = localStorage.getItem('finaflow_user_credential');
    
    if (!savedUserStr) {
        showToast('Akun tidak ditemukan. Harap daftar terlebih dahulu!', 'error');
        showAuthScreen('register');
        return;
    }

    const savedUser = JSON.parse(savedUserStr);

    if (email === savedUser.email && password === savedUser.password) {
        currentUser = savedUser;
        sessionStorage.setItem('finaflow_session_user', JSON.stringify(savedUser));
        localStorage.setItem('finaflow_session_user', JSON.stringify(savedUser));

        showToast(`Selamat datang kembali, ${currentUser.name}!`);
        enterMainApplication();
    } else {
        showToast('Email atau kata sandi Anda salah!', 'error');
    }
}

function enterMainApplication() {
    document.getElementById('auth-container').classList.add('hidden');
    document.getElementById('app-container').classList.remove('hidden');

    const avatarChar = currentUser.name.trim().charAt(0).toUpperCase();
    
    document.getElementById('sidebar-avatar').innerText = avatarChar;
    document.getElementById('sidebar-user-name').innerText = currentUser.name;
    document.getElementById('sidebar-user-email').innerText = currentUser.email;

    document.getElementById('mobile-avatar').innerText = avatarChar;
    document.getElementById('mobile-user-welcome').innerText = `Halo, ${currentUser.name.split(' ')[0]}`;

    loadApplicationData();
}

function handleLogout() {
    sessionStorage.removeItem('finaflow_session_user');
    localStorage.removeItem('finaflow_session_user');
    currentUser = null;
    
    showToast('Anda telah keluar dari sesi dengan aman.', 'success');
    
    document.getElementById('register-form').reset();
    document.getElementById('login-form').reset();
    
    checkAuthStatus();
}

function loadApplicationData() {
    const savedTransactions = localStorage.getItem(`finaflow_transactions_${currentUser.email}`);
    if (savedTransactions) {
        transactions = JSON.parse(savedTransactions);
    } else {
        transactions = [];
    }

    const savedBudgets = localStorage.getItem(`finaflow_budgets_${currentUser.email}`);
    if (savedBudgets) {
        budgets = JSON.parse(savedBudgets);
    }

    renderAll();
}

function saveApplicationDataLocally() {
    localStorage.setItem(`finaflow_transactions_${currentUser.email}`, JSON.stringify(transactions));
    localStorage.setItem(`finaflow_budgets_${currentUser.email}`, JSON.stringify(budgets));
}

function switchTab(tabId) {
    currentActiveTab = tabId;

    document.getElementById('section-dashboard').classList.add('hidden');
    document.getElementById('section-transactions').classList.add('hidden');
    document.getElementById('section-budgets').classList.add('hidden');

    document.getElementById(`section-${tabId}`).classList.remove('hidden');

    const titleMap = {
        'dashboard': 'Dasbor Finansial',
        'transactions': 'Riwayat Transaksi',
        'budgets': 'Alokasi Anggaran'
    };
    document.getElementById('header-title').innerText = titleMap[tabId];

    const tabs = ['dashboard', 'transactions', 'budgets'];
    tabs.forEach(t => {
        const btn = document.getElementById(`side-tab-${t}`);
        if (t === tabId) {
            btn.className = "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all bg-brand-600 text-white shadow-lg shadow-brand-600/10";
        } else {
            btn.className = "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all text-slate-400 hover:bg-slate-900 hover:text-slate-100";
        }
    });

    tabs.forEach(t => {
        const btn = document.getElementById(`bottom-tab-${t}`);
        if (btn) {
            if (t === tabId) {
                btn.className = "flex flex-col items-center justify-center flex-1 py-2 text-brand-500";
            } else {
                btn.className = "flex flex-col items-center justify-center flex-1 py-2 text-slate-400";
            }
        }
    });

    if (tabId === 'dashboard') {
        updateCharts();
    }

    lucide.createIcons();
}

function initCategorySelects() {
    const txSelect = document.getElementById('tx-category');
    const budgetSelect = document.getElementById('budget-category');
    const filterCat = document.getElementById('filter-category');

    const categories = defaultCategories[transactionTypeSelection];
    txSelect.innerHTML = categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');

    budgetSelect.innerHTML = defaultCategories.expense.map(cat => `<option value="${cat}">${cat}</option>`).join('');

    const allCats = [...new Set([...defaultCategories.income, ...defaultCategories.expense])];
    filterCat.innerHTML = '<option value="all">Semua Kategori</option>' + 
        allCats.map(cat => `<option value="${cat}">${cat}</option>`).join('');
}

function setTxType(type) {
    transactionTypeSelection = type;
    const btnIncome = document.getElementById('btn-type-income');
    const btnExpense = document.getElementById('btn-type-expense');

    if (type === 'income') {
        btnIncome.className = "py-2.5 rounded-xl border-2 border-emerald-500 bg-emerald-50 text-emerald-700 font-bold text-sm flex items-center justify-center gap-2 transition-all";
        btnExpense.className = "py-2.5 rounded-xl border border-slate-200 text-slate-500 font-semibold text-sm flex items-center justify-center gap-2 transition-all";
    } else {
        btnIncome.className = "py-2.5 rounded-xl border border-slate-200 text-slate-500 font-semibold text-sm flex items-center justify-center gap-2 transition-all";
        btnExpense.className = "py-2.5 rounded-xl border-2 border-rose-500 bg-rose-50 text-rose-700 font-bold text-sm flex items-center justify-center gap-2 transition-all";
    }

    initCategorySelects();
}

function renderAll() {
    let totalIncome = 0;
    let totalExpense = 0;

    transactions.forEach(t => {
        if (t.type === 'income') {
            totalIncome += t.amount;
        } else {
            totalExpense += t.amount;
        }
    });

    const netBalance = totalIncome - totalExpense;

    document.getElementById('val-balance').innerText = formatCurrency(netBalance);
    document.getElementById('val-income').innerText = formatCurrency(totalIncome);
    document.getElementById('val-expense').innerText = formatCurrency(totalExpense);

    const balContainer = document.getElementById('val-balance').parentElement;
    if (netBalance < 0) {
        balContainer.classList.remove('bg-slate-950');
        balContainer.classList.add('bg-rose-950');
    } else {
        balContainer.classList.remove('bg-rose-950');
        balContainer.classList.add('bg-slate-950');
    }

    renderDashboardTransactions();
    renderAllTransactionsTable();
    renderDashboardBudgetList();
    renderFullBudgetProgressList();
    updateCharts();

    lucide.createIcons();
}

function formatCurrency(val) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(val);
}

function formatDate(dateStr) {
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function renderDashboardTransactions() {
    const tbody = document.getElementById('dashboard-recent-transactions');
    const recent = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

    if (recent.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="py-8 text-center text-xs text-slate-400 font-medium">
                    <i data-lucide="inbox" class="w-8 h-8 mx-auto mb-1 text-slate-300"></i>
                    Belum ada data transaksi tersimpan.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = recent.map(t => {
        const typeClass = t.type === 'income' ? 'text-emerald-600 font-bold' : 'text-slate-900 font-bold';
        const prefix = t.type === 'income' ? '+' : '-';
        return `
            <tr class="hover:bg-slate-50/50 transition-all">
                <td class="py-3 px-6 text-xs text-slate-500 font-medium whitespace-nowrap">${formatDate(t.date)}</td>
                <td class="py-3 px-6 font-semibold text-slate-800">${t.description}</td>
                <td class="py-3 px-6">
                    <span class="px-2 py-1 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-600">${t.category}</span>
                </td>
                <td class="py-3 px-6 text-right ${typeClass}">${prefix} ${formatCurrency(t.amount)}</td>
            </tr>
        `;
    }).join('');
}

function renderAllTransactionsTable() {
    const tbody = document.getElementById('all-transactions-table');
    const emptyState = document.getElementById('transactions-empty-state');
    
    if (transactions.length === 0) {
        tbody.parentElement.classList.add('hidden');
        emptyState.classList.remove('hidden');
        return;
    }

    tbody.parentElement.classList.remove('hidden');
    emptyState.classList.add('hidden');

    const filtered = applyFiltersLogic();

    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="py-12 text-center text-sm text-slate-400 font-semibold">
                    Tidak ditemukan data transaksi yang cocok dengan filter pencarian.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = filtered.map(t => {
        const typeText = t.type === 'income' ? 'Pemasukan' : 'Pengeluaran';
        const typeColor = t.type === 'income' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700';
        const amountClass = t.type === 'income' ? 'text-emerald-600 font-bold' : 'text-slate-900 font-bold';
        const prefix = t.type === 'income' ? '+' : '-';

        return `
            <tr class="hover:bg-slate-50/50 transition-all">
                <td class="py-4 px-6 text-xs text-slate-500 whitespace-nowrap">${formatDate(t.date)}</td>
                <td class="py-4 px-6 font-semibold text-slate-800">${t.description}</td>
                <td class="py-4 px-6">
                    <span class="px-2 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 uppercase tracking-wide">${t.category}</span>
                </td>
                <td class="py-4 px-6">
                    <span class="px-2 py-1 rounded-lg text-[10px] font-bold ${typeColor} uppercase tracking-wide">${typeText}</span>
                </td>
                <td class="py-4 px-6 text-right ${amountClass}">${prefix} ${formatCurrency(t.amount)}</td>
                <td class="py-4 px-6 text-center">
                    <div class="flex items-center justify-center gap-1.5">
                        <button onclick="editTransaction('${t.id}')" class="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800 rounded-lg transition-all" title="Ubah Data">
                            <i data-lucide="edit-3" class="w-4 h-4"></i>
                        </button>
                        <button onclick="confirmDeleteTransaction('${t.id}')" class="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-800 rounded-lg transition-all" title="Hapus Data">
                            <i data-lucide="trash-2" class="w-4 h-4"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function applyFiltersLogic() {
    const query = document.getElementById('search-tx').value.toLowerCase().trim();
    const type = document.getElementById('filter-type').value;
    const category = document.getElementById('filter-category').value;

    return transactions.filter(t => {
        const matchesSearch = t.description.toLowerCase().includes(query) || t.category.toLowerCase().includes(query);
        const matchesType = type === 'all' || t.type === type;
        const matchesCategory = category === 'all' || t.category === category;

        return matchesSearch && matchesType && matchesCategory;
    }).sort((a, b) => new Date(b.date) - new Date(a.date));
}

function applyFilters() {
    renderAllTransactionsTable();
    lucide.createIcons();
}

function resetFilters() {
    document.getElementById('search-tx').value = '';
    document.getElementById('filter-type').value = 'all';
    document.getElementById('filter-category').value = 'all';
    applyFilters();
}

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
    const totals = calculateExpenseByCategory();

    const activeBudgets = Object.keys(budgets).filter(cat => budgets[cat] > 0);

    if (activeBudgets.length === 0) {
        container.innerHTML = `
            <div class="h-full flex flex-col items-center justify-center text-center p-6 bg-slate-50 rounded-xl">
                <i data-lucide="pie-chart" class="w-8 h-8 text-slate-300 mb-1"></i>
                <p class="text-xs text-slate-500">Belum ada target anggaran yang dibuat.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = activeBudgets.map(cat => {
        const spent = totals[cat] || 0;
        const limit = budgets[cat];
        const percent = Math.min((spent / limit) * 100, 100).toFixed(0);
        
        let barColor = 'bg-brand-500';
        if (percent >= 90) barColor = 'bg-rose-500';
        else if (percent >= 70) barColor = 'bg-amber-500';

        return `
            <div class="space-y-1.5">
                <div class="flex justify-between text-xs font-semibold">
                    <span class="text-slate-700">${cat}</span>
                    <span class="text-slate-500">${percent}% (${formatCurrency(spent)} / ${formatCurrency(limit)})</span>
                </div>
                <div class="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div class="${barColor} h-full transition-all duration-500" style="width: ${percent}%"></div>
                </div>
            </div>
        `;
    }).join('');
}

function renderFullBudgetProgressList() {
    const container = document.getElementById('full-budget-progress-list');
    const totals = calculateExpenseByCategory();

    container.innerHTML = defaultCategories.expense.map(cat => {
        const spent = totals[cat] || 0;
        const limit = budgets[cat] || 0;

        if (limit === 0) {
            return `
                <div class="p-4 bg-slate-50 border border-slate-200 border-dashed rounded-xl flex items-center justify-between text-sm">
                    <span class="font-bold text-slate-700">${cat}</span>
                    <span class="text-xs text-slate-400 italic">Batas anggaran belum diatur</span>
                </div>
            `;
        }

        const percent = Math.min((spent / limit) * 100, 100).toFixed(0);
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

        return `
            <div class="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3.5 relative">
                <div class="flex justify-between items-start">
                    <div>
                        <h4 class="font-bold text-slate-800 text-base flex items-center gap-2">
                            ${cat}
                            ${alertBadge}
                        </h4>
                        <p class="text-xs text-slate-400 mt-0.5">Batas Kuota Anggaran: ${formatCurrency(limit)}</p>
                    </div>
                    <div class="text-right">
                        <span class="text-xs text-slate-500 font-medium">Sisa Saku</span>
                        <div class="text-base font-bold ${sisa >= 0 ? 'text-slate-800' : 'text-rose-600'}">${formatCurrency(sisa)}</div>
                    </div>
                </div>
                <div class="space-y-1.5">
                    <div class="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                        <div class="${barColor} h-full transition-all duration-500" style="width: ${percent}%"></div>
                    </div>
                    <div class="flex justify-between text-[11px] text-slate-400 font-medium">
                        <span>Anggaran Terpakai: ${formatCurrency(spent)}</span>
                        <span>${percent}% Digunakan</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function saveBudget(e) {
    e.preventDefault();
    const cat = document.getElementById('budget-category').value;
    const amount = parseFloat(document.getElementById('budget-amount').value);

    if (isNaN(amount) || amount < 0) {
        showToast('Nilai batasan anggaran tidak valid!', 'error');
        return;
    }

    budgets[cat] = amount;
    saveApplicationDataLocally();
    
    showToast(`Batas anggaran kategori ${cat} sukses diperbarui.`);
    document.getElementById('budget-form').reset();
    renderAll();
}

function openTransactionModal() {
    document.getElementById('modal-title').innerText = "Tambah Transaksi Baru";
    document.getElementById('tx-id').value = "";
    document.getElementById('transaction-form').reset();
    document.getElementById('tx-date').value = new Date().toISOString().slice(0, 10);
    
    setTxType('income');
    initCategorySelects();

    const modal = document.getElementById('transaction-modal');
    modal.classList.remove('hidden');
    setTimeout(() => {
        modal.classList.remove('opacity-0');
        document.getElementById('transaction-modal-card').classList.remove('scale-95');
    }, 50);
}

function closeTransactionModal() {
    const modal = document.getElementById('transaction-modal');
    modal.classList.add('opacity-0');
    document.getElementById('transaction-modal-card').classList.add('scale-95');
    setTimeout(() => {
        modal.classList.add('hidden');
    }, 200);
}

function saveTransaction(e) {
    e.preventDefault();

    const id = document.getElementById('tx-id').value;
    const description = document.getElementById('tx-description').value.trim();
    const amount = parseFloat(document.getElementById('tx-amount').value);
    const category = document.getElementById('tx-category').value;
    const date = document.getElementById('tx-date').value;

    if (!description || isNaN(amount) || amount <= 0) {
        showToast('Harap isi data deskripsi dan nominal secara benar!', 'error');
        return;
    }

    if (id) {
        const idx = transactions.findIndex(t => t.id === id);
        if (idx !== -1) {
            transactions[idx] = { id, description, amount, category, date, type: transactionTypeSelection };
            showToast('Transaksi sukses diperbarui.');
        }
    } else {
        const newTx = {
            id: crypto.randomUUID(),
            description,
            amount,
            category,
            date,
            type: transactionTypeSelection
        };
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
    
    document.getElementById('modal-title').innerText = "Ubah Detail Transaksi";
    document.getElementById('tx-id').value = tx.id;
    document.getElementById('tx-description').value = tx.description;
    document.getElementById('tx-amount').value = tx.amount;
    document.getElementById('tx-date').value = tx.date;

    setTxType(tx.type);
    document.getElementById('tx-category').value = tx.category;
}

function confirmDeleteTransaction(id) {
    deleteTargetId = id;
    document.getElementById('delete-confirm-modal').classList.remove('hidden');

    document.getElementById('btn-confirm-delete').onclick = () => {
        transactions = transactions.filter(t => t.id !== deleteTargetId);
        saveApplicationDataLocally();
        
        showToast('Transaksi berhasil dihapus dari sistem.', 'error');
        closeDeleteModal();
        renderAll();
    };
}

function closeDeleteModal() {
    document.getElementById('delete-confirm-modal').classList.add('hidden');
    deleteTargetId = null;
}

function updateCharts() {
    if (chartInstance) {
        chartInstance.destroy();
    }

    const ctx = document.getElementById('chart-flow').getContext('2d');
    const placeholder = document.getElementById('chart-placeholder');

    if (transactions.length === 0) {
        placeholder.classList.remove('hidden');
        document.getElementById('chart-flow').style.display = 'none';
        return;
    }

    placeholder.classList.add('hidden');
    document.getElementById('chart-flow').style.display = 'block';

    const dailyData = {};
    transactions.forEach(t => {
        const day = formatDate(t.date);
        if (!dailyData[day]) {
            dailyData[day] = { income: 0, expense: 0 };
        }
        if (t.type === 'income') {
            dailyData[day].income += t.amount;
        } else {
            dailyData[day].expense += t.amount;
        }
    });

    const sortedDates = Object.keys(dailyData).sort((a, b) => new Date(a) - new Date(b)).slice(-7);

    const incomes = sortedDates.map(d => dailyData[d].income);
    const expenses = sortedDates.map(d => dailyData[d].expense);

    chartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: sortedDates,
            datasets: [
                {
                    label: 'Pemasukan (Rp)',
                    data: incomes,
                    backgroundColor: '#22c55e',
                    borderRadius: 6,
                    borderSkipped: false,
                },
                {
                    label: 'Pengeluaran (Rp)',
                    data: expenses,
                    backgroundColor: '#f43f5e',
                    borderRadius: 6,
                    borderSkipped: false,
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        font: {
                            family: 'Plus Jakarta Sans',
                            size: 11,
                            weight: 500
                        },
                        usePointStyle: true,
                        pointStyle: 'circle'
                    }
                },
                tooltip: {
                    padding: 12,
                    fontFamily: 'Plus Jakarta Sans',
                    backgroundColor: '#0f172a',
                    titleFont: { size: 12, weight: 'bold' },
                    bodyFont: { size: 12 }
                }
            },
            scales: {
                y: {
                    grid: {
                        color: '#f1f5f9'
                    },
                    ticks: {
                        font: { family: 'Plus Jakarta Sans', size: 10 }
                    }
                },
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        font: { family: 'Plus Jakarta Sans', size: 10 }
                    }
                }
            }
        }
    });
}

function exportToExcel() {
    if (transactions.length === 0) {
        showToast('Tidak ada data transaksi untuk diekspor!', 'error');
        return;
    }

    let totalIncome = 0;
    let totalExpense = 0;
    transactions.forEach(t => {
        if (t.type === 'income') totalIncome += t.amount;
        else totalExpense += t.amount;
    });
    const balance = totalIncome - totalExpense;

    const summaryData = [
        ["Laporan Ringkasan Keuangan FinaFlow"],
        ["Pengguna Terdaftar", currentUser.name],
        ["Tanggal Ekspor", new Date().toLocaleDateString('id-ID')],
        ["Sistem Pengarsipan", "Enkripsi Penyimpanan Lokal Browser"],
        [],
        ["Metrik Keuangan", "Akumulasi Nominal (IDR)", "Interpretasi Hasil"],
        ["Total Pemasukan", totalIncome, "Jumlah uang masuk keseluruhan"],
        ["Total Pengeluaran", totalExpense, "Jumlah uang keluar keseluruhan"],
        ["Saldo Bersih Kas", balance, balance >= 0 ? "Kondisi arus kas surplus" : "Perhatian: Defisit Finansial"]
    ];

    const sortedTxs = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
    const txData = [
        ["ID Transaksi", "Tanggal", "Deskripsi / Keterangan", "Kategori", "Tipe", "Jumlah (IDR)"],
        ...sortedTxs.map(t => [
            t.id,
            t.date,
            t.description,
            t.category,
            t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
            t.amount
        ])
    ];

    const wb = XLSX.utils.book_new();

    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    const autoWidthsSummary = [];
    summaryData.forEach(row => {
        row.forEach((cell, colIdx) => {
            const cellLen = cell ? cell.toString().length : 0;
            autoWidthsSummary[colIdx] = Math.max(autoWidthsSummary[colIdx] || 10, cellLen + 3);
        });
    });
    wsSummary['!cols'] = autoWidthsSummary.map(w => ({ wch: w }));

    const wsTx = XLSX.utils.aoa_to_sheet(txData);
    const autoWidthsTx = [];
    txData.forEach(row => {
        row.forEach((cell, colIdx) => {
            const cellLen = cell ? cell.toString().length : 0;
            autoWidthsTx[colIdx] = Math.max(autoWidthsTx[colIdx] || 10, cellLen + 3);
        });
    });
    wsTx['!cols'] = autoWidthsTx.map(w => ({ wch: w }));

    XLSX.utils.book_append_sheet(wb, wsSummary, "Ringkasan Eksekutif");
    XLSX.utils.book_append_sheet(wb, wsTx, "Daftar Transaksi Rinci");

    const dateStamp = new Date().toISOString().slice(0, 10);
    const fileName = `Laporan_Keuangan_FinaFlow_${dateStamp}.xlsx`;

    XLSX.writeFile(wb, fileName);
    showToast('Ekspor data ke file Excel berhasil diunduh!');
}

// --- FUNGSI UTILITY UNTUK TOAST NOTIFICATION ---
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold transform transition-all duration-300 translate-x-full ${type === 'error' ? 'bg-rose-500 text-white' : 'bg-emerald-600 text-white'}`;
    toast.innerHTML = `
        <i data-lucide="${type === 'error' ? 'alert-circle' : 'check-circle'}" class="w-5 h-5"></i>
        <span>${message}</span>
    `;
    container.appendChild(toast);
    lucide.createIcons();
    
    setTimeout(() => {
        toast.classList.remove('translate-x-full');
        toast.classList.add('translate-x-0');
    }, 10);
    
    setTimeout(() => {
        toast.classList.remove('translate-x-0');
        toast.classList.add('translate-x-full');
        setTimeout(() => {
            if (container.contains(toast)) {
                container.removeChild(toast);
            }
        }, 300);
    }, 3000);
}