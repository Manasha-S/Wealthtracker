// State
let transactions = [];

// DOM Elements
const balanceEl = document.getElementById('total-balance');

// New DOM Elements for All-Time and Monthly
const allTimeIncomeEl = document.getElementById('all-time-income');
const allTimeExpenseEl = document.getElementById('all-time-expense');
const monthlyIncomeEl = document.getElementById('monthly-income');
const monthlyExpenseEl = document.getElementById('monthly-expense');
const filteredPeriodTitleEl = document.getElementById('filtered-period-title');

const listEl = document.getElementById('transaction-list');
const form = document.getElementById('transaction-form');
const descInput = document.getElementById('desc');
const amountInput = document.getElementById('amount');
const dateInput = document.getElementById('date');
const emptyState = document.getElementById('empty-state');
const filterSelect = document.getElementById('month-filter');

const exportBtn = document.getElementById('export-btn');
const importBtn = document.getElementById('import-btn');
const importFile = document.getElementById('import-file');

// Initialize
function init() {
    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    dateInput.value = today;

    // Load from LocalStorage
    const savedTransactions = localStorage.getItem('wealth_tracker_transactions');
    if (savedTransactions) {
        transactions = JSON.parse(savedTransactions);
    }
    
    setupFilters();
    updateUI();
}

// Generate unique ID
function generateID() {
    return Math.floor(Math.random() * 100000000).toString();
}

// Format currency in Indian Rupees
function formatCurrency(amount) {
    return '₹' + parseFloat(amount).toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,');
}

// Format date nicely
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

// Setup Month Filters based on existing transactions
function setupFilters() {
    const currentSelection = filterSelect.value || 'current';
    filterSelect.innerHTML = '<option value="current">Current Month</option><option value="all">All Time</option>';
    
    const months = new Set();
    transactions.forEach(t => {
        const date = new Date(t.date);
        const monthYear = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
        months.add(monthYear);
    });

    const sortedMonths = Array.from(months).sort().reverse();
    
    sortedMonths.forEach(month => {
        const [year, m] = month.split('-');
        const dateObj = new Date(year, parseInt(m) - 1, 1);
        const monthName = dateObj.toLocaleString('default', { month: 'long', year: 'numeric' });
        
        const option = document.createElement('option');
        option.value = month;
        option.innerText = monthName;
        filterSelect.appendChild(option);
    });

    if(Array.from(filterSelect.options).some(opt => opt.value === currentSelection)) {
        filterSelect.value = currentSelection;
    } else {
        filterSelect.value = 'current';
    }
}

filterSelect.addEventListener('change', updateUI);

function isCurrentMonth(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
}

// Add transaction
form.addEventListener('submit', (e) => {
    e.preventDefault();

    const text = descInput.value.trim();
    const amount = +amountInput.value;
    const date = dateInput.value;
    const type = document.querySelector('input[name="type"]:checked').value;

    if (text === '' || isNaN(amount) || amount <= 0 || !date) {
        alert('Please enter valid data');
        return;
    }

    const transaction = {
        id: generateID(),
        text,
        amount,
        date,
        type
    };

    transactions.unshift(transaction); // Add to top

    storageUpdate();
    setupFilters();
    updateUI();

    descInput.value = '';
    amountInput.value = '';
});

// Delete transaction
function removeTransaction(id) {
    if(confirm('Are you sure you want to delete this transaction?')) {
        transactions = transactions.filter(t => t.id !== id);
        storageUpdate();
        setupFilters();
        updateUI();
    }
}

// Update Local Storage
function storageUpdate() {
    localStorage.setItem('wealth_tracker_transactions', JSON.stringify(transactions));
}

// Data Export
exportBtn.addEventListener('click', () => {
    const dataStr = JSON.stringify(transactions, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const exportFileDefaultName = 'wealth_tracker_data.json';
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
});

// Data Import
importBtn.addEventListener('click', () => {
    importFile.click();
});

importFile.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const importedData = JSON.parse(event.target.result);
            if (Array.isArray(importedData)) {
                // Merge data, keeping newer IDs if there's overlap but we just append new records
                const existingIds = new Set(transactions.map(t => t.id));
                const newData = importedData.filter(t => !existingIds.has(t.id));
                transactions = [...transactions, ...newData];
                // Sort by date descending
                transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
                storageUpdate();
                setupFilters();
                updateUI();
                alert('Data successfully imported!');
            } else {
                alert('Invalid data format! Must be a JSON array of transactions.');
            }
        } catch (err) {
            alert('Error parsing JSON file.');
        }
    }
    reader.readAsText(file);
    // Reset input so the same file could be selected again
    importFile.value = '';
});

// Add transactions to DOM list
function addTransactionDOM(transaction) {
    const isIncome = transaction.type === 'income';
    const sign = isIncome ? '+' : '-';
    const amountClass = isIncome ? 'income-amount' : 'expense-amount';
    const iconClass = isIncome ? 'income-icon' : 'expense-icon';
    const iconHtml = isIncome ? '<i class="fa-solid fa-arrow-turn-up"></i>' : '<i class="fa-solid fa-arrow-turn-down"></i>';

    const li = document.createElement('li');
    li.classList.add('transaction-item');

    li.innerHTML = `
        <div class="item-info">
            <div class="item-icon ${iconClass}">
                ${iconHtml}
            </div>
            <div class="item-details">
                <p>${transaction.text}</p>
                <small>${formatDate(transaction.date)}</small>
            </div>
        </div>
        <div style="display: flex; align-items: center;">
            <span class="item-amount ${amountClass}">
                ${sign}${formatCurrency(transaction.amount)}
            </span>
            <button class="delete-btn" onclick="removeTransaction('${transaction.id}')" title="Delete">
                <i class="fa-solid fa-trash"></i>
            </button>
        </div>
    `;

    listEl.appendChild(li);
}

function updateUI() {
    listEl.innerHTML = '';
    
    // Filtering logic for the transaction list
    const filter = filterSelect.value;
    let filteredTransactions = [];
    let periodTitle = "This Month";

    if (filter === 'current') {
        filteredTransactions = transactions.filter(t => isCurrentMonth(t.date));
        periodTitle = "This Month";
    } else if (filter === 'all') {
        filteredTransactions = [...transactions];
        periodTitle = "All Time Selected";
    } else {
        filteredTransactions = transactions.filter(t => {
            const date = new Date(t.date);
            const monthYear = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
            return monthYear === filter;
        });
        const [year, m] = filter.split('-');
        const dateObj = new Date(year, parseInt(m) - 1, 1);
        periodTitle = dateObj.toLocaleString('default', { month: 'long', year: 'numeric' });
    }

    if (filteredPeriodTitleEl) {
        filteredPeriodTitleEl.innerText = periodTitle;
    }

    if (filteredTransactions.length === 0) {
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
        filteredTransactions.forEach(addTransactionDOM);
    }

    // Calculaton: All-Time Totals
    const allTimeIncome = transactions
        .filter(t => t.type === 'income')
        .reduce((acc, t) => acc + parseFloat(t.amount), 0);
        
    const allTimeExpense = transactions
        .filter(t => t.type === 'expense')
        .reduce((acc, t) => acc + parseFloat(t.amount), 0);
        
    const totalBalance = allTimeIncome - allTimeExpense;

    // Calculation: Filtered Totals
    const filteredIncome = filteredTransactions
        .filter(t => t.type === 'income')
        .reduce((acc, t) => acc + parseFloat(t.amount), 0);
        
    const filteredExpense = filteredTransactions
        .filter(t => t.type === 'expense')
        .reduce((acc, t) => acc + parseFloat(t.amount), 0);

    // Update DOM
    balanceEl.innerText = formatCurrency(totalBalance);
    allTimeIncomeEl.innerText = formatCurrency(allTimeIncome);
    allTimeExpenseEl.innerText = formatCurrency(allTimeExpense);
    monthlyIncomeEl.innerText = formatCurrency(filteredIncome);
    monthlyExpenseEl.innerText = formatCurrency(filteredExpense);
    
    if(totalBalance < 0) {
        balanceEl.style.color = '#fca5a5';
    } else {
        balanceEl.style.color = '#fff';
    }
}

// Run init
init();
