import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import './AdminSecret.css';

const AdminSecret = () => {
  return (
    <div className="admin-secret-page">
      <SEO noIndex />
      <div className="secret-container">
        <div className="security-header">
          <div className="security-icon">🔐</div>
          <h1>SECURE ACCESS</h1>
          <p>Administrator Portal Entry Point</p>
        </div>

        <div className="access-card">
          <div className="access-title">Choose Access Method</div>
          <div className="access-options">
            <Link to="/portals/login" className="access-btn">
              <i className="fas fa-sign-in-alt"></i>
              <span>Admin Login</span>
            </Link>
            <Link to="/portals/signup" className="access-btn">
              <i className="fas fa-user-plus"></i>
              <span>Admin Signup</span>
            </Link>
          </div>

          <div className="warning-box">
            <i className="fas fa-exclamation-triangle"></i>
            <div className="warning-text">
              <strong>Security Notice:</strong> This portal is restricted to authorized Nursing Exam Keys International Institute administrators only.
              All access attempts are logged and monitored.
            </div>
          </div>
        </div>

        <div className="secret-footer">
          © 2026 Nursing Exam Keys International Institute • <Link to="/">Return to Public Site</Link>
        </div>
      </div>
    </div>
  );
};

export default AdminSecret;
