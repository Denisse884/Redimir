// src/pages/ForgotPassword.jsx
import { useState } from 'react';
import { FiMail, FiArrowLeft } from 'react-icons/fi';
import redimirImg from '../assets/images/redimir.png';
import { useNavigate } from 'react-router-dom';

export default function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setMessage("");
        setLoading(true);

        try {
            const response = await fetch(
                `http://localhost:8000/auth/forgot-password?email=${encodeURIComponent(email)}`,
                {
                    method: "POST",
                    headers: {
                        "Accept": "application/json",
                    },
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || "Error al procesar la solicitud");
            }

            // Mostrar mensaje de éxito
            setMessage(data.message);
            setEmail(""); // Limpiar campo

        } catch (err) {
            console.error("Error:", err);
            setError(err.message || "Error al enviar el correo de recuperación");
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
                {/* Botón volver */}
                <button
                    onClick={() => navigate("/login")}
                    className="flex items-center text-green-700 hover:text-green-800 font-semibold mb-4 transition"
                >
                    <FiArrowLeft className="mr-2" />
                    Volver al inicio de sesión
                </button>

                <h2 className="text-3xl font-bold text-center mb-2 text-gray-800">Recuperar Contraseña</h2>
                <p className="text-center text-gray-600 mb-6">
                    Ingresa tu correo electrónico y te enviaremos un link para restablecer tu contraseña.
                </p>

                <form className="space-y-4" onSubmit={handleSubmit}>
                    {/* Email */}
                    <div>
                        <label className="block text-gray-700 font-semibold mb-1">Correo Electrónico</label>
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
                                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition"
                            />
                        </div>
                    </div>

                    {/* Mensaje de éxito */}
                    {message && (
                        <div className="text-green-700 bg-green-50 px-4 py-3 rounded-lg text-sm text-center font-medium border border-green-200">
                            <p className="font-semibold mb-1">✓ Correo enviado</p>
                            <p className="text-xs">{message}</p>
                        </div>
                    )}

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
                        {loading ? "Enviando..." : "Enviar Link de Recuperación"}
                    </button>
                </form>

                {/* Información adicional */}
                <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800">
                        <strong>Nota:</strong> Si eres <strong>operador</strong>, contacta al administrador
                        para que restablezca tu contraseña.
                    </p>
                </div>
            </div>
        </div>
    );
}
