import React, { useEffect, useMemo, useState } from 'react';
import axiosInstance from '../../../api/axios';
import { PageHead, EmptyState, Spinner, Alert, StatusBadge, Modal, usePageTitle } from '../../../components/ui';
import { IconHospital, IconSearch, IconCheck, IconXCircle, IconRefresh, IconMapPin, IconEye } from '../../../components/icons';
import '../../admin/AdminTables.css';

const fmtDate = (d) => (d ? new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');

const DetailItem = ({ label, value, full = false }) => (
  <div className={`admin-detail-item${full ? ' full' : ''}`}>
    <span className="admin-detail-label">{label}</span>
    <span className="admin-detail-value">{value || '—'}</span>
  </div>
);

const ManageHospitals = () => {
  usePageTitle('Manage hospitals');
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [notice, setNotice] = useState(null);
  const [target, setTarget] = useState(null);
  const [detailHospital, setDetailHospital] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get('/api/hospital/list/');
      setHospitals(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
      setNotice({ tone: 'error', text: 'Failed to load hospital data.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return hospitals
      .filter((h) => (filter === 'all' ? true : filter === 'verified' ? h.is_verified : !h.is_verified))
      .filter((h) => !q || [h.hospital_name, h.registration_number, h.city, h.state, h.pincode, h.email].some((v) => String(v || '').toLowerCase().includes(q)));
  }, [hospitals, query, filter]);

  const confirmAction = async () => {
    if (!target) return;
    setBusy(true);
    try {
      await axiosInstance.post(`/api/hospital/${target.id}/verify/`, { action: target.action });
      setNotice({ tone: 'success', text: target.action === 'approve' ? 'Hospital approved.' : 'Hospital rejected and removed.' });
      setTarget(null);
      setDetailHospital(null);
      load();
    } catch (err) {
      console.error(err);
      setNotice({ tone: 'error', text: 'Action failed. Please try again.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHead
        title="Hospitals"
        sub="Review hospital registrations, inspect full facility details, and approve or reject access."
        actions={<button className="btn btn-secondary btn-sm" onClick={load}><IconRefresh /> Refresh</button>}
      />

      {notice && <Alert tone={notice.tone} className="admin-notice">{notice.text}
        <button className="btn-link" style={{ marginLeft: '0.75rem' }} onClick={() => setNotice(null)}>Dismiss</button>
      </Alert>}

      <div className="table-toolbar">
        <div className="search-affix" style={{ minWidth: 280 }}>
          <span className="input-icon"><IconSearch /></span>
          <input className="input" placeholder="Search hospital, license no, city or email" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search hospitals" />
        </div>
        <div className="tabs" role="tablist" aria-label="Filter">
          {[['all', 'All'], ['verified', 'Verified'], ['pending', 'Pending']].map(([v, t]) => (
            <button key={v} role="tab" aria-selected={filter === v} className="tab" onClick={() => setFilter(v)}>{t}</button>
          ))}
        </div>
      </div>

      {loading ? <Spinner label="Loading hospitals…" /> : rows.length === 0 ? (
        <div className="card"><EmptyState icon={<IconHospital />} title="No hospitals found" message="No hospital records match the current view." /></div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Hospital</th><th>Type</th><th>Location</th><th>Contact</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {rows.map((h) => (
                <tr key={h.id}>
                  <td>
                    <button
                      type="button"
                      className="btn-link cell-strong"
                      style={{ textAlign: 'left', padding: 0 }}
                      onClick={() => setDetailHospital(h)}
                    >
                      {h.hospital_name || '—'}
                    </button>
                    <div className="muted" style={{ fontSize: 'var(--text-xs)' }}>
                      {h.registration_number ? `Reg: ${h.registration_number} · ` : ''}{h.email || h.email_official || ''}
                    </div>
                  </td>
                  <td>{h.hospital_type || <span className="muted">—</span>}</td>
                  <td>
                    <span className="row gap-2" style={{ color: 'var(--ink-600)' }}>
                      <IconMapPin /> {[h.city, h.state].filter(Boolean).join(', ') || '—'}
                    </span>
                  </td>
                  <td>{h.contact_number || h.contact_person || '—'}</td>
                  <td><StatusBadge status={h.is_verified ? 'verified' : 'pending'} label={h.is_verified ? 'Verified' : 'Pending'} /></td>
                  <td>
                    <div className="cell-actions">
                      <button className="btn btn-secondary btn-sm" onClick={() => setDetailHospital(h)}><IconEye /> View</button>
                      {!h.is_verified && (
                        <button className="btn btn-soft btn-sm" onClick={() => setTarget({ ...h, action: 'approve' })}><IconCheck /> Approve</button>
                      )}
                      <button className="btn btn-danger-soft btn-sm" onClick={() => setTarget({ ...h, action: 'reject' })}><IconXCircle /> Reject</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Full Hospital Registration Details Modal */}
      <Modal
        open={!!detailHospital}
        onClose={() => setDetailHospital(null)}
        title={detailHospital?.hospital_name || 'Hospital details'}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setDetailHospital(null)}>Close</button>
            {detailHospital && !detailHospital.is_verified && (
              <button
                className="btn btn-primary"
                onClick={() => setTarget({ ...detailHospital, action: 'approve' })}
              >
                <IconCheck /> Approve hospital
              </button>
            )}
            {detailHospital && (
              <button
                className="btn btn-danger-soft"
                onClick={() => setTarget({ ...detailHospital, action: 'reject' })}
              >
                <IconXCircle /> Reject &amp; remove
              </button>
            )}
          </>
        }
      >
        {detailHospital && (
          <div className="admin-detail-stack">
            <div className="admin-detail-section">
              <div className="admin-detail-heading">Account &amp; Licensing</div>
              <div className="admin-detail-grid">
                <DetailItem label="Hospital name" value={detailHospital.hospital_name} />
                <DetailItem label="Registration / License number" value={detailHospital.registration_number} />
                <DetailItem label="Administrator name" value={detailHospital.full_name} />
                <DetailItem label="Account email" value={detailHospital.email} />
                <DetailItem
                  label="Verification status"
                  value={<StatusBadge status={detailHospital.is_verified ? 'verified' : 'pending'} label={detailHospital.is_verified ? 'Verified' : 'Pending'} />}
                />
                <DetailItem label="Registered on" value={fmtDate(detailHospital.created_at)} />
              </div>
            </div>

            <div className="admin-detail-section">
              <div className="admin-detail-heading">Facility &amp; Capacity</div>
              <div className="admin-detail-grid">
                <DetailItem label="Hospital type" value={detailHospital.hospital_type} />
                <DetailItem label="Operating hours" value={detailHospital.operating_hours} />
                <DetailItem label="Number of beds" value={detailHospital.number_of_beds != null ? `${detailHospital.number_of_beds} beds` : '—'} />
                <DetailItem label="Blood storage capacity" value={detailHospital.blood_storage_capacity_pints != null ? `${detailHospital.blood_storage_capacity_pints} pints` : '—'} />
              </div>
            </div>

            <div className="admin-detail-section">
              <div className="admin-detail-heading">Contact Details</div>
              <div className="admin-detail-grid">
                <DetailItem label="Contact number" value={detailHospital.contact_number} />
                <DetailItem label="Contact person" value={detailHospital.contact_person} />
                <DetailItem label="Official email" value={detailHospital.email_official} />
                <DetailItem
                  label="Website"
                  value={detailHospital.website ? (
                    <a href={detailHospital.website} target="_blank" rel="noreferrer">{detailHospital.website}</a>
                  ) : '—'}
                />
              </div>
            </div>

            <div className="admin-detail-section">
              <div className="admin-detail-heading">Address &amp; Geolocation</div>
              <div className="admin-detail-grid">
                <DetailItem label="Street address" value={detailHospital.address} full />
                <DetailItem label="City" value={detailHospital.city} />
                <DetailItem label="State" value={detailHospital.state} />
                <DetailItem label="Pincode" value={detailHospital.pincode} />
                <DetailItem
                  label="GPS coordinates"
                  value={detailHospital.latitude != null && detailHospital.longitude != null
                    ? `${detailHospital.latitude}, ${detailHospital.longitude}`
                    : 'Not provided'}
                />
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={!!target}
        onClose={() => setTarget(null)}
        title={target?.action === 'approve' ? 'Approve hospital' : 'Reject hospital'}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setTarget(null)} disabled={busy}>Cancel</button>
            <button className={`btn ${target?.action === 'approve' ? 'btn-primary' : 'btn-danger'}`} onClick={confirmAction} disabled={busy}>
              {busy ? 'Working…' : target?.action === 'approve' ? 'Approve' : 'Reject & remove'}
            </button>
          </>
        }
      >
        <p style={{ margin: 0 }}>
          {target?.action === 'approve'
            ? <>Approve <strong>{target?.hospital_name}</strong> so it can manage stock and requests?</>
            : <>Reject <strong>{target?.hospital_name}</strong>? This removes the hospital registration permanently.</>}
        </p>
      </Modal>
    </div>
  );
};

export default ManageHospitals;
