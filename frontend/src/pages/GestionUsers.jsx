// src/pages/GestionUsuarios.jsx
import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { FiSearch, FiX, FiUserPlus, FiMail, FiLock, FiUser, FiShield, FiEdit, FiBriefcase } from 'react-icons/fi';

export default function GestionUsuarios({ setIsAuthenticated }) {
  const [users, setUsers] = useState([]);
  const [empresas, setEmpresas] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creando, setCreando] = useState(false);
  const [editando, setEditando] = useState(false);
  const [modalEdit, setModalEdit] = useState(false);

  const [form, setForm] = useState({
    email: '',
    password: '',
    full_name: '',
    role: 'operador',
    empresa_id: ''
  });

  const [editForm, setEditForm] = useState({
    id: null,
    full_name: '',
    role: '',
    empresa_id: ''
  });

  const url = 'http://localhost:8000';

  useEffect(() => {
    cargarUsuarios();
    cargarEmpresas();
  }, []);

  const cargarUsuarios = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${url}/auth/users`);
      if (!res.ok) throw new Error();
      setUsers(await res.json());
    } catch { setError('Error al cargar usuarios'); }
    finally { setLoading(false); }
  };

  const cargarEmpresas = async () => {
    try {
      const res = await fetch(`${url}/empresa/`);
      if (!res.ok) throw new Error();
      setEmpresas(await res.json());
    } catch { console.error('Error al cargar empresas'); }
  };

  const crearUsuario = async (e) => {
    e.preventDefault();
    setError(''); setCreando(true);

    try {
      // Preparar datos del formulario
      const userData = { ...form };
      // Solo incluir empresa_id si es un número válido
      if (userData.empresa_id === '' || userData.empresa_id === null) {
        userData.empresa_id = null;
      } else {
        userData.empresa_id = parseInt(userData.empresa_id);
      }

      const res = await fetch(`${url}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.detail || 'Error'); }

      const nuevo = await res.json();
      setUsers(prev => [...prev, nuevo]);
      setForm({ email: '', password: '', full_name: '', role: 'operador', empresa_id: '' });
      alert('Usuario creado');
    } catch (err) { setError(err.message); }
    finally { setCreando(false); }
  };

  const abrirModalEditar = (user) => {
    setEditForm({
      id: user.id,
      full_name: user.full_name || '',
      role: user.role,
      empresa_id: user.empresa_id || ''
    });
    setModalEdit(true);
    setError('');
  };

  const actualizarUsuario = async (e) => {
    e.preventDefault();
    setError(''); setEditando(true);

    try {
      // Preparar datos de actualización
      const updateData = {
        full_name: editForm.full_name,
        role: editForm.role
      };

      // Solo incluir empresa_id si tiene un valor válido
      if (editForm.empresa_id !== '' && editForm.empresa_id !== null) {
        updateData.empresa_id = parseInt(editForm.empresa_id);
      } else {
        updateData.empresa_id = null;
      }

      const res = await fetch(`${url}/auth/users/${editForm.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData)
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.detail || 'Error'); }

      const actualizado = await res.json();
      setUsers(prev => prev.map(u => u.id === actualizado.id ? actualizado : u));
      setModalEdit(false);
      alert('Usuario actualizado');
    } catch (err) { setError(err.message); }
    finally { setEditando(false); }
  };

  const filtered = users.filter(u =>
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    (u.full_name && u.full_name.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar setIsAuthenticated={setIsAuthenticated} />

      <div className="max-w-7xl mx-auto px-4 pt-6 pb-10">

        {/* Título */}
        <h1 className="text-3xl font-bold text-green-800 mb-6">Gestión de Usuarios</h1>

        {/* Buscador */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-5">
          <div className="flex items-center border border-gray-300 rounded-lg focus-within:border-green-600 focus-within:ring-2 focus-within:ring-green-100 transition">
            <FiSearch className="ml-3 text-green-600" size={20} />
            <input
              type="text"
              placeholder="Buscar usuario..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="px-3 py-2 w-full outline-none text-sm"
            />
            {search && <button onClick={() => setSearch('')} className="pr-3"><FiX size={18} className="text-gray-500 hover:text-red-600" /></button>}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

          {/* Formulario compacto */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-5">
            <h2 className="text-lg font-bold text-green-800 mb-4 flex items-center gap-2">
              <FiUserPlus size={20} /> Nuevo usuario
            </h2>

            {error && <div className="bg-red-50 text-red-700 text-xs p-3 rounded mb-3">{error}</div>}

            <form onSubmit={crearUsuario} className="space-y-3">
              <div className="flex items-center border rounded-lg focus-within:ring-1 focus-within:ring-green-600">
                <FiMail className="ml-3 text-green-600" size={17} />
                <input required type="email" placeholder="Email" value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  className="px-3 py-2 w-full text-sm outline-none" />
              </div>

              <div className="flex items-center border rounded-lg focus-within:ring-1 focus-within:ring-green-600">
                <FiLock className="ml-3 text-green-600" size={17} />
                <input required type="password" placeholder="Contraseña" minLength={6} value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  className="px-3 py-2 w-full text-sm outline-none" />
              </div>

              <div className="flex items-center border rounded-lg focus-within:ring-1 focus-within:ring-green-600">
                <FiUser className="ml-3 text-green-600" size={17} />
                <input required type="text" placeholder="Nombre completo" value={form.full_name}
                  onChange={e => setForm({ ...form, full_name: e.target.value })}
                  className="px-3 py-2 w-full text-sm outline-none" />
              </div>

              <div className="flex items-center border rounded-lg">
                <FiShield className="ml-3 text-green-600" size={17} />
                <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}
                  className="px-3 py-2 w-full text-sm outline-none bg-white">
                  <option value="operador">Operador</option>
                  <option value="admin">Administrador</option>
                  <option value="client">Cliente</option>
                </select>
              </div>

              {/* Campo de empresa - solo visible si el rol es 'client' */}
              {form.role === 'client' && (
                <div className="flex items-center border rounded-lg">
                  <FiBriefcase className="ml-3 text-green-600" size={17} />
                  <select
                    required
                    value={form.empresa_id}
                    onChange={e => setForm({ ...form, empresa_id: e.target.value })}
                    className="px-3 py-2 w-full text-sm outline-none bg-white"
                  >
                    <option value="">Seleccionar empresa...</option>
                    {empresas.map(emp => (
                      <option key={emp.id} value={emp.id}>{emp.nombre}</option>
                    ))}
                  </select>
                </div>
              )}

              <button disabled={creando}
                className="w-full bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 text-white font-semibold py-2.5 rounded-lg text-sm transition">
                {creando ? 'Creando...' : 'Crear usuario'}
              </button>
            </form>
          </div>

          {/* Lista compacta */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-green-700 to-emerald-800 text-white px-5 py-3">
                <h2 className="font-bold">Usuarios ({filtered.length})</h2>
              </div>

              {loading ? (
                <div className="p-10 text-center text-gray-500 text-sm">Cargando...</div>
              ) : filtered.length === 0 ? (
                <div className="p-10 text-center text-gray-600">No hay usuarios</div>
              ) : (
                <div className="divide-y divide-gray-200">
                  {filtered.map(u => (
                    <div key={u.id} className="px-5 py-4 hover:bg-gray-50 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                          {u.email[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 text-sm">{u.email}</p>
                          <p className="text-xs text-gray-500">{u.full_name || 'Sin nombre'}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          u.role === 'admin' ? 'bg-red-100 text-red-800' :
                          u.role === 'client' ? 'bg-purple-100 text-purple-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {u.role.toUpperCase()}
                        </span>
                        <button
                          onClick={() => abrirModalEditar(u)}
                          className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg transition"
                          title="Editar usuario"
                        >
                          <FiEdit size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal de edición */}
      {modalEdit && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 bg-black bg-opacity-50">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full">
            <h3 className="text-xl font-bold text-center mb-6 text-green-800">Editar Usuario</h3>

            {error && <div className="bg-red-50 text-red-700 text-xs p-3 rounded mb-3">{error}</div>}

            <form onSubmit={actualizarUsuario} className="space-y-4">
              <div className="flex items-center border rounded-lg focus-within:ring-2 focus-within:ring-green-600">
                <FiUser className="ml-3 text-green-600" size={18} />
                <input
                  required
                  type="text"
                  placeholder="Nombre completo"
                  value={editForm.full_name}
                  onChange={e => setEditForm({ ...editForm, full_name: e.target.value })}
                  className="px-3 py-3 w-full text-sm outline-none"
                />
              </div>

              <div className="flex items-center border rounded-lg">
                <FiShield className="ml-3 text-green-600" size={18} />
                <select
                  value={editForm.role}
                  onChange={e => setEditForm({ ...editForm, role: e.target.value })}
                  className="px-3 py-3 w-full text-sm outline-none bg-white"
                >
                  <option value="operador">Operador</option>
                  <option value="admin">Administrador</option>
                  <option value="client">Cliente</option>
                </select>
              </div>

              {/* Campo de empresa - solo visible si el rol es 'client' */}
              {editForm.role === 'client' && (
                <div className="flex items-center border rounded-lg">
                  <FiBriefcase className="ml-3 text-green-600" size={18} />
                  <select
                    required
                    value={editForm.empresa_id}
                    onChange={e => setEditForm({ ...editForm, empresa_id: e.target.value })}
                    className="px-3 py-3 w-full text-sm outline-none bg-white"
                  >
                    <option value="">Seleccionar empresa...</option>
                    {empresas.map(emp => (
                      <option key={emp.id} value={emp.id}>{emp.nombre}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setModalEdit(false)}
                  className="flex-1 py-3 border-2 border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-semibold transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={editando}
                  className="flex-1 py-3 bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 text-white rounded-lg font-semibold transition disabled:opacity-50"
                >
                  {editando ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
