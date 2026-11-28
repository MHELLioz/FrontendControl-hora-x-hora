const STORAGE_KEY = 'hxh_registros_v1';

// Datos semilla iniciales (simulan la respuesta inicial de GET /api/dashboard)
const DATOS_INICIALES = [
  {
    id_registro: 101,
    id_celda: 'C1',
    bloque_horario: '07:00 - 08:00',
    cantidad_esperada: 960,
    minutos_tiempo_muerto: 6,
    cantidad_real: 880,
    piezas_calidad: 2,
    seguridad_ok: true,
    calidad_ok: true,
    observaciones_sq: 'Ajuste menor en sensor de entrada'
  }
];

export function obtenerRegistrosLocales() {
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DATOS_INICIALES));
    return [...DATOS_INICIALES];
  }
  return JSON.parse(data);
}

export function guardarRegistroLocal(nuevoRegistro) {
  const actuales = obtenerRegistrosLocales();
  const actualizados = [...actuales, nuevoRegistro];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(actualizados));
  return actualizados;
}