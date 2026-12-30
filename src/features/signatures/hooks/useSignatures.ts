// features/signatures/hooks/useSignatures.ts
//
// React Query bindings for signature endpoints + a socket-listener helper
// hook that pushes signature:captured / signature:all-captured events into
// the active capture session cache so the POS dialog updates in real time.
import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSocket, connectSocket } from '@/lib/socket';
import {
  createSignatureRequest,
  getSignatureSession,
  submitSignature,
  cancelSignatureRequest,
  listInvoiceSignatures,
  setOperatorSignature,
  deleteOperatorSignature,
  getRentalTerms,
  updateRentalTerms,
  mintPairingCode,
  getPairingCodePreview,
  claimPairingCode,
  getDeviceStatus,
  getDevicePendingSignatures,
  listMyDevices,
  unpairDevice,
} from '../api/signatureApi';
import type { DeviceCapabilityMap, SignatureCheckpoint, SignatureRole } from '@geargrid/contracts';

export const useCreateSignatureRequest = () =>
  useMutation({
    mutationFn: (vars: {
      invoiceId: number;
      checkpoint: SignatureCheckpoint;
      required_roles: SignatureRole[];
      expires_in_minutes?: number;
    }) =>
      createSignatureRequest(vars.invoiceId, {
        checkpoint: vars.checkpoint,
        required_roles: vars.required_roles,
        expires_in_minutes: vars.expires_in_minutes,
      }),
  });

export const useCancelSignatureRequest = () =>
  useMutation({ mutationFn: (token: string) => cancelSignatureRequest(token) });

// Public hook — token-authed. Asks again now and then, for when the live message
// does not come (weak line, strict wifi). `every` is short on the counter while it
// waits for a signature; the phone only needs to notice a cancelled request.
export const useSignatureSession = (token: string | null, { every = 15_000 }: { every?: number } = {}) =>
  useQuery({
    queryKey: ['signatures', 'session', token],
    queryFn: () => getSignatureSession(token!),
    enabled: !!token,
    refetchInterval: every,
    retry: 1,
  });

export const useSubmitSignature = (token: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof submitSignature>[1]) => submitSignature(token, body),
    // No answer at all means the line dropped for a moment: send it again, so the person does not
    // have to press again. If the first one did arrive, the server says "already signed" (409).
    retry: (tries, err: any) => tries < 2 && 'status' in err && err.status === undefined,
    retryDelay: 500,
    // The answer already says who has signed and who is left: no second trip to ask.
    onSuccess: (result, body) => {
      qc.setQueryData<Awaited<ReturnType<typeof getSignatureSession>>>(['signatures', 'session', token], (old) =>
        old && {
          ...old,
          status: result.status,
          pending_roles: result.pending_roles,
          captured_roles: [
            ...old.captured_roles.filter((r) => r.role !== body.role),
            { role: body.role, signatory_name: body.signatory_name, captured_at: new Date().toISOString() },
          ],
        },
      );
    },
  });
};

export const useInvoiceSignatures = (invoiceId: number | null) =>
  useQuery({
    queryKey: ['signatures', 'byInvoice', invoiceId],
    queryFn: () => listInvoiceSignatures(invoiceId!),
    enabled: !!invoiceId,
    staleTime: 60_000,
  });

export const useSetOperatorSignature = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (image_data_url: string) => setOperatorSignature(image_data_url),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me', 'profile'] }),
  });
};

export const useDeleteOperatorSignature = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => deleteOperatorSignature(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me', 'profile'] }),
  });
};

export const useRentalTerms = () =>
  useQuery({ queryKey: ['config', 'rental-terms'], queryFn: getRentalTerms });

export const useUpdateRentalTerms = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (markdown: string) => updateRentalTerms(markdown),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['config', 'rental-terms'] }),
  });
};

// ── Device pairing ──────────────────────────────────────────────────────

export const useMintPairingCode = () =>
  useMutation({
    mutationFn: (body?: { requested_capabilities?: DeviceCapabilityMap }) => mintPairingCode(body),
  });

export const usePairingCodePreview = (code: string | null) =>
  useQuery({
    queryKey: ['devices', 'pair-preview', code],
    queryFn: () => getPairingCodePreview(code!),
    enabled: !!code && code.length === 7,
    retry: false,
  });

export const useClaimPairingCode = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Parameters<typeof claimPairingCode>[0]) => claimPairingCode(body),
    onSuccess: (data, vars) => {
      // Seed the status cache the moment claim succeeds. Without this,
      // DeviceHomePage reads the stale `paired: false` cached by
      // PairDevicePage's own earlier useDeviceStatus call and bounces the
      // phone right back to /pair before the next 30s refetch can run.
      qc.setQueryData(['devices', 'status', vars.device_id], {
        paired: true,
        device_status: data.status ?? 'ACTIVE',
        operator: data.operator,
        tenant: data.tenant,
      });
      // Also prime the pending list to empty so DeviceHomePage doesn't flash
      // the pending-request auto-navigate from a leftover cache entry.
      qc.setQueryData(['devices', 'pending', vars.device_id], { pending: [] });
    },
  });
};

// Public: phone calls on launch to decide "show pairing input" vs "redirect
// to device home". Polls every 15s as a backstop while sitting on the
// pairing screen.
export const useDeviceStatus = (device_id: string | null, options?: { refetchInterval?: number }) =>
  useQuery({
    queryKey: ['devices', 'status', device_id],
    queryFn: () => getDeviceStatus(device_id!),
    enabled: !!device_id,
    refetchInterval: options?.refetchInterval,
    retry: 1,
  });

// Public: phone polls while on device home. 3-second interval is cheap on
// bandwidth and gives perceived-instant UX for the operator who taps
// "Request signatures" on the POS.
export const useDevicePendingSignatures = (
  device_id: string | null,
  options?: { enabled?: boolean; refetchInterval?: number },
) =>
  useQuery({
    queryKey: ['devices', 'pending', device_id],
    queryFn: () => getDevicePendingSignatures(device_id!),
    enabled: !!device_id && (options?.enabled ?? true),
    refetchInterval: options?.refetchInterval ?? 3_000,
    retry: 1,
  });

export const useMyDevices = () =>
  useQuery({
    queryKey: ['me', 'devices'],
    queryFn: () => listMyDevices(),
    staleTime: 60_000,
  });

export const useUnpairDevice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (operator_device_id: number) => unpairDevice(operator_device_id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me', 'devices'] }),
  });
};

// ─────────────────────────────────────────────────────────────────────────
// Socket subscription — the POS uses this to react the moment a signature
// is submitted on a phone. Backend emits to tenant:<db>:user:<userId>, which
// our socket.io server joins automatically on handshake.
// ─────────────────────────────────────────────────────────────────────────
export const useSignatureSocketEvents = ({
  invoiceId,
  requestId,
  onCaptured,
  onAllCaptured,
  onCancelled,
}: {
  /** Listen for this bill; null while there is nothing to wait for. */
  invoiceId: number | null;
  /** The one request to listen for, when the server has told its number. */
  requestId: number | null;
  onCaptured?: (payload: {
    request_id: number;
    role: SignatureRole;
    signatory_name: string;
    image_url: string;
    pending_roles: SignatureRole[];
  }) => void;
  onAllCaptured?: (payload: { request_id: number; invoice_id: number }) => void;
  onCancelled?: (payload: { request_id: number }) => void;
}) => {
  useEffect(() => {
    if (!invoiceId) return;
    connectSocket();
    const socket = getSocket();

    const ours = (payload: any) => (requestId ? payload?.request_id === requestId : payload?.invoice_id === invoiceId);
    const captured = (payload: any) => {
      if (ours(payload)) onCaptured?.(payload);
    };
    const allCaptured = (payload: any) => {
      if (ours(payload)) onAllCaptured?.(payload);
    };
    const cancelled = (payload: any) => {
      if (ours(payload)) onCancelled?.(payload);
    };

    socket.on('signature:captured', captured);
    socket.on('signature:all-captured', allCaptured);
    socket.on('signature:cancelled', cancelled);

    return () => {
      socket.off('signature:captured', captured);
      socket.off('signature:all-captured', allCaptured);
      socket.off('signature:cancelled', cancelled);
    };
  }, [invoiceId, requestId, onCaptured, onAllCaptured, onCancelled]);
};
