export function renderizarTablero(registros, metaBaseHora = 960) {
  const contenedor = document.getElementById('grid-bloques');
  const contadorEl = document.getElementById('contador-registros');
  const acumuladoEl = document.getElementById('acumulado-turno');

  let acumuladoTurno = 0;

  // Renderizado dinámico mediante .map() y template literals
  const tarjetasHTML = registros.map((reg) => {
    const esperada = reg.cantidad_esperada || metaBaseHora;
    const factorTiempo = Math.max(0, (60 - reg.minutos_tiempo_muerto) / 60);
    const metaAjustada = Math.round(esperada * factorTiempo);
    
    acumuladoTurno += reg.cantidad_real;

    const eficiencia = metaAjustada > 0
      ? Math.round((reg.cantidad_real / metaAjustada) * 100)
      : 100;

    const claseSemaforo =
      eficiencia >= 87 ? 'ef-verde' : eficiencia >= 86 ? 'ef-amarillo' : 'ef-rojo';

    return `
      <article class="tarjeta-bloque">
        <div class="tarjeta-top">
          <div>
            <strong>${reg.bloque_horario}</strong>
            <small style="display:block; color: var(--texto-secundario);">Celda: ${reg.id_celda}</small>
          </div>
          <span class="eficiencia-pill ${claseSemaforo}">${eficiencia}% Eficiencia</span>
        </div>

        <div class="metricas-grid">
          <div>Esperada: <strong>${esperada}</strong></div>
          <div>Tiempo Muerto: <strong>${reg.minutos_tiempo_muerto} min</strong></div>
          <div>Meta Ajustada: <strong>${metaAjustada}</strong></div>
          <div>Real (Buenas): <strong>${reg.cantidad_real}</strong></div>
          <div>Retiradas Cal.: <strong>${reg.piezas_calidad}</strong></div>
          <div>Acum. Turno: <strong>${acumuladoTurno}</strong></div>
        </div>

        <div class="sq-status">
          <span>Seguridad: <span class="${reg.seguridad_ok ? 'ok' : 'fail'}">${reg.seguridad_ok ? '✓' : '✗'}</span></span>
          <span>Calidad: <span class="${reg.calidad_ok ? 'ok' : 'fail'}">${reg.calidad_ok ? '✓' : '✗'}</span></span>
        </div>

        ${reg.observaciones_sq
          ? `<p style="font-size: 0.82rem; color: var(--texto-secundario);"><strong>Obs:</strong> ${reg.observaciones_sq}</p>`
          : ''}
      </article>
    `;
  }).join('');

  contenedor.innerHTML = tarjetasHTML;
  contadorEl.textContent = registros.length;
  acumuladoEl.textContent = acumuladoTurno;
}

export function mostrarErrores(errores) {
  const cajaError = document.getElementById('mensajes-error');
  if (errores.length === 0) {
    cajaError.classList.add('oculto');
    cajaError.innerHTML = '';
    return;
  }
  cajaError.classList.remove('oculto');
  cajaError.innerHTML = `<ul>${errores.map((err) => `<li>${err}</li>`).join('')}</ul>`;
}