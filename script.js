// CommUnity — Core Application Logic

(function () {
  "use strict";

  let state = StorageService.load();
  state.eLetters = Array.isArray(state.eLetters) ? state.eLetters : [];
  state.notifications = Array.isArray(state.notifications) ? state.notifications : [];
  state.notifications.forEach((item) => {
    if (!Array.isArray(item.readBy)) item.readBy = [];
    if (!Array.isArray(item.clearedBy)) item.clearedBy = [];
  });
  // Authentication is restored by Firebase, not from a browser-local user ID.
  state.currentUserId = null;
  window.communityState = state;
  let authActionInProgress = false;
  let activeFirebaseUid = null;
  let activeView = "dashboard";
  let uploadedImageDataUrl = "";
  let uploadedImageFile = null;
  let currentProblemId = null;

  const CLOUDINARY_ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
  const CLOUDINARY_MAX_FILE_BYTES = 5 * 1024 * 1024;

  async function uploadProblemImage(file) {
    const config = window.COMMUNITY_CLOUDINARY_CONFIG || {};
    if (!config.cloudName || !config.uploadPreset) {
      throw new Error("Image hosting is not configured. Check cloudinary-config.js.");
    }
    if (!file || !CLOUDINARY_ALLOWED_TYPES.includes(file.type)) {
      throw new Error("Choose a JPG, PNG, or WebP image.");
    }
    if (file.size > CLOUDINARY_MAX_FILE_BYTES) {
      throw new Error("The image must be 5 MB or smaller.");
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", config.uploadPreset);
    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/image/upload`;
    const response = await fetch(endpoint, { method: "POST", body: formData });
    let result = {};
    try { result = await response.json(); } catch (_) { /* handled below */ }
    if (!response.ok || !result.secure_url) {
      const message = result.error && result.error.message;
      throw new Error(message || `Image upload failed (HTTP ${response.status}). Please try again.`);
    }
    return result;
  }

  // ==================== SVG ICON HELPER ====================
  function svgIcon(name, size = 16) {
    const icons = {
      dashboard: `<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>`,
      feed: `<path d="M3 6h18"/><path d="M3 12h18"/><path d="M3 18h18"/>`,
      report: `<circle cx="12" cy="12" r="9"/><path d="M12 8v8"/><path d="M8 12h8"/>`,
      initiatives: `<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>`,
      petitions: `<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>`,
      funding: `<circle cx="12" cy="12" r="9"/><path d="M14.5 9a2.5 2.5 0 0 0-5 0c0 2 5 1.5 5 4a2.5 2.5 0 0 1-5 0"/><path d="M12 6v12"/>`,
      notifications: `<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>`,
      mail: `<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>`,
      recovery: `<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M9 14l3-3 3 3"/><path d="M12 11v6"/>`,
      profile: `<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>`,
      pin: `<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>`,
      thumbsUp: `<path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>`,
      comment: `<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>`,
      trash: `<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>`,
      check: `<polyline points="20 6 9 17 4 12"/>`,
      undo: `<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>`,
      user: `<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>`,
      student: `<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>`,
      university: `<path d="M3 22h18"/><path d="M6 18v-7"/><path d="M10 18v-7"/><path d="M14 18v-7"/><path d="M18 18v-7"/><polygon points="12 2 20 7 4 7"/>`,
      industry: `<path d="M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/>`,
      government: `<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>`,
      admin: `<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>`
    };
    const path = icons[name] || icons.dashboard;
    return `<span class="inline-icon"><svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${path}</svg></span>`;
  }

  // Distinct sidebar navigation per role
  const ROLE_NAV_ITEMS = {
    citizen: [
      { view: "dashboard", label: "Citizen Home", icon: "dashboard" },
      { view: "feed", label: "Problem Feed", icon: "feed" },
      { view: "report", label: "Report Problem", icon: "report" },
      { view: "petitions", label: "Petitions", icon: "petitions" },
      { view: "funding", label: "Community Funding", icon: "funding" },
      { view: "letters", label: "E-Letters", icon: "mail" },
      { view: "notifications", label: "Notifications", icon: "notifications" },
      { view: "profile", label: "Profile & Demo", icon: "profile" }
    ],
    student: [
      { view: "dashboard", label: "Student Hub", icon: "dashboard" },
      { view: "feed", label: "Problem Feed", icon: "feed" },
      { view: "initiatives", label: "Campus Projects", icon: "initiatives" },
      { view: "report", label: "Report Problem", icon: "report" },
      { view: "funding", label: "Community Funding", icon: "funding" },
      { view: "letters", label: "E-Letters", icon: "mail" },
      { view: "notifications", label: "Notifications", icon: "notifications" },
      { view: "profile", label: "Profile & Demo", icon: "profile" }
    ],
    university: [
      { view: "dashboard", label: "University Hub", icon: "dashboard" },
      { view: "initiatives", label: "Initiatives", icon: "initiatives" },
      { view: "feed", label: "Problem Feed", icon: "feed" },
      { view: "petitions", label: "Petitions", icon: "petitions" },
      { view: "funding", label: "Community Funding", icon: "funding" },
      { view: "letters", label: "E-Letters", icon: "mail" },
      { view: "notifications", label: "Notifications", icon: "notifications" },
      { view: "profile", label: "Profile & Demo", icon: "profile" }
    ],
    industry: [
      { view: "dashboard", label: "Partner Hub", icon: "dashboard" },
      { view: "initiatives", label: "Collaborations", icon: "initiatives" },
      { view: "feed", label: "Problem Feed", icon: "feed" },
      { view: "funding", label: "CSR Funding", icon: "funding" },
      { view: "letters", label: "E-Letters", icon: "mail" },
      { view: "notifications", label: "Notifications", icon: "notifications" },
      { view: "profile", label: "Profile & Demo", icon: "profile" }
    ],
    government: [
      { view: "dashboard", label: "Ward Command", icon: "dashboard" },
      { view: "feed", label: "Ward Complaints", icon: "feed" },
      { view: "petitions", label: "Public Petitions", icon: "petitions" },
      { view: "initiatives", label: "Joint Initiatives", icon: "initiatives" },
      { view: "letters", label: "E-Letters", icon: "mail" },
      { view: "notifications", label: "Notifications", icon: "notifications" },
      { view: "profile", label: "Profile & Demo", icon: "profile" }
    ],
    admin: [
      { view: "dashboard", label: "Moderation Hub", icon: "dashboard" },
      { view: "feed", label: "All Problems", icon: "feed" },
      { view: "initiatives", label: "Initiatives", icon: "initiatives" },
      { view: "petitions", label: "Petitions", icon: "petitions" },
      { view: "funding", label: "Funding Campaigns", icon: "funding" },
      { view: "letters", label: "E-Letters", icon: "mail" },
      { view: "notifications", label: "Site Activity Log", icon: "notifications" },
      { view: "recovery", label: "Recovery Bin", icon: "recovery" },
      { view: "profile", label: "Profile & Demo", icon: "profile" }
    ]
  };

  // ==================== UTILITIES ====================
  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDate(isoString) {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    } catch {
      return "Recently";
    }
  }

  function formatCurrency(num) {
    return "₹" + Number(num || 0).toLocaleString("en-IN");
  }

  function getNotificationTimestamp(notification) {
    if (notification && notification.createdAt) {
      const value = new Date(notification.createdAt).getTime();
      if (Number.isFinite(value)) return value;
    }
    const label = String((notification && notification.time) || "");
    const relative = label.match(/(\d+)\s+(minute|hour|day|week)s?\s+ago/i);
    if (relative) {
      const quantity = Number(relative[1]);
      const unit = relative[2].toLowerCase();
      const multiplier = unit === "minute" ? 60000 : unit === "hour" ? 3600000 : unit === "day" ? 86400000 : 604800000;
      return Date.now() - quantity * multiplier;
    }
    if (/^yesterday$/i.test(label)) return Date.now() - 86400000;
    return 0;
  }

  function formatNotificationDate(notification) {
    const timestamp = getNotificationTimestamp(notification);
    if (!timestamp) return String(notification.time || "Earlier");
    return new Date(timestamp).toLocaleString("en-IN", {
      day: "numeric", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit"
    });
  }

  function googleMapsUrl(lat, lng) {
    return `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`;
  }

  function statusClass(status) {
    const map = {
      "Reported": "status-reported",
      "Under Verification": "status-verification",
      "Open for Collaboration": "status-open",
      "In Progress": "status-in-progress",
      "Resolved": "status-resolved",
      "Resolution Verified": "status-verified"
    };
    return map[status] || "status-reported";
  }

  function getCurrentUser() {
    if (!state.currentUserId) return null;
    return state.users.find((u) => u.id === state.currentUserId) || null;
  }

  function saveState() {
    StorageService.save(state);
    window.communityState = state;
    if (window.FirebaseCloud) window.FirebaseCloud.queueSave(state);
  }

  function isNotificationUnread(n, userId) {
    if (!userId) return false;
    return !(n.readBy || []).includes(userId);
  }

  function getVisibleNotifications() {
    const user = getCurrentUser();
    if (!user) return [];
    const notCleared = state.notifications.filter((n) => !(n.clearedBy || []).includes(user.id));
    if (user.role === "admin") return notCleared;
    return notCleared.filter((n) => (n.scope || "general") === "general");
  }

  function addNotification(text, scope = "admin") {
    state.notifications.unshift({
      id: "n-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
      scope,
      text,
      createdAt: new Date().toISOString(),
      time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
      readBy: [],
      clearedBy: []
    });
    saveState();
    updateNotificationBadge();
  }

  function showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3400);
  }

  function containsBlockedWords(text) {
    const words = state.blockedWords || DEFAULT_BLOCKED_WORDS;
    const rawLower = String(text || "").toLowerCase();
    const normalized = rawLower
      .replace(/[@4]/g, "a")
      .replace(/[0]/g, "o")
      .replace(/[1!|]/g, "i")
      .replace(/[3]/g, "e")
      .replace(/[$5]/g, "s")
      .replace(/[*_.\-]+/g, "");

    return words.find((word) => {
      const w = word.toLowerCase().trim();
      if (!w) return false;
      const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`\\b${escaped}\\b`, "i");
      return regex.test(rawLower) || regex.test(normalized);
    });
  }

  function detectGibberish(text, minWords = 2) {
    const cleaned = String(text || "").trim();
    if (!cleaned) return "Input cannot be empty.";

    if (/(.)\1{4,}/i.test(cleaned)) {
      return "Repeated character spam detected. Please enter a genuine description.";
    }

    const alphaChars = cleaned.replace(/[^a-zA-Z]/g, "");
    if (alphaChars.length < 4) {
      return "Please include descriptive words rather than only symbols or numbers.";
    }

    const words = cleaned.split(/\s+/).filter(Boolean);
    const alphaWords = words.filter((w) => /[a-zA-Z]{2,}/.test(w));
    if (alphaWords.length < minWords) {
      return `Please write at least ${minWords} meaningful words.`;
    }

    // Check for keyboard mash / excessive consonant clusters (6+ consonants in a row)
    if (/[bcdfghjklmnpqrstvwxyz]{6,}/i.test(cleaned)) {
      return "Text looks like random characters/gibberish. Please write clearly.";
    }

    // Check vowel ratio across alphabetic characters
    const vowels = (alphaChars.match(/[aeiou]/gi) || []).length;
    const vowelRatio = vowels / alphaChars.length;
    if (alphaChars.length >= 12 && vowelRatio < 0.18) {
      return "Text appears to be gibberish (too few vowels). Please enter real words.";
    }

    // Check for repeated identical word spam (e.g. "test test test test")
    if (alphaWords.length >= 4) {
      const freq = {};
      alphaWords.forEach((w) => {
        const lw = w.toLowerCase();
        freq[lw] = (freq[lw] || 0) + 1;
      });
      const maxRepeat = Math.max(...Object.values(freq));
      if (maxRepeat >= 4 && maxRepeat / alphaWords.length > 0.6) {
        return "Repeated word spam detected. Please provide real details.";
      }
    }

    return null;
  }

  // ==================== INITIALIZATION ====================
  function init() {
    populateSelectOptions();
    renderLanding();
    bindEvents();
    showLanding();

    try {
      const services = window.FirebaseCloud.initialize();
      services.auth.onAuthStateChanged(async (firebaseUser) => {
        if (authActionInProgress) return;
        if (!firebaseUser) {
          activeFirebaseUid = null;
          state.currentUserId = null;
          window.FirebaseCloud.disconnectListeners();
          showLanding();
          return;
        }
        if (activeFirebaseUid === firebaseUser.uid && state.currentUserId) return;
        try {
          const profileSnap = await services.db.collection("profiles").doc(firebaseUser.uid).get();
          let profile = profileSnap.exists ? profileSnap.data() : null;
          if (!profile) {
            // The built-in administrator is a demonstration-only account and is
            // intentionally kept in the local sample profile list.
            const demo = getInitialData().users.find((item) => item.email.toLowerCase() === String(firebaseUser.email || "").toLowerCase());
            if (demo) profile = { ...demo, authUid: firebaseUser.uid };
          }
          if (!profile) {
            await services.auth.signOut();
            showToast("Your account profile could not be found. Please register again.", "error");
            return;
          }
          await activateFirebaseUser(profile, firebaseUser, false);
        } catch (error) {
          console.error("Could not restore Firebase session:", error);
          showToast("Could not load your cloud profile. Check Firebase rules and connection.", "error");
          showLanding();
        }
      });
    } catch (error) {
      console.error("Firebase initialization failed:", error);
      showToast("Firebase is not configured correctly. See FIREBASE_SETUP.md.", "error");
    }
  }

  async function activateFirebaseUser(profile, firebaseUser, showWelcome = true) {
    const safeProfile = {
      id: profile.id || firebaseUser.uid,
      name: profile.name || firebaseUser.displayName || "CommUnity User",
      email: profile.email || firebaseUser.email || "",
      role: profile.role || "citizen",
      detail: profile.detail || "",
      field: profile.field || null,
      authUid: firebaseUser.uid
    };
    const existingIndex = state.users.findIndex((user) => user.id === safeProfile.id);
    if (existingIndex >= 0) state.users[existingIndex] = safeProfile;
    else state.users.push(safeProfile);

    await window.FirebaseCloud.connect(firebaseUser.uid, safeProfile);
    activeFirebaseUid = firebaseUser.uid;
    state.currentUserId = safeProfile.id;
    window.communityState = state;
    StorageService.save(state);
    renderLanding();
    if (showWelcome) {
      addNotification(`Session started by ${safeProfile.name} (${ROLE_META[safeProfile.role].label}).`, "admin");
      showToast(`Signed in as ${safeProfile.name} (${ROLE_META[safeProfile.role].label})`, "success");
    }
    enterApp();
  }

  function firebaseErrorMessage(error) {
    const messages = {
      "auth/invalid-email": "Please enter a valid email address.",
      "auth/user-disabled": "This account has been disabled.",
      "auth/user-not-found": "No account was found for this email.",
      "auth/wrong-password": "Incorrect password.",
      "auth/invalid-credential": "Incorrect email or password.",
      "auth/email-already-in-use": "An account with this email already exists. Please sign in.",
      "auth/weak-password": "Choose a password with at least 6 characters.",
      "auth/too-many-requests": "Too many attempts. Please try again later."
    };
    return messages[error && error.code] || (error && error.message) || "Authentication failed. Please try again.";
  }

  function populateSelectOptions() {
    const feedCat = document.getElementById("feed-category");
    const reportCat = document.getElementById("report-category");
    const feedStatus = document.getElementById("feed-status");

    CATEGORIES.forEach((cat) => {
      feedCat.insertAdjacentHTML("beforeend", `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`);
      reportCat.insertAdjacentHTML("beforeend", `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`);
    });

    STATUSES.forEach((st) => {
      feedStatus.insertAdjacentHTML("beforeend", `<option value="${escapeHtml(st)}">${escapeHtml(st)}</option>`);
    });
  }

  // ==================== LANDING & AUTH ====================
  function renderLanding() {
    const resolvedCount = state.problems.filter(
      (p) => p.status === "Resolved" || p.status === "Resolution Verified"
    ).length;

    document.getElementById("hero-metrics").innerHTML = `
      <div class="metric-box"><strong>${state.problems.length}</strong><span>Active Civic Reports</span></div>
      <div class="metric-box"><strong>${state.initiatives.length}</strong><span>Collaborative Projects</span></div>
      <div class="metric-box"><strong>${resolvedCount}</strong><span>Resolved / Verified</span></div>
    `;

    const demoRoles = ["citizen", "student", "university", "industry", "government", "admin"];
    const demoGrid = document.getElementById("landing-demo-cards");
    const modalDemoList = document.getElementById("modal-demo-accounts");

    demoGrid.innerHTML = "";
    modalDemoList.innerHTML = "";

    demoRoles.forEach((roleKey) => {
      const meta = ROLE_META[roleKey];
      const user = state.users.find((u) => u.role === roleKey);
      if (!user) return;

      demoGrid.insertAdjacentHTML(
        "beforeend",
        `
        <div class="demo-role-card">
          <div>
            <span class="badge ${meta.badgeClass}">${svgIcon(meta.iconKey, 13)} ${meta.label}</span>
            <h4>${escapeHtml(user.name)}</h4>
            <p>${escapeHtml(meta.tagline)}</p>
          </div>
          <button type="button" class="btn btn-outline btn-sm btn-full demo-login-trigger" data-user-id="${user.id}">
            Enter as ${meta.label}
          </button>
        </div>
      `
      );

      modalDemoList.insertAdjacentHTML(
        "beforeend",
        `
        <button type="button" class="quick-demo-btn demo-login-trigger" data-user-id="${user.id}">
          <div>
            <strong>${svgIcon(meta.iconKey, 15)} ${escapeHtml(user.name)}</strong>
            <div class="muted-text" style="font-size:0.77rem">${escapeHtml(user.email)}</div>
          </div>
          <span class="badge ${meta.badgeClass}">${meta.label}</span>
        </button>
      `
      );
    });
  }

  function showLanding() {
    document.getElementById("landing-view").classList.remove("hidden");
    document.getElementById("app-shell").classList.add("hidden");
    renderLanding();
  }

  function enterApp() {
    const user = getCurrentUser();
    if (!user) return showLanding();

    document.getElementById("landing-view").classList.add("hidden");
    document.getElementById("app-shell").classList.remove("hidden");
    closeAuthModal();
    renderRoleNavigation();
    updateSidebarUser();
    updateNotificationBadge();
    switchView("dashboard");
  }

  function renderRoleNavigation() {
    const user = getCurrentUser();
    if (!user) return;
    const items = ROLE_NAV_ITEMS[user.role] || ROLE_NAV_ITEMS.citizen;
    const sidebarNav = document.getElementById("sidebar-nav");

    sidebarNav.innerHTML = items
      .map(
        (item) => `
      <button type="button" class="nav-item ${item.view === activeView ? "active" : ""}" data-view="${item.view}">
        <span class="nav-icon">${svgIcon(item.icon, 18)}</span>
        <span>${escapeHtml(item.label)}</span>
        ${item.view === "notifications" ? `<span class="nav-badge hidden" id="notif-badge">0</span>` : ""}
      </button>
    `
      )
      .join("");

    // Mobile bottom nav: pick top 5 views for this role
    const mobileNav = document.getElementById("mobile-bottom-nav");
    const mobileItems = items.slice(0, 5);
    mobileNav.innerHTML = mobileItems
      .map(
        (item) => `
      <button type="button" class="bottom-nav-item ${item.view === activeView ? "active" : ""}" data-view="${item.view}">
        ${svgIcon(item.icon, 18)}<small>${escapeHtml(item.label.split(" ")[0])}</small>
      </button>
    `
      )
      .join("");

    // Show/hide topbar "+ Report Issue" depending on whether role has report access
    const canReport = items.some((i) => i.view === "report") || user.role === "admin";
    document.getElementById("btn-topbar-report").classList.toggle("hidden", !canReport);
  }

  async function loginAsUser(userId) {
    const user = state.users.find((u) => u.id === userId);
    if (!user) return;
    authActionInProgress = true;
    try {
      const auth = window.FirebaseCloud.getAuth();
      let credential;
      try {
        credential = await auth.signInWithEmailAndPassword(user.email, "demo123");
      } catch (error) {
        if (!["auth/user-not-found", "auth/invalid-credential"].includes(error.code)) throw error;
        // First use on a new Firebase project: create this built-in demo account.
        try {
          credential = await auth.createUserWithEmailAndPassword(user.email, "demo123");
        } catch (createError) {
          if (createError.code === "auth/email-already-in-use") throw error;
          throw createError;
        }
      }
      const profile = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        detail: user.detail || "",
        field: user.field || null,
        authUid: credential.user.uid
      };
      await activateFirebaseUser(profile, credential.user, true);
    } catch (error) {
      console.error("Demo login failed:", error);
      showToast(firebaseErrorMessage(error), "error");
    } finally {
      authActionInProgress = false;
    }
  }

  function openAuthModal(tab = "login") {
    document.getElementById("auth-modal").classList.remove("hidden");
    switchAuthTab(tab);
  }

  function closeAuthModal() {
    document.getElementById("auth-modal").classList.add("hidden");
  }

  function switchAuthTab(tab) {
    const isLogin = tab === "login";
    document.getElementById("tab-login").classList.toggle("active", isLogin);
    document.getElementById("tab-register").classList.toggle("active", !isLogin);
    document.getElementById("auth-panel-login").classList.toggle("hidden", !isLogin);
    document.getElementById("auth-panel-register").classList.toggle("hidden", isLogin);
    document.getElementById("auth-modal-title").textContent = isLogin
      ? "Sign In to CommUnity"
      : "Create a Demo Account";
  }

  // ==================== NAVIGATION ====================
  function switchView(viewName) {
    activeView = viewName;
    document.querySelectorAll(".app-view").forEach((el) => el.classList.add("hidden"));
    const target = document.getElementById(`view-${viewName}`);
    if (target) target.classList.remove("hidden");

    document.querySelectorAll(".nav-item, .bottom-nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === viewName);
    });

    closeMobileSidebar();
    updateTopbar(viewName);

    if (viewName === "dashboard") renderDashboard();
    else if (viewName === "feed") renderFeed();
    else if (viewName === "initiatives") renderInitiatives();
    else if (viewName === "petitions") renderPetitions();
    else if (viewName === "letters") renderLetters();
    else if (viewName === "funding") renderFunding();
    else if (viewName === "notifications") renderNotifications();
    else if (viewName === "recovery") renderRecovery();
    else if (viewName === "profile") renderProfile();
  }

  function updateTopbar(viewName) {
    const user = getCurrentUser();
    const isAdmin = user.role === "admin";
    const titles = {
      dashboard: [`${ROLE_META[user.role].label} Workspace`, user.detail],
      feed: ["Problem Discovery Feed", "Browse, search, support, and discuss civic issues"],
      report: ["Report a Problem", "Submit a structured civic issue with photo & location"],
      initiatives: ["Community Initiatives", "Collaborate across citizens, students, universities & industry"],
      petitions: ["Civic Petitions", "Click any petition card to expand full statement and sign"],
      letters: [isAdmin || user.role === "government" ? "Government E-Letter Inbox" : "Write to Government", "Compose and track formal civic correspondence"],
      funding: ["Community Funding (Simulated)", "Transparent civic micro-crowdfunding simulation"],
      notifications: [
        isAdmin ? "Website Activity & Audit Log" : "General Civic Notifications",
        isAdmin ? "All actions performed across the platform (Admin only)" : "Public civic milestones and status updates"
      ],
      recovery: ["Recovery Bin (Admin)", "Restore deleted problems, initiatives, petitions, and campaigns"],
      profile: ["Profile & Demo Controls", "Manage session, switch roles, or restore sample data"]
    };
    const [title, sub] = titles[viewName] || ["CommUnity", ""];
    document.getElementById("topbar-title").textContent = title;
    document.getElementById("topbar-subtitle").textContent = sub;
    document.getElementById("topbar-role-chip").innerHTML = `${svgIcon(ROLE_META[user.role].iconKey, 14)} ${ROLE_META[user.role].label}`;
  }

  function updateSidebarUser() {
    const user = getCurrentUser();
    const meta = ROLE_META[user.role];
    document.getElementById("sidebar-user-card").innerHTML = `
      <span class="badge ${meta.badgeClass}">${svgIcon(meta.iconKey, 13)} ${meta.label}</span>
      <div class="sidebar-user-name" style="margin-top:6px;">${escapeHtml(user.name)}</div>
      <div class="sidebar-user-meta">${escapeHtml(user.detail)}</div>
    `;
  }

  function updateNotificationBadge() {
    const user = getCurrentUser();
    const badge = document.getElementById("notif-badge");
    if (!badge || !user) return;
    const unread = getVisibleNotifications().filter((n) => isNotificationUnread(n, user.id)).length;
    badge.textContent = unread;
    badge.classList.toggle("hidden", unread === 0);
  }

  function openMobileSidebar() {
    document.getElementById("sidebar").classList.add("open");
    document.getElementById("sidebar-backdrop").classList.remove("hidden");
  }

  function closeMobileSidebar() {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebar-backdrop").classList.add("hidden");
  }

  // ==================== ROLE DASHBOARDS ====================
  function renderDashboard() {
    const user = getCurrentUser();
    const container = document.getElementById("view-dashboard");

    if (user.role === "citizen") renderCitizenDashboard(container, user);
    else if (user.role === "student") renderStudentDashboard(container, user);
    else if (user.role === "university") renderUniversityDashboard(container, user);
    else if (user.role === "industry") renderIndustryDashboard(container, user);
    else if (user.role === "government") renderGovernmentDashboard(container, user);
    else if (user.role === "admin") renderAdminDashboard(container, user);
  }

  function renderCitizenDashboard(container, user) {
    const myReports = state.problems.filter((p) => p.reporterId === user.id);
    const mySupported = state.problems.filter((p) => p.supporters.includes(user.id));
    const resolvedCount = state.problems.filter((p) => p.status === "Resolved" || p.status === "Resolution Verified").length;

    container.innerHTML = `
      <div class="dashboard-banner">
        <div>
          <h2>Welcome, ${escapeHtml(user.name)}</h2>
          <p>Spot a civic issue in ${escapeHtml(user.detail)}? Report it with a photo and GPS coordinates, or support neighbors' priorities.</p>
        </div>
        <button type="button" class="btn btn-primary" data-nav="report">+ Report Local Problem</button>
      </div>

      <div class="stats-grid">
        <div class="stat-card"><div class="stat-label">Your Reports</div><div class="stat-value">${myReports.length}</div><div class="stat-sub">Tracked in feed</div></div>
        <div class="stat-card"><div class="stat-label">Issues Supported</div><div class="stat-value">${mySupported.length}</div><div class="stat-sub">Community votes</div></div>
        <div class="stat-card"><div class="stat-label">Active Petitions</div><div class="stat-value">${state.petitions.length}</div><div class="stat-sub">Open for signatures</div></div>
        <div class="stat-card"><div class="stat-label">Resolved Locally</div><div class="stat-value">${resolvedCount}</div><div class="stat-sub">Across all wards</div></div>
      </div>

      <div class="dashboard-two-col">
        <div>
          <div class="section-title-row">
            <h3>Recent Local Problems</h3>
            <button type="button" class="btn btn-ghost btn-sm" data-nav="feed">View All →</button>
          </div>
          <div class="list-stack">
            ${state.problems.slice(0, 4).map(renderCompactProblemRow).join("")}
          </div>
        </div>

        <div>
          <div class="section-title-row">
            <h3>Petitions Needing Signatures</h3>
            <button type="button" class="btn btn-ghost btn-sm" data-nav="petitions">All Petitions →</button>
          </div>
          <div class="list-stack">
            ${state.petitions.map((pet) => {
              const signed = pet.signatures.includes(user.id);
              const pct = Math.min(100, Math.round((pet.signatures.length / pet.goal) * 100));
              return `
                <div class="card petition-card open-petition-card" data-pet-id="${pet.id}">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                    <span class="badge badge-indigo">${escapeHtml(pet.targetAuthority)}</span>
                    <span class="expand-cue">Expand →</span>
                  </div>
                  <h4 style="font-size:0.96rem;margin-bottom:6px;">${escapeHtml(pet.title)}</h4>
                  <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
                    <span class="muted-text" style="font-size:0.8rem;">${pet.signatures.length} / ${pet.goal} signatures</span>
                    <button type="button" class="btn ${signed ? "btn-outline" : "btn-primary"} btn-xs sign-petition-btn" data-pet-id="${pet.id}" ${signed ? "disabled" : ""}>
                      ${signed ? "Signed" : "Sign Petition"}
                    </button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;
  }

  function renderStudentDashboard(container, user) {
    const field = user.field || "Civil Engineering";
    const matchedCats = STUDENT_FIELD_MAP[field] || CATEGORIES.slice(0, 3);
    const recommended = state.problems.filter((p) => matchedCats.includes(p.category));
    const joinedInitiatives = state.initiatives.filter((i) => i.volunteers.includes(user.id));

    container.innerHTML = `
      <div class="dashboard-banner">
        <div>
          <h2>Student Impact Hub — ${escapeHtml(field)}</h2>
          <p>Problems below are matched to your academic discipline (${matchedCats.join(", ")}) using category matching.</p>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <select id="student-field-select" class="input" style="min-width:210px;" aria-label="Select Academic Field">
            ${Object.keys(STUDENT_FIELD_MAP).map((f) => `<option value="${f}" ${f === field ? "selected" : ""}>${f}</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card"><div class="stat-label">Field-Matched Issues</div><div class="stat-value">${recommended.length}</div><div class="stat-sub">Relevant to ${escapeHtml(field)}</div></div>
        <div class="stat-card"><div class="stat-label">Ongoing Contributions</div><div class="stat-value">${joinedInitiatives.length}</div><div class="stat-sub">Joined initiatives</div></div>
        <div class="stat-card"><div class="stat-label">Open Collaboration</div><div class="stat-value">${state.problems.filter((p) => p.status === "Open for Collaboration").length}</div><div class="stat-sub">Ready for proposals</div></div>
        <div class="stat-card"><div class="stat-label">Total Initiatives</div><div class="stat-value">${state.initiatives.length}</div><div class="stat-sub">Campus &amp; civic</div></div>
      </div>

      <div class="dashboard-two-col">
        <div>
          <div class="section-title-row">
            <h3>Recommended for ${escapeHtml(field)}</h3>
            <button type="button" class="btn btn-ghost btn-sm" data-nav="feed">Browse All →</button>
          </div>
          <div class="list-stack">
            ${recommended.slice(0, 4).map(renderCompactProblemRow).join("")}
          </div>
        </div>

        <div>
          <div class="section-title-row">
            <h3>Your Ongoing Contributions</h3>
            <button type="button" class="btn btn-ghost btn-sm" data-nav="initiatives">All Projects →</button>
          </div>
          <div class="list-stack">
            ${state.initiatives.map((init) => {
              const joined = init.volunteers.includes(user.id);
              return `
                <div class="card">
                  <span class="badge badge-indigo">${escapeHtml(init.category)}</span>
                  <h4 style="font-size:0.96rem;margin:8px 0 4px;">${escapeHtml(init.title)}</h4>
                  <p class="muted-text" style="font-size:0.82rem;margin-bottom:10px;">${init.volunteers.length} volunteers • ${escapeHtml(init.leadOrg)}</p>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" class="btn ${joined ? "btn-outline" : "btn-primary"} btn-sm toggle-volunteer-btn" data-init-id="${init.id}">
                      ${joined ? "✓ Volunteering" : "Join & Volunteer"}
                    </button>
                    <button type="button" class="btn btn-ghost btn-sm propose-sol-btn" data-init-id="${init.id}">Propose Solution</button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;

    const fieldSelect = document.getElementById("student-field-select");
    if (fieldSelect) {
      fieldSelect.addEventListener("change", (e) => {
        user.field = e.target.value;
        user.detail = `${e.target.value} • Metro Tech University`;
        saveState();
        updateSidebarUser();
        renderDashboard();
        showToast(`Updated academic field to ${e.target.value}`, "info");
      });
    }
  }

  function renderUniversityDashboard(container, user) {
    const totalVolunteers = state.initiatives.reduce((acc, i) => acc + i.volunteers.length, 0);

    container.innerHTML = `
      <div class="dashboard-banner">
        <div>
          <h2>${escapeHtml(user.name)} — Institutional Civic Hub</h2>
          <p>Coordinate department-led initiatives, mobilize student volunteers, and align academic projects with urgent ward problems.</p>
        </div>
        <button type="button" class="btn btn-primary" id="btn-create-uni-init">+ Launch University Initiative</button>
      </div>

      <div class="stats-grid">
        <div class="stat-card"><div class="stat-label">Active Initiatives</div><div class="stat-value">${state.initiatives.length}</div><div class="stat-sub">Across departments</div></div>
        <div class="stat-card"><div class="stat-label">Participating Students</div><div class="stat-value">${totalVolunteers}</div><div class="stat-sub">Active volunteers</div></div>
        <div class="stat-card"><div class="stat-label">Open Civic Challenges</div><div class="stat-value">${state.problems.filter((p) => p.status === "Open for Collaboration").length}</div><div class="stat-sub">Ideal for capstones</div></div>
        <div class="stat-card"><div class="stat-label">Campaigns Supported</div><div class="stat-value">${state.fundingCampaigns.length}</div><div class="stat-sub">Simulated micro-grants</div></div>
      </div>

      <div class="dashboard-two-col">
        <div>
          <div class="section-title-row">
            <h3>Ongoing Student &amp; Campus Initiatives</h3>
            <button type="button" class="btn btn-ghost btn-sm" data-nav="initiatives">Manage →</button>
          </div>
          <div class="list-stack">
            ${state.initiatives.map((init) => `
              <div class="card">
                <div class="card-header-inline" style="margin-bottom:8px;">
                  <span class="badge badge-amber">${escapeHtml(init.status)}</span>
                  <span class="muted-text" style="font-size:0.8rem;">${init.volunteers.length} participants</span>
                </div>
                <h4 style="font-size:0.98rem;margin-bottom:4px;">${escapeHtml(init.title)}</h4>
                <p class="muted-text" style="font-size:0.83rem;">${escapeHtml(init.description)}</p>
              </div>
            `).join("")}
          </div>
        </div>

        <div>
          <div class="section-title-row">
            <h3>Department-Relevant Civic Problems</h3>
            <button type="button" class="btn btn-ghost btn-sm" data-nav="feed">Explore Feed →</button>
          </div>
          <div class="list-stack">
            ${state.problems.filter((p) => p.status !== "Resolution Verified").slice(0, 4).map(renderCompactProblemRow).join("")}
          </div>
        </div>
      </div>
    `;
  }

  function renderIndustryDashboard(container, user) {
    const industryProblems = state.problems.filter((p) => p.needsIndustry && p.status !== "Resolution Verified");
    const supportedCount = state.initiatives.filter((i) => i.industryPledges.length > 0).length;

    container.innerHTML = `
      <div class="dashboard-banner">
        <div>
          <h2>${escapeHtml(user.name)} — Technical &amp; CSR Partner</h2>
          <p>Identify infrastructure, energy, and environmental problems where your machinery, engineering expertise, or CSR funding creates immediate impact.</p>
        </div>
        <button type="button" class="btn btn-primary" data-nav="initiatives">View Collaborations</button>
      </div>

      <div class="stats-grid">
        <div class="stat-card"><div class="stat-label">Needs Industrial Aid</div><div class="stat-value">${industryProblems.length}</div><div class="stat-sub">High-impact problems</div></div>
        <div class="stat-card"><div class="stat-label">Supported Initiatives</div><div class="stat-value">${supportedCount}</div><div class="stat-sub">Active CSR pledges</div></div>
        <div class="stat-card"><div class="stat-label">Funding Campaigns</div><div class="stat-value">${state.fundingCampaigns.length}</div><div class="stat-sub">Simulated matching</div></div>
        <div class="stat-card"><div class="stat-label">Verified Outcomes</div><div class="stat-value">${state.problems.filter((p) => p.status === "Resolution Verified").length}</div><div class="stat-sub">Community confirmed</div></div>
      </div>

      <div class="dashboard-two-col">
        <div>
          <div class="section-title-row">
            <h3>Problems Requiring Technical / Machinery Support</h3>
          </div>
          <div class="list-stack">
            ${industryProblems.slice(0, 4).map(renderCompactProblemRow).join("")}
          </div>
        </div>

        <div>
          <div class="section-title-row">
            <h3>Initiatives Seeking Industry Backing</h3>
          </div>
          <div class="list-stack">
            ${state.initiatives.map((init) => `
              <div class="card">
                <h4 style="font-size:0.96rem;margin-bottom:4px;">${escapeHtml(init.title)}</h4>
                <p class="muted-text" style="font-size:0.82rem;margin-bottom:8px;">Lead: ${escapeHtml(init.leadOrg)}</p>
                <p style="font-size:0.82rem;margin-bottom:10px;">
                  <strong>Current Pledges:</strong> ${init.industryPledges.length ? escapeHtml(init.industryPledges.join("; ")) : "None yet"}
                </p>
                <button type="button" class="btn btn-primary btn-sm industry-pledge-btn" data-init-id="${init.id}">
                  Pledge Expertise / Resources
                </button>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;
  }

  function renderGovernmentDashboard(container, user) {
    const awaitingAck = state.problems.filter((p) => !p.acknowledgedByGov);
    const underVerification = state.problems.filter((p) => p.acknowledgedByGov && p.status === "Under Verification");
    const ongoing = state.problems.filter((p) => p.status !== "Resolved" && p.status !== "Resolution Verified");
    const resolved = state.problems.filter((p) => p.status === "Resolved" || p.status === "Resolution Verified");

    container.innerHTML = `
      <div class="dashboard-banner">
        <div>
          <h2>${escapeHtml(user.name)} — Municipal Command</h2>
          <p>Acknowledge citizen reports, reverse premature verifications if needed, and publish transparent resolution status updates.</p>
        </div>
        <button type="button" class="btn btn-primary" data-nav="feed">Full Ward Feed</button>
      </div>

      <div class="stats-grid">
        <div class="stat-card"><div class="stat-label">Awaiting Acknowledgement</div><div class="stat-value">${awaitingAck.length}</div><div class="stat-sub">Action required</div></div>
        <div class="stat-card"><div class="stat-label">Under Verification</div><div class="stat-value">${underVerification.length}</div><div class="stat-sub">Reversible stage</div></div>
        <div class="stat-card"><div class="stat-label">Ongoing Complaints</div><div class="stat-value">${ongoing.length}</div><div class="stat-sub">Active in ward</div></div>
        <div class="stat-card"><div class="stat-label">Resolved / Verified</div><div class="stat-value">${resolved.length}</div><div class="stat-sub">Closed cases</div></div>
      </div>

      <div class="dashboard-two-col">
        <div>
          <div class="section-title-row">
            <h3>Awaiting Municipal Acknowledgement</h3>
          </div>
          <div class="list-stack">
            ${
              awaitingAck.length === 0
                ? `<div class="card muted-text">All reported problems have been acknowledged.</div>`
                : awaitingAck
                    .map(
                      (p) => `
                  <div class="card">
                    <div class="card-header-inline" style="margin-bottom:8px;">
                      <span class="badge badge-slate">${escapeHtml(p.category)}</span>
                      <span class="status-pill ${statusClass(p.status)}">${escapeHtml(p.status)}</span>
                    </div>
                    <h4 style="font-size:1.02rem;margin-bottom:6px;">${escapeHtml(p.title)}</h4>
                    <p class="muted-text" style="font-size:0.84rem;margin-bottom:12px;">${svgIcon("pin", 13)} ${escapeHtml(p.location)}</p>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">
                      <button type="button" class="btn btn-primary btn-sm gov-ack-btn" data-problem-id="${p.id}">${svgIcon("check", 14)} Acknowledge Report</button>
                      <button type="button" class="btn btn-outline btn-sm open-problem-btn" data-problem-id="${p.id}">Inspect &amp; Update</button>
                    </div>
                  </div>
                `
                    )
                    .join("")
            }
          </div>

          <div class="section-title-row" style="margin-top:26px;">
            <h3>Under Verification (Reversible)</h3>
          </div>
          <div class="list-stack">
            ${
              underVerification.length === 0
                ? `<div class="card muted-text">No reports currently in the Under Verification stage.</div>`
                : underVerification
                    .map(
                      (p) => `
                  <div class="card">
                    <div class="card-header-inline" style="margin-bottom:8px;">
                      <span class="badge badge-amber">Under Verification</span>
                      <button type="button" class="btn btn-ghost btn-xs gov-undo-ack-btn" data-problem-id="${p.id}">${svgIcon("undo", 13)} Undo Verification</button>
                    </div>
                    <h4 style="font-size:1rem;margin-bottom:6px;">${escapeHtml(p.title)}</h4>
                    <p class="muted-text" style="font-size:0.83rem;margin-bottom:10px;">${svgIcon("pin", 13)} ${escapeHtml(p.location)}</p>
                    <button type="button" class="btn btn-outline btn-sm open-problem-btn" data-problem-id="${p.id}">Inspect &amp; Advance</button>
                  </div>
                `
                    )
                    .join("")
            }
          </div>
        </div>

        <div>
          <div class="section-title-row">
            <h3>Quick Status Control</h3>
          </div>
          <div class="list-stack">
            ${ongoing.slice(0, 6).map((p) => `
              <div class="card">
                <h4 style="font-size:0.96rem;margin-bottom:8px;">${escapeHtml(p.title)}</h4>
                <div style="display:flex;gap:8px;align-items:center;">
                  <select class="input gov-status-select" data-problem-id="${p.id}" aria-label="Update status for ${escapeHtml(p.title)}">
                    ${STATUSES.map((s) => `<option value="${s}" ${s === p.status ? "selected" : ""}>${s}</option>`).join("")}
                  </select>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;
  }

  function renderAdminDashboard(container, user) {
    const totalComments = state.problems.reduce((acc, p) => acc + p.comments.length, 0);
    const activeWords = (state.blockedWords || DEFAULT_BLOCKED_WORDS).length;

    container.innerHTML = `
      <div class="dashboard-banner">
        <div>
          <h2>${escapeHtml(user.name)} — Moderation &amp; Content Control</h2>
          <p>Add new platform items, delete inappropriate or outdated problems, comments, initiatives, petitions, and manage the profanity filter.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" data-nav="report">+ Add Problem</button>
          <button type="button" class="btn btn-outline btn-sm" id="btn-admin-add-init">+ Add Initiative</button>
          <button type="button" class="btn btn-outline btn-sm" id="btn-admin-add-pet">+ Add Petition</button>
          <button type="button" class="btn btn-outline btn-sm" id="btn-admin-add-fund">+ Add Campaign</button>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card"><div class="stat-label">Total Problems</div><div class="stat-value">${state.problems.length}</div><div class="stat-sub">Manage or delete</div></div>
        <div class="stat-card"><div class="stat-label">Total Comments</div><div class="stat-value">${totalComments}</div><div class="stat-sub">Across discussions</div></div>
        <div class="stat-card"><div class="stat-label">Initiatives &amp; Petitions</div><div class="stat-value">${state.initiatives.length + state.petitions.length}</div><div class="stat-sub">${state.fundingCampaigns.length} funding campaigns</div></div>
        <div class="stat-card"><div class="stat-label">Recoverable Items</div><div class="stat-value">${getTrashCount()}</div><div class="stat-sub"><button type="button" class="btn btn-ghost btn-xs" data-nav="recovery" style="padding:0;min-height:auto;">Open Recovery Bin →</button></div></div>
      </div>

      <div class="dashboard-two-col">
        <div>
          <div class="section-title-row">
            <h3>Manage Problems (${state.problems.length})</h3>
          </div>
          <div class="list-stack">
            ${state.problems
              .map(
                (p) => `
              <div class="list-item-row">
                <div style="min-width:0;">
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
                    <span class="status-pill ${statusClass(p.status)}">${escapeHtml(p.status)}</span>
                    <span class="muted-text" style="font-size:0.76rem;">By ${escapeHtml(p.reporterName)}</span>
                  </div>
                  <h4 style="font-size:0.92rem;cursor:pointer;" class="open-problem-btn" data-problem-id="${p.id}">${escapeHtml(p.title)}</h4>
                </div>
                <div style="display:flex;gap:6px;flex-shrink:0;">
                  <button type="button" class="btn btn-outline btn-xs open-problem-btn" data-problem-id="${p.id}">View</button>
                  <button type="button" class="btn btn-danger btn-xs delete-problem-btn" data-problem-id="${p.id}">Delete</button>
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>

        <div class="list-stack" style="gap:18px;">
          <div class="card">
            <h3 style="font-size:1rem;margin-bottom:8px;">Content Moderation Filter</h3>
            <p class="muted-text" style="font-size:0.82rem;margin-bottom:12px;">
              Blocks offensive words and obfuscated variants (e.g., <code>f*ck</code>, <code>sh!t</code>) across reports, comments, petitions, and proposals.
            </p>
            <form id="admin-add-word-form" style="display:flex;gap:8px;margin-bottom:10px;">
              <input type="text" id="admin-new-word" class="input" placeholder="Add blocked word..." required style="min-height:36px;" />
              <button type="submit" class="btn btn-primary btn-sm">Add</button>
            </form>
            <div style="font-size:0.78rem;color:var(--text-muted);">
              Active blocked terms: <strong>${activeWords}</strong>
            </div>
          </div>

          <div class="card">
            <h3 style="font-size:1rem;margin-bottom:10px;">Initiatives, Petitions &amp; Campaigns</h3>
            <div class="list-stack">
              ${state.initiatives
                .map(
                  (i) => `
                <div class="list-item-row" style="padding:10px;">
                  <span style="font-size:0.84rem;font-weight:600;">${svgIcon("initiatives", 14)} ${escapeHtml(i.title)}</span>
                  <button type="button" class="btn btn-danger btn-xs delete-init-btn" data-init-id="${i.id}">Delete</button>
                </div>
              `
                )
                .join("")}
              ${state.petitions
                .map(
                  (pet) => `
                <div class="list-item-row" style="padding:10px;">
                  <span style="font-size:0.84rem;font-weight:600;">${svgIcon("petitions", 14)} ${escapeHtml(pet.title)}</span>
                  <button type="button" class="btn btn-danger btn-xs delete-pet-btn" data-pet-id="${pet.id}">Delete</button>
                </div>
              `
                )
                .join("")}
              ${state.fundingCampaigns
                .map(
                  (c) => `
                <div class="list-item-row" style="padding:10px;">
                  <span style="font-size:0.84rem;font-weight:600;">${svgIcon("funding", 14)} ${escapeHtml(c.title)}</span>
                  <button type="button" class="btn btn-danger btn-xs delete-fund-btn" data-camp-id="${c.id}">Delete</button>
                </div>
              `
                )
                .join("")}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderCompactProblemRow(p) {
    const user = getCurrentUser();
    const canDelete = user && (p.reporterId === user.id || user.role === "admin");
    return `
      <div class="list-item-row">
        <div style="min-width:0;">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
            <span class="status-pill ${statusClass(p.status)}">${escapeHtml(p.status)}</span>
            <span class="muted-text" style="font-size:0.76rem;">${escapeHtml(p.category)}</span>
          </div>
          <h4 style="font-size:0.98rem;cursor:pointer;margin-bottom:4px;" class="open-problem-btn" data-problem-id="${p.id}">${escapeHtml(p.title)}</h4>
          <div class="muted-text" style="font-size:0.82rem;">${svgIcon("pin", 13)} ${escapeHtml(p.location)} • ${svgIcon("thumbsUp", 13)} ${p.supporters.length} • ${svgIcon("comment", 13)} ${p.comments.length}</div>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0;">
          <button type="button" class="btn btn-outline btn-xs open-problem-btn" data-problem-id="${p.id}">View</button>
          ${canDelete ? `<button type="button" class="btn btn-danger btn-xs delete-problem-btn" data-problem-id="${p.id}">Delete</button>` : ""}
        </div>
      </div>
    `;
  }

  // ==================== PROBLEM FEED ====================
  function renderFeed() {
    const user = getCurrentUser();
    const query = document.getElementById("feed-search").value.trim().toLowerCase();
    const cat = document.getElementById("feed-category").value;
    const status = document.getElementById("feed-status").value;
    const sort = document.getElementById("feed-sort").value;

    let filtered = state.problems.filter((p) => {
      const matchesQuery =
        !query ||
        p.title.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query) ||
        p.location.toLowerCase().includes(query);
      const matchesCat = cat === "All" || p.category === cat;
      const matchesStatus = status === "All" || p.status === status;
      return matchesQuery && matchesCat && matchesStatus;
    });

    if (sort === "supporters") {
      filtered.sort((a, b) => b.supporters.length - a.supporters.length);
    } else if (sort === "comments") {
      filtered.sort((a, b) => b.comments.length - a.comments.length);
    } else {
      filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    document.getElementById("feed-results-meta").textContent = `Showing ${filtered.length} of ${state.problems.length} reported civic problems`;

    const grid = document.getElementById("feed-grid");
    if (filtered.length === 0) {
      grid.innerHTML = `<div class="card" style="grid-column:1/-1;text-align:center;padding:36px;">No problems match your current filters. Try clearing search or category filters.</div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((p) => {
        const isSupported = p.supporters.includes(user.id);
        return `
          <article class="problem-card">
            <div class="problem-thumb open-problem-btn" data-problem-id="${p.id}">
              <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" />
              <span class="status-pill ${statusClass(p.status)} problem-thumb-badge">${escapeHtml(p.status)}</span>
            </div>
            <div class="problem-body">
              <div class="problem-meta-top">
                <span class="badge badge-slate">${escapeHtml(p.category)}</span>
                <span>${formatDate(p.createdAt)}</span>
              </div>
              <h3 class="problem-title open-problem-btn" data-problem-id="${p.id}">${escapeHtml(p.title)}</h3>
              <p class="problem-desc">${escapeHtml(p.description)}</p>
              <div class="problem-location">${svgIcon("pin", 13)} ${escapeHtml(p.location)} • By ${escapeHtml(p.reporterType)}</div>
              <div class="problem-footer">
                <div class="problem-actions-inline">
                  <button type="button" class="btn btn-xs btn-support ${isSupported ? "supported" : ""} toggle-support-btn" data-problem-id="${p.id}">
                    ${svgIcon("thumbsUp", 13)} ${p.supporters.length}
                  </button>
                  <button type="button" class="btn btn-xs btn-ghost open-problem-btn" data-problem-id="${p.id}">
                    ${svgIcon("comment", 13)} ${p.comments.length}
                  </button>
                </div>
                <div style="display:flex;gap:6px;align-items:center;">
                  ${p.reporterId === user.id || user.role === "admin" ? `<button type="button" class="btn btn-xs btn-danger delete-problem-btn" data-problem-id="${p.id}">Delete</button>` : ""}
                  <button type="button" class="btn btn-xs btn-outline open-problem-btn" data-problem-id="${p.id}">Details</button>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  // ==================== PROBLEM DETAIL MODAL ====================
  function openProblemModal(problemId) {
    currentProblemId = problemId;
    const p = state.problems.find((item) => item.id === problemId);
    const user = getCurrentUser();
    if (!p || !user) return;

    document.getElementById("pm-category").textContent = p.category;
    document.getElementById("pm-title").textContent = p.title;

    const currentIdx = STATUSES.indexOf(p.status);
    const isSupported = p.supporters.includes(user.id);
    const canGovUpdate = user.role === "government";
    const canVerify = user.role === "citizen" && p.status === "Resolved";
    const canCollabAdvance = (user.role === "university" || user.role === "industry") && (p.status === "Under Verification" || p.status === "Open for Collaboration");

    let roleControlHtml = "";
    if (canGovUpdate) {
      roleControlHtml = `
        <div class="card" style="background:var(--surface-muted);margin:14px 0;">
          <label style="font-size:0.84rem;font-weight:700;display:block;margin-bottom:8px;">Municipal Status Control</label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <select id="pm-status-select" class="input" style="max-width:260px;">
              ${STATUSES.map((s) => `<option value="${s}" ${s === p.status ? "selected" : ""}>${s}</option>`).join("")}
            </select>
            <button type="button" class="btn btn-primary btn-sm" id="pm-save-status">Update Status</button>
            ${
              p.status === "Under Verification"
                ? `<button type="button" class="btn btn-outline btn-sm" id="pm-undo-ack-btn">${svgIcon("undo", 14)} Undo Verification</button>`
                : ""
            }
          </div>
        </div>
      `;
    } else if (canVerify) {
      roleControlHtml = `
        <div class="card" style="background:var(--emerald-soft);margin:14px 0;">
          <p style="font-size:0.88rem;margin-bottom:8px;"><strong>Marked Resolved by Municipality:</strong> Confirm if this issue is fixed on the ground.</p>
          <button type="button" class="btn btn-primary btn-sm" id="pm-verify-btn">${svgIcon("check", 14)} Verify Resolution</button>
        </div>
      `;
    } else if (canCollabAdvance) {
      roleControlHtml = `
        <div class="card" style="background:var(--sky-soft);margin:14px 0;">
          <p style="font-size:0.88rem;margin-bottom:8px;"><strong>Partner Collaboration:</strong> Move this issue to <em>In Progress</em> as your organization joins execution.</p>
          <button type="button" class="btn btn-primary btn-sm" id="pm-collab-btn">Start Collaboration (In Progress)</button>
        </div>
      `;
    }

    const hasCoordinates = p.lat !== undefined && p.lat !== null && p.lat !== "" && p.lng !== undefined && p.lng !== null && p.lng !== "";
    const geoLabel = hasCoordinates
      ? `${p.lat}, ${p.lng} (${p.geoMode === "live" ? "Device GPS — not independently verified" : p.geoMode === "demo" ? "Demo coordinates" : "Coordinates"})${p.geoAccuracyM ? ` • accuracy ±${Math.round(Number(p.geoAccuracyM))} m` : ""}`
      : "Coordinates not provided";
    const mapLink = hasCoordinates
      ? `<a class="geo-map-link" href="${googleMapsUrl(p.lat, p.lng)}" target="_blank" rel="noopener noreferrer">View in Google Maps ↗</a>`
      : "";

    document.getElementById("problem-modal-body").innerHTML = `
      <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" class="pm-hero-img" />
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:12px;">
        <div>
          <span class="status-pill ${statusClass(p.status)}">${escapeHtml(p.status)}</span>
          <span class="muted-text" style="margin-left:8px;font-size:0.82rem;">Reported by ${escapeHtml(p.reporterName)} (${escapeHtml(p.reporterType)}) on ${formatDate(p.createdAt)}</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-support ${isSupported ? "supported" : ""}" id="pm-support-btn">
            ${svgIcon("thumbsUp", 14)} ${isSupported ? "Supported" : "Support"} (${p.supporters.length})
          </button>
          <button type="button" class="btn btn-sm btn-outline" id="pm-create-petition-btn">${svgIcon("petitions", 14)} Start Petition</button>
          ${p.reporterId === user.id || user.role === "admin" ? `<button type="button" class="btn btn-sm btn-danger" id="pm-delete-btn">${svgIcon("trash", 14)} Delete Problem</button>` : ""}
        </div>
      </div>

      <p style="margin-bottom:12px;">${escapeHtml(p.description)}</p>
      <div class="muted-text" style="font-size:0.84rem;display:flex;flex-direction:column;gap:4px;">
        <div>${svgIcon("pin", 14)} <strong>Location:</strong> ${escapeHtml(p.location)}</div>
        <div>${svgIcon("pin", 14)} <strong>Coordinates:</strong> ${escapeHtml(geoLabel)}</div>
        ${mapLink ? `<div>${mapLink}</div>` : ""}
      </div>

      <div class="lifecycle-stepper">
        ${STATUSES.map((st, idx) => {
          const cls = idx < currentIdx ? "done" : idx === currentIdx ? "current" : "";
          return `<div class="lc-node ${cls}">${idx + 1}. ${escapeHtml(st)}</div>`;
        }).join("")}
      </div>

      ${roleControlHtml}

      <hr style="border:none;border-top:1px solid var(--border);margin:18px 0;" />
      <h3 style="font-size:1rem;">Discussion (${p.comments.length})</h3>
      <div class="comment-list">
        ${
          p.comments.length === 0
            ? `<p class="muted-text">No comments yet. Start the discussion below.</p>`
            : p.comments
                .map(
                  (c) => `
              <div class="comment-item">
                <div class="comment-head">
                  <strong>${escapeHtml(c.authorName)} <span class="badge badge-slate">${escapeHtml(ROLE_META[c.authorRole]?.label || c.authorRole)}</span></strong>
                  <div style="display:flex;gap:8px;align-items:center;">
                    <span class="muted-text">${formatDate(c.createdAt)}</span>
                    ${(user.role === "admin" || c.authorId === user.id || (!c.authorId && c.authorName === user.name)) ? `<button type="button" class="btn btn-danger btn-xs delete-comment-btn" data-problem-id="${p.id}" data-comment-id="${c.id}">Delete</button>` : ""}
                  </div>
                </div>
                <p style="font-size:0.88rem;">${escapeHtml(c.text)}</p>
              </div>
            `
                )
                .join("")
        }
      </div>

      <form id="pm-comment-form" class="stack-form">
        <div class="form-group">
          <label for="pm-comment-input">Add a Comment or Suggestion</label>
          <textarea id="pm-comment-input" class="input" rows="2" maxlength="300" placeholder="Share local context, technical advice, or updates..." required></textarea>
        </div>
        <button type="submit" class="btn btn-primary btn-sm" style="align-self:flex-end;">Post Comment</button>
      </form>
    `;

    document.getElementById("problem-modal").classList.remove("hidden");

    // Modal-specific listeners
    document.getElementById("pm-support-btn").onclick = () => {
      toggleSupport(p.id);
      openProblemModal(p.id);
    };

    document.getElementById("pm-create-petition-btn").onclick = () => {
      closeProblemModal();
      openCreatePetitionModal(p.id);
    };

    const pmDeleteBtn = document.getElementById("pm-delete-btn");
    if (pmDeleteBtn) {
      pmDeleteBtn.onclick = () => {
        deleteProblem(p.id);
      };
    }

    const saveStatusBtn = document.getElementById("pm-save-status");
    if (saveStatusBtn) {
      saveStatusBtn.onclick = () => {
        const nextStatus = document.getElementById("pm-status-select").value;
        updateProblemStatus(p.id, nextStatus);
        openProblemModal(p.id);
      };
    }

    const undoAckBtn = document.getElementById("pm-undo-ack-btn");
    if (undoAckBtn) {
      undoAckBtn.onclick = () => {
        revertVerification(p.id);
        openProblemModal(p.id);
      };
    }

    const verifyBtn = document.getElementById("pm-verify-btn");
    if (verifyBtn) {
      verifyBtn.onclick = () => {
        updateProblemStatus(p.id, "Resolution Verified");
        openProblemModal(p.id);
      };
    }

    const collabBtn = document.getElementById("pm-collab-btn");
    if (collabBtn) {
      collabBtn.onclick = () => {
        updateProblemStatus(p.id, "In Progress");
        openProblemModal(p.id);
      };
    }

    document.getElementById("pm-comment-form").onsubmit = (e) => {
      e.preventDefault();
      const input = document.getElementById("pm-comment-input");
      const text = input.value.trim();
      if (text.length < 3) {
        showToast("Comment must be at least 3 characters.", "error");
        return;
      }
      const bad = containsBlockedWords(text);
      if (bad) {
        showToast(`Comment rejected by moderation filter (contains "${bad}").`, "error");
        return;
      }
      const gib = detectGibberish(text, 2);
      if (gib) {
        showToast(gib, "error");
        return;
      }
      p.comments.push({
        id: "c-" + Date.now(),
        authorId: user.id,
        authorName: user.name,
        authorRole: user.role,
        text,
        createdAt: new Date().toISOString()
      });
      saveState();
      addNotification(`${user.name} commented on "${p.title}".`);
      showToast("Comment posted!", "success");
      openProblemModal(p.id);
      if (activeView === "feed") renderFeed();
    };
  }

  function closeProblemModal() {
    document.getElementById("problem-modal").classList.add("hidden");
    currentProblemId = null;
  }

  function ensureTrash() {
    if (!state.trash) {
      state.trash = { problems: [], initiatives: [], petitions: [], fundingCampaigns: [] };
    }
    return state.trash;
  }

  function getTrashCount() {
    const t = ensureTrash();
    return (t.problems?.length || 0) + (t.initiatives?.length || 0) + (t.petitions?.length || 0) + (t.fundingCampaigns?.length || 0);
  }

  function deleteProblem(problemId) {
    const user = getCurrentUser();
    const p = state.problems.find((item) => item.id === problemId);
    if (!user || !p) return;
    if (p.reporterId !== user.id && user.role !== "admin") {
      showToast("You can only delete problems you reported.", "error");
      return;
    }
    if (!window.confirm(`Delete your report "${p.title}"? It will be moved to the administrator recovery bin.`)) return;
    ensureTrash().problems.unshift({ ...p, deletedAt: new Date().toISOString(), deletedBy: user.name });
    state.problems = state.problems.filter((item) => item.id !== problemId);
    saveState();
    addNotification(`${user.name} moved problem "${p.title}" to Recovery Bin.`, "admin");
    if (currentProblemId === problemId) closeProblemModal();
    showToast("Problem deleted (recoverable by Admin).", "info");
    if (activeView === "feed") renderFeed();
    else if (activeView === "dashboard") renderDashboard();
  }

  function revertVerification(problemId) {
    const p = state.problems.find((item) => item.id === problemId);
    const user = getCurrentUser();
    if (!p || !user) return;
    p.status = "Reported";
    p.acknowledgedByGov = false;
    saveState();
    addNotification(`${user.name} reverted "${p.title}" back to Reported.`, "general");
    showToast("Verification undone — reverted to Reported.", "info");
    if (activeView === "feed") renderFeed();
    if (activeView === "dashboard") renderDashboard();
  }

  function toggleSupport(problemId) {
    const user = getCurrentUser();
    const p = state.problems.find((item) => item.id === problemId);
    if (!user || !p) return;

    const idx = p.supporters.indexOf(user.id);
    if (idx === -1) {
      p.supporters.push(user.id);
      showToast("Supported this problem!", "success");
    } else {
      p.supporters.splice(idx, 1);
      showToast("Support withdrawn.", "info");
    }
    saveState();
    if (activeView === "feed") renderFeed();
    if (activeView === "dashboard") renderDashboard();
  }

  function updateProblemStatus(problemId, nextStatus) {
    const p = state.problems.find((item) => item.id === problemId);
    const user = getCurrentUser();
    if (!p || !user) return;
    p.status = nextStatus;
    if (user.role === "government") p.acknowledgedByGov = true;
    saveState();
    addNotification(`${user.name} updated "${p.title}" to ${nextStatus}.`, "general");
    showToast(`Status updated to ${nextStatus}`, "success");
    if (activeView === "feed") renderFeed();
    if (activeView === "dashboard") renderDashboard();
  }

  // ==================== INITIATIVES ====================
  function renderInitiatives() {
    const user = getCurrentUser();
    const container = document.getElementById("view-initiatives");
    const canCreate = user.role === "university" || user.role === "industry" || user.role === "government" || user.role === "admin";

    container.innerHTML = `
      <div class="card-header-inline">
        <div>
          <h2>Collaborative Initiatives</h2>
          <p class="muted-text">Where citizens, students, universities, and industries co-build solutions.</p>
        </div>
        ${canCreate ? `<button type="button" class="btn btn-primary btn-sm" id="btn-new-initiative">+ Create Initiative</button>` : ""}
      </div>
      <div class="cards-grid-2">
        ${state.initiatives
          .map((init) => {
            const joined = init.volunteers.includes(user.id);
            const linkedProblem = state.problems.find((p) => p.id === init.problemId);
            return `
              <div class="card" style="display:flex;flex-direction:column;gap:10px;">
                <div class="card-header-inline" style="margin-bottom:0;">
                  <span class="badge badge-teal">${escapeHtml(init.category)}</span>
                  <span class="badge badge-amber">${escapeHtml(init.status)}</span>
                </div>
                <h3 style="font-size:1.05rem;">${escapeHtml(init.title)}</h3>
                <p class="muted-text" style="font-size:0.87rem;">${escapeHtml(init.description)}</p>
                <div style="font-size:0.82rem;color:var(--text-secondary);">
                  <div><strong>Lead:</strong> ${escapeHtml(init.leadOrg)}</div>
                  <div><strong>Volunteers:</strong> ${init.volunteers.length}</div>
                  ${linkedProblem ? `<div><strong>Linked Issue:</strong> ${escapeHtml(linkedProblem.title)}</div>` : ""}
                  <div><strong>Industry Pledges:</strong> ${init.industryPledges.length ? escapeHtml(init.industryPledges.join("; ")) : "Seeking partner"}</div>
                </div>
                ${
                  init.proposals.length
                    ? `<div style="background:var(--surface-muted);padding:10px;border-radius:8px;font-size:0.8rem;">
                        <strong>Latest Proposal (${escapeHtml(init.proposals[init.proposals.length - 1].author)}):</strong>
                        ${escapeHtml(init.proposals[init.proposals.length - 1].text)}
                      </div>`
                    : ""
                }
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:auto;padding-top:8px;">
                  <button type="button" class="btn ${joined ? "btn-outline" : "btn-primary"} btn-sm toggle-volunteer-btn" data-init-id="${init.id}">
                    ${joined ? "✓ Joined" : "Join / Volunteer"}
                  </button>
                  <button type="button" class="btn btn-outline btn-sm propose-sol-btn" data-init-id="${init.id}">Propose Solution</button>
                  ${
                    user.role === "industry"
                      ? `<button type="button" class="btn btn-outline btn-sm industry-pledge-btn" data-init-id="${init.id}">Pledge Resources</button>`
                      : ""
                  }
                  ${
                    user.role === "admin"
                      ? `<button type="button" class="btn btn-danger btn-sm delete-init-btn" data-init-id="${init.id}">Delete</button>`
                      : ""
                  }
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  }

  // ==================== PETITIONS ====================
  function renderPetitions() {
    const user = getCurrentUser();
    const container = document.getElementById("view-petitions");

    container.innerHTML = `
      <div class="card-header-inline">
        <div>
          <h2>Active Civic Petitions</h2>
          <p class="muted-text">Click any petition card to expand full details. Duplicate signatures per account are prevented.</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-open-create-petition">+ Create Petition</button>
      </div>
      <div class="cards-grid-2">
        ${state.petitions
          .map((pet) => {
            const signed = pet.signatures.includes(user.id);
            const pct = Math.min(100, Math.round((pet.signatures.length / pet.goal) * 100));
            const linked = state.problems.find((p) => p.id === pet.problemId);
            return `
              <div class="card petition-card open-petition-card" data-pet-id="${pet.id}" style="display:flex;flex-direction:column;gap:10px;">
                <div class="card-header-inline" style="margin-bottom:0;">
                  <span class="badge badge-indigo">Target: ${escapeHtml(pet.targetAuthority)}</span>
                  <span class="expand-cue">Click to expand →</span>
                </div>
                <h3 style="font-size:1.05rem;">${escapeHtml(pet.title)}</h3>
                <p class="muted-text problem-desc" style="font-size:0.86rem;">${escapeHtml(pet.description)}</p>
                ${linked ? `<div style="font-size:0.8rem;color:var(--primary-text);">Linked Problem: ${escapeHtml(linked.title)}</div>` : ""}
                <div>
                  <div style="display:flex;justify-content:space-between;font-size:0.82rem;font-weight:600;">
                    <span>${pet.signatures.length} signatures</span>
                    <span>Goal: ${pet.goal} (${pct}%)</span>
                  </div>
                  <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
                </div>
                <div style="margin-top:auto;display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;align-items:center;">
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" class="btn ${signed ? "btn-outline" : "btn-primary"} btn-sm sign-petition-btn" data-pet-id="${pet.id}" ${signed ? "disabled" : ""}>
                      ${signed ? "Signed" : "Sign Petition"}
                    </button>
                    ${user.role === "admin" ? `<button type="button" class="btn btn-danger btn-sm delete-pet-btn" data-pet-id="${pet.id}">Delete</button>` : ""}
                  </div>
                  <span class="muted-text" style="font-size:0.76rem;">${formatDate(pet.createdAt)}</span>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  }

  function openPetitionModal(petId) {
    const user = getCurrentUser();
    const pet = state.petitions.find((p) => p.id === petId);
    if (!user || !pet) return;

    const signed = pet.signatures.includes(user.id);
    const pct = Math.min(100, Math.round((pet.signatures.length / pet.goal) * 100));
    const linked = state.problems.find((p) => p.id === pet.problemId);
    const signatories = pet.signatures
      .map((uid) => state.users.find((u) => u.id === uid))
      .filter(Boolean);

    openActionModal(
      "Petition Details",
      `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <span class="badge badge-indigo">Target: ${escapeHtml(pet.targetAuthority)}</span>
          <span class="muted-text" style="font-size:0.8rem;">Started by ${escapeHtml(pet.creatorName)} • ${formatDate(pet.createdAt)}</span>
        </div>
        <h3 style="font-size:1.18rem;">${escapeHtml(pet.title)}</h3>
        <p style="font-size:0.93rem;color:var(--text-secondary);line-height:1.6;">${escapeHtml(pet.description)}</p>
        ${
          linked
            ? `<div class="card" style="padding:12px;background:var(--surface-muted);display:flex;justify-content:space-between;align-items:center;gap:10px;">
                <div style="font-size:0.84rem;"><strong>Linked Issue:</strong> ${escapeHtml(linked.title)}</div>
                <button type="button" class="btn btn-outline btn-xs" id="pet-modal-open-problem" data-problem-id="${linked.id}">Inspect Issue</button>
              </div>`
            : ""
        }
        <div>
          <div style="display:flex;justify-content:space-between;font-size:0.85rem;font-weight:700;">
            <span>${pet.signatures.length} signatures collected</span>
            <span>Goal: ${pet.goal} (${pct}%)</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
        <div style="font-size:0.82rem;color:var(--text-secondary);">
          <strong>Recent Signatories:</strong>
          ${
            signatories.length
              ? signatories.map((s) => `${escapeHtml(s.name)} (${ROLE_META[s.role]?.label || s.role})`).join(", ")
              : "Be the first to sign"
          }
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;padding-top:8px;border-top:1px solid var(--border);">
          <button type="button" class="btn ${signed ? "btn-outline" : "btn-primary"} btn-sm" id="pet-modal-sign-btn" ${signed ? "disabled" : ""}>
            ${signed ? "You Signed This Petition" : "Sign This Petition"}
          </button>
          ${
            user.role === "admin"
              ? `<button type="button" class="btn btn-danger btn-sm" id="pet-modal-delete-btn">Delete Petition</button>`
              : ""
          }
        </div>
      </div>
    `
    );

    const openProbBtn = document.getElementById("pet-modal-open-problem");
    if (openProbBtn) {
      openProbBtn.onclick = () => {
        closeActionModal();
        openProblemModal(linked.id);
      };
    }

    const signModalBtn = document.getElementById("pet-modal-sign-btn");
    if (signModalBtn && !signed) {
      signModalBtn.onclick = () => {
        if (!window.confirm(`Sign "${pet.title}" addressed to ${pet.targetAuthority}? You won't be able to submit a second signature from this account.`)) return;
        pet.signatures.push(user.id);
        saveState();
        addNotification(`${user.name} signed petition "${pet.title}".`, "admin");
        showToast("Petition signed!", "success");
        openPetitionModal(pet.id);
        if (activeView === "petitions") renderPetitions();
        else if (activeView === "dashboard") renderDashboard();
      };
    }

    const delModalBtn = document.getElementById("pet-modal-delete-btn");
    if (delModalBtn) {
      delModalBtn.onclick = () => {
        if (!window.confirm(`Delete petition "${pet.title}"? It will be moved to the administrator recovery bin.`)) return;
        ensureTrash().petitions.unshift({ ...pet, deletedAt: new Date().toISOString(), deletedBy: user.name });
        state.petitions = state.petitions.filter((p) => p.id !== pet.id);
        saveState();
        addNotification(`Admin moved petition "${pet.title}" to Recovery Bin.`, "admin");
        closeActionModal();
        showToast("Petition deleted (recoverable by Admin).", "info");
        if (activeView === "petitions") renderPetitions();
        else if (activeView === "dashboard") renderDashboard();
      };
    }
  }

  // ==================== COMMUNITY FUNDING (SIMULATED) ====================
  function renderFunding() {
    const user = getCurrentUser();
    const container = document.getElementById("view-funding");
    const myContributions = [];
    state.fundingCampaigns.forEach((campaign) => {
      (campaign.contributions || []).forEach((contribution) => {
        const inferredUser = state.users.find((candidate) =>
          contribution.userId === candidate.id ||
          (!contribution.userId && String(contribution.donor || "").startsWith(candidate.name))
        );
        if (inferredUser && inferredUser.id === user.id) {
          myContributions.push({
            ...contribution,
            campaignTitle: campaign.title,
            campaignId: campaign.id
          });
        }
      });
    });
    myContributions.sort((a, b) => new Date(b.timestamp || b.date || 0) - new Date(a.timestamp || a.date || 0));
    const myTotal = myContributions.reduce((sum, item) => sum + Number(item.amount || 0), 0);

    container.innerHTML = `
      <div class="card-header-inline">
        <div>
          <h2>Community Funding (Simulated Demonstration)</h2>
          <p class="muted-text">All pledges and amounts below are simulated. No real payment processing occurs.</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <span class="badge badge-amber">Simulated Environment</span>
          ${user.role === "admin" ? `<button type="button" class="btn btn-primary btn-sm" id="btn-admin-add-fund">+ Add Campaign</button>` : ""}
        </div>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="card-header-inline">
          <div>
            <h3 style="font-size:1.05rem;">My Contribution History</h3>
            <p class="muted-text" style="font-size:.82rem;">Your simulated contributions across all community campaigns.</p>
          </div>
          <span class="badge badge-emerald">${myContributions.length} contribution${myContributions.length === 1 ? "" : "s"}</span>
        </div>
        <div class="stats-grid" style="margin-bottom:10px;">
          <div class="stat-card">
            <div class="stat-label">Total Contributed (Simulated)</div>
            <div class="stat-value">${formatCurrency(myTotal)}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Campaigns Supported</div>
            <div class="stat-value">${new Set(myContributions.map((item) => item.campaignId)).size}</div>
          </div>
        </div>
        ${myContributions.length ? `
          <div class="list-stack">
            ${myContributions.map((item) => `
              <div class="list-item-row">
                <div style="min-width:0;">
                  <strong>${escapeHtml(item.campaignTitle)}</strong>
                  <div class="muted-text" style="font-size:.78rem;">${escapeHtml(item.date || formatDate(item.timestamp))}</div>
                </div>
                <strong>${formatCurrency(item.amount)}</strong>
              </div>
            `).join("")}
          </div>
        ` : `<p class="muted-text">You haven't made any simulated contributions yet.</p>`}
      </div>

      <div class="cards-grid-2">
        ${state.fundingCampaigns
          .map((camp) => {
            const target = Number(camp.targetAmount) || 0;
            const raised = Number(camp.raisedAmount) || 0;
            const pct = target > 0 ? Math.min(100, Math.round((raised / target) * 100)) : 0;
            const goalReached = target > 0 && raised >= target;
            const recent = (camp.contributions || []).slice().sort((a, b) =>
              new Date(b.timestamp || b.date || 0) - new Date(a.timestamp || a.date || 0)
            ).slice(0, 3);
            return `
              <div class="card" style="display:flex;flex-direction:column;gap:12px;">
                <span class="badge badge-teal" style="align-self:flex-start;">Organizer: ${escapeHtml(camp.organizer)}</span>
                <div class="card-header-inline" style="margin-bottom:0;">
                  <h3 style="font-size:1.05rem;">${escapeHtml(camp.title)}</h3>
                  ${goalReached ? `<span class="badge badge-emerald" style="flex-shrink:0;">Goal reached</span>` : ""}
                </div>
                <div>
                  <div style="display:flex;justify-content:space-between;font-size:0.85rem;font-weight:700;gap:8px;">
                    <span>${formatCurrency(raised)} raised</span>
                    <span>Target: ${formatCurrency(target)} (${pct}%)</span>
                  </div>
                  <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
                </div>
                <div style="font-size:0.82rem;">
                  <strong>Recent Simulated Contributions:</strong>
                  <ul style="margin:6px 0 0 18px;padding:0;color:var(--text-secondary);">
                    ${recent.length
                      ? recent.map((c) => `<li>${escapeHtml(c.donor)} — ${formatCurrency(c.amount)} (${escapeHtml(c.date || formatDate(c.timestamp))})</li>`).join("")
                      : `<li>No contributions yet.</li>`}
                  </ul>
                </div>
                <div style="margin-top:auto;display:flex;gap:8px;flex-wrap:wrap;">
                  ${!goalReached ? `<button type="button" class="btn btn-primary btn-sm simulate-donate-btn" data-camp-id="${camp.id}">Simulate Contribution</button>` : `<span class="muted-text" style="font-size:.82rem;">This campaign has reached its funding goal.</span>`}
                  ${user.role === "admin" ? `<button type="button" class="btn btn-danger btn-sm delete-fund-btn" data-camp-id="${camp.id}">Delete</button>` : ""}
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  }

  // ==================== NOTIFICATIONS, RECOVERY & PROFILE ====================
  function renderNotifications() {
    const user = getCurrentUser();
    const isAdmin = user.role === "admin";
    const items = getVisibleNotifications().slice().sort((a, b) => getNotificationTimestamp(b) - getNotificationTimestamp(a));
    const hasReadItems = items.some((n) => !isNotificationUnread(n, user.id));
    const container = document.getElementById("view-notifications");

    container.innerHTML = `
      <div class="card-header-inline">
        <div>
          <h2>${isAdmin ? "Full Website Activity & Audit Log" : "General Civic Notifications"}</h2>
          <p class="muted-text">
            ${
              isAdmin
                ? "Admin-only view: displays every user action, report, deletion, signature, and general civic update."
                : "General platform announcements and major civic resolution milestones. Read status is private to your account."
            }
          </p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-outline btn-sm" id="btn-mark-all-read">Mark All Read</button>
          <button type="button" class="btn btn-ghost btn-sm" id="btn-clear-read-notifications" ${hasReadItems ? "" : "disabled"}>Clear Read</button>
        </div>
      </div>
      <div class="list-stack">
        ${
          items.length === 0
            ? `<div class="card muted-text">No notifications right now.</div>`
            : items
                .map((n) => {
                  const unread = isNotificationUnread(n, user.id);
                  return `
                <div class="list-item-row" style="${unread ? "border-left:4px solid var(--primary);" : ""}">
                  <div>
                    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:3px;">
                      ${
                        isAdmin
                          ? `<span class="badge ${n.scope === "admin" ? "badge-slate" : "badge-teal"}">${n.scope === "admin" ? "Audit Log" : "General"}</span>`
                          : `<span class="badge badge-teal">Update</span>`
                      }
                      <span class="muted-text" style="font-size:0.76rem;">${escapeHtml(formatNotificationDate(n))}</span>
                    </div>
                    <div style="font-weight:${unread ? "600" : "400"};font-size:0.91rem;">${escapeHtml(n.text)}</div>
                  </div>
                  ${unread ? `<span class="badge badge-amber">New</span>` : ""}
                </div>
              `;
                })
                .join("")
        }
      </div>
    `;
  }


  // ==================== E-LETTERS TO GOVERNMENT ====================
  function renderLetters() {
    const user = getCurrentUser();
    const container = document.getElementById("view-letters");
    const isAuthority = user.role === "government" || user.role === "admin";
    const visibleLetters = (state.eLetters || [])
      .filter((letter) => isAuthority || letter.createdById === user.id)
      .slice()
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    container.innerHTML = `
      <div class="card-header-inline">
        <div>
          <h2>${isAuthority ? "Incoming E-Letters" : "Write to Your Government"}</h2>
          <p class="muted-text">${isAuthority
            ? "Letters submitted by CommUnity members. This is an in-platform demonstration inbox."
            : "Submit a structured civic letter to a municipality or public authority and track its status."}</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-compose-eletter">+ Write an E-Letter</button>
      </div>
      <div class="alert" style="margin-bottom:16px;background:var(--sky-soft);color:#075985;border-color:#bae6fd;">
        E-Letters are recorded inside CommUnity and visible to authority accounts on this platform. They are not sent as external email.
      </div>
      <div class="list-stack">
        ${visibleLetters.length ? visibleLetters.map((letter) => `
          <article class="card eletter-card">
            <div class="card-header-inline">
              <div>
                <span class="badge ${letter.status === "Acknowledged" ? "badge-emerald" : "badge-slate"}">${escapeHtml(letter.status || "Submitted")}</span>
                <h3 style="font-size:1rem;margin-top:7px;">${escapeHtml(letter.subject)}</h3>
              </div>
              <span class="muted-text" style="font-size:.78rem;">${escapeHtml(formatDate(letter.createdAt))}</span>
            </div>
            <p class="muted-text" style="font-size:.82rem;margin-bottom:8px;">To: ${escapeHtml(letter.recipient)} • From: ${escapeHtml(letter.createdByName)}</p>
            ${letter.relatedProblemTitle ? `<p style="font-size:.82rem;margin-bottom:8px;"><strong>Related problem:</strong> ${escapeHtml(letter.relatedProblemTitle)}</p>` : ""}
            <details>
              <summary class="eletter-summary">Read letter</summary>
              <div class="eletter-body">${escapeHtml(letter.body).replace(/\n/g, "<br>")}</div>
            </details>
            ${isAuthority && letter.status !== "Acknowledged" ? `<div style="margin-top:12px;"><button type="button" class="btn btn-outline btn-sm acknowledge-letter-btn" data-letter-id="${escapeHtml(letter.id)}">Acknowledge receipt</button></div>` : ""}
          </article>
        `).join("") : `<div class="card muted-text">${isAuthority ? "No e-letters have been submitted yet." : "You haven't sent any e-letters yet."}</div>`}
      </div>
    `;

    const composeButton = document.getElementById("btn-compose-eletter");
    if (composeButton) composeButton.onclick = openComposeEletterModal;
  }

  function openComposeEletterModal() {
    const user = getCurrentUser();
    openActionModal("Write an E-Letter to Government", `
      <form id="compose-eletter-form" class="stack-form">
        <div class="form-group">
          <label for="eletter-recipient">Recipient authority</label>
          <input id="eletter-recipient" class="input" maxlength="120" value="Ward 151 Municipal Office" placeholder="e.g. Municipal Commissioner / Ward Office" required />
        </div>
        <div class="form-group">
          <label for="eletter-problem">Related civic problem (optional)</label>
          <select id="eletter-problem" class="input">
            <option value="">No linked problem</option>
            ${state.problems.map((problem) => `<option value="${escapeHtml(problem.id)}">${escapeHtml(problem.title)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label for="eletter-subject">Subject</label>
          <input id="eletter-subject" class="input" maxlength="120" placeholder="Request for action regarding..." required />
        </div>
        <div class="form-group">
          <label for="eletter-body">Letter</label>
          <textarea id="eletter-body" class="input" rows="7" maxlength="3000" placeholder="Respected Sir/Madam,&#10;&#10;I am writing to bring to your attention..." required></textarea>
        </div>
        <button type="submit" class="btn btn-primary">Submit E-Letter</button>
      </form>
    `);

    document.getElementById("compose-eletter-form").onsubmit = (event) => {
      event.preventDefault();
      const recipient = document.getElementById("eletter-recipient").value.trim();
      const subject = document.getElementById("eletter-subject").value.trim();
      const body = document.getElementById("eletter-body").value.trim();
      const relatedProblemId = document.getElementById("eletter-problem").value;
      if (subject.length < 5 || body.length < 40) {
        showToast("Add a clear subject and a letter of at least 40 characters.", "error");
        return;
      }
      const badWord = containsBlockedWords(`${recipient} ${subject} ${body}`);
      if (badWord) {
        showToast(`Letter rejected by the moderation filter ("${badWord}").`, "error");
        return;
      }
      const linked = state.problems.find((problem) => problem.id === relatedProblemId);
      state.eLetters.unshift({
        id: "letter-" + Date.now(),
        createdById: user.id,
        createdByUid: activeFirebaseUid,
        createdByName: user.name,
        createdByRole: user.role,
        recipient,
        subject,
        body,
        relatedProblemId: relatedProblemId || null,
        relatedProblemTitle: linked ? linked.title : "",
        status: "Submitted",
        createdAt: new Date().toISOString()
      });
      saveState();
      addNotification(`${user.name} submitted an e-letter to ${recipient}: "${subject}".`, "general");
      closeActionModal();
      showToast("Your e-letter has been submitted to CommUnity.", "success");
      renderLetters();
    };
  }

  function renderRecovery() {
    const user = getCurrentUser();
    const container = document.getElementById("view-recovery");
    if (!user || user.role !== "admin") {
      container.innerHTML = `<div class="card">Recovery Bin is restricted to Admin accounts.</div>`;
      return;
    }

    const t = ensureTrash();
    const sections = [
      { key: "problems", label: "Deleted Problems", items: t.problems || [] },
      { key: "initiatives", label: "Deleted Initiatives", items: t.initiatives || [] },
      { key: "petitions", label: "Deleted Petitions", items: t.petitions || [] },
      { key: "fundingCampaigns", label: "Deleted Funding Campaigns", items: t.fundingCampaigns || [] }
    ];

    const total = getTrashCount();

    container.innerHTML = `
      <div class="card-header-inline">
        <div>
          <h2>Recovery Bin (Deleted Content)</h2>
          <p class="muted-text">Items deleted by users or moderators are preserved here and can be restored by an Admin.</p>
        </div>
        <span class="badge badge-slate">${total} Recoverable Item${total === 1 ? "" : "s"}</span>
      </div>
      ${
        total === 0
          ? `<div class="card muted-text" style="text-align:center;padding:36px;">No deleted items in the Recovery Bin.</div>`
          : `<div class="list-stack" style="gap:20px;">
              ${sections
                .filter((s) => s.items.length > 0)
                .map(
                  (sec) => `
                <div class="card">
                  <h3 style="font-size:1rem;margin-bottom:12px;">${sec.label} (${sec.items.length})</h3>
                  <div class="list-stack">
                    ${sec.items
                      .map(
                        (item) => `
                      <div class="list-item-row">
                        <div style="min-width:0;">
                          <div style="font-weight:600;font-size:0.93rem;">${escapeHtml(item.title)}</div>
                          <div class="muted-text" style="font-size:0.78rem;">Deleted by ${escapeHtml(item.deletedBy || "User")} • ${formatDate(item.deletedAt)}</div>
                        </div>
                        <div style="display:flex;gap:8px;flex-shrink:0;">
                          <button type="button" class="btn btn-primary btn-xs restore-item-btn" data-bucket="${sec.key}" data-id="${item.id}">${svgIcon("undo", 13)} Restore</button>
                          <button type="button" class="btn btn-danger btn-xs perm-delete-btn" data-bucket="${sec.key}" data-id="${item.id}">${svgIcon("trash", 13)} Purge</button>
                        </div>
                      </div>
                    `
                      )
                      .join("")}
                  </div>
                </div>
              `
                )
                .join("")}
            </div>`
      }
    `;
  }

  function renderProfile() {
    const user = getCurrentUser();
    const meta = ROLE_META[user.role];
    const container = document.getElementById("view-profile");

    container.innerHTML = `
      <div class="dashboard-two-col">
        <div class="card">
          <div class="card-header-inline">
            <div>
              <span class="badge ${meta.badgeClass}">${svgIcon(meta.iconKey, 13)} ${meta.label}</span>
              <h2 style="margin-top:8px;">${escapeHtml(user.name)}</h2>
              <p class="muted-text">${escapeHtml(user.email)}</p>
            </div>
          </div>
          <p style="font-size:0.9rem;margin-bottom:16px;"><strong>Organization / Ward / Field:</strong> ${escapeHtml(user.detail)}</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" id="btn-profile-switch">Switch Demo Role</button>
            ${user.role === "admin" ? `<button type="button" class="btn btn-ghost btn-sm" id="btn-reset-demo-data" style="color:var(--danger);">Restore Shared Demo Data</button>` : ""}
          </div>
        </div>

        <div class="card">
          <h3 style="font-size:1.05rem;margin-bottom:10px;">Prototype Scope &amp; Future Roadmap</h3>
          <p class="muted-text" style="font-size:0.86rem;margin-bottom:10px;">
            This prototype demonstrates the civic workflow using HTML5, CSS3, Vanilla JS, Firebase Authentication, and Cloud Firestore.
          </p>
          <ul style="margin:0 0 0 18px;padding:0;font-size:0.84rem;color:var(--text-secondary);line-height:1.7;">
            <li>Institutional and government KYC verification (Future)</li>
            <li>AI-assisted moderation &amp; ML issue clustering (Future)</li>
            <li>Cryptographic photo &amp; GPS authenticity checks (Future)</li>
            <li>Live municipal API &amp; UPI payment gateway integration (Future)</li>
          </ul>
        </div>
      </div>
    `;
  }

  // ==================== GENERIC ACTION MODALS ====================
  function openActionModal(title, htmlContent) {
    document.getElementById("am-title").textContent = title;
    document.getElementById("action-modal-body").innerHTML = htmlContent;
    document.getElementById("action-modal").classList.remove("hidden");
  }

  function closeActionModal() {
    document.getElementById("action-modal").classList.add("hidden");
  }

  function openCreatePetitionModal(preselectProblemId = "") {
    openActionModal(
      "Create Civic Petition",
      `
      <form id="create-petition-form" class="stack-form">
        <div class="form-group">
          <label for="pet-title">Petition Title</label>
          <input type="text" id="pet-title" class="input" maxlength="110" placeholder="e.g., Immediate resurfacing of Ward 151 school road" required />
        </div>
        <div class="form-group">
          <label for="pet-problem">Linked Problem</label>
          <select id="pet-problem" class="input">
            ${state.problems
              .map((p) => `<option value="${p.id}" ${p.id === preselectProblemId ? "selected" : ""}>${escapeHtml(p.title)}</option>`)
              .join("")}
          </select>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="pet-authority">Target Authority</label>
            <input type="text" id="pet-authority" class="input" placeholder="e.g., Municipal Engineering Dept." required />
          </div>
          <div class="form-group">
            <label for="pet-goal">Signature Goal</label>
            <input type="number" id="pet-goal" class="input" min="50" max="10000" value="250" required />
          </div>
        </div>
        <div class="form-group">
          <label for="pet-desc">Petition Statement</label>
          <textarea id="pet-desc" class="input" rows="3" maxlength="400" placeholder="Explain what action is requested..." required></textarea>
        </div>
        <button type="submit" class="btn btn-primary">Publish Petition</button>
      </form>
    `
    );

    document.getElementById("create-petition-form").onsubmit = (e) => {
      e.preventDefault();
      const user = getCurrentUser();
      const title = document.getElementById("pet-title").value.trim();
      const desc = document.getElementById("pet-desc").value.trim();
      const bad = containsBlockedWords(title + " " + desc);
      if (bad) {
        showToast(`Blocked by moderation filter ("${bad}").`, "error");
        return;
      }
      state.petitions.unshift({
        id: "pet-" + Date.now(),
        title,
        problemId: document.getElementById("pet-problem").value,
        creatorName: user.name,
        targetAuthority: document.getElementById("pet-authority").value.trim(),
        description: desc,
        goal: Number(document.getElementById("pet-goal").value) || 250,
        signatures: [user.id],
        createdAt: new Date().toISOString()
      });
      saveState();
      addNotification(`${user.name} launched a new petition: "${title}".`, "general");
      closeActionModal();
      showToast("Petition published!", "success");
      switchView("petitions");
    };
  }

  function openCreateInitiativeModal() {
    const user = getCurrentUser();
    openActionModal(
      "Launch Collaborative Initiative",
      `
      <form id="create-init-form" class="stack-form">
        <div class="form-group">
          <label for="init-title">Initiative Title</label>
          <input type="text" id="init-title" class="input" maxlength="100" placeholder="e.g., Campus-Ward Rainwater Harvesting Drive" required />
        </div>
        <div class="form-group">
          <label for="init-problem">Linked Problem</label>
          <select id="init-problem" class="input">
            ${state.problems.map((p) => `<option value="${p.id}">${escapeHtml(p.title)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label for="init-cat">Category</label>
          <select id="init-cat" class="input">
            ${CATEGORIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label for="init-desc">Scope &amp; Goals</label>
          <textarea id="init-desc" class="input" rows="3" maxlength="400" required></textarea>
        </div>
        <button type="submit" class="btn btn-primary">Create Initiative</button>
      </form>
    `
    );

    document.getElementById("create-init-form").onsubmit = (e) => {
      e.preventDefault();
      const title = document.getElementById("init-title").value.trim();
      const desc = document.getElementById("init-desc").value.trim();
      const bad = containsBlockedWords(title + " " + desc);
      if (bad) {
        showToast(`Blocked by moderation filter ("${bad}").`, "error");
        return;
      }
      state.initiatives.unshift({
        id: "i-" + Date.now(),
        title,
        problemId: document.getElementById("init-problem").value,
        category: document.getElementById("init-cat").value,
        leadOrg: user.name,
        description: desc,
        volunteers: [user.id],
        industryPledges: [],
        proposals: [],
        status: "Recruiting"
      });
      saveState();
      addNotification(`${user.name} launched initiative "${title}".`, "general");
      closeActionModal();
      showToast("Initiative created!", "success");
      if (activeView === "initiatives") renderInitiatives();
      else renderDashboard();
    };
  }

  function openCreateFundingModal() {
    const user = getCurrentUser();
    openActionModal(
      "Add Simulated Funding Campaign",
      `
      <form id="create-funding-form" class="stack-form">
        <div class="form-group">
          <label for="fund-title">Campaign Title</label>
          <input type="text" id="fund-title" class="input" maxlength="110" placeholder="e.g., Solar Streetlight Battery Replacement Fund" required />
        </div>
        <div class="form-group">
          <label for="fund-problem">Linked Problem</label>
          <select id="fund-problem" class="input">
            ${state.problems.map((p) => `<option value="${p.id}">${escapeHtml(p.title)}</option>`).join("")}
          </select>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="fund-org">Organizer</label>
            <input type="text" id="fund-org" class="input" value="${escapeHtml(user.name)}" required />
          </div>
          <div class="form-group">
            <label for="fund-target">Target Amount (INR)</label>
            <input type="number" id="fund-target" class="input" min="1000" max="1000000" step="500" value="25000" required />
          </div>
        </div>
        <button type="submit" class="btn btn-primary">Publish Campaign</button>
      </form>
    `
    );

    document.getElementById("create-funding-form").onsubmit = (e) => {
      e.preventDefault();
      const title = document.getElementById("fund-title").value.trim();
      const organizer = document.getElementById("fund-org").value.trim();
      const bad = containsBlockedWords(title + " " + organizer);
      if (bad) {
        showToast(`Blocked by moderation filter ("${bad}").`, "error");
        return;
      }
      state.fundingCampaigns.unshift({
        id: "f-" + Date.now(),
        title,
        problemId: document.getElementById("fund-problem").value,
        organizer,
        targetAmount: Number(document.getElementById("fund-target").value) || 25000,
        raisedAmount: 0,
        contributions: []
      });
      saveState();
      addNotification(`${user.name} added simulated funding campaign "${title}".`);
      closeActionModal();
      showToast("Funding campaign added!", "success");
      if (activeView === "funding") renderFunding();
      else renderDashboard();
    };
  }

  // ==================== EVENT BINDING ====================
  function bindEvents() {
    document.getElementById("btn-open-login").onclick = () => openAuthModal("login");
    document.getElementById("btn-open-register").onclick = () => openAuthModal("register");
    document.getElementById("btn-hero-explore").onclick = () => openAuthModal("login");
    document.getElementById("btn-hero-citizen").onclick = () => loginAsUser("u-citizen");
    document.getElementById("btn-close-auth").onclick = closeAuthModal;
    document.getElementById("btn-close-problem-modal").onclick = closeProblemModal;
    document.getElementById("btn-close-action-modal").onclick = closeActionModal;

    document.getElementById("tab-login").onclick = () => switchAuthTab("login");
    document.getElementById("tab-register").onclick = () => switchAuthTab("register");

    document.getElementById("reg-role").onchange = (e) => {
      const labels = {
        citizen: "Neighborhood / Ward / City",
        student: "Field of Study & University",
        university: "Institution Name & Department",
        industry: "Industry Sector & Capabilities",
        government: "Municipality / Ward Jurisdiction"
      };
      document.getElementById("reg-detail-label").textContent = labels[e.target.value] || "Details";
    };

    document.getElementById("login-form").onsubmit = async (e) => {
      e.preventDefault();
      const email = document.getElementById("login-email").value.trim().toLowerCase();
      const pass = document.getElementById("login-password").value;
      const errBox = document.getElementById("login-error");
      errBox.classList.add("hidden");
      authActionInProgress = true;
      try {
        const auth = window.FirebaseCloud.getAuth();
        const credential = await auth.signInWithEmailAndPassword(email, pass);
        const db = firebase.firestore();
        const profileSnap = await db.collection("profiles").doc(credential.user.uid).get();
        let profile = profileSnap.exists ? profileSnap.data() : null;
        if (!profile) {
          const demo = getInitialData().users.find((item) => item.email.toLowerCase() === email);
          if (demo && pass === "demo123") profile = { ...demo, authUid: credential.user.uid };
        }
        if (!profile) throw new Error("Account authenticated, but its CommUnity profile is missing. Please register a new account.");
        await activateFirebaseUser(profile, credential.user, true);
      } catch (error) {
        errBox.textContent = firebaseErrorMessage(error);
        errBox.classList.remove("hidden");
      } finally {
        authActionInProgress = false;
      }
    };

    document.getElementById("register-form").onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById("reg-name").value.trim();
      const email = document.getElementById("reg-email").value.trim().toLowerCase();
      const role = document.getElementById("reg-role").value;
      const detail = document.getElementById("reg-detail").value.trim();
      const password = document.getElementById("reg-password").value;
      const errBox = document.getElementById("reg-error");
      const badReg = containsBlockedWords(`${name} ${detail}`);
      if (badReg) {
        errBox.textContent = `Registration blocked by moderation filter ("${badReg}").`;
        errBox.classList.remove("hidden");
        return;
      }
      if (state.users.some((u) => u.email.toLowerCase() === email)) {
        errBox.textContent = "An account with this email already exists. Please sign in.";
        errBox.classList.remove("hidden");
        return;
      }
      errBox.classList.add("hidden");
      authActionInProgress = true;
      try {
        const auth = window.FirebaseCloud.getAuth();
        const credential = await auth.createUserWithEmailAndPassword(email, password);
        const newUser = {
          id: credential.user.uid,
          name,
          email,
          role,
          detail,
          field: role === "student" ? "Civil Engineering" : null,
          authUid: credential.user.uid
        };
        await firebase.firestore().collection("profiles").doc(credential.user.uid).set({
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role,
          detail: newUser.detail,
          field: newUser.field,
          authUid: credential.user.uid,
          createdAt: new Date().toISOString()
        });
        await activateFirebaseUser(newUser, credential.user, true);
        renderLanding();
      } catch (error) {
        errBox.textContent = firebaseErrorMessage(error);
        errBox.classList.remove("hidden");
      } finally {
        authActionInProgress = false;
      }
    };

    // Sidebar & Mobile Navigation (delegated for dynamic role menus)
    document.getElementById("sidebar-nav").addEventListener("click", (e) => {
      const btn = e.target.closest(".nav-item");
      if (btn && btn.dataset.view) switchView(btn.dataset.view);
    });
    document.getElementById("mobile-bottom-nav").addEventListener("click", (e) => {
      const btn = e.target.closest(".bottom-nav-item");
      if (btn && btn.dataset.view) switchView(btn.dataset.view);
    });

    const appBrandLink = document.getElementById("app-brand-link");
    if (appBrandLink) {
      appBrandLink.addEventListener("click", (event) => {
        event.preventDefault();
        switchView("dashboard");
      });
      appBrandLink.setAttribute("aria-label", "CommUnity home dashboard");
      appBrandLink.setAttribute("title", "Go to dashboard");
    }

    document.getElementById("btn-topbar-report").onclick = () => switchView("report");
    document.getElementById("btn-open-sidebar").onclick = openMobileSidebar;
    document.getElementById("btn-close-sidebar").onclick = closeMobileSidebar;
    document.getElementById("sidebar-backdrop").onclick = closeMobileSidebar;
    document.getElementById("btn-switch-role-quick").onclick = () => openAuthModal("login");
    document.getElementById("btn-logout").onclick = async () => {
      saveState();
      try { await window.FirebaseCloud.flush(); } catch (error) { console.error(error); }
      state.currentUserId = null;
      activeFirebaseUid = null;
      try { await window.FirebaseCloud.getAuth().signOut(); } catch (error) { console.error(error); }
      showLanding();
      showToast("Signed out.", "info");
    };

    // Feed Filters
    document.getElementById("feed-search").addEventListener("input", renderFeed);
    document.getElementById("feed-category").addEventListener("change", renderFeed);
    document.getElementById("feed-status").addEventListener("change", renderFeed);
    document.getElementById("feed-sort").addEventListener("change", renderFeed);

    // Report Problem Form
    const titleInput = document.getElementById("report-title");
    const descInput = document.getElementById("report-description");
    titleInput.addEventListener("input", () => {
      document.getElementById("title-char-count").textContent = `${titleInput.value.length}/100`;
    });
    descInput.addEventListener("input", () => {
      document.getElementById("desc-char-count").textContent = `${descInput.value.length}/600`;
    });

    document.getElementById("report-photo").addEventListener("change", (e) => {
      const file = e.target.files[0];
      const status = document.getElementById("photo-upload-status");
      if (!file) return;
      if (!CLOUDINARY_ALLOWED_TYPES.includes(file.type)) {
        e.target.value = "";
        uploadedImageFile = null;
        uploadedImageDataUrl = "";
        document.getElementById("photo-preview-wrap").classList.add("hidden");
        status.textContent = "Unsupported image format. Use JPG, PNG, or WebP.";
        status.classList.remove("hidden");
        return;
      }
      if (file.size > CLOUDINARY_MAX_FILE_BYTES) {
        e.target.value = "";
        uploadedImageFile = null;
        uploadedImageDataUrl = "";
        document.getElementById("photo-preview-wrap").classList.add("hidden");
        status.textContent = "Image is too large. Maximum size is 5 MB.";
        status.classList.remove("hidden");
        return;
      }
      uploadedImageFile = file;
      status.textContent = "Image selected. It will upload when you submit the report.";
      status.classList.remove("hidden");
      const reader = new FileReader();
      reader.onload = () => {
        uploadedImageDataUrl = reader.result;
        document.getElementById("photo-preview-img").src = uploadedImageDataUrl;
        document.getElementById("photo-preview-wrap").classList.remove("hidden");
      };
      reader.readAsDataURL(file);
    });

    document.getElementById("btn-clear-photo").onclick = () => {
      uploadedImageDataUrl = "";
      uploadedImageFile = null;
      document.getElementById("report-photo").value = "";
      document.getElementById("photo-preview-wrap").classList.add("hidden");
      const status = document.getElementById("photo-upload-status");
      status.textContent = "";
      status.classList.add("hidden");
    };

    document.getElementById("btn-get-location").onclick = () => {
      const statusEl = document.getElementById("geo-status");
      if (!navigator.geolocation) {
        statusEl.textContent = "Geolocation unavailable in this browser. Use Demo Coordinates.";
        return;
      }
      statusEl.textContent = "Requesting high-accuracy device GPS…";
      const mapLink = document.getElementById("geo-map-link");
      mapLink.classList.add("hidden");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude.toFixed(6);
          const lng = pos.coords.longitude.toFixed(6);
          const accuracy = Math.round(pos.coords.accuracy || 0);
          const capturedAt = new Date(pos.timestamp || Date.now()).toISOString();
          document.getElementById("report-lat").value = lat;
          document.getElementById("report-lng").value = lng;
          document.getElementById("report-geo-mode").value = "live";
          document.getElementById("report-geo-accuracy").value = String(accuracy);
          document.getElementById("report-geo-captured-at").value = capturedAt;
          statusEl.textContent = `GPS captured: ${lat}, ${lng} • accuracy ±${accuracy} m. Device-reported, not independently verified.`;
          mapLink.href = googleMapsUrl(lat, lng);
          mapLink.classList.remove("hidden");
          showToast("GPS coordinates captured.", "success");
        },
        (error) => {
          const messages = {
            1: "Location permission was denied.",
            2: "Your device could not determine its location.",
            3: "GPS request timed out. Try again outdoors."
          };
          statusEl.textContent = `${messages[error.code] || "GPS location is unavailable"} Use Demo Coordinates only for a demonstration.`;
          showToast("Could not capture GPS location.", "error");
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    };

    document.getElementById("btn-demo-location").onclick = () => {
      const lat = (12.91 + Math.random() * 0.09).toFixed(4);
      const lng = (77.56 + Math.random() * 0.11).toFixed(4);
      document.getElementById("report-lat").value = lat;
      document.getElementById("report-lng").value = lng;
      document.getElementById("report-geo-mode").value = "demo";
      document.getElementById("report-geo-accuracy").value = "";
      document.getElementById("report-geo-captured-at").value = new Date().toISOString();
      const mapLink = document.getElementById("geo-map-link");
      mapLink.href = googleMapsUrl(lat, lng);
      mapLink.classList.remove("hidden");
      document.getElementById("geo-status").textContent = `Demo coordinates: ${lat}, ${lng} (simulated sample location)`;
      showToast("Demo coordinates applied.", "info");
    };

    document.getElementById("btn-reset-report").onclick = () => {
      uploadedImageDataUrl = "";
      uploadedImageFile = null;
      document.getElementById("photo-preview-wrap").classList.add("hidden");
      const photoStatus = document.getElementById("photo-upload-status");
      photoStatus.textContent = "";
      photoStatus.classList.add("hidden");
      document.getElementById("geo-status").textContent = "No coordinates captured yet.";
      document.getElementById("report-lat").value = "";
      document.getElementById("report-lng").value = "";
      document.getElementById("report-geo-mode").value = "none";
      document.getElementById("report-geo-accuracy").value = "";
      document.getElementById("report-geo-captured-at").value = "";
      document.getElementById("geo-map-link").classList.add("hidden");
      document.getElementById("report-error-box").classList.add("hidden");
      document.getElementById("title-char-count").textContent = "0/100";
      document.getElementById("desc-char-count").textContent = "0/600";
    };

    document.getElementById("report-form").onsubmit = async (e) => {
      e.preventDefault();
      const user = getCurrentUser();
      const title = titleInput.value.trim();
      const category = document.getElementById("report-category").value;
      const location = document.getElementById("report-location").value.trim();
      const description = descInput.value.trim();
      const errBox = document.getElementById("report-error-box");

      const errors = [];
      if (title.length < 10) errors.push("Problem title must be at least 10 characters.");
      if (location.length < 4) errors.push("Please provide a neighborhood, ward, or landmark.");
      if (description.length < 25) errors.push("Detailed description must be at least 25 characters.");

      const badWord = containsBlockedWords(`${title} ${location} ${description}`);
      if (badWord) {
        errors.push(`Submission blocked by content moderation filter: inappropriate term ("${badWord}") detected.`);
      }

      const titleGib = detectGibberish(title, 2);
      if (titleGib) errors.push(`Title check: ${titleGib}`);
      const locGib = detectGibberish(location, 1);
      if (locGib) errors.push(`Location check: ${locGib}`);
      const descGib = detectGibberish(description, 5);
      if (descGib) errors.push(`Description check: ${descGib}`);

      if (errors.length) {
        errBox.innerHTML = errors.map((err) => `<div>• ${escapeHtml(err)}</div>`).join("");
        errBox.classList.remove("hidden");
        return;
      }

      errBox.classList.add("hidden");
      const submitButton = document.querySelector('#report-form button[type="submit"]');
      const originalButtonText = submitButton.textContent;
      let uploadedImageUrl = "";
      let uploadedImagePublicId = "";
      if (uploadedImageFile) {
        submitButton.disabled = true;
        submitButton.textContent = "Uploading photograph…";
        const photoStatus = document.getElementById("photo-upload-status");
        photoStatus.textContent = "Uploading photograph to Cloudinary…";
        photoStatus.classList.remove("hidden");
        try {
          const uploadResult = await uploadProblemImage(uploadedImageFile);
          uploadedImageUrl = uploadResult.secure_url;
          uploadedImagePublicId = uploadResult.public_id || "";
          photoStatus.textContent = "Photograph uploaded successfully.";
        } catch (uploadError) {
          console.error("Cloudinary upload failed:", uploadError);
          errBox.textContent = `Photograph upload failed: ${uploadError.message}`;
          errBox.classList.remove("hidden");
          photoStatus.textContent = "Upload failed. Your report has not been submitted; you can retry.";
          submitButton.disabled = false;
          submitButton.textContent = originalButtonText;
          return;
        }
      }
      submitButton.disabled = true;
      submitButton.textContent = "Submitting report…";
      const newProblem = {
        id: "p-" + Date.now(),
        title,
        description,
        category,
        location,
        lat: document.getElementById("report-lat").value || "",
        lng: document.getElementById("report-lng").value || "",
        geoMode: document.getElementById("report-geo-mode").value || "none",
        geoAccuracyM: document.getElementById("report-geo-accuracy").value ? Number(document.getElementById("report-geo-accuracy").value) : null,
        geoCapturedAt: document.getElementById("report-geo-captured-at").value || null,
        image: uploadedImageUrl || CATEGORY_IMAGES[category] || CATEGORY_IMAGES.Other,
        imageProvider: uploadedImageUrl ? "cloudinary" : "stock",
        imagePublicId: uploadedImagePublicId || null,
        reporterId: user.id,
        reporterName: user.name,
        reporterType: ROLE_META[user.role].label,
        createdAt: new Date().toISOString(),
        status: "Reported",
        acknowledgedByGov: false,
        needsIndustry: category === "Roads and infrastructure" || category === "Electricity and public utilities" || category === "Water supply",
        supporters: [user.id],
        comments: []
      };

      state.problems.unshift(newProblem);
      saveState();
      addNotification(`New ${category} problem reported by ${user.name}: "${title}".`, "general");
      document.getElementById("report-form").reset();
      document.getElementById("btn-reset-report").click();
      submitButton.disabled = false;
      submitButton.textContent = originalButtonText;
      showToast("Problem submitted to the civic feed!", "success");
      switchView("feed");
    };

    // Global delegated click handlers for dynamic views
    document.addEventListener("click", (e) => {
      const demoTrigger = e.target.closest(".demo-login-trigger");
      if (demoTrigger) {
        loginAsUser(demoTrigger.dataset.userId);
        return;
      }

      const navBtn = e.target.closest("[data-nav]");
      if (navBtn) {
        switchView(navBtn.dataset.nav);
        return;
      }

      const openProb = e.target.closest(".open-problem-btn");
      if (openProb) {
        openProblemModal(openProb.dataset.problemId);
        return;
      }

      const supBtn = e.target.closest(".toggle-support-btn");
      if (supBtn) {
        toggleSupport(supBtn.dataset.problemId);
        return;
      }

      const ackBtn = e.target.closest(".gov-ack-btn");
      if (ackBtn) {
        updateProblemStatus(ackBtn.dataset.problemId, "Under Verification");
        return;
      }

      const undoAckBtn = e.target.closest(".gov-undo-ack-btn");
      if (undoAckBtn) {
        revertVerification(undoAckBtn.dataset.problemId);
        return;
      }

      const signBtn = e.target.closest(".sign-petition-btn");
      if (signBtn) {
        const user = getCurrentUser();
        const pet = state.petitions.find((x) => x.id === signBtn.dataset.petId);
        if (pet && !pet.signatures.includes(user.id)) {
          if (!window.confirm(`Sign "${pet.title}" addressed to ${pet.targetAuthority}? You won't be able to submit a second signature from this account.`)) return;
          pet.signatures.push(user.id);
          saveState();
          addNotification(`${user.name} signed petition "${pet.title}".`, "admin");
          showToast("Petition signed!", "success");
          if (activeView === "petitions") renderPetitions();
          else if (activeView === "dashboard") renderDashboard();
        }
        return;
      }

      const delPetBtn = e.target.closest(".delete-pet-btn");
      if (delPetBtn) {
        const id = delPetBtn.dataset.petId;
        state.petitions = state.petitions.filter((p) => p.id !== id);
        saveState();
        addNotification(`Admin deleted a petition.`, "admin");
        showToast("Petition deleted.", "info");
        if (activeView === "petitions") renderPetitions();
        else renderDashboard();
        return;
      }

      const acknowledgeLetterBtn = e.target.closest(".acknowledge-letter-btn");
      if (acknowledgeLetterBtn) {
        const user = getCurrentUser();
        if (!user || !["government", "admin"].includes(user.role)) return;
        const letter = state.eLetters.find((item) => item.id === acknowledgeLetterBtn.dataset.letterId);
        if (letter) {
          letter.status = "Acknowledged";
          letter.acknowledgedAt = new Date().toISOString();
          letter.acknowledgedBy = user.name;
          saveState();
          addNotification(`${user.name} acknowledged the e-letter "${letter.subject}".`, "general");
          renderLetters();
          showToast("E-letter receipt acknowledged.", "success");
        }
        return;
      }

      const petCard = e.target.closest(".open-petition-card");
      if (petCard) {
        openPetitionModal(petCard.dataset.petId);
        return;
      }

      const volBtn = e.target.closest(".toggle-volunteer-btn");
      if (volBtn) {
        const user = getCurrentUser();
        const initObj = state.initiatives.find((x) => x.id === volBtn.dataset.initId);
        if (initObj) {
          const idx = initObj.volunteers.indexOf(user.id);
          if (idx === -1) {
            initObj.volunteers.push(user.id);
            showToast("Joined initiative as volunteer!", "success");
          } else {
            initObj.volunteers.splice(idx, 1);
            showToast("Left initiative.", "info");
          }
          saveState();
          if (activeView === "initiatives") renderInitiatives();
          else if (activeView === "dashboard") renderDashboard();
        }
        return;
      }

      const propBtn = e.target.closest(".propose-sol-btn");
      if (propBtn) {
        const initObj = state.initiatives.find((x) => x.id === propBtn.dataset.initId);
        if (!initObj) return;
        openActionModal(
          "Propose Technical Solution",
          `
          <form id="propose-sol-form" class="stack-form">
            <p class="muted-text">Initiative: <strong>${escapeHtml(initObj.title)}</strong></p>
            <div class="form-group">
              <label for="sol-text">Your Proposed Solution / Approach</label>
              <textarea id="sol-text" class="input" rows="3" maxlength="300" required placeholder="Describe your engineering, design, or operational idea..."></textarea>
            </div>
            <button type="submit" class="btn btn-primary">Submit Proposal</button>
          </form>
        `
        );
        document.getElementById("propose-sol-form").onsubmit = (ev) => {
          ev.preventDefault();
          const user = getCurrentUser();
          const text = document.getElementById("sol-text").value.trim();
          const bad = containsBlockedWords(text);
          if (bad) {
            showToast(`Proposal rejected by moderation filter ("${bad}").`, "error");
            return;
          }
          initObj.proposals.push({ author: `${user.name} (${ROLE_META[user.role].label})`, text });
          saveState();
          closeActionModal();
          showToast("Solution proposal added!", "success");
          if (activeView === "initiatives") renderInitiatives();
        };
        return;
      }

      const pledgeBtn = e.target.closest(".industry-pledge-btn");
      if (pledgeBtn) {
        const initObj = state.initiatives.find((x) => x.id === pledgeBtn.dataset.initId);
        if (!initObj) return;
        openActionModal(
          "Pledge Industrial Expertise or Resources",
          `
          <form id="industry-pledge-form" class="stack-form">
            <p class="muted-text">Initiative: <strong>${escapeHtml(initObj.title)}</strong></p>
            <div class="form-group">
              <label for="pledge-text">Resource / Machinery / Expertise Pledge</label>
              <input type="text" id="pledge-text" class="input" maxlength="120" required placeholder="e.g., 2 excavators + 1 senior civil engineer for weekend drive" />
            </div>
            <button type="submit" class="btn btn-primary">Confirm Pledge</button>
          </form>
        `
        );
        document.getElementById("industry-pledge-form").onsubmit = (ev) => {
          ev.preventDefault();
          const user = getCurrentUser();
          const pledge = document.getElementById("pledge-text").value.trim();
          const bad = containsBlockedWords(pledge);
          if (bad) {
            showToast(`Pledge rejected by moderation filter ("${bad}").`, "error");
            return;
          }
          initObj.industryPledges.push(`${user.name}: ${pledge}`);
          saveState();
          addNotification(`${user.name} pledged resources to "${initObj.title}".`, "general");
          closeActionModal();
          showToast("Resource pledge recorded!", "success");
          if (activeView === "initiatives") renderInitiatives();
          else if (activeView === "dashboard") renderDashboard();
        };
        return;
      }

      const donateBtn = e.target.closest(".simulate-donate-btn");
      if (donateBtn) {
        const camp = state.fundingCampaigns.find((c) => c.id === donateBtn.dataset.campId);
        if (!camp) return;
        const remaining = Math.max(0, Number(camp.targetAmount || 0) - Number(camp.raisedAmount || 0));
        if (remaining <= 0) {
          renderFunding();
          showToast("This campaign has already reached its goal.", "info");
          return;
        }
        openActionModal(
          "Simulate Community Contribution",
          `
          <form id="sim-donate-form" class="stack-form">
            <div class="alert" style="background:var(--amber-soft);color:#92400e;border-color:#fde68a;">
              Demonstration only: no real money or payment gateway is connected.
            </div>
            <p><strong>${escapeHtml(camp.title)}</strong></p>
            <p class="muted-text" style="font-size:.84rem;">Remaining to goal: ${formatCurrency(remaining)}</p>
            <div class="form-group">
              <label for="sim-amount">Simulated Amount (INR)</label>
              <input type="number" id="sim-amount" class="input" min="100" max="${remaining}" step="100" value="${Math.min(1000, remaining)}" required />
            </div>
            <button type="submit" class="btn btn-primary">Confirm Contribution</button>
          </form>
        `
        );
        document.getElementById("sim-donate-form").onsubmit = (ev) => {
          ev.preventDefault();
          const user = getCurrentUser();
          const amt = Number(document.getElementById("sim-amount").value) || 0;
          const currentRemaining = Math.max(0, Number(camp.targetAmount || 0) - Number(camp.raisedAmount || 0));
          if (amt < 100 || amt > currentRemaining) {
            showToast(`Enter an amount between ₹100 and ${formatCurrency(currentRemaining)}.`, "error");
            return;
          }
          if (!Array.isArray(camp.contributions)) camp.contributions = [];
          camp.raisedAmount = Math.min(Number(camp.targetAmount), Number(camp.raisedAmount || 0) + amt);
          const timestamp = new Date().toISOString();
          camp.contributions.push({
            id: "contrib-" + Date.now(),
            userId: user.id,
            donor: `${user.name} (Simulated)`,
            amount: amt,
            date: timestamp.slice(0, 10),
            timestamp
          });
          saveState();
          addNotification(`${user.name} made a simulated contribution of ${formatCurrency(amt)} to "${camp.title}".`);
          closeActionModal();
          renderFunding();
          openActionModal(
            "Thank You for Contributing!",
            `
              <div class="card" style="text-align:center;border:0;box-shadow:none;padding:14px 4px;">
                <div class="badge badge-emerald" style="margin:0 auto 12px;">Contribution recorded</div>
                <h2 style="font-size:1.4rem;margin-bottom:8px;">Thank you!</h2>
                <p class="muted-text" style="margin-bottom:10px;">Your simulated contribution to <strong>${escapeHtml(camp.title)}</strong> has been recorded.</p>
                <div style="font-size:1.7rem;font-weight:800;color:var(--primary);margin:12px 0;">${formatCurrency(amt)}</div>
                ${Number(camp.raisedAmount) >= Number(camp.targetAmount) ? `<p class="badge badge-emerald">The campaign has reached its goal.</p>` : ""}
                <button type="button" class="btn btn-primary" id="btn-thank-you-done" style="margin:12px auto 0;">Done</button>
              </div>
            `
          );
          document.getElementById("btn-thank-you-done").onclick = closeActionModal;
          showToast(`Thank you! ${formatCurrency(amt)} contribution recorded.`, "success");
        };
        return;
      }

      if (e.target.id === "btn-open-create-petition" || e.target.id === "btn-admin-add-pet") {
        openCreatePetitionModal();
      } else if (e.target.id === "btn-new-initiative" || e.target.id === "btn-create-uni-init" || e.target.id === "btn-admin-add-init") {
        openCreateInitiativeModal();
      } else if (e.target.id === "btn-admin-add-fund") {
        openCreateFundingModal();
      } else if (e.target.closest(".delete-problem-btn")) {
        deleteProblem(e.target.closest(".delete-problem-btn").dataset.problemId);
      } else if (e.target.closest(".delete-init-btn")) {
        const user = getCurrentUser();
        const id = e.target.closest(".delete-init-btn").dataset.initId;
        const item = state.initiatives.find((i) => i.id === id);
        if (!item || !window.confirm(`Delete initiative "${item.title}"? It will be moved to the recovery bin.`)) return;
        if (item) ensureTrash().initiatives.unshift({ ...item, deletedAt: new Date().toISOString(), deletedBy: user.name });
        state.initiatives = state.initiatives.filter((i) => i.id !== id);
        saveState();
        addNotification(`${user.name} moved initiative to Recovery Bin.`, "admin");
        showToast("Initiative deleted (recoverable by Admin).", "info");
        if (activeView === "initiatives") renderInitiatives();
        else renderDashboard();
      } else if (e.target.closest(".delete-pet-btn")) {
        const user = getCurrentUser();
        const id = e.target.closest(".delete-pet-btn").dataset.petId;
        const item = state.petitions.find((p) => p.id === id);
        if (!item || !window.confirm(`Delete petition "${item.title}"? It will be moved to the recovery bin.`)) return;
        if (item) ensureTrash().petitions.unshift({ ...item, deletedAt: new Date().toISOString(), deletedBy: user.name });
        state.petitions = state.petitions.filter((p) => p.id !== id);
        saveState();
        addNotification(`${user.name} moved petition to Recovery Bin.`, "admin");
        showToast("Petition deleted (recoverable by Admin).", "info");
        if (activeView === "petitions") renderPetitions();
        else renderDashboard();
      } else if (e.target.closest(".delete-fund-btn")) {
        const user = getCurrentUser();
        const id = e.target.closest(".delete-fund-btn").dataset.campId;
        const item = state.fundingCampaigns.find((c) => c.id === id);
        if (!item || !window.confirm(`Delete funding campaign "${item.title}"? It will be moved to the recovery bin.`)) return;
        if (item) ensureTrash().fundingCampaigns.unshift({ ...item, deletedAt: new Date().toISOString(), deletedBy: user.name });
        state.fundingCampaigns = state.fundingCampaigns.filter((c) => c.id !== id);
        saveState();
        addNotification(`${user.name} moved funding campaign to Recovery Bin.`, "admin");
        showToast("Funding campaign deleted (recoverable by Admin).", "info");
        if (activeView === "funding") renderFunding();
        else renderDashboard();
      } else if (e.target.closest(".restore-item-btn")) {
        const btn = e.target.closest(".restore-item-btn");
        const bucket = btn.dataset.bucket;
        const id = btn.dataset.id;
        const t = ensureTrash();
        const item = (t[bucket] || []).find((x) => x.id === id);
        if (item) {
          const clean = { ...item };
          delete clean.deletedAt;
          delete clean.deletedBy;
          state[bucket].unshift(clean);
          t[bucket] = t[bucket].filter((x) => x.id !== id);
          saveState();
          addNotification(`Admin restored "${clean.title}" from Recovery Bin.`, "admin");
          showToast("Item restored!", "success");
          renderRecovery();
        }
      } else if (e.target.closest(".perm-delete-btn")) {
        const btn = e.target.closest(".perm-delete-btn");
        const bucket = btn.dataset.bucket;
        const id = btn.dataset.id;
        const t = ensureTrash();
        if (!window.confirm("Permanently delete this recovered item? This cannot be undone.")) return;
        t[bucket] = (t[bucket] || []).filter((x) => x.id !== id);
        saveState();
        showToast("Item permanently purged.", "info");
        renderRecovery();
      } else if (e.target.closest(".delete-comment-btn")) {
        const btn = e.target.closest(".delete-comment-btn");
        const prob = state.problems.find((p) => p.id === btn.dataset.problemId);
        const user = getCurrentUser();
        const comment = prob && prob.comments.find((c) => c.id === btn.dataset.commentId);
        if (prob && comment) {
          const ownsComment = comment.authorId === user.id || (!comment.authorId && comment.authorName === user.name);
          if (!ownsComment && user.role !== "admin") {
            showToast("You can only delete your own comments.", "error");
            return;
          }
          if (!window.confirm("Delete this comment? This action cannot be undone.")) return;
          prob.comments = prob.comments.filter((c) => c.id !== btn.dataset.commentId);
          saveState();
          showToast("Comment removed.", "success");
          openProblemModal(prob.id);
          if (activeView === "feed") renderFeed();
        }
      } else if (e.target.id === "btn-mark-all-read") {
        const user = getCurrentUser();
        const visibleIds = new Set(getVisibleNotifications().map((n) => n.id));
        state.notifications.forEach((n) => {
          if (visibleIds.has(n.id)) {
            if (!Array.isArray(n.readBy)) n.readBy = [];
            if (!Array.isArray(n.clearedBy)) n.clearedBy = [];
            if (!n.readBy.includes(user.id)) n.readBy.push(user.id);
          }
        });
        saveState();
        updateNotificationBadge();
        renderNotifications();
        showToast("Notifications marked as read for your profile.", "info");
      } else if (e.target.id === "btn-clear-read-notifications") {
        const user = getCurrentUser();
        getVisibleNotifications().forEach((notification) => {
          if (!isNotificationUnread(notification, user.id)) {
            if (!Array.isArray(notification.clearedBy)) notification.clearedBy = [];
            if (!notification.clearedBy.includes(user.id)) notification.clearedBy.push(user.id);
          }
        });
        saveState();
        updateNotificationBadge();
        renderNotifications();
        showToast("Read notifications cleared from your account.", "success");
      } else if (e.target.id === "btn-profile-switch") {
        openAuthModal("login");
      } else if (e.target.id === "btn-reset-demo-data") {
        if (!window.confirm("This will restore the shared sample problems, initiatives, petitions and campaigns for EVERY user. Continue?")) return;
        const preservedUsers = state.users.slice();
        const initial = getInitialData();
        state = initial;
        state.users = preservedUsers;
        state.currentUserId = null;
        window.communityState = state;
        StorageService.save(state);
        window.FirebaseCloud.resetSharedData(initial)
          .then(async () => {
            showToast("Shared sample data restored to defaults.", "success");
            activeFirebaseUid = null;
            await window.FirebaseCloud.getAuth().signOut();
            showLanding();
          })
          .catch((error) => {
            console.error("Shared reset failed:", error);
            showToast("Could not restore shared sample data. Check Firestore permissions.", "error");
          });
      }
    });

    // Delegated change handler for Government inline status select
    document.addEventListener("change", (e) => {
      if (e.target.classList.contains("gov-status-select")) {
        updateProblemStatus(e.target.dataset.problemId, e.target.value);
      }
    });

    // Delegated submit handler for Admin blocked-word form
    document.addEventListener("submit", (e) => {
      if (e.target.id === "admin-add-word-form") {
        e.preventDefault();
        const input = document.getElementById("admin-new-word");
        const word = input.value.trim().toLowerCase();
        if (!word) return;
        if (!state.blockedWords) state.blockedWords = [...DEFAULT_BLOCKED_WORDS];
        if (!state.blockedWords.includes(word)) {
          state.blockedWords.push(word);
          saveState();
          showToast(`Added "${word}" to moderation filter.`, "success");
        } else {
          showToast(`"${word}" is already in the filter.`, "info");
        }
        renderDashboard();
      }
    });
  }

  window.showCommUnityToast = showToast;

  window.refreshCommUnityFromCloud = function () {
    if (!state.currentUserId || !getCurrentUser()) {
      renderLanding();
      return;
    }
    renderRoleNavigation();
    updateSidebarUser();
    updateNotificationBadge();
    switchView(activeView);
  };

  document.addEventListener("DOMContentLoaded", init);
})();
