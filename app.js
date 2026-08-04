// --- MOCK LOCALSTORAGE DATABASE ---
const STORAGE_KEY = 'aether_mock_users';
const SESSION_KEY = 'aether_active_session';

function initMockDb() {
  const users = localStorage.getItem(STORAGE_KEY);
  if (!users) {
    // Populate with a default test account
    const defaultUsers = {
      'jane@aether.com': {
        name: 'Jane Doe',
        email: 'jane@aether.com',
        password: 'Password123', // In a real app, always use hashed passwords
        logs: [
          { event: 'Database initialized', time: new Date().toLocaleTimeString() }
        ]
      }
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultUsers));
  }
}

function getUsers() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
}

function saveUser(user) {
  const users = getUsers();
  users[user.email.toLowerCase()] = {
    name: user.name,
    email: user.email.toLowerCase(),
    password: user.password,
    logs: [
      { event: 'Account created', time: new Date().toLocaleTimeString() }
    ]
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
}

function getUser(email) {
  const users = getUsers();
  return users[email.toLowerCase()] || null;
}

function updateUser(email, updatedData) {
  const users = getUsers();
  const lowerEmail = email.toLowerCase();
  if (users[lowerEmail]) {
    users[lowerEmail] = { ...users[lowerEmail], ...updatedData };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    return true;
  }
  return false;
}

function wipeDatabase() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(SESSION_KEY);
  initMockDb();
}


// --- TOAST MANAGER ---
const toastContainer = document.getElementById('toastContainer');

function showToast(title, message, type = 'info', duration = 4000) {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  // Custom Icon based on status type
  let iconSvg = '';
  if (type === 'success') {
    iconSvg = '<svg viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>';
  } else if (type === 'error') {
    iconSvg = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>';
  } else if (type === 'warning') {
    iconSvg = '<svg viewBox="0 0 24 24"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>';
  } else {
    // Info
    iconSvg = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>';
  }

  toast.innerHTML = `
    <div class="toast-icon">${iconSvg}</div>
    <div class="toast-body">
      <div class="toast-title">${title}</div>
      <div class="toast-message">${message}</div>
    </div>
    <button class="toast-close" aria-label="Close Notification">
      <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
    </button>
    <div class="toast-progress"></div>
  `;

  // Animation configuration
  toast.querySelector('.toast-progress').style.animationDuration = `${duration}ms`;
  toastContainer.appendChild(toast);

  const dismissToast = () => {
    toast.classList.add('dismissing');
    toast.addEventListener('animationend', (e) => {
      if (e.animationName === 'toast-out') {
        toast.remove();
      }
    });
  };

  // Auto dismiss
  const autoTimeout = setTimeout(dismissToast, duration);

  // Close button click listener
  toast.querySelector('.toast-close').addEventListener('click', () => {
    clearTimeout(autoTimeout);
    dismissToast();
  });
}


// --- DOM ELEMENTS & STATE ---
const authWrapper = document.getElementById('authWrapper');
const authCard = document.getElementById('authCard');
const authBrand = document.getElementById('authBrand');
const authTabs = document.getElementById('authTabs');
const brandTitle = document.getElementById('brandTitle');
const brandSubtitle = document.getElementById('brandSubtitle');

// Form panels
const panelSignIn = document.getElementById('panelSignIn');
const panelSignUp = document.getElementById('panelSignUp');
const panelForgotPassword = document.getElementById('panelForgotPassword');
const panelDashboard = document.getElementById('panelDashboard');

// OTP steps
const forgotStepEmail = document.getElementById('forgotStepEmail');
const forgotStepOTP = document.getElementById('forgotStepOTP');
const forgotStepNewPassword = document.getElementById('forgotStepNewPassword');
const sentOtpEmail = document.getElementById('sentOtpEmail');

// Temporary flow variables
let activePanel = 'signin'; // signin, signup, forgot, dashboard
let forgotPasswordFlowEmail = '';
let simulatedVerificationCode = '';
let sessionTimer = null;
let sessionSeconds = 0;


// --- PANEL TOGGLING & NAV ---
function switchPanel(panelName) {
  activePanel = panelName;
  
  // Shake / bounce animation setup
  authCard.classList.remove('shake');
  
  // Hide all panels
  panelSignIn.classList.remove('active');
  panelSignUp.classList.remove('active');
  panelForgotPassword.classList.remove('active');
  panelDashboard.classList.remove('active');
  
  // Reset sizes/classes
  authWrapper.classList.remove('dashboard-active');
  authBrand.style.display = 'block';
  authTabs.style.display = 'flex';

  if (panelName === 'signin') {
    panelSignIn.classList.add('active');
    authTabs.classList.remove('register-active');
    document.getElementById('tabSignIn').classList.add('active');
    document.getElementById('tabSignUp').classList.remove('active');
    brandSubtitle.textContent = 'Secure access to your dashboard';
  } 
  else if (panelName === 'signup') {
    panelSignUp.classList.add('active');
    authTabs.classList.add('register-active');
    document.getElementById('tabSignUp').classList.add('active');
    document.getElementById('tabSignIn').classList.remove('active');
    brandSubtitle.textContent = 'Register a new space account';
  } 
  else if (panelName === 'forgot') {
    panelForgotPassword.classList.add('active');
    authTabs.style.display = 'none';
    brandSubtitle.textContent = 'Account Recovery System';
    resetForgotPasswordStep();
  } 
  else if (panelName === 'dashboard') {
    authWrapper.classList.add('dashboard-active');
    authBrand.style.display = 'none';
    authTabs.style.display = 'none';
    panelDashboard.classList.add('active');
    loadDashboardData();
  }
}

function resetForgotPasswordStep() {
  forgotStepEmail.style.display = 'block';
  forgotStepOTP.style.display = 'none';
  forgotStepNewPassword.style.display = 'none';
  
  document.getElementById('formForgotRequest').reset();
  document.getElementById('formForgotOTP').reset();
  document.getElementById('formForgotNewPassword').reset();
}


// --- TAB CLICKS ---
document.getElementById('tabSignIn').addEventListener('click', () => switchPanel('signin'));
document.getElementById('tabSignUp').addEventListener('click', () => switchPanel('signup'));
document.getElementById('linkToSignUp').addEventListener('click', (e) => {
  e.preventDefault();
  switchPanel('signup');
});
document.getElementById('linkToSignIn').addEventListener('click', (e) => {
  e.preventDefault();
  switchPanel('signin');
});
document.getElementById('linkForgotPassword').addEventListener('click', (e) => {
  e.preventDefault();
  switchPanel('forgot');
});
document.getElementById('btnBackToLogin').addEventListener('click', () => switchPanel('signin'));


// --- PASSWORD VISIBILITY TOGGLING ---
document.querySelectorAll('.toggle-password').forEach(button => {
  button.addEventListener('click', () => {
    const input = button.parentElement.querySelector('input');
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    
    // Toggle Eye SVG stroke/fill style changes
    if (isPassword) {
      // Eye Open showing password (active glow state)
      button.style.color = 'var(--accent-color)';
      button.innerHTML = '<svg viewBox="0 0 24 24"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>';
    } else {
      // Normal state (Password secret hidden)
      button.style.color = 'var(--text-muted)';
      button.innerHTML = '<svg class="eye-icon" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
    }
  });
});


// --- OTP INPUT AUTO-FOCUS SYSTEM ---
const otpInputs = document.querySelectorAll('.otp-input');
otpInputs.forEach((input, index) => {
  // Focus logic on typing
  input.addEventListener('input', (e) => {
    const value = e.target.value;
    if (value.length > 0 && index < otpInputs.length - 1) {
      otpInputs[index + 1].focus();
    }
  });
  // Return on backspace
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Backspace' && e.target.value.length === 0 && index > 0) {
      otpInputs[index - 1].focus();
    }
  });
});


// --- FORM SUBMISSIONS ---

// Form: Sign In
document.getElementById('formSignIn').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const email = document.getElementById('signInEmail').value.trim();
  const password = document.getElementById('signInPassword').value;
  const remember = document.getElementById('signInRemember').checked;
  const submitBtn = document.getElementById('btnSignInSubmit');

  // Trigger loading animation
  submitBtn.classList.add('loading');
  submitBtn.disabled = true;

  // Fake Network Lag Simulation
  await new Promise(resolve => setTimeout(resolve, 1200));

  const user = getUser(email);
  if (user && user.password === password) {
    // Audit Login Logs
    const loginTime = new Date().toLocaleTimeString();
    user.logs.unshift({ event: 'Signed In successfully', time: loginTime });
    updateUser(email, { logs: user.logs });

    // Set Session Storage
    const sessionData = { email: user.email, remember: remember, loginTime: Date.now() };
    if (remember) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(sessionData));
    } else {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessionData));
    }

    showToast('Login Approved', `Welcome back to the portal, ${user.name}!`, 'success');
    
    // Clear forms and proceed
    document.getElementById('formSignIn').reset();
    switchPanel('dashboard');
  } else {
    // Handle error trigger
    authCard.classList.add('shake');
    showToast('Unauthorized Access', 'Invalid email credential or security key match.', 'error');
    
    // Auto clear shake
    setTimeout(() => authCard.classList.remove('shake'), 400);
  }

  submitBtn.classList.remove('loading');
  submitBtn.disabled = false;
});

// Form: Sign Up
document.getElementById('formSignUp').addEventListener('submit', async (e) => {
  e.preventDefault();

  const name = document.getElementById('signUpName').value.trim();
  const email = document.getElementById('signUpEmail').value.trim();
  const password = document.getElementById('signUpPassword').value;
  const terms = document.getElementById('signUpTerms').checked;
  const submitBtn = document.getElementById('btnSignUpSubmit');

  // Basic email pattern validate
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    showToast('Syntax Error', 'Please enter a valid format email address.', 'warning');
    return;
  }

  // Password complexity check
  if (password.length < 6) {
    showToast('Validation Failed', 'Security password must be at least 6 characters.', 'warning');
    return;
  }

  if (!terms) {
    showToast('Policy Agreement', 'You must agree with the terms and conditions.', 'warning');
    return;
  }

  submitBtn.classList.add('loading');
  submitBtn.disabled = true;

  // Fake Network Lag Simulation
  await new Promise(resolve => setTimeout(resolve, 1500));

  const existingUser = getUser(email);
  if (existingUser) {
    authCard.classList.add('shake');
    showToast('Account Collision', 'An account already exists under this email address.', 'error');
    setTimeout(() => authCard.classList.remove('shake'), 400);
  } else {
    // Save account
    saveUser({ name, email, password });
    
    // Trigger login mock session
    const sessionData = { email: email.toLowerCase(), remember: false, loginTime: Date.now() };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessionData));
    
    showToast('Account Created', 'Registration successful. Loading dashboard space.', 'success');
    document.getElementById('formSignUp').reset();
    switchPanel('dashboard');
  }

  submitBtn.classList.remove('loading');
  submitBtn.disabled = false;
});

// Forgot Password Flow - Step 1: Send Request
document.getElementById('formForgotRequest').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const email = document.getElementById('forgotEmail').value.trim();
  const submitBtn = document.getElementById('btnForgotRequestSubmit');

  submitBtn.classList.add('loading');
  submitBtn.disabled = true;

  await new Promise(resolve => setTimeout(resolve, 1000));

  const user = getUser(email);
  if (!user) {
    authCard.classList.add('shake');
    showToast('Not Found', 'No registered account found with that email.', 'error');
    setTimeout(() => authCard.classList.remove('shake'), 400);
  } else {
    forgotPasswordFlowEmail = email;
    // Generate dynamic mock code
    simulatedVerificationCode = Math.floor(1000 + Math.random() * 9000).toString();
    sentOtpEmail.textContent = email;

    // Simulate server side email delivery to developer tools log
    console.log(`[SMTP SIMULATOR] Outgoing recovery mail to: ${email}. Body: Your Aether authentication recovery code is: ${simulatedVerificationCode}`);
    
    showToast('Code Dispatched', `A 4-digit code has been simulated for debug log. Check your browser console.`, 'info', 6000);
    
    // Switch to step 2 (OTP)
    forgotStepEmail.style.display = 'none';
    forgotStepOTP.style.display = 'block';
  }

  submitBtn.classList.remove('loading');
  submitBtn.disabled = false;
});

// Forgot Password Flow - Step 2: OTP Confirm
document.getElementById('formForgotOTP').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const submitBtn = document.getElementById('btnForgotOTPSubmit');
  
  // Extract inputs
  let typedCode = '';
  otpInputs.forEach(input => typedCode += input.value);

  if (typedCode.length < 4) {
    showToast('Missing Digits', 'Please type the complete 4-digit OTP check.', 'warning');
    return;
  }

  submitBtn.classList.add('loading');
  submitBtn.disabled = true;

  await new Promise(resolve => setTimeout(resolve, 800));

  if (typedCode === simulatedVerificationCode) {
    showToast('Verification Passed', 'Code verified successfully. Configure your new password.', 'success');
    forgotStepOTP.style.display = 'none';
    forgotStepNewPassword.style.display = 'block';
  } else {
    authCard.classList.add('shake');
    showToast('Access Denied', 'Verification code is invalid. Check console log for code.', 'error');
    setTimeout(() => authCard.classList.remove('shake'), 400);
    
    // Reset OTP boxes
    otpInputs.forEach(input => input.value = '');
    otpInputs[0].focus();
  }

  submitBtn.classList.remove('loading');
  submitBtn.disabled = false;
});

// Resend OTP trigger link
document.getElementById('linkResendOTP').addEventListener('click', (e) => {
  e.preventDefault();
  simulatedVerificationCode = Math.floor(1000 + Math.random() * 9000).toString();
  console.log(`[SMTP SIMULATOR] Outgoing recovery mail to: ${forgotPasswordFlowEmail}. Body: Your Aether authentication recovery code is: ${simulatedVerificationCode}`);
  showToast('Code Resent', `New simulated OTP dispatched. Look at your developer tools console log.`, 'info', 6000);
});

// Forgot Password Flow - Step 3: Write New Password
document.getElementById('formForgotNewPassword').addEventListener('submit', async (e) => {
  e.preventDefault();

  const newPassword = document.getElementById('forgotNewPassword').value;
  const confirmPassword = document.getElementById('forgotConfirmNewPassword').value;
  const submitBtn = document.getElementById('btnForgotNewPasswordSubmit');

  if (newPassword.length < 6) {
    showToast('Weak Password', 'New password must contain at least 6 characters.', 'warning');
    return;
  }

  if (newPassword !== confirmPassword) {
    showToast('Mismatched Credentials', 'Confirm password does not match original password.', 'warning');
    return;
  }

  submitBtn.classList.add('loading');
  submitBtn.disabled = true;

  await new Promise(resolve => setTimeout(resolve, 1000));

  const user = getUser(forgotPasswordFlowEmail);
  if (user) {
    user.password = newPassword;
    user.logs.unshift({ event: 'Password reset via OTP', time: new Date().toLocaleTimeString() });
    updateUser(forgotPasswordFlowEmail, { password: newPassword, logs: user.logs });

    showToast('Security Updated', 'Password reset successfully. Redirecting to login.', 'success');
    switchPanel('signin');
  } else {
    showToast('Fatal System Error', 'An unexpected error occurred during database commit.', 'error');
  }

  submitBtn.classList.remove('loading');
  submitBtn.disabled = false;
});

// Dashboard Form: Update Password
document.getElementById('formChangePassword').addEventListener('submit', (e) => {
  e.preventDefault();

  const session = getActiveSession();
  if (!session) return;

  const currentPassword = document.getElementById('dbOldPassword').value;
  const newPassword = document.getElementById('dbNewPassword').value;
  const user = getUser(session.email);

  if (user.password !== currentPassword) {
    showToast('Verification Failed', 'Current security key matches incorrectly.', 'error');
    return;
  }

  if (newPassword.length < 6) {
    showToast('Validation Error', 'New security key must be at least 6 characters long.', 'warning');
    return;
  }

  user.password = newPassword;
  user.logs.unshift({ event: 'Password updated from panel', time: new Date().toLocaleTimeString() });
  updateUser(session.email, { password: newPassword, logs: user.logs });

  showToast('Success', 'Your security password was successfully rotated.', 'success');
  document.getElementById('formChangePassword').reset();
  loadDashboardData(); // Reload logs
});

// Dashboard button: Reset DB
document.getElementById('dbBtnResetDb').addEventListener('click', () => {
  if (confirm('Are you sure you want to delete the user storage? You will be logged out.')) {
    wipeDatabase();
    showToast('Database Wiped', 'User catalog reset. Default test account regenerated.', 'info');
    logoutUser();
  }
});


// --- DASHBOARD SYSTEM UTILITIES ---

function getActiveSession() {
  let session = localStorage.getItem(SESSION_KEY);
  if (!session) {
    session = sessionStorage.getItem(SESSION_KEY);
  }
  return session ? JSON.parse(session) : null;
}

function loadDashboardData() {
  const session = getActiveSession();
  if (!session) {
    switchPanel('signin');
    return;
  }

  const user = getUser(session.email);
  if (!user) {
    logoutUser();
    return;
  }

  // Update DOM headers
  document.getElementById('dbUserName').textContent = user.name;
  document.getElementById('dbGreetingName').textContent = user.name.split(' ')[0];
  document.getElementById('dbUserEmail').textContent = user.email;

  // Extract initials for Avatar placeholder
  const initials = user.name
    .split(' ')
    .map(namePart => namePart[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
  document.getElementById('dbUserInitials').textContent = initials;

  // Calculate statistics
  document.getElementById('statAuthLogs').textContent = user.logs.length;

  // Render logs list
  const logContainer = document.getElementById('dbLogContainer');
  logContainer.innerHTML = '';
  
  if (user.logs.length === 0) {
    logContainer.innerHTML = '<div style="color:var(--text-muted); font-size:13px; text-align:center; padding:10px;">No transaction activities detected.</div>';
  } else {
    user.logs.forEach(log => {
      const row = document.createElement('div');
      row.className = 'log-item';
      row.innerHTML = `
        <span class="log-event">${log.event}</span>
        <span class="log-time">${log.time}</span>
      `;
      logContainer.appendChild(row);
    });
  }

  // Init session timers
  if (!sessionTimer) {
    sessionSeconds = Math.floor((Date.now() - session.loginTime) / 1000);
    updateTimerDisplay();
    sessionTimer = setInterval(() => {
      sessionSeconds++;
      updateTimerDisplay();
    }, 1000);
  }
}

function updateTimerDisplay() {
  const mins = Math.floor(sessionSeconds / 60);
  const secs = sessionSeconds % 60;
  const timeStr = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  document.getElementById('statSessionTime').textContent = timeStr;
}

// Side views togglers (Overview / Security)
document.getElementById('dbNavOverview').addEventListener('click', () => {
  document.getElementById('dbNavOverview').classList.add('active');
  document.getElementById('dbNavSecurity').classList.remove('active');
  
  document.getElementById('dbViewOverview').classList.add('active');
  document.getElementById('dbViewSecurity').classList.remove('active');
});

document.getElementById('dbNavSecurity').addEventListener('click', () => {
  document.getElementById('dbNavSecurity').classList.add('active');
  document.getElementById('dbNavOverview').classList.remove('active');
  
  document.getElementById('dbViewSecurity').classList.add('active');
  document.getElementById('dbViewOverview').classList.remove('active');
});

// Logout handler
document.getElementById('dbBtnLogout').addEventListener('click', () => {
  logoutUser();
});

function logoutUser() {
  const session = getActiveSession();
  if (session) {
    const user = getUser(session.email);
    if (user) {
      user.logs.unshift({ event: 'Logged out from session', time: new Date().toLocaleTimeString() });
      updateUser(session.email, { logs: user.logs });
    }
  }

  // Clear tracking timers and session storage
  if (sessionTimer) {
    clearInterval(sessionTimer);
    sessionTimer = null;
  }
  sessionSeconds = 0;
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);

  showToast('Logged Out', 'Your access session has been terminated.', 'info');
  switchPanel('signin');
}


// --- SESSION AUTO-RESTORE STARTUP ---
function checkAuthOnStartup() {
  initMockDb();
  const session = getActiveSession();
  if (session) {
    // User is pre-authenticated
    switchPanel('dashboard');
    showToast('Session Restored', 'Auto-login successfully resolved user credentials.', 'success');
  } else {
    switchPanel('signin');
  }
}

// Kickstart Aether Auth App
document.addEventListener('DOMContentLoaded', checkAuthOnStartup);
