// CommUnity — Firebase Authentication + Firestore synchronization.
// Uses Firebase's compat SDK so the existing plain JavaScript app needs no build step.
(function () {
  "use strict";

  const COLLECTIONS = ["problems", "initiatives", "petitions", "fundingCampaigns", "notifications", "eLetters"];
  const META_COLLECTION = "appMeta";
  let db = null;
  let auth = null;
  let currentUid = null;
  let currentProfile = null;
  let ready = false;
  let saveTimer = null;
  let applyingRemote = false;
  let unsubs = [];
  let shadow = Object.create(null);
  let metaShadow = "";
  let profileShadow = "";

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function sanitizeImageFields(value) {
    if (Array.isArray(value)) return value.map(sanitizeImageFields);
    if (!value || typeof value !== "object") return value;
    const result = {};
    Object.keys(value).forEach((key) => {
      const field = value[key];
      if (key === "image" && typeof field === "string" && field.startsWith("data:image/")) {
        result.image = (window.CATEGORY_IMAGES && (window.CATEGORY_IMAGES[value.category] || window.CATEGORY_IMAGES.Other)) || "assets/other-generic.svg";
        result.imageLocalOnly = true;
      } else {
        result[key] = sanitizeImageFields(field);
      }
    });
    return result;
  }

  function cleanProfile(profile) {
    return {
      id: profile.id,
      name: profile.name,
      email: profile.email,
      role: profile.role,
      detail: profile.detail || "",
      field: profile.field || null,
      authUid: profile.authUid || currentUid || null,
      createdAt: profile.createdAt || new Date().toISOString()
    };
  }

  function setMessage(message, type) {
    if (typeof window.showCommUnityToast === "function") window.showCommUnityToast(message, type || "info");
    else console.info(message);
  }

  function refreshVisibleView() {
    if (applyingRemote) return;
    if (!window.document) return;
    const active = document.activeElement;
    if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return;
    if (!document.getElementById("landing-view")?.classList.contains("hidden")) {
      if (typeof window.refreshCommUnityFromCloud === "function") window.refreshCommUnityFromCloud();
      return;
    }
    if (document.querySelector(".modal-backdrop:not(.hidden)")) return;
    if (typeof window.refreshCommUnityFromCloud === "function") window.refreshCommUnityFromCloud();
  }

  function mergeProfiles(profileDocs) {
    const defaults = (typeof getInitialData === "function" ? getInitialData().users : [])
      .map(({ password, ...user }) => user);
    const byId = new Map(defaults.map((user) => [user.id, user]));
    profileDocs.forEach((profile) => {
      if (profile && profile.id) byId.set(profile.id, profile);
    });
    return Array.from(byId.values());
  }

  async function ensureSeedData() {
    const markerRef = db.collection(META_COLLECTION).doc("bootstrap");
    const marker = await markerRef.get();
    if (marker.exists) return;

    const initial = getInitialData();
    const batch = db.batch();
    COLLECTIONS.forEach((name) => {
      (initial[name] || []).forEach((item) => {
        if (item && item.id) {
          batch.set(db.collection(name).doc(String(item.id)), sanitizeImageFields(item));
        }
      });
    });
    batch.set(db.collection(META_COLLECTION).doc("state"), {
      blockedWords: initial.blockedWords || [],
      trash: initial.trash || { problems: [], initiatives: [], petitions: [], fundingCampaigns: [] }
    });
    batch.set(markerRef, { version: 1, createdAt: new Date().toISOString() });
    await batch.commit();
  }

  function applyCollectionSnapshot(name, snapshot) {
    const docs = [];
    const nextShadow = new Map();
    snapshot.forEach((doc) => {
      const item = doc.data();
      if (!item.id) item.id = doc.id;
      docs.push(item);
      nextShadow.set(doc.id, JSON.stringify(item));
    });

    applyingRemote = true;
    const existing = window.communityState && window.communityState[name] || [];
    // Keep an uploaded data-URL photo in the submitting browser only. Cloud copies
    // intentionally contain the category illustration until image hosting is added.
    if (name === "problems") {
      docs.forEach((remoteProblem) => {
        const local = existing.find((problem) => problem.id === remoteProblem.id);
        if (local && typeof local.image === "string" && local.image.startsWith("data:image/")) {
          // Keep the locally uploaded photo on the device that selected it.
          remoteProblem.image = local.image;
        } else if (window.CATEGORY_IMAGES && window.CATEGORY_IMAGES[remoteProblem.category]) {
          // Replace older built-in SVG placeholders with the newly supplied category stock image.
          const currentImage = String(remoteProblem.image || "");
          if (!currentImage || currentImage.startsWith("assets/") || currentImage.startsWith("data:image/")) {
            remoteProblem.image = window.CATEGORY_IMAGES[remoteProblem.category];
          }
        }
      });
    }
    window.communityState[name] = docs;
    shadow[name] = nextShadow;
    applyingRemote = false;
    refreshVisibleView();
  }

  function applyProfilesSnapshot(snapshot) {
    const profiles = [];
    snapshot.forEach((doc) => {
      const profile = doc.data();
      profile.authUid = doc.id;
      profiles.push(profile);
    });
    applyingRemote = true;
    window.communityState.users = mergeProfiles(profiles);
    profileShadow = JSON.stringify(profiles);
    applyingRemote = false;
    refreshVisibleView();
  }

  function subscribeToData() {
    unsubs.forEach((unsubscribe) => unsubscribe());
    unsubs = [];

    const firstReads = [];
    COLLECTIONS.forEach((name) => {
      firstReads.push(new Promise((resolve, reject) => {
        let first = true;
        const unsubscribe = db.collection(name).onSnapshot((snapshot) => {
          applyCollectionSnapshot(name, snapshot);
          if (first) { first = false; resolve(); }
        }, reject);
        unsubs.push(unsubscribe);
      }));
    });

    firstReads.push(new Promise((resolve, reject) => {
      let first = true;
      const unsubscribe = db.collection("profiles").onSnapshot((snapshot) => {
        applyProfilesSnapshot(snapshot);
        if (first) { first = false; resolve(); }
      }, reject);
      unsubs.push(unsubscribe);
    }));

    firstReads.push(new Promise((resolve, reject) => {
      let first = true;
      const unsubscribe = db.collection(META_COLLECTION).doc("state").onSnapshot((snapshot) => {
        if (snapshot.exists) {
          const data = snapshot.data();
          applyingRemote = true;
          window.communityState.blockedWords = data.blockedWords || [];
          window.communityState.trash = data.trash || { problems: [], initiatives: [], petitions: [], fundingCampaigns: [] };
          metaShadow = JSON.stringify({ blockedWords: window.communityState.blockedWords, trash: window.communityState.trash });
          applyingRemote = false;
          refreshVisibleView();
        }
        if (first) { first = false; resolve(); }
      }, reject);
      unsubs.push(unsubscribe);
    }));

    return Promise.all(firstReads);
  }

  async function connect(uid, profile) {
    currentUid = uid;
    currentProfile = cleanProfile({ ...profile, authUid: uid });
    await ensureSeedData();
    await subscribeToData();
    ready = true;
    await saveProfile(currentProfile);
    setMessage("Connected to shared CommUnity data.", "success");
  }

  async function saveProfile(profile) {
    if (!currentUid || !profile || profile.role === "admin") return;
    const safe = cleanProfile({ ...profile, authUid: currentUid });
    await db.collection("profiles").doc(currentUid).set(safe, { merge: true });
    profileShadow = JSON.stringify(safe);
  }

  async function flushSave() {
    clearTimeout(saveTimer);
    saveTimer = null;
    if (!ready || !currentUid || applyingRemote) return;
    const state = window.communityState;
    const batch = db.batch();
    let writes = 0;

    COLLECTIONS.forEach((name) => {
      const items = Array.isArray(state[name]) ? state[name] : [];
      const current = new Map();
      items.forEach((item) => {
        if (!item || !item.id) return;
        const safe = sanitizeImageFields(item);
        const id = String(safe.id);
        current.set(id, safe);
        const serialized = JSON.stringify(safe);
        if (!shadow[name] || shadow[name].get(id) !== serialized) {
          batch.set(db.collection(name).doc(id), safe);
          writes += 1;
        }
      });
      (shadow[name] || new Map()).forEach((_, id) => {
        if (!current.has(id)) {
          batch.delete(db.collection(name).doc(id));
          writes += 1;
        }
      });
    });

    const meta = {
      blockedWords: state.blockedWords || [],
      trash: state.trash || { problems: [], initiatives: [], petitions: [], fundingCampaigns: [] }
    };
    const metaSerialized = JSON.stringify(meta);
    if (metaSerialized !== metaShadow) {
      batch.set(db.collection(META_COLLECTION).doc("state"), meta);
      writes += 1;
    }

    const activeUser = (state.users || []).find((user) => user.id === state.currentUserId);
    if (activeUser && currentProfile && activeUser.role !== "admin") {
      const safeProfile = cleanProfile({ ...activeUser, authUid: currentUid });
      const serializedProfile = JSON.stringify(safeProfile);
      if (serializedProfile !== profileShadow) {
        batch.set(db.collection("profiles").doc(currentUid), safeProfile, { merge: true });
        writes += 1;
      }
    }

    if (!writes) return;
    try {
      await batch.commit();
      COLLECTIONS.forEach((name) => {
        const next = new Map();
        (state[name] || []).forEach((item) => {
          if (item && item.id) {
            const safe = sanitizeImageFields(item);
            next.set(String(safe.id), JSON.stringify(safe));
          }
        });
        shadow[name] = next;
      });
      metaShadow = metaSerialized;
      if (activeUser && activeUser.role !== "admin") profileShadow = JSON.stringify(cleanProfile({ ...activeUser, authUid: currentUid }));
    } catch (error) {
      console.error("Firestore save failed:", error);
      setMessage("Cloud save failed. Check your connection and Firestore rules.", "error");
    }
  }

  function queueSave(state) {
    if (!ready || !currentUid || applyingRemote) return;
    window.communityState = state;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flushSave, 250);
  }

  async function resetSharedData(initial) {
    if (!ready || !currentUid) throw new Error("Sign in before restoring shared data.");
    const names = COLLECTIONS;
    for (const name of names) {
      const snapshot = await db.collection(name).get();
      let batch = db.batch();
      let count = 0;
      snapshot.forEach((doc) => {
        batch.delete(doc.ref);
        count += 1;
      });
      if (count) await batch.commit();
    }
    const batch = db.batch();
    names.forEach((name) => {
      (initial[name] || []).forEach((item) => batch.set(db.collection(name).doc(String(item.id)), sanitizeImageFields(item)));
    });
    const meta = { blockedWords: initial.blockedWords || [], trash: initial.trash || {} };
    batch.set(db.collection(META_COLLECTION).doc("state"), meta);
    await batch.commit();
    metaShadow = JSON.stringify(meta);
  }

  function initialize() {
    if (!window.firebase || !window.COMMUNITY_FIREBASE_CONFIG) {
      throw new Error("Firebase SDK or configuration is missing. Check the script tags and firebase-config.js.");
    }
    if (!firebase.apps.length) firebase.initializeApp(window.COMMUNITY_FIREBASE_CONFIG);
    auth = firebase.auth();
    db = firebase.firestore();
    return { auth, db };
  }

  window.FirebaseCloud = {
    initialize,
    connect,
    queueSave,
    saveProfile,
    resetSharedData,
    flush: flushSave,
    getAuth: () => auth,
    isReady: () => ready,
    isApplyingRemote: () => applyingRemote,
    disconnectListeners: () => {
      unsubs.forEach((unsubscribe) => unsubscribe());
      unsubs = [];
      ready = false;
      currentUid = null;
      currentProfile = null;
      clearTimeout(saveTimer);
    }
  };
})();
