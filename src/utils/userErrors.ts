/** Mensajes seguros para presentar al corredor. Nunca mostrar errores crudos del servidor. */
export const GENERIC_ERROR = 'Ocurrió un error. Intentá de nuevo más tarde.';
export const CONNECTION_ERROR = 'No pudimos conectarnos. Revisá tu conexión e intentá nuevamente.';
export const LOCATION_ERROR = 'No pudimos obtener tu ubicación. Revisá los permisos de GPS e intentá nuevamente.';
export function userFacingError(error: unknown): string {
  if (error instanceof Error && (error.name === 'TypeError' || /network request failed|failed to fetch|networkerror/i.test(error.message))) {
    return CONNECTION_ERROR;
  }
  return GENERIC_ERROR;
}
