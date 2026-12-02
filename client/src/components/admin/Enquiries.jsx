import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { countryNameFromIso } from '../../utils/enquiryWhatsApp';

/**
 * Enquiries — WhatsApp enquiry verification dashboard.
 * ----------------------------------------------------------------
 * When a prospective student clicks "Ask on WhatsApp" on the pricing step,
 * the server locks their IP-detected country, bucket, package and price
 * into a record with a unique Enquiry ID (NK-YYYYMMDD-NNN) and includes
 * that ID in the prefilled WhatsApp message.
 *
 * WhatsApp messages can be edited by the sender, so to verify a quote:
 * paste the Enquiry ID from the student's message into the search box.
 * The card below then shows the ORIGINAL, server-locked details — if the
 * student edited the country or fee in WhatsApp, it will differ here.
 */

const STATUS_STYLES = {
  open: { background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d' },
  contacted: { background: '#dbeafe', color: '#1e40af', border: '1px solid #93c5fd' },
  converted: { background: '#dcfce7', color: '#166534', border: '1px solid #86efac' },
  expired: { background: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1' }
};

const COUNTRY_SOURCE_LABELS = {
  'vercel-edge-cf': 'Cloudflare (Vercel Edge header)',
  'client-ipinfo': 'IPinfo (browser lookup)',
  'cf-ipcountry': 'Cloudflare (CF-IPCountry header)',
  ipinfo: 'IPinfo (server lookup)',
  cache: 'IPinfo / Cloudflare (cached)',
  none: 'Not detected (Rest of World default)',
  all_failed: 'Not detected (Rest of World default)'
};

const formatDateTime = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
};

const Enquiries = () => {
  // ── Verification search (by Enquiry ID from a WhatsApp message) ──
  const [searchId, setSearchId] = useState('');
  const [searchResult, setSearchResult] = useState(null);
  const [searchError, setSearchError] = useState('');
  const [searching, setSearching] = useState(false);

  // ── Recent enquiries list ──
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // ── Detail + status editing ──
  const [detail, setDetail] = useState(null); // enquiry shown in the detail card
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchEnquiries = useCallback(async (p = 1) => {
    setLoading(true);
    setError('');
    try {
      const token = sessionStorage.getItem('adminToken');
      const params = new URLSearchParams({ page: String(p), limit: '20' });
      if (statusFilter) params.set('status', statusFilter);
      const res = await axios.get(`/api/admin/enquiries?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setItems(res.data?.items || []);
      setTotal(res.data?.total || 0);
      setPage(res.data?.page || p);
      setPages(res.data?.pages || 1);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load enquiries');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchEnquiries(1);
  }, [fetchEnquiries]);

  const handleVerify = async (e) => {
    e.preventDefault();
    const id = searchId.trim().toUpperCase();
    if (!id) return;
    setSearching(true);
    setSearchError('');
    setSearchResult(null);
    try {
      const token = sessionStorage.getItem('adminToken');
      const res = await axios.get(`/api/admin/enquiries/${encodeURIComponent(id)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSearchResult(res.data);
      setDetail(res.data);
      setNotes(res.data?.notes || '');
    } catch (err) {
      setSearchError(err.response?.data?.message || 'Enquiry not found');
      setDetail(null);
    } finally {
      setSearching(false);
    }
  };

  const updateStatus = async (enquiryId, status) => {
    if (!enquiryId) return;
    setSaving(true);
    try {
      const token = sessionStorage.getItem('adminToken');
      const res = await axios.patch(
        `/api/admin/enquiries/${encodeURIComponent(enquiryId)}`,
        { status, notes },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      // Refresh whichever views show this enquiry
      if (searchResult?.enquiryId === enquiryId) setSearchResult(res.data);
      if (detail?.enquiryId === enquiryId) setDetail(res.data);
      fetchEnquiries(page);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update enquiry');
    } finally {
      setSaving(false);
    }
  };

  const saveNotes = async (enquiryId) => {
    if (!enquiryId) return;
    setSaving(true);
    try {
      const token = sessionStorage.getItem('adminToken');
      const res = await axios.patch(
        `/api/admin/enquiries/${encodeURIComponent(enquiryId)}`,
        { notes },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (searchResult?.enquiryId === enquiryId) setSearchResult(res.data);
      if (detail?.enquiryId === enquiryId) setDetail(res.data);
      fetchEnquiries(page);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save notes');
    } finally {
      setSaving(false);
    }
  };

  const openDetail = (enquiry) => {
    setDetail(enquiry);
    setNotes(enquiry.notes || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderDetailCard = (enquiry) => (
    <div
      className="card shadow-sm"
      style={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}
    >
      <div className="card-header d-flex justify-content-between align-items-center flex-wrap gap-2" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
        <div>
          <i className="fas fa-shield-halved me-2" style={{ color: '#4f46e5' }}></i>
          <strong>{enquiry.enquiryId}</strong>
          <span className="ms-2" style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
            {formatDateTime(enquiry.createdAt)}
          </span>
        </div>
        <span className="badge rounded-pill" style={STATUS_STYLES[enquiry.status] || STATUS_STYLES.open}>
          {enquiry.status}
        </span>
      </div>
      <div className="card-body">
        <div className="row g-3">
          <div className="col-sm-6 col-lg-3">
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Detected country</div>
            <div className="fw-bold">{countryNameFromIso(enquiry.country)} {enquiry.country ? `(${enquiry.country})` : ''}</div>
            <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
              {COUNTRY_SOURCE_LABELS[enquiry.countrySource] || enquiry.countrySource}
            </div>
          </div>
          <div className="col-sm-6 col-lg-3">
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Pricing bucket</div>
            <div className="fw-bold">{enquiry.bucketLabel}</div>
            <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Locked at enquiry time</div>
          </div>
          <div className="col-sm-6 col-lg-3">
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Package</div>
            <div className="fw-bold">{enquiry.packageLabel}</div>
            <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
              {enquiry.channel === 'renewal' ? 'Renewal page' : 'Signup page'}
            </div>
          </div>
          <div className="col-sm-6 col-lg-3">
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Locked fee</div>
            <div className="fw-bold" style={{ fontSize: '1.15rem', color: '#4f46e5' }}>{enquiry.formattedPrice}</div>
          </div>
        </div>

        <div className="mt-3">
          <label className="form-label mb-1" style={{ fontSize: '0.8rem', color: '#64748b' }}>
            Notes (internal)
          </label>
          <textarea
            className="form-control"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Student says they are in Nigeria but ID locked Ghana — asked for proof of address."
          />
        </div>

        <div className="d-flex flex-wrap gap-2 mt-3">
          <button
            type="button"
            className="btn btn-sm btn-outline-primary"
            onClick={() => updateStatus(enquiry.enquiryId, 'contacted')}
            disabled={saving || enquiry.status === 'contacted'}
          >
            <i className="fas fa-phone me-1"></i> Mark contacted
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-success"
            onClick={() => updateStatus(enquiry.enquiryId, 'converted')}
            disabled={saving || enquiry.status === 'converted'}
          >
            <i className="fas fa-check me-1"></i> Converted
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={() => updateStatus(enquiry.enquiryId, 'expired')}
            disabled={saving || enquiry.status === 'expired'}
          >
            <i className="fas fa-clock me-1"></i> Expired
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary ms-auto"
            onClick={() => saveNotes(enquiry.enquiryId)}
            disabled={saving}
          >
            <i className="fas fa-save me-1"></i> Save notes
          </button>
        </div>

        <div className="mt-3 p-2" style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', fontSize: '0.75rem', color: '#92400e' }}>
          <i className="fas fa-circle-info me-1"></i>
          These are the server-locked values from when the student clicked "Ask on WhatsApp".
          If the WhatsApp message shows a different country or fee, the message was edited —
          the values here are the ones the student was actually quoted.
        </div>
      </div>
    </div>
  );

  return (
    <div>
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 700, color: '#1e293b' }}>
          <i className="fas fa-headset me-2" style={{ color: '#4f46e5' }}></i>
          Enquiries
          <span style={{ fontSize: '0.85rem', fontWeight: 400, color: '#94a3b8', marginLeft: '10px' }}>
            ({total} {total === 1 ? 'enquiry' : 'enquiries'})
          </span>
        </h2>
        <select
          className="form-select"
          style={{ width: 'auto' }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="contacted">Contacted</option>
          <option value="converted">Converted</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      {/* ── Verify by Enquiry ID (from a WhatsApp message) ── */}
      <div className="card shadow-sm mb-4" style={{ border: '1px solid #e2e8f0', borderRadius: '12px' }}>
        <div className="card-body">
          <label className="form-label fw-bold" style={{ fontSize: '0.85rem', color: '#334155' }}>
            <i className="fab fa-whatsapp me-1" style={{ color: '#25D366' }}></i>
            Verify an Enquiry ID from a WhatsApp message
          </label>
          <form className="d-flex gap-2" onSubmit={handleVerify}>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. NK-20261202-001"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              style={{ maxWidth: '280px' }}
            />
            <button type="submit" className="btn btn-primary" disabled={searching}>
              {searching ? <i className="fas fa-spinner fa-spin"></i> : <><i className="fas fa-magnifying-glass me-1"></i> Verify</>}
            </button>
          </form>
          {searchError && <div className="alert alert-danger mt-3 py-2 mb-0">{searchError}</div>}
          {searchResult && <div className="mt-3">{renderDetailCard(searchResult)}</div>}
        </div>
      </div>

      {/* ── Detail card (opened from the list) ── */}
      {detail && detail.enquiryId !== searchResult?.enquiryId && (
        <div className="mb-4">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <h5 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#1e293b' }}>
              {detail.enquiryId}
            </h5>
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setDetail(null)}>
              <i className="fas fa-xmark me-1"></i> Close
            </button>
          </div>
          {renderDetailCard(detail)}
        </div>
      )}

      {error && <div className="alert alert-danger">{error}</div>}

      {/* ── Recent enquiries table ── */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748b' }}>
          <i className="fas fa-spinner fa-spin me-2"></i>Loading enquiries...
        </div>
      ) : items.length === 0 ? (
        <div className="text-center p-4" style={{ background: '#f8fafc', borderRadius: '12px', color: '#64748b' }}>
          <i className="fas fa-headset me-2"></i>
          No enquiries yet. They appear here when a student clicks "Ask on WhatsApp" on the pricing step.
        </div>
      ) : (
        <>
          <div style={{ overflowX: 'auto', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
            <table className="table table-hover align-middle mb-0" style={{ minWidth: '760px' }}>
              <thead style={{ background: '#f8fafc' }}>
                <tr>
                  <th>Enquiry ID</th>
                  <th>Date</th>
                  <th>Country</th>
                  <th>Package</th>
                  <th>Fee</th>
                  <th>Source</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((enq) => (
                  <tr key={enq.enquiryId}>
                    <td className="fw-bold" style={{ color: '#4f46e5' }}>{enq.enquiryId}</td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.82rem' }}>{formatDateTime(enq.createdAt)}</td>
                    <td>{countryNameFromIso(enq.country)}</td>
                    <td style={{ fontSize: '0.85rem' }}>{enq.packageLabel}</td>
                    <td className="fw-bold">{enq.formattedPrice}</td>
                    <td style={{ fontSize: '0.78rem', color: '#64748b' }}>
                      {enq.channel === 'renewal' ? 'Renewal' : 'Signup'}
                    </td>
                    <td>
                      <span className="badge rounded-pill" style={STATUS_STYLES[enq.status] || STATUS_STYLES.open}>
                        {enq.status}
                      </span>
                    </td>
                    <td>
                      <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => openDetail(enq)}>
                        <i className="fas fa-eye me-1"></i> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pages > 1 && (
            <div className="d-flex justify-content-center align-items-center gap-3 mt-3">
              <button
                type="button"
                className="btn btn-sm btn-outline-primary"
                onClick={() => fetchEnquiries(page - 1)}
                disabled={page <= 1}
              >
                <i className="fas fa-chevron-left"></i>
              </button>
              <span style={{ fontSize: '0.85rem', color: '#64748b' }}>Page {page} of {pages}</span>
              <button
                type="button"
                className="btn btn-sm btn-outline-primary"
                onClick={() => fetchEnquiries(page + 1)}
                disabled={page >= pages}
              >
                <i className="fas fa-chevron-right"></i>
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Enquiries;
