// ==========================================================================
// BioNova Executive Overview Module - Centralized Live API Service
// ==========================================================================
import { apiGet, apiPost, apiPut, apiDelete } from "../../../utils/api";

// 1. Expansion Pipeline
export async function getPipelineProjects() {
  return await apiGet("/api/executive/pipeline") || [];
}
export async function savePipelineProject(project, id = null) {
  const payload = !id && project && typeof project.id === "string" && isNaN(Number(project.id)) ? { ...project, id: null, projectCode: project.projectCode || project.id } : project;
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
  const payload = !id && item && typeof item.id === "string" && isNaN(Number(item.id)) ? { ...item, id: null, budgetCode: item.budgetCode || item.id } : item;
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

// 4. Compliance & ESG Registry
export async function getComplianceRecords() {
  return await apiGet("/api/executive/compliance") || [];
}
export async function saveComplianceRecord(record, id = null) {
  const payload = !id && record && typeof record.id === "string" && isNaN(Number(record.id)) ? { ...record, id: null, complianceCode: record.complianceCode || record.id } : record;
  return id ? await apiPut(`/api/executive/compliance/${id}`, payload) : await apiPost("/api/executive/compliance", payload);
}
export async function deleteComplianceRecord(id) {
  return await apiDelete(`/api/executive/compliance/${id}`);
}

// 5. Treasury Sourcing / Facilities
export async function getFundingSources() {
  return await apiGet("/api/executive/treasury") || [];
}
export async function saveFundingSource(source, id = null) {
  const payload = !id && source && typeof source.id === "string" && isNaN(Number(source.id)) ? { ...source, id: null, facilityCode: source.facilityCode || source.id } : source;
  return id ? await apiPut(`/api/executive/treasury/${id}`, payload) : await apiPost("/api/executive/treasury", payload);
}
export async function deleteFundingSource(id) {
  return await apiDelete(`/api/executive/treasury/${id}`);
}

// 6. Escrow Financing Accounts
export async function getEscrowAccounts() {
  return await apiGet("/api/executive/escrow") || [];
}
export async function saveEscrowAccount(account, id = null) {
  const payload = !id && account && typeof account.id === "string" && isNaN(Number(account.id)) ? { ...account, id: null, escrowCode: account.escrowCode || account.id } : account;
  return id ? await apiPut(`/api/executive/escrow/${id}`, payload) : await apiPost("/api/executive/escrow", payload);
}
export async function deleteEscrowAccount(id) {
  return await apiDelete(`/api/executive/escrow/${id}`);
}

// 7. Executive Alerts Feed
export async function getExecutiveAlerts() {
  return await apiGet("/api/executive/alerts") || [];
}
export async function saveExecutiveAlert(alert, id = null) {
  const payload = !id && alert && typeof alert.id === "string" && isNaN(Number(alert.id)) ? { ...alert, id: null, alertCode: alert.alertCode || alert.id } : alert;
  return id ? await apiPut(`/api/executive/alerts/${id}`, payload) : await apiPost("/api/executive/alerts", payload);
}
export async function resolveExecutiveAlert(id) {
  return await apiPut(`/api/executive/alerts/${id}/resolve`, {});
}
export async function deleteExecutiveAlert(id) {
  return await apiDelete(`/api/executive/alerts/${id}`);
}

// 8. Cockpit & Capex Analytics KPIs
export async function getCockpitKpis() {
  return await apiGet("/api/executive/cockpit-kpis") || {};
}

