import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import axios from 'axios';
import FileUpload from './components/FileUpload';
import ChatInterface from './components/ChatInterface';
import Login from './components/Login';

// Protected Route Wrapper
const ProtectedRoute = ({ children }) => {
    const token = localStorage.getItem('token');
    if (!token) {
        return <Navigate to="/login" replace />;
    }
    // Set default header
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    return children;
};

// Main App Layout
const MainLayout = () => {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem('token');
        delete axios.defaults.headers.common['Authorization'];
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <div className="text-left space-y-1">
                        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Personal AI Knowledge Assistant</h1>
                        <p className="text-slate-500 text-sm">Upload documents and ask questions instantly</p>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="text-sm text-red-600 hover:text-red-800 font-medium px-4 py-2 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
                    >
                        Logout
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Sidebar Area */}
                    <div className="md:col-span-1 space-y-6">
                        <FileUpload />

                        <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
                            <h3 className="text-sm font-semibold text-blue-800 mb-2">How it works</h3>
                            <ul className="text-sm text-blue-700 list-disc list-inside space-y-1">
                                <li>Upload PDF, DOCX, or TXT</li>
                                <li>Wait for processing</li>
                                <li>Ask any question in the chat</li>
                            </ul>
                        </div>
                    </div>

                    {/* Main Area */}
                    <div className="md:col-span-2">
                        <ChatInterface />
                    </div>
                </div>
            </div>
        </div>
    );
};

function App() {
    return (
        <Router>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route
                    path="/app"
                    element={
                        <ProtectedRoute>
                            <MainLayout />
                        </ProtectedRoute>
                    }
                />
                <Route path="/" element={<Navigate to="/app" replace />} />
            </Routes>
        </Router>
    );
}

export default App;
