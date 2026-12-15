import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { validateIndianMobile } from "../../../utils/validation";
import { formatDateDDMMYYYY } from "../../../utils/dateFormat";
import {
  Calendar,
  Clock,
  Plus,
  CheckCircle2,
  XCircle,
  Building,
  UserCheck,
  MapPin,
  Bell,
  Search,
  X,
  ArrowLeft,
  Save
} from "lucide-react";
import {
  STORAGE_KEYS,
  INITIAL_APPOINTMENTS,
  getStoredData,
  saveStoredData,
  fetchLiveVisitorData,
  apiCreateAppointment,
  apiUpdateAppointment
} from "./visitorData";
import { extractApiErrorMessage } from "../../../utils/api";
import { fetchActivePlants, getUserPlantScope, filterRecordsByPlant } from "../../../utils/plantContext";
import { BionovaAlertBanner, BionovaConfirmDialog, useBionovaDialogs } from "../../Common/BionovaDialogs.jsx";

const parseAppointmentTime = (value) => {
  const match = String(value || "").trim().match(/^(0?[1-9]|1[0-2]):([0-5]\d)\s?(AM|PM)$/i);
  if (!match) return null;
  let hours = Number(match[1]) % 12;
  if (match[3].toUpperCase() === "PM") hours += 12;
  return hours * 60 + Number(match[2]);
};

const AppointmentManagement = ({ onNavigate }) => {
  const { confirmRequest, askConfirm, alertMessage, showAlert, clearAlert, handleConfirm, handleCancelConfirm } = useBionovaDialogs();
  const navigate = useNavigate();
  // Fall back to direct route navigation when no onNavigate prop is supplied,
  // so actions never throw (blank page) on a missing callback.
  const goToSubmodule = onNavigate || ((key) => navigate(`/visitor-management/${key}`));
  const plantScope = getUserPlantScope();
  const [plants, setPlants] = useState([]);
  const defaultPlant = plantScope.isPlantRestricted ? plantScope.userPltNm : "";

  const [appointments, setAppointments] = useState(() =>
    getStoredData(STORAGE_KEYS.APPOINTMENTS, INITIAL_APPOINTMENTS)
  );

  useEffect(() => {
    fetchLiveVisitorData(STORAGE_KEYS.APPOINTMENTS).catch(() => {});
    const loadPlants = () => fetchActivePlants().then(setPlants);
    loadPlants();
    window.addEventListener("plantsUpdated", loadPlants);
    const handleUpdate = () => {
      setAppointments(getStoredData(STORAGE_KEYS.APPOINTMENTS, INITIAL_APPOINTMENTS));
    };
    window.addEventListener("bionova_visitor_updated", handleUpdate);
    return () => {
      window.removeEventListener("bionova_visitor_updated", handleUpdate);
      window.removeEventListener("plantsUpdated", loadPlants);
    };
  }, []);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const [formData, setFormData] = useState({
    visitorName: "",
    organization: "",
    phone: "",
    hostEmployee: "",
    plantLocation: defaultPlant,
    scheduledDate: new Date().toISOString().slice(0, 10),
    scheduledTime: "",
    venue: "",
    type: "",
    status: "Confirmed",
    sendNotification: true
  });

  const handleCreateAppointment = async (e) => {
    e.preventDefault();
    if (!formData.visitorName.trim() || !formData.organization.trim() || !formData.hostEmployee.trim() || !formData.scheduledDate || !formData.scheduledTime.trim() || !formData.venue.trim() || !formData.type || !formData.plantLocation) {
      showAlert("Visitor, organization, host name, date, time slot, venue, appointment type, and plant facility are required.");
      return;
    }
    const slot = formData.scheduledTime.trim().match(/^(.+?)\s*-\s*(.+)$/);
    const slotStart = slot ? parseAppointmentTime(slot[1]) : null;
    const slotEnd = slot ? parseAppointmentTime(slot[2]) : null;
    if (slotStart === null || slotEnd === null || slotEnd <= slotStart) {
      showAlert("Select a valid appointment time slot, for example 11:00 AM - 01:00 PM.");
      return;
    }
    if (formData.scheduledDate < new Date().toISOString().slice(0, 10)) {
      showAlert("Scheduled Date cannot be in the past.");
      return;
    }
    const availablePlantNames = plants.map((plant) => plant.pltNm || plant.plantNm || plant.name);
    // Only enforce membership once plants have loaded (fails closed while
    // the async fetch is pending would block every early submit).
    if (plants.length > 0 && (plantScope.isPlantRestricted
      ? formData.plantLocation !== plantScope.userPltNm
      : !availablePlantNames.includes(formData.plantLocation))) {
      showAlert("Please select a valid Plant Facility.");
      return;
    }
    const phoneCheck = validateIndianMobile(formData.phone, { required: false });
    if (!phoneCheck.valid) {
      showAlert("Please enter a valid 10-digit Indian mobile number starting with 6-9 (no leading 0).");
      return;
    }

    // Server assigns aptCode authoritatively; await before navigating.
    const newApt = {
      ...formData,
      status: "Pending Approval"
    };
    try {
      const saved = await apiCreateAppointment(newApt);
      if (saved) setAppointments(prev => [saved, ...prev.filter(a => a.id !== saved.id)]);
    } catch (err) {
      showAlert(extractApiErrorMessage(err, "Failed to schedule appointment. Please try again."));
      return;
    }
    setFormData({
      visitorName: "",
      organization: "",
      phone: "",
      hostEmployee: "",
      plantLocation: defaultPlant,
      scheduledDate: new Date().toISOString().slice(0, 10),
      scheduledTime: "",
      venue: "",
      type: "",
      status: "Confirmed",
      sendNotification: true
    });
    setIsModalOpen(false);
    goToSubmodule("approvals");
  };

  const handleStatusChange = async (id, newStatus) => {
    const target = appointments.find((a) => a.id === id);
    if (!target || typeof target.id !== "number") return;
    try {
      const saved = await apiUpdateAppointment(target.id, { ...target, status: newStatus });
      setAppointments(prev => prev.map(a => (a.id === id ? (saved || { ...target, status: newStatus }) : a)));
    } catch (err) {
      showAlert(extractApiErrorMessage(err, "Failed to update appointment status. Please try again."));
    }
  };

  const scopedAppointments = plantScope.isPlantRestricted
    ? filterRecordsByPlant(appointments, (a) => a.plantLocation)
    : appointments;

  const filtered = scopedAppointments.filter(
    (a) =>
      String(a.visitorName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(a.organization || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(a.hostEmployee || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="vm-submodule-container">
      <BionovaAlertBanner message={alertMessage} onClose={clearAlert} />
      <BionovaConfirmDialog request={confirmRequest} onCancel={handleCancelConfirm} onConfirm={handleConfirm} />
      {/* Header */}
      <div className="vm-section-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "16px" }}>
        <p className="vm-section-desc" style={{ margin: 0, color: "#64748b", fontSize: "14px", flex: 1, minWidth: "260px" }}>
          Coordinate plant site visits, executive meetings, conference room bookings, and security passes.
        </p>
        {!isModalOpen && (
          <button onClick={() => setIsModalOpen(true)} className="vm-btn-primary text-xs" style={{ flexShrink: 0, marginLeft: "auto" }}>
            <Plus size={16} /> Schedule New Appointment
          </button>
        )}
      </div>

      {/* If isModalOpen is true, render Full-Page Form Card. Otherwise, render cards */}
      {isModalOpen ? (
        <div style={{
          backgroundColor: "#ffffff",
          borderRadius: "14px",
          border: "1px solid #e2e8f0",
          boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
          overflow: "hidden",
          marginTop: "10px"
        }}>
          {/* Form Header with Back Button */}
          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "20px 28px",
            borderBottom: "1px solid #e2e8f0",
            backgroundColor: "#fafbfc"
          }}>
            <div>
              <h2 style={{ fontSize: "20px", fontWeight: "700", color: "#0f172a", margin: 0, display: "flex", alignItems: "center", gap: "10px" }}>
                <Calendar size={22} color="#2563eb" />
                Schedule Visitor Appointment
              </h2>
              <p style={{ margin: "4px 0 0 0", fontSize: "13.5px", color: "#64748b" }}>
                Coordinate plant site visits, executive meetings, conference room bookings, and security passes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 16px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                backgroundColor: "#ffffff",
                color: "#475569",
                fontSize: "13px",
                fontWeight: "600",
                cursor: "pointer",
                transition: "all 0.2s ease"
              }}
            >
              <ArrowLeft size={16} /> Back to Appointments
            </button>
          </div>

          {/* Form Body */}
          <form onSubmit={handleCreateAppointment} style={{ padding: "28px" }}>
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "20px",
              marginBottom: "24px"
            }}>
        <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Visitor Name *
                </label>
                <input
                  type="text"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.visitorName}
                  onChange={(e) => setFormData({ ...formData, visitorName: e.target.value })}
                  placeholder="e.g. Ritu Singhal"
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Organization / Company *
                </label>
                <input
                  type="text"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.organization}
                  onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                  placeholder="e.g. State Bank of India"
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Visitor Phone Number
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })}
                  placeholder="e.g. 9876543210"
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Host Employee *
                </label>
                <input
                  type="text"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.hostEmployee}
                  onChange={(e) => setFormData({ ...formData, hostEmployee: e.target.value })}
                  placeholder="e.g. Rajesh Kumar"
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Scheduled Date *
                </label>
                <input
                  type="date"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.scheduledDate}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setFormData({ ...formData, scheduledDate: e.target.value })}
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Time Slot *
                </label>
                <input
                  type="text"
                  maxLength={21}
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.scheduledTime}
                  onChange={(e) => setFormData({ ...formData, scheduledTime: e.target.value })}
                  onBlur={(e) => {
                    // Normalize each side: "11:30PM" -> "11:30 PM", tidy hyphen spacing.
                    const normalized = e.target.value.trim().toUpperCase()
                      .replace(/(\d)(AM|PM)/g, "$1 $2")
                      .replace(/\s*-\s*/g, " - ");
                    if (normalized && normalized !== formData.scheduledTime) {
                      setFormData(prev => ({ ...prev, scheduledTime: normalized }));
                    }
                  }}
                  placeholder="e.g. 11:00 AM - 01:00 PM"
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Meeting Venue / Room *
                </label>
                <input
                  type="text"
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.venue}
                  onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                  placeholder="e.g. Main Conference Room"
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Appointment Purpose / Type *
                </label>
                <select
                  required
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px", backgroundColor: "#ffffff", boxSizing: "border-box" }}
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                >
                  <option value="">-- Select Appointment Type --</option>
                  <option value="Technical Meeting">Technical Meeting</option>
                  <option value="Vendor Discussion">Vendor Discussion</option>
                  <option value="Executive Review">Executive Review</option>
                  <option value="Safety Inspection">Safety Inspection</option>
                  <option value="General Visit">General Visit</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12.5px", fontWeight: "600", color: "#334155", marginBottom: "6px" }}>
                  Plant Facility
                </label>
                <select
                  required
                  disabled={plantScope.isPlantRestricted}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13.5px",
                    backgroundColor: plantScope.isPlantRestricted ? "#f8fafc" : "#ffffff",
                    cursor: plantScope.isPlantRestricted ? "not-allowed" : "pointer",
                    boxSizing: "border-box"
                  }}
                  value={formData.plantLocation}
                  onChange={(e) => setFormData({ ...formData, plantLocation: e.target.value })}
                >
                  <option value="">-- Choose Plant Facility --</option>
                  {plants.map(p => {
                    const pName = p.pltNm || p.plantNm || p.name;
                    const pId = p.pltId || p.plantId || p.id || pName;
                    return <option key={pId} value={pName}>{pName}</option>;
                  })}
                  {plantScope.isPlantRestricted && formData.plantLocation && !plants.some(p => (p.pltNm || p.plantNm || p.name) === formData.plantLocation) && (
                    <option value={formData.plantLocation}>{formData.plantLocation}</option>
                  )}
                </select>
              </div>
            </div>

            {/* Bottom Form Actions */}
            <div style={{
              display: "flex",
              justifyContent: "flex-end",
              alignItems: "center",
              gap: "12px",
              paddingTop: "20px",
              borderTop: "1px solid #e2e8f0"
            }}>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{
                  padding: "10px 20px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#ffffff",
                  color: "#475569",
                  fontWeight: "600",
                  cursor: "pointer",
                  fontSize: "13.5px"
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{
                  padding: "10px 24px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: "#2563eb",
                  color: "#ffffff",
                  fontWeight: "600",
                  cursor: "pointer",
                  fontSize: "13.5px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  boxShadow: "0 2px 6px rgba(37, 99, 235, 0.3)"
                }}
              >
                <Save size={16} />
                Confirm & Schedule Appointment
              </button>
            </div>
          </form>
        </div>
      ) : (
        <>
          {/* Appointment Cards Grid */}
          <div className="vm-controls-card mb-4">
            <div className="d-flex justify-content-between align-items-center">
              <input
                type="text"
                placeholder="Search scheduled visitor appointments..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="vm-input-text flex-1"
                style={{ maxWidth: "380px" }}
              />
              <div className="text-xs text-slate-500 font-semibold">
                Showing {filtered.length} Scheduled Appointment(s)
              </div>
            </div>
          </div>

          <div className="row g-3">
            {filtered.length === 0 ? (
              <div className="col-12">
                <div className="vm-card p-5 text-center text-slate-500">
                  <Calendar size={36} className="text-slate-300 mb-2 mx-auto" />
                  <div className="font-semibold text-slate-700">No scheduled appointments</div>
                  <p className="text-xs text-slate-400 mt-1 mb-0">Use "Book Appointment" above to schedule a visit.</p>
                </div>
              </div>
            ) : (
              filtered.map((apt) => (
                <div key={apt.id} className="col-12 col-md-6 col-lg-4">
                  <div className="vm-card h-100 p-4 d-flex flex-column justify-content-between">
                    <div>
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                          {apt.aptCode || apt.id}
                        </span>
                        <span
                          className={`vm-status-badge ${apt.status === "Confirmed" || apt.status === "Approved" ? "badge-cleared" : apt.status === "Rejected" || apt.status === "Cancelled" ? "badge-danger" : "badge-pending"
                            }`}
                        >
                          {apt.status}
                        </span>
                      </div>

                      <h4 className="font-bold text-slate-900 m-0 mb-1" style={{ fontSize: "15px" }}>
                        {apt.visitorName}
                      </h4>
                      <div className="text-xs text-slate-600 mb-3">{apt.organization}</div>

                      <div className="d-flex flex-column gap-1.5 text-xs text-slate-700 pt-2 border-t border-slate-100">
                        <div className="d-flex align-items-center gap-2">
                          <Calendar size={13} className="text-blue-500 flex-shrink-0" />
                          <span>{formatDateDDMMYYYY(apt.scheduledDate)}</span>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <Clock size={13} className="text-amber-500 flex-shrink-0" />
                          <span>{apt.scheduledTime}</span>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <MapPin size={13} className="text-emerald-500 flex-shrink-0" />
                          <span>{apt.venue}</span>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <UserCheck size={13} className="text-indigo-500 flex-shrink-0" />
                          <span>Host: {apt.hostEmployee || "Host not assigned"}</span>
                        </div>
                      </div>
                    </div>

                    <div className="d-flex justify-content-between align-items-center pt-3 mt-3 border-t border-slate-100">
                      <span className="text-xs font-semibold text-slate-500">{apt.type}</span>
                      <div className="d-flex gap-1">
                        {/* Confirm approves a pending appointment; Cancel declines/cancels it. */}
                        {['Pending', 'Pending Approval', 'Scheduled'].includes(apt.status) && (
                          <button
                            onClick={() => handleStatusChange(apt.id, "Confirmed")}
                            className="vm-btn-secondary text-xs"
                            style={{ padding: "4px 8px", borderColor: "#10b981", color: "#047857" }}
                          >
                            Confirm
                          </button>
                        )}
                        {!['Cancelled', 'Rejected'].includes(apt.status) && (
                          <button
                            onClick={() => handleStatusChange(apt.id, "Cancelled")}
                            className="vm-btn-secondary text-xs"
                            style={{ padding: "4px 8px", color: "#dc2626" }}
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )))}
          </div>
        </>
      )}
    </div>
  );
};

export default AppointmentManagement;

