// src/components/ProtectedRoute.jsx
import { Navigate } from 'react-router-dom';

export default function ProtectedRoute({ 
    children, 
    allowedRoles = [],
    redirectTo = "/login" 
}) {
    const isAuthenticated = localStorage.getItem('user_id') !== null;
    const userRole = localStorage.getItem('user_role') || 'operador';

    if (!isAuthenticated) {
        return <Navigate to={redirectTo} replace />;
    }

    // Si se especifican roles y el usuario no tiene permiso
    if (allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
        // Redirigir según el rol
        if (userRole === 'admin') {
            return <Navigate to="/dashboard" replace />;
        } else {
            return <Navigate to="/addTraz" replace />;
        }
    }

    return children;
}