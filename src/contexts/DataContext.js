import React, { createContext, useContext, useState, useEffect } from 'react';

const DataContext = createContext();

export function useData() {
  return useContext(DataContext);
}

export function DataProvider({ children }) {
  const [bills, setBills] = useState([]);
  const [categories, setCategories] = useState([]);
  const [balance, setBalance] = useState(1000);
  const [loading, setLoading] = useState(true);

  // Initialize data from localStorage
  useEffect(() => {
    const savedBills = localStorage.getItem('bills');
    const savedCategories = localStorage.getItem('categories');
    const savedBalance = localStorage.getItem('balance');

    if (savedBills) {
      setBills(JSON.parse(savedBills));
    }

    if (savedCategories) {
      setCategories(JSON.parse(savedCategories));
    } else {
      // Initialize default categories
      const defaultCategories = [
        { id: '1', name: 'Utilities', color: '#3B82F6' },
        { id: '2', name: 'Groceries', color: '#10B981' },
        { id: '3', name: 'Entertainment', color: '#F59E0B' },
        { id: '4', name: 'Transportation', color: '#EF4444' },
        { id: '5', name: 'Healthcare', color: '#8B5CF6' },
        { id: '6', name: 'Other', color: '#6B7280' }
      ];
      setCategories(defaultCategories);
      localStorage.setItem('categories', JSON.stringify(defaultCategories));
    }

    if (savedBalance) {
      setBalance(parseFloat(savedBalance));
    }

    setLoading(false);
  }, []);

  // Save bills to localStorage whenever bills change
  useEffect(() => {
    if (!loading) {
      localStorage.setItem('bills', JSON.stringify(bills));
    }
  }, [bills, loading]);

  // Save categories to localStorage whenever categories change
  useEffect(() => {
    if (!loading) {
      localStorage.setItem('categories', JSON.stringify(categories));
    }
  }, [categories, loading]);

  // Save balance to localStorage whenever balance changes
  useEffect(() => {
    if (!loading) {
      localStorage.setItem('balance', balance);
    }
  }, [balance, loading]);

  // Add a new bill
  const addBill = (bill) => {
    const newBill = {
      id: Date.now().toString(),
      ...bill,
      createdAt: new Date().toISOString()
    };
    setBills(prev => [newBill, ...prev]);
    setBalance(prev => prev - bill.amount);
  };

  // Delete a bill
  const deleteBill = (id) => {
    const bill = bills.find(b => b.id === id);
    if (bill) {
      setBills(prev => prev.filter(b => b.id !== id));
      setBalance(prev => prev + bill.amount);
    }
  };

  // Update a bill
  const updateBill = (id, updatedBill) => {
    const oldBill = bills.find(b => b.id === id);
    if (oldBill) {
      setBills(prev => prev.map(b => b.id === id ? { ...b, ...updatedBill } : b));
      setBalance(prev => prev + oldBill.amount - updatedBill.amount);
    }
  };

  // Add a new category
  const addCategory = (category) => {
    const newCategory = {
      id: Date.now().toString(),
      ...category
    };
    setCategories(prev => [...prev, newCategory]);
  };

  // Delete a category
  const deleteCategory = (id) => {
    setCategories(prev => prev.filter(c => c.id !== id));
  };

  // Update a category
  const updateCategory = (id, updatedCategory) => {
    setCategories(prev => prev.map(c => c.id === id ? { ...c, ...updatedCategory } : c));
  };

  // Update balance
  const updateBalance = (newBalance) => {
    setBalance(newBalance);
  };

  const value = {
    bills,
    categories,
    balance,
    loading,
    addBill,
    deleteBill,
    updateBill,
    addCategory,
    deleteCategory,
    updateCategory,
    updateBalance
  };

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  );
}