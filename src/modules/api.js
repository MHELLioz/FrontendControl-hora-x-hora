import { leerStorageSeguro, guardarStorageSeguro } from './storage.js';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const API_KEY = import.meta.env.VITE_API_KEY || 'prod-api-key-cesun-2026-x98a7s6d';
const TOKEN_KEY = 'hxh_jwt_token';
const USER_KEY = 'hxh_usuario';

export const CATALOGO_LINEAS = {
  1: {
    idLinea: 1,
    nombre: 'Línea 01 - Ensamble',
    metaBaseCelda: 960,
    celdas: [
      { idCelda: 1, nombreCelda: 'Celda 01' },
      { idCelda: 2, nombreCelda: 'Celda 02' },
      { idCelda: 3, nombreCelda: 'Celda 03' },
      { idCelda: 4, nombreCelda: 'Celda 04' },
      { idCelda: 5, nombreCelda: 'Celda 05' },
      { idCelda: 6, nombreCelda: 'Celda 06' }
    ]
  },
  2: {
    idLinea: 2,
    nombre: 'Línea 02 - Empaque',
    metaBaseCelda: 960,
    celdas: [
      { idCelda: 1, nombreCelda: 'Celda 01' },
      { idCelda: 2, nombreCelda: 'Celda 02' },
      { idCelda: 3, nombreCelda: 'Celda 03' },
      { idCelda: 4, nombreCelda: 'Celda 04' },
      { idCelda: 5, nombreCelda: 'Celda 05' },
      { idCelda: 6, nombreCelda: 'Celda 06' }
    ]
  }
};

export function obtenerSesion() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_KEY);
    return {
      token,
      usuario: rawUser ? JSON.parse(rawUser) : null,
      esDemo: token === 'DEMO_LOCAL_TOKEN'
    };
  } catch {
    return { token: null, usuario: null, esDemo: false };
  }
}

export function iniciarSesionDemo() {
  const usuarioDemo = {
    idUsuario: 99,
    nombre: 'Carlos Mendoza (Demo)',
    numeroEmpleado: 'EMP-1045',
    rol: 'Lider'
  };
  localStorage.setItem(TOKEN_KEY, 'DEMO_LOCAL_TOKEN');
  localStorage.setItem(USER_KEY, JSON.stringify(usuarioDemo));
  return usuarioDemo;
}

export function cerrarSesion() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

// Carga inicial asíncrona desde archivo JSON local usando fetch + async/await
export async function cargarDatosInicialesDesdeJson(forzarReset = false) {
  const existentes = leerStorageSeguro();
  if (!forzarReset && existentes.length > 0) {
    return existentes;
  }

  const respuesta = await fetch('/data/mock-dashboard.json');
  if (!respuesta.ok) {
    throw new Error(`No se pudo cargar mock-dashboard.json (HTTP ${respuesta.status})`);
  }
  const datosJson = await respuesta.json();
  guardarStorageSeguro(datosJson);
  return datosJson;
}

function calcularMetricasRegistro(reg, metaBase = 960) {
  const esperada = reg.cantidadEsperada || metaBase;
  const factor = Math.max(0, (60 - Number(reg.minutosTiempoMuerto || 0)) / 60);
  const metaAjustada = Math.round(esperada * factor);
  const eficiencia = metaAjustada > 0
    ? Number(((Number(reg.cantidadReal) / metaAjustada) * 100).toFixed(2))
    : 100;

  return {
    ...reg,
    cantidadEsperada: esperada,
    metaAjustada,
    porcentajeEficiencia: eficiencia
  };
}

// LEER (READ) - Dashboard por Línea y Turno
export async function obtenerDashboard(idLinea, fecha, turno) {
  const { token, esDemo } = obtenerSesion();

  // Si estamos en modo API real (.NET 10)
  if (token && !esDemo) {
    const params = new URLSearchParams({ id_linea: String(idLinea), fecha, turno });
    const resp = await fetch(`${API_BASE}/dashboard?${params.toString()}`, {
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': API_KEY,
        Authorization: `Bearer ${token}`
      }
    });
    if (!resp.ok) throw new Error(`Error del servidor .NET (HTTP ${resp.status})`);
    return await resp.json();
  }

  // Modo Local / Mock API con persistencia en localStorage
  const todos = await cargarDatosInicialesDesdeJson(false);
  const filtradosLineaTurno = todos
    .filter((r) => Number(r.idLinea) === Number(idLinea) && r.turno === turno)
    .map((r) => calcularMetricasRegistro(r, CATALOGO_LINEAS[idLinea]?.metaBaseCelda || 960));

  return {
    detalleCeldas: filtradosLineaTurno,
    resumenLinea: construirResumenPorBloque(filtradosLineaTurno)
  };
}

function construirResumenPorBloque(detalleCeldas) {
  const mapa = new Map();
  detalleCeldas.forEach((item) => {
    if (!mapa.has(item.bloqueHorario)) {
      mapa.set(item.bloqueHorario, []);
    }
    mapa.get(item.bloqueHorario).push(item);
  });

  let acumulado = 0;
  return Array.from(mapa.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([bloqueHorario, items]) => {
      const totalMetaAjustadaLinea = items.reduce((acc, i) => acc + i.metaAjustada, 0);
      const totalRealLinea = items.reduce((acc, i) => acc + Number(i.cantidadReal), 0);
      const totalMinutosParoLinea = items.reduce((acc, i) => acc + Number(i.minutosTiempoMuerto), 0);
      acumulado += totalRealLinea;

      return {
        bloqueHorario,
        totalMetaAjustadaLinea,
        totalRealLinea,
        totalMinutosParoLinea,
        acumuladoBuenasLinea: acumulado,
        porcentajeEficienciaLinea:
          totalMetaAjustadaLinea > 0
            ? Number(((totalRealLinea / totalMetaAjustadaLinea) * 100).toFixed(2))
            : 0
      };
    });
}

// CREAR O ACTUALIZAR (CREATE / UPDATE)
export async function guardarOActualizarRegistro(payload, idRegistroEditar = null) {
  const { token, usuario, esDemo } = obtenerSesion();

  if (token && !esDemo) {
    const resp = await fetch(`${API_BASE}/registros`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': API_KEY,
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });
    if (!resp.ok) throw new Error(`Error al guardar en API (HTTP ${resp.status})`);
    return await resp.json();
  }

  // Persistencia CRUD en localStorage
  const todos = leerStorageSeguro();
  const catalogo = CATALOGO_LINEAS[payload.idLinea];
  const celdaObj = catalogo.celdas.find((c) => c.idCelda === Number(payload.idCelda));

  const registroCompleto = {
    ...payload,
    idRegistro: idRegistroEditar ? Number(idRegistroEditar) : Date.now(),
    nombreCelda: celdaObj ? celdaObj.nombreCelda : `Celda 0${payload.idCelda}`,
    cantidadEsperada: catalogo.metaBaseCelda,
    registradoPor: usuario?.nombre || 'Operador Local'
  };

  // Buscar por ID en edición o por combinación única (línea + turno + bloque + celda)
  const idx = todos.findIndex((r) =>
    idRegistroEditar
      ? Number(r.idRegistro) === Number(idRegistroEditar)
      : Number(r.idLinea) === Number(payload.idLinea) &&
        r.turno === payload.turno &&
        r.bloqueHorario === payload.bloqueHorario &&
        Number(r.idCelda) === Number(payload.idCelda)
  );

  if (idx >= 0) {
    todos[idx] = { ...todos[idx], ...registroCompleto };
  } else {
    todos.push(registroCompleto);
  }

  guardarStorageSeguro(todos);
  return registroCompleto;
}

// ELIMINAR (DELETE)
export async function eliminarRegistroPorId(idRegistro) {
  const todos = leerStorageSeguro();
  const restantes = todos.filter((r) => Number(r.idRegistro) !== Number(idRegistro));
  guardarStorageSeguro(restantes);
  return restantes;
}

// LOGIN REAL .NET 10
export async function loginApiReal(numeroEmpleado, password) {
  const resp = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': API_KEY
    },
    body: JSON.stringify({ numeroEmpleado, password })
  });
  if (!resp.ok) throw new Error('Credenciales incorrectas o servidor .NET apagado.');
  const data = await resp.json();
  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem(USER_KEY, JSON.stringify(data.usuario));
  return data;
}