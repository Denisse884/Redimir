import { useState } from 'react';
import { FiUser, FiMail, FiLock, FiEye, FiEyeOff } from 'react-icons/fi';
import redimirImg from '../assets/images/redimir.png';
import { useNavigate } from 'react-router-dom';


export default function Register() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const url = 'http://localhost:8000';


    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        // Validaciones locales
        if (password !== confirmPassword) {
            setError("Las contraseñas no coinciden");
            return;
        }
        if (password.length < 6) {
            setError("La contraseña debe tener al menos 6 caracteres");
            return;
        }
        if (!email.includes('@') || !email.includes('.')) {
            setError("Ingresa un email válido");
            return;
        }
        if (name.trim().length < 3) {
            setError("El nombre debe tener al menos 3 caracteres");
            return;
        }

        setLoading(true);

        try {
            const response = await fetch(`${url}/auth/register`, {
                method: 'POST',
                headers: {
                    'accept': 'application/json',
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: email.trim(),
                    password: password,
                    full_name: name.trim(),
                }),
            });

            const data = await response.json();

            if (response.ok && data.message === "Usuario creado") {
                // Éxito
                alert("¡Cuenta creada con éxito! Ahora puedes iniciar sesión.");
                navigate("/login"); // Redirige al login
            } else {
                // Error del backend
                setError(data.message || "Error al crear la cuenta");
            }
        } catch (err) {
            setError("Error de conexión. Asegúrate de que el servidor esté corriendo.");
            console.error("Register error:", err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className="min-h-screen bg-cover bg-center flex items-center justify-center relative"
            style={{ backgroundImage: `url(${redimirImg})` }}
        >
            {/* Card del formulario */}
            <div className="relative z-10 bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
                <h2 className="text-3xl font-bold text-center mb-6 text-gray-800">Crear Cuenta</h2>

                {/* Mensaje de error */}
                {error && (
                    <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm text-center">
                        {error}
                    </div>
                )}

                <form className="space-y-4" onSubmit={handleSubmit}>
                    {/* === NOMBRE === */}
                    <div>
                        <label className="block text-gray-700 font-semibold mb-1">Nombre completo</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <FiUser className="h-5 w-5 text-gray-400" />
                            </div>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Juan Pérez"
                                required
                                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition"
                            />
                        </div>
                    </div>

                    {/* === EMAIL === */}
                    <div>
                        <label className="block text-gray-700 font-semibold mb-1">Correo electrónico</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <FiMail className="h-5 w-5 text-gray-400" />
                            </div>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="tucorreo@ejemplo.com"
                                required
                                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition"
                            />
                        </div>
                    </div>

                    {/* === CONTRASEÑA === */}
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
                                placeholder="Mínimo 6 caracteres"
                                required
                                className="w-full pl-10 pr-12 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition"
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

                    {/* === CONFIRMAR CONTRASEÑA === */}
                    <div>
                        <label className="block text-gray-700 font-semibold mb-1">Confirmar contraseña</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <FiLock className="h-5 w-5 text-gray-400" />
                            </div>
                            <input
                                type={showConfirmPassword ? "text" : "password"}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Repite tu contraseña"
                                required
                                className="w-full pl-10 pr-12 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition"
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-700 transition"
                            >
                                {showConfirmPassword ? <FiEyeOff className="h-5 w-5" /> : <FiEye className="h-5 w-5" />}
                            </button>
                        </div>
                    </div>

                    {/* === TÉRMINOS === */}
                    <div className="flex items-center space-x-2 text-sm">
                        <input
                            type="checkbox"
                            required
                            className="w-4 h-4 accent-green-600 rounded cursor-pointer"
                        />
                        <label className="text-gray-600">
                            Acepto los{" "}
                            <a href="#" className="text-green-600 font-semibold hover:underline">
                                términos y condiciones
                            </a>
                        </label>
                    </div>

                    {/* === BOTÓN VERDE === */}
                    <button
                        type="submit"
                        disabled={loading}
                        className={`w-full bg-green-600 text-white font-semibold py-2.5 rounded-full 
                                   hover:bg-green-700 
                                   focus:outline-none focus:ring-4 focus:ring-green-300 
                                   transition-all duration-200 
                                   transform hover:scale-[1.02] active:scale-100 shadow-lg
                                   ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
                    >
                        {loading ? "Creando cuenta..." : "Crear Cuenta"}
                    </button>
                </form>

                {/* === INICIAR SESIÓN === */}
                <p className="text-center text-gray-600 mt-6 text-sm">
                    ¿Ya tienes cuenta?{" "}
                    <a href="/login" className="text-black font-semibold hover:underline">
                        Iniciar sesión
                    </a>
                </p>
            </div>
        </div>
    );
}