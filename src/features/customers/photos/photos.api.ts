import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { connectSocket, getSocket } from "@/lib/socket";
import { getPublicDeviceHeaders } from "@/features/signatures/lib/deviceId";

export type PhotoKind = "id_front" | "id_back" | "other";
export type ShotField = "front" | "back" | "other";
export type CaptureMode = "id" | "extra";

export interface CustomerPhoto {
  photo_id: number;
  kind: PhotoKind;
  customer_id: number | null;
  taken_at: string;
}

export interface Shot {
  field: ShotField;
  blob: Blob;
}

export interface CustomerPhotoRequest {
  token: string;
  kind: "equipment" | CaptureMode;
  label: string | null;
  status: "PENDING" | "COMPLETED" | "EXPIRED" | "CANCELLED";
  photos?: CustomerPhoto[];
}

const formOf = (shots: Shot[]) => {
  const form = new FormData();
  for (const s of shots) form.append(s.field, s.blob, s.blob.type === "image/webp" ? "photo.webp" : "photo.jpg");
  return form;
};
// Multipart makes axios pass the form through instead of turning it into JSON.
const uploadOptions = (onProgress?: (pct: number) => void) => ({
  headers: { "Content-Type": "multipart/form-data" } as Record<string, string>,
  timeout: 120_000,
  onUploadProgress: (e: any) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
});

/** From this device. Without a customer the photos wait until the customer is saved. */
export const uploadCustomerPhotos = async (customerId: number | null, shots: Shot[], onProgress?: (pct: number) => void): Promise<CustomerPhoto[]> =>
  ((await api.post(customerId ? `/customers/${customerId}/photos` : "/customers/photos", formOf(shots), uploadOptions(onProgress))) as any).data.photos;

/** From the paired phone, for a request made at the counter. */
export const sendPhotosFromPhone = (deviceId: string, token: string, shots: Shot[], onProgress?: (pct: number) => void) => {
  const options = uploadOptions(onProgress);
  return api.post(`/public/devices/${encodeURIComponent(deviceId)}/photo-requests/${encodeURIComponent(token)}/customer-photos`, formOf(shots), { ...options, headers: { ...options.headers, ...getPublicDeviceHeaders() } });
};

export const askPhone = async (body: { kind: CaptureMode; customer_id?: number | null; label?: string }): Promise<CustomerPhotoRequest> =>
  ((await api.post("/customers/photo-requests", body)) as any).data;
export const cancelAskPhone = (token: string) => api.delete(`/customers/photo-requests/${encodeURIComponent(token)}`);
export const attachPhotos = (customerId: number, photoIds: number[]) => api.post(`/customers/${customerId}/photos/attach`, { photo_ids: photoIds });
export const deletePhoto = (photoId: number) => api.delete(`/customers/photos/${photoId}`);

/** Watches a phone request: the live message is instant, asking every 2 seconds covers a weak line. */
export const usePhoneRequest = (token: string | null) => {
  const client = useQueryClient();
  useEffect(() => {
    if (!token) return;
    connectSocket();
    const socket = getSocket();
    const captured = (p: any) => p?.token === token && void client.invalidateQueries({ queryKey: ["customer-photo-request", token] });
    socket.on("photo:captured", captured);
    return () => void socket.off("photo:captured", captured);
  }, [token, client]);
  return useQuery({
    queryKey: ["customer-photo-request", token],
    queryFn: async (): Promise<CustomerPhotoRequest> => ((await api.get(`/customers/photo-requests/${encodeURIComponent(token!)}`)) as any).data,
    enabled: !!token,
    refetchInterval: (q) => (q.state.data && q.state.data.status !== "PENDING" ? false : 2000),
    retry: 1,
  });
};

export const customerPhotosKey = (customerId: number) => ["customer-photos", customerId] as const;
export const useCustomerPhotos = (customerId: number | null | undefined) =>
  useQuery({
    queryKey: customerPhotosKey(customerId || 0),
    queryFn: async (): Promise<CustomerPhoto[]> => ((await api.get(`/customers/${customerId}/photos`)) as any)?.data?.photos ?? [],
    enabled: !!customerId,
    staleTime: 5 * 60_000,
  });

/** The picture itself. It is private, so it is fetched signed in and never has a public address. */
export const usePhotoUrl = (photoId: number) => {
  const { data, isError } = useQuery({
    queryKey: ["customer-photo-file", photoId],
    queryFn: async () => (await api.get(`/customers/photos/${photoId}/file`, { responseType: "blob" })) as unknown as Blob,
    staleTime: Infinity,
    gcTime: 5 * 60_000,
  });
  const url = useMemo(() => (data instanceof Blob ? URL.createObjectURL(data) : null), [data]);
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);
  return { url, isError };
};
