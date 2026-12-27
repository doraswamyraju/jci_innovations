import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  PlusCircle,
  Download,
  Lock,
  Eye,
  EyeOff,
  Copy,
  Check,
  KeyRound,
  Wrench,
  History,
  Repeat,
  Trash2,
  Edit3,
  X,
  ExternalLink,
  Search,
  Users,
  QrCode,
  Upload,
  AlertCircle,
  Globe,
  Package
} from 'lucide-react';
import { DatabaseService } from '../services/databaseService';
import { readAndCompressImageFile } from '../utils/siteSettings';
import { exportToCSV, formatINR } from '../utils/storage';

const DIGITAL_CATEGORIES = [
  'Social Media',
  'Email / Google Workspace',
  'Domain & Hosting',
  'Cloud / App Platform',
  'Design & Software',
  'Banking / UPI Portal',
  'WhatsApp Business',
  'Other Digital'
];

const TANGIBLE_CATEGORIES = [
  'Audio / Visual (PA, Projector)',
  'Regalia & Badges',
  'Flags & Branding',
  'IT & Electronics',
  'Furniture & Fixtures',
  'Medical / Community Gear',
  'Other Physical'
];

const TWO_FA_METHODS = [
  'Authenticator App',
  'SMS OTP',
  'Email OTP',
  'Backup Codes Only',
  'Hardware Key',
  'None (Enable Recommended)'
];

const CONDITIONS = ['Excellent', 'Good', 'Needs Repair', 'Out of Service'];

const SERVICE_TYPES = [
  'Routine Servicing',
  'Repair / Fix',
  'Part / Battery Replacement',
  'Warranty Claim',
  'Cleaning / Calibration',
  'Software / Firmware Update'
];

export default function ChapterAssetsTab({
  assets = [],
  members = [],
  currentUser,
  canManageAssets = false,
  isTopAdmin = false,
  onAssetsChange,
  showToast
}) {
  const [typeFilter, setTypeFilter] = useState('ALL'); // 'ALL' | 'DIGITAL' | 'TANGIBLE'
  const [searchQuery, setSearchQuery] = useState('');

  // Revealed secrets cache { [assetId]: { password, backupCodes, recoveryEmail, recoveryPhone, backupNotes } }
  const [revealedSecrets, setRevealedSecrets] = useState({});
  const [copiedKey, setCopiedKey] = useState('');

  // Modals
  const [showAssetModal, setShowAssetModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [assetForm, setAssetForm] = useState({});
  const [saving, setSaving] = useState(false);

  const [accessModalAsset, setAccessModalAsset] = useState(null);
  const [accessDraftIds, setAccessDraftIds] = useState([]);

  const [transferTarget, setTransferTarget] = useState(null);
  const [transferForm, setTransferForm] = useState({ toCustodian: '', condition: 'Good', location: '', date: '', notes: '' });

  const [serviceTarget, setServiceTarget] = useState(null);
  const [serviceForm, setServiceForm] = useState({ date: '', type: 'Routine Servicing', vendorName: '', vendorPhone: '', costINR: '', workDone: '', nextServiceDue: '', receiptImage: '' });

  const [historyDrawerAsset, setHistoryDrawerAsset] = useState(null);
  const [historyDrawerTab, setHistoryDrawerTab] = useState('holding'); // 'holding' | 'service' | 'audit'
  const [qrLabelAsset, setQrLabelAsset] = useState(null);

  const assignableMembers = useMemo(
    () => (Array.isArray(members) ? members : []).filter((m) => m && m.role !== 'super_admin'),
    [members]
  );

  const digitalAssets = useMemo(() => assets.filter((a) => String(a?.assetType).toUpperCase() === 'DIGITAL'), [assets]);
  const tangibleAssets = useMemo(() => assets.filter((a) => String(a?.assetType).toUpperCase() !== 'DIGITAL'), [assets]);

  const todayStr = new Date().toISOString().slice(0, 10);
  const duesCount = useMemo(() => {
    const soonMs = Date.now() + 30 * 86400000;
    const soonStr = new Date(soonMs).toISOString().slice(0, 10);
    return assets.filter((a) => {
      if (a.assetType === 'DIGITAL' && a.renewalDate && a.renewalDate <= soonStr) return true;
      if (a.assetType !== 'DIGITAL' && a.nextServiceDue && a.nextServiceDue <= soonStr) return true;
      return false;
    }).length;
  }, [assets]);

  const totalValuation = useMemo(
    () => tangibleAssets.reduce((sum, a) => sum + (Number(a.valuationINR) || 0), 0),
    [tangibleAssets]
  );

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assets.filter((a) => {
      const isDig = String(a?.assetType).toUpperCase() === 'DIGITAL';
      if (typeFilter === 'DIGITAL' && !isDig) return false;
      if (typeFilter === 'TANGIBLE' && isDig) return false;
      if (!q) return true;
      return (
        String(a.name || '').toLowerCase().includes(q) ||
        String(a.assetTag || '').toLowerCase().includes(q) ||
        String(a.category || '').toLowerCase().includes(q) ||
        String(a.custodian || '').toLowerCase().includes(q) ||
        String(a.handle || '').toLowerCase().includes(q) ||
        String(a.username || '').toLowerCase().includes(q) ||
        String(a.brandModel || '').toLowerCase().includes(q) ||
        String(a.location || '').toLowerCase().includes(q)
      );
    });
  }, [assets, typeFilter, searchQuery]);

  const handleCopyText = async (key, text) => {
    try {
      await navigator.clipboard.writeText(String(text || ''));
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1800);
      showToast?.('✓ Copied to clipboard');
    } catch {
      showToast?.('Could not copy');
    }
  };

  const handleRevealSecret = async (asset) => {
    if (revealedSecrets[asset.id]) {
      setRevealedSecrets((prev) => {
        const copy = { ...prev };
        delete copy[asset.id];
        return copy;
      });
      return;
    }
    const res = await DatabaseService.assetAction({ action: 'reveal_secret', assetId: asset.id }, currentUser);
    if (res?.ok) {
      setRevealedSecrets((prev) => ({
        ...prev,
        [asset.id]: {
          password: res.data?.password || '',
          backupCodes: res.data?.backupCodes || '',
          recoveryEmail: res.data?.recoveryEmail || '',
          recoveryPhone: res.data?.recoveryPhone || '',
          backupNotes: res.data?.backupNotes || ''
        }
      }));
      if (res.data?.asset) {
        onAssetsChange?.(assets.map((a) => (a.id === asset.id ? res.data.asset : a)));
      }
    } else {
      showToast?.(res?.error || 'You do not have permission to view this password.');
    }
  };

  const openCreateModal = (defaultType = 'DIGITAL') => {
    setEditingAsset(null);
    setAssetForm({
      assetType: defaultType,
      name: '',
      category: defaultType === 'DIGITAL' ? DIGITAL_CATEGORIES[0] : TANGIBLE_CATEGORIES[0],
      custodian: currentUser?.fullName || '',
      notes: '',
      // Digital
      loginUrl: '',
      handle: '',
      username: '',
      password: '',
      recoveryEmail: '',
      recoveryPhone: '',
      twoFactorMethod: 'SMS OTP',
      twoFactorHolder: '',
      backupCodes: '',
      backupNotes: '',
      renewalDate: '',
      annualCostINR: '',
      allowedViewerIds: [],
      // Tangible
      brandModel: '',
      serialNumber: '',
      purchaseDate: todayStr,
      valuationINR: '',
      condition: 'Excellent',
      location: 'Chapter Secretariat, Tirupati',
      nextServiceDue: '',
      photoUrl: '',
      invoiceUrl: ''
    });
    setShowAssetModal(true);
  };

  const openEditModal = (asset) => {
    setEditingAsset(asset);
    setAssetForm({
      ...asset,
      password: '',
      backupCodes: '',
      allowedViewerIds: Array.isArray(asset.allowedViewerIds) ? [...asset.allowedViewerIds] : []
    });
    setShowAssetModal(true);
  };

  const handleUploadAssetFile = async (e, field, maxDim = 900) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImageFile(file, maxDim, false);
      if (field === 'receiptImage') {
        setServiceForm((prev) => ({ ...prev, receiptImage: dataUrl }));
      } else {
        setAssetForm((prev) => ({ ...prev, [field]: dataUrl }));
      }
      showToast?.('✓ File attached.');
    } catch (err) {
      showToast?.(err.message || 'Could not process image.');
    }
  };

  const handleSaveAsset = async (e) => {
    e.preventDefault();
    if (!String(assetForm.name || '').trim()) {
      showToast?.('Please enter the Asset Name.');
      return;
    }
    setSaving(true);
    try {
      const res = await DatabaseService.assetAction(
        {
          action: 'save',
          asset: {
            ...assetForm,
            id: editingAsset?.id || undefined
          }
        },
        currentUser
      );
      if (res?.ok && Array.isArray(res.data?.assets)) {
        onAssetsChange?.(res.data.assets);
        setShowAssetModal(false);
        setEditingAsset(null);
        showToast?.(editingAsset ? '✓ Asset updated & synced to VPS!' : '✓ Asset registered & encrypted in Chapter Vault!');
      } else {
        showToast?.(res?.error || 'Could not save asset.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAccess = async () => {
    if (!accessModalAsset) return;
    const res = await DatabaseService.assetAction(
      { action: 'update_access', assetId: accessModalAsset.id, allowedViewerIds: accessDraftIds },
      currentUser
    );
    if (res?.ok && Array.isArray(res.data?.assets)) {
      onAssetsChange?.(res.data.assets);
      setAccessModalAsset(null);
      showToast?.('✓ Digital asset access permissions updated!');
    } else {
      showToast?.(res?.error || 'Could not update access.');
    }
  };

  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    if (!transferTarget || !transferForm.toCustodian.trim()) return;
    const res = await DatabaseService.assetAction(
      { action: 'transfer_custody', assetId: transferTarget.id, ...transferForm },
      currentUser
    );
    if (res?.ok && Array.isArray(res.data?.assets)) {
      onAssetsChange?.(res.data.assets);
      setTransferTarget(null);
      showToast?.('✓ Custody transferred & recorded in Holding History!');
    } else {
      showToast?.(res?.error || 'Transfer failed.');
    }
  };

  const handleServiceSubmit = async (e) => {
    e.preventDefault();
    if (!serviceTarget) return;
    const res = await DatabaseService.assetAction(
      { action: 'add_service', assetId: serviceTarget.id, serviceRecord: serviceForm },
      currentUser
    );
    if (res?.ok && Array.isArray(res.data?.assets)) {
      onAssetsChange?.(res.data.assets);
      setServiceTarget(null);
      showToast?.('✓ Service record saved to history!');
    } else {
      showToast?.(res?.error || 'Could not add service log.');
    }
  };

  const handleDeleteAsset = async (asset) => {
    if (!window.confirm(`Permanently delete "${asset.name}" (${asset.assetTag || ''})?`)) return;
    const res = await DatabaseService.assetAction({ action: 'delete', assetId: asset.id }, currentUser);
    if (res?.ok && Array.isArray(res.data?.assets)) {
      onAssetsChange?.(res.data.assets);
      showToast?.('✓ Asset removed.');
    } else {
      showToast?.(res?.error || 'Could not delete asset.');
    }
  };

  const handleExportTangibleCSV = () => {
    exportToCSV(
      'JCI_Physical_Assets_Register',
      [
        { label: 'Tag', key: 'assetTag' },
        { label: 'Asset Name', key: 'name' },
        { label: 'Category', key: 'category' },
        { label: 'Brand / Model', key: 'brandModel' },
        { label: 'Serial No', key: 'serialNumber' },
        { label: 'Condition', key: 'condition' },
        { label: 'Current Custodian', key: 'custodian' },
        { label: 'Location', key: 'location' },
        { label: 'Valuation (INR)', key: 'valuationINR' },
        { label: 'Purchase Date', key: 'purchaseDate' },
        { label: 'Next Service Due', key: 'nextServiceDue' },
        { label: 'Total Service Cost', getValue: (a) => (a.serviceHistory || []).reduce((s, r) => s + (Number(r.costINR) || 0), 0) }
      ],
      tangibleAssets
    );
    showToast?.('✓ Physical Assets CSV exported!');
  };

  const handleExportDigitalCSV = () => {
    exportToCSV(
      'JCI_Digital_Assets_Directory_NoPasswords',
      [
        { label: 'Tag', key: 'assetTag' },
        { label: 'Platform / Asset', key: 'name' },
        { label: 'Category', key: 'category' },
        { label: 'Handle / Page', key: 'handle' },
        { label: 'Username / Email', key: 'username' },
        { label: 'Login URL', key: 'loginUrl' },
        { label: '2FA Method', key: 'twoFactorMethod' },
        { label: '2FA Holder', key: 'twoFactorHolder' },
        { label: 'Renewal Date', key: 'renewalDate' },
        { label: 'Owner / Custodian', key: 'custodian' }
      ],
      digitalAssets
    );
    showToast?.('✓ Digital Assets Directory CSV exported (passwords excluded for security)!');
  };

  const handleExportServiceCSV = () => {
    const rows = [];
    tangibleAssets.forEach((a) => {
      (a.serviceHistory || []).forEach((s) => {
        rows.push({
          assetTag: a.assetTag,
          assetName: a.name,
          ...s
        });
      });
    });
    exportToCSV(
      'JCI_Assets_Service_History',
      [
        { label: 'Asset Tag', key: 'assetTag' },
        { label: 'Asset Name', key: 'assetName' },
        { label: 'Date', key: 'date' },
        { label: 'Service Type', key: 'type' },
        { label: 'Vendor', key: 'vendorName' },
        { label: 'Vendor Phone', key: 'vendorPhone' },
        { label: 'Cost (INR)', key: 'costINR' },
        { label: 'Work Done', key: 'workDone' },
        { label: 'Next Service Due', key: 'nextServiceDue' },
        { label: 'Recorded By', key: 'recordedBy' }
      ],
      rows
    );
    showToast?.('✓ Service History CSV exported!');
  };

  const activeHistoryAsset = historyDrawerAsset
    ? assets.find((a) => a.id === historyDrawerAsset.id) || historyDrawerAsset
    : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Header Card */}
      <div style={{
        background: '#ffffff',
        borderRadius: '16px',
        border: '1px solid #e2e8f0',
        padding: '20px 22px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '14px'
      }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#eff6ff', color: '#0369a1', padding: '3px 9px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: '800', textTransform: 'uppercase', marginBottom: '5px' }}>
            <ShieldCheck size={12} />
            <span>Encrypted VPS Vault • AES-256-GCM</span>
          </div>
          <h2 style={{ fontSize: '1.28rem', fontWeight: '800', color: '#0b1f44', margin: '0 0 3px 0' }}>
            Chapter Assets — Digital Vault &amp; Physical Register
          </h2>
          <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
            Manage social/email logins with recovery backups &amp; per-asset permissions, plus physical equipment holding &amp; service timelines.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {canManageAssets && (
            <>
              <button
                type="button"
                onClick={() => openCreateModal('DIGITAL')}
                style={{ background: '#0b1f44', color: '#ffffff', border: 'none', padding: '9px 14px', borderRadius: '9px', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <KeyRound size={15} />
                <span>+ Digital Asset</span>
              </button>
              <button
                type="button"
                onClick={() => openCreateModal('TANGIBLE')}
                style={{ background: '#005696', color: '#ffffff', border: 'none', padding: '9px 14px', borderRadius: '9px', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <PlusCircle size={15} />
                <span>+ Physical Asset</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px' }}>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px 16px' }}>
          <div style={{ fontSize: '0.68rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>Total Assets</div>
          <div style={{ fontSize: '1.38rem', fontWeight: '900', color: '#0b1f44', marginTop: '2px' }}>{assets.length}</div>
        </div>
        <div style={{ background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: '14px', padding: '14px 16px' }}>
          <div style={{ fontSize: '0.68rem', fontWeight: '700', color: '#6d28d9', textTransform: 'uppercase' }}>Digital Accounts</div>
          <div style={{ fontSize: '1.38rem', fontWeight: '900', color: '#5b21b6', marginTop: '2px' }}>{digitalAssets.length}</div>
        </div>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '14px', padding: '14px 16px' }}>
          <div style={{ fontSize: '0.68rem', fontWeight: '700', color: '#0369a1', textTransform: 'uppercase' }}>Physical Items</div>
          <div style={{ fontSize: '1.38rem', fontWeight: '900', color: '#005696', marginTop: '2px' }}>{tangibleAssets.length}</div>
        </div>
        <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '14px', padding: '14px 16px' }}>
          <div style={{ fontSize: '0.68rem', fontWeight: '700', color: '#047857', textTransform: 'uppercase' }}>Physical Valuation</div>
          <div style={{ fontSize: '1.38rem', fontWeight: '900', color: '#065f46', marginTop: '2px' }}>{formatINR(totalValuation)}</div>
        </div>
        <div style={{ background: duesCount > 0 ? '#fffbeb' : '#ffffff', border: `1px solid ${duesCount > 0 ? '#fcd34d' : '#e2e8f0'}`, borderRadius: '14px', padding: '14px 16px' }}>
          <div style={{ fontSize: '0.68rem', fontWeight: '700', color: duesCount > 0 ? '#b45309' : '#64748b', textTransform: 'uppercase' }}>Due in 30 Days</div>
          <div style={{ fontSize: '1.38rem', fontWeight: '900', color: duesCount > 0 ? '#92400e' : '#0f172a', marginTop: '2px' }}>{duesCount}</div>
        </div>
      </div>

      {/* Filter Tabs, Search & Exports */}
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {[
            { id: 'ALL', label: `All (${assets.length})` },
            { id: 'DIGITAL', label: `Digital Vault (${digitalAssets.length})` },
            { id: 'TANGIBLE', label: `Physical / Tangible (${tangibleAssets.length})` }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              style={{
                padding: '7px 14px',
                borderRadius: '999px',
                fontSize: '0.78rem',
                fontWeight: '700',
                cursor: 'pointer',
                border: `1px solid ${typeFilter === tab.id ? '#005696' : '#cbd5e1'}`,
                background: typeFilter === tab.id ? '#005696' : '#f8fafc',
                color: typeFilter === tab.id ? '#ffffff' : '#334155'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', flex: '1 1 320px', justifyContent: 'flex-end' }}>
          <div style={{ flex: '1 1 200px', maxWidth: '300px', display: 'flex', alignItems: 'center', gap: '7px', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '9px', padding: '6px 10px' }}>
            <Search size={15} color="#64748b" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search assets, tags, custodian..."
              style={{ width: '100%', border: 'none', outline: 'none', background: 'transparent', fontSize: '0.8rem' }}
            />
          </div>
          <button type="button" onClick={handleExportTangibleCSV} style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', color: '#0f172a', padding: '6px 10px', borderRadius: '8px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Download size={13} /> Physical CSV
          </button>
          <button type="button" onClick={handleExportServiceCSV} style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', color: '#0f172a', padding: '6px 10px', borderRadius: '8px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Download size={13} /> Service CSV
          </button>
          <button type="button" onClick={handleExportDigitalCSV} style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', color: '#0f172a', padding: '6px 10px', borderRadius: '8px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Download size={13} /> Digital CSV
          </button>
        </div>
      </div>

      {/* Assets Grid */}
      {filteredAssets.length === 0 ? (
        <div style={{ background: '#ffffff', border: '1.5px dashed #cbd5e1', borderRadius: '16px', padding: '44px 20px', textAlign: 'center', color: '#64748b' }}>
          <ShieldCheck size={40} color="#94a3b8" style={{ marginBottom: '10px' }} />
          <div style={{ fontWeight: '800', color: '#0f172a', marginBottom: '4px' }}>No Chapter Assets Found</div>
          <div style={{ fontSize: '0.82rem', marginBottom: '14px' }}>
            Add social/email logins to the encrypted Digital Vault or register PA systems, projectors &amp; regalia under Physical Assets.
          </div>
          {canManageAssets && (
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button type="button" onClick={() => openCreateModal('DIGITAL')} style={{ background: '#0b1f44', color: '#fff', border: 'none', padding: '9px 14px', borderRadius: '9px', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer' }}>
                + Add Digital Asset
              </button>
              <button type="button" onClick={() => openCreateModal('TANGIBLE')} style={{ background: '#005696', color: '#fff', border: 'none', padding: '9px 14px', borderRadius: '9px', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer' }}>
                + Add Physical Asset
              </button>
            </div>
          )}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
          {filteredAssets.map((asset) => {
            const isDigital = String(asset.assetType).toUpperCase() === 'DIGITAL';
            if (isDigital) {
              const revealed = revealedSecrets[asset.id];
              const renewalOverdue = asset.renewalDate && asset.renewalDate <= todayStr;
              const viewerNames = (asset.allowedViewerIds || [])
                .map((id) => assignableMembers.find((m) => m.id === id)?.fullName)
                .filter(Boolean);
              return (
                <div
                  key={asset.id}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #ddd6fe',
                    borderTop: '4px solid #6d28d9',
                    borderRadius: '16px',
                    padding: '18px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '4px' }}>
                        <span style={{ background: '#ede9fe', color: '#5b21b6', fontSize: '0.66rem', fontWeight: '800', padding: '2px 8px', borderRadius: '999px' }}>
                          DIGITAL • {asset.assetTag}
                        </span>
                        <span style={{ background: '#f1f5f9', color: '#475569', fontSize: '0.66rem', fontWeight: '700', padding: '2px 8px', borderRadius: '999px' }}>
                          {asset.category}
                        </span>
                        {renewalOverdue && (
                          <span style={{ background: '#fee2e2', color: '#b91c1c', fontSize: '0.66rem', fontWeight: '800', padding: '2px 8px', borderRadius: '999px' }}>
                            RENEWAL DUE
                          </span>
                        )}
                      </div>
                      <h3 style={{ fontSize: '1.02rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>{asset.name}</h3>
                      {asset.handle && <div style={{ fontSize: '0.74rem', color: '#0284c7', fontWeight: '600' }}>{asset.handle}</div>}
                    </div>
                    {asset.loginUrl && (
                      <a href={asset.loginUrl.startsWith('http') ? asset.loginUrl : `https://${asset.loginUrl}`} target="_blank" rel="noreferrer" title="Open Login Page" style={{ color: '#005696', padding: '4px' }}>
                        <ExternalLink size={16} />
                      </a>
                    )}
                  </div>

                  {/* Credentials Box */}
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.78rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <span style={{ color: '#64748b' }}>Login: <strong style={{ color: '#0f172a' }}>{asset.username || 'Not set'}</strong></span>
                      {asset.username && (
                        <button type="button" onClick={() => handleCopyText(`u-${asset.id}`, asset.username)} style={{ background: 'none', border: 'none', color: '#005696', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '0.7rem', fontWeight: '700' }}>
                          {copiedKey === `u-${asset.id}` ? <Check size={12} /> : <Copy size={12} />} Copy
                        </button>
                      )}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <span style={{ color: '#64748b' }}>
                        Password:{' '}
                        <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>
                          {!asset.canViewSecret
                            ? '🔒 Restricted by President'
                            : revealed
                            ? (revealed.password || '(Not stored)')
                            : (asset.hasPassword ? '••••••••••••' : '(Not stored)')}
                        </strong>
                      </span>
                      {asset.canViewSecret && asset.hasPassword && (
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button type="button" onClick={() => handleRevealSecret(asset)} style={{ background: '#ede9fe', border: 'none', color: '#5b21b6', borderRadius: '6px', padding: '3px 7px', fontSize: '0.68rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                            {revealed ? <EyeOff size={12} /> : <Eye size={12} />}
                            {revealed ? 'Hide' : 'Reveal'}
                          </button>
                          {revealed?.password && (
                            <button type="button" onClick={() => handleCopyText(`p-${asset.id}`, revealed.password)} style={{ background: '#e0f2fe', border: 'none', color: '#0369a1', borderRadius: '6px', padding: '3px 7px', fontSize: '0.68rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                              <Copy size={12} /> Copy
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Recovery & Backup Details */}
                  <div style={{ background: '#f5f3ff', border: '1px solid #ede9fe', borderRadius: '10px', padding: '9px 12px', fontSize: '0.74rem', color: '#3b0764', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <div style={{ fontWeight: '800', fontSize: '0.68rem', color: '#6d28d9', textTransform: 'uppercase' }}>Recovery &amp; Backup Details</div>
                    <div><strong>Recovery Email:</strong> {asset.recoveryEmail || 'Not set'}</div>
                    <div><strong>Recovery Phone:</strong> {asset.recoveryPhone || 'Not set'}</div>
                    <div><strong>2FA:</strong> {asset.twoFactorMethod || 'Not specified'}{asset.twoFactorHolder ? ` • Held by ${asset.twoFactorHolder}` : ''}</div>
                    {asset.canViewSecret && asset.backupNotes && (
                      <div style={{ marginTop: '2px', color: '#4c1d95' }}><strong>Backup Notes:</strong> {asset.backupNotes}</div>
                    )}
                    {revealed?.backupCodes && (
                      <div style={{ marginTop: '4px', background: '#ffffff', border: '1px solid #ddd6fe', borderRadius: '6px', padding: '5px 8px', fontFamily: 'monospace', fontSize: '0.72rem', whiteSpace: 'pre-wrap' }}>
                        <strong>Backup Codes:</strong>{'\n'}{revealed.backupCodes}
                      </div>
                    )}
                  </div>

                  {/* Metadata */}
                  <div style={{ fontSize: '0.72rem', color: '#64748b', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <div><strong>Custodian:</strong> {asset.custodian || 'Chapter Secretariat'}</div>
                    {asset.renewalDate && <div><strong>Renewal Due:</strong> {asset.renewalDate}{asset.annualCostINR > 0 ? ` (${formatINR(asset.annualCostINR)}/yr)` : ''}</div>}
                    <div><strong>Password Access:</strong> President &amp; Super Admin{viewerNames.length > 0 ? ` + ${viewerNames.join(', ')}` : ' only'}</div>
                  </div>

                  {/* Actions */}
                  <div style={{ marginTop: 'auto', display: 'flex', gap: '6px', flexWrap: 'wrap', paddingTop: '6px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setHistoryDrawerAsset(asset);
                        setHistoryDrawerTab('audit');
                      }}
                      style={{ background: '#f8fafc', border: '1px solid #cbd5e1', color: '#334155', padding: '6px 9px', borderRadius: '7px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      <History size={12} /> Audit ({(asset.auditLog || []).length})
                    </button>
                    {isTopAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setAccessModalAsset(asset);
                          setAccessDraftIds(Array.isArray(asset.allowedViewerIds) ? [...asset.allowedViewerIds] : []);
                        }}
                        style={{ background: '#ede9fe', border: '1px solid #c4b5fd', color: '#5b21b6', padding: '6px 9px', borderRadius: '7px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        <Users size={12} /> Access ({(asset.allowedViewerIds || []).length})
                      </button>
                    )}
                    {(isTopAdmin || asset.canViewSecret) && (
                      <button
                        type="button"
                        onClick={() => openEditModal(asset)}
                        style={{ background: '#eff6ff', border: '1px solid #bfdbfe', color: '#0369a1', padding: '6px 9px', borderRadius: '7px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        <Edit3 size={12} /> Edit
                      </button>
                    )}
                    {isTopAdmin && (
                      <button
                        type="button"
                        onClick={() => handleDeleteAsset(asset)}
                        style={{ background: '#fee2e2', border: '1px solid #fecaca', color: '#dc2626', padding: '6px 8px', borderRadius: '7px', fontSize: '0.72rem', cursor: 'pointer', marginLeft: 'auto' }}
                        title="Delete"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>
              );
            }

            // TANGIBLE / PHYSICAL ASSET CARD
            const totalServiceSpend = (asset.serviceHistory || []).reduce((s, r) => s + (Number(r.costINR) || 0), 0);
            const serviceDueSoon = asset.nextServiceDue && asset.nextServiceDue <= todayStr;
            const condBg = asset.condition === 'Excellent' ? '#dcfce7' : asset.condition === 'Good' ? '#e0f2fe' : '#fee2e2';
            const condColor = asset.condition === 'Excellent' ? '#166534' : asset.condition === 'Good' ? '#0369a1' : '#b91c1c';

            return (
              <div
                key={asset.id}
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderTop: '4px solid #005696',
                  borderRadius: '16px',
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
              >
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  {asset.photoUrl ? (
                    <img src={asset.photoUrl} alt={asset.name} style={{ width: '62px', height: '62px', borderRadius: '12px', objectFit: 'cover', border: '1px solid #cbd5e1', flexShrink: 0 }} />
                  ) : (
                    <div style={{ width: '62px', height: '62px', borderRadius: '12px', background: '#eff6ff', border: '1px solid #bfdbfe', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Package size={24} color="#005696" />
                    </div>
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginBottom: '3px' }}>
                      <span style={{ background: '#e0f2fe', color: '#0369a1', fontSize: '0.66rem', fontWeight: '800', padding: '2px 7px', borderRadius: '999px' }}>
                        {asset.assetTag}
                      </span>
                      <span style={{ background: condBg, color: condColor, fontSize: '0.66rem', fontWeight: '800', padding: '2px 7px', borderRadius: '999px' }}>
                        {asset.condition || 'Good'}
                      </span>
                      {serviceDueSoon && (
                        <span style={{ background: '#fef3c7', color: '#92400e', fontSize: '0.66rem', fontWeight: '800', padding: '2px 7px', borderRadius: '999px' }}>
                          SERVICE DUE
                        </span>
                      )}
                    </div>
                    <h3 style={{ fontSize: '1.02rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>{asset.name}</h3>
                    <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                      {asset.category}{asset.brandModel ? ` • ${asset.brandModel}` : ''}
                    </div>
                  </div>
                </div>

                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px 12px', fontSize: '0.76rem', color: '#334155', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <div><strong>Current Holder:</strong> {asset.custodian || 'Chapter Secretariat'}</div>
                  <div><strong>Location:</strong> {asset.location || 'Not set'}</div>
                  {asset.serialNumber && <div><strong>Serial No:</strong> {asset.serialNumber}</div>}
                  <div><strong>Valuation:</strong> {formatINR(asset.valuationINR || 0)}{asset.purchaseDate ? ` • Bought ${asset.purchaseDate}` : ''}</div>
                  <div><strong>Service Spend:</strong> {formatINR(totalServiceSpend)} ({(asset.serviceHistory || []).length} log{(asset.serviceHistory || []).length === 1 ? '' : 's'})</div>
                  {asset.nextServiceDue && <div><strong>Next Service Due:</strong> {asset.nextServiceDue}</div>}
                </div>

                <div style={{ marginTop: 'auto', display: 'flex', gap: '6px', flexWrap: 'wrap', paddingTop: '6px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setHistoryDrawerAsset(asset);
                      setHistoryDrawerTab('holding');
                    }}
                    style={{ background: '#eff6ff', border: '1px solid #bfdbfe', color: '#0369a1', padding: '6px 9px', borderRadius: '7px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    <History size={12} /> Holding ({(asset.holdingHistory || []).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHistoryDrawerAsset(asset);
                      setHistoryDrawerTab('service');
                    }}
                    style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#b45309', padding: '6px 9px', borderRadius: '7px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    <Wrench size={12} /> Service ({(asset.serviceHistory || []).length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrLabelAsset(asset)}
                    style={{ background: '#f8fafc', border: '1px solid #cbd5e1', color: '#334155', padding: '6px 8px', borderRadius: '7px', fontSize: '0.72rem', cursor: 'pointer' }}
                    title="Printable QR Label"
                  >
                    <QrCode size={13} />
                  </button>
                  {canManageAssets && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setTransferTarget(asset);
                          setTransferForm({ toCustodian: '', condition: asset.condition || 'Good', location: asset.location || '', date: todayStr, notes: '' });
                        }}
                        style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', color: '#0f172a', padding: '6px 9px', borderRadius: '7px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        <Repeat size={12} /> Transfer
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setServiceTarget(asset);
                          setServiceForm({ date: todayStr, type: 'Routine Servicing', vendorName: '', vendorPhone: '', costINR: '', workDone: '', nextServiceDue: '', receiptImage: '' });
                        }}
                        style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857', padding: '6px 9px', borderRadius: '7px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}
                      >
                        + Log Service
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(asset)}
                        style={{ background: '#eff6ff', border: '1px solid #bfdbfe', color: '#0369a1', padding: '6px 8px', borderRadius: '7px', fontSize: '0.72rem', cursor: 'pointer' }}
                        title="Edit"
                      >
                        <Edit3 size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAsset(asset)}
                        style={{ background: '#fee2e2', border: '1px solid #fecaca', color: '#dc2626', padding: '6px 8px', borderRadius: '7px', fontSize: '0.72rem', cursor: 'pointer' }}
                        title="Delete"
                      >
                        <Trash2 size={12} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL 1: CREATE / EDIT ASSET (DIGITAL OR TANGIBLE) */}
      {showAssetModal && (
        <div onClick={() => setShowAssetModal(false)} style={{ position: 'fixed', inset: 0, zIndex: 1350, background: 'rgba(6,18,44,0.72)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#ffffff', borderRadius: '18px', width: '100%', maxWidth: '600px', maxHeight: '92vh', overflowY: 'auto', padding: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: '800', color: '#0b1f44' }}>
                {editingAsset ? `Edit ${assetForm.assetType === 'DIGITAL' ? 'Digital' : 'Physical'} Asset` : 'Register Chapter Asset'}
              </h3>
              <button type="button" onClick={() => setShowAssetModal(false)} style={{ background: '#f1f5f9', border: 'none', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>

            {!editingAsset && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '14px' }}>
                {[
                  { id: 'DIGITAL', label: 'Digital Asset (Login / Vault)', icon: Lock },
                  { id: 'TANGIBLE', label: 'Physical Asset (Equipment)', icon: Package }
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = assetForm.assetType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAssetForm((prev) => ({
                        ...prev,
                        assetType: opt.id,
                        category: opt.id === 'DIGITAL' ? DIGITAL_CATEGORIES[0] : TANGIBLE_CATEGORIES[0]
                      }))}
                      style={{
                        padding: '10px',
                        borderRadius: '10px',
                        border: active ? '2px solid #005696' : '1px solid #cbd5e1',
                        background: active ? '#eff6ff' : '#f8fafc',
                        color: active ? '#005696' : '#475569',
                        fontSize: '0.78rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px'
                      }}
                    >
                      <Icon size={15} /> {opt.label}
                    </button>
                  );
                })}
              </div>
            )}

            <form onSubmit={handleSaveAsset} style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Asset Name *</label>
                  <input type="text" required placeholder={assetForm.assetType === 'DIGITAL' ? 'e.g. Official Instagram' : 'e.g. JBL PA Speaker System'} value={assetForm.name || ''} onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.83rem' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Category</label>
                  <select value={assetForm.category || ''} onChange={(e) => setAssetForm({ ...assetForm, category: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.83rem' }}>
                    {(assetForm.assetType === 'DIGITAL' ? DIGITAL_CATEGORIES : TANGIBLE_CATEGORIES).map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              {assetForm.assetType === 'DIGITAL' ? (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Handle / Page Name</label>
                      <input type="text" placeholder="@jcitirupatiinnovations" value={assetForm.handle || ''} onChange={(e) => setAssetForm({ ...assetForm, handle: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Login URL</label>
                      <input type="text" placeholder="https://instagram.com" value={assetForm.loginUrl || ''} onChange={(e) => setAssetForm({ ...assetForm, loginUrl: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Username / Login Email *</label>
                      <input type="text" value={assetForm.username || ''} onChange={(e) => setAssetForm({ ...assetForm, username: e.target.value })} placeholder="login@email.com" style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Password {editingAsset?.hasPassword ? '(Leave blank to keep)' : '(AES-256 Encrypted)'}</label>
                      <input type="password" value={assetForm.password || ''} onChange={(e) => setAssetForm({ ...assetForm, password: e.target.value })} placeholder={editingAsset?.hasPassword ? '••••••••' : 'Enter password'} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
                    </div>
                  </div>

                  <div style={{ background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: '12px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '9px' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#5b21b6', textTransform: 'uppercase' }}>Recovery &amp; Backup Details</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <div>
                        <label style={{ fontSize: '0.7rem', fontWeight: '700', color: '#4c1d95', display: 'block', marginBottom: '2px' }}>Recovery Email</label>
                        <input type="email" value={assetForm.recoveryEmail || ''} onChange={(e) => setAssetForm({ ...assetForm, recoveryEmail: e.target.value })} placeholder="backup@gmail.com" style={{ width: '100%', padding: '7px 9px', borderRadius: '8px', border: '1px solid #c4b5fd', fontSize: '0.8rem', background: '#fff' }} />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.7rem', fontWeight: '700', color: '#4c1d95', display: 'block', marginBottom: '2px' }}>Recovery Phone (OTP)</label>
                        <input type="text" value={assetForm.recoveryPhone || ''} onChange={(e) => setAssetForm({ ...assetForm, recoveryPhone: e.target.value })} placeholder="+91 98490..." style={{ width: '100%', padding: '7px 9px', borderRadius: '8px', border: '1px solid #c4b5fd', fontSize: '0.8rem', background: '#fff' }} />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.7rem', fontWeight: '700', color: '#4c1d95', display: 'block', marginBottom: '2px' }}>2FA Method</label>
                        <select value={assetForm.twoFactorMethod || 'SMS OTP'} onChange={(e) => setAssetForm({ ...assetForm, twoFactorMethod: e.target.value })} style={{ width: '100%', padding: '7px 9px', borderRadius: '8px', border: '1px solid #c4b5fd', fontSize: '0.8rem', background: '#fff' }}>
                          {TWO_FA_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize: '0.7rem', fontWeight: '700', color: '#4c1d95', display: 'block', marginBottom: '2px' }}>2FA / Authenticator Holder</label>
                        <input type="text" value={assetForm.twoFactorHolder || ''} onChange={(e) => setAssetForm({ ...assetForm, twoFactorHolder: e.target.value })} placeholder="e.g. President phone / Secretary" style={{ width: '100%', padding: '7px 9px', borderRadius: '8px', border: '1px solid #c4b5fd', fontSize: '0.8rem', background: '#fff' }} />
                      </div>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.7rem', fontWeight: '700', color: '#4c1d95', display: 'block', marginBottom: '2px' }}>Backup Codes {editingAsset?.hasBackupCodes ? '(Leave blank to keep)' : '(Encrypted, optional)'}</label>
                      <textarea rows={2} value={assetForm.backupCodes || ''} onChange={(e) => setAssetForm({ ...assetForm, backupCodes: e.target.value })} placeholder="Paste recovery backup codes..." style={{ width: '100%', padding: '7px 9px', borderRadius: '8px', border: '1px solid #c4b5fd', fontSize: '0.78rem', fontFamily: 'monospace', background: '#fff' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.7rem', fontWeight: '700', color: '#4c1d95', display: 'block', marginBottom: '2px' }}>Backup / Ownership Notes</label>
                      <input type="text" value={assetForm.backupNotes || ''} onChange={(e) => setAssetForm({ ...assetForm, backupNotes: e.target.value })} placeholder="e.g. Linked to Meta Business Manager owned by Chapter Gmail" style={{ width: '100%', padding: '7px 9px', borderRadius: '8px', border: '1px solid #c4b5fd', fontSize: '0.8rem', background: '#fff' }} />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Custodian</label>
                      <input type="text" value={assetForm.custodian || ''} onChange={(e) => setAssetForm({ ...assetForm, custodian: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Renewal Date</label>
                      <input type="date" value={assetForm.renewalDate || ''} onChange={(e) => setAssetForm({ ...assetForm, renewalDate: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Annual Cost (₹)</label>
                      <input type="number" value={assetForm.annualCostINR || ''} onChange={(e) => setAssetForm({ ...assetForm, annualCostINR: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
                    </div>
                  </div>

                  {isTopAdmin && (
                    <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px 12px' }}>
                      <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#0b1f44', marginBottom: '6px' }}>
                        Who Can View Password &amp; Recovery? (President &amp; Super Admin always can)
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', maxHeight: '110px', overflowY: 'auto' }}>
                        {assignableMembers.filter((m) => m.role !== 'president').map((m) => {
                          const checked = (assetForm.allowedViewerIds || []).includes(m.id);
                          return (
                            <label key={m.id} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: checked ? '#ede9fe' : '#ffffff', border: `1px solid ${checked ? '#a78bfa' : '#cbd5e1'}`, padding: '4px 9px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: '600', cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const curr = assetForm.allowedViewerIds || [];
                                  setAssetForm({
                                    ...assetForm,
                                    allowedViewerIds: e.target.checked ? [...new Set([...curr, m.id])] : curr.filter((x) => x !== m.id)
                                  });
                                }}
                              />
                              <span>{m.fullName}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Brand / Model</label>
                      <input type="text" placeholder="e.g. Epson X49 / JBL PartyBox" value={assetForm.brandModel || ''} onChange={(e) => setAssetForm({ ...assetForm, brandModel: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Serial Number</label>
                      <input type="text" value={assetForm.serialNumber || ''} onChange={(e) => setAssetForm({ ...assetForm, serialNumber: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Purchase Date</label>
                      <input type="date" value={assetForm.purchaseDate || ''} onChange={(e) => setAssetForm({ ...assetForm, purchaseDate: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Valuation / Cost (₹)</label>
                      <input type="number" value={assetForm.valuationINR || ''} onChange={(e) => setAssetForm({ ...assetForm, valuationINR: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Current Custodian *</label>
                      <input type="text" required value={assetForm.custodian || ''} onChange={(e) => setAssetForm({ ...assetForm, custodian: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Condition</label>
                      <select value={assetForm.condition || 'Good'} onChange={(e) => setAssetForm({ ...assetForm, condition: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}>
                        {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Storage Location</label>
                      <input type="text" value={assetForm.location || ''} onChange={(e) => setAssetForm({ ...assetForm, location: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Next Service Due</label>
                      <input type="date" value={assetForm.nextServiceDue || ''} onChange={(e) => setAssetForm({ ...assetForm, nextServiceDue: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <label style={{ background: '#eff6ff', border: '1px dashed #38bdf8', color: '#0369a1', padding: '7px 12px', borderRadius: '8px', fontSize: '0.76rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <Upload size={13} /> {assetForm.photoUrl ? 'Replace Photo' : 'Upload Equipment Photo'}
                      <input type="file" accept="image/*" onChange={(e) => handleUploadAssetFile(e, 'photoUrl', 800)} style={{ display: 'none' }} />
                    </label>
                    <label style={{ background: '#f8fafc', border: '1px dashed #94a3b8', color: '#334155', padding: '7px 12px', borderRadius: '8px', fontSize: '0.76rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <Upload size={13} /> {assetForm.invoiceUrl ? 'Replace Bill / Warranty' : 'Upload Invoice / Warranty'}
                      <input type="file" accept="image/*" onChange={(e) => handleUploadAssetFile(e, 'invoiceUrl', 960)} style={{ display: 'none' }} />
                    </label>
                  </div>
                </>
              )}

              <div>
                <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Notes</label>
                <textarea rows={2} value={assetForm.notes || ''} onChange={(e) => setAssetForm({ ...assetForm, notes: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                <button type="button" onClick={() => setShowAssetModal(false)} style={{ flex: 1, background: '#f1f5f9', border: 'none', color: '#475569', padding: '10px', borderRadius: '10px', fontSize: '0.83rem', fontWeight: '600', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" disabled={saving} style={{ flex: 1.5, background: '#005696', border: 'none', color: '#ffffff', padding: '10px', borderRadius: '10px', fontSize: '0.84rem', fontWeight: '800', cursor: saving ? 'wait' : 'pointer' }}>
                  {saving ? 'Saving...' : (editingAsset ? 'Save Asset Changes' : 'Register Asset')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: CASE-BY-CASE DIGITAL ASSET ACCESS */}
      {accessModalAsset && (
        <div onClick={() => setAccessModalAsset(null)} style={{ position: 'fixed', inset: 0, zIndex: 1360, background: 'rgba(6,18,44,0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: '16px', width: '100%', maxWidth: '460px', padding: '20px' }}>
            <h3 style={{ margin: '0 0 6px', fontSize: '1.04rem', fontWeight: '800', color: '#0b1f44' }}>
              Credential Access — {accessModalAsset.name}
            </h3>
            <p style={{ margin: '0 0 12px', fontSize: '0.78rem', color: '#64748b' }}>
              President &amp; Super Admin always have full access. Select which additional officers/members can reveal this password and recovery details:
            </p>
            <div style={{ maxHeight: '260px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '14px' }}>
              {assignableMembers.filter((m) => m.role !== 'president').map((m) => {
                const checked = accessDraftIds.includes(m.id);
                return (
                  <label key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 10px', borderRadius: '10px', border: `1px solid ${checked ? '#a78bfa' : '#e2e8f0'}`, background: checked ? '#f5f3ff' : '#f8fafc', cursor: 'pointer', fontSize: '0.82rem' }}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        setAccessDraftIds((prev) => (e.target.checked ? [...new Set([...prev, m.id])] : prev.filter((x) => x !== m.id)));
                      }}
                    />
                    <div>
                      <div style={{ fontWeight: '700', color: '#0f172a' }}>{m.fullName}</div>
                      <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{m.designation} • {m.role}</div>
                    </div>
                  </label>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" onClick={() => setAccessModalAsset(null)} style={{ flex: 1, background: '#f1f5f9', border: 'none', padding: '9px', borderRadius: '9px', fontWeight: '600', cursor: 'pointer' }}>Cancel</button>
              <button type="button" onClick={handleSaveAccess} style={{ flex: 1.5, background: '#5b21b6', color: '#fff', border: 'none', padding: '9px', borderRadius: '9px', fontWeight: '800', cursor: 'pointer' }}>Save Permissions</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: TRANSFER CUSTODY (LOGS HOLDING HISTORY) */}
      {transferTarget && (
        <div onClick={() => setTransferTarget(null)} style={{ position: 'fixed', inset: 0, zIndex: 1360, background: 'rgba(6,18,44,0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <form onSubmit={handleTransferSubmit} onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: '16px', width: '100%', maxWidth: '450px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '800', color: '#0b1f44' }}>
              Transfer Custody — {transferTarget.name}
            </h3>
            <div style={{ fontSize: '0.76rem', color: '#64748b' }}>Current Holder: <strong>{transferTarget.custodian || 'Chapter Secretariat'}</strong></div>
            <input type="text" required placeholder="New Custodian Name / Officer *" value={transferForm.toCustodian} onChange={(e) => setTransferForm({ ...transferForm, toCustodian: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input type="date" value={transferForm.date} onChange={(e) => setTransferForm({ ...transferForm, date: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
              <select value={transferForm.condition} onChange={(e) => setTransferForm({ ...transferForm, condition: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}>
                {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <input type="text" placeholder="Storage / Event Location" value={transferForm.location} onChange={(e) => setTransferForm({ ...transferForm, location: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
            <textarea rows={2} placeholder="Handover notes..." value={transferForm.notes} onChange={(e) => setTransferForm({ ...transferForm, notes: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
              <button type="button" onClick={() => setTransferTarget(null)} style={{ flex: 1, background: '#f1f5f9', border: 'none', padding: '9px', borderRadius: '9px', fontWeight: '600', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ flex: 1.5, background: '#005696', color: '#fff', border: 'none', padding: '9px', borderRadius: '9px', fontWeight: '800', cursor: 'pointer' }}>Confirm Handover</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 4: LOG SERVICE / REPAIR */}
      {serviceTarget && (
        <div onClick={() => setServiceTarget(null)} style={{ position: 'fixed', inset: 0, zIndex: 1360, background: 'rgba(6,18,44,0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <form onSubmit={handleServiceSubmit} onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: '16px', width: '100%', maxWidth: '470px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '92vh', overflowY: 'auto' }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '800', color: '#0b1f44' }}>
              Log Service / Repair — {serviceTarget.name}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input type="date" required value={serviceForm.date} onChange={(e) => setServiceForm({ ...serviceForm, date: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
              <select value={serviceForm.type} onChange={(e) => setServiceForm({ ...serviceForm, type: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}>
                {SERVICE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <input type="text" placeholder="Vendor / Technician Name" value={serviceForm.vendorName} onChange={(e) => setServiceForm({ ...serviceForm, vendorName: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
              <input type="text" placeholder="Vendor Phone" value={serviceForm.vendorPhone} onChange={(e) => setServiceForm({ ...serviceForm, vendorPhone: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
              <input type="number" placeholder="Cost (₹)" value={serviceForm.costINR} onChange={(e) => setServiceForm({ ...serviceForm, costINR: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
              <div>
                <input type="date" title="Next Service Due" value={serviceForm.nextServiceDue} onChange={(e) => setServiceForm({ ...serviceForm, nextServiceDue: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
              </div>
            </div>
            <textarea rows={2} required placeholder="Issue diagnosed, parts replaced & work done..." value={serviceForm.workDone} onChange={(e) => setServiceForm({ ...serviceForm, workDone: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
            <label style={{ background: '#f8fafc', border: '1px dashed #94a3b8', color: '#334155', padding: '7px 12px', borderRadius: '8px', fontSize: '0.76rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px', alignSelf: 'flex-start' }}>
              <Upload size={13} /> {serviceForm.receiptImage ? 'Replace Bill Photo' : 'Attach Service Bill / Receipt'}
              <input type="file" accept="image/*" onChange={(e) => handleUploadAssetFile(e, 'receiptImage', 960)} style={{ display: 'none' }} />
            </label>
            <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
              <button type="button" onClick={() => setServiceTarget(null)} style={{ flex: 1, background: '#f1f5f9', border: 'none', padding: '9px', borderRadius: '9px', fontWeight: '600', cursor: 'pointer' }}>Cancel</button>
              <button type="submit" style={{ flex: 1.5, background: '#059669', color: '#fff', border: 'none', padding: '9px', borderRadius: '9px', fontWeight: '800', cursor: 'pointer' }}>Save Service Log</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 5: HISTORY TIMELINES (HOLDING, SERVICE, AUDIT) */}
      {activeHistoryAsset && (
        <div onClick={() => setHistoryDrawerAsset(null)} style={{ position: 'fixed', inset: 0, zIndex: 1360, background: 'rgba(6,18,44,0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: '18px', width: '100%', maxWidth: '560px', maxHeight: '88vh', overflowY: 'auto', padding: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div>
                <div style={{ fontSize: '0.68rem', fontWeight: '800', color: '#0369a1' }}>{activeHistoryAsset.assetTag}</div>
                <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: '800', color: '#0b1f44' }}>{activeHistoryAsset.name} — History</h3>
              </div>
              <button type="button" onClick={() => setHistoryDrawerAsset(null)} style={{ background: '#f1f5f9', border: 'none', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>

            {activeHistoryAsset.assetType !== 'DIGITAL' && (
              <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
                <button type="button" onClick={() => setHistoryDrawerTab('holding')} style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', background: historyDrawerTab === 'holding' ? '#005696' : '#f1f5f9', color: historyDrawerTab === 'holding' ? '#fff' : '#334155', fontSize: '0.76rem', fontWeight: '700', cursor: 'pointer' }}>
                  Holding History ({(activeHistoryAsset.holdingHistory || []).length})
                </button>
                <button type="button" onClick={() => setHistoryDrawerTab('service')} style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', background: historyDrawerTab === 'service' ? '#b45309' : '#f1f5f9', color: historyDrawerTab === 'service' ? '#fff' : '#334155', fontSize: '0.76rem', fontWeight: '700', cursor: 'pointer' }}>
                  Service History ({(activeHistoryAsset.serviceHistory || []).length})
                </button>
              </div>
            )}

            {activeHistoryAsset.assetType === 'DIGITAL' || historyDrawerTab === 'audit' ? (
              (activeHistoryAsset.auditLog || []).length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '0.82rem' }}>No audit entries yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {(activeHistoryAsset.auditLog || []).map((log) => (
                    <div key={log.id} style={{ background: '#f8fafc', borderLeft: '3px solid #6d28d9', padding: '9px 12px', borderRadius: '8px', fontSize: '0.78rem' }}>
                      <div style={{ fontWeight: '700', color: '#0f172a' }}>{log.action}</div>
                      <div style={{ fontSize: '0.7rem', color: '#64748b' }}>By {log.by} • {new Date(log.at).toLocaleString('en-IN')}</div>
                    </div>
                  ))}
                </div>
              )
            ) : historyDrawerTab === 'holding' ? (
              (activeHistoryAsset.holdingHistory || []).length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '0.82rem' }}>No custody transfers logged yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {(activeHistoryAsset.holdingHistory || []).map((h) => (
                    <div key={h.id} style={{ background: '#f8fafc', borderLeft: '3px solid #005696', padding: '10px 12px', borderRadius: '8px', fontSize: '0.78rem' }}>
                      <div style={{ fontWeight: '800', color: '#0f172a' }}>{h.fromCustodian} → {h.toCustodian}</div>
                      <div style={{ fontSize: '0.72rem', color: '#475569' }}>{h.date} • Condition: {h.condition}{h.location ? ` • ${h.location}` : ''}</div>
                      {h.notes && <div style={{ fontSize: '0.74rem', color: '#334155', marginTop: '3px' }}>{h.notes}</div>}
                    </div>
                  ))}
                </div>
              )
            ) : (activeHistoryAsset.serviceHistory || []).length === 0 ? (
              <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '0.82rem' }}>No service or repair logs recorded yet.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {(activeHistoryAsset.serviceHistory || []).map((s) => (
                  <div key={s.id} style={{ background: '#fffbeb', borderLeft: '3px solid #d97706', padding: '10px 12px', borderRadius: '8px', fontSize: '0.78rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ color: '#92400e' }}>{s.type} • {formatINR(s.costINR || 0)}</strong>
                      <span style={{ fontSize: '0.7rem', color: '#78350f' }}>{s.date}</span>
                    </div>
                    <div style={{ color: '#334155', marginTop: '3px' }}>{s.workDone}</div>
                    <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '2px' }}>
                      {s.vendorName ? `Vendor: ${s.vendorName}` : ''}{s.vendorPhone ? ` (${s.vendorPhone})` : ''}{s.nextServiceDue ? ` • Next Due: ${s.nextServiceDue}` : ''}
                    </div>
                    {s.receiptImage && (
                      <img src={s.receiptImage} alt="Service receipt" style={{ maxHeight: '110px', marginTop: '6px', borderRadius: '6px', border: '1px solid #fcd34d' }} />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 6: PRINTABLE QR ASSET LABEL */}
      {qrLabelAsset && (
        <div onClick={() => setQrLabelAsset(null)} style={{ position: 'fixed', inset: 0, zIndex: 1360, background: 'rgba(6,18,44,0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: '18px', padding: '24px', textAlign: 'center', maxWidth: '340px', width: '100%' }}>
            <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#005696', textTransform: 'uppercase' }}>JCI Tirupati Innovations</div>
            <h3 style={{ margin: '4px 0 12px', fontSize: '1.05rem', fontWeight: '900', color: '#0b1f44' }}>{qrLabelAsset.name}</h3>
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(`JCI-ASSET|${qrLabelAsset.assetTag}|${qrLabelAsset.name}|Holder:${qrLabelAsset.custodian || 'Secretariat'}`)}`}
              alt="Asset QR"
              style={{ width: '180px', height: '180px', margin: '0 auto 10px', display: 'block', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '6px' }}
            />
            <div style={{ fontSize: '0.84rem', fontWeight: '800', color: '#0f172a' }}>{qrLabelAsset.assetTag}</div>
            <div style={{ fontSize: '0.74rem', color: '#64748b', marginBottom: '14px' }}>Current Holder: {qrLabelAsset.custodian || 'Secretariat'}</div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" onClick={() => setQrLabelAsset(null)} style={{ flex: 1, background: '#f1f5f9', border: 'none', padding: '9px', borderRadius: '9px', fontWeight: '600', cursor: 'pointer' }}>Close</button>
              <button type="button" onClick={() => window.print()} style={{ flex: 1, background: '#005696', color: '#fff', border: 'none', padding: '9px', borderRadius: '9px', fontWeight: '700', cursor: 'pointer' }}>Print Label</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
