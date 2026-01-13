// src/components/Navbar.jsx
import { FiHome, FiRefreshCw, FiList, FiLogOut, FiUser } from 'react-icons/fi';
import { useNavigate, Link } from 'react-router-dom';
import encabezadoImage from '../assets/images/encabezado.png';

export default function Navbar({ setIsAuthenticated }) {
    const navigate = useNavigate();

    // Obtener datos del usuario desde localStorage
    const userRole = localStorage.getItem('user_role') || 'operador';
    const userName = localStorage.getItem('user_name') || 'Usuario';

    const handleLogout = () => {
        // Limpiar todos los datos de usuario
        localStorage.removeItem('user_id');
        localStorage.removeItem('user_email');
        localStorage.removeItem('user_role');
        localStorage.removeItem('user_name');

        setIsAuthenticated(false);
        navigate("/login");
    };

    // Función para verificar si el elemento debe mostrarse
    const shouldShow = (allowedRoles) => {
        return allowedRoles.includes(userRole);
    };

    return (
        <div className="bg-black text-white shadow-lg">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-16">
                    <div className="flex items-center space-x-6">
                        {/* Imagen del encabezado */}
                        <img 
                            src={encabezadoImage} 
                            alt="Encabezado Dashboard" 
                            className="h-10 w-auto"
                        />
                        <nav className="hidden md:flex space-x-4">
                            {/* Inicio - visible solo para admin */}
                            {shouldShow(['admin']) && (
                                <Link
                                    to="/dashboard"
                                    className="flex items-center space-x-1 hover:text-green-200 transition px-2 py-1"
                                >
                                    <FiHome className="text-sm" />
                                    <span className="text-sm">Inicio</span>
                                </Link>
                            )}
                            
                            {/* Registrar Retiros - solo admin */}
                            {shouldShow(['admin']) && (
                                <Link 
                                    to="/reRe" 
                                    className="flex items-center space-x-1 hover:text-green-200 transition px-2 py-1"
                                >
                                    <FiRefreshCw className="text-sm" /> 
                                    <span className="text-sm">Certificado de trazabilidad</span>
                                </Link>
                            )}   
                            
                            {/* Certificados Ecoequivalencia - solo admin */}
                            {shouldShow(['admin']) && (
                                <Link 
                                    to="/addEco" 
                                    className="flex items-center space-x-1 hover:text-green-200 transition px-2 py-1"
                                >
                                    <FiList className="text-sm" /> 
                                    <span className="text-sm">Certificados Ecoequivalencia</span>
                                </Link>
                            )}

                            {/* Generar Certificado de trazabilidad - admin y operador */}
                            {shouldShow(['admin', 'operador']) && (
                                <Link 
                                    to="/addTraz" 
                                    className="flex items-center space-x-1 hover:text-green-200 transition px-2 py-1"
                                >
                                    <FiList className="text-sm" /> 
                                    <span className="text-sm">Registrador de Retiro</span>
                                </Link>
                            )}

                            {/* Gestión Usuarios - solo admin */}
                            {shouldShow(['admin']) && (
                                <Link 
                                    to="/GestionUser" 
                                    className="flex items-center space-x-1 hover:text-green-200 transition px-2 py-1"
                                >
                                    <FiList className="text-sm" /> 
                                    <span className="text-sm">Gestion Usuarios</span>
                                </Link>
                            )}
                        </nav>
                    </div>

                    {/* Mostrar el nombre del usuario al lado del botón de salir */}
                    <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-1 text-white px-2 py-1 hidden md:flex">
                            <FiUser className="text-sm" />
                            <span className="text-sm">{userName}</span>
                        </div>
                        <button
                            onClick={handleLogout}
                            className="flex items-center space-x-1 bg-green-800 px-3 py-1 rounded hover:bg-green-900 transition text-sm"
                        >
                            <FiLogOut className="text-sm" />
                            <span className="hidden md:inline">Salir</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}