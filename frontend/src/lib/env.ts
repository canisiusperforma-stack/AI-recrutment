/** URLs publiques du backend. `NEXT_PUBLIC_API_URL` peut être fournie avec ou sans `/api/v1`. */

const RAW_API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/+$/, "");

/** Base des endpoints REST versionnés : .../api/v1 */
export const API_BASE_URL = RAW_API_URL.endsWith("/api/v1")
  ? RAW_API_URL
  : `${RAW_API_URL}/api/v1`;

/** Base brute pour Socket.IO (la signalisation n'est pas sous /api/v1). */
export const SOCKET_BASE_URL = RAW_API_URL;

export const SOCKET_PATH = "/socket.io";
