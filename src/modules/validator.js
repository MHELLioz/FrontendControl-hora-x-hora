export function validarRegistroHora(datos) {
  const errores = [];

  if (!datos.idCelda || Number.isNaN(datos.idCelda)) {
    errores.push('Debes seleccionar una Celda válida.');
  }
  if (!datos.bloqueHorario) {
    errores.push('Debes seleccionar un Bloque Horario.');
  }
  if (datos.cantidadReal === '' || Number.isNaN(datos.cantidadReal) || datos.cantidadReal < 0) {
    errores.push('La cantidad real de piezas buenas debe ser mayor o igual a 0.');
  }
  if (datos.minutosTiempoMuerto < 0 || datos.minutosTiempoMuerto > 60) {
    errores.push('El tiempo muerto debe estar entre 0 y 60 minutos.');
  }
  if (
    (datos.minutosTiempoMuerto > 0 || !datos.seguridadOk || !datos.calidadOk) &&
    (!datos.observacionesSq || !datos.observacionesSq.trim())
  ) {
    errores.push('Ingresa una observación o motivo de paro cuando hay tiempo muerto o indicador en ✗.');
  }

  return {
    esValido: errores.length === 0,
    errores
  };
}