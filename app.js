// State
let currentUser = null;
let currentIncidencia = null;
let editingIncidenciaId = null;

const API_URL = 'http://localhost:5000/api';

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
    checkLoginStatus();
});

// Check if user is logged in
function checkLoginStatus() {
    const user = localStorage.getItem('currentUser');
    if (user) {
        currentUser = JSON.parse(user);
        showAppSection();
        loadIncidencias();
    }
}

// Initialize all event listeners
function initializeEventListeners() {
    // Auth forms
    document.getElementById('formLogin').addEventListener('submit', handleLogin);
    document.getElementById('formRegister').addEventListener('submit', handleRegister);
    
    // App buttons
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    document.getElementById('btnNewIncidencia').addEventListener('click', openNewIncidenciaModal);
    
    // Modal controls
    document.getElementById('closeIncidenciaModal').addEventListener('click', closeIncidenciaModal);
    document.getElementById('cancelIncidenciaBtn').addEventListener('click', closeIncidenciaModal);
    document.getElementById('incidenciaForm').addEventListener('submit', handleSaveIncidencia);
    
    document.getElementById('closeDetailModal').addEventListener('click', closeDetailModal);
    document.getElementById('closeDetailBtn').addEventListener('click', closeDetailModal);
    document.getElementById('editDetailBtn').addEventListener('click', editDetailIncidencia);
    document.getElementById('deleteDetailBtn').addEventListener('click', deleteDetailIncidencia);
}

// ============= AUTH FUNCTIONS =============
function toggleAuth() {
    document.getElementById('loginForm').classList.toggle('active');
    document.getElementById('registerForm').classList.toggle('active');
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const contrasena = document.getElementById('loginPassword').value;

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, contrasena })
        });

        const data = await response.json();
        if (response.ok) {
            currentUser = data;
            localStorage.setItem('currentUser', JSON.stringify(data));
            showAppSection();
            loadIncidencias();
            showNotification('¡Bienvenido!', 'success');
        } else {
            showNotification(data.error || 'Error al iniciar sesión', 'error');
        }
    } catch (error) {
        showNotification('Error de conexión', 'error');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const nombre = document.getElementById('registerNombre').value;
    const email = document.getElementById('registerEmail').value;
    const contrasena = document.getElementById('registerPassword').value;

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombre, email, contrasena })
        });

        const data = await response.json();
        if (response.ok) {
            showNotification('¡Cuenta creada! Ahora inicia sesión', 'success');
            toggleAuth();
            document.getElementById('formRegister').reset();
        } else {
            showNotification(data.error || 'Error al registrar', 'error');
        }
    } catch (error) {
        showNotification('Error de conexión', 'error');
    }
}

function handleLogout() {
    localStorage.removeItem('currentUser');
    currentUser = null;
    document.getElementById('authSection').style.display = 'flex';
    document.getElementById('appSection').style.display = 'none';
    document.getElementById('formLogin').classList.add('active');
    document.getElementById('registerForm').classList.remove('active');
    showNotification('Sesión cerrada', 'success');
}

// ============= APP DISPLAY =============
function showAppSection() {
    document.getElementById('authSection').style.display = 'none';
    document.getElementById('appSection').style.display = 'block';
    document.getElementById('userName').textContent = currentUser.nombre;
}

// ============= INCIDENCIAS CRUD =============
async function loadIncidencias() {
    try {
        const response = await fetch(`${API_URL}/incidencias/${currentUser.id}`);
        const incidencias = await response.json();
        
        const tableBody = document.getElementById('tableBody');
        tableBody.innerHTML = '';

        incidencias.forEach(incidencia => {
            const row = document.createElement('tr');
            const estadoClass = `estado-${incidencia.estado.toLowerCase().replace(' ', '-')}`;
            
            row.innerHTML = `
                <td>${incidencia.id}</td>
                <td>${incidencia.tipo}</td>
                <td>${incidencia.area}</td>
                <td>${incidencia.fecha}</td>
                <td><span class="estado-badge ${estadoClass}">${incidencia.estado}</span></td>
                <td>
                    <button class="btn-action" onclick="openDetailModal(${incidencia.id})">👁️ Ver</button>
                </td>
            `;
            tableBody.appendChild(row);
        });
    } catch (error) {
        showNotification('Error al cargar incidencias', 'error');
    }
}

// ============= MODALS =============
function openNewIncidenciaModal() {
    document.getElementById('modalTitle').textContent = 'Nueva Incidencia';
    document.getElementById('incidenciaForm').reset();
    document.getElementById('incidenciaForm').dataset.mode = 'new';
    setTodayDate();
    document.getElementById('incidenciaModal').classList.add('active');
}

function closeIncidenciaModal() {
    document.getElementById('incidenciaModal').classList.remove('active');
    document.getElementById('incidenciaForm').reset();
    document.getElementById('incidenciaForm').dataset.mode = 'new';
    currentIncidencia = null;
    editingIncidenciaId = null;
}

function setTodayDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('fecha').value = today;
}

// Handle form submission
async function handleSaveIncidencia(e) {
    e.preventDefault();

    const tipo = document.getElementById('tipo').value;
    const area = document.getElementById('area').value;
    const fecha = document.getElementById('fecha').value;
    const descripcion = document.getElementById('descripcion').value;
    const estado = document.getElementById('estado').value;
    const mode = document.getElementById('incidenciaForm').dataset.mode || 'new';

    // Validate all fields
    if (!tipo || !area || !fecha || !descripcion || !estado) {
        showNotification('Todos los campos son requeridos', 'error');
        return;
    }

    // Convert date format YYYY-MM-DD to DD/MM/YYYY
    const [year, month, day] = fecha.split('-');
    const fechaFormato = `${day}/${month}/${year}`;

    let url;
    let method;

    if (mode === 'new') {
        url = `${API_URL}/incidencias/${currentUser.id}`;
        method = 'POST';
    } else {
        // Mode es 'edit'
        if (!editingIncidenciaId) {
            showNotification('Error: No se pudo obtener la incidencia a editar', 'error');
            console.error('editingIncidenciaId:', editingIncidenciaId);
            return;
        }
        url = `${API_URL}/incidencias/${currentUser.id}/${editingIncidenciaId}`;
        method = 'PUT';
    }

    console.log('Enviando:', { modo: mode, url, method, data: { tipo, area, fecha: fechaFormato, descripcion, estado } });

    try {
        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tipo, area, fecha: fechaFormato, descripcion, estado })
        });

        const data = await response.json();
        console.log('Respuesta:', { status: response.status, data });

        if (response.ok) {
            showNotification('Incidencia guardada exitosamente', 'success');
            closeIncidenciaModal();
            editingIncidenciaId = null;
            currentIncidencia = null;
            loadIncidencias();
        } else {
            showNotification(data.error || 'Error al guardar', 'error');
            console.error('Error response:', data);
        }
    } catch (error) {
        showNotification('Error de conexión: ' + error.message, 'error');
        console.error('Error:', error);
    }
}

async function openDetailModal(id) {
    console.log('Abriendo detalle para ID:', id, 'Usuario:', currentUser.id);
    try {
        const response = await fetch(`${API_URL}/incidencias/${currentUser.id}/${id}`);
        console.log('Respuesta del detalle:', response.status);
        const incidencia = await response.json();
        console.log('Incidencia cargada:', incidencia);
        
        currentIncidencia = incidencia;
        
        document.getElementById('detailTipo').textContent = incidencia.tipo;
        document.getElementById('detailArea').textContent = incidencia.area;
        document.getElementById('detailFecha').textContent = incidencia.fecha;
        document.getElementById('detailDescripcion').textContent = incidencia.descripcion;
        document.getElementById('detailEstado').textContent = incidencia.estado;
        
        document.getElementById('detailModal').classList.add('active');
        console.log('Modal de detalle abierto');
    } catch (error) {
        console.error('Error al cargar detalle:', error);
        showNotification('Error al cargar detalle', 'error');
    }
}

function closeDetailModal() {
    document.getElementById('detailModal').classList.remove('active');
    currentIncidencia = null;
}

function editDetailIncidencia() {
    if (!currentIncidencia) return;

    editingIncidenciaId = currentIncidencia.id;
    
    document.getElementById('modalTitle').textContent = 'Editar Incidencia';
    document.getElementById('tipo').value = currentIncidencia.tipo;
    document.getElementById('area').value = currentIncidencia.area;
    document.getElementById('descripcion').value = currentIncidencia.descripcion;
    document.getElementById('estado').value = currentIncidencia.estado;
    
    // Convert date format from DD/MM/YYYY to YYYY-MM-DD
    const [day, month, year] = currentIncidencia.fecha.split('/');
    document.getElementById('fecha').value = `${year}-${month}-${day}`;
    
    document.getElementById('incidenciaForm').dataset.mode = 'edit';
    closeDetailModal();
    document.getElementById('incidenciaModal').classList.add('active');
}

async function deleteDetailIncidencia() {
    if (!currentIncidencia || !confirm('¿Eliminar esta incidencia?')) return;

    try {
        const response = await fetch(`${API_URL}/incidencias/${currentUser.id}/${currentIncidencia.id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            showNotification('Incidencia eliminada', 'success');
            closeDetailModal();
            loadIncidencias();
        } else {
            showNotification('Error al eliminar', 'error');
        }
    } catch (error) {
        showNotification('Error de conexión', 'error');
    }
}

// ============= NOTIFICATIONS =============
function showNotification(message, type = 'info') {
    const toast = document.getElementById('notificationToast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}
