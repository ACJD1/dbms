// Global state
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

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    loadData();
    setupEventListeners();
    checkAuth();
    setupSalaryAutomation();
});

// Authentication functions
function checkAuth() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        showMainApp();
    } else {
        showLogin();
    }
}

function setupEventListeners() {
    // Login form
    document.getElementById('loginForm').addEventListener('submit', function(e) {
        e.preventDefault();
        handleLogin();
    });

    // Signup form
    document.getElementById('signupForm').addEventListener('submit', function(e) {
        e.preventDefault();
        handleSignup();
    });
}

function handleLogin() {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    // Simple validation
    if (!email || !password) {
        showError('loginError', 'Please fill in all fields');
        return;
    }

    // Check if user exists in localStorage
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
    
    // Validation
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

    // Check if user already exists
    const users = JSON.parse(localStorage.getItem('users') || '[]');
    if (users.find(u => u.email === email)) {
        showError('signupError', 'Email already registered');
        return;
    }

    // Create new user
    const newUser = {
        id: Date.now(),
        name: name,
        email: email,
        password: password
    };

    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));
    
    // Auto login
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
    
    // Update profile info
    document.getElementById('profileName').textContent = currentUser.name;
    document.getElementById('profileEmail').textContent = currentUser.email;
    
    // Show dashboard by default
    showSection('dashboard');
    updateDashboard();
    updateSalarySettings();
}

function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.add('hidden');
    });
    
    // Show selected section
    document.getElementById(sectionName + 'Section').classList.remove('hidden');
    
    // Update active nav button
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('text-blue-600', 'font-semibold');
        btn.classList.add('text-gray-700');
    });
    
    event.target.classList.add('text-blue-600', 'font-semibold');
    event.target.classList.remove('text-gray-700');
    
    // Update data for specific sections
    if (sectionName === 'dashboard') {
        updateDashboard();
        updateCharts();
    } else if (sectionName === 'bills') {
        updateBillsList();
    } else if (sectionName === 'categories') {
        updateCategoriesList();
    } else if (sectionName === 'salary') {
        updateSalarySettings();
    } else if (sectionName === 'analytics') {
        updateAnalyticsCharts();
    } else if (sectionName === 'profile') {
        updateProfile();
    }
}

function updateDashboard() {
    // Update balance
    document.getElementById('balanceDisplay').textContent = `$${balance.toFixed(2)}`;
    document.getElementById('profileBalance').textContent = `$${balance.toFixed(2)}`;
    
    // Calculate total bills
    const totalBills = bills.reduce((sum, bill) => sum + bill.amount, 0);
    document.getElementById('totalBillsDisplay').textContent = `$${totalBills.toFixed(2)}`;
    document.getElementById('activeBillsCount').textContent = bills.length;
    
    // Update salary display
    const monthlySalary = salarySettings.monthly.amount;
    document.getElementById('salaryDisplay').textContent = `$${monthlySalary.toFixed(2)}`;
    
    // Calculate net income
    const netIncome = monthlySalary - totalBills;
    document.getElementById('netIncomeDisplay').textContent = `$${netIncome.toFixed(2)}`;
    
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
                    position: 'bottom'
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
                    beginAtZero: true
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
        const monthKey = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        monthlyData[monthKey] = 0;
    }
    
    // Group bills by month
    bills.forEach(bill => {
        const billDate = new Date(bill.dueDate);
        const monthKey = billDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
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
            <div class="p-8 text-center">
                <div class="text-gray-400 text-6xl mb-4">🧾</div>
                <h3 class="text-lg font-medium text-gray-900 mb-2">No bills found</h3>
                <p class="text-gray-600 mb-4">Get started by adding your first bill.</p>
                <button onclick="showAddBillModal()" class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium">
                    Add Your First Bill
                </button>
            </div>
        `;
        return;
    }
    
    billsList.innerHTML = `
        <div class="divide-y divide-gray-200">
            ${bills.map(bill => `
                <div class="p-6 hover:bg-gray-50 transition-colors">
                    <div class="flex items-center justify-between">
                        <div class="flex items-center space-x-4">
                            <div class="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold" 
                                 style="background-color: ${getCategoryColor(bill.category)}">
                                ${bill.category.charAt(0)}
                            </div>
                            <div>
                                <h3 class="text-lg font-medium text-gray-900">${bill.name}</h3>
                                <p class="text-sm text-gray-600">${bill.category} • Due: ${formatDate(bill.dueDate)}</p>
                            </div>
                        </div>
                        <div class="flex items-center space-x-4">
                            <span class="text-lg font-semibold text-gray-900">$${bill.amount.toFixed(2)}</span>
                            <button onclick="deleteBill(${bill.id})" class="text-red-600 hover:text-red-800 p-1">
                                <i class="fas fa-trash text-sm"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

function updateCategoriesList() {
    const categoriesList = document.getElementById('categoriesList');
    
    categoriesList.innerHTML = categories.map(category => `
        <div class="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
            <div class="flex items-center justify-between mb-4">
                <div class="flex items-center space-x-3">
                    <div class="w-6 h-6 rounded-full" style="background-color: ${category.color}"></div>
                    <h3 class="text-lg font-semibold text-gray-900">${category.name}</h3>
                </div>
                <button onclick="deleteCategory(${category.id})" class="text-red-600 hover:text-red-800 p-1">
                    <i class="fas fa-trash text-sm"></i>
                </button>
            </div>
            
            <div class="flex items-center justify-between text-sm text-gray-600">
                <span>Color:</span>
                <span>${category.color}</span>
            </div>
        </div>
    `).join('');
}

function updateSalarySettings() {
    const currentSettings = document.getElementById('currentSalarySettings');
    
    let html = '';
    
    if (salarySettings.monthly.enabled) {
        html += `
            <div class="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                <div>
                    <span class="font-medium">Monthly Salary:</span>
                    <span class="text-green-600">$${salarySettings.monthly.amount.toFixed(2)}</span>
                </div>
                <div>
                    <span class="text-sm text-gray-600">Paid on day ${salarySettings.monthly.day}</span>
                </div>
            </div>
        `;
    }
    
    if (salarySettings.yearly.enabled) {
        html += `
            <div class="flex justify-between items-center p-3 bg-blue-50 rounded-lg mt-2">
                <div>
                    <span class="font-medium">Yearly Salary:</span>
                    <span class="text-blue-600">$${salarySettings.yearly.amount.toFixed(2)}</span>
                </div>
                <div>
                    <span class="text-sm text-gray-600">Paid in month ${salarySettings.yearly.month}</span>
                </div>
            </div>
        `;
    }
    
    if (!salarySettings.monthly.enabled && !salarySettings.yearly.enabled) {
        html = '<p class="text-gray-600">No salary settings configured yet.</p>';
    }
    
    currentSettings.innerHTML = html;
}

function updateAnalyticsCharts() {
    // Income vs Expenses chart
    const incomeExpenseCtx = document.getElementById('incomeExpenseChart');
    const monthlySalary = salarySettings.monthly.amount;
    const totalExpenses = bills.reduce((sum, bill) => sum + bill.amount, 0);
    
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
                    beginAtZero: true
                }
            }
        }
    });
    
    // Monthly trend chart for analytics
    const monthlyTrendCtx = document.getElementById('monthlyTrendChart');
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
                    beginAtZero: true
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

function updateProfile() {
    document.getElementById('profileName').textContent = currentUser.name;
    document.getElementById('profileEmail').textContent = currentUser.email;
    document.getElementById('profileBalance').textContent = `$${balance.toFixed(2)}`;
    
    // Update balance limit display
    const currentLimit = document.getElementById('currentLimit');
    if (balanceLimit > 0) {
        currentLimit.textContent = `Current limit: $${balanceLimit.toFixed(2)}`;
        document.getElementById('balanceLimitInput').value = balanceLimit;
    } else {
        currentLimit.textContent = 'Current limit: Not set';
    }
}

function showAddBillModal() {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    modal.innerHTML = `
        <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4 fade-in">
            <h3 class="text-lg font-semibold text-gray-900 mb-4">Add New Bill</h3>
            
            <form id="addBillForm" class="space-y-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Bill Name</label>
                    <input type="text" id="billName" required class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                    <input type="number" id="billAmount" step="0.01" required class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Category</label>
                    <select id="billCategory" required class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                        ${categories.map(cat => `<option value="${cat.name}">${cat.name}</option>`).join('')}
                    </select>
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                    <input type="date" id="billDueDate" required class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                </div>
                
                <div class="flex space-x-3">
                    <button type="button" onclick="closeModal()" class="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50">
                        Cancel
                    </button>
                    <button type="submit" class="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        Add Bill
                    </button>
                </div>
            </form>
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
}

function deleteBill(billId) {
    if (confirm('Are you sure you want to delete this bill?')) {
        const billIndex = bills.findIndex(bill => bill.id === billId);
        if (billIndex !== -1) {
            balance += bills[billIndex].amount;
            bills.splice(billIndex, 1);
            
            saveData();
            updateDashboard();
            updateBillsList();
        }
    }
}

function showAddCategoryModal() {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    modal.innerHTML = `
        <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4 fade-in">
            <h3 class="text-lg font-semibold text-gray-900 mb-4">Add New Category</h3>
            
            <form id="addCategoryForm" class="space-y-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Category Name</label>
                    <input type="text" id="categoryName" required class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                </div>
                
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">Color</label>
                    <input type="color" id="categoryColor" value="#3B82F6" class="w-full h-10 border border-gray-300 rounded-md">
                </div>
                
                <div class="flex space-x-3">
                    <button type="button" onclick="closeModal()" class="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50">
                        Cancel
                    </button>
                    <button type="submit" class="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        Add Category
                    </button>
                </div>
            </form>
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
}

function deleteCategory(categoryId) {
    if (confirm('Are you sure you want to delete this category?')) {
        categories = categories.filter(cat => cat.id !== categoryId);
        saveData();
        updateCategoriesList();
    }
}

function showUpdateBalanceModal() {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    modal.innerHTML = `
        <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4 fade-in">
            <h3 class="text-lg font-semibold text-gray-900 mb-4">Update Balance</h3>
            
            <form id="updateBalanceForm" class="space-y-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-1">New Balance</label>
                    <input type="number" id="newBalance" step="0.01" value="${balance}" required class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                </div>
                
                <div class="flex space-x-3">
                    <button type="button" onclick="closeModal()" class="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50">
                        Cancel
                    </button>
                    <button type="submit" class="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        Update
                    </button>
                </div>
            </form>
        </div>
    `;
    
    document.getElementById('modals').appendChild(modal);
    
    document.getElementById('updateBalanceForm').addEventListener('submit', function(e) {
        e.preventDefault();
        updateBalance();
    });
}

function updateBalance() {
    const newBalance = parseFloat(document.getElementById('newBalance').value);
    balance = newBalance;
    
    saveData();
    updateDashboard();
    updateProfile();
    closeModal();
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
    updateSalarySettings();
    
    // Clear form
    document.getElementById('monthlySalaryInput').value = '';
    document.getElementById('salaryDay').value = '1';
    
    alert('Monthly salary set successfully!');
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
    updateSalarySettings();
    
    // Clear form
    document.getElementById('yearlySalaryInput').value = '';
    document.getElementById('salaryMonth').value = '1';
    
    alert('Yearly salary set successfully!');
}

function setBalanceLimit() {
    const limit = parseFloat(document.getElementById('balanceLimitInput').value);
    
    if (isNaN(limit) || limit < 0) {
        alert('Please enter a valid limit amount');
        return;
    }
    
    balanceLimit = limit;
    saveData();
    updateProfile();
    checkBalanceWarning();
    
    alert('Balance warning limit set successfully!');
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
        
        // Show notification (in a real app, this would be a proper notification)
        console.log('Monthly salary added:', salarySettings.monthly.amount);
    }
    
    // Check yearly salary
    if (salarySettings.yearly.enabled && currentMonth === salarySettings.yearly.month && currentDay === 1) {
        balance += salarySettings.yearly.amount;
        saveData();
        updateDashboard();
        
        // Show notification
        console.log('Yearly salary added:', salarySettings.yearly.amount);
    }
}

function closeModal() {
    const modals = document.getElementById('modals');
    modals.innerHTML = '';
}

function toggleMobileMenu() {
    const mobileNav = document.getElementById('mobileNav');
    mobileNav.classList.toggle('hidden');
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
    document.getElementById(formId).reset();
}

function getCategoryColor(categoryName) {
    const category = categories.find(cat => cat.name === categoryName);
    return category ? category.color : '#6B7280';
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString();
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