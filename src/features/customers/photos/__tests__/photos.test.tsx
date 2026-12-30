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
});
