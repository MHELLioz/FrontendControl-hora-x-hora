const STORAGE_KEY = 'hxh_produccion_crud_v2';

export function leerStorageSeguro(clave = STORAGE_KEY, valorPorDefecto = []) {
  try {
    const raw = localStorage.getItem(clave);
    if (!raw) return valorPorDefecto;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : valorPorDefecto;
  } catch (error) {
    console.error(`Error al leer localStorage (${clave}):`, error);
    localStorage.removeItem(clave);
    return valorPorDefecto;
  }
}

export function guardarStorageSeguro(datos, clave = STORAGE_KEY) {
  try {
    const serializado = JSON.stringify(datos);
    localStorage.setItem(clave, serializado);
    return true;
  } catch (error) {
    console.error(`Error al guardar en localStorage (${clave}):`, error);
    return false;
  }
}

export function limpiarStorageSeguro(clave = STORAGE_KEY) {
  try {
    localStorage.removeItem(clave);
  } catch (error) {
    console.error('Error al limpiar localStorage:', error);
  }
}