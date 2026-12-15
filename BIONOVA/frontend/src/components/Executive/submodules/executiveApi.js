// ==========================================================================
// BioNova Executive Overview Module - Centralized Live API Service
// ==========================================================================
import { apiGet, apiPost, apiPut, apiDelete } from "../../../utils/api";

// 1. Expansion Pipeline
export async function getPipelineProjects() {
  return await apiGet("/api/executive/pipeline") || [];
}
export async function savePipelineProject(project, id = null) {
  // On create the server assigns the project code authoritatively (DB max
  // sequence); never send a client-preview code that could collide.
  const payload = !id ? { ...project, id: null, projectCode: null } : project;
  return id ? await apiPut(`/api/executive/pipeline/${id}`, payload) : await apiPost("/api/executive/pipeline", payload);
}
export async function deletePipelineProject(id) {
  return await apiDelete(`/api/executive/pipeline/${id}`);
}

// 2. Budget Variance Items
export async function getBudgetItems() {
  return await apiGet("/api/executive/budget") || [];
}
export async function saveBudgetItem(item, id = null) {
  // Server assigns costCenterCode on create (DB max sequence).
  const payload = !id ? { ...item, id: null, costCenterCode: null } : item;
  return id ? await apiPut(`/api/executive/budget/${id}`, payload) : await apiPost("/api/executive/budget", payload);
}
export async function deleteBudgetItem(id) {
  return await apiDelete(`/api/executive/budget/${id}`);
}

// 3. Multi-Stream Revenue
// The backend stores a numeric DB id plus a separate invoiceCode
// (e.g. REV-INV-2026-123). Display the full invoiceCode as `id` and keep the
// numeric id in `dbId` for PUT/DELETE — otherwise the UI shows the bare
// numeric id, truncating the complete Invoice ID to a few digits.
function normalizeRevenueRecord(res) {
  if (!res || typeof res !== "object") return res;
  if (res.invoiceCode) return { ...res, dbId: res.id, id: res.invoiceCode };
  return res;
}
export async function getRevenueRecords() {
  const data = await apiGet("/api/executive/revenue") || [];
  return Array.isArray(data) ? data.map(normalizeRevenueRecord) : data;
}
export async function saveRevenueRecord(record, id = null) {
  const dbId = id ?? record?.dbId ?? (typeof record?.id === "number" ? record.id : null);
  const invoiceCode = record?.invoiceCode || (typeof record?.id === "string" ? record.id : undefined);
  const payload = { ...record, id: dbId, ...(invoiceCode ? { invoiceCode } : {}) };
  delete payload.dbId;
  const res = dbId ? await apiPut(`/api/executive/revenue/${dbId}`, payload) : await apiPost("/api/executive/revenue", payload);
  return normalizeRevenueRecord(res && invoiceCode && !res.invoiceCode ? { ...res, invoiceCode } : res);
}
export async function deleteRevenueRecord(id) {
  return await apiDelete(`/api/executive/revenue/${id}`);
}

// Generic code-as-id normalization (mirrors normalizeRevenueRecord):
// display id = business code, dbId = numeric PK for PUT/DELETE.
function normalizeCodedRecord(res, codeField) {
  if (!res || typeof res !== "object") return res;
  const code = res[codeField];
  if (code) return { ...res, dbId: res.id, id: code };
  return res;
}
function saveCodedRecord(record, id, codeField, path) {
  const dbId = id ?? record?.dbId ?? (typeof record?.id === "number" ? record.id : null);
  const code = record?.[codeField] || (typeof record?.id === "string" ? record.id : undefined);
  const payload = { ...record, id: dbId, ...(code ? { [codeField]: code } : {}) };
  delete payload.dbId;
  return dbId ? apiPut(`${path}/${dbId}`, payload) : apiPost(path, payload);
}
async function normalizeCodedList(promise, codeField) {
  const data = await promise || [];
  return Array.isArray(data) ? data.map(r => normalizeCodedRecord(r, codeField)) : data;
}

// 4. Compliance & ESG Registry
export async function getComplianceRecords() {
  return normalizeCodedList(apiGet("/api/executive/compliance"), "complianceCode");
}
export async function saveComplianceRecord(record, id = null) {
  const res = await saveCodedRecord(record, id, "complianceCode", "/api/executive/compliance");
  return normalizeCodedRecord(res, "complianceCode");
}
export async function deleteComplianceRecord(id) {
  return await apiDelete(`/api/executive/compliance/${id}`);
}

// 5. Treasury Sourcing / Facilities
export async function getFundingSources() {
  return normalizeCodedList(apiGet("/api/executive/treasury"), "facilityCode");
}
export async function saveFundingSource(source, id = null) {
  const res = await saveCodedRecord(source, id, "facilityCode", "/api/executive/treasury");
  return normalizeCodedRecord(res, "facilityCode");
}
export async function deleteFundingSource(id) {
  return await apiDelete(`/api/executive/treasury/${id}`);
}

// 6. Escrow Financing Accounts
export async function getEscrowAccounts() {
  return normalizeCodedList(apiGet("/api/executive/escrow"), "escrowCode");
}
export async function saveEscrowAccount(account, id = null) {
  const res = await saveCodedRecord(account, id, "escrowCode", "/api/executive/escrow");
  return normalizeCodedRecord(res, "escrowCode");
}
export async function deleteEscrowAccount(id) {
  return await apiDelete(`/api/executive/escrow/${id}`);
}

// 7. Executive Alerts Feed
export async function getExecutiveAlerts() {
  return normalizeCodedList(apiGet("/api/executive/alerts"), "alertCode");
}
export async function saveExecutiveAlert(alert, id = null) {
  const res = await saveCodedRecord(alert, id, "alertCode", "/api/executive/alerts");
  return normalizeCodedRecord(res, "alertCode");
}
export async function resolveExecutiveAlert(id) {
  return await apiPut(`/api/executive/alerts/${id}/resolve`, {});
}
export async function deleteExecutiveAlert(id) {
  return await apiDelete(`/api/executive/alerts/${id}`);
}

// 8. Cockpit & Capex Analytics KPIs
export async function getCockpitKpis(plantLocation = "") {
  const query = plantLocation ? `?plantLocation=${encodeURIComponent(plantLocation)}` : "";
  return await apiGet(`/api/executive/cockpit-kpis${query}`) || {};
}

