export function validarRegistroHora(datos) {
  const errores = [];

  if (!datos.id_celda) {
    errores.push('Debes seleccionar una Celda.');
  }
  if (!datos.bloque_horario) {
    errores.push('Debes seleccionar un Bloque Horario.');
  }
  if (datos.cantidad_real === '' || Number.isNaN(datos.cantidad_real) || datos.cantidad_real < 0) {
    errores.push('La cantidad real de piezas buenas debe ser un número mayor o igual a 0.');
  }
  if (datos.minutos_tiempo_muerto < 0 || datos.minutos_tiempo_muerto > 60) {
    errores.push('El tiempo muerto debe estar entre 0 y 60 minutos.');
  }
  // Regla de negocio: si hay tiempo muerto o falla S/Q, exigir observación
  if ((datos.minutos_tiempo_muerto > 0 || !datos.seguridad_ok || !datos.calidad_ok) && !datos.observaciones_sq.trim()) {
    errores.push('Es obligatorio ingresar una observación o motivo de paro cuando hay tiempo muerto o indicador en ✗.');
  }

  return {
    esValido: errores.length === 0,
    errores
  };
}
