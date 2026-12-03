import React, { useState, useEffect } from 'react';
import '../styles/login.css';

// Import background image
import loginBg from '/login bg.png';
// Import your custom icons (replace with your actual icon paths)
import loginIcon from '/BioNova.png'; // Your login icon
import resetIcon from '/BioNova.png'; // Your reset icon

const Login = ({ onLogin }) => {
  const [currentView, setCurrentView] = useState('login');
  
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [resetEmail, setResetEmail] = useState('');

  useEffect(() => {
    const savedEmail = localStorage.getItem('rememberedEmail');
    const savedPassword = localStorage.getItem('rememberedPassword');
    
    if (savedEmail && savedPassword) {
      setFormData({
        email: savedEmail,
        password: savedPassword
      });
      setRememberMe(true);
    }
  }, []);
  const [successMsg, setSuccessMsg] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError('');
  };

  const isValidEmailFormat = (email) => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const emailInput = formData.email.trim();
       if (!emailInput) {
      setError("Please enter your email address");
      return;
    }

    if (!isValidEmailFormat(emailInput)) {
      setError("Invalid Email");
      return;
    }
    if (!formData.password) {
      setError("Please enter your password");
      return;
    }

    setLoading(true);

    try {
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
      const response = await fetch(`${apiBaseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          email: emailInput,
          password: formData.password
        })
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        if (data && data.message && data.message.toLowerCase().includes("user not found")) {
          setError("Invalid Email");
          return;
        }
        throw new Error("Server responded with an error status: " + response.status);
      }

      if (data && data.success) {
        sessionStorage.setItem("isLoggedIn", "true");
        sessionStorage.setItem("userEmail", emailInput);
        sessionStorage.setItem("userRole", data.role || "full_access");
        if (data.token) {
          sessionStorage.setItem("authToken", data.token);
        }
        if (data.empId) {
          sessionStorage.setItem("empId", String(data.empId));
        }
        if (data.landingRoute) {
          sessionStorage.setItem("landingRoute", data.landingRoute);
          localStorage.setItem("landingRoute", data.landingRoute);
        }
        if (data.defaultScreen) {
          sessionStorage.setItem("defaultScreen", data.defaultScreen);
          localStorage.setItem("defaultScreen", data.defaultScreen);
        }
        
        let realName = "";
        let realDesignation = "";
        let realPhoto = "";
        let realStatus = "Active";

        try {
          const profileRes = await fetch(`${apiBaseUrl}/api/profile`, {
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${data.token || ""}`
            }
          });
          if (profileRes.ok) {
            const me = await profileRes.json();
            if (me) {
              let fullName = `${me.fstNm || me.firstName || me.empNm || me.name || me.fullName || ""}`.trim();
              if (me.lstNm || me.lastName) fullName = `${fullName} ${me.lstNm || me.lastName}`.trim();
              if (fullName && fullName.toLowerCase() !== "admin" && fullName.toLowerCase() !== "user" && !fullName.includes("@")) {
                realName = fullName;
              }
              if (me.designation || me.role) realDesignation = me.designation || me.role;
              if (me.photoUrl) realPhoto = me.photoUrl;
              const isInactive = me.sts === false || me.sts === "INACTIVE" || me.sts === 0 || me.sts === "false" || me.status === "Inactive" || me.status === false;
              realStatus = isInactive ? "Inactive" : "Active";

              // Plant Assignment Scoping
              let pltId = me.pltId || me.plantId || "";
              let pltNm = me.pltNm || me.plantNm || me.plant || "";

              if (pltId && !pltNm) {
                try {
                  const pltRes = await fetch(`${apiBaseUrl}/api/plants/${pltId}`, {
                    headers: {
                      "Content-Type": "application/json",
                      "Authorization": `Bearer ${data.token || ""}`
                    }
                  });
                  if (pltRes.ok) {
                    const pltData = await pltRes.json();
                    if (pltData && (pltData.pltNm || pltData.plantNm)) {
                      pltNm = pltData.pltNm || pltData.plantNm;
                    }
                  }
                } catch (pe) {
                  console.warn("Could not fetch plant name on login", pe);
                }
              }

              // If still no plant assigned (e.g. Admin account), fallback to first active plant from Plant Master
              if (!pltNm) {
                try {
                  const allPltsRes = await fetch(`${apiBaseUrl}/api/plants`, {
                    headers: {
                      "Content-Type": "application/json",
                      "Authorization": `Bearer ${data.token || ""}`
                    }
                  });
                  if (allPltsRes.ok) {
                    const allPlts = await allPltsRes.json();
                    if (Array.isArray(allPlts) && allPlts.length > 0) {
                      const first = allPlts[0];
                      pltNm = first.pltNm || first.plantNm || first.name || "";
                      if (!pltId) pltId = first.pltId || first.id || "";
                      localStorage.setItem("bionova_real_plants", JSON.stringify(allPlts));
                    }
                  }
                } catch (pe) {
                  console.warn("Could not fetch plants list on login", pe);
                }
              }

              if (pltId) {
                sessionStorage.setItem("userPltId", String(pltId));
                localStorage.setItem("userPltId", String(pltId));
              } else {
                sessionStorage.removeItem("userPltId");
                localStorage.removeItem("userPltId");
              }

              if (pltNm) {
                sessionStorage.setItem("userPltNm", pltNm);
                localStorage.setItem("userPltNm", pltNm);
              } else {
                sessionStorage.removeItem("userPltNm");
                localStorage.removeItem("userPltNm");
              }
            }
          }
        } catch (profileErr) {
          console.error("Error fetching profile on login:", profileErr);
        }

        if (!realName) {
          if (emailInput.toLowerCase().includes("admin")) {
            realName = "Syed Mohammad Johny Basha";
          } else {
            const namePart = emailInput.split("@")[0].replace(/[0-9]/g, '');
            realName = namePart
              .split(/[._-]/)
              .filter(Boolean)
              .map(word => word.charAt(0).toUpperCase() + word.slice(1))
              .join(" ") || "User";
          }
        }

        sessionStorage.setItem("userName", realName);
        localStorage.setItem("userName", realName);
        if (realDesignation) sessionStorage.setItem("userDesignation", realDesignation);
        if (realPhoto) sessionStorage.setItem("userPhoto", realPhoto);
        sessionStorage.setItem("userAccountStatus", realStatus);
        
        // Fetch user's RBAC permissions on login so they are immediately available for routing
        try {
          const empIdToFetch = data.empId || sessionStorage.getItem("empId");
          if (empIdToFetch) {
            const permsRes = await fetch(`${apiBaseUrl}/api/rbac/employees/${empIdToFetch}/permissions`, {
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${data.token || ""}`
              }
            });
            if (permsRes.ok) {
              const permissions = await permsRes.json();
              sessionStorage.setItem("userPermissions", JSON.stringify(permissions));
              localStorage.setItem("userPermissions", JSON.stringify(permissions));
            }
          }
        } catch (rbacErr) {
          console.error("Error fetching RBAC permissions on login:", rbacErr);
        }

        if (rememberMe) {
          localStorage.setItem('rememberedEmail', emailInput);
          localStorage.setItem('rememberedPassword', formData.password);
        } else {
          localStorage.removeItem('rememberedEmail');
          localStorage.removeItem('rememberedPassword');
        }

        onLogin(true, data.role || "full_access", data.landingRoute);
      } else {
        const msg = data?.message || "Invalid Email or Password";
        if (msg.toLowerCase().includes("user not found")) {
          setError("Invalid Email");
        } else {
          setError(msg);
        }
      }
    } catch (err) {
      console.error("Login failed:", err);
      setError("Could not connect to server. Please ensure the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const resetEmailInput = resetEmail.trim();
    if (!resetEmailInput) {
      setError("Please enter your registered email address");
      return;
    }
    if (!isValidEmailFormat(resetEmailInput)) {
      setError("Invalid Email");
      return;
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@(gmail|bionova|company|mailinator)\.com$/i;
    if (!emailRegex.test(resetEmail.trim())) {
      setError("Please enter a valid email address (e.g., @gmail.com, @bionova.com, @mailinator.com)");
      return;
    }

    setLoading(true);

    try {
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
      const response = await fetch(`${apiBaseUrl}/api/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          email: resetEmailInput
        })
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        if (data && data.message && data.message.toLowerCase().includes("user not found")) {
          setError("Invalid Email");
          return;
        }
        throw new Error("Server responded with an error status: " + response.status);
      }

      setSuccessMsg(data?.message || "Password reset link has been sent to your email.");
      setResetEmail('');
    } catch (err) {
      console.error("Forgot password failed:", err);
      setError("Could not connect to server. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const switchView = (view) => {
    setCurrentView(view);
    setError('');
    setSuccessMsg('');
    setFormData({ email: '', password: '' });
    setResetEmail('');
  };

  // Background image style
  const backgroundStyle = {
    backgroundImage: `url(${loginBg})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat'
  };

  return (
    <div className="login-container" style={backgroundStyle}>
      <div className="login-overlay">
        <div className="login-card-wrapper">
          <div className="login-card">
            
            {currentView === 'login' ? (
              // Login View - Shows Welcome Header
              <>
                <div className="login-header">
                  <div className="logo-icon">
                    <img src={loginIcon} alt="Login Icon" className="header-icon" />
                  </div>
                  <h1 className="login-title">Welcome to BIONOVA</h1>
                  <p className="login-subtitle">Sign in to continue to your account</p>
                </div>

                {error && (
                  <div className="error-message">
                    <i className="fas fa-exclamation-circle"></i> <span>{error}</span>
                  </div>
                )}
                
                {successMsg && (
                  <div className="success-message">
                    <i className="fas fa-check-circle"></i> <span>{successMsg}</span>
                  </div>
                )}

                <form onSubmit={handleLoginSubmit}>
                  <div className="input-group">
                    <label>Email</label>
                    <div className="input-wrapper">
                      <i className="far fa-envelope input-icon"></i>
                      <input
                        type="email" 
                        name="email" 
                        value={formData.email} 
                        onChange={handleChange}
                        placeholder="enter your email" 
                        autoComplete="off"
                      />
                    </div>
                  </div>

                  <div className="input-group">
                    <label>Password</label>
                    <div className="input-wrapper password-wrapper">
                      <i className="fas fa-lock input-icon"></i>
                      <input
                        type={showPassword ? 'text' : 'password'} 
                        name="password"
                        value={formData.password} 
                        onChange={handleChange} 
                        placeholder="enter your password"
                        className="password-input"
                      />
                      <button 
                        type="button"
                        className="password-toggle-btn" 
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        <i className={showPassword ? 'far fa-eye-slash' : 'far fa-eye'}></i>
                      </button>
                    </div>
                  </div>

                  <div className="login-options-wrapper" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <label className="remember-me-label" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '14px', color: '#64748b', fontWeight: '500' }}>
                      <input 
                        type="checkbox" 
                        checked={rememberMe} 
                        onChange={(e) => setRememberMe(e.target.checked)}
                        style={{ accentColor: '#2563eb', width: '16px', height: '16px', cursor: 'pointer' }}
                      />
                      Remember Me
                    </label>
                    <div className="forgot-link-wrapper" style={{ margin: 0, textAlign: 'right' }}>
                      <span className="forgot-link" onClick={() => switchView('forgot')}>
                        Forgot Password?
                      </span>
                    </div>
                  </div>

                  <button type="submit" className="login-btn" disabled={loading}>
                    {loading ? (
                      <>
                        <span className="spinner"></span>
                        Logging in...
                      </>
                    ) : (
                      "Sign In"
                    )}
                  </button>
                </form>
              </>
            ) : (
              // Reset Password View - Only Reset Header
              <>
                <div className="reset-header">
                  <div className="reset-icon-wrapper">
                    <img src={resetIcon} alt="Reset Icon" className="header-icon" />
                  </div>
                  <h2 className="reset-title">Reset Password</h2>
                  <p className="reset-subtitle">Enter your email to receive instructions</p>
                </div>

                {error && (
                  <div className="error-message">
                    <i className="fas fa-exclamation-circle"></i> <span>{error}</span>
                  </div>
                )}
                
                {successMsg && (
                  <div className="success-message">
                    <i className="fas fa-check-circle"></i> <span>{successMsg}</span>
                  </div>
                )}

                <form onSubmit={handleForgotSubmit}>
                  <div className="input-group">
                    <label>Email Address</label>
                    <div className="input-wrapper">
                      <i className="far fa-envelope input-icon"></i>
                      <input
                        type="email" 
                        value={resetEmail}
                        onChange={(e) => { setResetEmail(e.target.value); setError(''); }}
                        placeholder="Enter your registered email" 
                        autoComplete="off"
                      />
                    </div>
                  </div>

                  <button type="submit" className="login-btn" disabled={loading}>
                    {loading ? (
                      <>
                        <span className="spinner"></span>
                        Sending...
                      </>
                    ) : (
                      "Send Reset Link"
                    )}
                  </button>

                  <div className="back-link" onClick={() => switchView('login')}>
                    <i className="fas fa-arrow-left" style={{marginRight: '8px'}}></i> 
                    Back to Login
                  </div>
                </form>
              </>
            )}

          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;