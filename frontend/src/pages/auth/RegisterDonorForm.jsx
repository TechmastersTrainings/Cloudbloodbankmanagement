import React, { useMemo, useState } from 'react';
import axiosInstance from '../../api/axios';
import { useNavigate } from 'react-router-dom';
import { Alert } from '../../components/ui';
import {
  IconCheck, IconArrowRight, IconArrowLeft, IconRefresh,
  IconEye, IconEyeOff, IconShield,
} from '../../components/icons';
import './forms.css';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const STEPS = [
  { id: 1, label: 'Account & Identity' },
  { id: 2, label: 'Clinical & Vitals' },
  { id: 3, label: 'Address & Medical' },
];

const EMPTY = {
  email: '', password: '', full_name: '', date_of_birth: '', gender: '', blood_group: '',
  weight_kg: '', height_cm: '', contact_phone: '', alternate_phone: '', address: '',
  city: '', state: '', pincode: '', medical_history: '', allergies: '', recent_illnesses: '', lifestyle: '',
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

const RegisterDonorForm = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState(EMPTY);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [doneEmail, setDoneEmail] = useState('');
  const [error, setError] = useState('');

  const handleChange = (e) => setFormData((f) => ({ ...f, [e.target.name]: e.target.value }));
  const pwStrength = useMemo(() => getPasswordStrength(formData.password), [formData.password]);

  // Real-time WHO/AABB baseline eligibility pre-check
  const eligibilityNote = useMemo(() => {
    const warnings = [];
    if (formData.date_of_birth) {
      const dob = new Date(formData.date_of_birth);
      const today = new Date();
      let age = today.getFullYear() - dob.getFullYear();
      const m = today.getMonth() - dob.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age -= 1;
      if (age < 18 || age > 65) {
        warnings.push(`Age (${age} yrs) is outside standard 18–65 yr donor window.`);
      }
    }
    if (formData.weight_kg) {
      const w = parseFloat(formData.weight_kg);
      if (!Number.isNaN(w) && w < 50) {
        warnings.push('Weight is below the standard 50 kg minimum for whole-blood donation.');
      }
    }
    if (warnings.length > 0) return { tone: 'warn', text: warnings.join(' ') };
    if (formData.date_of_birth && formData.blood_group) {
      return { tone: 'ok', text: 'Meets baseline age criteria. Final screening happens at the blood bank.' };
    }
    return null;
  }, [formData.date_of_birth, formData.weight_kg, formData.blood_group]);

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
        setError('Please select your blood group (e.g. O+, A+) by clicking one of the blood group buttons.');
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
      setError('Please complete your full address, city, state, and pincode.');
      return;
    }
    setLoading(true);
    setError('');
    const payload = {
      ...formData,
      email: formData.email.trim(),
      weight_kg: formData.weight_kg ? parseFloat(formData.weight_kg) : null,
      height_cm: formData.height_cm ? parseFloat(formData.height_cm) : null,
      alternate_phone: formData.alternate_phone || '',
    };
    try {
      await axiosInstance.post('/api/donor/register/', payload);
      setDoneEmail(payload.email);
      setFormData(EMPTY);
      setStep(1);
    } catch (err) {
      const d = err.response?.data || {};
      let msg = 'Registration failed. Please review your details and try again.';
      if (d.email?.[0]) msg = d.email[0];
      else if (d.error) msg = d.error;
      else if (d.detail) msg = d.detail;
      else if (typeof d === 'object') {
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
          <h3>Donor account created</h3>
          <p className="muted">
            You can sign in now to view nearby camps and track your eligibility. An admin will also verify your donor badge.
          </p>
          <div className="row gap-3 row-wrap" style={{ marginTop: '0.5rem' }}>
            <button
              className="btn btn-primary"
              onClick={() => navigate(`/login?registered=donor&email=${encodeURIComponent(doneEmail)}`)}
            >
              Sign in as Donor <IconArrowRight />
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
          <h2>Donor registration</h2>
          <p>Step {step} of 3 — Join the voluntary blood donor network.</p>
        </div>
        <span className="badge badge-blood">Voluntary Donor</span>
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
                <label className="field-label" htmlFor="d_full_name">Full name <span className="req">*</span></label>
                <input id="d_full_name" className="input" name="full_name" placeholder="e.g. Aarav Sharma" value={formData.full_name} onChange={handleChange} required />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="d_email">Email address <span className="req">*</span></label>
                <input id="d_email" className="input" type="email" name="email" placeholder="you@example.com" value={formData.email} onChange={handleChange} required />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="d_password">Password <span className="req">*</span></label>
                <div className="input-affix">
                  <input
                    id="d_password"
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
              <div className="reg-section-title">Blood Group &amp; Demographics</div>
              <div className="field" style={{ marginBottom: 'var(--space-4)' }}>
                <label className="field-label">Blood group <span className="req">*</span></label>
                <div className="bg-picker" role="radiogroup" aria-label="Blood group">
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

              <div className="field-row">
                <div className="field">
                  <label className="field-label" htmlFor="d_dob">Date of birth <span className="req">*</span></label>
                  <input id="d_dob" className="input" type="date" name="date_of_birth" value={formData.date_of_birth} onChange={handleChange} required />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="d_gender">Gender <span className="req">*</span></label>
                  <select id="d_gender" className="select" name="gender" value={formData.gender} onChange={handleChange} required>
                    <option value="">Select</option>
                    <option value="M">Male</option><option value="F">Female</option><option value="O">Other</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="reg-section">
              <div className="reg-section-title">Physical Vitals &amp; Contact</div>
              <div className="field-row">
                <div className="field">
                  <label className="field-label" htmlFor="d_weight">Weight (kg)</label>
                  <input id="d_weight" className="input" type="number" step="0.1" placeholder="e.g. 65" name="weight_kg" value={formData.weight_kg} onChange={handleChange} />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="d_height">Height (cm)</label>
                  <input id="d_height" className="input" type="number" step="0.1" placeholder="e.g. 172" name="height_cm" value={formData.height_cm} onChange={handleChange} />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="d_phone">Contact phone <span className="req">*</span></label>
                  <input id="d_phone" className="input" placeholder="+91 98765 43210" name="contact_phone" value={formData.contact_phone} onChange={handleChange} required />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="d_alt">Alternate phone</label>
                  <input id="d_alt" className="input" name="alternate_phone" value={formData.alternate_phone} onChange={handleChange} />
                </div>
              </div>
            </div>

            {eligibilityNote && (
              <div className={`eligibility-banner ${eligibilityNote.tone}`}>
                <IconShield />
                <span>{eligibilityNote.text}</span>
              </div>
            )}
          </>
        )}

        {step === 3 && (
          <>
            <div className="reg-section">
              <div className="reg-section-title">Address</div>
              <div className="field-row">
                <div className="field reg-full">
                  <label className="field-label" htmlFor="d_addr">Full address <span className="req">*</span></label>
                  <textarea id="d_addr" className="textarea" name="address" value={formData.address} onChange={handleChange} required />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="d_city">City <span className="req">*</span></label>
                  <input id="d_city" className="input" name="city" value={formData.city} onChange={handleChange} required />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="d_state">State <span className="req">*</span></label>
                  <input id="d_state" className="input" name="state" value={formData.state} onChange={handleChange} required />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="d_pin">Pincode <span className="req">*</span></label>
                  <input id="d_pin" className="input" name="pincode" value={formData.pincode} onChange={handleChange} required />
                </div>
              </div>
            </div>

            <div className="reg-section">
              <div className="reg-section-title">Medical Pre-Screening (Optional)</div>
              <div className="field-row">
                <div className="field">
                  <label className="field-label" htmlFor="d_hist">Medical history</label>
                  <textarea id="d_hist" className="textarea" placeholder="Chronic conditions, past surgeries..." name="medical_history" value={formData.medical_history} onChange={handleChange} />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="d_allergy">Allergies</label>
                  <textarea id="d_allergy" className="textarea" placeholder="Medications, latex, etc." name="allergies" value={formData.allergies} onChange={handleChange} />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="d_ill">Recent illnesses</label>
                  <textarea id="d_ill" className="textarea" placeholder="Fever, infection in last 14 days..." name="recent_illnesses" value={formData.recent_illnesses} onChange={handleChange} />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="d_life">Lifestyle notes</label>
                  <textarea id="d_life" className="textarea" placeholder="Smoking, recent tattoos, travel..." name="lifestyle" value={formData.lifestyle} onChange={handleChange} />
                </div>
              </div>
            </div>
          </>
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
              {loading ? 'Creating account…' : 'Complete donor registration'}
            </button>
          )}
        </div>
      </div>
    </form>
  );
};

export default RegisterDonorForm;
