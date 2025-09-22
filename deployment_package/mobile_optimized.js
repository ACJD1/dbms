// Mobile-optimized Payment Tracker
let currentUser = null;
let bills = [];
let categories = [
    { id: 1, name: 'Utilities', color: '#3B82F6' },
    { id: 2, name: 'Rent', color: '#EF4444' },
    { id: 3, name: 'Groceries', color: '#10B981' },
    { id: 4, name: 'Transportation', color: '#F59E0B' }
];
let balance = 1000;
let salarySettings = {
    monthly: { amount: 0, day: 1, enabled: false },
    yearly: { amount: 0, month: 1, enabled: false }
};
let balanceLimit = 0;
let charts = {};
let touchStartX = 0;
let touchEndX = 0;

// Sections for swipe navigation
const sections = ['dashboard', 'bills', 'analytics', 'profile'];
let currentSectionIndex = 0;

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    loadData();
    setupMobileFeatures();
    checkAuth();
    setupSalaryAutomation();
});

function setupMobileFeatures() {
    // Touch swipe navigation
    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchend', handleTouchEnd, { passive: true });
    
    // Prevent zoom on double tap
    document.addEventListener('gesturestart', function(e) {
        e.preventDefault();
    });
    
    // Add haptic feedback for buttons (if supported)
    if ('vibrate' in navigator) {
        document.querySelectorAll('button, a').forEach(element => {
            element.addEventListener('click', function() {
                navigator.vibrate(50);
            });
        });
    }
    
    // Setup form submissions
    setupFormListeners();
}

function handleTouchStart(e) {
    touchStartX = e.changedTouches[0].screenX;
}

function handleTouchEnd(e) {
    touchEndX = e.changedTouches[0].screenX;
    handleSwipe();
}

function handleSwipe() {
    if (!document.getElementById('mainApp').classList.contains('hidden')) {
        const swipeThreshold = 50;
        const diff = touchStartX - touchEndX;
        
        if (Math.abs(diff) > swipeThreshold) {
            if (diff > 0 && currentSectionIndex < sections.length - 1) {
                // Swipe left - next section
                currentSectionIndex++;
                showSection(sections[currentSectionIndex]);
            } else if (diff < 0 && currentSectionIndex > 0) {
                // Swipe right - previous section
                currentSectionIndex--;
                showSection(sections[currentSectionIndex]);
            }
        }
    }
}

function setupFormListeners() {
    // Login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleLogin();
        });
    }
    
    // Signup form
    const signupForm = document.getElementById('signupForm');
    if (signupForm) {
        signupForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleSignup();
        });
    }
}

function checkAuth() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        showMainApp();
    } else {
        showLogin();
    }
}

function handleLogin() {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    if (!email || !password) {
        showError('loginError', 'Please fill in all fields');
        return;
    }

    const users = JSON.parse(localStorage.getItem('users') || '[]');
    const user = users.find(u => u.email === email && u.password === password);
    
    if (user) {
        currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));
        showMainApp();
        clearForm('loginForm');
        hideError('loginError');
    } else {
        showError('loginError', 'Invalid email or password');
    }
}

function handleSignup() {
    const name = document.getElementById('signupName').value;
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;
    const confirmPassword = document.getElementById('signupConfirmPassword').value;
    
    if (!name || !email || !password || !confirmPassword) {
        showError('signupError', 'Please fill in all fields');
        return;
    }
    
    if (password !== confirmPassword) {
        showError('signupError', 'Passwords do not match');
        return;
    }
    
    if (password.length < 6) {
        showError('signupError', 'Password must be at least 6 characters');
        return;
    }

    const users = JSON.parse(localStorage.getItem('users') || '[]');
    if (users.find(u => u.email === email)) {
        showError('signupError', 'Email already registered');
        return;
    }

    const newUser = {
        id: Date.now(),
        name: name,
        email: email,
        password: password
    };

    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));
    
    currentUser = newUser;
    localStorage.setItem('currentUser', JSON.stringify(newUser));
    showMainApp();
    clearForm('signupForm');
    hideError('signupError');
}

function logout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    showLogin();
}

function showLogin() {
    document.getElementById('loginScreen').classList.remove('hidden');
    document.getElementById('signupScreen').classList.add('hidden');
    document.getElementById('mainApp').classList.add('hidden');
}

function showSignup() {
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('signupScreen').classList.remove('hidden');
    document.getElementById('mainApp').classList.add('hidden');
}

function showMainApp() {
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('signupScreen').classList.add('hidden');
    document.getElementById('mainApp').classList.remove('hidden');
    
    // Update header balance
    document.getElementById('headerBalance').textContent = `$${balance.toFixed(2)}`;
    
    // Show dashboard by default
    showSection('dashboard');
    updateDashboard();
}

function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.add('hidden');
    });
    
    // Show selected section
    document.getElementById(sectionName + 'Section').classList.remove('hidden');
    
    // Update bottom navigation
    document.querySelectorAll('.bottom-nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    const activeNavItem = document.querySelector(`[data-section="${sectionName}"]`);
    if (activeNavItem) {
        activeNavItem.classList.add('active');
    }
    
    // Update current section index for swipe navigation
    currentSectionIndex = sections.indexOf(sectionName);
    
    // Update data for specific sections
    if (sectionName === 'dashboard') {
        updateDashboard();
        updateCharts();
    } else if (sectionName === 'bills') {
        updateBillsList();
    } else if (sectionName === 'analytics') {
        updateAnalyticsCharts();
    }
}

function updateDashboard() {
    // Update balance displays
    document.getElementById('balanceDisplay').textContent = `$${balance.toFixed(2)}`;
    document.getElementById('headerBalance').textContent = `$${balance.toFixed(2)}`;
    
    // Calculate stats
    const totalBills = bills.reduce((sum, bill) => sum + bill.amount, 0);
    document.getElementById('totalBillsDisplay').textContent = `$${totalBills.toFixed(2)}`;
    
    const monthlySalary = salarySettings.monthly.amount;
    const netIncome = monthlySalary - totalBills;
    
    // Check balance warning
    checkBalanceWarning();
    
    // Update charts
    updateCharts();
}

function checkBalanceWarning() {
    const warningElement = document.getElementById('balanceWarning');
    const warningLimitElement = document.getElementById('warningLimit');
    
    if (balanceLimit > 0 && balance <= balanceLimit) {
        warningElement.classList.remove('hidden');
        warningLimitElement.textContent = balanceLimit.toFixed(2);
    } else {
        warningElement.classList.add('hidden');
    }
}

function updateCharts() {
    // Category spending chart
    const categoryData = calculateCategorySpending();
    const categoryChartCtx = document.getElementById('categoryChart');
    
    if (charts.category) {
        charts.category.destroy();
    }
    
    charts.category = new Chart(categoryChartCtx, {
        type: 'doughnut',
        data: {
            labels: categoryData.labels,
            datasets: [{
                data: categoryData.values,
                backgroundColor: categoryData.colors,
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        font: {
                            size: 10
                        }
                    }
                }
            }
        }
    });
    
    // Monthly trend chart
    const trendData = calculateMonthlyTrend();
    const trendChartCtx = document.getElementById('trendChart');
    
    if (charts.trend) {
        charts.trend.destroy();
    }
    
    charts.trend = new Chart(trendChartCtx, {
        type: 'line',
        data: {
            labels: trendData.labels,
            datasets: [{
                label: 'Spending',
                data: trendData.values,
                borderColor: '#3B82F6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        font: {
                            size: 10
                        }
                    }
                },
                x: {
                    ticks: {
                        font: {
                            size: 10
                        }
                    }
                }
            }
        }
    });
}

function calculateCategorySpending() {
    const categoryTotals = {};
    
    bills.forEach(bill => {
        if (!categoryTotals[bill.category]) {
            categoryTotals[bill.category] = 0;
        }
        categoryTotals[bill.category] += bill.amount;
    });
    
    const labels = Object.keys(categoryTotals);
    const values = Object.values(categoryTotals);
    const colors = labels.map(category => {
        const cat = categories.find(c => c.name === category);
        return cat ? cat.color : '#6B7280';
    });
    
    return { labels, values, colors };
}

function calculateMonthlyTrend() {
    const monthlyData = {};
    const currentDate = new Date();
    
    // Generate last 6 months
    for (let i = 5; i >= 0; i--) {
        const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
        const monthKey = date.toLocaleDateString('en-US', { month: 'short' });
        monthlyData[monthKey] = 0;
    }
    
    // Group bills by month
    bills.forEach(bill => {
        const billDate = new Date(bill.dueDate);
        const monthKey = billDate.toLocaleDateString('en-US', { month: 'short' });
        if (monthlyData.hasOwnProperty(monthKey)) {
            monthlyData[monthKey] += bill.amount;
        }
    });
    
    return {
        labels: Object.keys(monthlyData),
        values: Object.values(monthlyData)
    };
}

function updateBillsList() {
    const billsList = document.getElementById('billsList');
    
    if (bills.length === 0) {
        billsList.innerHTML = `
            <div class="mobile-card p-6 text-center">
                <div class="text-gray-400 text-4xl mb-3">🧾</div>
                <h3 class="text-base font-medium text-gray-900 mb-2">No bills yet</h3>
                <p class="text-sm text-gray-600 mb-4">Add your first bill to get started</p>
                <button onclick="showAddBillModal()" class="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium">
                    Add Bill
                </button>
            </div>
        `;
        return;
    }
    
    billsList.innerHTML = bills.map(bill => `
        <div class="mobile-card p-4">
            <div class="flex items-center justify-between">
                <div class="flex items-center space-x-3">
                    <div class="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-semibold" 
                         style="background-color: ${getCategoryColor(bill.category)}">
                        ${bill.category.charAt(0)}
                    </div>
                    <div>
                        <h3 class="text-sm font-medium text-gray-900">${bill.name}</h3>
                        <p class="text-xs text-gray-600">${bill.category} • Due: ${formatDate(bill.dueDate)}</p>
                    </div>
                </div>
                <div class="flex items-center space-x-2">
                    <span class="text-sm font-semibold text-gray-900">$${bill.amount.toFixed(2)}</span>
                    <button onclick="deleteBill(${bill.id})" class="text-red-600 p-1">
                        <i class="fas fa-trash text-xs"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function updateCategoriesList() {
    const categoriesList = document.getElementById('categoriesList');
    
    categoriesList.innerHTML = categories.map(category => `
        <div class="mobile-card p-4">
            <div class="flex items-center justify-between">
                <div class="flex items-center space-x-3">
                    <div class="w-6 h-6 rounded-full" style="background-color: ${category.color}"></div>
                    <h3 class="text-sm font-semibold text-gray-900">${category.name}</h3>
                </div>
                <button onclick="deleteCategory(${category.id})" class="text-red-600 p-1">
                    <i class="fas fa-trash text-sm"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function updateAnalyticsCharts() {
    const incomeExpenseCtx = document.getElementById('incomeExpenseChart');
    const monthlyTrendCtx = document.getElementById('monthlyTrendChart');
    
    const monthlySalary = salarySettings.monthly.amount;
    const totalExpenses = bills.reduce((sum, bill) => sum + bill.amount, 0);
    
    // Income vs Expenses chart
    if (charts.incomeExpense) {
        charts.incomeExpense.destroy();
    }
    
    charts.incomeExpense = new Chart(incomeExpenseCtx, {
        type: 'bar',
        data: {
            labels: ['Income', 'Expenses'],
            datasets: [{
                label: 'Amount',
                data: [monthlySalary, totalExpenses],
                backgroundColor: ['#10B981', '#EF4444'],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        font: {
                            size: 10
                        }
                    }
                }
            }
        }
    });
    
    // Monthly trend chart
    const trendData = calculateMonthlyTrend();
    
    if (charts.monthlyTrend) {
        charts.monthlyTrend.destroy();
    }
    
    charts.monthlyTrend = new Chart(monthlyTrendCtx, {
        type: 'bar',
        data: {
            labels: trendData.labels,
            datasets: [{
                label: 'Monthly Spending',
                data: trendData.values,
                backgroundColor: '#3B82F6',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        font: {
                            size: 10
                        }
                    }
                },
                x: {
                    ticks: {
                        font: {
                            size: 10
                        }
                    }
                }
            }
        }
    });
    
    // Update summary statistics
    document.getElementById('totalIncome').textContent = `$${monthlySalary.toFixed(2)}`;
    document.getElementById('totalExpenses').textContent = `$${totalExpenses.toFixed(2)}`;
    
    const savingsRate = monthlySalary > 0 ? ((monthlySalary - totalExpenses) / monthlySalary * 100) : 0;
    document.getElementById('savingsRate').textContent = `${savingsRate.toFixed(1)}%`;
}

function showAddBillModal() {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 modal-backdrop flex items-end z-50';
    modal.innerHTML = `
        <div class="modal-content w-full max-h-[80vh]">
            <div class="p-6">
                <div class="flex items-center justify-between mb-4">
                    <h3 class="text-lg font-semibold text-gray-900">Add New Bill</h3>
                    <button onclick="closeModal()" class="text-gray-400 hover:text-gray-600">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                
                <form id="addBillForm" class="space-y-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Bill Name</label>
                        <input type="text" id="billName" required 
                               class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                               placeholder="Electricity Bill">
                    </div>
                    
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Amount</label>
                        <input type="number" id="billAmount" step="0.01" required 
                               class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                               placeholder="150.00">
                    </div>
                    
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Category</label>
                        <select id="billCategory" required 
                                class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                            ${categories.map(cat => `<option value="${cat.name}">${cat.name}</option>`).join('')}
                        </select>
                    </div>
                    
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Due Date</label>
                        <input type="date" id="billDueDate" required 
                               class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                    </div>
                    
                    <div class="flex space-x-3 pt-4">
                        <button type="button" onclick="closeModal()" 
                                class="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium">
                            Cancel
                        </button>
                        <button type="submit" 
                                class="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg font-medium">
                            Add Bill
                        </button>
                    </div>
                </form>
            </div>
        </div>
    `;
    
    document.getElementById('modals').appendChild(modal);
    
    document.getElementById('addBillForm').addEventListener('submit', function(e) {
        e.preventDefault();
        addBill();
    });
}

function addBill() {
    const name = document.getElementById('billName').value;
    const amount = parseFloat(document.getElementById('billAmount').value);
    const category = document.getElementById('billCategory').value;
    const dueDate = document.getElementById('billDueDate').value;
    
    if (amount > balance) {
        alert('Insufficient balance for this bill!');
        return;
    }
    
    const newBill = {
        id: Date.now(),
        name: name,
        amount: amount,
        category: category,
        dueDate: dueDate
    };
    
    bills.push(newBill);
    balance -= amount;
    
    saveData();
    updateDashboard();
    updateBillsList();
    closeModal();
    
    // Show success feedback
    if ('vibrate' in navigator) {
        navigator.vibrate(100);
    }
}

function deleteBill(billId) {
    if (confirm('Delete this bill?')) {
        const billIndex = bills.findIndex(bill => bill.id === billId);
        if (billIndex !== -1) {
            balance += bills[billIndex].amount;
            bills.splice(billIndex, 1);
            
            saveData();
            updateDashboard();
            updateBillsList();
            
            // Show success feedback
            if ('vibrate' in navigator) {
                navigator.vibrate(50);
            }
        }
    }
}

function showAddCategoryModal() {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 modal-backdrop flex items-end z-50';
    modal.innerHTML = `
        <div class="modal-content w-full max-h-[80vh]">
            <div class="p-6">
                <div class="flex items-center justify-between mb-4">
                    <h3 class="text-lg font-semibold text-gray-900">Add Category</h3>
                    <button onclick="closeModal()" class="text-gray-400 hover:text-gray-600">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                
                <form id="addCategoryForm" class="space-y-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Category Name</label>
                        <input type="text" id="categoryName" required 
                               class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                               placeholder="Shopping">
                    </div>
                    
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Color</label>
                        <input type="color" id="categoryColor" value="#3B82F6" 
                               class="w-full h-12 border border-gray-300 rounded-lg">
                    </div>
                    
                    <div class="flex space-x-3 pt-4">
                        <button type="button" onclick="closeModal()" 
                                class="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium">
                            Cancel
                        </button>
                        <button type="submit" 
                                class="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg font-medium">
                            Add Category
                        </button>
                    </div>
                </form>
            </div>
        </div>
    `;
    
    document.getElementById('modals').appendChild(modal);
    
    document.getElementById('addCategoryForm').addEventListener('submit', function(e) {
        e.preventDefault();
        addCategory();
    });
}

function addCategory() {
    const name = document.getElementById('categoryName').value;
    const color = document.getElementById('categoryColor').value;
    
    const newCategory = {
        id: Date.now(),
        name: name,
        color: color
    };
    
    categories.push(newCategory);
    saveData();
    updateCategoriesList();
    closeModal();
    
    // Show success feedback
    if ('vibrate' in navigator) {
        navigator.vibrate(100);
    }
}

function deleteCategory(categoryId) {
    if (confirm('Delete this category?')) {
        categories = categories.filter(cat => cat.id !== categoryId);
        saveData();
        updateCategoriesList();
        
        // Show success feedback
        if ('vibrate' in navigator) {
            navigator.vibrate(50);
        }
    }
}

function setMonthlySalary() {
    const amount = parseFloat(document.getElementById('monthlySalaryInput').value);
    const day = parseInt(document.getElementById('salaryDay').value);
    
    if (isNaN(amount) || isNaN(day)) {
        alert('Please enter valid salary amount and day');
        return;
    }
    
    if (day < 1 || day > 31) {
        alert('Please enter a valid day (1-31)');
        return;
    }
    
    salarySettings.monthly = {
        amount: amount,
        day: day,
        enabled: true
    };
    
    saveData();
    updateDashboard();
    
    // Clear form
    document.getElementById('monthlySalaryInput').value = '';
    document.getElementById('salaryDay').value = '1';
    
    alert('Monthly salary set!');
    
    // Show success feedback
    if ('vibrate' in navigator) {
        navigator.vibrate(100);
    }
}

function setYearlySalary() {
    const amount = parseFloat(document.getElementById('yearlySalaryInput').value);
    const month = parseInt(document.getElementById('salaryMonth').value);
    
    if (isNaN(amount) || isNaN(month)) {
        alert('Please enter valid salary amount and month');
        return;
    }
    
    salarySettings.yearly = {
        amount: amount,
        month: month,
        enabled: true
    };
    
    saveData();
    updateDashboard();
    
    // Clear form
    document.getElementById('yearlySalaryInput').value = '';
    document.getElementById('salaryMonth').value = '1';
    
    alert('Yearly salary set!');
    
    // Show success feedback
    if ('vibrate' in navigator) {
        navigator.vibrate(100);
    }
}

function setBalanceLimit() {
    const limit = parseFloat(document.getElementById('balanceLimitInput').value);
    
    if (isNaN(limit) || limit < 0) {
        alert('Please enter a valid limit amount');
        return;
    }
    
    balanceLimit = limit;
    saveData();
    checkBalanceWarning();
    
    alert('Balance warning limit set!');
    
    // Show success feedback
    if ('vibrate' in navigator) {
        navigator.vibrate(100);
    }
}

function closeModal() {
    const modals = document.getElementById('modals');
    modals.innerHTML = '';
}

function setupSalaryAutomation() {
    // Check daily for salary payments
    setInterval(() => {
        checkSalaryPayments();
    }, 86400000); // Check every 24 hours
    
    // Initial check
    checkSalaryPayments();
}

function checkSalaryPayments() {
    const today = new Date();
    const currentDay = today.getDate();
    const currentMonth = today.getMonth() + 1;
    
    // Check monthly salary
    if (salarySettings.monthly.enabled && currentDay === salarySettings.monthly.day) {
        balance += salarySettings.monthly.amount;
        saveData();
        updateDashboard();
        
        // Show notification
        if ('vibrate' in navigator) {
            navigator.vibrate([200, 100, 200]);
        }
        alert('Monthly salary added: $' + salarySettings.monthly.amount.toFixed(2));
    }
    
    // Check yearly salary
    if (salarySettings.yearly.enabled && currentMonth === salarySettings.yearly.month && currentDay === 1) {
        balance += salarySettings.yearly.amount;
        saveData();
        updateDashboard();
        
        // Show notification
        if ('vibrate' in navigator) {
            navigator.vibrate([300, 100, 300]);
        }
        alert('Yearly salary added: $' + salarySettings.yearly.amount.toFixed(2));
    }
}

function showError(elementId, message) {
    const errorElement = document.getElementById(elementId);
    errorElement.textContent = message;
    errorElement.classList.remove('hidden');
}

function hideError(elementId) {
    const errorElement = document.getElementById(elementId);
    errorElement.classList.add('hidden');
}

function clearForm(formId) {
    const form = document.getElementById(formId);
    if (form) {
        form.reset();
    }
}

function getCategoryColor(categoryName) {
    const category = categories.find(cat => cat.name === categoryName);
    return category ? category.color : '#6B7280';
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function saveData() {
    localStorage.setItem('bills', JSON.stringify(bills));
    localStorage.setItem('categories', JSON.stringify(categories));
    localStorage.setItem('balance', balance);
    localStorage.setItem('salarySettings', JSON.stringify(salarySettings));
    localStorage.setItem('balanceLimit', balanceLimit);
}

function loadData() {
    const savedBills = localStorage.getItem('bills');
    const savedCategories = localStorage.getItem('categories');
    const savedBalance = localStorage.getItem('balance');
    const savedSalarySettings = localStorage.getItem('salarySettings');
    const savedBalanceLimit = localStorage.getItem('balanceLimit');
    
    if (savedBills) bills = JSON.parse(savedBills);
    if (savedCategories) categories = JSON.parse(savedCategories);
    if (savedBalance) balance = parseFloat(savedBalance);
    if (savedSalarySettings) salarySettings = JSON.parse(savedSalarySettings);
    if (savedBalanceLimit) balanceLimit = parseFloat(savedBalanceLimit);
}