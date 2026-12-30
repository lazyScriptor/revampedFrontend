import { io, Socket } from "socket.io-client";
import { useAuthStore } from "@/stores/useAuthStore";

let socket: Socket | null = null;
let stopWatchingLogin: (() => void) | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let refusals = 0;

const FIRST_RETRY_MS = 2_000;
const LAST_RETRY_MS = 60_000;

const resolveSocketUrl = () => {
  // The Vite env var points at /api; the WebSocket lives on the bare origin.
  const apiUrl = import.meta.env.VITE_API_URL as string | undefined;
  if (!apiUrl) return "/";
  return apiUrl.replace(/\/api\/?$/, "");
};

const stopRetry = () => {
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
};

/**
 * When the server refuses the login (an old token), socket.io gives up for good, and the screen
 * would get no live news until the page is loaded again. So ask again, slower each time.
 */
const retryLater = (s: Socket) => {
  stopRetry();
  const wait = Math.min(LAST_RETRY_MS, FIRST_RETRY_MS * 2 ** refusals);
  refusals += 1;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    if (s === socket && !s.connected && useAuthStore.getState().isAuthenticated) s.connect();
  }, wait);
};

export const getSocket = (): Socket => {
  if (socket) return socket;
  const s = io(resolveSocketUrl(), {
    withCredentials: true,
    autoConnect: false,
    // Read at every try: the token is renewed while the app is open, and the cookie may be missing.
    auth: (send) => {
      const { token } = useAuthStore.getState();
      send(token ? { token } : {});
    },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10_000,
  });
  socket = s;
  s.on("connect", () => {
    refusals = 0;
    stopRetry();
  });
  s.on("connect_error", () => {
    // `active` means socket.io is already trying again by itself (no network, server restarting).
    if (!s.active) retryLater(s);
  });
  // A new token has just arrived: no need to wait for the next try.
  stopWatchingLogin = useAuthStore.subscribe((now, before) => {
    if (!now.token || now.token === before.token || !retryTimer) return;
    stopRetry();
    s.connect();
  });
  return s;
};

export const connectSocket = () => {
  const s = getSocket();
  if (!s.connected) s.connect();
};

export const disconnectSocket = () => {
  stopRetry();
  refusals = 0;
  stopWatchingLogin?.();
  stopWatchingLogin = null;
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
};
