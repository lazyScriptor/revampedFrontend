import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { useAuthStore } from "@/stores/useAuthStore";
import { CustomerFormDialog } from "../../components/CustomerFormDialog";
import { CameraScreen } from "../CameraScreen";
import { PhoneCameraPage } from "../PhoneCameraPage";

const h = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), del: vi.fn(), navigate: vi.fn(), camera: { state: "on" as string, shoot: vi.fn() }, request: { data: null as any } }));
vi.mock("@/lib/api", () => ({ api: { get: h.get, post: h.post, delete: h.del, patch: vi.fn(), put: vi.fn() } }));
vi.mock("@/lib/socket", () => ({ connectSocket: vi.fn(), getSocket: () => ({ on: vi.fn(), off: vi.fn() }) }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => h.navigate }));
vi.mock("@/features/signatures/lib/deviceId", () => ({ getDeviceId: () => "phone-1", getPublicDeviceHeaders: () => ({}) }));
vi.mock("@/features/equipment/hooks/useEquipmentPhoto", async (o) => ({ ...(await o<any>()), useDevicePhotoRequest: () => h.request }));
vi.mock("@/features/equipment/lib/compressImage", async (o) => ({ ...(await o<any>()), compressImage: async (blob: Blob) => ({ blob }) }));
vi.mock("../useCamera", () => ({ useCamera: () => ({ video: { current: null }, state: h.camera.state, shoot: h.camera.shoot, hasLight: false, light: false, toggleLight: vi.fn(), start: vi.fn() }) }));

const show = (ui: React.ReactElement) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const press = async (id: string) => {
  await waitFor(() => expect(screen.getByTestId(id)).toBeEnabled());
  await act(async () => void fireEvent.click(screen.getByTestId(id)));
};
let shot = 0;

beforeEach(() => {
  vi.clearAllMocks();
  shot = 0;
  h.camera.state = "on";
  h.camera.shoot.mockImplementation(async () => new Blob(["x".repeat(++shot)], { type: "image/jpeg" }));
  URL.createObjectURL = vi.fn(() => `blob:${Math.random()}`);
  URL.revokeObjectURL = vi.fn();
  useAuthStore.setState({ user: { roles: ["admin"] } } as any);
  h.get.mockResolvedValue({ data: {} });
});

describe("the ID camera", () => {
  it("front, then back without a preview between, then both to check, then send", async () => {
    const onSend = vi.fn(async () => {});
    show(<CameraScreen mode="id" onSend={onSend} onClose={vi.fn()} />);
    await press("take-front");
    expect(screen.queryByTestId("check-front")).toBeNull();
    expect(screen.getByTestId("take-front")).toHaveTextContent("Front again");
    await press("take-back");
    expect(screen.getByTestId("check-front")).toBeInTheDocument();
    expect(screen.getByTestId("check-back")).toBeInTheDocument();
    await press("send-photos");
    expect((onSend.mock.calls as any)[0][0].map((s: any) => s.field)).toEqual(["front", "back"]);
  });

  it("the front can be taken again before the back, and either one after", async () => {
    const onSend = vi.fn(async (_: any) => {});
    show(<CameraScreen mode="id" onSend={onSend} onClose={vi.fn()} />);
    await press("take-front");
    await press("take-front");
    await press("take-back");
    fireEvent.click(screen.getByRole("button", { name: "Back again" }));
    expect(screen.queryByTestId("check-front")).toBeNull();
    await press("take-back");
    await press("send-photos");
    const sent = onSend.mock.calls[0][0];
    expect(sent).toHaveLength(2);
    // each new shot is one byte longer: the second front and the second back
    expect(sent.map((s: any) => s.blob.size)).toEqual([2, 4]);
  });

  it("a passport needs only one side", async () => {
    const onSend = vi.fn(async (_: any) => {});
    show(<CameraScreen mode="id" onSend={onSend} onClose={vi.fn()} />);
    await press("take-front");
    fireEvent.click(screen.getByRole("button", { name: "Only one side" }));
    await press("send-photos");
    expect(onSend.mock.calls[0][0]).toHaveLength(1);
  });

  it("keeps the photos when sending fails and says why", async () => {
    const onSend = vi.fn().mockRejectedValueOnce(new Error("Network")).mockRejectedValueOnce(Object.assign(new Error("x"), { status: 409, code: "duplicate_photo", data: { data: { name: "Ann" } } }));
    show(<CameraScreen mode="id" onSend={onSend} onClose={vi.fn()} />);
    await press("take-front");
    await press("take-back");
    await press("send-photos");
    expect(await screen.findByRole("alert")).toHaveTextContent("No connection");
    await press("send-photos");
    expect(await screen.findByRole("alert")).toHaveTextContent("This card is already Ann's");
    expect(screen.getByTestId("check-front")).toBeInTheDocument();
  });

  it("without a live camera the same buttons open the phone's own camera", async () => {
    h.camera.state = "blocked";
    show(<CameraScreen mode="id" onSend={vi.fn()} onClose={vi.fn()} />);
    const input = screen.getByTestId("camera-file") as HTMLInputElement;
    const click = vi.spyOn(input, "click");
    await press("take-back");
    expect(click).toHaveBeenCalled();
    await act(async () => void fireEvent.change(input, { target: { files: [new File(["x"], "a.jpg", { type: "image/jpeg" })] } }));
    await waitFor(() => expect(screen.getByTestId("take-back")).toHaveTextContent("Back again"));
  });

  it("takes as many other photos as needed", async () => {
    const onSend = vi.fn(async (_: any) => {});
    show(<CameraScreen mode="extra" onSend={onSend} onClose={vi.fn()} />);
    await press("take-other");
    await press("take-other");
    await press("take-other");
    fireEvent.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    await press("send-photos");
    expect(onSend.mock.calls[0][0].map((s: any) => s.field)).toEqual(["other", "other"]);
  });
});

describe("the paired phone", () => {
  it("opens the camera for the request and sends the photos to it", async () => {
    h.request.data = { token: "tok", kind: "id", label: "Ann", status: "PENDING" };
    h.post.mockResolvedValue({});
    show(<PhoneCameraPage token="tok" />);
    await press("take-front");
    await press("take-back");
    await press("send-photos");
    expect(h.post.mock.calls[0][0]).toBe("/public/devices/phone-1/photo-requests/tok/customer-photos");
    expect([...(h.post.mock.calls[0][1] as FormData).keys()]).toEqual(["front", "back"]);
  });
  it("counts as sent when only the answer was lost", async () => {
    h.request.data = { token: "tok", kind: "id", label: "Ann", status: "PENDING" };
    h.post.mockRejectedValue(Object.assign(new Error("x"), { status: 409, code: "already_sent" }));
    show(<PhoneCameraPage token="tok" />);
    await press("take-front");
    await press("take-back");
    await press("send-photos");
    await waitFor(() => expect(screen.queryByTestId("camera-screen")).toBeNull());
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
  });
  it("closes when the counter stops it", async () => {
    h.request.data = { token: "tok", kind: "id", label: null, status: "CANCELLED" };
    show(<PhoneCameraPage token="tok" />);
    expect(await screen.findByText("Stopped at the counter")).toBeInTheDocument();
  });
});

describe("adding a customer", () => {
  const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
  const fill = () => {
    type("ID number", "853400937V");
    type("First name", "Ann");
    type("Last name", "Silva");
    type("Phone", "0770000000");
  };

  it("asks the paired phone, then saves the customer with the photos", async () => {
    h.post.mockImplementation(async (url: string) => (url === "/customers/photo-requests" ? { data: { token: "tok", status: "PENDING", kind: "id" } } : { data: { customer: { customer_id: 5 } } }));
    h.get.mockImplementation(async (url: string) => (url.includes("photo-requests") ? { data: { token: "tok", kind: "id", status: "COMPLETED", photos: [{ photo_id: 1, kind: "id_front" }, { photo_id: 2, kind: "id_back" }] } } : { data: {} }));
    const onCreated = vi.fn();
    show(<CustomerFormDialog open onClose={vi.fn()} onCreated={onCreated} />);
    fireEvent.click(screen.getByTestId("take-id"));
    expect(await screen.findByTestId("id_front")).toBeInTheDocument();
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(h.post).toHaveBeenCalledWith("/customers", expect.objectContaining({ first_name: "Ann", nic_number: "853400937V", photo_ids: [1, 2] })));
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith({ customer_id: 5 }));
  });

  it("without a paired phone the camera opens here", async () => {
    h.post.mockRejectedValue(Object.assign(new Error("x"), { status: 409, code: "no_phone" }));
    show(<CustomerFormDialog open onClose={vi.fn()} />);
    fireEvent.click(screen.getByTestId("take-id"));
    expect(await screen.findByTestId("camera-screen")).toBeInTheDocument();
  });

  it("shows who already has the ID, cannot save, and takes that person instead", async () => {
    h.get.mockImplementation(async (url: string) =>
      url === "/customers/check-id" ? { data: { customer: { customer_id: 9, name: "Old Friend", removed: false } } } : url === "/customers/9" ? { data: { customer: { customer_id: 9, first_name: "Old" } } } : { data: {} });
    const onCreated = vi.fn();
    show(<CustomerFormDialog open onClose={vi.fn()} onCreated={onCreated} pickExisting />);
    fill();
    expect(await screen.findByTestId("id-taken")).toHaveTextContent("Old Friend");
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Use this person" }));
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith(expect.objectContaining({ customer_id: 9 })));
    expect(h.post).not.toHaveBeenCalled();
  });

  const reader = (mode: string, card: () => Promise<any>) => {
    h.get.mockImplementation(async (url: string) => (url === "/customers/id-reader" ? { data: { mode, has_key: true, can_read_customers: mode === "on" } } : { data: {} }));
    h.post.mockImplementation(async (url: string) => {
      if (url === "/customers/photo-requests") throw Object.assign(new Error("x"), { status: 409, code: "no_phone" });
      if (url === "/customers/photos") return { data: { photos: [{ photo_id: 1, kind: "id_front" }, { photo_id: 2, kind: "id_back" }] } };
      if (url === "/customers/read-id") return { data: await card() };
      return { data: { customer: { customer_id: 5 } } };
    });
  };
  const CARD = { nic_number: "853400937V", first_name: "Kamal", last_name: "Perera", address_line1: "1 Sample Road", number_doubtful: false };
  const takeBoth = async () => {
    fireEvent.click(screen.getByTestId("take-id"));
    await screen.findByTestId("camera-screen");
    await press("take-front");
    await press("take-back");
    await press("send-photos");
  };
  const value = (label: string) => (screen.getByLabelText(label) as HTMLInputElement).value;

  it("sits in the panel, without a window, and closes with its button or Escape", async () => {
    const onClose = vi.fn();
    show(<CustomerFormDialog open inline onClose={onClose} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByTestId("close-customer-form"));
    fireEvent.keyDown(screen.getByLabelText("First name"), { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("the card fills only the empty boxes while the cashier types, and never the one being typed in", async () => {
    let answer!: (v: any) => void;
    reader("on", () => new Promise((r) => (answer = r)));
    show(<CustomerFormDialog open inline onClose={vi.fn()} />);
    await waitFor(() => expect(h.get).toHaveBeenCalledWith("/customers/id-reader"));
    type("Last name", "Silva");
    await takeBoth();
    await waitFor(() => expect(screen.getByTestId("card-state")).toHaveTextContent("Reading the card"));
    expect(h.post).toHaveBeenCalledWith("/customers/read-id", { photo_ids: [1, 2] }, expect.anything());
    act(() => screen.getByLabelText("First name").focus());
    await act(async () => answer(CARD));
    await waitFor(() => expect(value("ID number")).toBe("853400937V"));
    expect(value("Last name")).toBe("Silva");
    expect(value("First name")).toBe("");
    act(() => screen.getByLabelText("Phone").focus());
    expect(value("First name")).toBe("Kamal");
    expect(screen.getAllByText("Check this")).toHaveLength(3);
    type("First name", "Kamala");
    expect(screen.getAllByText("Check this")).toHaveLength(2);
    type("Phone", "0770000000");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(h.post).toHaveBeenCalledWith("/customers", expect.objectContaining({ first_name: "Kamala", last_name: "Silva", nic_number: "853400937V", address_line1: "1 Sample Road", photo_ids: [1, 2] })));
  });

  it("goes on by hand when the card cannot be read", async () => {
    reader("on", () => Promise.reject(new Error("x")));
    show(<CustomerFormDialog open inline onClose={vi.fn()} />);
    await waitFor(() => expect(h.get).toHaveBeenCalledWith("/customers/id-reader"));
    await takeBoth();
    await waitFor(() => expect(screen.getByTestId("card-state")).toHaveTextContent("Please type"));
    fill();
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
  });

  it.each(["off", "test"])("sends no customer's card when the reader is %s", async (mode) => {
    reader(mode, async () => CARD);
    show(<CustomerFormDialog open inline onClose={vi.fn()} />);
    await waitFor(() => expect(h.get).toHaveBeenCalledWith("/customers/id-reader"));
    await takeBoth();
    await screen.findByTestId("id_front");
    expect(h.post).not.toHaveBeenCalledWith("/customers/read-id", expect.anything(), expect.anything());
    expect(Boolean(screen.queryByTestId("sample-card"))).toBe(mode === "test");
  });

  it("a sample card fills the form but can never be saved", async () => {
    reader("test", async () => CARD);
    show(<CustomerFormDialog open inline onClose={vi.fn()} />);
    fireEvent.click(await screen.findByTestId("sample-card"));
    await waitFor(() => expect(value("First name")).toBe("Kamal"));
    type("Phone", "0770000000");
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    fireEvent.submit(document.getElementById("customer-form")!);
    await act(async () => {});
    expect(h.post).not.toHaveBeenCalledWith("/customers", expect.anything());
  });

  it("types on while photos go up; Save waits for them, and a failed send can be sent again", async () => {
    let arrive!: (v: any) => void, fail!: (e: any) => void;
    reader("off", async () => CARD);
    const old = h.post.getMockImplementation()!;
    h.post.mockImplementation((url: string, ...rest: any[]) => (url === "/customers/photos" ? new Promise((a, b) => { arrive = a; fail = b; }) : old(url, ...rest)));
    show(<CustomerFormDialog open inline onClose={vi.fn()} />);
    await takeBoth();
    expect(screen.queryByTestId("camera-screen")).toBeNull();
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await act(async () => fail(new Error("Network")));
    expect(await screen.findByText(/No connection/)).toBeInTheDocument();
    expect(h.post).not.toHaveBeenCalledWith("/customers", expect.anything());
    fireEvent.click(screen.getByRole("button", { name: "Send again" }));
    await waitFor(() => expect(screen.getByTestId("photos-going-up")).toHaveTextContent("Sending"));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await act(async () => arrive({ data: { photos: [{ photo_id: 1, kind: "id_front" }, { photo_id: 2, kind: "id_back" }] } }));
    await waitFor(() => expect(h.post).toHaveBeenCalledWith("/customers", expect.objectContaining({ photo_ids: [1, 2] })));
  });
});
