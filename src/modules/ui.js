export function filtrarRegistrosDinamicamente(detalleCeldas, textoBusqueda, estadoFiltro) {
  const termino = textoBusqueda.trim().toLowerCase();

  return detalleCeldas.filter((item) => {
    const ef = Number(item.porcentajeEficiencia || 0);

    // 1. Filtro por categoría de eficiencia
    let coincideEstado = true;
    if (estadoFiltro === 'OPTIMO') coincideEstado = ef >= 95;
    else if (estadoFiltro === 'ALERTA') coincideEstado = ef >= 85 && ef < 95;
    else if (estadoFiltro === 'CRITICO') coincideEstado = ef < 85;

    // 2. Filtro por texto (celda, bloque, observación o usuario)
    let coincideTexto = true;
    if (termino) {
      const campoBusqueda = [
        item.nombreCelda,
        item.bloqueHorario,
        item.observacionesSq || '',
        item.registradoPor || ''
      ]
        .join(' ')
        .toLowerCase();
      coincideTexto = campoBusqueda.includes(termino);
    }

    return coincideEstado && coincideTexto;
  });
}

export function renderizarTableroCrud(
  { detalleCeldas, resumenLinea },
  catalogoLinea,
  puedeEditar,
  filtros = { texto: '', estado: 'TODOS' }
) {
  const contenedor = document.getElementById('grid-bloques');
  const contadorEl = document.getElementById('contador-registros');
  const acumuladoEl = document.getElementById('acumulado-turno');
  const metaBaseEl = document.getElementById('meta-base');

  metaBaseEl.textContent = `${catalogoLinea.metaBaseCelda} / celda (${catalogoLinea.metaBaseCelda * 6} línea)`;

  // Aplicar filtrado dinámico (.filter())
  const hayFiltroActivo = filtros.texto.trim() !== '' || filtros.estado !== 'TODOS';
  const celdasFiltradas = filtrarRegistrosDinamicamente(
    detalleCeldas,
    filtros.texto,
    filtros.estado
  );

  // Estado Vacío (Empty State)
  if (celdasFiltradas.length === 0) {
    contenedor.innerHTML = `
      <div class="empty-state">
        <h3>No se encontraron registros</h3>
        <p>${
          hayFiltroActivo
            ? 'Ninguna celda coincide con los criterios de búsqueda o filtro seleccionados.'
            : `Aún no hay bloques horarios registrados para ${catalogoLinea.nombre}.`
        }</p>
      </div>
    `;
    contadorEl.textContent = '0 registros';
    acumuladoEl.textContent = '0';
    return;
  }

  // Agrupar bloques horarios visibles
  const bloquesOrdenados = Array.from(
    new Set(celdasFiltradas.map((d) => d.bloqueHorario))
  ).sort((a, b) => a.localeCompare(b));

  const htmlBloques = bloquesOrdenados
    .map((hora) => {
      const resumen = resumenLinea.find((r) => r.bloqueHorario === hora);
      const celdasDeEstaHora = celdasFiltradas.filter((d) => d.bloqueHorario === hora);

      const celdasHTML = catalogoLinea.celdas
        .map((celdaBase) => {
          const dato = celdasDeEstaHora.find((d) => Number(d.idCelda) === celdaBase.idCelda);

          if (!dato) {
            return `
              <div class="celda-chip celda-vacia">
                <div class="celda-top">
                  <strong>${celdaBase.nombreCelda}</strong>
                  <span class="badge-estado badge-neutro">Vacía</span>
                </div>
                <small>${hayFiltroActivo ? 'Oculta por filtro o sin datos' : 'Sin operar en este bloque'}</small>
              </div>
            `;
          }

          const ef = Number(dato.porcentajeEficiencia || 0);
          const claseColor = ef >= 95 ? 'ef-verde' : ef >= 85 ? 'ef-amarillo' : 'ef-rojo';
          const textoBadge = ef >= 95 ? 'Óptimo' : ef >= 85 ? 'Alerta' : 'Crítico';

          return `
            <div class="celda-chip ${claseColor}">
              <div class="celda-top">
                <strong>${dato.nombreCelda}</strong>
                <span class="badge-estado">${textoBadge} · ${ef.toFixed(1)}%</span>
              </div>
              <small><strong>${dato.cantidadReal}</strong> / ${Math.round(dato.metaAjustada)} pzas · Paro: ${dato.minutosTiempoMuerto}m</small>
              <div class="celda-sq">
                S:${dato.seguridadOk ? '✓' : '✗'} · C:${dato.calidadOk ? '✓' : '✗'} · Cal:${dato.piezasCalidad}
              </div>
              ${dato.observacionesSq ? `<small class="obs-texto">"${dato.observacionesSq}"</small>` : ''}

              ${
                puedeEditar
                  ? `<div class="acciones-tarjeta">
                      <button type="button" class="btn-accion btn-editar" data-id="${dato.idRegistro}">Editar</button>
                      <button type="button" class="btn-accion btn-eliminar" data-id="${dato.idRegistro}">Eliminar</button>
                    </div>`
                  : ''
              }
            </div>
          `;
        })
        .join('');

      const realLinea = resumen?.totalRealLinea ?? 0;
      const metaLinea = Math.round(resumen?.totalMetaAjustadaLinea ?? 0);
      const paroLinea = resumen?.totalMinutosParoLinea ?? 0;
      const efLinea = Number(resumen?.porcentajeEficienciaLinea ?? 0);
      const claseSemaforoHora = efLinea >= 95 ? 'ef-verde' : efLinea >= 85 ? 'ef-amarillo' : 'ef-rojo';

      return `
        <article class="tarjeta-hora">
          <div class="hora-header">
            <div>
              <h3>Bloque ${hora}</h3>
              <span class="subtitulo-hora">${catalogoLinea.nombre} · ${celdasDeEstaHora.length} celda(s) mostrada(s)</span>
            </div>
            <div class="hora-resumen-kpis">
              <span>Real Línea: <strong>${realLinea} / ${metaLinea}</strong></span>
              <span>Paro: <strong>${paroLinea} min</strong></span>
              <span class="eficiencia-pill ${claseSemaforoHora}">Línea: ${efLinea.toFixed(1)}%</span>
            </div>
          </div>

          <div class="grid-celdas">
            ${celdasHTML}
          </div>
        </article>
      `;
    })
    .join('');

  contenedor.innerHTML = htmlBloques;
  contadorEl.textContent = `${celdasFiltradas.length} celda(s) en ${bloquesOrdenados.length} hora(s)`;

  const totalAcumuladoVisible = celdasFiltradas.reduce(
    (acc, item) => acc + Number(item.cantidadReal || 0),
    0
  );
  acumuladoEl.textContent = totalAcumuladoVisible;
}

export function mostrarNotificacion(mensaje, tipo = 'exito') {
  const toast = document.getElementById('toast-notificacion');
  toast.textContent = mensaje;
  toast.className = `toast ${tipo === 'error' ? 'toast-error' : 'toast-exito'}`;
  toast.classList.remove('oculto');

  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => {
    toast.classList.add('oculto');
  }, 3500);
}

export function mostrarErroresFormulario(errores) {
  const cajaError = document.getElementById('mensajes-error');
  if (!errores || errores.length === 0) {
    cajaError.classList.add('oculto');
    cajaError.innerHTML = '';
    return;
  }
  cajaError.classList.remove('oculto');
  cajaError.innerHTML = `<ul>${errores.map((err) => `<li>${err}</li>`).join('')}</ul>`;
}