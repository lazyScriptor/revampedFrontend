import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const io = vi.hoisted(() => vi.fn());
vi.mock("socket.io-client", () => ({ io }));

import { connectSocket, disconnectSocket, getSocket } from "../socket";
import { useAuthStore } from "@/stores/useAuthStore";

let line: any;
let options: any;
const user = { id: 1, username: "kasun" } as any;

beforeEach(() => {
  vi.useFakeTimers();
  io.mockReset().mockImplementation((_url: string, opts: any) => {
    options = opts;
    const on: Record<string, Array<(x?: any) => void>> = {};
    line = {
      connected: false,
      active: false,
      connect: vi.fn(),
      disconnect: vi.fn(),
      on: (name: string, fn: any) => (on[name] ??= []).push(fn),
      removeAllListeners: vi.fn(),
      say: (name: string, x?: any) => on[name]?.forEach((fn) => fn(x)),
    };
    return line;
  });
  useAuthStore.setState({ isAuthenticated: true, user, token: "old" });
});
afterEach(() => {
  disconnectSocket();
  vi.useRealTimers();
});

const tokenSent = () => {
  const send = vi.fn();
  options.auth(send);
  return send.mock.calls[0][0];
};

describe("the live line to the server", () => {
  it("shows the login token at every try, not the one from when the page opened", () => {
    getSocket();
    expect(tokenSent()).toEqual({ token: "old" });
    useAuthStore.setState({ token: "new" });
    expect(tokenSent()).toEqual({ token: "new" });
    useAuthStore.setState({ token: null });
    expect(tokenSent()).toEqual({});
  });

  it("asks again after the server refused the login, slower each time", () => {
    connectSocket();
    expect(line.connect).toHaveBeenCalledTimes(1);
    line.say("connect_error", new Error("Unauthorized"));
    vi.advanceTimersByTime(2_000);
    expect(line.connect).toHaveBeenCalledTimes(2);
    line.say("connect_error", new Error("Unauthorized"));
    vi.advanceTimersByTime(2_000);
    expect(line.connect).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(2_000);
    expect(line.connect).toHaveBeenCalledTimes(3);
  });

  it("connects at once when a new token arrives after a refusal", () => {
    connectSocket();
    line.say("connect_error", new Error("Unauthorized"));
    useAuthStore.setState({ token: "new" });
    expect(line.connect).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(60_000);
    expect(line.connect).toHaveBeenCalledTimes(2);
  });

  it("leaves a lost network to socket.io, and stops after signing out", () => {
    connectSocket();
    line.active = true;
    line.say("connect_error", new Error("xhr poll error"));
    vi.advanceTimersByTime(60_000);
    expect(line.connect).toHaveBeenCalledTimes(1);

    line.active = false;
    line.say("connect_error", new Error("Unauthorized"));
    useAuthStore.setState({ isAuthenticated: false, token: null });
    vi.advanceTimersByTime(60_000);
    expect(line.connect).toHaveBeenCalledTimes(1);
  });
});
