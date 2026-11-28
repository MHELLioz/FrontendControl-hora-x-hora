const STORAGE_KEY = 'hxh_avance_front_v1';

// Simula la respuesta de GET /api/dashboard?id_linea=1&fecha=2026-11-27&turno=Matutino
const DATOS_SEED = [
  {
    id_registro: 1,
    id_linea: '1',
    turno: 'Matutino',
    id_celda: 'C1',
    bloque_horario: '07:00 - 08:00',
    cantidad_esperada: 960,
    minutos_tiempo_muerto: 0,
    cantidad_real: 880,
    piezas_calidad: 7,
    seguridad_ok: true,
    calidad_ok: true,
    observaciones_sq: ''
  },
  {
    id_registro: 2,
    id_linea: '1',
    turno: 'Matutino',
    id_celda: 'C1',
    bloque_horario: '08:00 - 09:00',
    cantidad_esperada: 960,
    minutos_tiempo_muerto: 3,
    cantidad_real: 850,
    piezas_calidad: 3,
    seguridad_ok: true,
    calidad_ok: false,
    observaciones_sq: 'Paro por maquina de rollo + 3 piezas separadas'
  }
];

export function obtenerDashboardLocal(idLinea, turno) {
  let todos = JSON.parse(localStorage.getItem(STORAGE_KEY));
  if (!todos) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DATOS_SEED));
    todos = [...DATOS_SEED];
  }
  return todos.filter(
    (r) => String(r.id_linea) === String(idLinea) && r.turno === turno
  );
}

export function registrarBloqueLocal(nuevoRegistro) {
  const todos = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [...DATOS_SEED];
  const conId = { ...nuevoRegistro, id_registro: Date.now() };
  todos.push(conId);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  return obtenerDashboardLocal(nuevoRegistro.id_linea, nuevoRegistro.turno);
}

export function limpiarDatosDemo() {
  localStorage.removeItem(STORAGE_KEY);
}