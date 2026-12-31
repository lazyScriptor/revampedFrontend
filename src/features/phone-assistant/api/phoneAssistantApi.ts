import { z } from "zod";
import { callContract } from "@/lib/callContract";
import {
  SearchPhoneContactsContract,
  UsePhoneContactContract,
  UnpairSelfDeviceContract,
  GetPushSettingsContract,
  UpdatePushSettingsContract,
  SendPushTestContract,
  GetMyPushPreferencesContract,
  UpdateMyPushPreferencesContract,
  GetDevicePushPreferencesContract,
  UpdateDevicePushPreferencesContract,
  GetCallByIdContract,
  ListCallsContract,
  RotateDeviceTokenContract,
  ListShopDevicesContract,
  UpdateShopDeviceContract,
  SetShopDeviceStatusContract,
  WipeShopDeviceContract,
  TestShopDevicePushContract,
  GetShopDeviceAuditContract,
  GetPhoneAssistantPolicyContract,
  UpdatePhoneAssistantPolicyContract,
  GetDevicePolicyContract,
  PatchPhoneAssistantPolicyContract,
  GetPushTemplatesContract,
  PutPushTemplateContract,
  DeletePushTemplateContract,
  PreviewPushTemplateContract,
  SendCallScreenSampleContract,
  SendPushTemplateTestContract,
  UpdateDeviceSettingsContract,
  DeleteDeviceContactsContract,
  DeleteDeviceCallsContract,
  PostDeviceCallNoteContract,
  PostStaffCallNoteContract,
  ListMissedCallsContract,
  ListDeviceMissedCallsContract,
  MarkCallHandledContract,
  MarkDeviceCallHandledContract,
  ListFollowUpsContract,
  ListDeviceFollowUpsContract,
  UpdateFollowUpContract,
  UpdateDeviceFollowUpContract,
  type CustomerBrief,
  type ContactMatchLite,
  type PushSettingsPayload,
  type PushEventCatalogEntry,
  type UserPushPreferenceItem,
  type UserPushPreferenceUpdate,
  type ShopDeviceItem,
  type DeviceAuditLogItem,
  type PhoneAssistantPolicy,
  type DeviceStatus,
  type ContactSyncMode,
  type CallLoggingScope,
  type ContactSyncPolicy,
  type CallLoggingPolicy,
  type AfterCallCardPolicy,
  type CallNoteRecord,
  type CreateCallNoteBody,
  type MissedCallItem,
  type FollowUpItem,
  type UpdateFollowUpBody,
  type BriefProfile,
  type BriefLockScreenMode,
  type BriefAmountMode,
  type OverlayPolicy,
  type UnknownCallerMode,
  type SharedNumberMode,
  type PushDeliveryMode,
  type UserPersonalQuietHours,
  type DevicePolicyResponse,
  type CallScreen,
  type PushTemplate,
} from "@geargrid/contracts";
import { callDeviceContract, deviceApi } from "../lib/nativeBridge";

export interface PhoneContactMatch extends ContactMatchLite {
  operator_device_id: number;
  device_label: string | null;
  raw_phone: string | null;
}

export interface UsePhoneContactResult {
  contact_id: number;
  first_name: string;
  last_name: string;
  phone_number: string;
}

export async function searchPhoneContacts(
  search: string,
  limit = 10,
): Promise<PhoneContactMatch[]> {
  const data = await callContract(SearchPhoneContactsContract, {
    query: { search, limit },
  });
  return (data.contacts ?? []) as PhoneContactMatch[];
}

export async function usePhoneContact(
  contactId: number,
  phone: string,
): Promise<UsePhoneContactResult> {
  return callContract(UsePhoneContactContract, {
    params: { id: contactId },
    body: { phone },
  });
}

export async function unpairCurrentDevice(): Promise<{ unpaired: boolean }> {
  return callDeviceContract(UnpairSelfDeviceContract);
}

export interface GetPushSettingsResult {
  settings: PushSettingsPayload;
  catalog: PushEventCatalogEntry[];
}

export async function getPushSettings(): Promise<GetPushSettingsResult> {
  return callContract(GetPushSettingsContract);
}

export async function updatePushSettings(
  payload: PushSettingsPayload,
): Promise<{ settings: PushSettingsPayload }> {
  return callContract(UpdatePushSettingsContract, {
    body: payload,
  });
}

export async function sendPushTest(): Promise<{ reached: number }> {
  return callContract(SendPushTestContract);
}

export async function getMyPushPreferences(): Promise<{
  preferences: UserPushPreferenceItem[];
  quiet_hours?: UserPersonalQuietHours;
}> {
  return callContract(GetMyPushPreferencesContract);
}

export async function updateMyPushPreferences(
  preferences: UserPushPreferenceUpdate[],
  options?: { quiet_hours?: UserPersonalQuietHours },
): Promise<{
  preferences: UserPushPreferenceItem[];
  quiet_hours?: UserPersonalQuietHours;
}> {
  return callContract(UpdateMyPushPreferencesContract, {
    body: {
      preferences,
      ...(options?.quiet_hours ? { quiet_hours: options.quiet_hours } : {}),
    },
  });
}

export async function getDevicePushPreferences(): Promise<{
  preferences: UserPushPreferenceItem[];
  quiet_hours?: UserPersonalQuietHours;
  muted?: boolean;
}> {
  return callDeviceContract(GetDevicePushPreferencesContract);
}

export async function updateDevicePushPreferences(
  preferences: UserPushPreferenceUpdate[],
  options?: { quiet_hours?: UserPersonalQuietHours; muted?: boolean },
): Promise<{
  preferences: UserPushPreferenceItem[];
  quiet_hours?: UserPersonalQuietHours;
  muted?: boolean;
}> {
  return callDeviceContract(UpdateDevicePushPreferencesContract, {
    body: {
      preferences,
      ...(options?.quiet_hours ? { quiet_hours: options.quiet_hours } : {}),
      ...(options?.muted !== undefined ? { muted: options.muted } : {}),
    },
  });
}

export interface DeviceInvoiceItem {
  line_id?: number | null;
  name: string;
  quantity: number;
  borrow_date?: string | null;
  expected_return_date?: string | null;
  /** False when the line has no due date (its `expected_return_date` is then null). */
  has_due_date?: boolean;
  actual_return_date?: string | null;
  good_returned_qty?: number;
  defective_returned_qty?: number;
  line_status?: string;
  days_late?: number;
  line_total: number | null;
}

export interface DeviceInvoiceSaleLine {
  line_id?: number | null;
  name: string;
  quantity: number;
  unit?: string | null;
  unit_price?: number | null;
  line_total: number | null;
  returned_qty?: number;
}

export interface DeviceInvoicePayment {
  payment_id?: number | null;
  amount: number | null;
  method: string;
  payment_date: string | null;
  entered_at: string | null;
  staff_name?: string | null;
  is_voided?: boolean;
  is_refund?: boolean;
  settlement_id?: number | null;
}

export interface DeviceInvoiceCall {
  call_id: number;
  started_at: string | null;
  duration_seconds: number;
  direction: string;
  outcome?: string | null;
  result?: string | null;
  note?: string | null;
  staff_name?: string | null;
}

export interface DeviceInvoiceHistoryItem {
  id: string;
  source: "activity" | "trace";
  type: string;
  sentence_en: string;
  sentence_si: string;
  occurred_at: string;
  actor_name?: string | null;
  risk?: "high" | "normal";
  checked_at?: string | null;
  checked_by_name?: string | null;
}

export interface DeviceInvoiceSummary {
  invoice_id: number;
  invoice_number: string;
  status: string;
  is_deleted?: boolean;
  bill_kind?: "rental" | "sale" | "mixed";
  issued_at: string;
  created_at?: string;
  backdated_days?: number;
  can_see_money?: boolean;
  customer: {
    customer_id: number | null;
    name: string;
    phone: string | null;
    is_walk_in?: boolean;
    id_card_status?: number;
  };
  items: DeviceInvoiceItem[];
  sale_lines?: DeviceInvoiceSaleLine[];
  total_amount: number | null;
  paid_amount: number | null;
  balance_due: number | null;
  rent_amount?: number | null;
  items_amount?: number | null;
  hardware_amount?: number | null;
  transport_fee?: number | null;
  discount_amount?: number | null;
  discount_reason_key?: string | null;
  discount_reason_note?: string | null;
  late_fees?: number | null;
  returned_amount?: number | null;
  payments?: DeviceInvoicePayment[];
  settlement_id?: number | null;
  calls?: DeviceInvoiceCall[];
  history?: DeviceInvoiceHistoryItem[];
  issued_by: string | null;
}

export async function getDeviceInvoice(
  invoiceId: number,
): Promise<DeviceInvoiceSummary> {
  const res = await deviceApi.get<{ status: string; data: DeviceInvoiceSummary }>(
    `/device/invoices/${encodeURIComponent(String(invoiceId))}`,
  );
  return (res as any)?.data ?? (res as any);
}

export interface CallRecord {
  call_id: number;
  operator_device_id: number;
  client_call_id: string;
  phone_e164: string | null;
  raw_number: string | null;
  direction: "INCOMING" | "OUTGOING" | "MISSED";
  customer_id: number | null;
  contact_id: number | null;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number | null;
  device_label?: string | null;
  sim_label?: string | null;
  number_masked?: boolean;
  callback_handled_at?: string | null;
  notes?: CallNoteRecord[];
}

export interface CallDetailsResult {
  call: CallRecord;
  match: "customer" | "contact" | "none";
  brief?: CustomerBrief | null;
  contact?: ContactMatchLite | null;
}

export interface CallListItem extends CallRecord {
  customer_name?: string | null;
  contact_name?: string | null;
}

export interface CallListResult {
  calls: CallListItem[];
  total: number;
  page: number;
  limit: number;
}

export async function getCallById(callId: number): Promise<CallDetailsResult> {
  return callContract(GetCallByIdContract, {
    params: { id: callId },
  }) as Promise<CallDetailsResult>;
}

export async function listCalls(params?: {
  customer_id?: number;
  page?: number;
  limit?: number;
}): Promise<CallListResult> {
  return callContract(ListCallsContract, {
    query: params ?? {},
  }) as Promise<CallListResult>;
}

export async function rotateDeviceToken(): Promise<{
  device_token: string;
  expires_in_days: number;
}> {
  return callDeviceContract(RotateDeviceTokenContract, { body: {} });
}

// The released contract predates call recordings, and a response schema drops fields it doesn't
// list: without these two the console's "no call recordings received" warning never shows.
const shopDevicesData = ListShopDevicesContract.response.shape.data;
const ListShopDevicesWithRecordings: typeof ListShopDevicesContract = {
  ...ListShopDevicesContract,
  response: ListShopDevicesContract.response.extend({
    data: shopDevicesData.extend({
      devices: z.array(
        shopDevicesData.shape.devices.element.extend({
          last_recording_received_at: z.string().nullable().optional(),
          recording_missing_since: z.string().nullable().optional(),
        }),
      ),
    }),
  }),
};

export async function listShopDevices(status?: string): Promise<{
  devices: ShopDeviceItem[];
  counts: {
    total: number;
    pending: number;
    active: number;
    suspended: number;
    revoked: number;
  };
}> {
  return callContract(ListShopDevicesWithRecordings, {
    query: status ? { status } : undefined,
  });
}

export async function updateShopDevice(
  id: number,
  body: {
    device_label?: string | null;
    capabilities?: Record<string, boolean>;
    brief_profile_id?: string | null;
    muted?: boolean;
    contact_sync_mode?: ContactSyncMode;
    call_logging_scope?: CallLoggingScope;
    sim_filter?: string | null;
  },
): Promise<{ device: ShopDeviceItem }> {
  return callContract(UpdateShopDeviceContract, {
    params: { id },
    body,
  });
}

export async function setShopDeviceStatus(
  id: number,
  body: { status: DeviceStatus; reason?: string | null },
): Promise<{ device: ShopDeviceItem }> {
  return callContract(SetShopDeviceStatusContract, {
    params: { id },
    body,
  });
}

export async function wipeShopDevice(
  id: number,
  reason?: string | null,
): Promise<{ wiped: boolean; pushed: boolean }> {
  return callContract(WipeShopDeviceContract, {
    params: { id },
    body: reason !== undefined ? { reason } : {},
  });
}

export async function testShopDevicePush(
  id: number,
): Promise<{ sent: boolean; reason?: string | null }> {
  return callContract(TestShopDevicePushContract, {
    params: { id },
    body: {},
  });
}

export async function getShopDeviceAudit(
  id: number,
): Promise<{ logs: DeviceAuditLogItem[] }> {
  return callContract(GetShopDeviceAuditContract, {
    params: { id },
  });
}

export async function getPhoneAssistantPolicy(): Promise<{
  policy: PhoneAssistantPolicy;
}> {
  return callContract(GetPhoneAssistantPolicyContract);
}

export async function updatePhoneAssistantPolicy(
  body: Partial<PhoneAssistantPolicy>,
): Promise<{ policy: PhoneAssistantPolicy }> {
  return callContract(UpdatePhoneAssistantPolicyContract, {
    body,
  });
}

export async function getDevicePolicy(): Promise<DevicePolicyResponse> {
  return callDeviceContract(GetDevicePolicyContract);
}

export interface DeviceSettingsBody {
  muted?: boolean;
  contact_sync_mode?: ContactSyncMode;
  call_logging_scope?: CallLoggingScope;
  sim_filter?: string | null;
  notification_language?: "en" | "si" | "ta" | "si-Latn" | null;
  app_language?: "en" | "si" | "ta" | null;
  call_text_scale?: number | null;
  app_text_size?: "small" | "default" | "large" | "extra_large" | null;
  app_lock_enabled?: boolean;
}

export async function updateDeviceSettings(body: DeviceSettingsBody): Promise<{
  muted: boolean;
  contact_sync_mode: string;
  call_logging_scope: string;
  sim_filter: string | null;
  effective_capabilities: Record<string, boolean>;
  capability_reasons: Record<string, string | null>;
}> {
  return callDeviceContract(UpdateDeviceSettingsContract, { body });
}

/** Partial policy edits by path, so settings tabs never overwrite one another. */
export async function patchPhoneAssistantPolicy(
  updates: Array<{ path: string; value: unknown }>,
): Promise<{ policy: PhoneAssistantPolicy }> {
  return callContract(PatchPhoneAssistantPolicyContract, { body: { updates } });
}

export async function getPushTemplates() {
  return callContract(GetPushTemplatesContract);
}

export async function savePushTemplate(
  eventKey: string,
  language: PushTemplate["language"],
  body: { title: string; body: string; title_private?: string | null; body_private?: string | null },
): Promise<{ template: PushTemplate }> {
  return callContract(PutPushTemplateContract, {
    params: { event_key: eventKey, language },
    body,
  });
}

export async function resetPushTemplate(eventKey: string, language: PushTemplate["language"]) {
  return callContract(DeletePushTemplateContract, { params: { event_key: eventKey, language } });
}

export async function previewPushTemplate(body: {
  event_key: string;
  language: PushTemplate["language"];
  title: string;
  body: string;
  title_private?: string | null;
  body_private?: string | null;
}) {
  return callContract(PreviewPushTemplateContract, { body });
}

export async function sendPushTemplateTest(body: {
  event_key: string;
  language: PushTemplate["language"];
  title: string;
  body: string;
  title_private?: string | null;
  body_private?: string | null;
  private?: boolean;
}) {
  return callContract(SendPushTemplateTestContract, { body });
}

export async function sendCallScreenSample(profileId?: string): Promise<{ reached: number }> {
  return callContract(SendCallScreenSampleContract, { body: profileId ? { profile_id: profileId } : {} });
}

export async function deleteDeviceContacts(): Promise<{ deleted: number }> {
  return callDeviceContract(DeleteDeviceContactsContract);
}

export async function deleteDeviceCalls(): Promise<{ deleted: number }> {
  return callDeviceContract(DeleteDeviceCallsContract);
}

export async function createStaffCallNote(
  callId: number,
  body: CreateCallNoteBody,
): Promise<{ note: CallNoteRecord }> {
  return callContract(PostStaffCallNoteContract, {
    params: { id: callId },
    body,
  });
}

export async function createDeviceCallNote(
  clientCallId: string,
  body: CreateCallNoteBody,
): Promise<{ note: CallNoteRecord }> {
  return callDeviceContract(PostDeviceCallNoteContract, {
    params: { client_call_id: clientCallId },
    body,
  });
}

export async function listMissedCalls(limit = 50): Promise<{ items: MissedCallItem[] }> {
  return callContract(ListMissedCallsContract, {
    query: { limit },
  });
}

export async function listDeviceMissedCalls(limit = 50): Promise<{ items: MissedCallItem[] }> {
  return callDeviceContract(ListDeviceMissedCallsContract, {
    query: { limit },
  });
}

export async function markCallHandled(
  callId: number,
): Promise<{ call_id: number; callback_handled_at: string }> {
  return callContract(MarkCallHandledContract, {
    params: { id: callId },
    body: {},
  });
}

export async function markDeviceCallHandled(
  callId: number,
): Promise<{ call_id: number; callback_handled_at: string }> {
  return callDeviceContract(MarkDeviceCallHandledContract, {
    params: { id: callId },
    body: {},
  });
}

export async function listFollowUps(params?: {
  status?: "pending" | "done" | "all";
  customer_id?: number;
  limit?: number;
}): Promise<{ items: FollowUpItem[] }> {
  return callContract(ListFollowUpsContract, {
    query: params ?? { status: "pending" },
  });
}

export async function listDeviceFollowUps(params?: {
  status?: "pending" | "done" | "all";
  customer_id?: number;
  limit?: number;
}): Promise<{ items: FollowUpItem[] }> {
  return callDeviceContract(ListDeviceFollowUpsContract, {
    query: params ?? { status: "pending" },
  });
}

export async function updateFollowUp(
  noteId: number,
  body: UpdateFollowUpBody,
): Promise<{ follow_up: FollowUpItem }> {
  return callContract(UpdateFollowUpContract, {
    params: { id: noteId },
    body,
  });
}

export async function updateDeviceFollowUp(
  noteId: number,
  body: UpdateFollowUpBody,
): Promise<{ follow_up: FollowUpItem }> {
  return callDeviceContract(UpdateDeviceFollowUpContract, {
    params: { id: noteId },
    body,
  });
}

export type {
  CustomerBrief,
  ContactMatchLite,
  PushSettingsPayload,
  PushEventCatalogEntry,
  UserPushPreferenceItem,
  UserPushPreferenceUpdate,
  DeviceInvoiceSummary,
  ShopDeviceItem,
  DeviceAuditLogItem,
  PhoneAssistantPolicy,
  DeviceStatus,
  ContactSyncMode,
  CallLoggingScope,
  ContactSyncPolicy,
  CallLoggingPolicy,
  AfterCallCardPolicy,
  CallNoteRecord,
  CreateCallNoteBody,
  MissedCallItem,
  FollowUpItem,
  UpdateFollowUpBody,
  BriefProfile,
  BriefLockScreenMode,
  BriefAmountMode,
  OverlayPolicy,
  UnknownCallerMode,
  SharedNumberMode,
  PushDeliveryMode,
  UserPersonalQuietHours,
  DevicePolicyResponse,
  CallScreen,
  PushTemplate,
};
