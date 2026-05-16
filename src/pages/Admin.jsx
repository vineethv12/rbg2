import { useState, useEffect, useRef } from "react";
import {
  Upload, Trash2, LogOut, Image, Plus, AlertCircle, CheckCircle,
  Loader2, Eye, Calendar, Tag, Video, Play, Film, Trophy, Edit2, X, ChevronDown,
  Inbox, Phone, Mail, MapPin, MessageSquare, Filter, RefreshCw,
  LayoutGrid, Camera, Users,
} from "lucide-react";

const API_BASE = "/api";

async function safeJson(res) {
  const text = await res.text();
  try { return JSON.parse(text); } catch {
    if (text.trimStart().startsWith("<")) {
      throw new Error("PHP server not responding — make sure XAMPP Apache is running and your database is set up.");
    }
    throw new Error("Server returned an invalid response.");
  }
}

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 10 }, (_, i) => CURRENT_YEAR - i);

const STATUS_OPTIONS = [
  { value: "open",   label: "Registrations Open" },
  { value: "soon",   label: "Coming Soon" },
  { value: "early",  label: "Early Bird Open" },
  { value: "closed", label: "Closed" },
];

const STATUS_COLORS = {
  open:   "bg-red-500/20 text-red-300 border-red-400/30",
  soon:   "bg-blue-500/20 text-blue-300 border-blue-400/30",
  early:  "bg-green-500/20 text-green-300 border-green-400/30",
  closed: "bg-white/10 text-white/40 border-white/20",
};

const MONTHS_LIST = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

function formatDateDisplay(dateStr) {
  if (!dateStr) return null;
  try {
    return new Date(dateStr + "T00:00:00").toLocaleDateString("en-IN", {
      day: "numeric", month: "short", year: "numeric",
    });
  } catch { return dateStr; }
}

function DatePickerButton({ value, onChange, placeholder, min, max }) {
  const inputRef = useRef(null);
  const open = () => {
    if (!inputRef.current) return;
    try {
      if (typeof inputRef.current.showPicker === "function") {
        inputRef.current.showPicker();
      } else {
        inputRef.current.click();
      }
    } catch {
      inputRef.current.click();
    }
  };
  const clear = (e) => {
    e.stopPropagation();
    onChange({ target: { type: "date", value: "" } });
  };
  return (
    <div className="relative">
      <button
        type="button"
        onClick={open}
        className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm text-left transition-colors ${
          value
            ? "bg-secondary/10 border-secondary/40 text-white hover:border-secondary/60"
            : "bg-white/5 border-white/15 text-white/40 hover:border-white/30"
        }`}
      >
        <Calendar className="h-3.5 w-3.5 text-secondary flex-shrink-0" />
        <span className="flex-1">{value ? formatDateDisplay(value) : placeholder}</span>
        {value
          ? <X className="h-3.5 w-3.5 text-white/40 hover:text-white flex-shrink-0" onClick={clear} />
          : <ChevronDown className="h-3.5 w-3.5 text-white/30 flex-shrink-0" />
        }
      </button>
      <input
        ref={inputRef}
        type="date"
        value={value || ""}
        onChange={onChange}
        min={min}
        max={max}
        tabIndex={-1}
        style={{ position: "absolute", opacity: 0, pointerEvents: "none", width: 1, height: 1, top: 0, left: 0 }}
      />
    </div>
  );
}

function deriveRange(startStr, endStr) {
  if (!endStr) return "";
  const end   = new Date(endStr   + "T00:00:00");
  const start = startStr ? new Date(startStr + "T00:00:00") : null;
  const endDay  = end.getDate();
  const endYear = end.getFullYear();
  if (start && start.getFullYear() === endYear && start.getMonth() === end.getMonth()) {
    return `to ${endDay}, ${endYear}`;
  }
  return `to ${MONTHS_LIST[end.getMonth()]} ${endDay}, ${endYear}`;
}

const BLANK_EVENT = {
  id: 0,
  event_date: "", event_end_date: "",
  month: "", day: "", date_range: "", badge: "",
  status_label: "Coming Soon", status_type: "soon",
  title: "Rabbi Global Academy", subtitle: "", description: "",
  venue: "", format: "", participants: "",
  register_url: "", register_label: "Register Now",
  brochure_url: "",
  deadline: "", is_active: true,
};

function Alert({ type, message }) {
  if (!message) return null;
  const styles = {
    error:   "bg-red-500/10 border-red-400/40 text-red-300",
    success: "bg-green-500/10 border-green-400/40 text-green-300",
  };
  const Icon = type === "success" ? CheckCircle : AlertCircle;
  return (
    <div className={`flex items-start gap-3 p-3 rounded-xl border text-sm ${styles[type]}`}>
      <Icon className="h-4 w-4 mt-0.5 flex-shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function Admin() {
  const [password, setPassword]         = useState("");
  const [authed, setAuthed]             = useState(() => !!sessionStorage.getItem("rga_admin"));
  const [loginError, setLoginError]     = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // login view: 'login' | 'forgot' | 'sent' | 'reset'
  const [loginView, setLoginView]       = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("token") ? "reset" : "login";
  });
  const [fpEmail, setFpEmail]           = useState("");
  const [fpLoading, setFpLoading]       = useState(false);
  const [fpError, setFpError]           = useState("");
  const [rpToken]                       = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("token") || "";
  });
  const [rpPassword, setRpPassword]     = useState("");
  const [rpConfirm, setRpConfirm]       = useState("");
  const [rpLoading, setRpLoading]       = useState(false);
  const [rpError, setRpError]           = useState("");
  const [rpSuccess, setRpSuccess]       = useState("");

  // top-level section
  const [section, setSection]           = useState("gallery");
  const [homeSubTab, setHomeSubTab]     = useState("hero");

  // ── Gallery state ─────────────────────────────────────────────────────────
  const [images, setImages]             = useState([]);
  const [loadingImgs, setLoadingImgs]   = useState(false);
  const [fetchError, setFetchError]     = useState("");
  const [uploadMode, setUploadMode]     = useState("year");
  const [year, setYear]                 = useState(CURRENT_YEAR);
  const [customCategory, setCustomCategory] = useState("");
  const [caption, setCaption]           = useState("");
  const [file, setFile]                 = useState(null);
  const [fileIsVideo, setFileIsVideo]   = useState(false);
  const [preview, setPreview]           = useState(null);
  const [uploading, setUploading]       = useState(false);
  const [uploadMsg, setUploadMsg]       = useState({ type: "", text: "" });
  const [deletingId, setDeletingId]     = useState(null);
  const [listTab, setListTab]           = useState("year");
  const fileRef = useRef();

  // ── Home Images state ─────────────────────────────────────────────────────
  const [homeData, setHomeData]     = useState({ hero: [], gallery: [], awards: [], founders: [] });
  const [hLoadingImgs, setHLoadingImgs] = useState(false);
  const [hFetchError, setHFetchError]   = useState("");
  const [hCaption, setHCaption]         = useState("");
  const [hFile, setHFile]               = useState(null);
  const [hPreview, setHPreview]         = useState(null);
  const [hUploading, setHUploading]     = useState(false);
  const [hUploadMsg, setHUploadMsg]     = useState({ type: "", text: "" });
  const [hDeletingId, setHDeletingId]   = useState(null);
  const hFileRef = useRef();

  // ── Enquiries state ───────────────────────────────────────────────────────
  const [enquiries, setEnquiries]               = useState([]);
  const [loadingEnq, setLoadingEnq]             = useState(false);
  const [enqFetchError, setEnqFetchError]       = useState("");
  const [enqFilterProgram, setEnqFilterProgram] = useState("");
  const [enqFilterStatus, setEnqFilterStatus]   = useState("");
  const [enqFilterFrom, setEnqFilterFrom]       = useState("");
  const [enqFilterTo, setEnqFilterTo]           = useState("");
  const [enqUpdatingId, setEnqUpdatingId]       = useState(null);
  const [expandedEnq, setExpandedEnq]           = useState(null);

  // ── Events state ──────────────────────────────────────────────────────────
  const [events, setEvents]             = useState([]);
  const [loadingEvts, setLoadingEvts]   = useState(false);
  const [evtFetchError, setEvtFetchError] = useState("");
  const [evtForm, setEvtForm]           = useState(BLANK_EVENT);
  const [evtSaving, setEvtSaving]       = useState(false);
  const [evtMsg, setEvtMsg]             = useState({ type: "", text: "" });
  const [deletingEvtId, setDeletingEvtId] = useState(null);
  const [editingEvt, setEditingEvt]     = useState(false);
  const [brochureMode, setBrochureMode] = useState("url");
  const [brochureFile, setBrochureFile] = useState(null);
  const brochureFileRef = useRef();
  const evtFormRef = useRef();

  const storedPw = () => sessionStorage.getItem("rga_admin") || "";

  // ── Auth ─────────────────────────────────────────────────────────────────
  async function handleLogin(e) {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError("");
    try {
      const res = await fetch(`${API_BASE}/auth.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const raw = await res.text();
      let data = {}; try { data = JSON.parse(raw); } catch (_) {}
      if (res.status === 401) throw new Error("Wrong password");
      if (!res.ok) throw new Error(data.error || `Server error ${res.status}`);
      sessionStorage.setItem("rga_admin", password);
      setAuthed(true);
    } catch (err) { setLoginError(err.message); }
    finally { setLoginLoading(false); }
  }

  function handleLogout() {
    sessionStorage.removeItem("rga_admin");
    setAuthed(false);
    setPassword("");
  }

  async function handleForgotPassword(e) {
    e.preventDefault();
    setFpLoading(true);
    setFpError("");
    try {
      const res  = await fetch(`${API_BASE}/forgot_password.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: fpEmail }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Request failed");
      setLoginView("sent");
    } catch (err) {
      setFpError(err.message);
    } finally {
      setFpLoading(false);
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    setRpError("");
    if (rpPassword !== rpConfirm) {
      setRpError("Passwords do not match.");
      return;
    }
    if (rpPassword.length < 6) {
      setRpError("Password must be at least 6 characters.");
      return;
    }
    setRpLoading(true);
    try {
      const res  = await fetch(`${API_BASE}/reset_password.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: rpToken, newPassword: rpPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Reset failed");
      setRpSuccess("Password updated! You can now sign in with your new password.");
      window.history.replaceState({}, "", "/admin");
    } catch (err) {
      setRpError(err.message);
    } finally {
      setRpLoading(false);
    }
  }

  // ── Enquiries: load ───────────────────────────────────────────────────────
  async function loadEnquiries(filters = {}) {
    setLoadingEnq(true); setEnqFetchError("");
    try {
      const params = new URLSearchParams();
      if (filters.program)   params.set("program",   filters.program);
      if (filters.status)    params.set("status",    filters.status);
      if (filters.date_from) params.set("date_from", filters.date_from);
      if (filters.date_to)   params.set("date_to",   filters.date_to);
      const res = await fetch(`${API_BASE}/enquiries.php?${params}`, {
        headers: { "X-Admin-Password": storedPw() },
      });
      const data = await safeJson(res);
      if (!res.ok || data.error) throw new Error(data.error || "Failed to load enquiries");
      setEnquiries(Array.isArray(data) ? data : []);
    } catch (err) { setEnqFetchError(err.message); }
    finally { setLoadingEnq(false); }
  }

  async function handleEnquiryStatus(id, status) {
    setEnqUpdatingId(id);
    try {
      const res = await fetch(`${API_BASE}/enquiries.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Admin-Password": storedPw() },
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Update failed");
      setEnquiries(prev => prev.map(e => e.id === id ? { ...e, status } : e));
    } catch (err) { alert("Update failed: " + err.message); }
    finally { setEnqUpdatingId(null); }
  }

  function applyEnqFilters() {
    loadEnquiries({
      program:   enqFilterProgram,
      status:    enqFilterStatus,
      date_from: enqFilterFrom,
      date_to:   enqFilterTo,
    });
  }

  // ── Gallery: load images ──────────────────────────────────────────────────
  async function loadImages() {
    setLoadingImgs(true); setFetchError("");
    try {
      const res = await fetch(`${API_BASE}/gallery.php`);
      const data = await safeJson(res);
      if (!res.ok || data.error) throw new Error(data.error || "Failed to load images");
      let flat = [];
      if (Array.isArray(data)) {
        flat = data.flatMap(g => (g.items || g.images || []).map(img => ({ ...img, display_type: "year" })));
      } else {
        const yFlat = (data.year_groups || []).flatMap(g => (g.items || g.images || []).map(img => ({ ...img, display_type: "year" })));
        const cFlat = (data.category_groups || []).flatMap(g => (g.items || g.images || []).map(img => ({ ...img, display_type: "category" })));
        flat = [...yFlat, ...cFlat];
      }
      setImages(flat);
    } catch (err) { setFetchError(err.message); }
    finally { setLoadingImgs(false); }
  }

  // ── Events: load ─────────────────────────────────────────────────────────
  async function loadEvents() {
    setLoadingEvts(true); setEvtFetchError("");
    try {
      const res = await fetch(`${API_BASE}/events.php`, {
        headers: { "X-Admin-Password": storedPw() },
      });
      const data = await safeJson(res);
      if (!res.ok || data.error) throw new Error(data.error || "Failed to load events");
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) { setEvtFetchError(err.message); }
    finally { setLoadingEvts(false); }
  }

  useEffect(() => {
    if (authed) { loadImages(); loadEvents(); loadEnquiries(); loadHomeImages(); }
  }, [authed]);

  // ── Gallery: file picker ──────────────────────────────────────────────────
  function handleFileChange(e) {
    const f = e.target.files[0]; if (!f) return;
    const isVid = f.type.startsWith("video/");
    setFile(f); setFileIsVideo(isVid); setPreview(URL.createObjectURL(f));
  }

  // ── Gallery: upload ───────────────────────────────────────────────────────
  async function handleUpload(e) {
    e.preventDefault();
    if (!file) { setUploadMsg({ type: "error", text: "Please select a photo or video" }); return; }
    if (uploadMode === "category" && !customCategory.trim()) {
      setUploadMsg({ type: "error", text: "Please enter a category name" }); return;
    }
    setUploading(true); setUploadMsg({ type: "", text: "" });
    const fd = new FormData();
    fd.append("image", file);
    fd.append("display_type", uploadMode);
    fd.append("caption", caption || "Gallery Item");
    fd.append(uploadMode === "year" ? "year" : "category", uploadMode === "year" ? year : customCategory.trim());
    if (uploadMode === "year") fd.append("category", "General");
    try {
      const res = await fetch(`${API_BASE}/upload.php`, { method: "POST", headers: { "X-Admin-Password": storedPw() }, body: fd });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Upload failed");
      setUploadMsg({ type: "success", text: `${fileIsVideo ? "Video" : "Photo"} uploaded!` });
      setFile(null); setPreview(null); setFileIsVideo(false); setCaption(""); setCustomCategory("");
      if (fileRef.current) fileRef.current.value = "";
      await loadImages();
    } catch (err) { setUploadMsg({ type: "error", text: err.message }); }
    finally { setUploading(false); }
  }

  // ── Gallery: delete ───────────────────────────────────────────────────────
  async function handleDelete(id) {
    if (!window.confirm("Delete this item? Cannot be undone.")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`${API_BASE}/delete.php`, { method: "POST", headers: { "Content-Type": "application/json", "X-Admin-Password": storedPw() }, body: JSON.stringify({ id }) });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Delete failed");
      setImages(prev => prev.filter(img => img.id !== id));
    } catch (err) { alert("Delete failed: " + err.message); }
    finally { setDeletingId(null); }
  }

  // ── Events: save (create or update) ──────────────────────────────────────
  async function handleEvtSave(e) {
    e.preventDefault();
    if (!evtForm.event_date) {
      setEvtMsg({ type: "error", text: "Start date is required." }); return;
    }
    if (!evtForm.title.trim()) {
      setEvtMsg({ type: "error", text: "Title is required." }); return;
    }
    if (!evtForm.subtitle.trim()) {
      setEvtMsg({ type: "error", text: "Subtitle is required." }); return;
    }
    if (!evtForm.description.trim()) {
      setEvtMsg({ type: "error", text: "Description is required." }); return;
    }
    if (!evtForm.venue.trim()) {
      setEvtMsg({ type: "error", text: "Venue is required." }); return;
    }
    if (!evtForm.format.trim()) {
      setEvtMsg({ type: "error", text: "Format is required." }); return;
    }
    if (evtForm.event_end_date && evtForm.event_end_date < evtForm.event_date) {
      setEvtMsg({ type: "error", text: "End date cannot be before the start date." }); return;
    }
    if (evtForm.deadline && evtForm.deadline > evtForm.event_date) {
      setEvtMsg({ type: "error", text: "Registration deadline must be on or before the start date." }); return;
    }
    const urlRx = /^https?:\/\/.+/;
    if (evtForm.register_url && !urlRx.test(evtForm.register_url.trim())) {
      setEvtMsg({ type: "error", text: "Register URL must start with http:// or https://" }); return;
    }
    if (brochureMode === "url" && evtForm.brochure_url &&
        !urlRx.test(evtForm.brochure_url.trim()) &&
        !evtForm.brochure_url.trim().startsWith("/uploads/")) {
      setEvtMsg({ type: "error", text: "Brochure URL must start with http:// or https://" }); return;
    }
    setEvtSaving(true); setEvtMsg({ type: "", text: "" });
    let brochureUrlFinal = evtForm.brochure_url;
    if (brochureMode === "file" && brochureFile) {
      try {
        const fd = new FormData();
        fd.append("file", brochureFile);
        const bRes = await fetch(`${API_BASE}/brochure_upload.php`, {
          method: "POST",
          headers: { "X-Admin-Password": storedPw() },
          body: fd,
        });
        const bData = await bRes.json();
        if (!bRes.ok || bData.error) throw new Error(bData.error || "Brochure upload failed");
        brochureUrlFinal = bData.url;
      } catch (err) {
        setEvtMsg({ type: "error", text: "Brochure upload failed: " + err.message });
        setEvtSaving(false); return;
      }
    }
    const { event_end_date: _end, ...payload } = evtForm;
    try {
      const res = await fetch(`${API_BASE}/event_save.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Admin-Password": storedPw() },
        body: JSON.stringify({ ...payload, brochure_url: brochureUrlFinal, is_active: evtForm.is_active ? 1 : 0 }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Save failed");
      setEvtMsg({ type: "success", text: evtForm.id > 0 ? "Event updated!" : "Event created!" });
      setEvtForm(BLANK_EVENT); setEditingEvt(false);
      setBrochureMode("url"); setBrochureFile(null);
      await loadEvents();
    } catch (err) { setEvtMsg({ type: "error", text: err.message }); }
    finally { setEvtSaving(false); }
  }

  // ── Home Images: load ─────────────────────────────────────────────────────
  async function loadHomeImages() {
    setHLoadingImgs(true); setHFetchError("");
    try {
      const res = await fetch(`${API_BASE}/home_images.php`);
      const data = await safeJson(res);
      if (!res.ok || data.error) throw new Error(data.error || "Failed to load home images");
      setHomeData({ hero: data.hero || [], gallery: data.gallery || [], awards: data.awards || [], founders: data.founders || [] });
    } catch (err) { setHFetchError(err.message); }
    finally { setHLoadingImgs(false); }
  }

  function handleHFileChange(e) {
    const f = e.target.files[0]; if (!f) return;
    setHFile(f); setHPreview(URL.createObjectURL(f));
  }

  async function handleHomeUpload(e, sectionKey) {
    e.preventDefault();
    if (!hFile) { setHUploadMsg({ type: "error", text: "Please select an image" }); return; }
    setHUploading(true); setHUploadMsg({ type: "", text: "" });
    const fd = new FormData();
    fd.append("image", hFile);
    fd.append("section", sectionKey);
    fd.append("caption", hCaption || "");
    try {
      const res = await fetch(`${API_BASE}/home_images.php`, { method: "POST", headers: { "X-Admin-Password": storedPw() }, body: fd });
      let data = {}; try { data = await res.json(); } catch (_) {}
      if (!res.ok || data.error) throw new Error(data.error || "Upload failed");
      setHUploadMsg({ type: "success", text: "Image uploaded!" });
      setHFile(null); setHPreview(null); setHCaption("");
      if (hFileRef.current) hFileRef.current.value = "";
      await loadHomeImages();
    } catch (err) { setHUploadMsg({ type: "error", text: err.message }); }
    finally { setHUploading(false); }
  }

  async function handleHomeDelete(id) {
    if (!window.confirm("Delete this image? Cannot be undone.")) return;
    setHDeletingId(id);
    try {
      const res = await fetch(`${API_BASE}/home_images.php?id=${id}`, { method: "DELETE", headers: { "X-Admin-Password": storedPw() } });
      let data = {}; try { data = await res.json(); } catch (_) {}
      if (!res.ok || data.error) throw new Error(data.error || "Delete failed");
      setHomeData(prev => ({
        hero:     prev.hero.filter(i => i.id !== id),
        gallery:  prev.gallery.filter(i => i.id !== id),
        awards:   prev.awards.filter(i => i.id !== id),
        founders: prev.founders.filter(i => i.id !== id),
      }));
    } catch (err) { alert("Delete failed: " + err.message); }
    finally { setHDeletingId(null); }
  }

  // ── Events: delete ────────────────────────────────────────────────────────
  async function handleEvtDelete(id) {
    if (!window.confirm("Delete this event? Cannot be undone.")) return;
    setDeletingEvtId(id);
    try {
      const res = await fetch(`${API_BASE}/event_delete.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Admin-Password": storedPw() },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Delete failed");
      setEvents(prev => prev.filter(ev => ev.id !== id));
      if (evtForm.id === id) { setEvtForm(BLANK_EVENT); setEditingEvt(false); }
    } catch (err) { alert("Delete failed: " + err.message); }
    finally { setDeletingEvtId(null); }
  }

  function startEditEvent(ev) {
    const n = v => (v === null || v === undefined) ? "" : v;
    setEvtForm({
      ...BLANK_EVENT, ...ev,
      is_active:    Number(ev.is_active) === 1,
      event_end_date: "",
      deadline:     n(ev.deadline),
      brochure_url: n(ev.brochure_url),
      venue:        n(ev.venue),
      format:       n(ev.format),
      participants: n(ev.participants),
      register_url: n(ev.register_url),
      register_label: ev.register_label || "Register Now",
      description:  n(ev.description),
      badge:        n(ev.badge),
    });
    setBrochureMode("url");
    setBrochureFile(null);
    setEditingEvt(true);
    setEvtMsg({ type: "", text: "" });
    setTimeout(() => evtFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  function cancelEditEvent() {
    setEvtForm(BLANK_EVENT); setEditingEvt(false); setEvtMsg({ type: "", text: "" });
    setBrochureMode("url"); setBrochureFile(null);
  }

  function evtField(key) {
    return e => setEvtForm(prev => ({ ...prev, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  }

  function handleStatusType(e) {
    const val = e.target.value;
    const label = STATUS_OPTIONS.find(s => s.value === val)?.label || val;
    setEvtForm(prev => ({ ...prev, status_type: val, status_label: label }));
  }

  function handleStartDate(e) {
    const val = e.target.value;
    if (!val) { setEvtForm(prev => ({ ...prev, event_date: "", month: "", day: "", deadline: "" })); return; }
    const d = new Date(val + "T00:00:00");
    const month = MONTHS_LIST[d.getMonth()];
    const day   = String(d.getDate());
    setEvtForm(prev => ({
      ...prev, event_date: val, month, day,
      date_range: prev.event_end_date ? deriveRange(val, prev.event_end_date) : prev.date_range,
      deadline: prev.deadline && prev.deadline > val ? "" : prev.deadline,
    }));
  }

  function handleEndDate(e) {
    const val = e.target.value;
    if (!val) { setEvtForm(prev => ({ ...prev, event_end_date: "", date_range: "" })); return; }
    setEvtForm(prev => ({
      ...prev, event_end_date: val,
      date_range: deriveRange(prev.event_date || val, val),
    }));
  }

  // ── Login screen ─────────────────────────────────────────────────────────
  if (!authed) {
    const bgStyle = { background: "linear-gradient(135deg, #0b1e38 0%, #142d50 55%, #0f2340 100%)" };
    const inputCls = "w-full bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white placeholder-white/30 text-sm focus:outline-none focus:border-secondary/60 transition-colors";
    const labelCls = "block text-xs font-semibold text-white/60 uppercase tracking-widest mb-2";

    const Header = ({ title, sub }) => (
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-secondary/15 border border-secondary/30 mb-4">
          <Film className="h-8 w-8 text-secondary" />
        </div>
        <h1 className="text-2xl font-bold text-white">{title}</h1>
        <p className="text-white/50 text-sm mt-1">{sub}</p>
      </div>
    );

    // ── Step: set new password (token in URL) ────────────────────────────
    if (loginView === "reset") {
      return (
        <div className="min-h-screen flex items-center justify-center p-4" style={bgStyle}>
          <div className="w-full max-w-sm">
            <Header title="Set New Password" sub="Rabbi Global Academy" />
            {rpSuccess ? (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4 backdrop-blur-sm text-center">
                <Alert type="success" message={rpSuccess} />
                <button onClick={() => setLoginView("login")}
                  className="w-full bg-secondary text-primary font-bold py-3 rounded-xl hover:bg-secondary/90 transition-colors mt-2">
                  Back to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleResetPassword} className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4 backdrop-blur-sm">
                <div>
                  <label className={labelCls}>New Password</label>
                  <input type="password" value={rpPassword} onChange={e => setRpPassword(e.target.value)}
                    placeholder="At least 6 characters" required className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Confirm Password</label>
                  <input type="password" value={rpConfirm} onChange={e => setRpConfirm(e.target.value)}
                    placeholder="Repeat new password" required className={inputCls} />
                </div>
                {rpError && <Alert type="error" message={rpError} />}
                <button type="submit" disabled={rpLoading}
                  className="w-full flex items-center justify-center gap-2 bg-secondary text-primary font-bold py-3 rounded-xl hover:bg-secondary/90 transition-colors disabled:opacity-60">
                  {rpLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {rpLoading ? "Saving..." : "Update Password"}
                </button>
                <button type="button" onClick={() => setLoginView("forgot")}
                  className="w-full text-white/40 hover:text-white/70 text-xs text-center transition-colors">
                  Request a new reset link
                </button>
              </form>
            )}
          </div>
        </div>
      );
    }

    // ── Step: check your inbox ───────────────────────────────────────────
    if (loginView === "sent") {
      return (
        <div className="min-h-screen flex items-center justify-center p-4" style={bgStyle}>
          <div className="w-full max-w-sm">
            <Header title="Check Your Inbox" sub="Rabbi Global Academy" />
            <div className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4 backdrop-blur-sm text-center">
              <p className="text-white/70 text-sm leading-relaxed">
                If that email matches our records, a reset link has been sent.<br />
                The link expires in <span className="text-secondary font-semibold">15 minutes</span>.
              </p>
              <p className="text-white/40 text-xs">
                Didn&apos;t receive it? Check your spam folder or request a new link.
              </p>
              <button onClick={() => { setFpEmail(""); setFpError(""); setLoginView("forgot"); }}
                className="w-full border border-white/15 text-white/70 hover:text-white hover:border-white/30 font-semibold py-3 rounded-xl transition-colors text-sm">
                Request a New Link
              </button>
              <button onClick={() => setLoginView("login")}
                className="w-full text-white/40 hover:text-white/60 text-xs transition-colors">
                Back to Sign In
              </button>
            </div>
          </div>
        </div>
      );
    }

    // ── Step: forgot password (email entry) ──────────────────────────────
    if (loginView === "forgot") {
      return (
        <div className="min-h-screen flex items-center justify-center p-4" style={bgStyle}>
          <div className="w-full max-w-sm">
            <Header title="Reset Password" sub="Rabbi Global Academy" />
            <form onSubmit={handleForgotPassword} className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4 backdrop-blur-sm">
              <p className="text-white/50 text-sm">
                Enter your admin email address and we&apos;ll send you a reset link.
              </p>
              <div>
                <label className={labelCls}>Admin Email</label>
                <input type="email" value={fpEmail} onChange={e => setFpEmail(e.target.value)}
                  placeholder="admin@rabbiglobalacademy.com" required className={inputCls} />
              </div>
              {fpError && <Alert type="error" message={fpError} />}
              <button type="submit" disabled={fpLoading}
                className="w-full flex items-center justify-center gap-2 bg-secondary text-primary font-bold py-3 rounded-xl hover:bg-secondary/90 transition-colors disabled:opacity-60">
                {fpLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {fpLoading ? "Sending..." : "Send Reset Link"}
              </button>
              <button type="button" onClick={() => { setFpError(""); setLoginView("login"); }}
                className="w-full text-white/40 hover:text-white/70 text-xs text-center transition-colors">
                ← Back to Sign In
              </button>
            </form>
          </div>
        </div>
      );
    }

    // ── Step: normal login ───────────────────────────────────────────────
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={bgStyle}>
        <div className="w-full max-w-sm">
          <Header title="Gallery Admin" sub="Rabbi Global Academy" />
          <form onSubmit={handleLogin} className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4 backdrop-blur-sm">
            <div>
              <label className={labelCls}>Admin Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="Enter your admin password" required className={inputCls} />
            </div>
            {loginError && <Alert type="error" message={loginError} />}
            <button type="submit" disabled={loginLoading}
              className="w-full flex items-center justify-center gap-2 bg-secondary text-primary font-bold py-3 rounded-xl hover:bg-secondary/90 transition-colors disabled:opacity-60">
              {loginLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {loginLoading ? "Checking..." : "Sign In"}
            </button>
            <button type="button" onClick={() => { setLoginError(""); setLoginView("forgot"); }}
              className="w-full text-white/40 hover:text-white/70 text-xs text-center transition-colors">
              Forgot password?
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ── Dashboard ─────────────────────────────────────────────────────────────
  const yearImages   = images.filter(i => i.display_type === "year");
  const catImages    = images.filter(i => i.display_type === "category");
  const videoCount   = images.filter(i => i.media_type === "video").length;
  const yearKeys     = [...new Set(yearImages.map(i => i.year))].sort((a, b) => b - a);
  const categoryKeys = [...new Set(catImages.map(i => i.category))].sort();

  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(135deg, #0b1e38 0%, #142d50 55%, #0f2340 100%)" }}>

      {/* ── Header ── */}
      <header className="border-b border-white/10 bg-white/5 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-secondary/15 border border-secondary/30 flex items-center justify-center">
              <Film className="h-5 w-5 text-secondary" />
            </div>
            <div>
              <h1 className="text-white font-bold text-base leading-none">Admin Panel</h1>
              <p className="text-white/40 text-xs mt-0.5">Rabbi Global Academy</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex gap-4">
              <div className="text-center">
                <div className="text-secondary font-bold text-lg leading-none">{enquiries.filter(e => e.status === "new").length}</div>
                <div className="text-white/40 text-[10px]">New Leads</div>
              </div>
              <div className="text-center">
                <div className="text-secondary font-bold text-lg leading-none">{images.length}</div>
                <div className="text-white/40 text-[10px]">Media</div>
              </div>
              <div className="text-center">
                <div className="text-secondary font-bold text-lg leading-none">{events.length}</div>
                <div className="text-white/40 text-[10px]">Events</div>
              </div>
            </div>
            <button onClick={handleLogout}
              className="flex items-center gap-2 text-white/50 hover:text-white text-sm transition-colors border border-white/10 hover:border-white/25 rounded-lg px-3 py-1.5">
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        </div>

        {/* Section tab bar */}
        <div className="max-w-6xl mx-auto px-4 pb-3 flex flex-wrap gap-2">
          {[
            { key: "gallery",   icon: Image,      label: "Gallery" },
            { key: "events",    icon: Trophy,     label: "Events" },
            { key: "enquiries", icon: Inbox,      label: "Enquiries", badge: enquiries.filter(e => e.status === "new").length },
            { key: "home_page", icon: LayoutGrid, label: "Home Page" },
          ].map(({ key, icon: Icon, label, badge }) => (
            <button key={key} onClick={() => setSection(key)}
              className={`flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold transition-all ${
                section === key
                  ? "bg-secondary text-primary shadow"
                  : "text-white/50 border border-white/10 hover:border-white/25 hover:text-white"
              }`}>
              <Icon className="h-4 w-4" /> {label}
              {badge > 0 && (
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none ${
                  section === key ? "bg-primary/20 text-primary" : "bg-red-500 text-white"
                }`}>{badge}</span>
              )}
            </button>
          ))}
        </div>
      </header>

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* ── GALLERY SECTION ─────────────────────────────────────────────── */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {section === "gallery" && (
        <div className="max-w-6xl mx-auto px-4 py-8 grid lg:grid-cols-[380px_1fr] gap-8">

          {/* Upload form */}
          <div className="space-y-4">
            <h2 className="text-white font-bold text-lg flex items-center gap-2">
              <Plus className="h-5 w-5 text-secondary" /> Upload Photo or Video
            </h2>
            <form onSubmit={handleUpload} className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4 backdrop-blur-sm">

              {/* Upload mode toggle */}
              <div>
                <label className="block text-xs font-semibold text-white/60 uppercase tracking-widest mb-2">Upload Type</label>
                <div className="grid grid-cols-2 gap-2">
                  {[{ key: "year", icon: Calendar, label: "Year-based" }, { key: "category", icon: Tag, label: "Custom Category" }].map(({ key, icon: Icon, label }) => (
                    <button key={key} type="button" onClick={() => setUploadMode(key)}
                      className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                        uploadMode === key ? "bg-secondary text-primary shadow-md" : "bg-white/5 text-white/50 border border-white/10 hover:border-white/25"
                      }`}>
                      <Icon className="h-4 w-4" /> {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* File picker */}
              <div>
                <label className="block text-xs font-semibold text-white/60 uppercase tracking-widest mb-2">Photo or Video *</label>
                <div className="relative border-2 border-dashed border-white/20 hover:border-secondary/50 rounded-xl p-4 text-center cursor-pointer transition-colors group"
                  onClick={() => fileRef.current?.click()}>
                  {preview ? (
                    <div>
                      {fileIsVideo ? (
                        <div className="relative">
                          <video src={preview} className="max-h-36 mx-auto rounded-lg" preload="metadata" muted />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-10 h-10 rounded-full bg-black/50 flex items-center justify-center">
                              <Play className="h-5 w-5 text-white ml-0.5" fill="white" />
                            </div>
                          </div>
                        </div>
                      ) : (
                        <img src={preview} alt="Preview" className="max-h-36 mx-auto rounded-lg object-contain" />
                      )}
                      <p className="text-white/50 text-xs mt-2 truncate px-4">{file?.name}</p>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center justify-center gap-3 mb-2">
                        <Upload className="h-7 w-7 text-white/30 group-hover:text-secondary/60 transition-colors" />
                        <Video className="h-6 w-6 text-white/20 group-hover:text-secondary/40 transition-colors" />
                      </div>
                      <p className="text-white/50 text-sm">Click to choose a photo or video</p>
                      <p className="text-white/30 text-xs mt-1">Photos max 10 MB · Videos max 200 MB</p>
                    </div>
                  )}
                  <input ref={fileRef} type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,video/x-msvideo"
                    onChange={handleFileChange} className="hidden" />
                </div>
              </div>

              {uploadMode === "year" ? (
                <div>
                  <label className="block text-xs font-semibold text-white/60 uppercase tracking-widest mb-2">Year *</label>
                  <select value={year} onChange={e => setYear(Number(e.target.value))}
                    className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-secondary/60 transition-colors">
                    {YEAR_OPTIONS.map(y => <option key={y} value={y} className="bg-[#142d50]">{y}</option>)}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-white/60 uppercase tracking-widest mb-2">Category Name *</label>
                  <input type="text" value={customCategory} onChange={e => setCustomCategory(e.target.value)}
                    placeholder="e.g. Franchise Events, Awards" maxLength={100}
                    className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-2.5 text-white placeholder-white/30 text-sm focus:outline-none focus:border-secondary/60 transition-colors" />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-white/60 uppercase tracking-widest mb-2">Caption</label>
                <input type="text" value={caption} onChange={e => setCaption(e.target.value)}
                  placeholder="e.g. Annual Day Celebration" maxLength={255}
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-4 py-2.5 text-white placeholder-white/30 text-sm focus:outline-none focus:border-secondary/60 transition-colors" />
              </div>

              {uploadMsg.text && <Alert type={uploadMsg.type} message={uploadMsg.text} />}

              <button type="submit" disabled={uploading}
                className="w-full flex items-center justify-center gap-2 bg-secondary text-primary font-bold py-3 rounded-xl hover:bg-secondary/90 transition-colors disabled:opacity-60">
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : fileIsVideo ? <Video className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
                {uploading ? "Uploading..." : fileIsVideo ? "Upload Video" : "Upload Photo"}
              </button>
            </form>
          </div>

          {/* Image list */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-white font-bold text-lg flex items-center gap-2"><Eye className="h-5 w-5 text-secondary" /> All Gallery Media</h2>
              <button onClick={loadImages} className="text-white/40 hover:text-white text-xs transition-colors border border-white/10 hover:border-white/25 rounded-lg px-3 py-1.5">Refresh</button>
            </div>

            <div className="flex gap-2 mb-4">
              {[{ key: "year", label: `By Year (${yearImages.length})`, Icon: Calendar }, { key: "category", label: `By Category (${catImages.length})`, Icon: Tag }].map(({ key, label, Icon }) => (
                <button key={key} onClick={() => setListTab(key)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all ${listTab === key ? "bg-secondary text-primary shadow" : "bg-white/5 text-white/50 border border-white/10 hover:border-white/25"}`}>
                  <Icon className="h-3.5 w-3.5" /> {label}
                </button>
              ))}
            </div>

            {loadingImgs && <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 text-secondary animate-spin" /></div>}
            {fetchError && (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-8 text-center">
                <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-3" />
                <p className="text-white font-semibold mb-1">Cannot connect to the database</p>
                <p className="text-white/40 text-sm">{fetchError}</p>
              </div>
            )}

            {!loadingImgs && !fetchError && (
              <>
                {listTab === "year" && (
                  yearKeys.length === 0
                    ? <EmptyState icon={Calendar} message="No year-based media yet." />
                    : <div className="space-y-2">
                        {yearKeys.map(y => {
                          const imgs = yearImages.filter(i => i.year === y);
                          const vids = imgs.filter(i => i.media_type === "video").length;
                          return (
                            <div key={y}>
                              <div className="flex items-center gap-3 mb-2 mt-4">
                                <span className="text-secondary font-bold text-sm">{y}</span>
                                <span className="text-white/30 text-xs">{imgs.length} item{imgs.length !== 1 ? "s" : ""}</span>
                                {vids > 0 && <span className="text-purple-400 text-xs flex items-center gap-0.5"><Video className="h-3 w-3" />{vids}</span>}
                                <div className="flex-1 h-px bg-white/10" />
                              </div>
                              <MediaListGrid images={imgs} onDelete={handleDelete} deletingId={deletingId} />
                            </div>
                          );
                        })}
                      </div>
                )}

                {listTab === "category" && (
                  categoryKeys.length === 0
                    ? <EmptyState icon={Tag} message="No custom category media yet." sub='Switch to "Custom Category" in the upload form.' />
                    : <div className="space-y-2">
                        {categoryKeys.map(cat => {
                          const imgs = catImages.filter(i => i.category === cat);
                          const vids = imgs.filter(i => i.media_type === "video").length;
                          return (
                            <div key={cat}>
                              <div className="flex items-center gap-3 mb-2 mt-4">
                                <Tag className="h-3.5 w-3.5 text-secondary" />
                                <span className="text-secondary font-bold text-sm">{cat}</span>
                                <span className="text-white/30 text-xs">{imgs.length} item{imgs.length !== 1 ? "s" : ""}</span>
                                {vids > 0 && <span className="text-purple-400 text-xs flex items-center gap-0.5"><Video className="h-3 w-3" />{vids}</span>}
                                <div className="flex-1 h-px bg-white/10" />
                              </div>
                              <MediaListGrid images={imgs} onDelete={handleDelete} deletingId={deletingId} />
                            </div>
                          );
                        })}
                      </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* ── EVENTS SECTION ──────────────────────────────────────────────── */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {section === "events" && (
        <div className="max-w-6xl mx-auto px-4 py-8 grid lg:grid-cols-[420px_1fr] gap-8">

          {/* Event form */}
          <div className="space-y-4" ref={evtFormRef}>
            <h2 className="text-white font-bold text-lg flex items-center gap-2">
              {editingEvt ? <Edit2 className="h-5 w-5 text-secondary" /> : <Plus className="h-5 w-5 text-secondary" />}
              {editingEvt ? "Edit Event" : "Add New Event"}
            </h2>

            <form onSubmit={handleEvtSave} className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4 backdrop-blur-sm">

              {/* Date pickers */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1">Start Date *</label>
                  <DatePickerButton
                    value={evtForm.event_date}
                    onChange={handleStartDate}
                    placeholder="Select start date"
                  />
                  {evtForm.month && (
                    <p className="text-white/40 text-[10px] mt-0.5">{evtForm.month} {evtForm.day}</p>
                  )}
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1">End Date (optional)</label>
                  <DatePickerButton
                    value={evtForm.event_end_date || ""}
                    onChange={handleEndDate}
                    placeholder="Select end date"
                    min={evtForm.event_date || undefined}
                  />
                  {evtForm.date_range && (
                    <p className="text-white/40 text-[10px] mt-0.5">{evtForm.date_range}</p>
                  )}
                </div>
              </div>

              {/* Badge + Status */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1">Badge</label>
                  <input type="text" value={evtForm.badge} onChange={evtField("badge")} placeholder="8th Edition"
                    className="w-full bg-white/5 border border-white/15 rounded-lg px-3 py-2 text-white placeholder-white/25 text-sm focus:outline-none focus:border-secondary/60" />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1">Status</label>
                  <select value={evtForm.status_type} onChange={handleStatusType}
                    className="w-full bg-white/5 border border-white/15 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-secondary/60">
                    {STATUS_OPTIONS.map(s => <option key={s.value} value={s.value} className="bg-[#142d50]">{s.label}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1">Title *</label>
                <input type="text" value={evtForm.title} onChange={evtField("title")} required placeholder="Rabbi Global Academy"
                  className="w-full bg-white/5 border border-white/15 rounded-lg px-3 py-2 text-white placeholder-white/25 text-sm focus:outline-none focus:border-secondary/60" />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1">Subtitle *</label>
                <input type="text" value={evtForm.subtitle} onChange={evtField("subtitle")} required placeholder="National Abacus Championship 2026"
                  className="w-full bg-white/5 border border-white/15 rounded-lg px-3 py-2 text-white placeholder-white/25 text-sm focus:outline-none focus:border-secondary/60" />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1">Description *</label>
                <textarea value={evtForm.description} onChange={evtField("description")} required rows={3}
                  placeholder="Brief description of the event..."
                  className="w-full bg-white/5 border border-white/15 rounded-lg px-3 py-2 text-white placeholder-white/25 text-sm focus:outline-none focus:border-secondary/60 resize-none" />
              </div>

              {/* Details row */}
              <div className="grid grid-cols-3 gap-2">
                {[["venue", "Venue *", "Bengaluru"], ["format", "Format *", "Onsite"]].map(([k, lbl, ph]) => (
                  <div key={k}>
                    <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1">{lbl}</label>
                    <input type="text" value={evtForm[k]} onChange={evtField(k)} placeholder={ph}
                      className="w-full bg-white/5 border border-white/15 rounded-lg px-3 py-2 text-white placeholder-white/25 text-sm focus:outline-none focus:border-secondary/60" />
                  </div>
                ))}
                <div>
                  <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1">Participants</label>
                  <input type="text" value={evtForm.participants} onChange={evtField("participants")} placeholder="1,500+"
                    className="w-full bg-white/5 border border-white/15 rounded-lg px-3 py-2 text-white placeholder-white/25 text-sm focus:outline-none focus:border-secondary/60" />
                  <p className="text-white/25 text-[10px] mt-0.5">Leave blank to hide.</p>
                </div>
              </div>

              {/* Buttons — Register + Brochure */}
              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1">Register Button Label</label>
                  <input type="text" value={evtForm.register_label} onChange={evtField("register_label")} placeholder="Register for Championship"
                    className="w-full bg-white/5 border border-white/15 rounded-lg px-3 py-2 text-white placeholder-white/25 text-sm focus:outline-none focus:border-secondary/60" />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1">Register URL (Google Form)</label>
                  <input type="url" value={evtForm.register_url} onChange={evtField("register_url")} placeholder="https://forms.google.com/..."
                    className="w-full bg-white/5 border border-white/15 rounded-lg px-3 py-2 text-white placeholder-white/25 text-sm focus:outline-none focus:border-secondary/60" />
                  <p className="text-white/30 text-[10px] mt-0.5">Leave blank → button shows as "Coming Soon" (disabled).</p>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1">Brochure</label>
                  <div className="flex gap-1 mb-2">
                    {[["url", "URL Link"], ["file", "File Upload"]].map(([m, lbl]) => (
                      <button key={m} type="button"
                        onClick={() => { setBrochureMode(m); setBrochureFile(null); setEvtForm(prev => ({ ...prev, brochure_url: "" })); }}
                        className={`flex-1 text-xs py-1.5 rounded-lg font-semibold transition-all ${brochureMode === m ? "bg-secondary text-primary" : "bg-white/5 text-white/50 border border-white/10 hover:border-white/25"}`}>
                        {lbl}
                      </button>
                    ))}
                  </div>
                  {brochureMode === "url" ? (
                    <div>
                      <input type="url" value={evtForm.brochure_url} onChange={evtField("brochure_url")} placeholder="https://yourdomain.com/brochure.pdf"
                        className="w-full bg-white/5 border border-white/15 rounded-lg px-3 py-2 text-white placeholder-white/25 text-sm focus:outline-none focus:border-secondary/60" />
                      <p className="text-white/30 text-[10px] mt-0.5">Leave blank → Download Brochure button is hidden.</p>
                    </div>
                  ) : (
                    <div>
                      <div className="relative border-2 border-dashed border-white/15 rounded-xl p-3 text-center cursor-pointer hover:border-secondary/40 transition-colors"
                        onClick={() => brochureFileRef.current?.click()}>
                        {brochureFile
                          ? <p className="text-white/70 text-xs py-1 truncate">{brochureFile.name}</p>
                          : <div className="py-2">
                              <Upload className="h-6 w-6 text-white/20 mx-auto mb-1" />
                              <p className="text-white/40 text-xs">Click to choose PDF or image</p>
                              <p className="text-white/25 text-[10px] mt-0.5">PDF, JPG, PNG, WebP — max 20 MB</p>
                            </div>
                        }
                      </div>
                      <input ref={brochureFileRef} type="file" accept=".pdf,image/*" className="hidden"
                        onChange={e => setBrochureFile(e.target.files[0] || null)} />
                      {evtForm.brochure_url && evtForm.brochure_url.startsWith("/uploads/") && (
                        <p className="text-white/30 text-[10px] mt-0.5">Current file: {evtForm.brochure_url.split("/").pop()}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1">Registration Deadline</label>
                <DatePickerButton
                  value={evtForm.deadline}
                  onChange={evtField("deadline")}
                  placeholder="Select deadline date"
                  max={evtForm.event_date || undefined}
                />
                <p className="text-white/30 text-[10px] mt-0.5">Must be on or before the start date.</p>
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={!!evtForm.is_active} onChange={evtField("is_active")}
                  className="w-4 h-4 accent-secondary" />
                <span className="text-white/60 text-sm">Show on website</span>
              </label>

              {evtMsg.text && <Alert type={evtMsg.type} message={evtMsg.text} />}

              <div className="flex gap-2">
                <button type="submit" disabled={evtSaving}
                  className="flex-1 flex items-center justify-center gap-2 bg-secondary text-primary font-bold py-3 rounded-xl hover:bg-secondary/90 transition-colors disabled:opacity-60">
                  {evtSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trophy className="h-4 w-4" />}
                  {evtSaving ? "Saving..." : editingEvt ? "Save Changes" : "Add Event"}
                </button>
                {editingEvt && (
                  <button type="button" onClick={cancelEditEvent}
                    className="flex items-center justify-center gap-2 border border-white/15 text-white/60 hover:text-white px-4 rounded-xl transition-colors">
                    <X className="h-4 w-4" /> Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Events list */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-white font-bold text-lg flex items-center gap-2"><Eye className="h-5 w-5 text-secondary" /> Upcoming Events</h2>
              <button onClick={loadEvents} className="text-white/40 hover:text-white text-xs transition-colors border border-white/10 hover:border-white/25 rounded-lg px-3 py-1.5">Refresh</button>
            </div>

            {loadingEvts && <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 text-secondary animate-spin" /></div>}

            {evtFetchError && (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-8 text-center">
                <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-3" />
                <p className="text-white font-semibold mb-1">Cannot load events</p>
                <p className="text-white/40 text-sm">{evtFetchError}</p>
              </div>
            )}

            {!loadingEvts && !evtFetchError && events.length === 0 && (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-10 text-center">
                <Trophy className="h-12 w-12 text-white/20 mx-auto mb-3" />
                <p className="text-white/50">No events yet. Add your first event using the form.</p>
              </div>
            )}

            {!loadingEvts && events.length > 0 && (
              <div className="space-y-3">
                {events.map(ev => (
                  <div key={ev.id} className={`bg-white/5 border rounded-2xl p-4 transition-colors ${evtForm.id === ev.id ? "border-secondary/40 bg-secondary/5" : "border-white/10 hover:border-white/20"}`}>
                    <div className="flex items-start gap-4">
                      {/* Date box */}
                      <div className="flex-shrink-0 w-14 h-14 rounded-xl bg-white/5 border border-white/10 flex flex-col items-center justify-center text-center">
                        <span className="text-secondary text-[10px] font-bold uppercase leading-none">{(ev.month || "").slice(0, 3)}</span>
                        <span className="text-white font-black text-xl leading-tight">{ev.day || "—"}</span>
                      </div>
                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${STATUS_COLORS[ev.status_type] || STATUS_COLORS.soon}`}>
                            {ev.status_label}
                          </span>
                          {ev.badge && <span className="text-[10px] text-white/40">{ev.badge}</span>}
                        </div>
                        <p className="text-white font-semibold text-sm leading-snug truncate">{ev.subtitle}</p>
                        {ev.venue && <p className="text-white/40 text-xs mt-0.5">📍 {ev.venue}</p>}
                        {ev.register_url && (
                          <p className="text-secondary/70 text-xs mt-0.5 truncate">🔗 {ev.register_url}</p>
                        )}
                      </div>
                      {/* Actions */}
                      <div className="flex-shrink-0 flex gap-1">
                        <button onClick={() => startEditEvent(ev)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-white/30 hover:text-secondary hover:bg-secondary/10 transition-colors"
                          title="Edit event">
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button onClick={() => handleEvtDelete(ev.id)} disabled={deletingEvtId === ev.id}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-white/30 hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                          title="Delete event">
                          {deletingEvtId === ev.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* ── ENQUIRIES SECTION ───────────────────────────────────────────── */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {section === "enquiries" && (
        <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">

          {/* Filters bar */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-sm space-y-3">
            <h2 className="text-white font-bold text-base flex items-center gap-2">
              <Filter className="h-4 w-4 text-secondary" /> Filter Enquiries
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Program */}
              <div>
                <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1">Program</label>
                <select value={enqFilterProgram} onChange={e => setEnqFilterProgram(e.target.value)}
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-secondary/60 transition-colors">
                  <option value="" className="bg-[#142d50]">All Programs</option>
                  <option value="abacus"    className="bg-[#142d50]">Abacus Program</option>
                  <option value="vedic"     className="bg-[#142d50]">Vedic Mathematics</option>
                  <option value="brain"     className="bg-[#142d50]">Brain Development</option>
                  <option value="franchise" className="bg-[#142d50]">Franchise Opportunity</option>
                  <option value="teacher"   className="bg-[#142d50]">Teacher Training</option>
                  <option value="other"     className="bg-[#142d50]">Other</option>
                </select>
              </div>
              {/* Status */}
              <div>
                <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1">Status</label>
                <select value={enqFilterStatus} onChange={e => setEnqFilterStatus(e.target.value)}
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-secondary/60 transition-colors">
                  <option value=""          className="bg-[#142d50]">All Statuses</option>
                  <option value="new"       className="bg-[#142d50]">New</option>
                  <option value="contacted" className="bg-[#142d50]">Contacted</option>
                  <option value="resolved"  className="bg-[#142d50]">Resolved</option>
                </select>
              </div>
              {/* Date from */}
              <div>
                <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1">From Date</label>
                <input type="date" value={enqFilterFrom} onChange={e => setEnqFilterFrom(e.target.value)}
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-secondary/60 transition-colors [color-scheme:dark]" />
              </div>
              {/* Date to */}
              <div>
                <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1">To Date</label>
                <input type="date" value={enqFilterTo} onChange={e => setEnqFilterTo(e.target.value)}
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-secondary/60 transition-colors [color-scheme:dark]" />
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={applyEnqFilters} disabled={loadingEnq}
                className="flex items-center gap-2 bg-secondary text-primary font-bold px-5 py-2 rounded-xl text-sm hover:bg-secondary/90 transition-colors disabled:opacity-60">
                {loadingEnq ? <Loader2 className="h-4 w-4 animate-spin" /> : <Filter className="h-4 w-4" />}
                Apply Filters
              </button>
              <button onClick={() => {
                setEnqFilterProgram(""); setEnqFilterStatus(""); setEnqFilterFrom(""); setEnqFilterTo("");
                loadEnquiries();
              }} disabled={loadingEnq}
                className="flex items-center gap-2 text-white/50 hover:text-white border border-white/10 hover:border-white/25 px-4 py-2 rounded-xl text-sm transition-colors">
                <RefreshCw className="h-4 w-4" /> Reset
              </button>
            </div>
          </div>

          {/* Summary row */}
          <div className="flex items-center gap-3 text-sm text-white/40">
            <Inbox className="h-4 w-4" />
            <span>{enquiries.length} enquir{enquiries.length === 1 ? "y" : "ies"} shown</span>
            {enquiries.filter(e => e.status === "new").length > 0 && (
              <span className="bg-red-500/20 text-red-300 border border-red-400/30 text-xs font-bold px-2 py-0.5 rounded-full">
                {enquiries.filter(e => e.status === "new").length} new
              </span>
            )}
          </div>

          {/* Error */}
          {enqFetchError && <Alert type="error" message={enqFetchError} />}

          {/* Loading */}
          {loadingEnq && (
            <div className="flex items-center justify-center py-16 text-white/40 gap-3">
              <Loader2 className="h-6 w-6 animate-spin" /> Loading enquiries…
            </div>
          )}

          {/* Empty */}
          {!loadingEnq && !enqFetchError && enquiries.length === 0 && (
            <EmptyState icon={Inbox} message="No enquiries found" sub="Submissions from the contact form will appear here." />
          )}

          {/* List */}
          {!loadingEnq && enquiries.length > 0 && (
            <div className="space-y-3">
              {enquiries.map(enq => {
                const isExpanded = expandedEnq === enq.id;
                const statusColors = {
                  new:       "bg-red-500/20 text-red-300 border-red-400/30",
                  contacted: "bg-yellow-500/20 text-yellow-300 border-yellow-400/30",
                  resolved:  "bg-green-500/20 text-green-300 border-green-400/30",
                };
                const programLabels = {
                  abacus: "Abacus", vedic: "Vedic Maths", brain: "Brain Dev",
                  franchise: "Franchise", teacher: "Teacher Training", other: "Other",
                };
                const submittedDate = enq.submitted_at
                  ? new Date(enq.submitted_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
                  : "—";
                return (
                  <div key={enq.id}
                    className={`bg-white/5 border rounded-2xl transition-colors overflow-hidden ${
                      enq.status === "new" ? "border-red-400/25 hover:border-red-400/40" : "border-white/10 hover:border-white/20"
                    }`}>
                    {/* Header row */}
                    <div className="flex items-center gap-3 p-4 cursor-pointer select-none"
                      onClick={() => setExpandedEnq(isExpanded ? null : enq.id)}>
                      {/* Avatar */}
                      <div className="w-10 h-10 rounded-xl bg-secondary/15 border border-secondary/30 flex items-center justify-center flex-shrink-0">
                        <span className="text-secondary font-bold text-sm">{enq.name.charAt(0).toUpperCase()}</span>
                      </div>
                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-white font-semibold text-sm">{enq.name}</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusColors[enq.status] || statusColors.new}`}>
                            {enq.status.charAt(0).toUpperCase() + enq.status.slice(1)}
                          </span>
                          {enq.program && (
                            <span className="text-[10px] text-white/40 bg-white/5 px-2 py-0.5 rounded-full border border-white/10">
                              {programLabels[enq.program] || enq.program}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                          <span className="text-white/50 text-xs flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {enq.phone}
                          </span>
                          {enq.city && (
                            <span className="text-white/40 text-xs flex items-center gap-1">
                              <MapPin className="h-3 w-3" /> {enq.city}
                            </span>
                          )}
                          <span className="text-white/30 text-xs">{submittedDate}</span>
                        </div>
                      </div>
                      {/* Chevron */}
                      <ChevronDown className={`h-4 w-4 text-white/30 flex-shrink-0 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                    </div>

                    {/* Expanded detail */}
                    {isExpanded && (
                      <div className="border-t border-white/10 p-4 space-y-4">
                        <div className="grid sm:grid-cols-2 gap-3 text-sm">
                          {enq.email && (
                            <div className="flex items-center gap-2 text-white/70">
                              <Mail className="h-3.5 w-3.5 text-secondary flex-shrink-0" />
                              <a href={`mailto:${enq.email}`} className="hover:text-secondary transition-colors truncate">{enq.email}</a>
                            </div>
                          )}
                          <div className="flex items-center gap-2 text-white/70">
                            <Phone className="h-3.5 w-3.5 text-secondary flex-shrink-0" />
                            <a href={`tel:${enq.phone}`} className="hover:text-secondary transition-colors">{enq.phone}</a>
                          </div>
                          {enq.city && (
                            <div className="flex items-center gap-2 text-white/70">
                              <MapPin className="h-3.5 w-3.5 text-secondary flex-shrink-0" />
                              <span>{enq.city}</span>
                            </div>
                          )}
                        </div>
                        {enq.message && (
                          <div className="bg-white/5 rounded-xl p-3">
                            <div className="flex items-center gap-1.5 text-white/40 text-[10px] font-semibold uppercase tracking-widest mb-2">
                              <MessageSquare className="h-3 w-3" /> Message
                            </div>
                            <p className="text-white/70 text-sm leading-relaxed whitespace-pre-wrap">{enq.message}</p>
                          </div>
                        )}
                        {/* Status actions */}
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-white/40 text-xs font-semibold">Mark as:</span>
                          {[
                            { value: "new",       label: "New",       cls: "border-red-400/30 text-red-300 hover:bg-red-500/20" },
                            { value: "contacted", label: "Contacted", cls: "border-yellow-400/30 text-yellow-300 hover:bg-yellow-500/20" },
                            { value: "resolved",  label: "Resolved",  cls: "border-green-400/30 text-green-300 hover:bg-green-500/20" },
                          ].map(opt => (
                            <button key={opt.value}
                              disabled={enq.status === opt.value || enqUpdatingId === enq.id}
                              onClick={() => handleEnquiryStatus(enq.id, opt.value)}
                              className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors disabled:opacity-40 ${
                                enq.status === opt.value ? "opacity-40 cursor-default bg-white/5 " + opt.cls : opt.cls + " bg-white/5"
                              }`}>
                              {enqUpdatingId === enq.id ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* ── HOME PAGE SECTION ───────────────────────────────────────────── */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {section === "home_page" && (
        <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">

          {/* Sub-tab switcher */}
          <div className="flex gap-2">
            {[
              { key: "hero",     icon: LayoutGrid, label: "Hero Cards",   count: homeData.hero.length,     max: 5  },
              { key: "gallery",  icon: Camera,     label: "Home Gallery", count: homeData.gallery.length,  max: 10 },
              { key: "awards",   icon: Trophy,     label: "Awards",       count: homeData.awards.length,   max: 12 },
              { key: "founders", icon: Users,      label: "Founders",     count: homeData.founders.length, max: 4  },
            ].map(({ key, icon: Icon, label, count, max }) => (
              <button key={key} onClick={() => setHomeSubTab(key)}
                className={`flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold transition-all ${
                  homeSubTab === key
                    ? "bg-secondary text-primary shadow"
                    : "text-white/50 border border-white/10 hover:border-white/25 hover:text-white"
                }`}>
                <Icon className="h-4 w-4" /> {label}
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none ${
                  homeSubTab === key ? "bg-primary/20 text-primary" : "bg-white/10 text-white/50"
                }`}>{count}/{max}</span>
              </button>
            ))}
          </div>

          {/* ── Hero Cards sub-tab ── */}
          {homeSubTab === "hero" && (
            <div className="grid lg:grid-cols-[360px_1fr] gap-8">
              {/* Upload form */}
              <div className="space-y-4">
                <h2 className="text-white font-bold text-lg flex items-center gap-2">
                  <Plus className="h-5 w-5 text-secondary" /> Upload Hero Card
                </h2>
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-sm flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-secondary rounded-full transition-all" style={{ width: `${(homeData.hero.length / 5) * 100}%` }} />
                  </div>
                  <span className="text-white/60 text-xs font-bold whitespace-nowrap">{homeData.hero.length} / 5 slots used</span>
                </div>
                <form onSubmit={e => handleHomeUpload(e, "hero")} className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4 backdrop-blur-sm">
                  <div>
                    <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1.5">Caption / Title</label>
                    <input type="text" value={hCaption} onChange={e => setHCaption(e.target.value)}
                      placeholder="e.g. Less Stress at Home"
                      className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-2.5 text-sm text-white placeholder-white/25 focus:outline-none focus:border-secondary/60 transition-colors" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1.5">Image File</label>
                    <div className="relative border-2 border-dashed border-white/15 rounded-xl p-4 text-center cursor-pointer hover:border-secondary/40 transition-colors"
                      onClick={() => hFileRef.current?.click()}>
                      {hPreview
                        ? <img src={hPreview} alt="preview" className="w-full h-32 object-cover rounded-lg" />
                        : <div className="py-4">
                            <Upload className="h-8 w-8 text-white/20 mx-auto mb-2" />
                            <p className="text-white/40 text-sm">Click to choose image</p>
                            <p className="text-white/25 text-xs mt-1">JPG, PNG, WebP, GIF — max 10 MB</p>
                            <p className="text-white/20 text-[10px] mt-0.5">Best quality: portrait 4:5 ratio, min 900 × 1125 px</p>
                          </div>
                      }
                    </div>
                    <input ref={hFileRef} type="file" accept="image/*" className="hidden" onChange={handleHFileChange} />
                  </div>
                  {hUploadMsg.text && <Alert type={hUploadMsg.type} message={hUploadMsg.text} />}
                  <button type="submit" disabled={hUploading || homeData.hero.length >= 5}
                    className="w-full flex items-center justify-center gap-2 bg-secondary text-primary font-bold py-3 rounded-xl hover:bg-secondary/90 transition-colors disabled:opacity-60">
                    {hUploading ? <><Loader2 className="h-4 w-4 animate-spin" /> Uploading…</> : <><Upload className="h-4 w-4" /> Upload Hero Card</>}
                  </button>
                  {homeData.hero.length >= 5 && <p className="text-yellow-400/70 text-xs text-center">Limit reached — delete a card to add more.</p>}
                </form>
              </div>
              {/* Current hero images */}
              <div className="space-y-4">
                <h2 className="text-white font-bold text-lg flex items-center gap-2">
                  <LayoutGrid className="h-5 w-5 text-secondary" /> Current Hero Cards
                </h2>
                {hLoadingImgs && <div className="flex items-center justify-center py-16 text-white/40 gap-3"><Loader2 className="h-6 w-6 animate-spin" /> Loading…</div>}
                {hFetchError && <Alert type="error" message={hFetchError} />}
                {!hLoadingImgs && homeData.hero.length === 0 && (
                  <EmptyState icon={LayoutGrid} message="No hero cards uploaded yet" sub="Upload up to 5 images — they replace the default promo carousel on the home page." />
                )}
                {homeData.hero.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {homeData.hero.map(img => (
                      <div key={img.id} className="relative group rounded-xl overflow-hidden bg-white/5 border border-white/10 hover:border-white/20 transition-colors">
                        <div className="aspect-[4/5] overflow-hidden">
                          <img src={img.src} alt={img.caption} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                        </div>
                        <div className="p-2.5">
                          <p className="text-white text-xs font-medium truncate">{img.caption || "—"}</p>
                        </div>
                        <button onClick={() => handleHomeDelete(img.id)} disabled={hDeletingId === img.id}
                          className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-red-500/80 hover:bg-red-500 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-all disabled:opacity-50">
                          {hDeletingId === img.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Home Gallery sub-tab ── */}
          {homeSubTab === "awards" && (
            <div className="grid lg:grid-cols-[360px_1fr] gap-8">
              <div className="space-y-4">
                <h2 className="text-white font-bold text-lg flex items-center gap-2">
                  <Plus className="h-5 w-5 text-secondary" /> Upload Award Photo
                </h2>
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-sm flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-secondary rounded-full transition-all" style={{ width: `${(homeData.awards.length / 12) * 100}%` }} />
                  </div>
                  <span className="text-white/60 text-xs font-bold whitespace-nowrap">{homeData.awards.length} / 12 slots used</span>
                </div>
                <form onSubmit={e => handleHomeUpload(e, "awards")} className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4 backdrop-blur-sm">
                  <div>
                    <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1.5">Caption</label>
                    <input type="text" value={hCaption} onChange={e => setHCaption(e.target.value)}
                      placeholder="e.g. National Championship 2025"
                      className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-2.5 text-sm text-white placeholder-white/25 focus:outline-none focus:border-secondary/60 transition-colors" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1.5">Image File</label>
                    <div className="relative border-2 border-dashed border-white/15 rounded-xl p-4 text-center cursor-pointer hover:border-secondary/40 transition-colors"
                      onClick={() => hFileRef.current?.click()}>
                      {hPreview
                        ? <img src={hPreview} alt="preview" className="w-full h-32 object-cover rounded-lg" />
                        : <div className="py-4">
                            <Upload className="h-8 w-8 text-white/20 mx-auto mb-2" />
                            <p className="text-white/40 text-sm">Click to choose image</p>
                            <p className="text-white/25 text-xs mt-1">JPG, PNG, WebP — max 10 MB</p>
                            <p className="text-white/20 text-[10px] mt-0.5">Landscape 4:3 ratio recommended, min 1200 × 900 px</p>
                          </div>
                      }
                    </div>
                    <input ref={hFileRef} type="file" accept="image/*" className="hidden" onChange={handleHFileChange} />
                  </div>
                  {hUploadMsg.text && <Alert type={hUploadMsg.type} message={hUploadMsg.text} />}
                  <button type="submit" disabled={hUploading || homeData.awards.length >= 12}
                    className="w-full flex items-center justify-center gap-2 bg-secondary text-primary font-bold py-3 rounded-xl hover:bg-secondary/90 transition-colors disabled:opacity-60">
                    {hUploading ? <><Loader2 className="h-4 w-4 animate-spin" /> Uploading…</> : <><Upload className="h-4 w-4" /> Upload Award Photo</>}
                  </button>
                  {homeData.awards.length >= 12 && <p className="text-yellow-400/70 text-xs text-center">Limit reached — delete a photo to add more.</p>}
                </form>
              </div>
              <div className="space-y-4">
                <h2 className="text-white font-bold text-lg flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-secondary" /> Awards &amp; Recognition Photos
                </h2>
                <p className="text-white/35 text-xs leading-relaxed">These photos appear in the "Honoured on National Stages" section on the home page. Upload your own to replace the built-in gallery.</p>
                {hLoadingImgs && <div className="flex items-center justify-center py-16 text-white/40 gap-3"><Loader2 className="h-6 w-6 animate-spin" /> Loading…</div>}
                {hFetchError && <Alert type="error" message={hFetchError} />}
                {!hLoadingImgs && homeData.awards.length === 0 && (
                  <EmptyState icon={Trophy} message="No award photos uploaded yet" sub="Upload up to 12 photos — they replace the default award gallery on the home page." />
                )}
                {homeData.awards.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {homeData.awards.map(img => (
                      <div key={img.id} className="relative group rounded-xl overflow-hidden bg-white/5 border border-white/10 hover:border-white/20 transition-colors">
                        <div className="aspect-video overflow-hidden">
                          <img src={img.src} alt={img.caption} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                        </div>
                        <div className="p-2.5">
                          <p className="text-white text-xs font-medium truncate">{img.caption || "—"}</p>
                        </div>
                        <button onClick={() => handleHomeDelete(img.id)} disabled={hDeletingId === img.id}
                          className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-red-500/80 hover:bg-red-500 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-all disabled:opacity-50">
                          {hDeletingId === img.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {homeSubTab === "founders" && (
            <div className="grid lg:grid-cols-[360px_1fr] gap-8">
              <div className="space-y-4">
                <h2 className="text-white font-bold text-lg flex items-center gap-2">
                  <Plus className="h-5 w-5 text-secondary" /> Upload Founder Photo
                </h2>
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-sm flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-secondary rounded-full transition-all" style={{ width: `${(homeData.founders.length / 4) * 100}%` }} />
                  </div>
                  <span className="text-white/60 text-xs font-bold whitespace-nowrap">{homeData.founders.length} / 4 slots used</span>
                </div>
                <form onSubmit={e => handleHomeUpload(e, "founders")} className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4 backdrop-blur-sm">
                  <div>
                    <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1.5">Name (shown below photo)</label>
                    <input type="text" value={hCaption} onChange={e => setHCaption(e.target.value)}
                      placeholder="e.g. Grace — Founder & Director"
                      className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-2.5 text-sm text-white placeholder-white/25 focus:outline-none focus:border-secondary/60 transition-colors" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1.5">Photo</label>
                    <div className="relative border-2 border-dashed border-white/15 rounded-xl p-4 text-center cursor-pointer hover:border-secondary/40 transition-colors"
                      onClick={() => hFileRef.current?.click()}>
                      {hPreview
                        ? <img src={hPreview} alt="preview" className="w-full h-32 object-cover rounded-lg" />
                        : <div className="py-4">
                            <Upload className="h-8 w-8 text-white/20 mx-auto mb-2" />
                            <p className="text-white/40 text-sm">Click to choose photo</p>
                            <p className="text-white/25 text-xs mt-1">JPG, PNG, WebP — max 10 MB</p>
                            <p className="text-white/20 text-[10px] mt-0.5">Square or portrait, min 900 × 900 px</p>
                          </div>
                      }
                    </div>
                    <input ref={hFileRef} type="file" accept="image/*" className="hidden" onChange={handleHFileChange} />
                  </div>
                  {hUploadMsg.text && <Alert type={hUploadMsg.type} message={hUploadMsg.text} />}
                  <button type="submit" disabled={hUploading || homeData.founders.length >= 4}
                    className="w-full flex items-center justify-center gap-2 bg-secondary text-primary font-bold py-3 rounded-xl hover:bg-secondary/90 transition-colors disabled:opacity-60">
                    {hUploading ? <><Loader2 className="h-4 w-4 animate-spin" /> Uploading…</> : <><Upload className="h-4 w-4" /> Upload Founder Photo</>}
                  </button>
                  {homeData.founders.length >= 4 && <p className="text-yellow-400/70 text-xs text-center">Limit reached — delete a photo to add more.</p>}
                </form>
              </div>
              <div className="space-y-4">
                <h2 className="text-white font-bold text-lg flex items-center gap-2">
                  <Users className="h-5 w-5 text-secondary" /> Founder Photos
                </h2>
                <p className="text-white/35 text-xs leading-relaxed">These photos appear in the "About" snapshot section on the home page. Upload your own to replace the built-in founder cards.</p>
                {hLoadingImgs && <div className="flex items-center justify-center py-16 text-white/40 gap-3"><Loader2 className="h-6 w-6 animate-spin" /> Loading…</div>}
                {hFetchError && <Alert type="error" message={hFetchError} />}
                {!hLoadingImgs && homeData.founders.length === 0 && (
                  <EmptyState icon={Users} message="No founder photos uploaded yet" sub="Upload up to 4 photos — they replace the default founder cards on the home page." />
                )}
                {homeData.founders.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {homeData.founders.map(img => (
                      <div key={img.id} className="relative group rounded-xl overflow-hidden bg-white/5 border border-white/10 hover:border-white/20 transition-colors">
                        <div className="aspect-square overflow-hidden">
                          <img src={img.src} alt={img.caption} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                        </div>
                        <div className="p-2.5">
                          <p className="text-white text-xs font-medium truncate">{img.caption || "—"}</p>
                        </div>
                        <button onClick={() => handleHomeDelete(img.id)} disabled={hDeletingId === img.id}
                          className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-red-500/80 hover:bg-red-500 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-all disabled:opacity-50">
                          {hDeletingId === img.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {homeSubTab === "gallery" && (
            <div className="grid lg:grid-cols-[360px_1fr] gap-8">
              {/* Upload form */}
              <div className="space-y-4">
                <h2 className="text-white font-bold text-lg flex items-center gap-2">
                  <Plus className="h-5 w-5 text-secondary" /> Upload Gallery Image
                </h2>
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-sm flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-secondary rounded-full transition-all" style={{ width: `${(homeData.gallery.length / 10) * 100}%` }} />
                  </div>
                  <span className="text-white/60 text-xs font-bold whitespace-nowrap">{homeData.gallery.length} / 10 slots used</span>
                </div>
                <form onSubmit={e => handleHomeUpload(e, "gallery")} className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4 backdrop-blur-sm">
                  <div>
                    <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1.5">Caption</label>
                    <input type="text" value={hCaption} onChange={e => setHCaption(e.target.value)}
                      placeholder="e.g. National Championship 2025"
                      className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-2.5 text-sm text-white placeholder-white/25 focus:outline-none focus:border-secondary/60 transition-colors" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-white/50 uppercase tracking-widest mb-1.5">Image File</label>
                    <div className="relative border-2 border-dashed border-white/15 rounded-xl p-4 text-center cursor-pointer hover:border-secondary/40 transition-colors"
                      onClick={() => hFileRef.current?.click()}>
                      {hPreview
                        ? <img src={hPreview} alt="preview" className="w-full h-32 object-cover rounded-lg" />
                        : <div className="py-4">
                            <Upload className="h-8 w-8 text-white/20 mx-auto mb-2" />
                            <p className="text-white/40 text-sm">Click to choose image</p>
                            <p className="text-white/25 text-xs mt-1">JPG, PNG, WebP, GIF — max 10 MB</p>
                          </div>
                      }
                    </div>
                    <input ref={hFileRef} type="file" accept="image/*" className="hidden" onChange={handleHFileChange} />
                  </div>
                  {hUploadMsg.text && <Alert type={hUploadMsg.type} message={hUploadMsg.text} />}
                  <button type="submit" disabled={hUploading || homeData.gallery.length >= 10}
                    className="w-full flex items-center justify-center gap-2 bg-secondary text-primary font-bold py-3 rounded-xl hover:bg-secondary/90 transition-colors disabled:opacity-60">
                    {hUploading ? <><Loader2 className="h-4 w-4 animate-spin" /> Uploading…</> : <><Upload className="h-4 w-4" /> Upload Gallery Image</>}
                  </button>
                  {homeData.gallery.length >= 10 && <p className="text-yellow-400/70 text-xs text-center">Limit reached — delete an image to add more.</p>}
                </form>
              </div>
              {/* Current gallery images */}
              <div className="space-y-4">
                <h2 className="text-white font-bold text-lg flex items-center gap-2">
                  <Camera className="h-5 w-5 text-secondary" /> Current Home Gallery
                </h2>
                {hLoadingImgs && <div className="flex items-center justify-center py-16 text-white/40 gap-3"><Loader2 className="h-6 w-6 animate-spin" /> Loading…</div>}
                {hFetchError && <Alert type="error" message={hFetchError} />}
                {!hLoadingImgs && homeData.gallery.length === 0 && (
                  <EmptyState icon={Camera} message="No gallery images uploaded yet" sub="Upload up to 10 images — they replace the default award photos in the home page slider." />
                )}
                {homeData.gallery.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {homeData.gallery.map(img => (
                      <div key={img.id} className="relative group rounded-xl overflow-hidden bg-white/5 border border-white/10 hover:border-white/20 transition-colors">
                        <div className="aspect-video overflow-hidden">
                          <img src={img.src} alt={img.caption} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                        </div>
                        <div className="p-2.5">
                          <p className="text-white text-xs font-medium truncate">{img.caption || "—"}</p>
                        </div>
                        <button onClick={() => handleHomeDelete(img.id)} disabled={hDeletingId === img.id}
                          className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-red-500/80 hover:bg-red-500 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-all disabled:opacity-50">
                          {hDeletingId === img.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
}

function EmptyState({ icon: Icon, message, sub }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-10 text-center">
      <Icon className="h-12 w-12 text-white/20 mx-auto mb-3" />
      <p className="text-white/50">{message}</p>
      {sub && <p className="text-white/30 text-xs mt-1">{sub}</p>}
    </div>
  );
}

function MediaListGrid({ images, onDelete, deletingId }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {images.map(img => {
        const isVideo = img.media_type === "video";
        return (
          <div key={img.id} className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl p-3 group hover:border-white/20 transition-colors">
            <div className="w-14 h-14 rounded-lg overflow-hidden flex-shrink-0 bg-white/5 relative">
              {isVideo ? (
                <>
                  <video src={img.src} preload="metadata" muted className="w-full h-full object-cover" />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                    <Play className="h-4 w-4 text-white" fill="white" />
                  </div>
                </>
              ) : (
                <img src={img.src} alt={img.caption} className="w-full h-full object-cover" loading="lazy" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">{img.caption || "—"}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                {isVideo
                  ? <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-purple-500/20 text-purple-300 px-1.5 py-0.5 rounded-full"><Video className="h-2.5 w-2.5" /> Video</span>
                  : <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-sky-500/20 text-sky-300 px-1.5 py-0.5 rounded-full"><Image className="h-2.5 w-2.5" /> Photo</span>}
                <span className="text-white/30 text-xs">{img.display_type === "year" ? img.year : img.category}</span>
              </div>
            </div>
            <button onClick={() => onDelete(img.id)} disabled={deletingId === img.id}
              className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-white/30 hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50">
              {deletingId === img.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            </button>
          </div>
        );
      })}
    </div>
  );
}
