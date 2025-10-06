// Payment Tracking Application JavaScript

// Global variables
let transactions = [];
let recipients = [];
let charts = {};
let authToken = null;
let currentUserId = null;
const API_BASE = (window.API_BASE_OVERRIDE || '') || 'http://localhost:4000';

// Sample data for demonstration
const sampleTransactions = [
    {
        id: 1,
        description: "Monthly Salary",
        amount: 5000,
        category: "income",
        date: "2024-01-15",
        recipient: "ABC Corporation",
        status: "completed",
        notes: "January salary payment"
    },
    {
        id: 2,
        description: "Electricity Bill",
        amount: -150,
        category: "utilities",
        date: "2024-01-10",
        recipient: "Power Company",
        status: "completed",
        notes: "December electricity usage"
    },
    {
        id: 3,
        description: "Grocery Shopping",
        amount: -85.50,
        category: "food",
        date: "2024-01-12",
        recipient: "Supermarket",
        status: "completed",
        notes: "Weekly groceries"
    },
    {
        id: 4,
        description: "Internet Bill",
        amount: -60,
        category: "utilities",
        date: "2024-01-08",
        recipient: "ISP Provider",
        status: "pending",
        notes: "Monthly internet subscription"
    },
    {
        id: 5,
        description: "Freelance Project",
        amount: 1200,
        category: "income",
        date: "2024-01-14",
        recipient: "Client XYZ",
        status: "completed",
        notes: "Web development project"
    }
];

const sampleRecipients = [
    {
        id: 1,
        name: "ABC Corporation",
        email: "hr@abccorp.com",
        phone: "+1-555-0123",
        type: "business"
    },
    {
        id: 2,
        name: "Power Company",
        email: "billing@powerco.com",
        phone: "+1-555-0456",
        type: "utility"
    },
    {
        id: 3,
        name: "ISP Provider",
        email: "support@isp.com",
        phone: "+1-555-0789",
        type: "business"
    },
    {
        id: 4,
        name: "Client XYZ",
        email: "contact@clientxyz.com",
        phone: "+1-555-0321",
        type: "individual"
    }
];

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    // Load sample data
    transactions = [...sampleTransactions];
    recipients = [...sampleRecipients];
    
    // Initialize navigation
    initializeNavigation();

    // Initialize auth UI
    initializeAuth();
    
    // Initialize charts
    initializeCharts();
    
    // Load initial data
    updateDashboard();
    loadTransactions();
    loadRecipients();
    updateRecipientSelect();
    
    // Set current date as default
    document.getElementById('paymentDate').valueAsDate = new Date();
    
    // Add event listeners
    document.getElementById('navToggle').addEventListener('click', toggleMobileMenu);
    
    // Close modal when clicking outside
    document.addEventListener('click', function(event) {
        if (event.target.classList.contains('modal')) {
            closeModal(event.target.id);
        }
    });
}

function initializeAuth() {
    const btnShowLogin = document.getElementById('btnShowLogin');
    const btnShowSignup = document.getElementById('btnShowSignup');
    const btnLogout = document.getElementById('btnLogout');
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');

    if (btnShowLogin) btnShowLogin.onclick = () => document.getElementById('loginModal').classList.add('show');
    if (btnShowSignup) btnShowSignup.onclick = () => document.getElementById('signupModal').classList.add('show');
    if (btnLogout) btnLogout.onclick = logout;

    if (loginForm) loginForm.onsubmit = handleLogin;
    if (signupForm) signupForm.onsubmit = handleSignup;

    // Full-screen forms
    const loginFormFull = document.getElementById('loginFormFull');
    const signupFormFull = document.getElementById('signupFormFull');
    const switchToSignup = document.getElementById('switchToSignup');
    const switchToLogin = document.getElementById('switchToLogin');
    if (loginFormFull) loginFormFull.onsubmit = (e) => handleLogin(e, true);
    if (signupFormFull) signupFormFull.onsubmit = (e) => handleSignup(e, true);
    if (switchToSignup) switchToSignup.onclick = () => { loginFormFull.style.display = 'none'; signupFormFull.style.display = 'block'; };
    if (switchToLogin) switchToLogin.onclick = () => { signupFormFull.style.display = 'none'; loginFormFull.style.display = 'block'; };

    // Restore token
    const saved = localStorage.getItem('pt_token');
    if (saved) {
        authToken = saved;
        const payload = decodeJwtPayload(authToken);
        if (payload && payload.uid) {
            currentUserId = payload.uid;
            setAuthedUI(true);
            // Load server-driven data
            fetchCategories();
            fetchBills();
        }
    }

    // Show auth screen if not authenticated
    toggleAppVisibility(Boolean(currentUserId));
}

function setAuthedUI(isAuthed) {
    const authActions = document.getElementById('authActions');
    const authUser = document.getElementById('authUser');
    const emailSpan = document.getElementById('authUserEmail');
    if (isAuthed) {
        if (authActions) authActions.style.display = 'none';
        if (authUser) authUser.style.display = 'flex';
        if (emailSpan) emailSpan.textContent = `User #${currentUserId}`;
    } else {
        if (authActions) authActions.style.display = 'flex';
        if (authUser) authUser.style.display = 'none';
        if (emailSpan) emailSpan.textContent = '';
    }
    toggleAppVisibility(isAuthed);
}

function toggleAppVisibility(showApp) {
    const authScreen = document.getElementById('authScreen');
    const navbar = document.getElementById('appNavbar');
    const main = document.getElementById('appMain');
    if (showApp) {
        if (authScreen) authScreen.style.display = 'none';
        if (navbar) navbar.style.display = 'block';
        if (main) main.style.display = 'block';
        // Ensure scroll works only on main
        document.body.style.overflow = 'auto';
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
        if (authScreen) authScreen.style.display = 'grid';
        if (navbar) navbar.style.display = 'none';
        if (main) main.style.display = 'none';
        // Lock scroll to auth screen
        document.body.style.overflow = 'hidden';
    }
}

function decodeJwtPayload(token) {
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''));
        return JSON.parse(jsonPayload);
    } catch (e) {
        return null;
    }
}

async function handleSignup(e, isFull = false) {
    e.preventDefault();
    const get = (id) => document.getElementById(id)?.value;
    const body = {
        firstName: (isFull ? get('signupFirstFull') : get('signupFirst')) || null,
        lastName: (isFull ? get('signupLastFull') : get('signupLast')) || null,
        phone: (isFull ? get('signupPhoneFull') : get('signupPhone')) || null,
        email: (isFull ? get('signupEmailFull') : get('signupEmail')),
        username: (isFull ? get('signupUsernameFull') : get('signupUsername')),
        password: (isFull ? get('signupPasswordFull') : get('signupPassword'))
    };
    try {
        const res = await fetch(`${API_BASE}/api/auth/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Signup failed');
        showNotification('Signup successful. Please login.', 'success');
        if (isFull) {
            document.getElementById('switchToLogin')?.click();
        } else {
            closeModal('signupModal');
            const u = document.getElementById('loginUsername'); if (u) u.value = body.username;
        }
    } catch (err) {
        showNotification(err.message, 'error');
    }
}

async function handleLogin(e, isFull = false) {
    e.preventDefault();
    const get = (id) => document.getElementById(id)?.value;
    const body = {
        username: isFull ? get('loginUsernameFull') : get('loginUsername'),
        password: isFull ? get('loginPasswordFull') : get('loginPassword')
    };
    try {
        const res = await fetch(`${API_BASE}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Login failed');
        authToken = data.token;
        localStorage.setItem('pt_token', authToken);
        const payload = decodeJwtPayload(authToken);
        currentUserId = payload?.uid || null;
        setAuthedUI(true);
        if (isFull) {
            // hide auth screen
            toggleAppVisibility(true);
        } else {
            closeModal('loginModal');
        }
        showNotification('Logged in', 'success');
        await fetchCategories();
        await fetchBills();
    } catch (err) {
        showNotification(err.message, 'error');
    }
}

function logout() {
    authToken = null;
    currentUserId = null;
    localStorage.removeItem('pt_token');
    setAuthedUI(false);
    showNotification('Logged out', 'info');
}

// Navigation functions
function initializeNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetSection = this.getAttribute('href').substring(1);
            showSection(targetSection);
            
            // Update active link
            navLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');
            
            // Close mobile menu if open
            document.getElementById('navMenu').classList.remove('show');
        });
    });
}

function showSection(sectionId) {
    // Hide all sections
    const sections = document.querySelectorAll('.section');
    sections.forEach(section => {
        section.classList.remove('active');
    });
    
    // Show target section
    document.getElementById(sectionId).classList.add('active');
    
    // Update charts if needed
    if (sectionId === 'reports') {
        setTimeout(() => updateReportCharts(), 100);
    }
}

function toggleMobileMenu() {
    const navMenu = document.getElementById('navMenu');
    navMenu.classList.toggle('show');
}

// Dashboard functions
function updateDashboard() {
    updateSummaryCards();
    updateRecentTransactions();
    updateDashboardCharts();
}

function updateSummaryCards() {
    const totalIncome = transactions
        .filter(t => t.amount > 0 && t.status === 'completed')
        .reduce((sum, t) => sum + t.amount, 0);
    
    const totalExpenses = Math.abs(transactions
        .filter(t => t.amount < 0 && t.status === 'completed')
        .reduce((sum, t) => sum + Math.abs(t.amount), 0));
    
    const currentBalance = totalIncome - totalExpenses;
    
    const pendingAmount = Math.abs(transactions
        .filter(t => t.status === 'pending')
        .reduce((sum, t) => sum + Math.abs(t.amount), 0));
    
    const pendingCount = transactions.filter(t => t.status === 'pending').length;
    
    // Update card values
    document.querySelector('.card-icon.income').nextElementSibling.querySelector('.amount').textContent = `$${totalIncome.toFixed(2)}`;
    document.querySelector('.card-icon.expense').nextElementSibling.querySelector('.amount').textContent = `$${totalExpenses.toFixed(2)}`;
    document.querySelector('.card-icon.balance').nextElementSibling.querySelector('.amount').textContent = `$${currentBalance.toFixed(2)}`;
    document.querySelector('.card-icon.pending').nextElementSibling.querySelector('.amount').textContent = `$${pendingAmount.toFixed(2)}`;
    document.querySelector('.card-icon.pending').nextElementSibling.querySelector('.percentage').textContent = `${pendingCount} items`;
}

function updateRecentTransactions() {
    const tbody = document.getElementById('transactionsTableBody');
    const recentTransactions = transactions
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 10);
    
    tbody.innerHTML = recentTransactions.map(transaction => `
        <tr>
            <td>${formatDate(transaction.date)}</td>
            <td>${transaction.description}</td>
            <td><span class="category-badge category-${transaction.category}">${transaction.category}</span></td>
            <td class="${transaction.amount >= 0 ? 'text-success' : 'text-danger'}">
                ${transaction.amount >= 0 ? '+' : ''}$${Math.abs(transaction.amount).toFixed(2)}
            </td>
            <td><span class="status-badge status-${transaction.status}">${transaction.status}</span></td>
            <td>
                <button class="btn btn-sm btn-secondary" onclick="editTransaction(${transaction.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteTransaction(${transaction.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// Chart functions
function initializeCharts() {
    // Monthly overview chart
    const monthlyCtx = document.getElementById('monthlyChart').getContext('2d');
    charts.monthly = new Chart(monthlyCtx, {
        type: 'line',
        data: {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            datasets: [{
                label: 'Income',
                data: [5000, 5200, 4800, 5500, 5300, 5100],
                borderColor: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                tension: 0.4
            }, {
                label: 'Expenses',
                data: [3200, 3500, 3100, 3800, 3600, 3400],
                borderColor: '#ef4444',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toLocaleString();
                        }
                    }
                }
            }
        }
    });
    
    // Category chart
    const categoryCtx = document.getElementById('categoryChart').getContext('2d');
    charts.category = new Chart(categoryCtx, {
        type: 'doughnut',
        data: {
            labels: ['Utilities', 'Food', 'Transport', 'Entertainment', 'Healthcare'],
            datasets: [{
                data: [25, 20, 15, 20, 20],
                backgroundColor: [
                    '#3b82f6',
                    '#10b981',
                    '#f59e0b',
                    '#ef4444',
                    '#8b5cf6'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

function updateDashboardCharts() {
    // Update charts with real data
    const monthlyData = getMonthlyData();
    
    if (charts.monthly) {
        charts.monthly.data.datasets[0].data = monthlyData.income;
        charts.monthly.data.datasets[1].data = monthlyData.expenses;
        charts.monthly.update();
    }
    
    const categoryData = getCategoryData();
    if (charts.category) {
        charts.category.data.datasets[0].data = categoryData.values;
        charts.category.update();
    }
}

function updateReportCharts() {
    // Spending by category chart
    const spendingCtx = document.getElementById('spendingByCategory').getContext('2d');
    const categoryData = getCategoryData();
    
    new Chart(spendingCtx, {
        type: 'bar',
        data: {
            labels: categoryData.labels,
            datasets: [{
                label: 'Spending',
                data: categoryData.values,
                backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toLocaleString();
                        }
                    }
                }
            }
        }
    });
    
    // Income vs Expenses chart
    const incomeExpCtx = document.getElementById('incomeVsExpenses').getContext('2d');
    const monthlyData = getMonthlyData();
    
    new Chart(incomeExpCtx, {
        type: 'bar',
        data: {
            labels: monthlyData.labels,
            datasets: [{
                label: 'Income',
                data: monthlyData.income,
                backgroundColor: '#10b981'
            }, {
                label: 'Expenses',
                data: monthlyData.expenses,
                backgroundColor: '#ef4444'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toLocaleString();
                        }
                    }
                }
            }
        }
    });
    
    // Monthly trends chart
    const trendsCtx = document.getElementById('monthlyTrends').getContext('2d');
    
    new Chart(trendsCtx, {
        type: 'line',
        data: {
            labels: monthlyData.labels,
            datasets: [{
                label: 'Net Balance',
                data: monthlyData.income.map((income, index) => income - monthlyData.expenses[index]),
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toLocaleString();
                        }
                    }
                }
            }
        }
    });
}

function getMonthlyData() {
    const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    const income = [5000, 5200, 4800, 5500, 5300, 5100];
    const expenses = [3200, 3500, 3100, 3800, 3600, 3400];
    
    return { labels, income, expenses };
}

function getCategoryData() {
    const categories = ['utilities', 'food', 'transport', 'entertainment', 'healthcare'];
    const labels = ['Utilities', 'Food', 'Transport', 'Entertainment', 'Healthcare'];
    
    const values = categories.map(category => {
        return Math.abs(transactions
            .filter(t => t.category === category && t.amount < 0)
            .reduce((sum, t) => sum + Math.abs(t.amount), 0));
    });
    
    return { labels, values };
}

// Transaction management
function loadTransactions() {
    const paymentsList = document.getElementById('paymentsList');
    const filteredTransactions = getFilteredTransactions();
    
    paymentsList.innerHTML = filteredTransactions.map(transaction => `
        <div class="payment-item">
            <div class="payment-info">
                <h4>${transaction.description}</h4>
                <p>${formatDate(transaction.date)} • ${transaction.recipient}</p>
                <span class="status-badge status-${transaction.status}">${transaction.status}</span>
            </div>
            <div class="payment-amount ${transaction.amount >= 0 ? 'income' : 'expense'}">
                ${transaction.amount >= 0 ? '+' : ''}$${Math.abs(transaction.amount).toFixed(2)}
            </div>
            <div class="payment-actions">
                <button class="btn btn-sm btn-secondary" onclick="editTransaction(${transaction.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteTransaction(${transaction.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function getFilteredTransactions() {
    const categoryFilter = document.getElementById('categoryFilter').value;
    const statusFilter = document.getElementById('statusFilter').value;
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    
    return transactions.filter(transaction => {
        if (categoryFilter && transaction.category !== categoryFilter) return false;
        if (statusFilter && transaction.status !== statusFilter) return false;
        if (startDate && new Date(transaction.date) < new Date(startDate)) return false;
        if (endDate && new Date(transaction.date) > new Date(endDate)) return false;
        return true;
    });
}

function filterPayments() {
    loadTransactions();
}

// Modal functions
function showAddPaymentModal() {
    document.getElementById('addPaymentModal').classList.add('show');
}

function showAddRecipientModal() {
    document.getElementById('addRecipientModal').classList.add('show');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('show');
}

// Form submission functions
function addPayment(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const payment = {
        id: Date.now(),
        description: document.getElementById('paymentDescription').value,
        amount: parseFloat(document.getElementById('paymentAmount').value),
        category: document.getElementById('paymentCategory').value,
        date: document.getElementById('paymentDate').value,
        recipient: document.getElementById('paymentRecipient').value,
        status: document.getElementById('paymentStatus').value,
        paymentMethod: document.getElementById('paymentMethod').value,
        notes: document.getElementById('paymentNotes').value
    };
    
    // Make expenses negative
    if (payment.category !== 'income' && payment.amount > 0) {
        payment.amount = -Math.abs(payment.amount);
    }
    
    transactions.push(payment);
    
    // If logged-in, also persist to backend as a Bill
    if (authToken && currentUserId) {
        const billBody = {
            userId: currentUserId,
            categoryId: Number(payment.category),
            amount: payment.amount,
            billDate: payment.date,
            vendorName: payment.recipient || 'Unknown',
            paymentMethod: payment.paymentMethod
        };
        fetch(`${API_BASE}/api/bills`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` },
            body: JSON.stringify(billBody)
        }).then(r => r.json()).then(() => fetchBills()).catch(() => {});
    }

    // Reset form and close modal
    event.target.reset();
    document.getElementById('paymentDate').valueAsDate = new Date();
    closeModal('addPaymentModal');
    
    // Update UI
    updateDashboard();
    loadTransactions();
    
    // Show success message
    showNotification('Payment added successfully!', 'success');
}

function addRecipient(event) {
    event.preventDefault();
    
    const recipient = {
        id: Date.now(),
        name: document.getElementById('recipientName').value,
        email: document.getElementById('recipientEmail').value,
        phone: document.getElementById('recipientPhone').value,
        type: document.getElementById('recipientType').value
    };
    
    recipients.push(recipient);
    
    // Reset form and close modal
    event.target.reset();
    closeModal('addRecipientModal');
    
    // Update UI
    loadRecipients();
    updateRecipientSelect();
    
    // Show success message
    showNotification('Recipient added successfully!', 'success');
}

function updateRecipientSelect() {
    const select = document.getElementById('paymentRecipient');
    select.innerHTML = '<option value="">Select Recipient</option>' + 
        recipients.map(recipient => 
            `<option value="${recipient.name}">${recipient.name}</option>`
        ).join('');
}

function editTransaction(id) {
    const transaction = transactions.find(t => t.id === id);
    if (transaction) {
        // Populate form with transaction data
        document.getElementById('paymentDescription').value = transaction.description;
        document.getElementById('paymentAmount').value = Math.abs(transaction.amount);
        document.getElementById('paymentCategory').value = transaction.category;
        document.getElementById('paymentDate').value = transaction.date;
        document.getElementById('paymentRecipient').value = transaction.recipient;
        document.getElementById('paymentStatus').value = transaction.status;
        document.getElementById('paymentNotes').value = transaction.notes;
        
        // Show modal
        showAddPaymentModal();
        
        // Change form to update mode
        const form = document.getElementById('addPaymentForm');
        form.onsubmit = function(event) {
            event.preventDefault();
            updatePayment(id);
        };
        
        // Change submit button text
        form.querySelector('button[type="submit"]').textContent = 'Update Payment';
    }
}

function updatePayment(id) {
    const transactionIndex = transactions.findIndex(t => t.id === id);
    if (transactionIndex !== -1) {
        const payment = {
            id: id,
            description: document.getElementById('paymentDescription').value,
            amount: parseFloat(document.getElementById('paymentAmount').value),
            category: document.getElementById('paymentCategory').value,
            date: document.getElementById('paymentDate').value,
            recipient: document.getElementById('paymentRecipient').value,
            status: document.getElementById('paymentStatus').value,
            notes: document.getElementById('paymentNotes').value
        };
        
        // Make expenses negative
        if (payment.category !== 'income' && payment.amount > 0) {
            payment.amount = -Math.abs(payment.amount);
        }
        
        transactions[transactionIndex] = payment;
        
        // Reset form and close modal
        document.getElementById('addPaymentForm').reset();
        document.getElementById('paymentDate').valueAsDate = new Date();
        closeModal('addPaymentModal');
        
        // Reset form to add mode
        document.getElementById('addPaymentForm').onsubmit = addPayment;
        document.querySelector('#addPaymentForm button[type="submit"]').textContent = 'Add Payment';
        
        // Update UI
        updateDashboard();
        loadTransactions();
        
        showNotification('Payment updated successfully!', 'success');
    }
}

function deleteTransaction(id) {
    if (confirm('Are you sure you want to delete this transaction?')) {
        transactions = transactions.filter(t => t.id !== id);
        updateDashboard();
        loadTransactions();
        showNotification('Transaction deleted successfully!', 'success');
    }
}

// Recipient functions
function loadRecipients() {
    const recipientsGrid = document.getElementById('recipientsGrid');
    
    recipientsGrid.innerHTML = recipients.map(recipient => `
        <div class="recipient-card">
            <div class="recipient-header">
                <div class="recipient-avatar">
                    ${recipient.name.charAt(0).toUpperCase()}
                </div>
                <div class="recipient-info">
                    <h4>${recipient.name}</h4>
                    <p>${recipient.type}</p>
                </div>
            </div>
            <div class="recipient-details">
                ${recipient.email ? `<div class="recipient-detail">
                    <i class="fas fa-envelope"></i>
                    <span>${recipient.email}</span>
                </div>` : ''}
                ${recipient.phone ? `<div class="recipient-detail">
                    <i class="fas fa-phone"></i>
                    <span>${recipient.phone}</span>
                </div>` : ''}
            </div>
            <div class="recipient-actions">
                <button class="btn btn-sm btn-secondary" onclick="editRecipient(${recipient.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteRecipient(${recipient.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function editRecipient(id) {
    const recipient = recipients.find(r => r.id === id);
    if (recipient) {
        document.getElementById('recipientName').value = recipient.name;
        document.getElementById('recipientEmail').value = recipient.email;
        document.getElementById('recipientPhone').value = recipient.phone;
        document.getElementById('recipientType').value = recipient.type;
        
        showAddRecipientModal();
        
        // Change form to update mode
        const form = document.getElementById('addRecipientForm');
        form.onsubmit = function(event) {
            event.preventDefault();
            updateRecipient(id);
        };
        
        form.querySelector('button[type="submit"]').textContent = 'Update Recipient';
    }
}

function updateRecipient(id) {
    const recipientIndex = recipients.findIndex(r => r.id === id);
    if (recipientIndex !== -1) {
        recipients[recipientIndex] = {
            id: id,
            name: document.getElementById('recipientName').value,
            email: document.getElementById('recipientEmail').value,
            phone: document.getElementById('recipientPhone').value,
            type: document.getElementById('recipientType').value
        };
        
        // Reset form and close modal
        document.getElementById('addRecipientForm').reset();
        closeModal('addRecipientModal');
        
        // Reset form to add mode
        document.getElementById('addRecipientForm').onsubmit = addRecipient;
        document.querySelector('#addRecipientForm button[type="submit"]').textContent = 'Add Recipient';
        
        // Update UI
        loadRecipients();
        updateRecipientSelect();
        
        showNotification('Recipient updated successfully!', 'success');
    }
}

function deleteRecipient(id) {
    if (confirm('Are you sure you want to delete this recipient?')) {
        recipients = recipients.filter(r => r.id !== id);
        loadRecipients();
        updateRecipientSelect();
        showNotification('Recipient deleted successfully!', 'success');
    }
}

// Utility functions
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

async function fetchCategories() {
    try {
        const res = await fetch(`${API_BASE}/api/categories`);
        const data = await res.json();
        if (!Array.isArray(data)) return;
        const options = ['<option value="">Select Category</option>']
            .concat(data.map(c => `<option value="${c.category_id}">${c.category_name}</option>`));
        const filterOptions = ['<option value="">All Categories</option>']
            .concat(data.map(c => `<option value="${c.category_id}">${c.category_name}</option>`));
        const paymentCategory = document.getElementById('paymentCategory');
        const categoryFilter = document.getElementById('categoryFilter');
        if (paymentCategory) paymentCategory.innerHTML = options.join('');
        if (categoryFilter) categoryFilter.innerHTML = filterOptions.join('');
    } catch (e) {
        // Ignore silently; app still works with local categories
    }
}

async function fetchBills() {
    if (!currentUserId) return;
    try {
        const res = await fetch(`${API_BASE}/api/bills?userId=${encodeURIComponent(currentUserId)}`);
        const data = await res.json();
        if (!Array.isArray(data)) return;
        // Map backend bills into local transaction shape
        transactions = data.map(b => ({
            id: b.bill_id || Date.now() + Math.random(),
            description: b.vendor_name || 'Bill',
            amount: Number(b.amount),
            category: String(b.category_id),
            date: (b.bill_date || '').substring(0, 10),
            recipient: b.vendor_name || '',
            status: 'completed',
            notes: '',
            paymentMethod: b.payment_method
        }));
        updateDashboard();
        loadTransactions();
    } catch (e) {
        // Ignore; fallback to local data
    }
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
        <button class="notification-close" onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    // Add styles if not already added
    if (!document.querySelector('#notification-styles')) {
        const styles = document.createElement('style');
        styles.id = 'notification-styles';
        styles.textContent = `
            .notification {
                position: fixed;
                top: 20px;
                right: 20px;
                background: white;
                border-radius: 8px;
                padding: 1rem;
                box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
                display: flex;
                align-items: center;
                gap: 1rem;
                z-index: 3000;
                animation: slideInRight 0.3s ease;
                min-width: 300px;
            }
            .notification-success {
                border-left: 4px solid #10b981;
            }
            .notification-error {
                border-left: 4px solid #ef4444;
            }
            .notification-info {
                border-left: 4px solid #3b82f6;
            }
            .notification-content {
                display: flex;
                align-items: center;
                gap: 0.5rem;
                flex: 1;
            }
            .notification-close {
                background: none;
                border: none;
                color: #6b7280;
                cursor: pointer;
                padding: 0.25rem;
            }
            @keyframes slideInRight {
                from {
                    transform: translateX(100%);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
        `;
        document.head.appendChild(styles);
    }
    
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

// Add CSS for category badges and text colors
const additionalStyles = `
    .category-badge {
        display: inline-flex;
        align-items: center;
        padding: 0.25rem 0.75rem;
        border-radius: 9999px;
        font-size: 0.75rem;
        font-weight: 500;
        text-transform: capitalize;
    }
    .category-income { background: #d1fae5; color: #065f46; }
    .category-expense { background: #fee2e2; color: #991b1b; }
    .category-utilities { background: #dbeafe; color: #1e40af; }
    .category-food { background: #fef3c7; color: #92400e; }
    .category-transport { background: #e0e7ff; color: #3730a3; }
    .category-entertainment { background: #fce7f3; color: #be185d; }
    .category-healthcare { background: #f3e8ff; color: #7c3aed; }
    .category-education { background: #ecfdf5; color: #047857; }
    .text-success { color: #10b981; }
    .text-danger { color: #ef4444; }
`;

// Add the styles to the document
const styleSheet = document.createElement('style');
styleSheet.textContent = additionalStyles;
document.head.appendChild(styleSheet);