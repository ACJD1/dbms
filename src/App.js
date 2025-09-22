import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import Signup from './components/Signup';
import Dashboard from './components/Dashboard';
import Bills from './components/Bills';
import Categories from './components/Categories';
import Profile from './components/Profile';
import Navbar from './components/Navbar';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DataProvider } from './contexts/DataContext';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { currentUser } = useAuth();
  return currentUser ? children : <Navigate to="/login" />;
};

// Main App Component
function App() {
  return (
    <Router>
      <AuthProvider>
        <DataProvider>
          <div className="min-h-screen bg-gray-50">
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              
              {/* Protected Routes */}
              <Route path="/" element={
                <ProtectedRoute>
                  <div className="flex h-screen bg-gray-50">
                    <Navbar />
                    <main className="flex-1 overflow-y-auto">
                      <Dashboard />
                    </main>
                  </div>
                </ProtectedRoute>
              } />
              
              <Route path="/bills" element={
                <ProtectedRoute>
                  <div className="flex h-screen bg-gray-50">
                    <Navbar />
                    <main className="flex-1 overflow-y-auto">
                      <Bills />
                    </main>
                  </div>
                </ProtectedRoute>
              } />
              
              <Route path="/categories" element={
                <ProtectedRoute>
                  <div className="flex h-screen bg-gray-50">
                    <Navbar />
                    <main className="flex-1 overflow-y-auto">
                      <Categories />
                    </main>
                  </div>
                </ProtectedRoute>
              } />
              
              <Route path="/profile" element={
                <ProtectedRoute>
                  <div className="flex h-screen bg-gray-50">
                    <Navbar />
                    <main className="flex-1 overflow-y-auto">
                      <Profile />
                    </main>
                  </div>
                </ProtectedRoute>
              } />
            </Routes>
          </div>
        </DataProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;