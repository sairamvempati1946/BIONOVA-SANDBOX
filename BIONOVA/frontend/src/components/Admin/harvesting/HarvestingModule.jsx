import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  Wheat,
  Calendar,
  Tractor,
  Layers,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  TrendingUp,
  Download,
  Filter,
  Plus,
  Search,
  Droplets,
  Activity,
  FileText,
  UserCheck,
  BookOpen,
  X,
  ArrowRight,
  ShieldCheck,
  Edit3,
  Trash2,
  Building,
  Truck,
  Info,
  Eye,
  Save
} from 'lucide-react';
import { exportToCSV } from '../../../utils/exportUtils';
import {
  getHarvestBatches,
  saveHarvestBatch,
  deleteHarvestBatch,
  getPlantationParcels,
  savePlantationParcel,
  deletePlantationParcel,
  getHarvestFleet,
  saveHarvestFleet,
  deleteHarvestFleet,
  getSilageBunkers,
  saveSilageBunker,
  deleteSilageBunker
} from '../../../utils/harvestingApi';
import {
  fetchActivePlants,
  getUserPlantScope,
  isPlantMatch
} from '../../../utils/plantContext';
import Sidebar from '../../Sidebar.jsx';
import Header from '../../Header.jsx';
import AccessDenied from '../../Common/AccessDenied.jsx';
import { getScreenPermission } from '../../../utils/permissions';
import HarvestingDashboard from './HarvestingDashboard.jsx';
import TableActionMenu from '../../TableActionMenu.jsx';
import '../../../styles/harvesting.css';
import '../../../styles/SupplyChainOperations.css';

const TAB_KEY_MAP = {
  'dashboard': 'dashboard',
  'harvest-cycles': 'harvest-cycles',
  'cycles': 'harvest-cycles',
  'active-harvesting-cycles': 'harvest-cycles',
  'plantation-parcels': 'plantation-parcels',
  'blocks': 'plantation-parcels',
  'plantation-blocks': 'plantation-parcels',
  'contracted-plantation-blocks': 'plantation-parcels',
  'machinery-fleet': 'machinery-fleet',
  'fleet': 'machinery-fleet',
  'forage-harvesters': 'machinery-fleet',
  'silage-bunkers': 'silage-bunkers',
  'bunkers': 'silage-bunkers',
  'silage-bunkers-reserve': 'silage-bunkers'
};

export default function HarvestingModule({ data, selectedPlant, userRole, onLogout, standalone }) {
  const screenPerm = getScreenPermission('HARVESTING_MODULE');
  const { tab } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const getResolvedTab = () => {
    if (tab && TAB_KEY_MAP[tab]) return TAB_KEY_MAP[tab];
    const path = (location.pathname || '').toLowerCase();
    if (path.includes('harvest-cycles') || path.includes('cycles')) return 'harvest-cycles';
    if (path.includes('plantation') || path.includes('parcels') || path.includes('block')) return 'plantation-parcels';
    if (path.includes('machinery') || path.includes('fleet') || path.includes('harvester')) return 'machinery-fleet';
    if (path.includes('silage') || path.includes('bunker')) return 'silage-bunkers';
    return 'dashboard';
  };

  const activeTab = getResolvedTab();

  const handleTabChange = (tabId) => {
    navigate(`/harvesting/${tabId}`);
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [cropFilter, setCropFilter] = useState('ALL');
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [plants, setPlants] = useState([]);
  const plantScope = getUserPlantScope();

  useEffect(() => {
    fetchActivePlants().then(data => { if (Array.isArray(data)) setPlants(data); });
    const handlePlantsUpdated = () => {
      fetchActivePlants().then(data => { if (Array.isArray(data)) setPlants(data); });
    };
    window.addEventListener('plantsUpdated', handlePlantsUpdated);
    return () => window.removeEventListener('plantsUpdated', handlePlantsUpdated);
  }, []);

  // Plant scope
  const plantName = selectedPlant ? selectedPlant.name : (plantScope.userPltNm || plants[0]?.pltNm || plants[0]?.plantName || '');

  // 1. Harvesting Cycles & Schedules Data (Live DB Only)
  const [harvestBatches, setHarvestBatches] = useState([]);

  useEffect(() => {
    getHarvestBatches().then(batches => {
      if (Array.isArray(batches)) {
        setHarvestBatches(batches);
      }
    }).catch(() => setHarvestBatches([]));
    getPlantationParcels().then(parcels => {
      if (Array.isArray(parcels)) {
        setPlantationParcels(parcels);
      }
    }).catch(() => setPlantationParcels([]));
    getHarvestFleet().then(fleet => {
      if (Array.isArray(fleet)) {
        setMachineryFleet(fleet);
      }
    }).catch(() => setMachineryFleet([]));
    getSilageBunkers().then(bunkers => {
      if (Array.isArray(bunkers)) {
        setSilageBunkers(bunkers);
      }
    }).catch(() => setSilageBunkers([]));
  }, []);

  // Modal and Form States
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [editingCutId, setEditingCutId] = useState(null);
  const [viewingCut, setViewingCut] = useState(null);
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  const defaultCutFormData = {
    id: '',
    parcelId: '',
    farmName: '',
    crop: '',
    acreage: '',
    cutNumber: '',
    plannedHarvestDate: new Date().toISOString().split('T')[0],
    estimatedYieldMT: '',
    actualHarvestedMT: '',
    moisturePercent: '',
    targetMoisture: '',
    assignedFleet: '',
    silageBunker: '',
    status: 'Scheduled',
    supervisor: '',
    notes: ''
  };

  const [formData, setFormData] = useState(defaultCutFormData);

  const generateBatchId = () => {
    const nums = harvestBatches
      .map(b => {
        const m = (b.id || '').match(/\d+$/);
        return m ? parseInt(m[0], 10) : 0;
      })
      .filter(n => !isNaN(n));
    const nextNum = nums.length > 0 ? Math.max(...nums) + 1 : 90;
    return `HARV-2026-${String(nextNum).padStart(3, '0')}`;
  };

  const handleOpenScheduleModal = (parcel = null) => {
    const newId = generateBatchId();
    setEditingCutId(null);
    if (parcel) {
      const acres = Math.min(parcel.areaAcres || 40, 50);
      setFormData({
        ...defaultCutFormData,
        id: newId,
        parcelId: parcel.id,
        farmName: parcel.name,
        crop: parcel.variety?.includes('Napier') ? 'Super Napier (CO-5 High Sugar)' : parcel.variety || 'Super Napier (CO-5 High Sugar)',
        acreage: String(acres),
        estimatedYieldMT: String(acres * 8)
      });
    } else {
      setFormData({
        ...defaultCutFormData,
        id: newId
      });
    }
    setIsScheduleModalOpen(true);
  };

  const handleOpenEditModal = (batch) => {
    setEditingCutId(batch.id);
    setFormData({
      id: batch.id,
      parcelId: batch.parcelId || '',
      farmName: batch.farmName,
      crop: batch.crop,
      acreage: String(batch.acreage || '').replace(/\D/g, '') || '40',
      cutNumber: batch.cutNumber,
      plannedHarvestDate: batch.plannedHarvestDate,
      estimatedYieldMT: String(batch.estimatedYieldMT || '0'),
      actualHarvestedMT: String(batch.actualHarvestedMT || '0'),
      moisturePercent: String(batch.moisturePercent || '67.5'),
      targetMoisture: batch.targetMoisture || '65 - 70%',
      assignedFleet: batch.assignedFleet,
      silageBunker: batch.silageBunker,
      status: batch.status,
      supervisor: batch.supervisor || 'K. Somanna (Agronomist)',
      notes: batch.notes || ''
    });
    setIsScheduleModalOpen(true);
  };

  const handleFormChange = (field, value) => {
    setFormData(prev => {
      const next = { ...prev, [field]: value };
      if (field === 'acreage') {
        const numAcres = parseFloat(value) || 0;
        const yieldFactor = next.crop.includes('Straw') ? 2.5 : 8;
        next.estimatedYieldMT = String(Math.round(numAcres * yieldFactor));
      }
      if (field === 'crop') {
        if (value.includes('Straw')) {
          next.targetMoisture = '< 18% (Dry Storage)';
          next.moisturePercent = '14.5';
          const numAcres = parseFloat(next.acreage) || 0;
          next.estimatedYieldMT = String(Math.round(numAcres * 2.5));
          next.cutNumber = 'Post-Harvest Baling';
          next.assignedFleet = '3x Square Balers + 6 Tractors';
          next.silageBunker = 'Dry Straw Covered Shed #1';
        } else {
          next.targetMoisture = '65 - 70%';
          next.moisturePercent = '67.5';
          const numAcres = parseFloat(next.acreage) || 0;
          next.estimatedYieldMT = String(Math.round(numAcres * 8));
          if (next.cutNumber === 'Post-Harvest Baling') next.cutNumber = 'Cut #1 of 7';
        }
      }
      return next;
    });
  };

  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const handleSaveHarvestCut = (e) => {
    e.preventDefault();
    const cleanAcres = Number.parseFloat(formData.acreage);
    if (!Number.isFinite(cleanAcres) || cleanAcres < 1 || cleanAcres > 500) {
      alert("Acreage to Cut must be between 1 and 500 acres.");
      return;
    }
    const cleanEstimatedMT = Number(formData.estimatedYieldMT);
    if (!Number.isFinite(cleanEstimatedMT) || cleanEstimatedMT <= 0) {
      alert("Estimated Yield (MT) must be greater than 0.");
      return;
    }
    const cleanActualMT = formData.actualHarvestedMT !== "" ? Number(formData.actualHarvestedMT) : 0;
    if (!Number.isFinite(cleanActualMT) || cleanActualMT < 0) {
      alert("Actual Harvested (MT) cannot be negative.");
      return;
    }
    const cleanMoisture = formData.moisturePercent !== "" ? Number(formData.moisturePercent) : 67.5;
    if (!Number.isFinite(cleanMoisture) || cleanMoisture < 0 || cleanMoisture > 100) {
      alert("Moisture (%) must be between 0 and 100.");
      return;
    }
    const acreageLabel = `${cleanAcres} Acres`;

    let updatedList;
    let targetBatch = null;
    if (editingCutId) {
      targetBatch = {
        ...formData,
        id: editingCutId,
        acreage: acreageLabel,
        estimatedYieldMT: cleanEstimatedMT,
        actualHarvestedMT: cleanActualMT,
        moisturePercent: cleanMoisture,
        plantLocation: formData.plantLocation || plantName
      };
      updatedList = harvestBatches.map(b => (b.id === editingCutId ? { ...b, ...targetBatch } : b));
      setFeedbackMsg(`Harvest cut ${editingCutId} updated successfully.`);
    } else {
      const newCut = {
        ...formData,
        id: formData.id || generateBatchId(),
        acreage: acreageLabel,
        estimatedYieldMT: cleanEstimatedMT,
        actualHarvestedMT: cleanActualMT,
        moisturePercent: cleanMoisture,
        plantLocation: formData.plantLocation || plantName
      };
      targetBatch = newCut;
      updatedList = [newCut, ...harvestBatches];
      setFeedbackMsg(`New harvest cut ${newCut.id} scheduled for ${newCut.farmName}!`);
      handleTabChange('harvest-cycles');
    }

    setHarvestBatches(updatedList);
    if (targetBatch) {
      saveHarvestBatch(targetBatch).catch(() => { });
    }
    setIsScheduleModalOpen(false);

    setTimeout(() => {
      setFeedbackMsg(null);
    }, 4500);
  };

  const handleDeleteCut = (id) => {
    setDeleteConfirm({
      type: 'cut',
      id,
      title: 'Delete Harvest Cut Schedule',
      message: `Are you sure you want to remove harvest cut schedule "${id}"?`
    });
  };

  // 2. Plantation Parcels & Cultivation Acreage Data (Live DB Only)
  const [plantationParcels, setPlantationParcels] = useState([]);

  // 3. Harvesting & Machinery Fleet (Live DB Only)
  const [machineryFleet, setMachineryFleet] = useState([]);

  // 4. Silage Bunkers & Storage Reserve (Live DB Only)
  const [silageBunkers, setSilageBunkers] = useState([]);

  // Individual Submodule Modals & Forms
  const [isParcelModalOpen, setIsParcelModalOpen] = useState(false);
  const [parcelForm, setParcelForm] = useState({
    id: '',
    name: '',
    areaAcres: 100,
    variety: 'Super Napier CO-5',
    sowingDate: new Date().toISOString().split('T')[0],
    cuttingIntervalDays: 60,
    annualYieldMT: '8,000 MT/yr',
    fertigationSource: 'Plant LFOM (Liquid Digestate 100%)',
    soilHealthPH: 7.2,
    farmerContract: 'Contract Farming FPO'
  });

  const [isFleetModalOpen, setIsFleetModalOpen] = useState(false);
  const [fleetForm, setFleetForm] = useState({
    id: '',
    machine: '',
    type: 'Self-Propelled Forage Harvester',
    capacity: '40 MT/Hour',
    cuttingLength: '8 - 12 mm',
    fuelConsumption: '20 L/Hour',
    activeLocation: 'Plant Staging Yard',
    operator: '',
    maintenanceStatus: ''
  });

  const [isBunkerModalOpen, setIsBunkerModalOpen] = useState(false);
  const [bunkerForm, setBunkerForm] = useState({
    id: '',
    name: '',
    capacityMT: 2500,
    currentStockMT: 0,
    ensilingType: 'Lactic Acid Fermentation (pH 4.0)',
    temperatureC: 28.0,
    retentionDays: '30 - 60 days buffer',
    feedstockType: 'Super Napier Chipped (<10mm)'
  });

  const handleOpenParcelModal = () => {
    const nextNum = plantationParcels.length + 1;
    setParcelForm({
      id: `PARCEL-${String(nextNum).padStart(2, '0')}`,
      name: '',
      areaAcres: '',
      variety: '',
      sowingDate: new Date().toISOString().split('T')[0],
      cuttingIntervalDays: '',
      annualYieldMT: '',
      fertigationSource: '',
      soilHealthPH: '',
      farmerContract: ''
    });
    setIsParcelModalOpen(true);
  };

  const handleSaveParcel = (e) => {
    e.preventDefault();
    const area = Number(parcelForm.areaAcres);
    if (!Number.isFinite(area) || area <= 0) {
      alert("Area (Acres) must be greater than 0.");
      return;
    }
    const interval = parcelForm.cuttingIntervalDays !== "" ? Number(parcelForm.cuttingIntervalDays) : 60;
    if (!Number.isFinite(interval) || interval < 1) {
      alert("Cutting Cycle (Days) must be at least 1.");
      return;
    }
    const ph = parcelForm.soilHealthPH !== "" ? Number(parcelForm.soilHealthPH) : 7.0;
    if (!Number.isFinite(ph) || ph < 0 || ph > 14) {
      alert("Soil pH must be between 0 and 14.");
      return;
    }
    const newParcel = {
      ...parcelForm,
      areaAcres: area,
      cuttingIntervalDays: interval,
      soilHealthPH: ph,
      plantLocation: parcelForm.plantLocation || plantName
    };
    const updated = [newParcel, ...plantationParcels.filter(p => p.id !== newParcel.id)];
    setPlantationParcels(updated);
    savePlantationParcel(newParcel).catch(() => { });
    setIsParcelModalOpen(false);
    setFeedbackMsg(`Plantation block ${newParcel.id} (${newParcel.name}) saved successfully.`);
    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  const handleDeleteParcel = (id) => {
    setDeleteConfirm({
      type: 'parcel',
      id,
      title: 'Delete Plantation Block',
      message: `Are you sure you want to delete plantation block "${id}"?`
    });
  };

  const handleOpenFleetModal = () => {
    const nextNum = machineryFleet.length + 1;
    setFleetForm({
      id: `EQ-FLT-${String(nextNum).padStart(2, '0')}`,
      machine: '',
      type: '',
      capacity: '',
      cuttingLength: '',
      fuelConsumption: '',
      activeLocation: '',
      operator: '',
      maintenanceStatus: ''
    });
    setIsFleetModalOpen(true);
  };

  const handleSaveFleet = (e) => {
    e.preventDefault();
    const newUnit = {
      ...fleetForm,
      plantLocation: fleetForm.plantLocation || plantName
    };
    const updated = [newUnit, ...machineryFleet.filter(f => f.id !== newUnit.id)];
    setMachineryFleet(updated);
    saveHarvestFleet(newUnit).catch(() => { });
    setIsFleetModalOpen(false);
    setFeedbackMsg(`Machinery unit ${newUnit.id} (${newUnit.machine}) registered.`);
    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  const handleDeleteFleet = (id) => {
    setDeleteConfirm({
      type: 'fleet',
      id,
      title: 'Delete Machinery Unit',
      message: `Are you sure you want to delete machinery unit "${id}"?`
    });
  };

  const handleOpenBunkerModal = () => {
    // Next number from the highest existing BNK suffix so deleting a bunker
    // cannot cause the next created bunker to reuse a live ID.
    const maxNum = silageBunkers.reduce((max, b) => {
      const m = String(b.id || "").match(/(\d+)$/);
      const n = m ? parseInt(m[1], 10) : 0;
      return n > max ? n : max;
    }, 0);
    const nextNum = maxNum + 1;
    setBunkerForm({
      id: `BNK-${String(nextNum).padStart(2, '0')}`,
      name: '',
      capacityMT: '',
      currentStockMT: '',
      ensilingType: '',
      temperatureC: '',
      retentionDays: '',
      feedstockType: ''
    });
    setIsBunkerModalOpen(true);
  };

  const handleSaveBunker = async (e) => {
    e.preventDefault();
    if (!bunkerForm.name?.trim() || bunkerForm.name.trim().length < 3) {
      alert("Bunker / Shed Name is mandatory (minimum 3 characters).");
      return;
    }
    if (!bunkerForm.feedstockType?.trim()) {
      alert("Feedstock Type is mandatory.");
      return;
    }
    if (!bunkerForm.id?.trim()) {
      alert("Bunker ID is mandatory.");
      return;
    }
    if (silageBunkers.some(b => String(b.id).trim().toLowerCase() === String(bunkerForm.id).trim().toLowerCase())) {
      alert(`A bunker with ID "${bunkerForm.id}" already exists. Please use a different Bunker ID.`);
      return;
    }
    if (bunkerForm.retentionDays !== "" && bunkerForm.retentionDays !== null && bunkerForm.retentionDays !== undefined) {
      const ret = String(bunkerForm.retentionDays).trim();
      if (!/^\d+\s*(days?)?$/i.test(ret) || Number(ret.replace(/[^\d]/g, "")) < 0) {
        alert("Retention / Security Window must be a non-negative number of days.");
        return;
      }
    }
    const cap = Number(bunkerForm.capacityMT);
    if (!Number.isFinite(cap) || cap <= 0) {
      alert("Bunker Capacity (MT) must be greater than 0.");
      return;
    }
    const stock = bunkerForm.currentStockMT !== "" ? Number(bunkerForm.currentStockMT) : 0;
    if (!Number.isFinite(stock) || stock < 0 || stock > cap) {
      alert("Current Stock (MT) must be between 0 and Bunker Capacity.");
      return;
    }
    const temp = bunkerForm.temperatureC !== "" ? Number(bunkerForm.temperatureC) : 28.0;
    if (!Number.isFinite(temp) || temp < -20 || temp > 100) {
      alert("Core Bunker Temperature (°C) must be between -20 and 100.");
      return;
    }
    const newBunker = {
      ...bunkerForm,
      id: bunkerForm.id.trim(),
      name: bunkerForm.name.trim(),
      feedstockType: bunkerForm.feedstockType.trim(),
      capacityMT: cap,
      currentStockMT: stock,
      fillingPercent: Math.min(100, Math.round((stock / cap) * 100)),
      temperatureC: temp,
      plantLocation: bunkerForm.plantLocation || plantName
    };
    try {
      const saved = await saveSilageBunker(newBunker);
      const fresh = await getSilageBunkers().catch(() => null);
      if (Array.isArray(fresh)) {
        setSilageBunkers(fresh);
      } else if (saved) {
        setSilageBunkers(prev => [saved, ...prev.filter(b => b.id !== saved.id)]);
      } else {
        setSilageBunkers(prev => [newBunker, ...prev.filter(b => b.id !== newBunker.id)]);
      }
      setIsBunkerModalOpen(false);
      setFeedbackMsg(`Silage bunker ${newBunker.id} (${newBunker.name}) saved.`);
      setTimeout(() => setFeedbackMsg(null), 4000);
    } catch (err) {
      console.warn("Failed to save silage bunker:", err);
      alert("Failed to save silage bunker to the database. Please try again.");
      getSilageBunkers().then(data => { if (Array.isArray(data)) setSilageBunkers(data); }).catch(() => { });
    }
  };

  const handleDeleteBunker = (id) => {
    setDeleteConfirm({
      type: 'bunker',
      id,
      title: 'Delete Silage Bunker',
      message: `Delete silage bunker "${id}"? All harvesting schedules linked to this bunker will also be deleted.`
    });
  };

  const executeConfirmDelete = async () => {
    if (!deleteConfirm) return;
    const { type, id } = deleteConfirm;
    if (type === 'cut') {
      setHarvestBatches(prev => prev.filter(b => b.id !== id));
      deleteHarvestBatch(id).catch(() => { });
      setFeedbackMsg(`Harvest cut ${id} removed.`);
    } else if (type === 'parcel') {
      setPlantationParcels(prev => prev.filter(p => p.id !== id));
      deletePlantationParcel(id).catch(() => { });
      setFeedbackMsg(`Plantation block ${id} deleted.`);
    } else if (type === 'fleet') {
      setMachineryFleet(prev => prev.filter(f => f.id !== id));
      deleteHarvestFleet(id).catch(() => { });
      setFeedbackMsg(`Machinery unit ${id} deleted.`);
    } else if (type === 'bunker') {
      const targetBunker = silageBunkers.find(b => b.id === id);
      const relatedBatches = harvestBatches.filter(
        b => b.silageBunker === id || (targetBunker?.name && b.silageBunker === targetBunker.name)
      );
      try {
        await deleteSilageBunker(id);
      } catch (err) {
        console.warn("Failed to delete silage bunker:", err);
        alert(`Failed to delete silage bunker "${id}" from the database. It has been restored in the list.`);
        setDeleteConfirm(null);
        getSilageBunkers().then(data => { if (Array.isArray(data)) setSilageBunkers(data); }).catch(() => { });
        return;
      }
      if (relatedBatches.length > 0) {
        await Promise.allSettled(relatedBatches.map(b => deleteHarvestBatch(b.id)));
      }
      // Resync from the database so the deleted bunker is gone from the list
      // view (and linked batches are refreshed too), not just locally hidden.
      const [freshBunkers, freshBatches] = await Promise.all([
        getSilageBunkers().catch(() => null),
        getHarvestBatches().catch(() => null)
      ]);
      if (Array.isArray(freshBunkers)) {
        setSilageBunkers(freshBunkers);
      } else {
        setSilageBunkers(prev => prev.filter(b => b.id !== id));
      }
      if (Array.isArray(freshBatches)) {
        setHarvestBatches(freshBatches);
      } else if (relatedBatches.length > 0) {
        const relatedIds = new Set(relatedBatches.map(b => b.id));
        setHarvestBatches(prev => prev.filter(b => !relatedIds.has(b.id)));
      }
      setFeedbackMsg(`Silage bunker ${id} and ${relatedBatches.length} linked harvesting record(s) deleted.`);
    }
    setDeleteConfirm(null);
    setTimeout(() => setFeedbackMsg(null), 3000);
  };

  const handleExportCSV = () => {
    const columns = [
      { key: 'id', label: 'Harvest Batch ID' },
      { key: 'farmName', label: 'Plantation Parcel / Farm' },
      { key: 'crop', label: 'Biomass Crop' },
      { key: 'acreage', label: 'Acreage' },
      { key: 'cutNumber', label: 'Cut Number' },
      { key: 'plannedHarvestDate', label: 'Planned Date' },
      { key: 'estimatedYieldMT', label: 'Estimated Yield (MT)' },
      { key: 'actualHarvestedMT', label: 'Actual Yield (MT)' },
      { key: 'moisturePercent', label: 'Moisture (%)' },
      { key: 'assignedFleet', label: 'Machinery Fleet' },
      { key: 'status', label: 'Status' },
      { key: 'supervisor', label: 'Agronomist Lead' }
    ];
    exportToCSV('BioNova_Biomass_Harvesting_Ledger', harvestBatches, columns);
  };

  const scopedBatches = plantScope.isPlantRestricted && plantName
    ? harvestBatches.filter(b => !b.plantLocation || isPlantMatch(b.plantLocation, plantName))
    : harvestBatches;

  const scopedParcels = plantScope.isPlantRestricted && plantName
    ? plantationParcels.filter(p => !p.plantLocation || isPlantMatch(p.plantLocation, plantName))
    : plantationParcels;

  const scopedFleet = plantScope.isPlantRestricted && plantName
    ? machineryFleet.filter(f => !f.plantLocation || isPlantMatch(f.plantLocation, plantName))
    : machineryFleet;

  const scopedBunkers = plantScope.isPlantRestricted && plantName
    ? silageBunkers.filter(b => !b.plantLocation || isPlantMatch(b.plantLocation, plantName))
    : silageBunkers;

  const filteredBatches = scopedBatches.filter((b) => {
    const matchesSearch =
      (b.farmName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (b.id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (b.crop || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCrop = cropFilter === 'ALL' || (b.crop || '').includes(cropFilter);
    return matchesSearch && matchesCrop;
  });

  const totalActualHarvestMT = scopedBatches.reduce((sum, b) => sum + (Number(b.actualHarvestedMT) || 0), 0);
  const totalEstHarvestMT = scopedBatches.reduce((sum, b) => sum + (Number(b.estimatedYieldMT) || 0), 0);
  const avgMoisturePct = scopedBatches.length > 0
    ? (scopedBatches.reduce((sum, b) => sum + (Number(b.moisturePercent) || 0), 0) / scopedBatches.length).toFixed(1)
    : '0.0';
  const totalBunkerReserveMT = scopedBunkers.reduce((sum, b) => sum + (Number(b.currentStockMT) || 0), 0);

  const content = (
    <div className="harvest-container">
      {/* Top Banner (Displayed on Harvesting Dashboard only) */}
      {activeTab === 'dashboard' && (
        <div className="harvest-hero">
          <div className="harvest-hero-header">
            <div className="harvest-hero-title-group">
              <div className="harvest-pills-row">
                <span className="harvest-pill-green">
                  <Wheat size={14} />
                  <span>BIOMASS CULTIVATION &amp; HARVESTING OPERATIONS</span>
                </span>
                <span className="harvest-pill-teal">
                  1,200 Contracted Acres
                </span>
                <span className="harvest-pill-amber">
                  6 - 8 Cuts Per Year
                </span>
              </div>
              <h1>
                <span>Super Napier &amp; Agri-Residue Harvesting</span>
                <span className="harvest-plant-tag">
                  {plantName}
                </span>
              </h1>
              <p>
                Precision mechanical forage harvesting, moisture-controlled ensiling, and guaranteed 180 TPD continuous
                green biomass supply to primary CSTR anaerobic digesters.
              </p>
            </div>

            <div className="harvest-hero-actions">
              <button
                onClick={() => setIsGuideOpen(!isGuideOpen)}
                className={`harvest-btn-guide ${isGuideOpen ? 'active' : ''}`}
                title="Toggle Systematic Operations Flowchart"
              >
                <BookOpen size={15} />
                <span>{isGuideOpen ? 'Close Flowchart' : '📘 Operations Flowchart'}</span>
              </button>

              <button
                onClick={handleExportCSV}
                className="harvest-btn-export"
              >
                <Download size={15} />
                <span>Export Harvest CSV</span>
              </button>

              {screenPerm.canCreate && (
                <button
                  type="button"
                  onClick={() => handleOpenScheduleModal()}
                  className="harvest-btn-add"
                >
                  <Plus size={15} />
                  <span>Schedule Harvest Cut</span>
                </button>
              )}
            </div>
          </div>

          {/* Expandable Systematic Operations Flowchart */}
          {isGuideOpen && (
            <div className="harvest-flowchart-card">
              <div className="harvest-flowchart-header">
                <div className="harvest-flowchart-title-wrap">
                  <span className="harvest-flowchart-dot" />
                  <h4 className="harvest-flowchart-title">
                    Field-to-Digester Biomass Lifecycle: How Harvesting Connects
                  </h4>
                </div>
                <button
                  onClick={() => setIsGuideOpen(false)}
                  className="harvest-flowchart-close"
                  aria-label="Close flowchart"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="harvest-flowchart-grid">
                <div className="harvest-flowchart-step">
                  <span className="harvest-step-number">1. Land &amp; FPO Agronomy</span>
                  <div className="harvest-step-title">1,200 Contracted Acres</div>
                  <p className="harvest-step-desc">
                    Land Module registers survey parcels. Agronomists monitor ratoon cutting intervals (55–65 days).
                  </p>
                </div>

                <div className="harvest-flowchart-step">
                  <span className="harvest-step-number">2. Precision Harvesting</span>
                  <div className="harvest-step-title">40 MT/hr Mechanical Chop</div>
                  <p className="harvest-step-desc">
                    Claas &amp; New Holland harvesters shred forage to 6–10mm, accelerating enzyme digestion by 35%.
                  </p>
                </div>

                <div className="harvest-flowchart-step">
                  <span className="harvest-step-number">3. Gate &amp; Weighbridge</span>
                  <div className="harvest-step-title">Moisture QC (65–70%)</div>
                  <p className="harvest-step-desc">
                    Weighbridge logs Gross, Tare &amp; Net MT. Moisture core probes clear biomass for plant entry.
                  </p>
                </div>

                <div className="harvest-flowchart-step">
                  <span className="harvest-step-number">4. Silo Reserve &amp; Infeed</span>
                  <div className="harvest-step-title">6,720 MT Ensiled Buffer</div>
                  <p className="harvest-step-desc">
                    Daily stream goes to M-101 Macerator; buffer is packed into anaerobic lactic bunkers (pH 4.0).
                  </p>
                </div>

                <div className="harvest-flowchart-step">
                  <span className="harvest-step-number">5. SCADA &amp; Circular Loop</span>
                  <div className="harvest-step-title">C:N Lab &amp; LFOM Return</div>
                  <p className="harvest-step-desc">
                    Feeds SCADA Tab 3 &amp; 4. Digester centrate (LFOM) returns via solar drip to fertilize next crop!
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Toast Feedback Notification */}
      {feedbackMsg && (
        <div className="harvest-toast" style={{ marginBottom: "16px" }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={18} color="#059669" />
            <span>{feedbackMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            className="harvest-toast-close"
            aria-label="Dismiss message"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* KPI Cards Row (shown on Dashboard only; removed from individual pages) */}
      {activeTab === 'dashboard' && (
        <div className="harvest-kpi-grid">
          <div className="harvest-kpi-card">
            <div className="harvest-kpi-title">
              <span>Cumulative Harvested</span>
              <Wheat size={16} className="harvest-icon-green" />
            </div>
            <div className="harvest-kpi-value">{(totalActualHarvestMT || totalEstHarvestMT).toLocaleString()} MT</div>
            <span className="harvest-kpi-badge harvest-kpi-badge-green">{scopedBatches.length} active harvest batches</span>
          </div>

          <div className="harvest-kpi-card">
            <div className="harvest-kpi-title">
              <span>Avg Moisture at Cut</span>
              <Droplets size={16} className="harvest-icon-blue" />
            </div>
            <div className="harvest-kpi-value">{avgMoisturePct}%</div>
            <span className="harvest-kpi-badge harvest-kpi-badge-blue">Ideal for wet digestion</span>
          </div>

          <div className="harvest-kpi-card">
            <div className="harvest-kpi-title">
              <span>Ensiled Silage Buffer</span>
              <Layers size={16} className="harvest-icon-purple" />
            </div>
            <div className="harvest-kpi-value">{totalBunkerReserveMT.toLocaleString()} MT</div>
            <span className="harvest-kpi-badge harvest-kpi-badge-purple">{scopedBunkers.length} storage bunkers tracked</span>
          </div>

          <div className="harvest-kpi-card">
            <div className="harvest-kpi-title">
              <span>Harvester Machinery Fleet</span>
              <Tractor size={16} className="harvest-icon-amber" />
            </div>
            <div className="harvest-kpi-value">{scopedFleet.length} Active Units</div>
            <span className="harvest-kpi-badge harvest-kpi-badge-amber">100% mechanical cutting</span>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUBMODULE 0: HARVESTING DASHBOARD                                         */}
      {/* ========================================================================= */}
      {activeTab === 'dashboard' && (
        <HarvestingDashboard
          harvestBatches={scopedBatches}
          plantationParcels={scopedParcels}
          machineryFleet={scopedFleet}
          silageBunkers={scopedBunkers}
          onNavigateTab={handleTabChange}
          onOpenScheduleModal={handleOpenScheduleModal}
          canCreate={screenPerm.canCreate}
        />
      )}

      {/* ========================================================================= */}
      {/* TAB 1: HARVESTING CYCLES                                                  */}
      {/* ========================================================================= */}
      {activeTab === 'harvest-cycles' && (
        <>
          <div className="sco-header-row" style={{ marginBottom: 0 }}>
            <p className="sco-tagline">
              Track scheduled field cuttings, moisture QC logs, and cumulative tonnage harvested across plantation blocks.
            </p>
            <div className="d-flex align-items-center gap-2" style={{ flexShrink: 0, marginLeft: "auto" }}>
              <button type="button" onClick={handleExportCSV} className="sco-btn-secondary">
                <Download size={15} /> Export Harvest CSV
              </button>
              {screenPerm.canCreate && (
                <button type="button" onClick={() => handleOpenScheduleModal()} className="sco-btn-primary">
                  <Plus size={15} /> Schedule Harvest Cut
                </button>
              )}
            </div>
          </div>

          <div className="harvest-table-wrapper">
            <div className="harvest-table-toolbar">
              <div className="harvest-toolbar-title-group">
                <Calendar size={16} className="harvest-icon-green" />
                <h3 className="harvest-toolbar-title">Harvest Batches &amp; Field Cutting Log</h3>
              </div>

              <div className="harvest-toolbar-controls">
                <div className="harvest-search-box">
                  <Search size={14} className="harvest-search-icon" />
                  <input
                    type="text"
                    placeholder="Search farm, crop, batch..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="harvest-search-input"
                  />
                </div>

                <select
                  value={cropFilter}
                  onChange={(e) => setCropFilter(e.target.value)}
                  className="harvest-select"
                >
                  <option value="ALL">All Biomass Crops</option>
                  <option value="Napier">Super Napier</option>
                  <option value="Cane">Energy Cane</option>
                  <option value="Straw">Paddy Straw</option>
                </select>
              </div>
            </div>

            <div className="harvest-table-container">
              <table className="harvest-table">
                <thead>
                  <tr className="harvest-table-header">
                    <th>BATCH ID &amp; FARM</th>
                    <th>CROP &amp; CUT NUMBER</th>
                    <th>ACREAGE</th>
                    <th>HARVEST DATE</th>
                    <th>EST. YIELD / ACTUAL</th>
                    <th>MOISTURE (%)</th>
                    <th>STATUS</th>
                    <th>DESTINATION BUNKER</th>
                    <th style={{ textAlign: 'center', width: '90px' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBatches.map((b) => (
                    <tr key={b.id} className="harvest-table-row">
                      <td>
                        <div className="harvest-cell-primary">{b.farmName}</div>
                        <div className="harvest-cell-code-sub">{b.id} • {b.parcelId}</div>
                      </td>
                      <td>
                        <div className="harvest-cell-strong">{b.crop}</div>
                        <div className="harvest-cell-muted-sub">{b.cutNumber}</div>
                      </td>
                      <td className="harvest-cell-acreage">{b.acreage}</td>
                      <td className="harvest-cell-mono">{b.plannedHarvestDate}</td>
                      <td>
                        <div className="harvest-cell-yield">
                          {b.actualHarvestedMT > 0 ? `${b.actualHarvestedMT} MT` : `${b.estimatedYieldMT} MT (Est)`}
                        </div>
                        <div className="harvest-cell-muted-sub">Target: {b.estimatedYieldMT} MT</div>
                      </td>
                      <td className="harvest-cell-mono">
                        <span className="harvest-cell-moisture">{b.moisturePercent}%</span>
                        <div className="harvest-cell-muted-sub">{b.targetMoisture}</div>
                      </td>
                      <td>
                        <span className={`harvest-status-badge ${b.status === 'Completed'
                          ? 'harvest-status-completed'
                          : b.status === 'Harvest In-Progress'
                            ? 'harvest-status-progress'
                            : 'harvest-status-scheduled'
                          }`}>
                          {b.status}
                        </span>
                      </td>
                      <td className="harvest-cell-bunker">
                        {b.silageBunker}
                      </td>
                      <td className="harvest-actions-cell" data-label="Actions" style={{ textAlign: 'center' }}>
                        {(screenPerm.canView || screenPerm.canEdit || screenPerm.canDelete) && (
                          <TableActionMenu
                            actions={[
                              {
                                label: 'View Harvest Cut',
                                icon: Eye,
                                onClick: () => setViewingCut(b)
                              },
                              {
                                label: 'Edit Harvest Cut',
                                icon: Edit3,
                                hidden: !screenPerm.canEdit,
                                onClick: () => handleOpenEditModal(b)
                              },
                              {
                                label: 'Delete Harvest Cut',
                                icon: Trash2,
                                danger: true,
                                hidden: !screenPerm.canDelete,
                                onClick: () => handleDeleteCut(b.id)
                              }
                            ]}
                          />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: PLANTATION BLOCKS                                                  */}
      {/* ========================================================================= */}
      {activeTab === 'plantation-parcels' && (
        <>
          <div className="sco-header-row" style={{ marginBottom: 0 }}>
            <p className="sco-tagline">
              Manage captive energy crop estates, contracted FPO clusters, soil health, and closed-loop LFOM fertigation blocks.
            </p>
            <div className="d-flex align-items-center gap-2" style={{ flexShrink: 0, marginLeft: "auto" }}>
              {screenPerm.canCreate && (
                <button type="button" onClick={handleOpenParcelModal} className="sco-btn-primary">
                  <Plus size={15} /> Add Plantation Block
                </button>
              )}
            </div>
          </div>

          <div className="harvest-parcels-grid">
            {scopedParcels.map((p) => (
              <div key={p.id} className="parcel-card">
                <div className="harvest-card-top-row">
                  <span className="parcel-id-chip">
                    {p.id}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="parcel-area-badge">{p.areaAcres} Acres</span>
                    {(screenPerm.canCreate || screenPerm.canDelete) && (
                      <TableActionMenu
                        actions={[
                          { label: 'Schedule Cut', icon: Plus, hidden: !screenPerm.canCreate, onClick: () => handleOpenScheduleModal(p) },
                          { label: 'Delete Block', icon: Trash2, danger: true, hidden: !screenPerm.canDelete, onClick: () => handleDeleteParcel(p.id) }
                        ]}
                      />
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="harvest-card-title">{p.name}</h4>
                  <div className="harvest-card-subtitle">{p.variety}</div>
                </div>

                <div className="harvest-kv-list">
                  <div className="harvest-kv-row">
                    <span className="harvest-kv-label">Cutting Cycle:</span>
                    <span className="harvest-kv-val">Every {p.cuttingIntervalDays} Days</span>
                  </div>
                  <div className="harvest-kv-row">
                    <span className="harvest-kv-label">Annual Biomass Yield:</span>
                    <span className="harvest-kv-val-green">{p.annualYieldMT}</span>
                  </div>
                  <div className="harvest-kv-row">
                    <span className="harvest-kv-label">Soil pH:</span>
                    <span className="harvest-kv-val-mono">{p.soilHealthPH} (Optimal Neutral)</span>
                  </div>
                  <div className="harvest-kv-row">
                    <span className="harvest-kv-label">Fertigation Closed-Loop:</span>
                    <span className="harvest-kv-val-blue">{p.fertigationSource}</span>
                  </div>
                </div>

                <div className="parcel-contract-box">
                  <strong>Contract:</strong> {p.farmerContract}
                </div>

                {screenPerm.canCreate && (
                  <button
                    type="button"
                    onClick={() => handleOpenScheduleModal(p)}
                    style={{
                      marginTop: '12px',
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid #bfdbfe',
                      background: '#eff6ff',
                      color: '#1d4ed8',
                      fontSize: '12px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <Plus size={14} />
                    <span>Schedule Harvest for this Block</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: MACHINERY FLEET                                                    */}
      {/* ========================================================================= */}
      {activeTab === 'machinery-fleet' && (
        <>
          <div className="sco-header-row" style={{ marginBottom: 0 }}>
            <p className="sco-tagline">
              Monitor self-propelled forage harvesters, square balers, silage tippers, operators, and cutting specifications.
            </p>
            <div className="d-flex align-items-center gap-2" style={{ flexShrink: 0, marginLeft: "auto" }}>
              {screenPerm.canCreate && (
                <button type="button" onClick={handleOpenFleetModal} className="sco-btn-primary">
                  <Plus size={15} /> Register Machinery Unit
                </button>
              )}
            </div>
          </div>

          <div className="harvest-fleet-grid">
            {scopedFleet.map((m) => (
              <div key={m.id} className="fleet-card">
                <div className="harvest-card-top-row">
                  <span className="fleet-id-text">{m.id}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="fleet-status-pill">
                      {m.maintenanceStatus}
                    </span>
                    {screenPerm.canDelete && (
                      <TableActionMenu
                        actions={[
                          { label: 'Delete Unit', icon: Trash2, danger: true, onClick: () => handleDeleteFleet(m.id) }
                        ]}
                      />
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="harvest-card-title-lg">{m.machine}</h4>
                  <div className="harvest-card-subtitle">{m.type}</div>
                </div>

                <div className="fleet-telemetry-strip">
                  <div className="fleet-telemetry-item">
                    <span className="fleet-telemetry-label">Harvesting Capacity</span>
                    <span className="fleet-telemetry-val">{m.capacity}</span>
                  </div>
                  <div className="fleet-telemetry-item">
                    <span className="fleet-telemetry-label">Chop Length</span>
                    <span className="fleet-telemetry-val-green">{m.cuttingLength}</span>
                  </div>
                  <div className="fleet-telemetry-item">
                    <span className="fleet-telemetry-label">Assigned Operator</span>
                    <span className="fleet-telemetry-val">{m.operator}</span>
                  </div>
                  <div className="fleet-telemetry-item">
                    <span className="fleet-telemetry-label">Current Location</span>
                    <span className="fleet-telemetry-val">{m.activeLocation}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: SILAGE BUNKERS & ENSILING                                          */}
      {/* ========================================================================= */}
      {activeTab === 'silage-bunkers' && (
        <>
          <div className="sco-header-row" style={{ marginBottom: 0 }}>
            <p className="sco-tagline">
              Monitor anaerobic lactic ensiling silos, dry residue sheds, stock utilization, and core fermentation temperatures.
            </p>
            <div className="d-flex align-items-center gap-2" style={{ flexShrink: 0, marginLeft: "auto" }}>
              {screenPerm.canCreate && (
                <button type="button" onClick={handleOpenBunkerModal} className="sco-btn-primary">
                  <Plus size={15} /> Add Silage Bunker
                </button>
              )}
            </div>
          </div>

          <div className="harvest-bunkers-grid">
            {scopedBunkers.map((b) => (
              <div key={b.id} className="bunker-card">
                <div className="harvest-card-top-row">
                  <span className="bunker-id-badge">
                    {b.id}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="bunker-capacity-text">{b.fillingPercent}% Capacity</span>
                    {screenPerm.canDelete && (
                      <TableActionMenu
                        actions={[
                          { label: 'Delete Bunker', icon: Trash2, danger: true, onClick: () => handleDeleteBunker(b.id) }
                        ]}
                      />
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="harvest-card-title">{b.name}</h4>
                  <div className="harvest-card-subtitle">{b.feedstockType}</div>
                </div>

                {/* Capacity Progress Bar */}
                <div className="bunker-progress-track">
                  <div
                    className={`bunker-progress-fill ${b.fillingPercent > 85 ? 'fill-high' : b.fillingPercent < 50 ? 'fill-warning' : 'fill-optimal'}`}
                    style={{ width: `${b.fillingPercent}%` }}
                  ></div>
                </div>

                <div className="harvest-kv-list">
                  <div className="harvest-kv-row">
                    <span className="harvest-kv-label">Current Biomass Stock:</span>
                    <span className="harvest-kv-val-mono">{b.currentStockMT.toLocaleString()} MT / {b.capacityMT.toLocaleString()} MT</span>
                  </div>
                  <div className="harvest-kv-row">
                    <span className="harvest-kv-label">Ensiling Preservation:</span>
                    <span className="harvest-kv-val-green">{b.ensilingType}</span>
                  </div>
                  <div className="harvest-kv-row">
                    <span className="harvest-kv-label">Core Bunker Temp:</span>
                    <span className="harvest-kv-val-mono">{b.temperatureC}°C (Anaerobic Active)</span>
                  </div>
                  <div className="harvest-kv-row">
                    <span className="harvest-kv-label">Feedstock Security:</span>
                    <span className="harvest-kv-val-purple">{b.retentionDays}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ========================================================================= */}
      {/* MODAL: SCHEDULE / EDIT HARVEST CUT                                        */}
      {/* ========================================================================= */}
      {isScheduleModalOpen && (
        <div className="harvest-modal-overlay" onClick={() => setIsScheduleModalOpen(false)}>
          <div
            className="harvest-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="harvest-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Wheat size={20} color="#60a5fa" />
                <div>
                  <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '700', color: '#ffffff' }}>
                    {editingCutId ? `Edit Harvest Cut — ${editingCutId}` : 'Schedule Biomass Harvest Cut'}
                  </h3>
                  <div style={{ fontSize: '11px', color: '#93c5fd', marginTop: '2px' }}>
                    Coordinate precision forage harvesting fleet, moisture targets, and silage bunkers
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(false)}
                className="harvest-flowchart-close"
                style={{ color: '#ffffff', background: 'rgba(255,255,255,0.1)' }}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveHarvestCut} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="harvest-modal-body">
                {/* Section 1: Plantation & Crop Identification */}
                <div className="harvest-form-section">
                  <h4 className="harvest-form-section-title">
                    <MapPin size={15} color="#2563eb" />
                    <span>1. Plantation Parcel &amp; Crop Specification</span>
                  </h4>

                  <div className="harvest-form-grid harvest-form-grid-3">
                    <div className="harvest-form-group">
                      <label className="harvest-form-label">Batch Identifier</label>
                      <input
                        type="text"
                        value={formData.id}
                        disabled
                        className="harvest-form-input"
                        style={{ background: '#f1f5f9', cursor: 'not-allowed', fontWeight: 600 }}
                      />
                    </div>

                    <div className="harvest-form-group">
                      <label className="harvest-form-label">Plantation Parcel <span style={{ color: '#ef4444' }}>*</span></label>
                      <select
                        value={formData.parcelId}
                        onChange={(e) => {
                          const parcel = scopedParcels.find(p => p.id === e.target.value);
                          if (parcel) {
                            handleFormChange('parcelId', parcel.id);
                            handleFormChange('farmName', parcel.name);
                          } else {
                            handleFormChange('parcelId', e.target.value);
                          }
                        }}
                        className="harvest-form-select"
                        required
                      >
                        <option value="">-- Choose Plantation Parcel --</option>
                        {scopedParcels.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.id} — {p.name} ({p.areaAcres} Ac)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="harvest-form-group">
                      <label className="harvest-form-label">Biomass Crop Variety <span style={{ color: '#ef4444' }}>*</span></label>
                      <select
                        value={formData.crop}
                        onChange={(e) => handleFormChange('crop', e.target.value)}
                        className="harvest-form-select"
                        required
                      >
                        <option value="">-- Choose Biomass Crop --</option>
                        <option value="Super Napier (CO-5 High Sugar)">Super Napier (CO-5 High Sugar)</option>
                        <option value="Super Napier (Pakchong-1)">Super Napier (Pakchong-1)</option>
                        <option value="Energy Cane (High Fiber Biomass)">Energy Cane (High Fiber)</option>
                        <option value="Paddy / Rice Straw (Dry Baled)">Paddy / Rice Straw (Dry Baled)</option>
                      </select>
                    </div>
                  </div>

                  <div className="harvest-form-grid harvest-form-grid-3" style={{ marginTop: '12px' }}>
                    <div className="harvest-form-group">
                      <label className="harvest-form-label">Acreage to Cut (Acres) <span style={{ color: '#ef4444' }}>*</span></label>
                      <input
                        type="number"
                        min="1"
                        max="500"
                        value={formData.acreage}
                        onChange={(e) => handleFormChange('acreage', e.target.value)}
                        className="harvest-form-input"
                        placeholder="e.g. 40"
                        required
                      />
                    </div>

                    <div className="harvest-form-group">
                      <label className="harvest-form-label">Cut / Ratoon Cycle</label>
                      <select
                        value={formData.cutNumber}
                        onChange={(e) => handleFormChange('cutNumber', e.target.value)}
                        className="harvest-form-select"
                      >
                        <option value="">-- Select Cut / Ratoon Cycle --</option>
                        <option value="Cut #1 of 7">Cut #1 of 7 (Virgin Harvest)</option>
                        <option value="Cut #2 of 7">Cut #2 of 7 (Ratoon 1)</option>
                        <option value="Cut #3 of 7">Cut #3 of 7 (Ratoon 2)</option>
                        <option value="Cut #4 of 7">Cut #4 of 7 (Peak Yield)</option>
                        <option value="Cut #5 of 7">Cut #5 of 7 (Ratoon 4)</option>
                        <option value="Cut #6 of 7">Cut #6 of 7 (Ratoon 5)</option>
                        <option value="Cut #7 of 7">Cut #7 of 7 (Final Ratoon)</option>
                        <option value="Post-Harvest Baling">Post-Harvest Straw Baling</option>
                      </select>
                    </div>

                    <div className="harvest-form-group">
                      <label className="harvest-form-label">Scheduled Harvest Date <span style={{ color: '#ef4444' }}>*</span></label>
                      <input
                        type="date"
                        value={formData.plannedHarvestDate}
                        onChange={(e) => handleFormChange('plannedHarvestDate', e.target.value)}
                        className="harvest-form-input"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2: Yield Estimation & Moisture Parameters */}
                <div className="harvest-form-section">
                  <h4 className="harvest-form-section-title">
                    <TrendingUp size={15} color="#059669" />
                    <span>2. Yield Projections &amp; Ensiling Moisture Targets</span>
                  </h4>

                  <div className="harvest-form-grid harvest-form-grid-3">
                    <div className="harvest-form-group">
                      <label className="harvest-form-label">Estimated Yield (MT)</label>
                      <input
                        type="number"
                        value={formData.estimatedYieldMT}
                        onChange={(e) => handleFormChange('estimatedYieldMT', e.target.value)}
                        className="harvest-form-input"
                        placeholder="Auto calculated"
                      />
                      <span className="harvest-form-hint">
                        ~8 MT/Ac for Green Napier, ~2.5 MT/Ac for Dry Straw
                      </span>
                    </div>

                    <div className="harvest-form-group">
                      <label className="harvest-form-label">Target Moisture Range</label>
                      <input
                        type="text"
                        value={formData.targetMoisture}
                        onChange={(e) => handleFormChange('targetMoisture', e.target.value)}
                        className="harvest-form-input"
                        placeholder="e.g. 65 - 70%"
                      />
                    </div>

                    <div className="harvest-form-group">
                      <label className="harvest-form-label">Cut Moisture (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={formData.moisturePercent}
                        onChange={(e) => handleFormChange('moisturePercent', e.target.value)}
                        className="harvest-form-input"
                        placeholder="e.g. 67.5"
                      />
                    </div>
                  </div>

                  {editingCutId && (
                    <div className="harvest-form-grid harvest-form-grid-2" style={{ marginTop: '12px' }}>
                      <div className="harvest-form-group">
                        <label className="harvest-form-label">Actual Harvested Biomass (MT)</label>
                        <input
                          type="number"
                          value={formData.actualHarvestedMT}
                          onChange={(e) => handleFormChange('actualHarvestedMT', e.target.value)}
                          className="harvest-form-input"
                          placeholder="e.g. 352"
                        />
                      </div>
                      <div className="harvest-form-group">
                        <label className="harvest-form-label">Operational Status</label>
                        <select
                          value={formData.status}
                          onChange={(e) => handleFormChange('status', e.target.value)}
                          className="harvest-form-select"
                        >
                          <option value="Scheduled">Scheduled</option>
                          <option value="Harvest In-Progress">Harvest In-Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                {/* Section 3: Machinery Dispatch & Destination Bunker */}
                <div className="harvest-form-section">
                  <h4 className="harvest-form-section-title">
                    <Tractor size={15} color="#d97706" />
                    <span>3. Harvester Fleet Dispatch &amp; Silage Bunker Allocation</span>
                  </h4>

                  <div className="harvest-form-grid harvest-form-grid-3">
                    <div className="harvest-form-group">
                      <label className="harvest-form-label">Assigned Machinery Fleet <span style={{ color: '#ef4444' }}>*</span></label>
                      <select
                        value={formData.assignedFleet}
                        onChange={(e) => handleFormChange('assignedFleet', e.target.value)}
                        className="harvest-form-select"
                        required
                      >
                        <option value="">-- Choose Machinery Fleet --</option>
                        {scopedFleet.map(m => (
                          <option key={m.id} value={`${m.machine} (${m.type})`}>
                            {m.id} — {m.machine} ({m.capacity})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="harvest-form-group">
                      <label className="harvest-form-label">Destination Silage Bunker <span style={{ color: '#ef4444' }}>*</span></label>
                      <select
                        value={formData.silageBunker}
                        onChange={(e) => handleFormChange('silageBunker', e.target.value)}
                        className="harvest-form-select"
                        required
                      >
                        <option value="">-- Choose Silage Bunker --</option>
                        {scopedBunkers.map(b => (
                          <option key={b.id} value={`${b.name} (${b.ensilingType})`}>
                            {b.id} — {b.name} ({b.fillingPercent}% Full)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="harvest-form-group">
                      <label className="harvest-form-label">Lead Agronomist / Supervisor</label>
                      <input
                        type="text"
                        value={formData.supervisor}
                        onChange={(e) => handleFormChange('supervisor', e.target.value)}
                        className="harvest-form-input"
                        placeholder="e.g. K. Somanna (Agronomist)"
                      />
                    </div>
                  </div>

                  <div className="harvest-form-group" style={{ marginTop: '12px' }}>
                    <label className="harvest-form-label">Field Execution &amp; Weather Notes</label>
                    <textarea
                      rows={2}
                      value={formData.notes}
                      onChange={(e) => handleFormChange('notes', e.target.value)}
                      className="harvest-form-textarea"
                      placeholder="e.g. Soil condition optimal, chop length set to 15-20mm for digester high surface area ensiling..."
                    />
                  </div>
                </div>
              </div>

              <div className="harvest-modal-footer">
                <button
                  type="button"
                  onClick={() => setIsScheduleModalOpen(false)}
                  className="harvest-btn-cancel"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="harvest-btn-submit"
                >
                  <Save size={15} />
                  <span>{editingCutId ? 'Update Harvest Schedule' : 'Confirm & Dispatch Harvest Cut'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD PLANTATION BLOCK                                               */}
      {/* ========================================================================= */}
      {isParcelModalOpen && (
        <div className="harvest-modal-overlay" onClick={() => setIsParcelModalOpen(false)}>
          <div className="harvest-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="harvest-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <MapPin size={20} color="#60a5fa" />
                <div>
                  <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '700', color: '#ffffff' }}>
                    Add Contracted Plantation Block
                  </h3>
                  <div style={{ fontSize: '11px', color: '#93c5fd', marginTop: '2px' }}>
                    Register captive or FPO cultivation acreage, crop variety, and LFOM fertigation loop
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsParcelModalOpen(false)}
                className="harvest-flowchart-close"
                style={{ color: '#ffffff', background: 'rgba(255,255,255,0.1)' }}
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveParcel} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="harvest-modal-body">
                <div className="harvest-form-grid harvest-form-grid-3">
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Block ID</label>
                    <input type="text" className="harvest-form-input" value={parcelForm.id} onChange={(e) => setParcelForm({ ...parcelForm, id: e.target.value })} required />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Plantation Block Name <span style={{ color: '#ef4444' }}>*</span></label>
                    <input type="text" className="harvest-form-input" placeholder="e.g. Kurnool East FPO Cluster" value={parcelForm.name} onChange={(e) => setParcelForm({ ...parcelForm, name: e.target.value })} required />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Area (Acres) <span style={{ color: '#ef4444' }}>*</span></label>
                    <input type="number" min="1" className="harvest-form-input" value={parcelForm.areaAcres} onChange={(e) => setParcelForm({ ...parcelForm, areaAcres: e.target.value })} required />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Crop Variety</label>
                    <input type="text" className="harvest-form-input" value={parcelForm.variety} onChange={(e) => setParcelForm({ ...parcelForm, variety: e.target.value })} required />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Cutting Interval (Days)</label>
                    <input type="number" min="15" className="harvest-form-input" value={parcelForm.cuttingIntervalDays} onChange={(e) => setParcelForm({ ...parcelForm, cuttingIntervalDays: e.target.value })} />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Annual Biomass Yield</label>
                    <input type="text" className="harvest-form-input" value={parcelForm.annualYieldMT} onChange={(e) => setParcelForm({ ...parcelForm, annualYieldMT: e.target.value })} />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Soil Health pH</label>
                    <input type="number" step="0.1" min="4" max="9.5" className="harvest-form-input" value={parcelForm.soilHealthPH} onChange={(e) => setParcelForm({ ...parcelForm, soilHealthPH: e.target.value })} />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Fertigation Source</label>
                    <input type="text" className="harvest-form-input" value={parcelForm.fertigationSource} onChange={(e) => setParcelForm({ ...parcelForm, fertigationSource: e.target.value })} />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Farmer / FPO Contract</label>
                    <input type="text" className="harvest-form-input" value={parcelForm.farmerContract} onChange={(e) => setParcelForm({ ...parcelForm, farmerContract: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="harvest-modal-footer">
                <button type="button" onClick={() => setIsParcelModalOpen(false)} className="harvest-btn-cancel">Cancel</button>
                <button type="submit" className="harvest-btn-submit"><Save size={15} /><span>Save Plantation Block</span></button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: REGISTER MACHINERY UNIT                                            */}
      {/* ========================================================================= */}
      {isFleetModalOpen && (
        <div className="harvest-modal-overlay" onClick={() => setIsFleetModalOpen(false)}>
          <div className="harvest-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="harvest-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Tractor size={20} color="#60a5fa" />
                <div>
                  <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '700', color: '#ffffff' }}>
                    Register Harvester / Machinery Unit
                  </h3>
                  <div style={{ fontSize: '11px', color: '#93c5fd', marginTop: '2px' }}>
                    Add forage harvesters, square balers, or silage transport tippers to the active fleet
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsFleetModalOpen(false)}
                className="harvest-flowchart-close"
                style={{ color: '#ffffff', background: 'rgba(255,255,255,0.1)' }}
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveFleet} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="harvest-modal-body">
                <div className="harvest-form-grid harvest-form-grid-3">
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Unit ID</label>
                    <input type="text" className="harvest-form-input" value={fleetForm.id} onChange={(e) => setFleetForm({ ...fleetForm, id: e.target.value })} required />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Machine Name &amp; Model <span style={{ color: '#ef4444' }}>*</span></label>
                    <input type="text" className="harvest-form-input" placeholder="e.g. John Deere 8500i Harvester" value={fleetForm.machine} onChange={(e) => setFleetForm({ ...fleetForm, machine: e.target.value })} required />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Machine Type</label>
                    <input type="text" className="harvest-form-input" value={fleetForm.type} onChange={(e) => setFleetForm({ ...fleetForm, type: e.target.value })} required />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Harvesting Capacity</label>
                    <input type="text" className="harvest-form-input" value={fleetForm.capacity} onChange={(e) => setFleetForm({ ...fleetForm, capacity: e.target.value })} />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Chop / Cutting Length</label>
                    <input type="text" className="harvest-form-input" value={fleetForm.cuttingLength} onChange={(e) => setFleetForm({ ...fleetForm, cuttingLength: e.target.value })} />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Assigned Operator <span style={{ color: '#ef4444' }}>*</span></label>
                    <input type="text" className="harvest-form-input" placeholder="Operator Name" value={fleetForm.operator} onChange={(e) => setFleetForm({ ...fleetForm, operator: e.target.value })} required />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Current Location</label>
                    <input type="text" className="harvest-form-input" value={fleetForm.activeLocation} onChange={(e) => setFleetForm({ ...fleetForm, activeLocation: e.target.value })} />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Maintenance Status</label>
                    <select className="harvest-form-select" value={fleetForm.maintenanceStatus} onChange={(e) => setFleetForm({ ...fleetForm, maintenanceStatus: e.target.value })}>
                      <option value="">-- Select Maintenance Status --</option>
                      <option value="Operating Normal">Operating Normal</option>
                      <option value="Standby Ready">Standby Ready</option>
                      <option value="Active Hauling">Active Hauling</option>
                      <option value="Scheduled Service">Scheduled Service</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="harvest-modal-footer">
                <button type="button" onClick={() => setIsFleetModalOpen(false)} className="harvest-btn-cancel">Cancel</button>
                <button type="submit" className="harvest-btn-submit"><Save size={15} /><span>Register Machinery</span></button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD SILAGE BUNKER                                                  */}
      {/* ========================================================================= */}
      {isBunkerModalOpen && (
        <div className="harvest-modal-overlay" onClick={() => setIsBunkerModalOpen(false)}>
          <div className="harvest-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="harvest-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Layers size={20} color="#60a5fa" />
                <div>
                  <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '700', color: '#ffffff' }}>
                    Add Silage Bunker / Storage Reserve
                  </h3>
                  <div style={{ fontSize: '11px', color: '#93c5fd', marginTop: '2px' }}>
                    Configure anaerobic ensiling capacity, feedstock type, and storage parameters
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBunkerModalOpen(false)}
                className="harvest-flowchart-close"
                style={{ color: '#ffffff', background: 'rgba(255,255,255,0.1)' }}
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveBunker} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="harvest-modal-body">
                <div className="harvest-form-grid harvest-form-grid-3">
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Bunker ID</label>
                    <input type="text" className="harvest-form-input" value={bunkerForm.id} onChange={(e) => setBunkerForm({ ...bunkerForm, id: e.target.value })} required />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Bunker / Shed Name <span style={{ color: '#ef4444' }}>*</span></label>
                    <input type="text" className="harvest-form-input" placeholder="e.g. Reserve Silage Bunker #04" value={bunkerForm.name} onChange={(e) => setBunkerForm({ ...bunkerForm, name: e.target.value })} required />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Feedstock Type</label>
                    <input type="text" className="harvest-form-input" value={bunkerForm.feedstockType} onChange={(e) => setBunkerForm({ ...bunkerForm, feedstockType: e.target.value })} required />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Total Capacity (MT) <span style={{ color: '#ef4444' }}>*</span></label>
                    <input type="number" min="1" className="harvest-form-input" value={bunkerForm.capacityMT} onChange={(e) => setBunkerForm({ ...bunkerForm, capacityMT: e.target.value })} required />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Current Stock (MT)</label>
                    <input type="number" min="0" className="harvest-form-input" value={bunkerForm.currentStockMT} onChange={(e) => setBunkerForm({ ...bunkerForm, currentStockMT: e.target.value })} />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Core Temp (°C)</label>
                    <input type="number" step="0.1" className="harvest-form-input" value={bunkerForm.temperatureC} onChange={(e) => setBunkerForm({ ...bunkerForm, temperatureC: e.target.value })} />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Ensiling Preservation Method</label>
                    <input type="text" className="harvest-form-input" value={bunkerForm.ensilingType} onChange={(e) => setBunkerForm({ ...bunkerForm, ensilingType: e.target.value })} />
                  </div>
                  <div className="harvest-form-group">
                    <label className="harvest-form-label">Retention / Security Window</label>
                    <input type="text" className="harvest-form-input" value={bunkerForm.retentionDays} onChange={(e) => setBunkerForm({ ...bunkerForm, retentionDays: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="harvest-modal-footer">
                <button type="button" onClick={() => setIsBunkerModalOpen(false)} className="harvest-btn-cancel">Cancel</button>
                <button type="submit" className="harvest-btn-submit"><Save size={15} /><span>Save Silage Bunker</span></button>
              </div>
            </form>
          </div>
        </div>
      )}
      {viewingCut && (
        <div className="harvest-modal-overlay" onClick={() => setViewingCut(null)}>
          <div className="harvest-modal-content" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="harvest-modal-header">
              <div className="harvest-modal-title-group"><Eye size={20} /><h3 className="harvest-modal-title">Harvest Cut Details</h3></div>
              <button type="button" className="harvest-modal-close" onClick={() => setViewingCut(null)}><X size={18} /></button>
            </div>
            <div className="harvest-modal-body">
              <div className="harvest-form-grid harvest-form-grid-3">
                {[
                  ["Batch", viewingCut.id], ["Farm", viewingCut.farmName], ["Crop", viewingCut.crop],
                  ["Acreage", viewingCut.acreage], ["Cut Cycle", viewingCut.cutNumber],
                  ["Planned Date", viewingCut.plannedHarvestDate], ["Estimated Yield", `${viewingCut.estimatedYieldMT || 0} MT`],
                  ["Actual Harvested", `${viewingCut.actualHarvestedMT || 0} MT`], ["Status", viewingCut.status],
                  ["Assigned Fleet", viewingCut.assignedFleet], ["Silage Bunker", viewingCut.silageBunker]
                ].map(([label, value]) => <div className="harvest-form-group" key={label}><label className="harvest-form-label">{label}</label><div>{value || "—"}</div></div>)}
              </div>
            </div>
            <div className="harvest-modal-footer"><button type="button" onClick={() => setViewingCut(null)} className="harvest-btn-cancel">Close</button></div>
          </div>
        </div>
      )}
    </div>
  );

  if (!screenPerm.canView) {
    if (standalone === false) return null;
    return (
      <AccessDenied
        title="Biomass Harvesting Operations"
        message="You do not have permission to view Harvesting & Feedstock Batches. Please contact your administrator."
        userRole={userRole}
        onLogout={onLogout}
      />
    );
  }

  if (standalone === false) {
    return content;
  }

  return (
    <div className="sco-container" style={{ display: "flex", minHeight: "100vh", background: "#f8fafc" }}>
      <Sidebar userRole={userRole} onLogout={onLogout} />
      <div className="sco-main" style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, minHeight: "100vh" }}>
        <Header
          title={{
            dashboard: 'Harvesting Dashboard',
            'harvest-cycles': 'Active Harvesting Cycles',
            'plantation-parcels': 'Contracted Plantation Blocks',
            'machinery-fleet': 'Forage Harvesters & Machinery Fleet',
            'silage-bunkers': 'Silage Bunkers & Ensiling Reserve'
          }[activeTab] || 'Biomass Harvesting Operations'}
          onLogout={onLogout}
        />
        <div style={{ flex: 1, width: "100%", overflowY: "auto" }}>
          {content}
        </div>
        {deleteConfirm && (
          <div className="harvest-modal-overlay" onClick={() => setDeleteConfirm(null)}>
            <div className="harvest-modal-content" style={{ maxWidth: '420px', backgroundColor: '#ffffff', borderRadius: '14px', overflow: 'hidden' }} onClick={(e) => e.stopPropagation()}>
              <div className="harvest-modal-header">
                <div className="harvest-modal-title-group">
                  <AlertCircle size={20} color="#ef4444" />
                  <h3 className="harvest-modal-title">{deleteConfirm.title}</h3>
                </div>
                <button type="button" className="harvest-modal-close" onClick={() => setDeleteConfirm(null)}>
                  <X size={18} />
                </button>
              </div>
              <div style={{ padding: '20px', backgroundColor: '#ffffff' }}>
                <p style={{ margin: 0, fontSize: '14px', color: '#334155', lineHeight: 1.5 }}>
                  {deleteConfirm.message}
                </p>
              </div>
              <div className="harvest-modal-footer">
                <button type="button" onClick={() => setDeleteConfirm(null)} className="harvest-btn-cancel">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={executeConfirmDelete}
                  className="harvest-btn-submit"
                  style={{ backgroundColor: '#dc2626', borderColor: '#dc2626' }}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

