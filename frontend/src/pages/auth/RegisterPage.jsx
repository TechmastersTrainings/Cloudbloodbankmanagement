import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import RegisterDonorForm from './RegisterDonorForm';
import RegisterHospitalForm from './RegisterHospitalForm';
import RegisterReceiverForm from './RegisterReceiverForm';
import { usePageTitle } from '../../components/ui';
import {
  IconHeart, IconHospital, IconClipboard,
  IconArrowRight, IconArrowLeft, IconCheck, IconShield,
} from '../../components/icons';
import './RegisterPage.css';

const ROLES = [
  {
    key: 'DONOR',
    icon: <IconHeart />,
    tone: 'blood',
    badge: 'Voluntary Donor',
    title: 'Register as Donor',
    text: 'Donate blood, track your 90-day recovery window, and join verified camps near you.',
    points: ['WHO/AABB pre-screening check', 'Camp & appointment scheduling', 'Digital donation record'],
  },
  {
    key: 'RECEIVER',
    icon: <IconClipboard />,
    tone: 'info',
    badge: 'Patient / Family',
    title: 'Register as Receiver',
    text: 'Search live hospital blood stock by group and raise priority-tracked requests.',
    points: ['Live nearby hospital search', 'Urgency-based request dispatch', 'Real-time approval status'],
  },
  {
    key: 'HOSPITAL',
    icon: <IconHospital />,
    tone: 'brand',
    badge: 'Admin Verified',
    title: 'Register as Hospital',
    text: 'Manage blood component inventory, approve incoming requests, and host donation camps.',
    points: ['Real-time blood stock ledger', 'FIFO request approval workflow', 'Camp & donor coordination'],
  },
];

const RegisterPage = () => {
  usePageTitle('Create account');
  const location = useLocation();
  const navigate = useNavigate();
  const preselect = (new URLSearchParams(location.search).get('role') || '').toUpperCase();
  const [role, setRole] = useState(() => (
    ROLES.some((r) => r.key === preselect) ? preselect : ''
  ));

  const selectRole = (nextRole) => {
    setRole(nextRole);
    navigate(nextRole ? `/auth/register?role=${nextRole}` : '/auth/register', { replace: true });
  };

  return (
    <div className="page register-page">
      <div className="register-head">
        <span className="eyebrow">Cloud Blood Bank Network</span>
        <h1>Create your account</h1>
        <p className="lead">
          Select your role to begin. Every account is scoped to clinical permissions for safety and traceability.
        </p>
      </div>

      {!role ? (
        <>
          <div className="role-picker">
            {ROLES.map((r, i) => (
              <button
                key={r.key}
                type="button"
                className={`role-pick card card-hover animate-rise rise-${i + 1}`}
                onClick={() => selectRole(r.key)}
              >
                <div className="role-pick-top">
                  <span className={`role-icon ${r.tone}`}>{r.icon}</span>
                  <span className={`role-badge ${r.tone}`}>{r.badge}</span>
                </div>
                <h3>{r.title}</h3>
                <p>{r.text}</p>
                <ul className="role-points">
                  {r.points.map((p) => <li key={p}><IconCheck /> {p}</li>)}
                </ul>
                <span className="role-pick-cta">Start registration <IconArrowRight /></span>
              </button>
            ))}
          </div>

          <div className="register-trust">
            <IconShield />
            <span>
              Aligned with modern blood bank safety standards — verified facilities, donor eligibility checks, and auditable stock updates.
            </span>
          </div>
        </>
      ) : (
        <div className="register-form-wrap">
          <div className="register-toolbar">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => selectRole('')}>
              <IconArrowLeft /> All roles
            </button>
            <div className="role-switcher" role="tablist" aria-label="Switch registration role">
              {ROLES.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  role="tab"
                  aria-selected={role === r.key}
                  className={`role-switch-btn ${role === r.key ? 'active' : ''}`}
                  onClick={() => selectRole(r.key)}
                >
                  {r.icon}
                  <span>{r.key.charAt(0) + r.key.slice(1).toLowerCase()}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="register-form-body">
            {role === 'DONOR' && <RegisterDonorForm />}
            {role === 'HOSPITAL' && <RegisterHospitalForm />}
            {role === 'RECEIVER' && <RegisterReceiverForm />}
          </div>
        </div>
      )}

      <p className="register-foot">
        Already have an account? <Link to="/login">Sign in instead</Link>
      </p>
    </div>
  );
};

export default RegisterPage;
