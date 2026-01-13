// src/App.jsx
import './index.css';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import DashboardClient from './pages/DashboardClient';
import Register from './pages/Register';
import AddEco from './pages/AddEco';
import AddTraz from './pages/addTraz';
import ResiduosList from './pages/ResiduosList';
import { ReportesProvider } from './context/ReportesContext';
import { useState } from 'react';
import RegisterResiduos from './pages/registerRediduos';
import GestionUsers from './pages/GestionUsers';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';


export default function App() {
  // Inicializar isAuthenticated basándose en si hay una sesión activa en localStorage
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    const userEmail = localStorage.getItem('user_email');
    const userRole = localStorage.getItem('user_role');
    return !!(userEmail && userRole);
  });

  return (
    <ReportesProvider>
      <BrowserRouter>
        <Routes>
          {/* RUTAS PÚBLICAS */}
          <Route
            path="/login"
            element={<Login setIsAuthenticated={setIsAuthenticated} />}
          />
          <Route
            path="/register"
            element={<Register setIsAuthenticated={setIsAuthenticated} />}
          />
          <Route
            path="/forgot-password"
            element={<ForgotPassword />}
          />
          <Route
            path="/reset-password"
            element={<ResetPassword />}
          />
          <Route
            path="/addEco"
            element={<AddEco setIsAuthenticated={setIsAuthenticated} />}
          />
          <Route
            path="/addTraz"
            element={<AddTraz setIsAuthenticated={setIsAuthenticated} />}
          />   
          <Route
            path="/reRe"
            element={<RegisterResiduos setIsAuthenticated={setIsAuthenticated} />}
          />    
           <Route
            path="/listResi"
            element={<ResiduosList setIsAuthenticated={setIsAuthenticated} />}
          />  
          <Route
            path="/GestionUser"
            element={<GestionUsers setIsAuthenticated={setIsAuthenticated} />}
          />      
          {/* RUTAS PROTEGIDAS */}
          <Route
            path="/dashboard"
            element={
              isAuthenticated ? (
                // Solo admin puede ver el dashboard
                localStorage.getItem('user_role') === 'admin' ? (
                  <Dashboard setIsAuthenticated={setIsAuthenticated} />
                ) : (
                  <Navigate to="/addTraz" replace />
                )
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route
            path="/dashboard-client"
            element={
              isAuthenticated ? (
                // Solo clientes pueden ver este dashboard
                localStorage.getItem('user_role') === 'client' ? (
                  <DashboardClient setIsAuthenticated={setIsAuthenticated} />
                ) : (
                  <Navigate to="/dashboard" replace />
                )
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          {/* REDIRECCIÓN POR DEFECTO */}
          <Route path="/" element={
            isAuthenticated ? (
              localStorage.getItem('user_role') === 'admin' ? (
                <Navigate to="/dashboard" replace />
              ) : localStorage.getItem('user_role') === 'client' ? (
                <Navigate to="/dashboard-client" replace />
              ) : (
                <Navigate to="/addTraz" replace />
              )
            ) : (
              <Navigate to="/login" replace />
            )
          } />
          <Route path="*" element={
            isAuthenticated ? (
              localStorage.getItem('user_role') === 'admin' ? (
                <Navigate to="/dashboard" replace />
              ) : localStorage.getItem('user_role') === 'client' ? (
                <Navigate to="/dashboard-client" replace />
              ) : (
                <Navigate to="/addTraz" replace />
              )
            ) : (
              <Navigate to="/login" replace />
            )
          } />
        </Routes>
      </BrowserRouter>
    </ReportesProvider>
  );
}