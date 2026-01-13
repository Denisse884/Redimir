// src/pages/ResetPassword.jsx
import { useState, useEffect } from 'react';
import { FiLock, FiEye, FiEyeOff, FiCheck } from 'react-icons/fi';
import redimirImg from '../assets/images/redimir.png';
import { useNavigate, useSearchParams } from 'react-router-dom';

export default function ResetPassword() {
    const [searchParams] = useSearchParams();
    const [token, setToken] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [validatingToken, setValidatingToken] = useState(true);
    const [tokenValid, setTokenValid] = useState(false);
    const [userEmail, setUserEmail] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);
    const navigate = useNavigate();

    // Validar token al cargar la página
    useEffect(() => {
        const tokenParam = searchParams.get('token');
        if (!tokenParam) {
            setError("Token no proporcionado");
            setValidatingToken(false);
            return;
        }

        setToken(tokenParam);
        validateToken(tokenParam);
    }, [searchParams]);

    const validateToken = async (tokenValue) => {
        try {
            const response = await fetch(`http://localhost:8000/auth/validate-token/${tokenValue}`);
            const data = await response.json();

            if (!response.ok) {
                setError(data.detail || "Token inválido o expirado");
                setTokenValid(false);
            } else {
                setTokenValid(true);
                setUserEmail(data.email);
            }
        } catch (err) {
            console.error("Error validando token:", err);
            setError("Error al validar el token");
            setTokenValid(false);
        } finally {
            setValidatingToken(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        // Validaciones
        if (newPassword.length < 6) {
            setError("La contraseña debe tener al menos 6 caracteres");
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("Las contraseñas no coinciden");
            return;
        }

        setLoading(true);

        try {
            const response = await fetch(
                `http://localhost:8000/auth/reset-password?token=${encodeURIComponent(token)}&new_password=${encodeURIComponent(newPassword)}`,
                {
                    method: "POST",
                    headers: {
                        "Accept": "application/json",
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Error al resetear la contraseña");
            }

            // Éxito
            setSuccess(true);

            // Redirigir al login después de 3 segundos
            setTimeout(() => {
                navigate("/login");
            }, 3000);

        } catch (err) {
            console.error("Error:", err);
            setError(err.message || "Error al resetear la contraseña");
        } finally {
            setLoading(false);
        }
    };

    // Mostrar loading mientras valida el token
    if (validatingToken) {
        return (
            <div
                className="min-h-screen bg-cover bg-center flex items-center justify-center"
                style={{ backgroundImage: `url(${redimirImg})` }}
            >
                <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
                        <p className="text-gray-600">Validando token...</p>
                    </div>
                </div>
            </div>
        );
    }

    // Si el token no es válido
    if (!tokenValid) {
        return (
            <div
                className="min-h-screen bg-cover bg-center flex items-center justify-center"
                style={{ backgroundImage: `url(${redimirImg})` }}
            >
                <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
                    <div className="text-center">
                        <div className="text-red-500 text-6xl mb-4">⚠️</div>
                        <h2 className="text-2xl font-bold text-gray-800 mb-2">Token Inválido</h2>
                        <p className="text-gray-600 mb-6">{error}</p>
                        <button
                            onClick={() => navigate("/login")}
                            className="bg-green-600 text-white px-6 py-2 rounded-full hover:bg-green-700 transition"
                        >
                            Volver al Login
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Si la contraseña fue reseteada exitosamente
    if (success) {
        return (
            <div
                className="min-h-screen bg-cover bg-center flex items-center justify-center"
                style={{ backgroundImage: `url(${redimirImg})` }}
            >
                <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
                    <div className="text-center">
                        <div className="text-green-500 text-6xl mb-4">
                            <FiCheck className="mx-auto" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-800 mb-2">Contraseña Actualizada</h2>
                        <p className="text-gray-600 mb-2">Tu contraseña ha sido restablecida exitosamente.</p>
                        <p className="text-sm text-gray-500">Redirigiendo al inicio de sesión...</p>
                    </div>
                </div>
            </div>
        );
    }

    // Formulario para resetear contraseña
    return (
        <div
            className="min-h-screen bg-cover bg-center flex items-center justify-center"
            style={{ backgroundImage: `url(${redimirImg})` }}
        >
            <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
                <h2 className="text-3xl font-bold text-center mb-2 text-gray-800">Nueva Contraseña</h2>
                <p className="text-center text-gray-600 mb-6">
                    Cuenta: <strong>{userEmail}</strong>
                </p>

                <form className="space-y-4" onSubmit={handleSubmit}>
                    {/* Nueva Contraseña */}
                    <div>
                        <label className="block text-gray-700 font-semibold mb-1">Nueva Contraseña</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <FiLock className="h-5 w-5 text-gray-400" />
                            </div>
                            <input
                                type={showPassword ? "text" : "password"}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="Mínimo 6 caracteres"
                                required
                                className="w-full pl-10 pr-12 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-700"
                            >
                                {showPassword ? <FiEyeOff className="h-5 w-5" /> : <FiEye className="h-5 w-5" />}
                            </button>
                        </div>
                    </div>

                    {/* Confirmar Contraseña */}
                    <div>
                        <label className="block text-gray-700 font-semibold mb-1">Confirmar Contraseña</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <FiLock className="h-5 w-5 text-gray-400" />
                            </div>
                            <input
                                type={showConfirmPassword ? "text" : "password"}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Repite la contraseña"
                                required
                                className="w-full pl-10 pr-12 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition"
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-700"
                            >
                                {showConfirmPassword ? <FiEyeOff className="h-5 w-5" /> : <FiEye className="h-5 w-5" />}
                            </button>
                        </div>
                    </div>

                    {/* Mensaje de error */}
                    {error && (
                        <div className="text-red-600 bg-red-50 px-4 py-3 rounded-lg text-sm text-center font-medium border border-red-200">
                            {error}
                        </div>
                    )}

                    {/* Botón */}
                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full bg-green-600 text-white font-semibold py-2.5 rounded-full
                            hover:bg-green-700 focus:outline-none focus:ring-4 focus:ring-green-300
                            transition-all duration-200 transform hover:scale-[1.02] active:scale-100
                            ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
                    >
                        {loading ? "Actualizando..." : "Restablecer Contraseña"}
                    </button>
                </form>
            </div>
        </div>
    );
}
