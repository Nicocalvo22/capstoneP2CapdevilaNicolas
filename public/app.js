const API = 'http://localhost:4000';

// ─── State ───────────────────────────────────────────────
let currentUser = JSON.parse(localStorage.getItem('user') || 'null');
let allTurnos = [];
let allProfesionales = [];
let allUsuarios = [];
let editingTurnoId = null;
let editingProfId  = null;
let editingUserId  = null;

// ─── Helpers ─────────────────────────────────────────────
const $ = id => document.getElementById(id);

function showMsg(id, text, type) {
  const el = $(id);
  el.textContent = text;
  el.className = `form-message ${type}`;
  el.classList.remove('hidden');
}

function hideMsg(id) {
  const el = $(id);
  el.className = 'form-message hidden';
  el.textContent = '';
}

function setLoading(btn, loading) {
  btn.disabled = loading;
  if (loading) {
    btn.dataset.orig = btn.textContent;
    btn.textContent = 'Cargando...';
  } else {
    btn.textContent = btn.dataset.orig || btn.textContent;
  }
}

function clearErrors(formEl) {
  formEl.querySelectorAll('.field-error').forEach(el => { el.textContent = ''; });
  formEl.querySelectorAll('.error').forEach(el => el.classList.remove('error'));
}

function fieldError(inputId, errorId, msg) {
  const input = $(inputId);
  const err   = $(errorId);
  if (input) input.classList.add('error');
  if (err)   err.textContent = msg;
}

function formatDate(str) {
  if (!str) return '-';
  return new Date(str).toLocaleString('es-AR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function toDatetimeLocal(isoStr) {
  if (!isoStr) return '';
  const d   = new Date(isoStr);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function badgeClass(estado) {
  return { Pendiente: 'badge-pending', Enviado: 'badge-confirmed', Cancelado: 'badge-cancelled' }[estado] || 'badge-pending';
}

// Poblado opcional: profesional puede ser ObjectId (string) o subdocumento
function profNombre(t) {
  const p = t.profesional;
  if (!p) return '-';
  if (typeof p === 'object') return `${p.nombre || ''} ${p.apellido || ''}`.trim() || '-';
  return '-';
}

function profEspecialidad(t) {
  const p = t.profesional;
  if (p && typeof p === 'object') return p.especialidad || '-';
  return '-';
}

function clienteNombre(t) {
  const c = t.paciente;
  if (!c || typeof c !== 'object') return '-';
  return `${c.nombre || ''} ${c.apellido || ''}`.trim() || c.email || '-';
}

// ─── API Fetch ───────────────────────────────────────────
async function apiFetch(path, opts = {}) {
  const res = await fetch(`${API}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...opts.headers },
    ...opts,
  });

  if (res.status === 401) {
    currentUser = null;
    localStorage.removeItem('user');
    showAuth();
    return { ok: false, status: 401, data: { message: 'Sesión expirada. Iniciá sesión nuevamente.' } };
  }

  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

// ─── Navigation ──────────────────────────────────────────
function showAuth() {
  $('auth-section').classList.remove('hidden');
  $('dashboard-section').classList.add('hidden');
  showLoginView();
}

function showDashboard() {
  $('auth-section').classList.add('hidden');
  $('dashboard-section').classList.remove('hidden');

  const rol = currentUser?.rol;
  $('user-greeting').textContent = rol === 'admin' ? 'Administrador' : 'Cliente';

  if (rol === 'admin') {
    $('client-dashboard').classList.add('hidden');
    $('admin-dashboard').classList.remove('hidden');
    loadAdminTurnos();
    loadProfesionales();
    loadUsuarios();
  } else {
    $('admin-dashboard').classList.add('hidden');
    $('client-dashboard').classList.remove('hidden');
    loadMisTurnos();
    loadProfesionalesSelect();
  }
}

function showLoginView() {
  $('login-view').classList.remove('hidden');
  $('register-view').classList.add('hidden');
  hideMsg('login-message');
}

function showRegisterView() {
  $('register-view').classList.remove('hidden');
  $('login-view').classList.add('hidden');
  hideMsg('register-message');
}

// ─── Auth ────────────────────────────────────────────────
async function handleLogin(e) {
  e.preventDefault();
  clearErrors($('login-form'));
  hideMsg('login-message');

  const email    = $('login-email').value.trim();
  const password = $('login-password').value.trim();

  let valid = true;
  if (!email)    { fieldError('login-email',    'login-email-error',    'El email es requerido');    valid = false; }
  if (!password) { fieldError('login-password', 'login-password-error', 'La contraseña es requerida'); valid = false; }
  if (!valid) return;

  const btn = $('login-btn');
  setLoading(btn, true);

  try {
    const { ok, data } = await apiFetch('/usuarios/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    if (ok) {
      currentUser = { id: data.id, rol: data.rol };
      localStorage.setItem('user', JSON.stringify(currentUser));
      showDashboard();
    } else {
      showMsg('login-message', data.message || 'Email o contraseña incorrectos', 'error');
    }
  } catch {
    showMsg('login-message', 'No se pudo conectar con el servidor', 'error');
  } finally {
    setLoading(btn, false);
  }
}

async function handleRegister(e) {
  e.preventDefault();
  clearErrors($('register-form'));
  hideMsg('register-message');

  const nombre   = $('reg-nombre').value.trim();
  const apellido = $('reg-apellido').value.trim();
  const email    = $('reg-email').value.trim();
  const password = $('reg-password').value.trim();

  let valid = true;
  if (!nombre)   { fieldError('reg-nombre',   'reg-nombre-error',   'El nombre es requerido');    valid = false; }
  if (!apellido) { fieldError('reg-apellido', 'reg-apellido-error', 'El apellido es requerido');  valid = false; }
  if (!email)    { fieldError('reg-email',    'reg-email-error',    'El email es requerido');     valid = false; }
  if (!password) { fieldError('reg-password', 'reg-password-error', 'La contraseña es requerida'); valid = false; }
  if (!valid) return;

  const btn = $('register-btn');
  setLoading(btn, true);

  try {
    const { ok, data } = await apiFetch('/usuarios/register', {
      method: 'POST',
      body: JSON.stringify({ nombre, apellido, email, password }),
    });

    if (ok) {
      showMsg('register-message', data.message || 'Cuenta creada exitosamente. Podés iniciar sesión.', 'success');
      $('register-form').reset();
    } else {
      showMsg('register-message', data.message || 'Error al registrarse', 'error');
    }
  } catch {
    showMsg('register-message', 'No se pudo conectar con el servidor', 'error');
  } finally {
    setLoading(btn, false);
  }
}

function handleLogout() {
  currentUser = null;
  localStorage.removeItem('user');
  showAuth();
}

// ─── Client: Mis Turnos ──────────────────────────────────
async function loadMisTurnos() {
  $('mis-turnos-loading').classList.remove('hidden');
  $('mis-turnos-table').classList.add('hidden');
  $('mis-turnos-empty').classList.add('hidden');
  hideMsg('mis-turnos-message');

  try {
    const { ok, data } = await apiFetch('/turnos');
    $('mis-turnos-loading').classList.add('hidden');

    if (!ok) { showMsg('mis-turnos-message', data.message || 'Error al cargar turnos', 'error'); return; }

    const turnos = (Array.isArray(data) ? data : []).sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

    if (turnos.length === 0) {
      $('mis-turnos-empty').classList.remove('hidden');
      return;
    }

    renderMisTurnos(turnos);
    $('mis-turnos-table').classList.remove('hidden');
  } catch {
    $('mis-turnos-loading').classList.add('hidden');
    showMsg('mis-turnos-message', 'No se pudo conectar con el servidor', 'error');
  }
}

function renderMisTurnos(turnos) {
  $('mis-turnos-body').innerHTML = turnos.map(t => `
    <tr>
      <td>${formatDate(t.fecha)}</td>
      <td>${profNombre(t)}</td>
      <td>${profEspecialidad(t)}</td>
      <td><span class="badge ${badgeClass(t.estado)}">${t.estado || 'Pendiente'}</span></td>
      <td>
        ${t.estado !== 'Cancelado'
          ? `<button class="btn btn-danger btn-sm" onclick="cancelarTurno('${t._id}')">Cancelar</button>`
          : '<span style="color:var(--text-muted);font-size:.8125rem">—</span>'}
      </td>
    </tr>
  `).join('');
}

async function cancelarTurno(id) {
  if (!confirm('¿Cancelar este turno?')) return;
  hideMsg('mis-turnos-message');

  try {
    const { ok, data } = await apiFetch(`/turnos/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ estado: 'Cancelado' }),
    });

    if (ok) {
      showMsg('mis-turnos-message', 'Turno cancelado correctamente', 'success');
      loadMisTurnos();
    } else {
      showMsg('mis-turnos-message', data.message || 'Error al cancelar el turno', 'error');
    }
  } catch {
    showMsg('mis-turnos-message', 'No se pudo conectar con el servidor', 'error');
  }
}

// ─── Client: Nuevo Turno ─────────────────────────────────
async function loadProfesionalesSelect() {
  try {
    const { ok, data } = await apiFetch('/profesionales');
    if (!ok) return;

    const select = $('turno-profesional');
    select.innerHTML = '<option value="">Seleccioná un profesional</option>';
    (Array.isArray(data) ? data : []).forEach(p => {
      const opt = document.createElement('option');
      opt.value = p._id;
      opt.textContent = `${p.nombre} ${p.apellido} — ${p.especialidad}`;
      select.appendChild(opt);
    });
  } catch { /* silently ignore */ }
}

async function handleNewTurno(e) {
  e.preventDefault();
  clearErrors($('new-turno-form'));
  hideMsg('new-turno-message');

  const profesional = $('turno-profesional').value;
  const fecha       = $('turno-fecha').value;

  let valid = true;
  if (!profesional) { fieldError('turno-profesional', 'turno-profesional-error', 'Seleccioná un profesional'); valid = false; }
  if (!fecha)       { fieldError('turno-fecha',       'turno-fecha-error',       'Seleccioná fecha y hora');   valid = false; }
  if (!valid) return;

  const btn = $('new-turno-submit');
  setLoading(btn, true);

  try {
    const { ok, data } = await apiFetch('/turnos/register', {
      method: 'POST',
      body: JSON.stringify({ fecha, profesional }),
    });

    if (ok) {
      showMsg('new-turno-message', 'Turno registrado correctamente', 'success');
      $('new-turno-form').reset();
      setTimeout(() => {
        $('new-turno-form-container').classList.add('hidden');
        hideMsg('new-turno-message');
        loadMisTurnos();
      }, 1500);
    } else {
      showMsg('new-turno-message', data.message || 'Error al registrar el turno', 'error');
    }
  } catch {
    showMsg('new-turno-message', 'No se pudo conectar con el servidor', 'error');
  } finally {
    setLoading(btn, false);
  }
}

// ─── Admin: Turnos ───────────────────────────────────────
async function loadAdminTurnos() {
  $('admin-turnos-loading').classList.remove('hidden');
  $('admin-turnos-table').classList.add('hidden');
  $('admin-turnos-empty').classList.add('hidden');
  hideMsg('admin-turnos-message');
  $('filter-estado').value = '';

  try {
    const { ok, data } = await apiFetch('/turnos');
    $('admin-turnos-loading').classList.add('hidden');

    if (!ok) { showMsg('admin-turnos-message', data.message || 'Error al cargar turnos', 'error'); return; }

    allTurnos = Array.isArray(data) ? data : [];
    renderAdminTurnos(allTurnos);
  } catch {
    $('admin-turnos-loading').classList.add('hidden');
    showMsg('admin-turnos-message', 'No se pudo conectar con el servidor', 'error');
  }
}

function renderAdminTurnos(turnos) {
  const sorted = [...turnos].sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

  if (sorted.length === 0) {
    $('admin-turnos-empty').classList.remove('hidden');
    $('admin-turnos-table').classList.add('hidden');
    return;
  }

  $('admin-turnos-body').innerHTML = sorted.map(t => `
    <tr>
      <td>${formatDate(t.fecha)}</td>
      <td>${profNombre(t)}</td>
      <td>${profEspecialidad(t)}</td>
      <td>${clienteNombre(t)}</td>
      <td><span class="badge ${badgeClass(t.estado)}">${t.estado || 'Pendiente'}</span></td>
      <td class="actions-cell">
        ${t.estado === 'Pendiente' ? `<button class="btn btn-success btn-sm" onclick="adminConfirmarTurno('${t._id}')">Confirmar</button>` : ''}
        <button class="btn btn-outline btn-sm" onclick="adminEditarTurno('${t._id}')">Editar</button>
        <button class="btn btn-danger btn-sm" onclick="adminEliminarTurno('${t._id}')">Eliminar</button>
      </td>
    </tr>
  `).join('');

  $('admin-turnos-table').classList.remove('hidden');
  $('admin-turnos-empty').classList.add('hidden');
}

async function adminEliminarTurno(id) {
  if (!confirm('¿Eliminar este turno permanentemente?')) return;
  hideMsg('admin-turnos-message');

  try {
    const { ok, data } = await apiFetch(`/turnos/${id}`, { method: 'DELETE' });

    if (ok) {
      showMsg('admin-turnos-message', 'Turno eliminado correctamente', 'success');
      loadAdminTurnos();
    } else {
      showMsg('admin-turnos-message', data.message || 'Error al eliminar el turno', 'error');
    }
  } catch {
    showMsg('admin-turnos-message', 'No se pudo conectar con el servidor', 'error');
  }
}

async function adminConfirmarTurno(id) {
  hideMsg('admin-turnos-message');

  try {
    const { ok, data } = await apiFetch(`/turnos/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ estado: 'Enviado' }),
    });

    if (ok) {
      showMsg('admin-turnos-message', 'Turno confirmado correctamente', 'success');
      loadAdminTurnos();
    } else {
      showMsg('admin-turnos-message', data.message || 'Error al confirmar el turno', 'error');
    }
  } catch {
    showMsg('admin-turnos-message', 'No se pudo conectar con el servidor', 'error');
  }
}

function adminEditarTurno(id) {
  const t = allTurnos.find(x => x._id === id);
  if (!t) return;
  editingTurnoId = id;

  const sel = $('edit-turno-profesional');
  sel.innerHTML = '<option value="">Seleccioná un profesional</option>';
  allProfesionales.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p._id;
    opt.textContent = `${p.nombre} ${p.apellido} — ${p.especialidad}`;
    sel.appendChild(opt);
  });

  const profId = t.profesional?._id || t.profesional || '';
  $('edit-turno-profesional').value = profId;
  $('edit-turno-fecha').value = toDatetimeLocal(t.fecha);
  $('edit-turno-estado').value = t.estado || 'Pendiente';

  clearErrors($('edit-turno-form'));
  hideMsg('edit-turno-message');
  $('edit-turno-container').classList.remove('hidden');
  $('edit-turno-container').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function handleEditTurno(e) {
  e.preventDefault();
  clearErrors($('edit-turno-form'));
  hideMsg('edit-turno-message');

  const profesional = $('edit-turno-profesional').value;
  const fecha       = $('edit-turno-fecha').value;
  const estado      = $('edit-turno-estado').value;

  let valid = true;
  if (!profesional) { fieldError('edit-turno-profesional', 'edit-turno-profesional-error', 'Seleccioná un profesional'); valid = false; }
  if (!fecha)       { fieldError('edit-turno-fecha', 'edit-turno-fecha-error', 'Seleccioná fecha y hora'); valid = false; }
  if (!valid) return;

  const btn = $('edit-turno-submit');
  setLoading(btn, true);

  try {
    const { ok, data } = await apiFetch(`/turnos/${editingTurnoId}`, {
      method: 'PUT',
      body: JSON.stringify({ fecha, profesional, estado }),
    });

    if (ok) {
      showMsg('edit-turno-message', 'Turno actualizado correctamente', 'success');
      setTimeout(() => {
        $('edit-turno-container').classList.add('hidden');
        hideMsg('edit-turno-message');
        loadAdminTurnos();
      }, 1200);
    } else {
      showMsg('edit-turno-message', data.message || 'Error al actualizar el turno', 'error');
    }
  } catch {
    showMsg('edit-turno-message', 'No se pudo conectar con el servidor', 'error');
  } finally {
    setLoading(btn, false);
  }
}

// ─── Admin: Profesionales ────────────────────────────────
async function loadProfesionales() {
  $('profesionales-loading').classList.remove('hidden');
  $('profesionales-table').classList.add('hidden');
  $('profesionales-empty').classList.add('hidden');
  hideMsg('profesionales-message');

  try {
    const { ok, data } = await apiFetch('/profesionales');
    $('profesionales-loading').classList.add('hidden');

    if (!ok) { showMsg('profesionales-message', data.message || 'Error al cargar profesionales', 'error'); return; }

    const lista = Array.isArray(data) ? data : [];
    allProfesionales = lista;

    if (lista.length === 0) { $('profesionales-empty').classList.remove('hidden'); return; }

    $('profesionales-body').innerHTML = lista.map(p => `
      <tr>
        <td>${p.nombre}</td>
        <td>${p.apellido}</td>
        <td>${p.especialidad}</td>
        <td class="actions-cell">
          <button class="btn btn-outline btn-sm" onclick="adminEditarProfesional('${p._id}')">Editar</button>
          <button class="btn btn-danger btn-sm" onclick="eliminarProfesional('${p._id}')">Eliminar</button>
        </td>
      </tr>
    `).join('');

    $('profesionales-table').classList.remove('hidden');
  } catch {
    $('profesionales-loading').classList.add('hidden');
    showMsg('profesionales-message', 'No se pudo conectar con el servidor', 'error');
  }
}

async function handleNewProfesional(e) {
  e.preventDefault();
  clearErrors($('new-prof-form'));
  hideMsg('new-prof-message');

  const nombre       = $('prof-nombre').value.trim();
  const apellido     = $('prof-apellido').value.trim();
  const especialidad = $('prof-especialidad').value;

  let valid = true;
  if (!nombre)       { fieldError('prof-nombre',       'prof-nombre-error',       'El nombre es requerido');          valid = false; }
  if (!apellido)     { fieldError('prof-apellido',     'prof-apellido-error',     'El apellido es requerido');        valid = false; }
  if (!especialidad) { fieldError('prof-especialidad', 'prof-especialidad-error', 'Seleccioná una especialidad');     valid = false; }
  if (!valid) return;

  const btn = $('new-prof-submit');
  setLoading(btn, true);

  try {
    const { ok, data } = await apiFetch('/profesionales/register', {
      method: 'POST',
      body: JSON.stringify({ nombre, apellido, especialidad }),
    });

    if (ok) {
      showMsg('new-prof-message', 'Profesional agregado correctamente', 'success');
      $('new-prof-form').reset();
      setTimeout(() => {
        $('new-prof-form-container').classList.add('hidden');
        hideMsg('new-prof-message');
        loadProfesionales();
      }, 1500);
    } else {
      showMsg('new-prof-message', data.message || 'Error al agregar profesional', 'error');
    }
  } catch {
    showMsg('new-prof-message', 'No se pudo conectar con el servidor', 'error');
  } finally {
    setLoading(btn, false);
  }
}

async function eliminarProfesional(id) {
  if (!confirm('¿Eliminar este profesional?')) return;
  hideMsg('profesionales-message');

  try {
    const { ok, data } = await apiFetch(`/profesionales/${id}`, { method: 'DELETE' });

    if (ok) {
      showMsg('profesionales-message', 'Profesional eliminado', 'success');
      loadProfesionales();
    } else {
      showMsg('profesionales-message', data.message || 'Error al eliminar profesional', 'error');
    }
  } catch {
    showMsg('profesionales-message', 'No se pudo conectar con el servidor', 'error');
  }
}

function adminEditarProfesional(id) {
  const p = allProfesionales.find(x => x._id === id);
  if (!p) return;
  editingProfId = id;

  $('edit-prof-nombre').value       = p.nombre       || '';
  $('edit-prof-apellido').value     = p.apellido     || '';
  $('edit-prof-especialidad').value = p.especialidad || '';

  clearErrors($('edit-prof-form'));
  hideMsg('edit-prof-message');
  $('edit-prof-container').classList.remove('hidden');
  $('edit-prof-container').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function handleEditProfesional(e) {
  e.preventDefault();
  clearErrors($('edit-prof-form'));
  hideMsg('edit-prof-message');

  const nombre       = $('edit-prof-nombre').value.trim();
  const apellido     = $('edit-prof-apellido').value.trim();
  const especialidad = $('edit-prof-especialidad').value;

  let valid = true;
  if (!nombre)       { fieldError('edit-prof-nombre',       'edit-prof-nombre-error',       'El nombre es requerido');      valid = false; }
  if (!apellido)     { fieldError('edit-prof-apellido',     'edit-prof-apellido-error',     'El apellido es requerido');    valid = false; }
  if (!especialidad) { fieldError('edit-prof-especialidad', 'edit-prof-especialidad-error', 'Seleccioná una especialidad'); valid = false; }
  if (!valid) return;

  const btn = $('edit-prof-submit');
  setLoading(btn, true);

  try {
    const { ok, data } = await apiFetch(`/profesionales/${editingProfId}`, {
      method: 'PUT',
      body: JSON.stringify({ nombre, apellido, especialidad }),
    });

    if (ok) {
      showMsg('edit-prof-message', 'Profesional actualizado correctamente', 'success');
      setTimeout(() => {
        $('edit-prof-container').classList.add('hidden');
        hideMsg('edit-prof-message');
        loadProfesionales();
      }, 1200);
    } else {
      showMsg('edit-prof-message', data.message || 'Error al actualizar profesional', 'error');
    }
  } catch {
    showMsg('edit-prof-message', 'No se pudo conectar con el servidor', 'error');
  } finally {
    setLoading(btn, false);
  }
}

// ─── Admin: Usuarios ─────────────────────────────────────
async function loadUsuarios() {
  $('usuarios-loading').classList.remove('hidden');
  $('usuarios-table').classList.add('hidden');
  $('usuarios-empty').classList.add('hidden');
  hideMsg('usuarios-message');

  try {
    const { ok, data } = await apiFetch('/usuarios');
    $('usuarios-loading').classList.add('hidden');

    if (!ok) { showMsg('usuarios-message', data.message || 'Error al cargar usuarios', 'error'); return; }

    const lista = Array.isArray(data) ? data : (Array.isArray(data.data) ? data.data : []);
    allUsuarios = lista;

    if (lista.length === 0) { $('usuarios-empty').classList.remove('hidden'); return; }

    $('usuarios-body').innerHTML = lista.map(u => `
      <tr>
        <td>${u.nombre || '-'}</td>
        <td>${u.apellido || '-'}</td>
        <td>${u.email || '-'}</td>
        <td><span class="badge ${u.rol === 'admin' ? 'badge-admin' : 'badge-client'}">${u.rol}</span></td>
        <td class="actions-cell">
          <button class="btn btn-outline btn-sm" onclick="adminEditarUsuario('${u._id}')">Editar</button>
          <button class="btn btn-danger btn-sm" onclick="eliminarUsuario('${u._id}')">Eliminar</button>
        </td>
      </tr>
    `).join('');

    $('usuarios-table').classList.remove('hidden');
  } catch {
    $('usuarios-loading').classList.add('hidden');
    showMsg('usuarios-message', 'No se pudo conectar con el servidor', 'error');
  }
}

async function eliminarUsuario(id) {
  if (!confirm('¿Eliminar este usuario?')) return;
  hideMsg('usuarios-message');

  try {
    const { ok, data } = await apiFetch(`/usuarios/${id}`, { method: 'DELETE' });

    if (ok) {
      showMsg('usuarios-message', 'Usuario eliminado', 'success');
      loadUsuarios();
    } else {
      showMsg('usuarios-message', data.message || 'Error al eliminar usuario', 'error');
    }
  } catch {
    showMsg('usuarios-message', 'No se pudo conectar con el servidor', 'error');
  }
}

function adminEditarUsuario(id) {
  const u = allUsuarios.find(x => x._id === id);
  if (!u) return;
  editingUserId = id;

  $('edit-user-nombre').value   = u.nombre   || '';
  $('edit-user-apellido').value = u.apellido || '';
  $('edit-user-email').value    = u.email    || '';
  $('edit-user-rol').value      = u.rol      || 'cliente';

  clearErrors($('edit-user-form'));
  hideMsg('edit-user-message');
  $('edit-user-container').classList.remove('hidden');
  $('edit-user-container').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function handleEditUsuario(e) {
  e.preventDefault();
  clearErrors($('edit-user-form'));
  hideMsg('edit-user-message');

  const nombre   = $('edit-user-nombre').value.trim();
  const apellido = $('edit-user-apellido').value.trim();
  const email    = $('edit-user-email').value.trim();
  const rol      = $('edit-user-rol').value;

  let valid = true;
  if (!nombre)   { fieldError('edit-user-nombre',   'edit-user-nombre-error',   'El nombre es requerido');   valid = false; }
  if (!apellido) { fieldError('edit-user-apellido', 'edit-user-apellido-error', 'El apellido es requerido'); valid = false; }
  if (!email)    { fieldError('edit-user-email',    'edit-user-email-error',    'El email es requerido');    valid = false; }
  if (!valid) return;

  const btn = $('edit-user-submit');
  setLoading(btn, true);

  try {
    const { ok, data } = await apiFetch(`/usuarios/${editingUserId}`, {
      method: 'PUT',
      body: JSON.stringify({ nombre, apellido, email, rol }),
    });

    if (ok) {
      showMsg('edit-user-message', 'Usuario actualizado correctamente', 'success');
      setTimeout(() => {
        $('edit-user-container').classList.add('hidden');
        hideMsg('edit-user-message');
        loadUsuarios();
      }, 1200);
    } else {
      showMsg('edit-user-message', data.message || 'Error al actualizar usuario', 'error');
    }
  } catch {
    showMsg('edit-user-message', 'No se pudo conectar con el servidor', 'error');
  } finally {
    setLoading(btn, false);
  }
}

// ─── Tabs ────────────────────────────────────────────────
function handleTabClick(e) {
  const btn = e.target.closest('.tab-btn');
  if (!btn) return;

  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');

  document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
  $(btn.dataset.tab).classList.remove('hidden');
}

// ─── Init ────────────────────────────────────────────────
function init() {
  // Auth events
  $('login-form').addEventListener('submit', handleLogin);
  $('register-form').addEventListener('submit', handleRegister);
  $('go-register').addEventListener('click', e => { e.preventDefault(); showRegisterView(); });
  $('go-login').addEventListener('click',    e => { e.preventDefault(); showLoginView();   });
  $('logout-btn').addEventListener('click', handleLogout);

  // New turno form toggle
  $('new-turno-btn').addEventListener('click', () => {
    $('new-turno-form-container').classList.toggle('hidden');
  });
  $('cancel-new-turno-btn').addEventListener('click', () => {
    $('new-turno-form-container').classList.add('hidden');
    $('new-turno-form').reset();
    clearErrors($('new-turno-form'));
    hideMsg('new-turno-message');
  });
  $('new-turno-form').addEventListener('submit', handleNewTurno);

  // New profesional form toggle
  $('new-prof-btn').addEventListener('click', () => {
    $('new-prof-form-container').classList.toggle('hidden');
  });
  $('cancel-new-prof-btn').addEventListener('click', () => {
    $('new-prof-form-container').classList.add('hidden');
    $('new-prof-form').reset();
    clearErrors($('new-prof-form'));
    hideMsg('new-prof-message');
  });
  $('new-prof-form').addEventListener('submit', handleNewProfesional);

  // Edit turno
  $('cancel-edit-turno-btn').addEventListener('click', () => {
    $('edit-turno-container').classList.add('hidden');
    clearErrors($('edit-turno-form'));
    hideMsg('edit-turno-message');
  });
  $('edit-turno-form').addEventListener('submit', handleEditTurno);

  // Edit profesional
  $('cancel-edit-prof-btn').addEventListener('click', () => {
    $('edit-prof-container').classList.add('hidden');
    clearErrors($('edit-prof-form'));
    hideMsg('edit-prof-message');
  });
  $('edit-prof-form').addEventListener('submit', handleEditProfesional);

  // Edit usuario
  $('cancel-edit-user-btn').addEventListener('click', () => {
    $('edit-user-container').classList.add('hidden');
    clearErrors($('edit-user-form'));
    hideMsg('edit-user-message');
  });
  $('edit-user-form').addEventListener('submit', handleEditUsuario);

  // Admin tabs
  document.querySelector('.tabs').addEventListener('click', handleTabClick);

  // Estado filter
  $('filter-estado').addEventListener('change', e => {
    const val      = e.target.value;
    const filtered = val ? allTurnos.filter(t => t.estado === val) : allTurnos;
    renderAdminTurnos(filtered);
  });

  // Initial render
  if (currentUser) {
    showDashboard();
  } else {
    showAuth();
  }
}

document.addEventListener('DOMContentLoaded', init);
