import { Routes, Route, Navigate } from 'react-router-dom';
import { useState, useCallback } from 'react';
import Navbar from './components/Navbar.jsx';
import Toast from './components/Toast.jsx';
import { useAuth } from './context/AuthContext.jsx';

import Browse from './pages/Browse.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import MySkills from './pages/MySkills.jsx';
import Swaps from './pages/Swaps.jsx';
import UserProfile from './pages/UserProfile.jsx';

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const [toast, setToast] = useState(null);
  const showToast = useCallback((message, type = 'success') => setToast({ message, type }), []);
  const closeToast = useCallback(() => setToast(null), []);

  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Browse showToast={showToast} />} />
          <Route path="/login" element={<Login showToast={showToast} />} />
          <Route path="/register" element={<Register showToast={showToast} />} />
          <Route path="/me" element={<Protected><MySkills showToast={showToast} /></Protected>} />
          <Route path="/swaps" element={<Protected><Swaps showToast={showToast} /></Protected>} />
          <Route path="/users/:id" element={<UserProfile showToast={showToast} />} />
          <Route path="*" element={<div className="empty">Page not found</div>} />
        </Routes>
      </main>
      <Toast toast={toast} onClose={closeToast} />
    </>
  );
}
