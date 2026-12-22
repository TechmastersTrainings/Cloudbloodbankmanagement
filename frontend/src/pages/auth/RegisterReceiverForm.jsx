import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../api/axios';
import { Alert } from '../../components/ui';
import {
  IconCheck, IconArrowRight, IconArrowLeft, IconRefresh,
  IconEye, IconEyeOff, IconMapPin,
} from '../../components/icons';
import './forms.css';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const URGENCY = [
  { v: 'LOW', t: 'Routine' },
  { v: 'MEDIUM', t: 'Moderate' },
  { v: 'HIGH', t: 'Urgent' },
  { v: 'CRITICAL', t: 'Critical' },
];
const STEPS = [
  { id: 1, label: 'Account & Identity' },
  { id: 2, label: 'Blood & Urgency' },
  { id: 3, label: 'Location & Address' },
];

const EMPTY = {
  email: '', password: '', full_name: '', date_of_birth: '', gender: '', blood_group: '',
  contact_phone: '', address: '', city: '', state: '', pincode: '',
  medical_condition: '', urgency_level: 'MEDIUM', hospital_preference: '', latitude: null, longitude: null,
};

const getPasswordStrength = (pw) => {
  if (!pw) return { score: 0, label: '' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10 || /[A-Z]/.test(pw)) score += 1;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score += 1;
  const labels = ['', 'Weak', 'Fair', 'Strong'];
  return { score, label: labels[score] };
};

const RegisterReceiverForm = () => {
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
      setGpsNote('Geolocation is not supported by this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFormData((f) => ({ ...f, latitude: pos.coords.latitude, longitude: pos.coords.longitude }));
        setGpsNote('Location captured for nearby hospital sorting.');
      },
      () => setGpsNote('Could not retrieve location. You can continue without it.')
    );
  };

  const validateStep = (s) => {
    setError('');
    if (s === 1) {
      if (!formData.full_name.trim() || !formData.email.trim() || formData.password.length < 6) {
        setError('Please enter your full name, a valid email, and a password of at least 6 characters.');
        return false;
      }
    }
    if (s === 2) {
      if (!formData.blood_group) {
        setError('Please select a blood group (e.g. O+, A+) by clicking one of the blood group buttons.');
        return false;
      }
      if (!formData.date_of_birth) {
        setError('Please enter your date of birth.');
        return false;
      }
      if (!formData.gender) {
        setError('Please select your gender.');
        return false;
      }
      if (!formData.contact_phone.trim()) {
        setError('Please enter your contact phone number.');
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
      setError('Please complete your address, city, state, and pincode.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await axiosInstance.post('/api/receiver/register/', {
        ...formData,
        email: formData.email.trim(),
      });
      setDoneEmail(formData.email.trim());
      setFormData(EMPTY);
      setStep(1);
    } catch (err) {
      const d = err.response?.data;
      if (d?.detail) setError(d.detail);
      else if (d && typeof d === 'object') {
        const k = Object.keys(d)[0];
        setError(k ? `${k.replace(/_/g, ' ')}: ${Array.isArray(d[k]) ? d[k][0] : d[k]}` : 'Registration failed.');
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (doneEmail) {
    return (
      <div className="reg-form">
        <div className="reg-success" role="status">
          <span className="reg-success-icon"><IconCheck /></span>
          <h3>Receiver account created</h3>
          <p className="muted">You can now sign in to search live hospital inventory and raise tracked blood requests.</p>
          <div className="row gap-3 row-wrap" style={{ marginTop: '0.5rem' }}>
            <button
              className="btn btn-primary"
              onClick={() => navigate(`/login?registered=receiver&email=${encodeURIComponent(doneEmail)}`)}
            >
              Sign in as Receiver <IconArrowRight />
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
          <h2>Receiver registration</h2>
          <p>Step {step} of 3 — Create a patient or family account to request blood.</p>
        </div>
        <span className="badge badge-info">Patient / Receiver</span>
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
            <div className="reg-section-title">Account Credentials</div>
            <div className="field-row">
              <div className="field reg-full">
                <label className="field-label" htmlFor="r_name">Full name <span className="req">*</span></label>
                <input id="r_name" className="input" name="full_name" placeholder="Patient or representative name" value={formData.full_name} onChange={handleChange} required />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="r_email">Email address <span className="req">*</span></label>
                <input id="r_email" className="input" type="email" name="email" placeholder="you@example.com" value={formData.email} onChange={handleChange} required />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="r_password">Password <span className="req">*</span></label>
                <div className="input-affix">
                  <input
                    id="r_password"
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
              <div className="reg-section-title">Required Blood Group &amp; Patient Info</div>
              <div className="field" style={{ marginBottom: 'var(--space-4)' }}>
                <label className="field-label">Blood group required <span className="req">*</span></label>
                <div className="bg-picker" role="radiogroup" aria-label="Blood group required">
                  {BLOOD_GROUPS.map((bg) => (
                    <button
                      key={bg}
                      type="button"
                      className={`bg-pill ${formData.blood_group === bg ? 'selected' : ''}`}
                      onClick={() => setFormData((f) => ({ ...f, blood_group: bg }))}
                    >
                      {bg}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-row-3 field-row">
                <div className="field">
                  <label className="field-label" htmlFor="r_dob">Date of birth <span className="req">*</span></label>
                  <input id="r_dob" className="input" type="date" name="date_of_birth" value={formData.date_of_birth} onChange={handleChange} required />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="r_gender">Gender <span className="req">*</span></label>
                  <select id="r_gender" className="select" name="gender" value={formData.gender} onChange={handleChange} required>
                    <option value="">Select</option>
                    <option value="M">Male</option><option value="F">Female</option><option value="O">Other</option>
                  </select>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="r_phone">Contact phone <span className="req">*</span></label>
                  <input id="r_phone" className="input" placeholder="+91 98765 43210" name="contact_phone" value={formData.contact_phone} onChange={handleChange} required />
                </div>
              </div>
            </div>

            <div className="reg-section">
              <div className="reg-section-title">Clinical Urgency &amp; Context</div>
              <div className="field" style={{ marginBottom: 'var(--space-4)' }}>
                <label className="field-label">Urgency level</label>
                <div className="urgency-picker" role="radiogroup" aria-label="Urgency level">
                  {URGENCY.map((u) => (
                    <button
                      key={u.v}
                      type="button"
                      className={`urgency-pill ${u.v} ${formData.urgency_level === u.v ? 'selected' : ''}`}
                      onClick={() => setFormData((f) => ({ ...f, urgency_level: u.v }))}
                    >
                      {u.t}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field-row">
                <div className="field">
                  <label className="field-label" htmlFor="r_condition">Medical condition</label>
                  <textarea id="r_condition" className="textarea" placeholder="e.g. Surgery, thalassemia, trauma..." name="medical_condition" value={formData.medical_condition} onChange={handleChange} />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="r_pref">Preferred hospital</label>
                  <input id="r_pref" className="input" placeholder="Optional hospital name" name="hospital_preference" value={formData.hospital_preference} onChange={handleChange} />
                </div>
              </div>
            </div>
          </>
        )}

        {step === 3 && (
          <div className="reg-section">
            <div className="reg-section-title">Address &amp; Proximity</div>
            <div className="field-row">
              <div className="field reg-full">
                <label className="field-label" htmlFor="r_addr">Address <span className="req">*</span></label>
                <textarea id="r_addr" className="textarea" name="address" value={formData.address} onChange={handleChange} required />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="r_city">City <span className="req">*</span></label>
                <input id="r_city" className="input" name="city" value={formData.city} onChange={handleChange} required />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="r_state">State <span className="req">*</span></label>
                <input id="r_state" className="input" name="state" value={formData.state} onChange={handleChange} required />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="r_pin">Pincode <span className="req">*</span></label>
                <input id="r_pin" className="input" name="pincode" value={formData.pincode} onChange={handleChange} required />
              </div>
              <div className="field">
                <label className="field-label">GPS coordinates (optional)</label>
                <div className="row gap-3">
                  <button type="button" className="btn btn-secondary" onClick={handleLocation}><IconMapPin /> Use my location</button>
                  {formData.latitude != null && <span className="count-chip">Captured</span>}
                </div>
                {gpsNote && <span className="field-hint">{gpsNote}</span>}
              </div>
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
              {loading ? 'Creating account…' : 'Complete receiver registration'}
            </button>
          )}
        </div>
      </div>
    </form>
  );
};

export default RegisterReceiverForm;
