// ============================================================
//  MI CARRERA - app.js
//  Seguimiento academico personal (PWA)
// ============================================================

// STORAGE KEY
const STORAGE_KEY = 'mi_carrera_academica_v1';

// Escapa HTML para prevenir inyeccion de codigo
function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/[&<>"']/g, function (m) {
        return {
            '&': '&amp;', '<': '&lt;', '>': '&gt;',
            '"': '&quot;', "'": '&#39;'
        }[m];
    });
}

// Genera un id unico
function generarId() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

// DATOS INICIALES
// La app arranca vacia: tu agregas tus materias con el boton "Agregar".
// Si quieres precargar materias, agrega objetos a este arreglo con el formato:
// { semestre: 1, codigo: "000", nombre: "NOMBRE", creditos: 3, estado: "Pendiente", nota: 0 }
const materiasIniciales = [];

// Asegura que toda materia tenga id y campos validos
function normalizarMaterias(arr) {
    if (!Array.isArray(arr)) return [];
    return arr.map(function (m, idx) {
        return {
            id: m.id || (generarId() + '-' + idx),
            semestre: parseInt(m.semestre, 10) || 1,
            codigo: typeof m.codigo === 'string' ? m.codigo : '',
            nombre: typeof m.nombre === 'string' ? m.nombre : 'Sin nombre',
            creditos: parseInt(m.creditos, 10) || 0,
            estado: typeof m.estado === 'string' ? m.estado : 'Pendiente',
            nota: parseFloat(m.nota) || 0
        };
    });
}

// ESTADO GLOBAL
let materias = [];
let filtroActual = 'todos';
let ordenActual = 'semestre';
let tipoGrafico = 'doughnut';
let charts = {};
let materiaEditando = null;

// INICIALIZACION
document.addEventListener('DOMContentLoaded', function () {
    cargarDatos();
    inicializarUI();
    configurarImportacion();
    registrarServiceWorker();
    setTimeout(function () {
        if (materias.length === 0) {
            mostrarToast('Bienvenido', 'Toca "Agregar" para crear tu primera materia', 'info');
        } else {
            mostrarToast('Sistema cargado', materias.length + ' materias', 'success');
        }
    }, 500);
});

// ---- PWA: registrar el service worker ----
function registrarServiceWorker() {
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js').catch(function () {
            // Si falla (por abrir el archivo localmente) la app sigue funcionando online
        });
    }
}

// ============================================================
//  GESTION DE DATOS
// ============================================================
function cargarDatos() {
    const datosGuardados = localStorage.getItem(STORAGE_KEY);
    if (datosGuardados) {
        try {
            materias = normalizarMaterias(JSON.parse(datosGuardados));
        } catch (e) {
            materias = normalizarMaterias(materiasIniciales);
        }
    } else {
        materias = normalizarMaterias(materiasIniciales);
        guardarEnStorage();
    }
}

function guardarEnStorage() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(materias));
        return true;
    } catch (e) {
        mostrarToast('Error', 'No se pudo guardar', 'error');
        return false;
    }
}

// ============================================================
//  CALCULOS Y KPIs
// ============================================================
function calcularKPIs() {
    let aprobados = 0, cursando = 0, pendientes = 0;
    let sumaNotas = 0, conteoNotas = 0;

    materias.forEach(function (m) {
        const e = m.estado.toLowerCase();
        const esAprobada = e.includes('cursado') || e.includes('homologada');

        if (esAprobada) {
            aprobados += m.creditos;
        } else if (e.includes('cursando')) {
            cursando += m.creditos;
        } else if (e.includes('pendiente')) {
            pendientes += m.creditos;
        }

        // FIX: el promedio cuenta cualquier materia que tenga nota valida,
        // sin importar el estado (antes una "Cursando" con nota se ignoraba).
        if (m.nota > 0) {
            sumaNotas += m.nota;
            conteoNotas++;
        }
    });

    const promedio = conteoNotas > 0 ? (sumaNotas / conteoNotas).toFixed(2) : '0.00';
    const total = aprobados + cursando + pendientes;
    const porcentaje = total > 0 ? Math.round((aprobados / total) * 100) : 0;

    return { aprobados: aprobados, cursando: cursando, pendientes: pendientes,
             promedio: promedio, porcentaje: porcentaje, total: total, conteoNotas: conteoNotas };
}

// ============================================================
//  UI
// ============================================================
function inicializarUI() {
    renderizarFiltros();
    renderizarKPIs();
    actualizarHeroStats();
    actualizarProgressCircle();
    renderizarMaterias();
    inicializarGraficos();
    actualizarIndicadorGrafico();
}

function actualizarHeroStats() {
    const kpis = calcularKPIs();
    animarContador('hero-materias', materias.length);
    animarContador('hero-creditos', kpis.total);
    document.getElementById('hero-promedio').textContent = kpis.promedio;
    document.getElementById('hero-progreso').textContent = kpis.porcentaje + '%';
}

function animarContador(id, valor) {
    const el = document.getElementById(id);
    if (!el) return;
    if (valor <= 0) { el.textContent = '0'; return; }
    let cont = 0;
    const inc = valor / 30;
    const int = setInterval(function () {
        cont += inc;
        if (cont >= valor) {
            el.textContent = valor;
            clearInterval(int);
        } else {
            el.textContent = Math.round(cont);
        }
    }, 20);
}

// ---- FILTROS ----
function renderizarFiltros() {
    const container = document.getElementById('filters-grid');
    const filtros = [
        { id: 'todos', icon: '👁️', label: 'Todos', gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: '#667eea' },
        { id: 'cursando', icon: '📖', label: 'Cursando', gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', color: '#f5576c' },
        { id: 'pendiente', icon: '⏳', label: 'Pendientes', gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', color: '#fa709a' },
        { id: 'cursado', icon: '✅', label: 'Cursados', gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', color: '#4facfe' },
        { id: 'homologada', icon: '🎓', label: 'Homologadas', gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', color: '#43e97b' }
    ];

    container.innerHTML = filtros.map(function (f) {
        const count = materias.filter(function (m) {
            return f.id === 'todos' || m.estado.toLowerCase().includes(f.id);
        }).length;
        return '' +
            '<div class="filter-card ' + (f.id === filtroActual ? 'active' : '') + '" ' +
            'style="--filter-gradient: ' + f.gradient + '; --filter-color: ' + f.color + '; position: relative;" ' +
            'onclick="aplicarFiltro(\'' + f.id + '\')">' +
            '<span class="filter-icon">' + f.icon + '</span>' +
            '<div class="filter-label">' + escapeHtml(f.label) + '</div>' +
            '<div class="filter-count">' + count + '</div>' +
            '</div>';
    }).join('');
}

function aplicarFiltro(filtro) {
    filtroActual = filtro;
    renderizarFiltros();
    renderizarMaterias();
}

// ---- KPIs ----
function renderizarKPIs() {
    const kpis = calcularKPIs();
    const container = document.getElementById('kpi-grid');

    const cards = [
        { icon: '✅', label: 'Aprobados', value: kpis.aprobados, gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', color: '#4facfe' },
        { icon: '📖', label: 'Cursando', value: kpis.cursando, gradient: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', color: '#fa709a' },
        { icon: '⏳', label: 'Pendientes', value: kpis.pendientes, gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', color: '#f5576c' },
        { icon: '📊', label: 'Promedio', value: kpis.promedio, gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: '#667eea' },
        { icon: '🎯', label: 'Progreso', value: kpis.porcentaje + '%', gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', color: '#43e97b' }
    ];

    container.innerHTML = cards.map(function (card) {
        return '' +
            '<div class="kpi-card" style="--kpi-gradient: ' + card.gradient + '; --kpi-color: ' + card.color + ';">' +
            '<div class="kpi-icon">' + card.icon + '</div>' +
            '<div class="kpi-value">' + escapeHtml(card.value) + '</div>' +
            '<div class="kpi-label">' + escapeHtml(card.label) + '</div>' +
            '</div>';
    }).join('');
}

// ---- PROGRESS CIRCLE ----
function actualizarProgressCircle() {
    const kpis = calcularKPIs();
    const circle = document.getElementById('progress-circle-fill');
    const radius = 140;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (kpis.porcentaje / 100) * circumference;

    circle.style.strokeDasharray = circumference;
    circle.style.strokeDashoffset = circumference;

    setTimeout(function () { circle.style.strokeDashoffset = offset; }, 500);

    document.getElementById('progress-percentage').textContent = kpis.porcentaje + '%';
    document.getElementById('prog-aprobados').textContent = kpis.aprobados;
    document.getElementById('prog-cursando').textContent = kpis.cursando;
    document.getElementById('prog-pendientes').textContent = kpis.pendientes;
}

// ============================================================
//  GRAFICOS
// ============================================================
function inicializarGraficos() {
    crearGraficoDistribucion();
    crearGraficoTendencia();
}

function crearGraficoDistribucion() {
    const ctx = document.getElementById('chart-distribucion');
    const kpis = calcularKPIs();
    if (charts.distribucion) charts.distribucion.destroy();

    charts.distribucion = new Chart(ctx, {
        type: tipoGrafico,
        data: {
            labels: ['Aprobados', 'Cursando', 'Pendientes'],
            datasets: [{
                data: [kpis.aprobados, kpis.cursando, kpis.pendientes],
                backgroundColor: ['rgba(79, 172, 254, 0.8)', 'rgba(247, 112, 154, 0.8)', 'rgba(239, 68, 68, 0.8)'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#f3f4f6', padding: 15, font: { size: 11, weight: 600 } }
                }
            }
        }
    });
}

function cambiarGrafico() {
    tipoGrafico = tipoGrafico === 'doughnut' ? 'bar' : 'doughnut';
    crearGraficoDistribucion();
    actualizarIndicadorGrafico();
}

function actualizarIndicadorGrafico() {
    const btn = document.querySelector('.chart-card .chart-btn');
    if (btn) {
        btn.innerHTML = tipoGrafico === 'doughnut' ? '🍩' : '📊';
        btn.title = 'Cambiar a ' + (tipoGrafico === 'doughnut' ? 'barras' : 'anillo');
    }
}

function crearGraficoTendencia() {
    const ctx = document.getElementById('chart-tendencia');
    const datosSemestre = calcularPromediosPorSemestre();
    if (charts.tendencia) charts.tendencia.destroy();

    charts.tendencia = new Chart(ctx, {
        type: 'line',
        data: {
            labels: datosSemestre.labels,
            datasets: [{
                label: 'Promedio',
                data: datosSemestre.data,
                borderColor: '#667eea',
                backgroundColor: 'rgba(102, 126, 234, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 5,
                pointBackgroundColor: '#667eea',
                pointBorderColor: '#fff',
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: true, max: 5,
                     ticks: { color: '#f3f4f6', font: { size: 11 } },
                     grid: { color: 'rgba(255,255,255,0.05)' } },
                x: { ticks: { color: '#f3f4f6', font: { size: 11 } },
                     grid: { display: false } }
            }
        }
    });
}

function calcularPromediosPorSemestre() {
    const map = new Map();
    materias.forEach(function (m) {
        const e = m.estado.toLowerCase();
        if (m.nota > 0 && (e.includes('cursado') || e.includes('homologada'))) {
            if (!map.has(m.semestre)) map.set(m.semestre, { suma: 0, count: 0 });
            const data = map.get(m.semestre);
            data.suma += m.nota;
            data.count++;
        }
    });
    const sems = Array.from(map.keys()).sort(function (a, b) { return a - b; });
    const proms = sems.map(function (s) {
        const data = map.get(s);
        return parseFloat((data.suma / data.count).toFixed(2));
    });
    return { labels: sems.map(function (s) { return 'Sem ' + s; }), data: proms };
}

// ============================================================
//  RENDER DE MATERIAS
// ============================================================
function claseNota(nota) {
    if (nota >= 4.5) return 'nota-excelente';
    if (nota >= 4.0) return 'nota-buena';
    if (nota >= 3.5) return 'nota-regular';
    if (nota > 0) return 'nota-baja';
    return '';
}

function renderizarMaterias() {
    const searchTerm = document.getElementById('search-input').value.toLowerCase();

    let materiasFiltradas = materias.filter(function (m) {
        const coincideEstado = filtroActual === 'todos' || m.estado.toLowerCase().includes(filtroActual);
        const coincideBusqueda = !searchTerm ||
            m.nombre.toLowerCase().includes(searchTerm) ||
            m.codigo.toLowerCase().includes(searchTerm);
        return coincideEstado && coincideBusqueda;
    });

    if (ordenActual === 'semestre') {
        materiasFiltradas.sort(function (a, b) { return a.semestre - b.semestre; });
    } else if (ordenActual === 'nota') {
        materiasFiltradas.sort(function (a, b) { return b.nota - a.nota; });
    }

    renderizarTabla(materiasFiltradas);
    renderizarCards(materiasFiltradas);

    document.getElementById('materias-count').textContent =
        materiasFiltradas.length + ' ' + (materiasFiltradas.length === 1 ? 'materia' : 'materias');
}

function renderizarTabla(lista) {
    const tbody = document.getElementById('materias-tbody');
    if (lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:2rem">Sin materias. Toca "Agregar" para crear una.</td></tr>';
        return;
    }
    tbody.innerHTML = lista.map(function (m) {
        const notaDisplay = m.nota > 0 ? m.nota.toFixed(1) : '-';
        return '' +
            '<tr onclick="abrirModalEdicion(\'' + m.id + '\')">' +
            '<td><strong>' + m.semestre + '</strong></td>' +
            '<td><small>' + escapeHtml(m.codigo || '-') + '</small></td>' +
            '<td><strong>' + escapeHtml(m.nombre) + '</strong></td>' +
            '<td>' + m.creditos + '</td>' +
            '<td><span class="badge badge-' + m.estado.toLowerCase() + '">' + escapeHtml(m.estado) + '</span></td>' +
            '<td><span class="nota-display ' + claseNota(m.nota) + '">' + notaDisplay + '</span></td>' +
            '</tr>';
    }).join('');
}

function renderizarCards(lista) {
    const container = document.getElementById('materias-cards');
    if (lista.length === 0) {
        container.innerHTML = '<div style="text-align:center;color:var(--text-muted);padding:2rem;grid-column:1/-1">Sin materias. Toca "Agregar" para crear una.</div>';
        return;
    }
    container.innerHTML = lista.map(function (m) {
        const notaDisplay = m.nota > 0 ? m.nota.toFixed(1) : '-';
        return '' +
            '<div class="materia-card" onclick="abrirModalEdicion(\'' + m.id + '\')">' +
            '<div class="materia-card-header">' +
            '<div class="materia-card-title">' + escapeHtml(m.nombre) + '</div>' +
            '<div class="materia-card-sem">Sem ' + m.semestre + '</div>' +
            '</div>' +
            '<div class="materia-card-info">' +
            '<span style="color:var(--text-muted);font-weight:500">Código:</span>' +
            '<span>' + escapeHtml(m.codigo || '-') + '</span>' +
            '<span style="color:var(--text-muted);font-weight:500">Créditos:</span>' +
            '<span>' + m.creditos + '</span>' +
            '</div>' +
            '<div class="materia-card-footer">' +
            '<span class="badge badge-' + m.estado.toLowerCase() + '">' + escapeHtml(m.estado) + '</span>' +
            '<span class="nota-display ' + claseNota(m.nota) + '">' + notaDisplay + '</span>' +
            '</div>' +
            '</div>';
    }).join('');
}

function buscarMaterias() {
    renderizarMaterias();
}

function ordenar(tipo, event) {
    ordenActual = tipo;
    document.querySelectorAll('.sort-btn').forEach(function (btn) {
        if (!btn.classList.contains('sort-btn-add')) btn.classList.remove('active');
    });
    if (event && event.target) event.target.classList.add('active');
    renderizarMaterias();
}

// Estados disponibles (reutilizable)
const ESTADOS = [
    { id: 'Pendiente', icon: '⏳', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.2)' },
    { id: 'Cursando',  icon: '📖', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.2)' },
    { id: 'Cursado',   icon: '✅', color: '#4facfe', bg: 'rgba(79, 172, 254, 0.2)' },
    { id: 'Homologada',icon: '🎓', color: '#10b981', bg: 'rgba(16, 185, 129, 0.2)' }
];

function htmlEstados(estadoActual) {
    return ESTADOS.map(function (e) {
        return '' +
            '<div class="estado-btn ' + (estadoActual === e.id ? 'active' : '') + '" ' +
            'style="--estado-color: ' + e.color + '; --estado-bg: ' + e.bg + ';" ' +
            'onclick="seleccionarEstado(event)">' +
            '<span class="estado-icon">' + e.icon + '</span>' +
            '<span>' + e.id + '</span>' +
            '</div>';
    }).join('');
}

function seleccionarEstado(event) {
    const cont = event.currentTarget.parentElement;
    cont.querySelectorAll('.estado-btn').forEach(function (b) { b.classList.remove('active'); });
    event.currentTarget.classList.add('active');
}

// ============================================================
//  MODAL DE EDICION
// ============================================================
function abrirModalEdicion(id) {
    const materia = materias.find(function (m) { return m.id === id; });
    if (!materia) return;
    materiaEditando = id;

    document.getElementById('modal-materia-nombre').textContent = materia.nombre;

    document.getElementById('modal-info').innerHTML = '' +
        '<div class="modal-info-row">' +
        '<span style="color:var(--text-muted);font-weight:500">Semestre:</span>' +
        '<input type="number" id="modal-semestre" value="' + materia.semestre + '" min="1" max="20" step="1" style="width:80px; background:rgba(255,255,255,0.1); border:1px solid var(--glass-border); border-radius:8px; padding:0.25rem; color:white;">' +
        '</div>' +
        '<div class="modal-info-row">' +
        '<span style="color:var(--text-muted);font-weight:500">Código:</span>' +
        '<span style="font-weight:700">' + escapeHtml(materia.codigo || '-') + '</span>' +
        '</div>' +
        '<div class="modal-info-row">' +
        '<span style="color:var(--text-muted);font-weight:500">Créditos:</span>' +
        '<input type="number" id="modal-creditos" value="' + materia.creditos + '" min="0" max="12" step="1" style="width:80px; background:rgba(255,255,255,0.1); border:1px solid var(--glass-border); border-radius:8px; padding:0.25rem; color:white;">' +
        '</div>';

    document.getElementById('estado-selector').innerHTML = htmlEstados(materia.estado);
    document.getElementById('nota-input').value = materia.nota > 0 ? materia.nota.toFixed(1) : '';

    document.getElementById('modal-overlay').classList.add('active');
    document.getElementById('modal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function cerrarModal() {
    document.getElementById('modal-overlay').classList.remove('active');
    document.getElementById('modal').classList.remove('active');
    document.body.style.overflow = '';
    materiaEditando = null;
}

function guardarCambios() {
    if (materiaEditando === null) return;

    const estadoBtn = document.querySelector('#estado-selector .estado-btn.active');
    if (!estadoBtn) {
        mostrarToast('Error', 'Selecciona un estado', 'error');
        return;
    }

    const nuevoEstado = estadoBtn.textContent.trim();
    const nuevaNota = parseFloat(document.getElementById('nota-input').value) || 0;
    const nuevosCreditos = parseInt(document.getElementById('modal-creditos').value, 10);
    const nuevoSemestre = parseInt(document.getElementById('modal-semestre').value, 10);

    if (nuevaNota < 0 || nuevaNota > 5) {
        mostrarToast('Error', 'La nota debe estar entre 0 y 5', 'error');
        return;
    }

    const i = materias.findIndex(function (m) { return m.id === materiaEditando; });
    if (i !== -1) {
        materias[i].estado = nuevoEstado;
        materias[i].nota = nuevaNota;
        if (!isNaN(nuevosCreditos) && nuevosCreditos >= 0) materias[i].creditos = nuevosCreditos;
        if (!isNaN(nuevoSemestre) && nuevoSemestre >= 1) materias[i].semestre = nuevoSemestre;
    }

    if (guardarEnStorage()) {
        inicializarUI();
        cerrarModal();
        mostrarToast('Guardado', 'Cambios aplicados', 'success');
    }
}

function eliminarMateria() {
    if (materiaEditando === null) return;
    const materia = materias.find(function (m) { return m.id === materiaEditando; });
    if (!materia) return;

    if (!confirm('¿Eliminar la materia "' + materia.nombre + '"? Esta acción no se puede deshacer.')) {
        return;
    }

    materias = materias.filter(function (m) { return m.id !== materiaEditando; });
    if (guardarEnStorage()) {
        inicializarUI();
        cerrarModal();
        mostrarToast('Eliminada', 'Materia borrada', 'success');
    }
}

// ============================================================
//  MODAL DE NUEVA MATERIA
// ============================================================
function abrirModalNueva() {
    document.getElementById('nueva-nombre').value = '';
    document.getElementById('nueva-codigo').value = '';
    document.getElementById('nueva-semestre').value = '';
    document.getElementById('nueva-creditos').value = '';
    document.getElementById('nueva-nota').value = '';
    document.getElementById('nueva-estado-selector').innerHTML = htmlEstados('Pendiente');

    document.getElementById('modal-nueva-overlay').classList.add('active');
    document.getElementById('modal-nueva').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function cerrarModalNueva() {
    document.getElementById('modal-nueva-overlay').classList.remove('active');
    document.getElementById('modal-nueva').classList.remove('active');
    document.body.style.overflow = '';
}

function crearMateria() {
    const nombre = document.getElementById('nueva-nombre').value.trim();
    const codigo = document.getElementById('nueva-codigo').value.trim();
    const semestre = parseInt(document.getElementById('nueva-semestre').value, 10);
    const creditos = parseInt(document.getElementById('nueva-creditos').value, 10);
    const nota = parseFloat(document.getElementById('nueva-nota').value) || 0;
    const estadoBtn = document.querySelector('#nueva-estado-selector .estado-btn.active');

    if (!nombre) { mostrarToast('Error', 'Escribe el nombre de la materia', 'error'); return; }
    if (isNaN(semestre) || semestre < 1) { mostrarToast('Error', 'Indica un semestre válido', 'error'); return; }
    if (isNaN(creditos) || creditos < 0) { mostrarToast('Error', 'Indica los créditos', 'error'); return; }
    if (nota < 0 || nota > 5) { mostrarToast('Error', 'La nota debe estar entre 0 y 5', 'error'); return; }
    if (!estadoBtn) { mostrarToast('Error', 'Selecciona un estado', 'error'); return; }

    materias.push({
        id: generarId(),
        semestre: semestre,
        codigo: codigo,
        nombre: nombre,
        creditos: creditos,
        estado: estadoBtn.textContent.trim(),
        nota: nota
    });

    if (guardarEnStorage()) {
        inicializarUI();
        cerrarModalNueva();
        mostrarToast('Creada', 'Materia agregada', 'success');
    }
}

// ============================================================
//  EXPORTAR / IMPORTAR
// ============================================================
function exportarDatos() {
    const dataStr = JSON.stringify(materias, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'mi-carrera-' + new Date().toISOString().split('T')[0] + '.json';
    link.click();
    URL.revokeObjectURL(url);
    mostrarToast('Exportado', 'Respaldo descargado', 'success');
}

function configurarImportacion() {
    const input = document.getElementById('import-file');
    input.addEventListener('change', function (e) {
        const archivo = e.target.files[0];
        if (!archivo) return;
        const lector = new FileReader();
        lector.onload = function (ev) {
            try {
                const datos = JSON.parse(ev.target.result);
                if (!Array.isArray(datos)) throw new Error('formato');
                const importadas = normalizarMaterias(datos);
                if (importadas.length === 0) {
                    mostrarToast('Aviso', 'El archivo no tiene materias', 'info');
                    return;
                }
                if (!confirm('Esto reemplazará tus ' + materias.length + ' materias actuales por ' + importadas.length + ' del archivo. ¿Continuar?')) {
                    return;
                }
                materias = importadas;
                if (guardarEnStorage()) {
                    inicializarUI();
                    mostrarToast('Importado', importadas.length + ' materias cargadas', 'success');
                }
            } catch (err) {
                mostrarToast('Error', 'Archivo JSON no válido', 'error');
            }
        };
        lector.readAsText(archivo);
        input.value = '';
    });
}

function importarDatos() {
    document.getElementById('import-file').click();
}

// ============================================================
//  REPORTE
// ============================================================
function generarReporte() {
    const kpis = calcularKPIs();
    const ventana = window.open('', '_blank');
    if (!ventana) {
        mostrarToast('Error', 'Permite ventanas emergentes', 'error');
        return;
    }
    const filas = materias.map(function (m) {
        return '<tr>' +
            '<td><strong>' + m.semestre + '</strong></td>' +
            '<td><small>' + escapeHtml(m.codigo || '-') + '</small></td>' +
            '<td><strong>' + escapeHtml(m.nombre) + '</strong></td>' +
            '<td>' + m.creditos + '</td>' +
            '<td>' + escapeHtml(m.estado) + '</td>' +
            '<td><strong>' + (m.nota > 0 ? m.nota.toFixed(1) : '-') + '</strong></td>' +
            '</tr>';
    }).join('');

    ventana.document.write(
        '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8">' +
        '<title>Mi Reporte Académico</title>' +
        '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
        '<style>' +
        'body{font-family:-apple-system,sans-serif;padding:2rem;max-width:1000px;margin:0 auto;background:#f9fafb;}' +
        'h1{color:#3b82f6;font-size:2rem;border-bottom:4px solid #3b82f6;padding-bottom:1rem;}' +
        '.kpi-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:1rem;margin:2rem 0;}' +
        '.kpi{background:#fff;padding:1.5rem;border-radius:12px;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,0.1);}' +
        '.kpi-value{font-size:2rem;font-weight:900;color:#3b82f6;}' +
        '.kpi-label{color:#6b7280;font-size:0.75rem;text-transform:uppercase;margin-top:0.5rem;}' +
        'table{width:100%;border-collapse:collapse;margin:2rem 0;background:#fff;border-radius:12px;overflow:hidden;}' +
        'th,td{padding:1rem;text-align:left;border-bottom:1px solid #e5e7eb;}' +
        'th{background:#3b82f6;color:#fff;font-size:0.75rem;text-transform:uppercase;}' +
        '</style></head><body>' +
        '<h1>📊 MI REPORTE ACADÉMICO</h1>' +
        '<p style="color:#6b7280;">Generado: ' + new Date().toLocaleString('es-CO') + '</p>' +
        '<h2 style="color:#10b981;margin-top:3rem;">Métricas</h2>' +
        '<div class="kpi-grid">' +
        '<div class="kpi"><div class="kpi-value">' + kpis.aprobados + '</div><div class="kpi-label">Créditos Aprobados</div></div>' +
        '<div class="kpi"><div class="kpi-value">' + kpis.cursando + '</div><div class="kpi-label">Cursando</div></div>' +
        '<div class="kpi"><div class="kpi-value">' + kpis.pendientes + '</div><div class="kpi-label">Pendientes</div></div>' +
        '<div class="kpi"><div class="kpi-value">' + kpis.promedio + '</div><div class="kpi-label">Promedio</div></div>' +
        '<div class="kpi"><div class="kpi-value">' + kpis.porcentaje + '%</div><div class="kpi-label">Progreso</div></div>' +
        '</div>' +
        '<h2 style="color:#10b981;">Materias</h2>' +
        '<table><thead><tr><th>Sem</th><th>Código</th><th>Materia</th><th>Créd</th><th>Estado</th><th>Nota</th></tr></thead>' +
        '<tbody>' + filas + '</tbody></table>' +
        '</body></html>'
    );
    ventana.document.close();
    mostrarToast('Reporte generado', 'Nueva ventana abierta', 'success');
}

// ============================================================
//  TOASTS
// ============================================================
function mostrarToast(titulo, mensaje, tipo) {
    tipo = tipo || 'info';
    const container = document.getElementById('toast-container');
    const id = 'toast-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
    const iconos = { success: '✅', error: '❌', info: 'ℹ️' };

    const toast = document.createElement('div');
    toast.className = 'toast ' + tipo;
    toast.id = id;
    toast.innerHTML = '' +
        '<div class="toast-icon">' + (iconos[tipo] || 'ℹ️') + '</div>' +
        '<div class="toast-content">' +
        '<div class="toast-title">' + escapeHtml(titulo) + '</div>' +
        '<div class="toast-message">' + escapeHtml(mensaje) + '</div>' +
        '</div>';

    container.appendChild(toast);
    setTimeout(function () { cerrarToast(id); }, 3000);
}

function cerrarToast(id) {
    const toast = document.getElementById(id);
    if (toast) {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(100%)';
        setTimeout(function () { toast.remove(); }, 300);
    }
}
