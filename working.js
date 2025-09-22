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

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    loadData();
    setupEventListeners();
    checkAuth();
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
    } else if (sectionName === 'bills') {
        updateBillsList();
    } else if (sectionName === 'categories') {
        updateCategoriesList();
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

function updateProfile() {
    document.getElementById('profileName').textContent = currentUser.name;
    document.getElementById('profileEmail').textContent = currentUser.email;
    document.getElementById('profileBalance').textContent = `$${balance.toFixed(2)}`;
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
}

function loadData() {
    const savedBills = localStorage.getItem('bills');
    const savedCategories = localStorage.getItem('categories');
    const savedBalance = localStorage.getItem('balance');
    
    if (savedBills) bills = JSON.parse(savedBills);
    if (savedCategories) categories = JSON.parse(savedCategories);
    if (savedBalance) balance = parseFloat(savedBalance);
}