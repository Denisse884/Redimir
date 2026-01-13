import { useState } from 'react';
import { FiMail, FiLock, FiEye, FiEyeOff } from 'react-icons/fi';
import redimirImg from '../assets/images/redimir.png';
import { useNavigate } from 'react-router-dom';

export default function Login({ setIsAuthenticated }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            // Llamada real a tu API
            const response = await fetch(
                `http://localhost:8000/auth/login?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`,
                {
                    method: "POST",
                    headers: {
                        "Accept": "application/json",
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || data.message || "Error al iniciar sesión");
            }

            // Login exitoso
            //console.log("Login exitoso:", data);

            localStorage.setItem('user_id', data.user_id);
            localStorage.setItem('user_email', email);
            localStorage.setItem('user_role', data.Role);
            // Si no hay full_name, usar "Usuario" en lugar del email
            localStorage.setItem('user_name', data.full_name && data.full_name.trim() !== '' ? data.full_name : 'Usuario');
            // Guardar empresa_id si existe (para rol client)
            if (data.empresa_id) {
                localStorage.setItem('user_empresa_id', data.empresa_id);
            }

            setIsAuthenticated(true);

            // Redirigir según el rol
            if (data.Role === 'admin') {
                navigate("/dashboard");
            } else if (data.Role === 'client') {
                navigate("/dashboard-client");
            } else {
                navigate("/addTraz");
            }

        } catch (err) {
            console.error("Error en login:", err);
            setError(err.message || "Credenciales incorrectas o error del servidor");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className="min-h-screen bg-cover bg-center flex items-center justify-center relative"
            style={{ backgroundImage: `url(${redimirImg})` }}
        >
            <div className="relative z-10 bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
                <h2 className="text-3xl font-bold text-center mb-6 text-gray-800">Iniciar Sesión</h2>

                <form className="space-y-4" onSubmit={handleSubmit}>
                    {/* Email */}
                    <div>
                        <label className="block text-gray-700 font-semibold mb-1">Email</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <FiMail className="h-5 w-5 text-gray-400" />
                            </div>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="tu@email.com"
                                required
                                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                            />
                        </div>
                    </div>

                    {/* Contraseña */}
                    <div>
                        <label className="block text-gray-700 font-semibold mb-1">Contraseña</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <FiLock className="h-5 w-5 text-gray-400" />
                            </div>
                            <input
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                required
                                className="w-full pl-10 pr-12 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-700 transition"
                            >
                                {showPassword ? <FiEyeOff className="h-5 w-5" /> : <FiEye className="h-5 w-5" />}
                            </button>
                        </div>
                    </div>

                    {/* Mensaje de error */}
                    {error && (
                        <div className="text-red-600 bg-red-50 px-4 py-3 rounded-lg text-sm text-center font-medium border border-red-200">
                            {error}
                        </div>
                    )}

                    {/* Opciones */}
                    <div className="flex items-center justify-between text-sm">
                        <label className="flex items-center space-x-2 text-gray-600 cursor-pointer">
                            <input type="checkbox" className="w-4 h-4 accent-blue-600 rounded" />
                            <span>Recordarme</span>
                        </label>
                        <button
                            type="button"
                            onClick={() => navigate("/forgot-password")}
                            className="text-green-700 font-bold hover:underline focus:outline-none"
                        >
                            ¿Olvidaste tu contraseña?
                        </button>
                    </div>

                    {/* Botón */}
                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full bg-green-600 text-white font-semibold py-2.5 rounded-full 
                            hover:bg-green-700 focus:outline-none focus:ring-4 focus:ring-green-300 
                            transition-all duration-200 transform hover:scale-[1.02] active:scale-100
                            ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
                    >
                        {loading ? "Ingresando..." : "Acceder"}
                    </button>
                </form>
            </div>
        </div>
    );
}