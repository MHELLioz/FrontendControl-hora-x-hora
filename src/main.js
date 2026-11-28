import './style.css';
import {
  obtenerDashboardLocal,
  registrarBloqueLocal,
  limpiarDatosDemo
} from './modules/api.js';
import { validarRegistroHora } from './modules/validator.js';
import { renderizarTablero, mostrarErrores } from './modules/ui.js';

const META_BASE_LINEA = 960;
const LINEA_ASIGNADA_USUARIO = '1'; // Simula usuario.lineas_asignadas del JWT

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('form-produccion');
  const panelCaptura = document.querySelector('.panel-captura');
  const selectLinea = document.getElementById('select-linea');
  const selectTurno = document.getElementById('select-turno');
  const selectRol = document.getElementById('select-rol');
  const badgeRol = document.getElementById('badge-rol');
  const badgePrestado = document.getElementById('badge-prestado');
  const btnReset = document.getElementById('btn-reset-demo');

  function actualizarVista() {
    const linea = selectLinea.value;
    const turno = selectTurno.value;
    const rol = selectRol.value;

    // 1. Control de UI por Rol (JWT)
    badgeRol.textContent = `Rol: ${rol} (Base: L${LINEA_ASIGNADA_USUARIO})`;
    panelCaptura.classList.toggle('oculto', rol === 'Operador');

    // 2. Indicador de Líder prestado
    const esPrestado = rol === 'Lider' && linea !== LINEA_ASIGNADA_USUARIO;
    badgePrestado.classList.toggle('oculto', !esPrestado);

    // 3. Cargar y renderizar tarjetas filtradas por Línea y Turno
    const registros = obtenerDashboardLocal(linea, turno);
    renderizarTablero(registros, META_BASE_LINEA);
  }

  // Carga inicial
  actualizarVista();

  selectLinea.addEventListener('change', actualizarVista);
  selectTurno.addEventListener('change', actualizarVista);
  selectRol.addEventListener('change', actualizarVista);

  btnReset.addEventListener('click', () => {
    limpiarDatosDemo();
    actualizarVista();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const nuevoRegistro = {
      id_linea: selectLinea.value,
      turno: selectTurno.value,
      id_celda: document.getElementById('celda').value,
      fecha: new Date().toISOString().split('T')[0],
      bloque_horario: document.getElementById('bloque').value,
      cantidad_esperada: META_BASE_LINEA,
      cantidad_real: Number(document.getElementById('cantidad-real').value),
      piezas_calidad: Number(document.getElementById('piezas-calidad').value) || 0,
      minutos_tiempo_muerto: Number(document.getElementById('tiempo-muerto').value) || 0,
      seguridad_ok: document.getElementById('seguridad-ok').checked,
      calidad_ok: document.getElementById('calidad-ok').checked,
      observaciones_sq: document.getElementById('observaciones').value
    };

    const { esValido, errores } = validarRegistroHora(nuevoRegistro);
    mostrarErrores(errores);

    if (!esValido) return;

    registrarBloqueLocal(nuevoRegistro);
    actualizarVista();
    form.reset();
    document.getElementById('seguridad-ok').checked = true;
    document.getElementById('calidad-ok').checked = true;
  });
});