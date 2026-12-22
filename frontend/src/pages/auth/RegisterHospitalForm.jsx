import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../api/axios';
import { Alert } from '../../components/ui';
import {
  IconCheck, IconArrowRight, IconArrowLeft, IconRefresh,
  IconMapPin, IconEye, IconEyeOff,
} from '../../components/icons';
import './forms.css';

const EMPTY = {
  email: '', password: '', full_name: '', hospital_name: '', registration_number: '',
  contact_person: '', contact_number: '', address: '', city: '', state: '', pincode: '',
  latitude: '', longitude: '', hospital_type: '', number_of_beds: '',
  blood_storage_capacity_pints: '', operating_hours: '', email_official: '', website: '',
};

const BED_OPTIONS = [20, 50, 100, 150, 200, 300, 400, 500];
const STORAGE_OPTIONS = [50, 100, 150, 200, 250, 300, 350, 500];
const HOURS_OPTIONS = ['8 Hours Shift', '24x7'];
const TYPES = ['Public', 'Private', 'Charity'];
const STEPS = [
  { id: 1, label: 'Account & License' },
  { id: 2, label: 'Facility & Contact' },
  { id: 3, label: 'Address & GPS' },
];

const getPasswordStrength = (pw) => {
  if (!pw) return { score: 0, label: '' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10 || /[A-Z]/.test(pw)) score += 1;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score += 1;
  const labels = ['', 'Weak', 'Fair', 'Strong'];
  return { score, label: labels[score] };
};

const RegisterHospitalForm = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState(EMPTY);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [doneEmail, setDoneEmail] = useState('');
  const [error, setError] = useState('');
  const [gpsNote, setGpsNote] = useState('');

  const handleChange = (e) => setFormData((f) => ({ ...f, [e.target.name]: e.target.value }));
  const pwStrength = useMemo(() => getPasswordStrength(formData.password), [formData.password]);

  const handleLocation = () => {
    if (!navigator.geolocation) {
      setGpsNote('Geolocation is not supported. Enter coordinates manually.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFormData((f) => ({ ...f, latitude: pos.coords.latitude, longitude: pos.coords.longitude }));
        setGpsNote('Coordinates captured. You can adjust them manually.');
      },
      () => setGpsNote('Could not retrieve location. Please enter coordinates manually.')
    );
  };

  const validateStep = (s) => {
    setError('');
    if (s === 1) {
      if (
        !formData.hospital_name.trim() ||
        !formData.email.trim() ||
        formData.password.length < 6 ||
        !formData.full_name.trim() ||
        !formData.registration_number.trim()
      ) {
        setError('Please enter hospital name, registration number, administrator name, email, and a password (6+ chars).');
        return false;
      }
    }
    if (s === 2) {
      if (
        !formData.contact_number.trim() ||
        !formData.hospital_type ||
        !formData.number_of_beds ||
        !formData.blood_storage_capacity_pints ||
        !formData.operating_hours
      ) {
        setError('Please complete contact number, hospital type, beds, storage capacity, and operating hours.');
        return false;
      }
    }
    return true;
  };

  const nextStep = () => {
    if (validateStep(step)) setStep((s) => Math.min(3, s + 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.address.trim() || !formData.city.trim() || !formData.state.trim() || !formData.pincode.trim()) {
      setError('Please complete the hospital address, city, state, and pincode.');
      return;
    }
    setLoading(true);
    setError('');

    const payload = {
      ...formData,
      email: formData.email.trim(),
      latitude: formData.latitude !== '' && formData.latitude != null ? parseFloat(formData.latitude) : null,
      longitude: formData.longitude !== '' && formData.longitude != null ? parseFloat(formData.longitude) : null,
      number_of_beds: formData.number_of_beds ? parseInt(formData.number_of_beds, 10) : null,
      blood_storage_capacity_pints: formData.blood_storage_capacity_pints ? parseInt(formData.blood_storage_capacity_pints, 10) : null,
      email_official: formData.email_official || null,
      website: formData.website || null,
    };

    try {
      await axiosInstance.post('/api/hospital/register/', payload);
      setDoneEmail(payload.email);
      setFormData(EMPTY);
      setStep(1);
    } catch (err) {
      const d = err.response?.data || {};
      let msg = 'Registration failed. Please check the highlighted details.';
      if (typeof d === 'string') msg = d;
      else if (d.detail) msg = d.detail;
      else {
        const k = Object.keys(d)[0];
        if (k) msg = `${k.replace(/_/g, ' ')}: ${Array.isArray(d[k]) ? d[k][0] : d[k]}`;
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  if (doneEmail) {
    return (
      <div className="reg-form">
        <div className="reg-success" role="status">
          <span className="reg-success-icon"><IconCheck /></span>
          <h3>Hospital registration submitted</h3>
          <p className="muted">
            Your facility is registered and queued for administrator verification. You can sign in to set up your profile and stock.
          </p>
          <div className="row gap-3 row-wrap" style={{ marginTop: '0.5rem' }}>
            <button
              className="btn btn-primary"
              onClick={() => navigate(`/login?registered=hospital&email=${encodeURIComponent(doneEmail)}`)}
            >
              Sign in as Hospital <IconArrowRight />
            </button>
            <button className="btn btn-ghost" onClick={() => setDoneEmail('')}>
              <IconRefresh /> Register another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form className="reg-form" onSubmit={handleSubmit} noValidate>
      <div className="reg-form-head">
        <div>
          <h2>Hospital registration</h2>
          <p>Step {step} of 3 — Onboard your blood bank or hospital facility.</p>
        </div>
        <span className="badge badge-brand">Verified Facility</span>
      </div>

      <div className="reg-steps" role="tablist" aria-label="Registration steps">
        {STEPS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`reg-step ${step === s.id ? 'active' : step > s.id ? 'done' : ''}`}
            onClick={() => { if (s.id < step || validateStep(step)) setStep(s.id); }}
          >
            <span className="reg-step-num">{step > s.id ? '✓' : s.id}</span>
            <span className="reg-step-label">{s.label}</span>
          </button>
        ))}
      </div>

      {error && <Alert tone="error" className="reg-alert">{error}</Alert>}

      <div className="reg-form-body">
        {step === 1 && (
          <div className="reg-section">
            <div className="reg-section-title">Account &amp; Regulatory Identity</div>
            <div className="field-row">
              <div className="field reg-full">
                <label className="field-label" htmlFor="h_name">Hospital / Blood Bank name <span className="req">*</span></label>
                <input id="h_name" className="input" name="hospital_name" placeholder="e.g. City General Blood Centre" value={formData.hospital_name} onChange={handleChange} required />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="h_regno">Registration / License number <span className="req">*</span></label>
                <input id="h_regno" className="input" name="registration_number" placeholder="e.g. BB-MH-2026-041" value={formData.registration_number} onChange={handleChange} required />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="h_admin">Administrator name <span className="req">*</span></label>
                <input id="h_admin" className="input" name="full_name" placeholder="Medical director or coordinator" value={formData.full_name} onChange={handleChange} required />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="h_email">Login email <span className="req">*</span></label>
                <input id="h_email" className="input" type="email" name="email" placeholder="bloodbank@hospital.org" value={formData.email} onChange={handleChange} required />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="h_password">Password <span className="req">*</span></label>
                <div className="input-affix">
                  <input
                    id="h_password"
                    className="input with-trailing"
                    type={showPw ? 'text' : 'password'}
                    name="password"
                    minLength={6}
                    placeholder="At least 6 characters"
                    value={formData.password}
                    onChange={handleChange}
                    required
                  />
                  <button type="button" className="input-trailing" onClick={() => setShowPw((v) => !v)} aria-label="Toggle password visibility">
                    {showPw ? <IconEyeOff /> : <IconEye />}
                  </button>
                </div>
                {formData.password && (
                  <div className="pw-meter">
                    <div className="pw-bars">
                      {[1, 2, 3].map((n) => (
                        <span key={n} className={`pw-bar ${pwStrength.score >= n ? (pwStrength.score === 1 ? 'weak' : pwStrength.score === 2 ? 'fair' : 'strong') : ''}`} />
                      ))}
                    </div>
                    <span className="pw-label">{pwStrength.label}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <>
            <div className="reg-section">
              <div className="reg-section-title">Facility Capacity</div>
              <div className="field-row">
                <div className="field">
                  <label className="field-label" htmlFor="h_type">Hospital type <span className="req">*</span></label>
                  <select id="h_type" className="select" name="hospital_type" value={formData.hospital_type} onChange={handleChange} required>
                    <option value="">Select</option>
                    {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="h_hours">Operating hours <span className="req">*</span></label>
                  <select id="h_hours" className="select" name="operating_hours" value={formData.operating_hours} onChange={handleChange} required>
                    <option value="">Select</option>
                    {HOURS_OPTIONS.map((h) => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="h_beds">Number of beds <span className="req">*</span></label>
                  <select id="h_beds" className="select" name="number_of_beds" value={formData.number_of_beds} onChange={handleChange} required>
                    <option value="">Select</option>
                    {BED_OPTIONS.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="h_storage">Blood storage capacity (pints) <span className="req">*</span></label>
                  <select id="h_storage" className="select" name="blood_storage_capacity_pints" value={formData.blood_storage_capacity_pints} onChange={handleChange} required>
                    <option value="">Select</option>
                    {STORAGE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>

            <div className="reg-section">
              <div className="reg-section-title">Contact Details</div>
              <div className="field-row">
                <div className="field">
                  <label className="field-label" htmlFor="h_cnumber">Contact number <span className="req">*</span></label>
                  <input id="h_cnumber" className="input" name="contact_number" placeholder="+91 22 2413 0000" value={formData.contact_number} onChange={handleChange} required />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="h_cperson">Contact person</label>
                  <input id="h_cperson" className="input" name="contact_person" value={formData.contact_person} onChange={handleChange} />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="h_emailoff">Official email</label>
                  <input id="h_emailoff" className="input" type="email" name="email_official" value={formData.email_official} onChange={handleChange} />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="h_website">Website</label>
                  <input id="h_website" className="input" type="url" name="website" value={formData.website} onChange={handleChange} placeholder="https://" />
                </div>
              </div>
            </div>
          </>
        )}

        {step === 3 && (
          <div className="reg-section">
            <div className="reg-section-title">Address &amp; Geolocation</div>
            <div className="field-row">
              <div className="field reg-full">
                <label className="field-label" htmlFor="h_addr">Address <span className="req">*</span></label>
                <textarea id="h_addr" className="textarea" name="address" value={formData.address} onChange={handleChange} required />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="h_city">City <span className="req">*</span></label>
                <input id="h_city" className="input" name="city" value={formData.city} onChange={handleChange} required />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="h_state">State <span className="req">*</span></label>
                <input id="h_state" className="input" name="state" value={formData.state} onChange={handleChange} required />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="h_pin">Pincode <span className="req">*</span></label>
                <input id="h_pin" className="input" name="pincode" value={formData.pincode} onChange={handleChange} required />
              </div>
              <div className="loc-row reg-full">
                <div className="field" style={{ flex: 1 }}>
                  <label className="field-label" htmlFor="h_lat">Latitude</label>
                  <input id="h_lat" className="input" type="number" step="any" name="latitude" value={formData.latitude} onChange={handleChange} />
                </div>
                <div className="field" style={{ flex: 1 }}>
                  <label className="field-label" htmlFor="h_lon">Longitude</label>
                  <input id="h_lon" className="input" type="number" step="any" name="longitude" value={formData.longitude} onChange={handleChange} />
                </div>
                <button type="button" className="btn btn-secondary" onClick={handleLocation}><IconMapPin /> Use GPS</button>
              </div>
              {gpsNote && <span className="field-hint reg-full">{gpsNote}</span>}
            </div>
          </div>
        )}
      </div>

      <div className="reg-actions">
        {step > 1 && (
          <button type="button" className="btn btn-ghost" onClick={() => setStep((s) => s - 1)}>
            <IconArrowLeft /> Back
          </button>
        )}
        <div className="reg-actions-right">
          {step < 3 ? (
            <button type="button" className="btn btn-primary btn-lg" onClick={nextStep}>
              Continue <IconArrowRight />
            </button>
          ) : (
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              {loading ? 'Submitting…' : 'Complete hospital registration'}
            </button>
          )}
        </div>
      </div>
    </form>
  );
};

export default RegisterHospitalForm;
