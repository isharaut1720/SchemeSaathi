import React, { useEffect, useMemo, useState } from "react";

const API = `${import.meta.env.VITE_API_URL}/api`;

const demoSchemes = [
  {
    name: "National Scholarship Portal",
    category: "Education",
    description:
      "Discover scholarships offered by central and state government departments.",
    audience: "Students",
    link: "https://scholarships.gov.in/"
  },
  {
    name: "West Bengal Student Credit Card",
    category: "Education",
    description:
      "Explore education loan support for eligible students in West Bengal.",
    audience: "Students",
    link: "https://wbscc.wb.gov.in/"
  },
  {
    name: "PM-KISAN",
    category: "Agriculture",
    description:
      "Financial support scheme for eligible farmer families.",
    audience: "Farmers",
    link: "https://pmkisan.gov.in/"
  },
  {
    name: "PM Ujjwala Yojana",
    category: "Women & Family",
    description:
      "Explore LPG connection support for eligible women.",
    audience: "Women",
    link: "https://www.pmuy.gov.in/"
  },
  {
    name: "myScheme",
    category: "All categories",
    description:
      "Find government schemes based on your profile.",
    audience: "Everyone",
    link: "https://www.myscheme.gov.in/"
  }
];

const languages = [
  { value: "English", label: "English" },
  { value: "Hindi", label: "हिन्दी" },
  { value: "Bengali", label: "বাংলা" }
];

function App() {
  const [page, setPage] = useState("home");

  const [schemes, setSchemes] = useState(demoSchemes);
  const [documents, setDocuments] = useState([]);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [level, setLevel] = useState("All");
  const [language, setLanguage] = useState("English");

  const [question, setQuestion] = useState("");

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Namaste! 👋 I'm SchemeSaathi, your AI government scheme assistant. Ask me about scholarships, financial support, farmer schemes, or government benefits."
    }
  ]);

  const [loading, setLoading] = useState(false);
  const [apiStatus, setApiStatus] = useState("Checking...");

  const [eligibilityText, setEligibilityText] = useState("");
  const [eligibilityResults, setEligibilityResults] = useState([]);
  const [eligibilityLoading, setEligibilityLoading] = useState(false);
  const [eligibilityError, setEligibilityError] = useState("");
  const [eligibilitySubmitted, setEligibilitySubmitted] = useState(false);

  const [adminMessage, setAdminMessage] = useState("");
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminSection, setAdminSection] = useState("overview");

  // Admin authentication
  const [adminUser, setAdminUser] = useState(null);

  // Admin password change
  const [passwordForm, setPasswordForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: ""
  });

  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Admin login
  const [loginForm, setLoginForm] = useState({
    username: "",
    password: ""
  });

  const [loginMessage, setLoginMessage] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Scheme form
  const [schemeForm, setSchemeForm] = useState({
    name: "",
    category: "",
    level_name: "",
    description: "",
    eligibility: "",
    benefits: "",
    documents: "",
    application_url: "",
    source_url: ""
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [editingSchemeId, setEditingSchemeId] = useState(null);

  useEffect(() => {
    checkBackend();
    loadSchemes();
  }, []);

  // Navigate to a section of the main website
  function goTo(section) {
    if (page !== "home") {
      setPage("home");
    }

    setTimeout(() => {
      const element = document.getElementById(section);

      if (element) {
        element.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      }
    }, 100);
  }

  // Safely read API responses
  async function readResponse(response) {
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.error ||
        data.message ||
        `Request failed with status ${response.status}.`
      );
    }

    return data;
  }

  // Backend connection
  async function checkBackend() {
    try {
      const response = await fetch(`${API}/health`);

      if (!response.ok) {
        throw new Error("Backend unavailable");
      }

      setApiStatus("Connected");
    } catch {
      setApiStatus("Disconnected");
    }
  }

  // Load schemes
  async function loadSchemes() {
    try {
      const response = await fetch(`${API}/schemes`);

      const data = await readResponse(response);

      const list = Array.isArray(data)
        ? data
        : data.schemes;

      if (Array.isArray(list)) {
        setSchemes(list);
      }
    } catch (error) {
      console.error("Could not load schemes:", error);
      setApiStatus("Disconnected");
    }
  }

  // Load knowledge base documents
  async function loadDocuments() {
    try {
      const response = await fetch(`${API}/documents`, {
        credentials: "include"
      });

      const data = await readResponse(response);

      setDocuments(
        Array.isArray(data)
          ? data
          : Array.isArray(data.documents)
            ? data.documents
            : []
      );
    } catch (error) {
      console.error("Could not load documents:", error);
      setAdminMessage("❌ Could not load knowledge base documents.");
    }
  }

  // Check whether admin session is valid
  async function checkAdminSession() {
    try {
      const response = await fetch(`${API}/admin/me`, {
        credentials: "include"
      });

      if (!response.ok) {
        setAdminUser(null);
        return false;
      }

      const data = await response.json();

      if (data.logged_in) {
        setAdminUser(data.username);
        return true;
      }

      setAdminUser(null);
      return false;
    } catch {
      setAdminUser(null);
      return false;
    }
  }

  // Open Admin Dashboard or Login page
  async function openAdmin() {
    setLoginMessage("");

    const authenticated = await checkAdminSession();

    if (authenticated) {
      setPage("admin");
      await loadDocuments();
    } else {
      setPage("admin-login");
    }
  }

  // Update login form
  function updateLoginForm(event) {
    const { name, value } = event.target;

    setLoginForm((old) => ({
      ...old,
      [name]: value
    }));
  }

  // Admin Login
  async function handleAdminLogin(event) {
    event.preventDefault();

    if (!loginForm.username.trim() || !loginForm.password) {
      setLoginMessage("❌ Please enter your username and password.");
      return;
    }

    setLoginLoading(true);
    setLoginMessage("");

    try {
      const response = await fetch(`${API}/admin/login`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          username: loginForm.username.trim(),
          password: loginForm.password
        })
      });

      const data = await readResponse(response);

      setAdminUser(data.username);

      setLoginForm({
        username: "",
        password: ""
      });

      setAdminSection("overview");
      setPage("admin");

      await loadDocuments();
    } catch (error) {
      setLoginMessage("❌ " + error.message);
    } finally {
      setLoginLoading(false);
    }
  }

  // Admin Logout
  async function handleAdminLogout() {
    try {
      const response = await fetch(`${API}/admin/logout`, {
        method: "POST",
        credentials: "include"
      });

      await readResponse(response);

      setAdminUser(null);
      setAdminMessage("");
      setLoginMessage("");

      resetSchemeForm();

      setPage("home");
    } catch (error) {
      setAdminMessage("❌ " + error.message);
    }
  }

  // Update password form
  function updatePasswordForm(event) {
    const { name, value } = event.target;

    setPasswordForm((old) => ({
      ...old,
      [name]: value
    }));
  }

  // Change admin password
  async function handleChangePassword(event) {
    event.preventDefault();

    if (
      !passwordForm.current_password ||
      !passwordForm.new_password ||
      !passwordForm.confirm_password
    ) {
      setPasswordMessage("❌ Please fill in all password fields.");
      return;
    }

    if (passwordForm.new_password.length < 8) {
      setPasswordMessage(
        "❌ New password must contain at least 8 characters."
      );
      return;
    }

    if (
      passwordForm.new_password !==
      passwordForm.confirm_password
    ) {
      setPasswordMessage("❌ New passwords do not match.");
      return;
    }

    if (
      passwordForm.current_password ===
      passwordForm.new_password
    ) {
      setPasswordMessage(
        "❌ New password must be different from the current password."
      );
      return;
    }

    setPasswordLoading(true);
    setPasswordMessage("");

    try {
      const response = await fetch(`${API}/admin/change-password`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(passwordForm)
      });

      const data = await readResponse(response);

      setPasswordMessage("✅ " + data.message);

      setPasswordForm({
        current_password: "",
        new_password: "",
        confirm_password: ""
      });
    } catch (error) {
      setPasswordMessage("❌ " + error.message);
    } finally {
      setPasswordLoading(false);
    }
  }

  // Scheme categories
  const categories = useMemo(() => {
    return [
      "All",
      ...new Set(
        schemes.map((scheme) => scheme.category || "Other")
      )
    ];
  }, [schemes]);

  // Government levels
  const levels = ["All", "Central", "State"];

  // Search and filter schemes
  const filteredSchemes = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return schemes.filter((scheme) => {
      const name = scheme.name || scheme.title || "";

      const searchableText = [
        name,
        scheme.description,
        scheme.category,
        scheme.level_name,
        scheme.eligibility,
        scheme.benefits,
        scheme.audience,
        scheme.documents
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !searchText || searchableText.includes(searchText);

      const matchesCategory =
        category === "All" ||
        (scheme.category || "Other") === category;

      const schemeLevel = (scheme.level_name || "").trim().toLowerCase();
      
      const matchesLevel =
        level === "All" ||
        (level === "Central" && schemeLevel.includes("central")) ||
        (level === "State" &&
          schemeLevel !== "" &&
          schemeLevel !== "not specified" &&
          !schemeLevel.includes("central"));

      return (
        matchesSearch &&
        matchesCategory &&
        matchesLevel
      );
    });
  }, [schemes, search, category, level]);

  // AI Chatbot
  async function sendMessage(event) {
    event.preventDefault();

    const text = question.trim();

    if (!text || loading) {
      return;
    }

    setMessages((old) => [
      ...old,
      { role: "user", text }
    ]);

    setQuestion("");
    setLoading(true);

    try {
      const response = await fetch(`${API}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          question: text,
          message: text,
          language
        })
      });

      const data = await readResponse(response);

      const answer =
        data.answer ||
        data.response ||
        data.reply ||
        "No answer was returned. Please try again.";

      setMessages((old) => [
        ...old,
        { role: "assistant", text: answer }
      ]);
    } catch (error) {
      setMessages((old) => [
        ...old,
        {
          role: "assistant",
          text: error.message
            ? `Sorry, something went wrong: ${error.message}`
            : "I couldn't connect to the AI service. Please check your backend and try again."
        }
      ]);
    } finally {
      setLoading(false);
    }
  }

  // Eligibility Checker
  async function checkEligibility(event) {
    event.preventDefault();

    const text = eligibilityText.trim();

    if (!text) {
      setEligibilityResults([]);
      setEligibilitySubmitted(false);
      setEligibilityError("Please describe your details first.");
      return;
    }

    setEligibilityLoading(true);
    setEligibilityError("");
    setEligibilityResults([]);
    setEligibilitySubmitted(false);

    try {
      const response = await fetch(`${API}/eligibility`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          profile: {
            interest: text
          }
        })
      });

      const data = await readResponse(response);

      const results = Array.isArray(data.results)
        ? data.results
        : [];

      setEligibilityResults(results);
      setEligibilitySubmitted(true);

      if (results.length === 0) {
        setEligibilityError(
          "No matching schemes were found. Try describing your interests or needs differently."
        );
      }
    } catch (error) {
      setEligibilityError(
        error.message || "Could not connect to the server."
      );
    } finally {
      setEligibilityLoading(false);
    }
  }

  // Scheme form
  function updateSchemeForm(event) {
    const { name, value } = event.target;

    setSchemeForm((old) => ({
      ...old,
      [name]: value
    }));
  }

  // Reset scheme form
  function resetSchemeForm() {
    setSchemeForm({
      name: "",
      category: "",
      level_name: "",
      description: "",
      eligibility: "",
      benefits: "",
      documents: "",
      application_url: "",
      source_url: ""
    });

    setEditingSchemeId(null);
  }

  // Validate scheme form
  function validateSchemeForm() {
    if (
      !schemeForm.name.trim() ||
      !schemeForm.category.trim() ||
      !schemeForm.description.trim() ||
      !schemeForm.source_url.trim()
    ) {
      setAdminMessage(
        "❌ Please fill in all required fields."
      );
      return false;
    }

    const urls = [
      schemeForm.application_url,
      schemeForm.source_url
    ].filter(Boolean);

    for (const url of urls) {
      try {
        const parsedUrl = new URL(url);

        if (
          parsedUrl.protocol !== "http:" &&
          parsedUrl.protocol !== "https:"
        ) {
          throw new Error();
        }
      } catch {
        setAdminMessage(
          "❌ Please enter valid website URLs beginning with https:// or http://."
        );
        return false;
      }
    }

    return true;
  }

  // Add Scheme
  async function addScheme(event) {
    event.preventDefault();

    if (!validateSchemeForm()) {
      return;
    }

    setAdminLoading(true);
    setAdminMessage("");

    try {
      const response = await fetch(`${API}/schemes`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(schemeForm)
      });

      await readResponse(response);

      setAdminMessage("✅ Scheme added successfully!");

      resetSchemeForm();

      await loadSchemes();
    } catch (error) {
      setAdminMessage("❌ " + error.message);
    } finally {
      setAdminLoading(false);
    }
  }

  // Start editing a scheme
  function startEditingScheme(scheme) {
    if (!scheme.id) {
      setAdminMessage(
        "❌ This scheme does not have a valid database ID."
      );
      return;
    }

    setSchemeForm({
      name: scheme.name || "",
      category: scheme.category || "",
      level_name: scheme.level_name || "",
      description: scheme.description || "",
      eligibility: scheme.eligibility || "",
      benefits: scheme.benefits || "",
      documents: scheme.documents || "",
      application_url: scheme.application_url || "",
      source_url: scheme.source_url || ""
    });

    setEditingSchemeId(scheme.id);
    setAdminMessage("");
    setAdminSection("add");
  }

  // Update Scheme
  async function updateExistingScheme(event) {
    event.preventDefault();

    if (!editingSchemeId) {
      return;
    }

    if (!validateSchemeForm()) {
      return;
    }

    setAdminLoading(true);
    setAdminMessage("");

    try {
      const response = await fetch(
        `${API}/schemes/${editingSchemeId}`,
        {
          method: "PUT",
          credentials: "include",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(schemeForm)
        }
      );

      await readResponse(response);

      resetSchemeForm();

      await loadSchemes();

      setAdminSection("manage");
      setAdminMessage("✅ Scheme updated successfully!");
    } catch (error) {
      setAdminMessage("❌ " + error.message);
    } finally {
      setAdminLoading(false);
    }
  }

  // Delete Scheme
  async function deleteExistingScheme(scheme) {
    if (!scheme.id) {
      setAdminMessage("❌ Invalid scheme ID.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${scheme.name || scheme.title}"?`
    );

    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch(
        `${API}/schemes/${scheme.id}`,
        {
          method: "DELETE",
          credentials: "include"
        }
      );

      await readResponse(response);

      await loadSchemes();

      setAdminMessage("✅ Scheme deleted successfully!");
    } catch (error) {
      setAdminMessage("❌ " + error.message);
    }
  }

  // PDF Upload
  async function uploadPDF(event) {
    event.preventDefault();

    if (!selectedFile) {
      setAdminMessage("❌ Please select a PDF file.");
      return;
    }

    if (
      !selectedFile.name.toLowerCase().endsWith(".pdf") ||
      (
        selectedFile.type &&
        selectedFile.type !== "application/pdf"
      )
    ) {
      setAdminMessage("❌ Only PDF files are supported.");
      return;
    }

    const maxFileSize = 12 * 1024 * 1024;

    if (selectedFile.size > maxFileSize) {
      setAdminMessage(
        "❌ File size exceeds 12 MB. Please select a smaller PDF."
      );
      return;
    }

    if (selectedFile.size === 0) {
      setAdminMessage("❌ The selected file is empty.");
      return;
    }

    setAdminLoading(true);
    setAdminMessage("");

    try {
      const formData = new FormData();

      formData.append("file", selectedFile);

      const response = await fetch(`${API}/upload`, {
        method: "POST",
        credentials: "include",
        body: formData
      });

      const data = await readResponse(response);

      setAdminMessage(
        "✅ " + (data.message || "PDF uploaded successfully!")
      );

      setSelectedFile(null);

      event.target.reset();

      await loadDocuments();
    } catch (error) {
      setAdminMessage("❌ " + error.message);
    } finally {
      setAdminLoading(false);
    }
  }

  // Admin Login Page
  if (page === "admin-login") {
    return (
      <div className="app-shell">
        <header className="topbar">
          <a
            className="brand"
            href="#home"
            onClick={(event) => {
              event.preventDefault();
              setPage("home");
            }}
          >
            <span className="brand-icon">S</span>

            <span>
              Scheme<span className="brand-highlight">Saathi</span>
            </span>
          </a>

          <button
            className="secondary-button"
            onClick={() => setPage("home")}
          >
            ← Back to Website
          </button>
        </header>

        <main>
          <section className="admin-login-section">
            <div className="admin-login-card">
              <div className="admin-login-icon">🔐</div>

              <div className="eyebrow">
                SECURE ADMINISTRATION
              </div>

              <h1>Welcome Back!</h1>

              <p>
                Sign in to access the SchemeSaathi Admin Dashboard.
              </p>

              <form
                className="admin-form"
                onSubmit={handleAdminLogin}
              >
                <div className="admin-field">
                  <label>Admin Username</label>

                  <input
                    type="text"
                    name="username"
                    value={loginForm.username}
                    onChange={updateLoginForm}
                    placeholder="Enter your username"
                    autoComplete="username"
                    required
                  />
                </div>

                <div className="admin-field">
                  <label>Password</label>

                  <input
                    type="password"
                    name="password"
                    value={loginForm.password}
                    onChange={updateLoginForm}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="primary-button full-button"
                  disabled={loginLoading}
                >
                  {loginLoading ? "Signing in..." : "Sign In →"}
                </button>

                {loginMessage && (
                  <p className="admin-feedback">
                    {loginMessage}
                  </p>
                )}
              </form>

              <div className="admin-login-footer">
                <span>🔒</span>
                Secure access for authorised administrators only.
              </div>
            </div>
          </section>
        </main>

        <footer className="footer">
          <p>
            © 2026 SchemeSaathi · Developed by Isha Raut
          </p>
        </footer>
      </div>
    );
  }

  // Admin Dashboard
  function AdminDashboard() {
    const sections = [
      { id: "overview", icon: "▦", label: "Overview" },
      { id: "add", icon: "＋", label: "Add Scheme" },
      { id: "manage", icon: "☷", label: "Manage Schemes" },
      { id: "upload", icon: "⇧", label: "Upload PDF" },
      { id: "knowledge", icon: "▤", label: "Knowledge Base" },
      { id: "password", icon: "🔒︎", label: "Change Password" }
    ];

    return (
      <div className="admin-layout">
        <aside className="admin-sidebar">
          <div className="admin-sidebar-brand">
            <span className="brand-icon">S</span>

            <span>
              Scheme<span className="brand-highlight">Saathi</span>
            </span>
          </div>

          <div className="admin-label">ADMIN PANEL</div>

          <nav className="admin-menu">
            {sections.map((section) => (
              <button
                key={section.id}
                className={
                  adminSection === section.id
                    ? "admin-menu-item active"
                    : "admin-menu-item"
                }
                onClick={() => {
                  setAdminSection(section.id);
                  setAdminMessage("");
                  setPasswordMessage("");
                }}
              >
                <span>{section.icon}</span>
                {section.label}
              </button>
            ))}
          </nav>

          <button
            className="admin-back-button"
            onClick={() => setPage("home")}
          >
            ← Back to Website
          </button>
        </aside>

        <main className="admin-main">
          <header className="admin-header">
            <div>
              <div className="eyebrow">
                SCHEMESAATHI MANAGEMENT
              </div>

              <h1>Admin Dashboard</h1>

              <p>
                Manage government schemes and knowledge resources.
              </p>
            </div>

            <div className="admin-profile">
              <span className="admin-avatar">A</span>

              <div>
                <strong>{adminUser || "Administrator"}</strong>
                <small>Project Admin</small>
              </div>

              <button
                className="admin-outline-button"
                onClick={handleAdminLogout}
              >
                Logout ↗
              </button>
            </div>
          </header>

          {adminSection === "overview" && (
            <>
              <div className="admin-welcome">
                <div>
                  <h2>Welcome to your dashboard! 👋</h2>
                  <p>
                    Here's an overview of your SchemeSaathi platform.
                  </p>
                </div>

                <span>✦</span>
              </div>

              <div className="admin-stats-grid">
                <div className="admin-stat-card">
                  <div className="admin-stat-icon green">▦</div>
                  <span>Total Schemes</span>
                  <strong>{schemes.length}</strong>
                  <small>Available in directory</small>
                </div>

                <div className="admin-stat-card">
                  <div className="admin-stat-icon blue">▤</div>
                  <span>Uploaded Documents</span>
                  <strong>{documents.length}</strong>
                  <small>Knowledge base files</small>
                </div>

                <div className="admin-stat-card">
                  <div className="admin-stat-icon purple">✦</div>
                  <span>AI Assistant</span>
                  <strong>
                    {apiStatus === "Connected" ? "Active" : "Offline"}
                  </strong>
                  <small>Backend connection</small>
                </div>

                <div className="admin-stat-card">
                  <div className="admin-stat-icon orange">◎</div>
                  <span>Languages</span>
                  <strong>3</strong>
                  <small>English, Hindi, Bengali</small>
                </div>
              </div>

              <div className="admin-content-card">
                <div className="admin-card-heading">
                  <div>
                    <h3>Recent Government Schemes</h3>
                    <p>Your current scheme directory.</p>
                  </div>

                  <button
                    className="admin-outline-button"
                    onClick={() => setAdminSection("manage")}
                  >
                    View all →
                  </button>
                </div>

                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Scheme Name</th>
                        <th>Category</th>
                        <th>Level</th>
                      </tr>
                    </thead>

                    <tbody>
                      {schemes.slice(0, 5).map((scheme, index) => (
                        <tr key={scheme.id || index}>
                          <td>{scheme.name || scheme.title}</td>

                          <td>
                            <span className="admin-category-badge">
                              {scheme.category || "Other"}
                            </span>
                          </td>

                          <td>
                            {scheme.level_name || "Not specified"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="admin-quick-actions">
                <button
                  onClick={() => {
                    resetSchemeForm();
                    setAdminMessage("");
                    setAdminSection("add");
                  }}
                >
                  <span>＋</span>
                  <strong>Add New Scheme</strong>
                  <small>Add government programme details</small>
                </button>

                <button
                  onClick={() => {
                    setAdminMessage("");
                    setAdminSection("upload");
                  }}
                >
                  <span>⇧</span>
                  <strong>Upload PDF</strong>
                  <small>Add documents to the knowledge base</small>
                </button>

                <button
                  onClick={() => {
                    setAdminMessage("");
                    loadDocuments();
                    setAdminSection("knowledge");
                  }}
                >
                  <span>▤</span>
                  <strong>Knowledge Base</strong>
                  <small>View uploaded documents</small>
                </button>
              </div>
            </>
          )}

          {adminSection === "add" && (
            <div className="admin-content-card">
              <div className="admin-card-heading">
                <div>
                  <h3>
                    {editingSchemeId
                      ? "Edit Government Scheme"
                      : "Add Government Scheme"}
                  </h3>

                  <p>
                    {editingSchemeId
                      ? "Update the scheme details."
                      : "Enter the details of a new government scheme."}
                  </p>
                </div>

                <span className="admin-heading-icon">
                  {editingSchemeId ? "✏️" : "＋"}
                </span>
              </div>

              <form
                className="admin-form"
                onSubmit={
                  editingSchemeId
                    ? updateExistingScheme
                    : addScheme
                }
              >
                <div className="admin-form-grid">
                  <div className="admin-field">
                    <label>Scheme Name *</label>

                    <input
                      name="name"
                      value={schemeForm.name}
                      onChange={updateSchemeForm}
                      placeholder="Enter scheme name"
                      required
                    />
                  </div>

                  <div className="admin-field">
                    <label>Category *</label>

                    <input
                      name="category"
                      value={schemeForm.category}
                      onChange={updateSchemeForm}
                      placeholder="Education, Agriculture, Health..."
                      required
                    />
                  </div>

                  <div className="admin-field">
                    <label>Government Level</label>

                    <select
                      name="level_name"
                      value={schemeForm.level_name}
                      onChange={updateSchemeForm}
                    >
                      <option value="">Select level</option>
                      <option value="Central Government">
                        Central Government
                      </option>
                      <option value="State Government">
                        State Government
                      </option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div className="admin-field">
                    <label>Application URL</label>

                    <input
                      type="url"
                      name="application_url"
                      value={schemeForm.application_url}
                      onChange={updateSchemeForm}
                      placeholder="https://..."
                    />
                  </div>

                  <div className="admin-field full">
                    <label>Description *</label>

                    <textarea
                      name="description"
                      value={schemeForm.description}
                      onChange={updateSchemeForm}
                      placeholder="Describe the government scheme..."
                      required
                    />
                  </div>

                  <div className="admin-field full">
                    <label>Eligibility Criteria</label>

                    <textarea
                      name="eligibility"
                      value={schemeForm.eligibility}
                      onChange={updateSchemeForm}
                      placeholder="Who can apply?"
                    />
                  </div>

                  <div className="admin-field full">
                    <label>Benefits</label>

                    <textarea
                      name="benefits"
                      value={schemeForm.benefits}
                      onChange={updateSchemeForm}
                      placeholder="What benefits does this scheme provide?"
                    />
                  </div>

                  <div className="admin-field full">
                    <label>Required Documents</label>

                    <textarea
                      name="documents"
                      value={schemeForm.documents}
                      onChange={updateSchemeForm}
                      placeholder="List required documents..."
                    />
                  </div>

                  <div className="admin-field full">
                    <label>Official Source URL *</label>

                    <input
                      type="url"
                      name="source_url"
                      value={schemeForm.source_url}
                      onChange={updateSchemeForm}
                      placeholder="Official government website"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="primary-button admin-submit"
                  disabled={adminLoading}
                >
                  {adminLoading
                    ? editingSchemeId
                      ? "Saving..."
                      : "Adding..."
                    : editingSchemeId
                      ? "Save Changes"
                      : "＋ Add Scheme"}
                </button>

                {editingSchemeId && (
                  <button
                    type="button"
                    className="admin-outline-button"
                    onClick={() => {
                      resetSchemeForm();
                      setAdminMessage("");
                    }}
                  >
                    Cancel
                  </button>
                )}

                {adminMessage && (
                  <p className="admin-feedback">
                    {adminMessage}
                  </p>
                )}
              </form>
            </div>
          )}

          {adminSection === "manage" && (
            <div className="admin-content-card">
              <div className="admin-card-heading">
                <div>
                  <h3>Manage Government Schemes</h3>
                  <p>View all schemes stored in your database.</p>
                </div>

                <button
                  className="admin-outline-button"
                  onClick={loadSchemes}
                >
                  ↻ Refresh
                </button>
              </div>

              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Scheme Name</th>
                      <th>Category</th>
                      <th>Government Level</th>
                      <th>Official Source</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {schemes.map((scheme, index) => (
                      <tr key={scheme.id || index}>
                        <td>{index + 1}</td>

                        <td>{scheme.name || scheme.title}</td>

                        <td>{scheme.category || "Other"}</td>

                        <td>
                          {scheme.level_name || "Not specified"}
                        </td>

                        <td>
                          {scheme.source_url ? (
                            <a
                              href={scheme.source_url}
                              target="_blank"
                              rel="noreferrer"
                              className="admin-link"
                            >
                              Visit ↗
                            </a>
                          ) : (
                            "—"
                          )}
                        </td>

                        <td>
                          <button
                            type="button"
                            className="admin-outline-button"
                            onClick={() => startEditingScheme(scheme)}
                          >
                            ✏️ Edit
                          </button>

                          <button
                            type="button"
                            className="admin-outline-button"
                            onClick={() => deleteExistingScheme(scheme)}
                          >
                            🗑️ Delete
                          </button>
                        </td>
                      </tr>
                    ))}

                    {schemes.length === 0 && (
                      <tr>
                        <td colSpan="6">
                          No schemes available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {adminMessage && (
                <p className="admin-feedback">
                  {adminMessage}
                </p>
              )}
            </div>
          )}

          {adminSection === "upload" && (
            <div className="admin-content-card">
              <div className="admin-card-heading">
                <div>
                  <h3>Upload Scheme PDF</h3>
                  <p>
                    Add government documents to the AI knowledge base.
                  </p>
                </div>

                <span className="admin-heading-icon">⇧</span>
              </div>

              <form
                className="upload-form"
                onSubmit={uploadPDF}
              >
                <div className="upload-dropzone">
                  <div className="upload-icon">📄</div>

                  <h3>Upload your PDF document</h3>

                  <p>
                    Select a government scheme PDF from your computer.
                  </p>

                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={(event) => {
                      setSelectedFile(
                        event.target.files[0] || null
                      );
                      setAdminMessage("");
                    }}
                  />

                  {selectedFile && (
                    <div className="selected-file">
                      📎 {selectedFile.name}
                    </div>
                  )}

                  <small>
                    PDF only · Maximum file size: 12 MB
                  </small>
                </div>

                <button
                  type="submit"
                  className="primary-button admin-submit"
                  disabled={adminLoading}
                >
                  {adminLoading ? "Uploading..." : "⇧ Upload PDF"}
                </button>

                {adminMessage && (
                  <p className="admin-feedback">
                    {adminMessage}
                  </p>
                )}
              </form>
            </div>
          )}

          {adminSection === "knowledge" && (
            <div className="admin-content-card">
              <div className="admin-card-heading">
                <div>
                  <h3>Knowledge Base</h3>

                  <p>
                    Documents uploaded for AI-powered information retrieval.
                  </p>
                </div>

                <button
                  className="admin-outline-button"
                  onClick={loadDocuments}
                >
                  ↻ Refresh
                </button>
              </div>

              <div className="knowledge-summary">
                <div>
                  <span>📚</span>
                  <strong>{documents.length}</strong>
                  <small>Total uploaded documents</small>
                </div>
              </div>

              {documents.length > 0 ? (
                <div className="document-list">
                  {documents.map((doc, index) => (
                    <div
                      className="document-item"
                      key={doc.id || index}
                    >
                      <span className="document-icon">📄</span>

                      <div>
                        <strong>{doc.filename}</strong>
                        <small>PDF document · Knowledge base</small>
                      </div>

                      <span className="document-status">
                        Indexed
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="admin-empty-state">
                  <span>📂</span>

                  <h3>No documents uploaded yet</h3>

                  <p>
                    Upload your first government scheme PDF to get started.
                  </p>

                  <button
                    className="primary-button"
                    onClick={() => setAdminSection("upload")}
                  >
                    Upload PDF →
                  </button>
                </div>
              )}
            </div>
          )}

          {adminSection === "password" && (
            <div className="admin-content-card">
              <div className="admin-card-heading">
                <div>
                  <h3>Change Admin Password</h3>
                  <p>
                    Update your administrator account password securely.
                  </p>
                </div>
              </div>

              <form
                className="admin-form"
                onSubmit={handleChangePassword}
              >
                <div className="admin-form-grid">
                  <div className="admin-field full">
                    <label>Current Password *</label>

                    <input
                      type="password"
                      name="current_password"
                      value={passwordForm.current_password}
                      onChange={updatePasswordForm}
                      autoComplete="current-password"
                      required
                    />
                  </div>

                  <div className="admin-field full">
                    <label>New Password *</label>

                    <input
                      type="password"
                      name="new_password"
                      value={passwordForm.new_password}
                      onChange={updatePasswordForm}
                      minLength={8}
                      autoComplete="new-password"
                      required
                    />

                    <small>Use at least 8 characters.</small>
                  </div>

                  <div className="admin-field full">
                    <label>Confirm New Password *</label>

                    <input
                      type="password"
                      name="confirm_password"
                      value={passwordForm.confirm_password}
                      onChange={updatePasswordForm}
                      minLength={8}
                      autoComplete="new-password"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="primary-button admin-submit"
                  disabled={passwordLoading}
                >
                  {passwordLoading
                    ? "Updating..."
                    : "Update Password"}
                </button>

                {passwordMessage && (
                  <p className="admin-feedback">
                    {passwordMessage}
                  </p>
                )}
              </form>
            </div>
          )}
        </main>
      </div>
    );
  }

  // Admin Dashboard Page
  if (page === "admin") {
    return AdminDashboard();
  }

  // Main Website
  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home">
          <span className="brand-icon">S</span>

          <span>
            Scheme<span className="brand-highlight">Saathi</span>
          </span>
        </a>

        <nav className="nav-links">
          <a href="#home">Home</a>
          <a href="#schemes">Explore Schemes</a>
          <a href="#eligibility">Eligibility</a>
          <a href="#assistant">AI Assistant</a>

          <button
            className="nav-admin-button"
            onClick={openAdmin}
          >
            Admin ↗
          </button>
        </nav>

        <div className="top-actions">
          <select
            aria-label="Choose language"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            className="language-select"
          >
            {languages.map((item) => (
              <option
                key={item.value}
                value={item.value}
              >
                {item.label}
              </option>
            ))}
          </select>

          <button
            className="header-button"
            onClick={() => goTo("assistant")}
          >
            Ask AI <span>↗</span>
          </button>
        </div>
      </header>

      <main>
        {/* HERO SECTION */}
        <section className="hero" id="home">
          <div className="hero-content">
            <div className="eyebrow">
              <span className="live-dot"></span>
              YOUR GUIDE TO GOVERNMENT BENEFITS
            </div>

            <h1>
              Government schemes,
              <br />
              <span>made simple for you.</span>
            </h1>

            <p className="hero-description">
              Discover government schemes, understand eligibility and get answers
              in your language — all with the help of AI.
            </p>

            <div className="hero-buttons">
              <button
                className="primary-button"
                onClick={() => goTo("schemes")}
              >
                Explore schemes <span>→</span>
              </button>

              <button
                className="secondary-button"
                onClick={() => goTo("assistant")}
              >
                <span>✦</span> Ask AI assistant
              </button>
            </div>

            <div className="hero-trust">
              <span>✓ Easy to understand</span>
              <span>✓ Multiple languages</span>
              <span>✓ Official scheme links</span>
            </div>
          </div>

          <div className="hero-art">
            <div className="art-glow"></div>

            <div className="art-card art-card-top">
              <span className="art-card-icon">✦</span>

              <div>
                <strong>AI assistance</strong>
                <small>Answers made simple</small>
              </div>
            </div>

            <div className="india-illustration">
              <img
              src="/india-flag.png"
              alt="Indian National Flag"
              className="india-flag"
              />

              <div className="india-caption">
                One platform.
                <br />
                <strong>Many opportunities.</strong>
              </div>
            </div>

            <div className="art-card art-card-bottom">
              <span className="art-check">✓</span>

              <div>
                <strong>Find your benefits</strong>
                <small>Start exploring today</small>
              </div>
            </div>

            <span className="floating-star star-one">✦</span>
            <span className="floating-star star-two">✧</span>
          </div>
        </section>

        {/* STATS */}
        <section className="stats-row">
          <div>
            <strong>AI</strong>
            <span>Smart assistance</span>
          </div>

          <div>
            <strong>3</strong>
            <span>Languages supported</span>
          </div>

          <div>
            <strong>24/7</strong>
            <span>Explore anytime</span>
          </div>

          <div>
            <strong>Free</strong>
            <span>Easy discovery</span>
          </div>
        </section>

        {/* SCHEME DIRECTORY */}
        <section className="section" id="schemes">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                DISCOVER OPPORTUNITIES
              </div>

              <h2>Explore government schemes</h2>

              <p>
                Find helpful programmes and benefits in one place.
              </p>
            </div>

            <span className="section-symbol">⌕</span>
          </div>

          <div className="search-bar">
            <span>⌕</span>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search scholarships, farmers, women..."
              aria-label="Search government schemes"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
              >
                Clear
              </button>
            )}
          </div>

          <div className="category-tabs">
            {categories.map((item) => (
              <button
                key={item}
                className={
                  category === item
                    ? "category-tab active"
                    : "category-tab"
                }
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="scheme-filter-row">
            <label htmlFor="level-filter">
              Government Level:
            </label>

            <select
              id="level-filter"
              value={level}
              onChange={(event) => setLevel(event.target.value)}
            >
              {levels.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            {(search || category !== "All" || level !== "All") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategory("All");
                  setLevel("All");
                }}
              >
                Clear all filters
              </button>
            )}
          </div>

          <div className="scheme-grid">
            {filteredSchemes.map((scheme, index) => (
              <article
                className="scheme-card"
                key={
                  scheme.id ||
                  scheme.name ||
                  scheme.title ||
                  index
                }
              >
                <div className={`scheme-icon scheme-color-${index % 4}`}>
                  {["🎓", "🌱", "👩‍👧", "🏡"][index % 4]}
                </div>

                <span className="scheme-category">
                  {scheme.category || "Government scheme"}
                </span>

                <h3>
                  {scheme.name || scheme.title || "Government Scheme"}
                </h3>

                <p>
                  {scheme.description ||
                    "Explore this government programme and check its official details."}
                </p>

                <div className="scheme-footer">
                  <span>Learn more</span>

                  <a
                    href={
                      scheme.application_url ||
                      scheme.source_url ||
                      scheme.link ||
                      scheme.url ||
                      "https://www.myscheme.gov.in/"
                    }
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open details for ${scheme.name || scheme.title}`}
                  >
                    ↗
                  </a>
                </div>
              </article>
            ))}

            {filteredSchemes.length === 0 && (
              <div className="empty-state">
                No matching schemes found. Try another search or clear your filters.
              </div>
            )}
          </div>

          <p className="disclaimer">
            Sample scheme information is for discovery only. Always verify eligibility,
            benefits and application dates on the official government website.
          </p>
        </section>

        {/* ELIGIBILITY CHECKER */}
        <section className="eligibility-section" id="eligibility">
          <div className="eligibility-copy">
            <div className="eyebrow">
              PERSONALISED DISCOVERY
            </div>

            <h2>
              Which schemes
              <br />
              <span>might suit you?</span>
            </h2>

            <p>
              Tell us a little about what you're looking for. We'll search the
              available scheme directory for relevant options.
            </p>

            <div className="eligibility-points">
              <span>✓ Simple search</span>
              <span>✓ Relevant suggestions</span>
              <span>✓ Official links to verify</span>
            </div>
          </div>

          <form
            className="eligibility-box"
            onSubmit={checkEligibility}
          >
            <div className="eligibility-box-icon">✦</div>

            <h3>Find relevant schemes</h3>

            <p>
              Enter details such as student, farmer, woman, location or income-related needs.
            </p>

            <label htmlFor="eligibility-input">
              Tell us about yourself
            </label>

            <textarea
              id="eligibility-input"
              value={eligibilityText}
              onChange={(event) => {
                setEligibilityText(event.target.value);
                setEligibilityError("");
                setEligibilitySubmitted(false);
              }}
              placeholder="Example: I am a college student from West Bengal looking for scholarships..."
              required
              maxLength={1000}
            />

            <button
              className="primary-button full-button"
              type="submit"
              disabled={eligibilityLoading}
            >
              {eligibilityLoading
                ? "Checking..."
                : "Find matching schemes →"}
            </button>

            {eligibilityLoading && (
              <small>
                Finding relevant government schemes...
              </small>
            )}

            {eligibilityError && (
              <small className="no-match">
                {eligibilityError}
              </small>
            )}

            {eligibilityResults.length > 0 && (
              <div className="eligibility-results">
                <strong>
                  Possible matches to explore:
                </strong>

                {eligibilityResults.map((item, index) => {
                  const scheme = item.scheme || {};

                  return (
                    <div
                      key={scheme.id || scheme.name || index}
                    >
                      <p>
                        • {scheme.name || scheme.title}
                      </p>

                      {item.match_level && (
                        <small>{item.match_level}</small>
                      )}

                      {item.reasons?.map((reason, i) => (
                        <small key={i}>{reason}</small>
                      ))}

                      {(scheme.application_url || scheme.source_url) && (
                        <p>
                          <a
                            href={
                              scheme.application_url ||
                              scheme.source_url
                            }
                            target="_blank"
                            rel="noreferrer"
                          >
                            Official details ↗
                          </a>
                        </p>
                      )}
                    </div>
                  );
                })}

                <small>
                  These are preliminary recommendations, not official eligibility
                  confirmation. Verify all conditions using the official scheme guidelines.
                </small>
              </div>
            )}

            {eligibilitySubmitted &&
              eligibilityResults.length === 0 &&
              !eligibilityError && (
                <small className="no-match">
                  No matching schemes found. Try providing more details.
                </small>
              )}
          </form>
        </section>

        {/* AI ASSISTANT */}
        <section className="assistant-section" id="assistant">
          <div className="assistant-intro">
            <div className="eyebrow">
              YOUR AI-POWERED GUIDE
            </div>

            <h2>
              Meet your <span>SchemeSaathi.</span>
            </h2>

            <p>
              Ask questions in your preferred language and get easy-to-understand
              guidance about government schemes.
            </p>

            <div className="assistant-status">
              <span
                className={
                  apiStatus === "Connected"
                    ? "status-dot connected"
                    : "status-dot"
                }
              ></span>

              Backend: {apiStatus}
            </div>
          </div>

          <div className="chat-window">
            <div className="chat-header">
              <div className="chat-avatar">✦</div>

              <div>
                <strong>SchemeSaathi AI</strong>

                <small>
                  <span className="live-dot"></span> Your scheme guide
                </small>
              </div>

              <span className="chat-language">
                {language}
              </span>
            </div>

            <div className="chat-messages">
              {messages.map((message, index) => (
                <div
                  className={`message-row ${message.role}`}
                  key={index}
                >
                  {message.role === "assistant" && (
                    <span className="message-avatar">✦</span>
                  )}

                  <div className="message-bubble">
                    {message.text
                      .replace(/\*\*(.*?)\*\*/g, "$1")
                      .replace(/^\s*\*\s+/gm, "• ")}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="typing-indicator">
                  SchemeSaathi is thinking...
                </div>
              )}
            </div>

            <form
              className="chat-input-area"
              onSubmit={sendMessage}
            >
              <input
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="Ask about a government scheme..."
                aria-label="Ask SchemeSaathi a question"
                maxLength={1000}
              />

              <button
                type="submit"
                disabled={loading || !question.trim()}
                aria-label="Send message"
              >
                ➤
              </button>
            </form>

            <div className="chat-note">
              AI responses can make mistakes. Verify important details with official sources.
            </div>
          </div>
        </section>

        {/* BOTTOM CALL TO ACTION */}
        <section className="bottom-cta">
          <div>
            <span className="eyebrow">
              TAKE THE FIRST STEP
            </span>

            <h2>
              Know your options. Find your opportunities.
            </h2>
          </div>

          <button
            className="primary-button"
            onClick={() => goTo("schemes")}
          >
            Explore schemes <span>→</span>
          </button>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="footer">
        <a className="brand" href="#home">
          <span className="brand-icon">S</span>

          <span>
            Scheme<span className="brand-highlight">Saathi</span>
          </span>
        </a>

        <p>
          Making government scheme discovery easier with AI.
        </p>

        <span>
          © 2026 SchemeSaathi · Developed by Isha Raut · Verify details on official portals.
        </span>
      </footer>
    </div>
  );
}

export default App;