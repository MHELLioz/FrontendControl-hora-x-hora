import './style.css';
import {
  CATALOGO_LINEAS,
  obtenerSesion,
  iniciarSesionDemo,
  cerrarSesion,
  loginApiReal,
  obtenerDashboard,
  guardarOActualizarRegistro,
  eliminarRegistroPorId,
  cargarDatosInicialesDesdeJson
} from './modules/api.js';
import { validarRegistroHora } from './modules/validator.js';
import {
  renderizarTableroCrud,
  mostrarNotificacion,
  mostrarErroresFormulario
} from './modules/ui.js';

document.addEventListener('DOMContentLoaded', () => {
  const panelLogin = document.getElementById('panel-login');
  const formLogin = document.getElementById('form-login');
  const btnModoDemo = document.getElementById('btn-modo-demo');
  const errorLogin = document.getElementById('error-login');

  const seccionCaptura = document.getElementById('seccion-captura');
  const seccionDashboard = document.getElementById('seccion-dashboard');
  const indicadorCarga = document.getElementById('indicador-carga');

  const formProduccion = document.getElementById('form-produccion');
  const inputEditId = document.getElementById('edit-id-registro');
  const badgeEdicion = document.getElementById('badge-edicion');
  const btnSubmitForm = document.getElementById('btn-submit-form');
  const btnCancelarEdicion = document.getElementById('btn-cancelar-edicion');

  const selectLinea = document.getElementById('select-linea');
  const selectFecha = document.getElementById('select-fecha');
  const selectTurno = document.getElementById('select-turno');
  const selectCelda = document.getElementById('celda');
  const badgeRol = document.getElementById('badge-rol');
  const badgeModo = document.getElementById('badge-modo');
  const btnLogout = document.getElementById('btn-logout');

  const inputBusqueda = document.getElementById('filtro-busqueda');
  const selectFiltroEstado = document.getElementById('filtro-estado');
  const btnRecargarMock = document.getElementById('btn-recargar-mock');

  selectFecha.value = new Date().toISOString().split('T')[0];

  // Caché en memoria de la vista actual para filtrado instantáneo sin re-consultar red
  let dashboardActual = { detalleCeldas: [], resumenLinea: [] };

  function resetearModoEdicion() {
    inputEditId.value = '';
    formProduccion.reset();
    document.getElementById('seguridad-ok').checked = true;
    document.getElementById('calidad-ok').checked = true;
    badgeEdicion.classList.add('oculto');
    btnCancelarEdicion.classList.add('oculto');
    btnSubmitForm.textContent = 'Guardar Bloque';
    mostrarErroresFormulario([]);
  }

  function cargarEdicionEnFormulario(registro) {
    inputEditId.value = registro.idRegistro;
    selectCelda.value = String(registro.idCelda);
    document.getElementById('bloque').value = registro.bloqueHorario;
    document.getElementById('cantidad-real').value = registro.cantidadReal;
    document.getElementById('piezas-calidad').value = registro.piezasCalidad;
    document.getElementById('tiempo-muerto').value = registro.minutosTiempoMuerto;
    document.getElementById('seguridad-ok').checked = Boolean(registro.seguridadOk);
    document.getElementById('calidad-ok').checked = Boolean(registro.calidadOk);
    document.getElementById('observaciones').value = registro.observacionesSq || '';

    badgeEdicion.textContent = `Editando ${registro.nombreCelda} (${registro.bloqueHorario})`;
    badgeEdicion.classList.remove('oculto');
    btnCancelarEdicion.classList.remove('oculto');
    btnSubmitForm.textContent = 'Actualizar Registro';
    seccionCaptura.scrollIntoView({ behavior: 'smooth' });
  }

  function aplicarFiltrosYRenderizar() {
    const { usuario } = obtenerSesion();
    const puedeEditar = usuario && ['Lider', 'Supervisor', 'Gerente', 'Admin'].includes(usuario.rol);
    const catalogo = CATALOGO_LINEAS[Number(selectLinea.value)];

    renderizarTableroCrud(dashboardActual, catalogo, puedeEditar, {
      texto: inputBusqueda.value,
      estado: selectFiltroEstado.value
    });
  }

  async function sincronizarTodo() {
    const { token, usuario, esDemo } = obtenerSesion();

    if (!token || !usuario) {
      panelLogin.classList.remove('oculto');
      seccionCaptura.classList.add('oculto');
      seccionDashboard.classList.add('oculto');
      btnLogout.classList.add('oculto');
      badgeRol.textContent = 'Sin sesión';
      return;
    }

    panelLogin.classList.add('oculto');
    seccionDashboard.classList.remove('oculto');
    btnLogout.classList.remove('oculto');

    const puedeEditar = ['Lider', 'Supervisor', 'Gerente', 'Admin'].includes(usuario.rol);
    seccionCaptura.classList.toggle('oculto', !puedeEditar);
    badgeRol.textContent = `${usuario.nombre} · ${usuario.rol}`;
    badgeModo.textContent = esDemo ? 'Modo Demo (Local)' : 'Conectado .NET 10';

    indicadorCarga.classList.remove('oculto');
    try {
      dashboardActual = await obtenerDashboard(
        Number(selectLinea.value),
        selectFecha.value,
        selectTurno.value
      );
      aplicarFiltrosYRenderizar();
    } catch (err) {
      mostrarNotificacion(err.message, 'error');
    } finally {
      indicadorCarga.classList.add('oculto');
    }
  }

  // Login API Real
  formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorLogin.classList.add('oculto');
    try {
      await loginApiReal(
        document.getElementById('login-empleado').value.trim(),
        document.getElementById('login-password').value
      );
      formLogin.reset();
      mostrarNotificacion('Sesión iniciada correctamente con Backend .NET.');
      await sincronizarTodo();
    } catch (err) {
      errorLogin.textContent = err.message;
      errorLogin.classList.remove('oculto');
    }
  });

  // Entrada rápida Modo Demo (Local + JSON)
  btnModoDemo.addEventListener('click', async () => {
    iniciarSesionDemo();
    mostrarNotificacion('Modo Demo activado con persistencia en localStorage.');
    await sincronizarTodo();
  });

  btnLogout.addEventListener('click', () => {
    cerrarSesion();
    resetearModoEdicion();
    sincronizarTodo();
  });

  // Crear o Actualizar Registro (CRUD)
  formProduccion.addEventListener('submit', async (e) => {
    e.preventDefault();
    const idEdicion = inputEditId.value || null;

    const payload = {
      idLinea: Number(selectLinea.value),
      idCelda: Number(selectCelda.value),
      fecha: selectFecha.value,
      turno: selectTurno.value,
      bloqueHorario: document.getElementById('bloque').value,
      cantidadReal: Number(document.getElementById('cantidad-real').value),
      piezasCalidad: Number(document.getElementById('piezas-calidad').value) || 0,
      minutosTiempoMuerto: Number(document.getElementById('tiempo-muerto').value) || 0,
      seguridadOk: document.getElementById('seguridad-ok').checked,
      calidadOk: document.getElementById('calidad-ok').checked,
      observacionesSq: document.getElementById('observaciones').value.trim() || null
    };

    const { esValido, errores } = validarRegistroHora(payload);
    if (!esValido) {
      mostrarErroresFormulario(errores);
      return;
    }

    try {
      await guardarOActualizarRegistro(payload, idEdicion);
      mostrarNotificacion(
        idEdicion ? 'Registro actualizado correctamente.' : 'Bloque horario guardado.'
      );
      resetearModoEdicion();
      await sincronizarTodo();
    } catch (err) {
      mostrarNotificacion(err.message, 'error');
    }
  });

  btnCancelarEdicion.addEventListener('click', resetearModoEdicion);

  // Delegación de eventos para Editar y Eliminar en tarjetas
  document.getElementById('grid-bloques').addEventListener('click', async (e) => {
    const btnEditar = e.target.closest('.btn-editar');
    const btnEliminar = e.target.closest('.btn-eliminar');

    if (btnEditar) {
      const id = Number(btnEditar.dataset.id);
      const registro = dashboardActual.detalleCeldas.find((r) => Number(r.idRegistro) === id);
      if (registro) cargarEdicionEnFormulario(registro);
    }

    if (btnEliminar) {
      const id = Number(btnEliminar.dataset.id);
      const confirmado = confirm('¿Deseas eliminar este registro de producción? La celda volverá a estado vacío.');
      if (!confirmado) return;

      await eliminarRegistroPorId(id);
      if (Number(inputEditId.value) === id) resetearModoEdicion();
      mostrarNotificacion('Registro eliminado y totales recalculados.');
      await sincronizarTodo();
    }
  });

  // Eventos de filtrado dinámico en vivo (.filter())
  inputBusqueda.addEventListener('input', aplicarFiltrosYRenderizar);
  selectFiltroEstado.addEventListener('change', aplicarFiltrosYRenderizar);

  // Restaurar datos semilla desde mock-dashboard.json
  btnRecargarMock.addEventListener('click', async () => {
    indicadorCarga.classList.remove('oculto');
    try {
      await cargarDatosInicialesDesdeJson(true);
      resetearModoEdicion();
      mostrarNotificacion('Datos iniciales restaurados desde mock-dashboard.json.');
      await sincronizarTodo();
    } catch (err) {
      mostrarNotificacion(err.message, 'error');
    } finally {
      indicadorCarga.classList.add('oculto');
    }
  });

  selectLinea.addEventListener('change', sincronizarTodo);
  selectFecha.addEventListener('change', sincronizarTodo);
  selectTurno.addEventListener('change', sincronizarTodo);

  sincronizarTodo();
});