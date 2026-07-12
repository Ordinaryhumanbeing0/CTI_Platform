// Aegis CTI Platform - Core Application Logic

// ==========================================================================
// 1. Application State
// ==========================================================================
const state = {
  activeCharts: {},
  cves: [],
  cvesLoaded: false,
  notifications: [
    { id: "notif-1", title: "Active Scanning: CVE-2024-4577", desc: "PHP CGI argument injection scanning increased 240% in the last hour.", time: "10m ago", severity: "critical", unread: true },
    { id: "notif-2", title: "CISA KEV Update", desc: "CVE-2024-3400 (Palo Alto PAN-OS) added to CISA KEV catalog.", time: "2h ago", severity: "warning", unread: true },
    { id: "notif-3", title: "New Threat Advisory", desc: "Technical analysis published for XZ Utils backdoor (CVE-2024-3094).", time: "5h ago", severity: "info", unread: true }
  ],
  cveTable: {
    searchQuery: "",
    severityFilter: "all",
    kevFilter: "all",
    vectorFilter: "all",
    sortColumn: "cvss",
    sortDirection: "desc",
    currentPage: 1,
    itemsPerPage: 10
  },
  newsFilter: {
    searchQuery: "",
    sourceFilter: "all",
    vendorFilter: "all"
  }
};
window.liveCVEs = [];

// ==========================================================================
// 2. Routing & Navigation
// ==========================================================================
const routes = {
  "#/dashboard": { title: "Dashboard", subtitle: "Security Operations Center Threat Feed", render: renderDashboard },
  "#/cves": { title: "CVE Database", subtitle: "Vulnerability Intelligence Repository", render: renderCVEDatabase },
  "#/cve/": { title: "CVE Dossier", subtitle: "Vulnerability Deep Dive & Risk Analysis", render: renderCVEDetail },
  "#/news": { title: "Threat News", subtitle: "RSS Security News Feed Aggregator", render: renderThreatNews },
  "#/analytics": { title: "Analytics", subtitle: "Threat Landscape Insights & Metrics", render: renderAnalytics },
  "#/search": { title: "Search Results", subtitle: "Global CTI Search Engine", render: renderSearch },
  "#/about": { title: "About Platform", subtitle: "Data Pipeline & System Specifications", render: renderAbout }
};

function router() {
  const hash = window.location.hash || "#/dashboard";
  let matchedRoute = null;
  let param = null;

  // Handle parameterized routes like #/cve/CVE-2024-3094
  if (hash.startsWith("#/cve/")) {
    matchedRoute = routes["#/cve/"];
    param = hash.replace("#/cve/", "");
  } else if (hash.startsWith("#/search")) {
    matchedRoute = routes["#/search"];
    const urlParams = new URLSearchParams(hash.includes("?") ? hash.split("?")[1] : "");
    param = urlParams.get("q") || "";
  } else {
    matchedRoute = routes[hash] || routes["#/dashboard"];
  }

  // Update Page Title and Subtitle in Header
  document.getElementById("page-title").textContent = matchedRoute.title;
  document.getElementById("page-subtitle").textContent = matchedRoute.subtitle;

  // Highlight active link in sidebar
  document.querySelectorAll(".nav-link").forEach(link => {
    link.classList.remove("active");
  });
  
  // Find which sidebar link to highlight
  let baseHash = hash;
  if (hash.startsWith("#/cve/")) baseHash = "#/cves";
  if (hash.startsWith("#/search")) baseHash = "#/search";
  
  const activeLink = document.querySelector(`.nav-link[href="${baseHash}"]`);
  if (activeLink) activeLink.classList.add("active");

  // Show loader before rendering
  const contentArea = document.getElementById("content-area");
  contentArea.innerHTML = `
    <div class="loader-container">
      <div class="cyber-spinner"></div>
      <p class="loader-text">Decrypting Threat Intelligence Feed...</p>
    </div>
  `;

  // Close mobile sidebar if open
  closeMobileSidebar();

  // Render view after a tiny simulated delay for premium cyber feel
  setTimeout(() => {
    try {
      matchedRoute.render(contentArea, param);
      // Initialize/refresh Lucide icons
      if (typeof lucide !== "undefined") {
        lucide.createIcons();
      }
    } catch (error) {
      console.error("Error rendering view:", error);
      contentArea.innerHTML = `
        <div class="empty-state">
          <i data-lucide="alert-triangle" style="color: var(--color-critical);"></i>
          <h3>Render Error</h3>
          <p>Failed to load the requested view. Check console for details.</p>
          <a href="#/dashboard" class="btn btn-primary" style="margin-top: 1rem;">Return to Dashboard</a>
        </div>
      `;
      lucide.createIcons();
    }
  }, 300);
}

// ==========================================================================
// 3. UI Interactions & Event Listeners
// ==========================================================================
document.addEventListener("DOMContentLoaded", () => {
  // Initialize Router
  window.addEventListener("hashchange", router);
  window.addEventListener("load", router);

  // Initialize Global Search Input Event (Enter key)
  const globalSearch = document.getElementById("global-search-input");
  globalSearch.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      const query = globalSearch.value.trim();
      if (query) {
        window.location.hash = `#/search?q=${encodeURIComponent(query)}`;
        globalSearch.value = ""; // clear input
      }
    }
  });

  // Keyboard shortcut '/' to focus search
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== globalSearch) {
      e.preventDefault();
      globalSearch.focus();
    }
  });

  // Mobile Sidebar Toggle
  const mobileToggle = document.getElementById("mobile-toggle");
  const sidebar = document.getElementById("sidebar");
  const sidebarOverlay = document.getElementById("sidebar-overlay");

  mobileToggle.addEventListener("click", () => {
    sidebar.classList.toggle("open");
    sidebarOverlay.classList.toggle("show");
  });

  sidebarOverlay.addEventListener("click", closeMobileSidebar);

  // Notification Dropdown Toggle
  const notifBtn = document.getElementById("notification-btn");
  const notifDropdown = document.getElementById("notification-dropdown");
  
  notifBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    notifDropdown.classList.toggle("show");
  });

  document.addEventListener("click", (e) => {
    if (!notifDropdown.contains(e.target) && e.target !== notifBtn) {
      notifDropdown.classList.remove("show");
    }
  });

  // Mark all notifications read
  const markAllReadBtn = document.getElementById("mark-all-read");
  markAllReadBtn.addEventListener("click", () => {
    state.notifications.forEach(n => n.unread = false);
    updateNotificationsUI();
  });

  // Initial Notifications Load
  updateNotificationsUI();
  
  // Set sync timestamp
  const date = new Date();
  document.getElementById("sync-timestamp").textContent = date.toLocaleTimeString();

  // Start polling
  initPolling();
});

function closeMobileSidebar() {
  const sidebar = document.getElementById("sidebar");
  const sidebarOverlay = document.getElementById("sidebar-overlay");
  if (sidebar && sidebarOverlay) {
    sidebar.classList.remove("open");
    sidebarOverlay.classList.remove("show");
  }
}

function updateNotificationsUI() {
  const notifBadge = document.getElementById("notif-badge");
  const unreadCount = state.notifications.filter(n => n.unread).length;
  
  if (unreadCount > 0) {
    notifBadge.style.display = "flex";
    notifBadge.textContent = unreadCount;
  } else {
    notifBadge.style.display = "none";
  }

  const listContainer = document.getElementById("notification-list");
  if (state.notifications.length === 0) {
    listContainer.innerHTML = `
      <div style="padding: 1.5rem; text-align: center; color: var(--text-muted); font-size: 0.8rem;">
        No active alerts.
      </div>
    `;
    return;
  }

  listContainer.innerHTML = state.notifications.map(n => `
    <div class="notif-item ${n.unread ? 'unread' : ''}" onclick="handleNotifClick('${n.id}')">
      <div class="notif-icon-wrapper ${n.severity}">
        <i data-lucide="${n.severity === 'critical' ? 'shield-alert' : n.severity === 'warning' ? 'alert-triangle' : 'info'}" style="width: 14px; height: 14px;"></i>
      </div>
      <div class="notif-content">
        <span class="notif-title">${n.title}</span>
        <span class="notif-desc">${n.desc}</span>
        <span class="notif-time">${n.time}</span>
      </div>
    </div>
  `).join("");
  
  if (typeof lucide !== "undefined") {
    lucide.createIcons();
  }
}

window.handleNotifClick = function(id) {
  const notif = state.notifications.find(n => n.id === id);
  if (notif) {
    notif.unread = false;
    updateNotificationsUI();
    document.getElementById("notification-dropdown").classList.remove("show");
    
    // Redirect if it mentions a specific CVE
    if (id === "notif-1") window.location.hash = "#/cve/CVE-2024-4577";
    if (id === "notif-2") window.location.hash = "#/cve/CVE-2024-3400";
    if (id === "notif-3") window.location.hash = "#/cve/CVE-2024-3094";
  }
};

// ==========================================================================
// 4. View Renderers
// ==========================================================================

// --- 4.1 Dashboard View ---
async function renderDashboard(container) {
  const fallbackStats = { total: 0, critical: 0, high: 0, medium: 0, low: 0, kev: 0, avgEpss: 0 };
  let payload = { article_count: 0, source_count: 0, recent_articles: [], cve_count: 0, cves: [] };

  try {
    const response = await fetch('/api/dashboard/summary');
    if (response.ok) {
      payload = await response.json();
    }
  } catch (error) {
    console.error('Failed to load dashboard summary:', error);
  }

  const cves = (payload.cves || []).filter(Boolean);
  const total = cves.length || payload.cve_count || 0;
  const critical = cves.filter(c => (c.severity || '').toLowerCase() === 'critical').length;
  const high = cves.filter(c => (c.severity || '').toLowerCase() === 'high').length;
  const medium = cves.filter(c => (c.severity || '').toLowerCase() === 'medium').length;
  const low = cves.filter(c => (c.severity || '').toLowerCase() === 'low').length;
  const kevCount = cves.filter(c => c.kev || false).length;
  const avgEpss = total ? ((cves.reduce((sum, c) => sum + (Number(c.cvss) || 0), 0) / total)).toFixed(1) : '0.0';
  const recentCVEs = cves.slice(0, 5);
  const recentNews = (payload.recent_articles || []).slice(0, 4);

  container.innerHTML = `
    <div class="dashboard-grid">
      <!-- 1. Stats Grid -->
      <section class="grid-cols-4">
        <!-- Card 1: Total & KEV -->
        <div class="card">
          <div class="card-title">
            <span>Total Vulnerabilities</span>
            <i data-lucide="shield"></i>
          </div>
          <div class="stat-value" id="stat-total-cves">${payload.cve_count || fallbackStats.total}</div>
          <div class="stat-trend">
            <span class="trend-neutral">Database active</span>
          </div>
          <div class="stat-progress-bar">
            <div class="stat-progress-fill cyan" style="width: 100%"></div>
          </div>
        </div>

        <!-- Card 2: Critical & High -->
        <div class="card">
          <div class="card-title">
            <span>Critical Severity</span>
            <i data-lucide="flame" style="color: var(--color-critical);"></i>
          </div>
          <div class="stat-value" id="stat-critical-cves" style="color: var(--color-critical);">${critical}</div>
          <div class="stat-trend">
            <span class="trend-up"><i data-lucide="trending-up" class="inline-icon"></i> Active threats</span>
          </div>
          <div class="stat-progress-bar">
            <div class="stat-progress-fill critical" id="stat-critical-fill" style="width: ${total ? (critical/total*100).toFixed(0) : 0}%"></div>
          </div>
        </div>

        <!-- Card 3: CISA KEV -->
        <div class="card">
          <div class="card-title">
            <span>CISA KEV Catalog</span>
            <i data-lucide="alert-octagon" style="color: var(--color-high);"></i>
          </div>
          <div class="stat-value" id="stat-kev-cves" style="color: var(--color-high);">${kevCount}</div>
          <div class="stat-trend">
            <span class="trend-up"><i data-lucide="shield-alert" class="inline-icon"></i> Known Exploited</span>
          </div>
          <div class="stat-progress-bar">
            <div class="stat-progress-fill high" id="stat-kev-fill" style="width: ${total ? (kevCount/total*100).toFixed(0) : 0}%"></div>
          </div>
        </div>

        <!-- Card 4: Avg EPSS -->
        <div class="card">
          <div class="card-title">
            <span>Avg EPSS Score</span>
            <i data-lucide="target" style="color: var(--accent-cyan);"></i>
          </div>
          <div class="stat-value" id="stat-avg-epss">${avgEpss}%</div>
          <div class="stat-trend">
            <span class="trend-neutral">Exploitation probability</span>
          </div>
          <div class="stat-progress-bar">
            <div class="stat-progress-fill cyan" id="stat-epss-fill" style="width: ${avgEpss}%"></div>
          </div>
        </div>
      </section>

      <!-- 2. Main Dashboard Layout (Two Columns) -->
      <div class="dashboard-main-layout">
        
        <!-- Left Column: Recent CVEs & News -->
        <div style="display: flex; flex-direction: column; gap: 1.5rem;">
          
          <!-- Recent CVEs Table -->
          <div class="card" style="padding: 1.25rem;">
            <div class="card-title" style="margin-bottom: 0.5rem;">
              <h3 style="font-size: 1.15rem; color: var(--text-primary);">Recently Published CVEs</h3>
              <a href="#/cves" class="text-btn text-xs">View Database <i data-lucide="arrow-right" style="width:12px; height:12px;"></i></a>
            </div>
            <div class="table-container">
              <table class="cve-table">
                <thead>
                  <tr>
                    <th>CVE ID</th>
                    <th>Vendor / Product</th>
                    <th>CVSS</th>
                    <th>Severity</th>
                    <th>EPSS</th>
                    <th>KEV</th>
                  </tr>
                </thead>
                <tbody id="dashboard-recent-cves-body">
                  ${recentCVEs.map(c => {
                    const cvss = c.cvss ? Number(c.cvss).toFixed(1) : 'N/A';
                    const severity = c.severity ? c.severity : 'Unknown';
                    const severityClass = c.severity ? c.severity.toLowerCase() : 'unknown';
                    const epss = c.epss ? (Number(c.epss) * 100).toFixed(2) : 'N/A';
                    const vendor = c.vendor || 'Not Enriched';
                    const product = c.product || 'Unknown';
                    return `
                      <tr class="table-row-hover" onclick="window.location.hash='#/cve/${c.id}'">
                        <td style="font-family: var(--font-mono); color: var(--accent-cyan);">${c.id}</td>
                        <td>
                          <div style="font-weight: 500;">${vendor}</div>
                          <div style="font-size: 0.75rem; color: var(--text-muted);">${product}</div>
                        </td>
                        <td style="font-weight: 600; text-align: center;">${cvss}</td>
                        <td><span class="badge badge-${severityClass}">${severity}</span></td>
                        <td style="font-family: var(--font-mono); text-align: center;">${epss}${epss !== 'N/A' ? '%' : ''}</td>
                        <td>${c.kev ? '<span class="badge badge-kev">KEV</span>' : '<span style="color: var(--text-muted); font-size: 0.75rem;">—</span>'}</td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Recent RSS Security News -->
          <div class="card">
            <div class="card-title">
              <h3 style="font-size: 1.15rem; color: var(--text-primary);">Latest Threat Advisory News</h3>
              <a href="#/news" class="text-btn text-xs">All Articles <i data-lucide="arrow-right" style="width:12px; height:12px;"></i></a>
            </div>
            <div id="dashboard-recent-news-grid" style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; margin-top: 0.75rem;">
              ${recentNews.map(n => `
                <div class="search-mini-card" style="justify-content: space-between; min-height: 140px; cursor: pointer;" onclick="window.location.hash='#/news'">
                  <div>
                    <div style="display: flex; justify-content: space-between; font-size: 0.7rem; color: var(--text-muted); margin-bottom: 0.25rem;">
                      <span>${n.source || 'Unknown Feed'}</span>
                      <span>${n.published_date ? new Date(n.published_date).toLocaleDateString() : 'No date'}</span>
                    </div>
                    <h4 style="font-size: 0.85rem; font-weight: 600; line-height: 1.3; color: var(--text-primary); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${n.title}</h4>
                  </div>
                  <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.5rem; font-size: 0.75rem;">
                    <span style="color: var(--accent-cyan); font-weight: 500;">${n.tags || 'Threat Intel'}</span>
                    <span style="color: var(--text-muted);">${n.url ? 'Read' : ''}</span>
                  </div>
                </div>
              `).join("")}
            </div>
          </div>
        </div>

        <!-- Right Column: Top 10 CVEs & Timeline -->
        <div style="display: flex; flex-direction: column; gap: 1.5rem;">
          
          <!-- Top 10 Most Dangerous -->
          <div class="card" style="padding: 1.25rem;">
            <div class="card-title" style="margin-bottom: 0.5rem;">
              <h3 style="font-size: 1.15rem; color: var(--text-primary);">Top Risk Vulnerabilities</h3>
              <i data-lucide="activity" style="color: var(--color-critical);"></i>
            </div>
            <div id="dashboard-top-risk-list" style="display: flex; flex-direction: column; gap: 0.75rem; max-height: 320px; overflow-y: auto; padding-right: 0.25rem; margin-top: 0.75rem;">
              ${recentCVEs.map(c => {
                const cvss = c.cvss ? Number(c.cvss).toFixed(1) : 'N/A';
                const severity = c.severity || 'Unknown';
                const severityClass = (c.severity || 'unknown').toLowerCase();
                const product = c.product || 'Not Enriched';
                return `
                  <div style="display: flex; align-items: center; justify-content: space-between; padding: 0.5rem; background-color: rgba(11, 18, 32, 0.4); border: 1px solid var(--border-color); border-radius: var(--radius-md); cursor: pointer;" onclick="window.location.hash='#/cve/${c.id}'">
                    <div style="display: flex; flex-direction: column; gap: 0.15rem;">
                      <span style="font-family: var(--font-mono); font-weight: 600; font-size: 0.85rem; color: var(--accent-cyan);">${c.id}</span>
                      <span style="font-size: 0.7rem; color: var(--text-secondary); max-width: 150px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${product}</span>
                    </div>
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                      <span class="badge badge-${severityClass}" style="font-size: 0.65rem; padding: 0.15rem 0.35rem; min-width: 35px; text-align: center;">${cvss}</span>
                      ${c.kev ? '<span class="badge badge-kev" style="font-size: 0.6rem; padding: 0.15rem 0.3rem;">KEV</span>' : ''}
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>

          <!-- Timeline -->
          <div class="card" style="padding: 1.25rem;">
            <div class="card-title">
              <h3 style="font-size: 1.15rem; color: var(--text-primary);">Updates Timeline</h3>
              <i data-lucide="clock" style="color: var(--accent-blue);"></i>
            </div>
            <div class="timeline-list" id="dashboard-timeline-list">
              ${recentCVEs.length > 0 ? recentCVEs.map(c => `
                <div class="timeline-item">
                  <span class="timeline-marker info"></span>
                  <div class="timeline-time">${c.published_date ? new Date(c.published_date).toLocaleDateString() : 'Recent'}</div>
                  <h4 class="timeline-header">${c.id}</h4>
                  <p class="timeline-desc">${c.description ? c.description.slice(0, 120) : 'CVE record available.'}</p>
                </div>
              `).join("") : '<div class="empty-state">No recent CVE activity yet.</div>'}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// --- 4.2 CVE Database View ---
async function renderCVEDatabase(container) {
  // Render search filter layout
  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 1rem;">
      <!-- Filters -->
      <div class="filter-bar">
        <div class="input-group">
          <label for="db-search">Search CVE / Product / Vendor</label>
          <div style="position: relative;">
            <input type="text" id="db-search" class="form-control" placeholder="Type to search..." value="${state.cveTable.searchQuery}">
          </div>
        </div>
        
        <div class="input-group">
          <label for="filter-severity">Severity</label>
          <select id="filter-severity" class="form-control">
            <option value="all" ${state.cveTable.severityFilter === 'all' ? 'selected' : ''}>All Severities</option>
            <option value="critical" ${state.cveTable.severityFilter === 'critical' ? 'selected' : ''}>Critical</option>
            <option value="high" ${state.cveTable.severityFilter === 'high' ? 'selected' : ''}>High</option>
            <option value="medium" ${state.cveTable.severityFilter === 'medium' ? 'selected' : ''}>Medium</option>
            <option value="low" ${state.cveTable.severityFilter === 'low' ? 'selected' : ''}>Low</option>
          </select>
        </div>

        <div class="input-group">
          <label for="filter-kev">CISA KEV</label>
          <select id="filter-kev" class="form-control">
            <option value="all" ${state.cveTable.kevFilter === 'all' ? 'selected' : ''}>All Vulnerabilities</option>
            <option value="kev" ${state.cveTable.kevFilter === 'kev' ? 'selected' : ''}>Exploited (KEV Only)</option>
            <option value="non-kev" ${state.cveTable.kevFilter === 'non-kev' ? 'selected' : ''}>Not Exploited</option>
          </select>
        </div>

        <div class="input-group">
          <label for="filter-vector">Attack Vector</label>
          <select id="filter-vector" class="form-control">
            <option value="all" ${state.cveTable.vectorFilter === 'all' ? 'selected' : ''}>All Vectors</option>
            <option value="network" ${state.cveTable.vectorFilter === 'network' ? 'selected' : ''}>Network</option>
            <option value="adjacent" ${state.cveTable.vectorFilter === 'adjacent' ? 'selected' : ''}>Adjacent</option>
            <option value="local" ${state.cveTable.vectorFilter === 'local' ? 'selected' : ''}>Local</option>
            <option value="physical" ${state.cveTable.vectorFilter === 'physical' ? 'selected' : ''}>Physical</option>
          </select>
        </div>
      </div>

      <!-- Database Table Card -->
      <div class="card" style="padding: 1.25rem;">
        <div class="table-container">
          <table class="cve-table" id="db-table">
            <thead>
              <tr>
                <th style="cursor:pointer;" data-sort="id">CVE ID ${getSortArrow('id')}</th>
                <th style="cursor:pointer;" data-sort="cvss">CVSS ${getSortArrow('cvss')}</th>
                <th style="cursor:pointer;" data-sort="severity">Severity ${getSortArrow('severity')}</th>
                <th style="cursor:pointer;" data-sort="published">Published ${getSortArrow('published')}</th>
                <th style="cursor:pointer;" data-sort="vendor">Vendor ${getSortArrow('vendor')}</th>
                <th style="cursor:pointer;" data-sort="product">Product ${getSortArrow('product')}</th>
                <th style="cursor:pointer;" data-sort="epss">EPSS ${getSortArrow('epss')}</th>
                <th>KEV</th>
                <th>Vector</th>
              </tr>
            </thead>
            <tbody id="db-table-body">
              <!-- Dynamically populated -->
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div class="pagination" id="db-pagination">
          <!-- Dynamically populated -->
        </div>
      </div>
    </div>
  `;

  document.querySelectorAll("[data-sort]").forEach(header => {
    header.addEventListener("click", () => {
      handleSort(header.dataset.sort);
      // Update just the sort arrows without re-rendering the entire view
      document.querySelectorAll("[data-sort]").forEach(h => {
        const col = h.dataset.sort;
        const arrowSpan = h.querySelector(".sort-icon");
        if (!arrowSpan) return;
        if (state.cveTable.sortColumn !== col) {
          arrowSpan.textContent = "↕";
          arrowSpan.style.color = "";
        } else {
          arrowSpan.textContent = state.cveTable.sortDirection === "asc" ? "▲" : "▼";
          arrowSpan.style.color = "var(--accent-cyan)";
        }
      });
      updateCVETable();
    });
  });

  // Attach event listeners to filters
  document.getElementById("db-search").addEventListener("input", (e) => {
    state.cveTable.searchQuery = e.target.value;
    state.cveTable.currentPage = 1;
    updateCVETable();
  });

  document.getElementById("filter-severity").addEventListener("change", (e) => {
    state.cveTable.severityFilter = e.target.value;
    state.cveTable.currentPage = 1;
    updateCVETable();
  });

  document.getElementById("filter-kev").addEventListener("change", (e) => {
    state.cveTable.kevFilter = e.target.value;
    state.cveTable.currentPage = 1;
    updateCVETable();
  });

  document.getElementById("filter-vector").addEventListener("change", (e) => {
    state.cveTable.vectorFilter = e.target.value;
    state.cveTable.currentPage = 1;
    updateCVETable();
  });

  await loadLiveCVEs();
  updateCVETable();
}

function getSortArrow(column) {
  if (state.cveTable.sortColumn !== column) return `<span class="sort-icon">↕</span>`;
  return state.cveTable.sortDirection === "asc" ? `<span class="sort-icon" style="color: var(--accent-cyan);">▲</span>` : `<span class="sort-icon" style="color: var(--accent-cyan);">▼</span>`;
}

function handleSort(column) {
  if (state.cveTable.sortColumn === column) {
    state.cveTable.sortDirection = state.cveTable.sortDirection === "asc" ? "desc" : "asc";
  } else {
    state.cveTable.sortColumn = column;
    state.cveTable.sortDirection = "desc"; // default to desc
  }
}

async function loadLiveCVEs(force = false) {
  if (state.cvesLoaded && !force) return state.cves;

  try {
    const response = await fetch('/api/dashboard/summary');
    if (!response.ok) throw new Error(`Dashboard API returned ${response.status}`);
    const data = await response.json();
    state.cves = Array.isArray(data.cves) ? data.cves : [];
    state.cvesLoaded = true;
  } catch (error) {
    console.error("Error loading CVEs:", error);
    state.cves = [];
    state.cvesLoaded = true;
  }

  return state.cves;
}

function compareCVEs(a, b) {
  const column = state.cveTable.sortColumn;
  const direction = state.cveTable.sortDirection === "asc" ? 1 : -1;
  const severityRank = { critical: 4, high: 3, medium: 2, low: 1 };

  const valueFor = (cve) => {
    if (column === "cvss" || column === "epss") return Number(cve[column]) || 0;
    if (column === "published") return cve.published_date ? new Date(cve.published_date).getTime() : 0;
    if (column === "severity") return severityRank[String(cve.severity || "").toLowerCase()] || 0;
    return String(cve[column] || "").toLowerCase();
  };

  const left = valueFor(a);
  const right = valueFor(b);
  if (left < right) return -1 * direction;
  if (left > right) return 1 * direction;
  return 0;
}

function formatDate(value) {
  if (!value) return "Unknown";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown" : date.toLocaleDateString();
}

function formatScore(value) {
  const score = Number(value);
  return Number.isFinite(score) ? score.toFixed(1) : "N/A";
}

function formatPercent(value) {
  const score = Number(value);
  return Number.isFinite(score) ? `${(score * 100).toFixed(2)}%` : "N/A";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function updateCVETable() {
    const tbody = document.getElementById("db-table-body");
    const pagination = document.getElementById("db-pagination");

    if (!tbody || !pagination) return;

    const q = state.cveTable.searchQuery.trim().toLowerCase();
    let filtered = state.cves.filter(c => {
        const searchable = [c.id, c.vendor, c.product, c.description]
            .map(value => String(value || "").toLowerCase());
        const severity = String(c.severity || "").toLowerCase();
        const vector = String(c.attack_vector || "").toLowerCase();
        const matchesSearch = !q || searchable.some(value => value.includes(q));
        const matchesSeverity = state.cveTable.severityFilter === "all" || severity === state.cveTable.severityFilter;
        const matchesKev =
            state.cveTable.kevFilter === "all" ||
            (state.cveTable.kevFilter === "kev" && Boolean(c.kev)) ||
            (state.cveTable.kevFilter === "non-kev" && !c.kev);
        const matchesVector = state.cveTable.vectorFilter === "all" || vector === state.cveTable.vectorFilter;

        return matchesSearch && matchesSeverity && matchesKev && matchesVector;
    });
    filtered.sort(compareCVEs);

    // Pagination
    const totalItems = filtered.length;
    const totalPages = Math.ceil(totalItems / state.cveTable.itemsPerPage) || 1;

    if (state.cveTable.currentPage > totalPages) {
        state.cveTable.currentPage = totalPages;
    }

    const startIndex =
        (state.cveTable.currentPage - 1) *
        state.cveTable.itemsPerPage;

    const paginated =
        filtered.slice(
            startIndex,
            startIndex + state.cveTable.itemsPerPage
        );

    if (paginated.length === 0) {

        tbody.innerHTML = `
        <tr>
            <td colspan="9">
                No CVEs Found
            </td>
        </tr>
        `;

        pagination.innerHTML = "";
        return;
    }

    tbody.innerHTML = paginated.map(c => {
        const severity = c.severity || "Unknown";
        const severityClass = severity.toLowerCase();
        return `
        <tr class="table-row-hover" data-cve-id="${escapeHtml(c.id)}">
            <td style="font-family: var(--font-mono); color: var(--accent-cyan);">${escapeHtml(c.id)}</td>
            <td style="font-weight: 600; text-align: center;">${formatScore(c.cvss)}</td>
            <td><span class="badge badge-${escapeHtml(severityClass)}">${escapeHtml(severity)}</span></td>
            <td>${formatDate(c.published_date)}</td>
            <td>${escapeHtml(c.vendor || "Not Enriched")}</td>
            <td>${escapeHtml(c.product || "Unknown")}</td>
            <td style="font-family: var(--font-mono); text-align: center;">${formatPercent(c.epss)}</td>
            <td>${c.kev ? '<span class="badge badge-kev">KEV</span>' : '<span style="color: var(--text-muted); font-size: 0.75rem;">No</span>'}</td>
            <td>${escapeHtml(c.attack_vector || "Unknown")}</td>
        </tr>
    `;
    }).join("");

    tbody.querySelectorAll("[data-cve-id]").forEach(row => {
        row.addEventListener("click", () => {
            window.location.hash = `#/cve/${encodeURIComponent(row.dataset.cveId)}`;
        });
    });

    const endNum = Math.min(
        startIndex + state.cveTable.itemsPerPage,
        totalItems
    );

    pagination.innerHTML = `
        <div>
            Showing ${startIndex + 1} -
            ${endNum}
            of
            ${totalItems}
        </div>

        <div class="pagination-controls">

            <button
                class="btn btn-secondary text-xs"
                data-page-delta="-1"
                ${state.cveTable.currentPage === 1 ? "disabled" : ""}>
                Prev
            </button>

            <span style="padding:0 1rem;">
                Page ${state.cveTable.currentPage}
                of
                ${totalPages}
            </span>

            <button
                class="btn btn-secondary text-xs"
                data-page-delta="1"
                ${state.cveTable.currentPage === totalPages ? "disabled" : ""}>
                Next
            </button>

        </div>
    `;

    pagination.querySelectorAll("[data-page-delta]").forEach(button => {
        button.addEventListener("click", () => {
            state.cveTable.currentPage += Number(button.dataset.pageDelta);
            updateCVETable();
        });
    });
}

// --- 4.3 CVE Detail View ---
async function renderCVEDetail(container, cveId) {
  await loadLiveCVEs();
  const decodedId = decodeURIComponent(cveId || "");
  const cve = state.cves.find(c => c.id === decodedId);

  if (!cve) {
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="shield-question" style="color: var(--color-critical); width:48px; height:48px;"></i>
        <h3>CVE Dossier Not Found</h3>
        <p>Vulnerability identifier "${cveId}" could not be found in our intelligence database.</p>
        <a href="#/cves" class="btn btn-primary" style="margin-top: 1.5rem;">Return to Database</a>
      </div>
    `;
    return;
  }

  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const cvss = Number(cve.cvss) || 0;
  const epss = Number(cve.epss) || 0;
  const offset = circumference - (cvss / 10) * circumference;
  const severity = cve.severity || "Unknown";
  const severityClass = severity.toLowerCase();
  const references = Array.isArray(cve.references) ? cve.references : [];
  
  let cvssColor = "var(--accent-cyan)";
  if (severityClass === "critical") cvssColor = "var(--color-critical)";
  else if (severityClass === "high") cvssColor = "var(--color-high)";
  else if (severityClass === "medium") cvssColor = "var(--color-medium)";
  else if (severityClass === "low") cvssColor = "var(--color-low)";

  container.innerHTML = `
    <div class="detail-layout">
      <!-- Left: Dossier Body -->
      <article class="dossier-card">
        <div class="dossier-header">
          <div class="dossier-id-section">
            <h2>${escapeHtml(cve.id)}</h2>
            <div class="dossier-meta">
              <span>Published: <strong>${formatDate(cve.published_date)}</strong></span>
              <span>Modified: <strong>${formatDate(cve.modified_date)}</strong></span>
              <span>Class: <strong style="color: var(--accent-cyan);">${escapeHtml(cve.cwe || "Unknown")}</strong></span>
            </div>
          </div>
          <div style="display: flex; gap: 0.5rem;">
            <span class="badge badge-${escapeHtml(severityClass)}" style="font-size: 0.85rem; padding: 0.3rem 0.75rem;">${escapeHtml(severity)} Severity</span>
            ${cve.kev ? '<span class="badge badge-kev" style="font-size: 0.85rem; padding: 0.3rem 0.75rem;">CISA KEV</span>' : ''}
          </div>
        </div>

        <!-- Description -->
        <h3 class="section-title"><i data-lucide="align-left"></i> Description</h3>
        <div class="description-box">
          ${escapeHtml(cve.description || "No description available yet.")}
        </div>

        <!-- Risk Factors (CVSS Details) -->
        <h3 class="section-title"><i data-lucide="shield-alert"></i> CVSS v3.1 Vector Analysis</h3>
        <div class="details-list">
          <div class="detail-item">
            <span class="detail-label">Attack Vector (AV)</span>
            <span class="detail-value">${escapeHtml(cve.attack_vector || "Unknown")}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Attack Complexity (AC)</span>
            <span class="detail-value">${escapeHtml(cve.attack_complexity || "Unknown")}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Privileges Required (PR)</span>
            <span class="detail-value">${escapeHtml(cve.privileges_required || "Unknown")}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">User Interaction (UI)</span>
            <span class="detail-value">${escapeHtml(cve.user_interaction || "Unknown")}</span>
          </div>
        </div>

        <!-- Technical / Products affected -->
        <h3 class="section-title"><i data-lucide="cpu"></i> Affected Infrastructure</h3>
        <div class="details-list" style="margin-bottom: 1.5rem;">
          <div class="detail-item">
            <span class="detail-label">Vendor</span>
            <span class="detail-value" style="color: var(--accent-cyan);">${escapeHtml(cve.vendor || "Not Enriched")}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">Product / Package</span>
            <span class="detail-value">${escapeHtml(cve.product || "Unknown")}</span>
          </div>
          <div class="detail-item" style="grid-column: span 2;">
            <span class="detail-label">Scope / Impact</span>
            <span class="detail-value mono">${escapeHtml(cve.scope || "Unknown")} / C:${escapeHtml(cve.confidentiality_impact || "Unknown")} I:${escapeHtml(cve.integrity_impact || "Unknown")} A:${escapeHtml(cve.availability_impact || "Unknown")}</span>
          </div>
        </div>

        <!-- References -->
        <h3 class="section-title"><i data-lucide="external-link"></i> External Intelligence & References</h3>
        <ul class="reference-list">
          ${references.length ? references.map(ref => `
            <li>
              <i data-lucide="link" style="width:14px; height:14px; color: var(--text-muted);"></i>
              <a href="${escapeHtml(ref)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ref)}</a>
            </li>
          `).join("") : '<li><span style="color: var(--text-muted);">No references available.</span></li>'}
        </ul>
      </article>

      <!-- Right: Threat Scoring Panel -->
      <aside style="display: flex; flex-direction: column; gap: 1.5rem;">
        
        <!-- CVSS Circle Gauge -->
        <div class="cvss-radial-container">
          <h3 style="font-size: 1rem; color: var(--text-secondary); margin-bottom: 1rem;">CVSS Base Score</h3>
          <div class="cvss-gauge-outer">
            <svg class="cvss-svg">
              <circle class="cvss-svg-bg" cx="75" cy="75" r="${radius}" />
              <circle class="cvss-svg-fill" cx="75" cy="75" r="${radius}" 
                      style="stroke-dasharray: ${circumference}; stroke-dashoffset: ${offset}; stroke: ${cvssColor};" />
            </svg>
            <div class="cvss-score-text">
              <span class="cvss-number">${formatScore(cvss)}</span>
              <span class="cvss-label">${escapeHtml(severity)}</span>
            </div>
          </div>
          <div style="font-size: 0.8rem; color: var(--text-secondary);">
            Risk rating evaluated under CVSS v3.1 specifications.
          </div>
        </div>

        <!-- EPSS Card -->
        <div class="epss-container">
          <div class="epss-header">
            <span>EPSS Probability</span>
            <span style="color: var(--accent-cyan); font-family: var(--font-mono);">${formatPercent(epss)}</span>
          </div>
          <div class="epss-bar">
            <div class="epss-fill" style="width: ${epss * 100}%"></div>
          </div>
          <p class="epss-description">
            The Exploit Prediction Scoring System estimates the probability (0-1) of this vulnerability being actively exploited in the wild within the next 30 days.
          </p>
        </div>

        <!-- Action Panel -->
        <div class="card" style="padding: 1.25rem; display: flex; flex-direction: column; gap: 0.75rem;">
          <h4 style="font-size: 0.875rem; font-weight: 600; color: var(--text-primary);">Analyst Actions</h4>
          <button class="btn btn-primary text-xs" id="export-stix-btn">
            <i data-lucide="download" style="width:14px; height:14px;"></i> Export STIX Bundle
          </button>
          <button class="btn btn-secondary text-xs" id="create-ticket-btn">
            <i data-lucide="ticket" style="width:14px; height:14px;"></i> Create Jira Incident
          </button>
          <button class="btn btn-secondary text-xs" id="back-to-cves-btn">
            <i data-lucide="database" style="width:14px; height:14px;"></i> Back to Database
          </button>
        </div>
      </aside>
    </div>
  `;

  document.getElementById("export-stix-btn")?.addEventListener("click", () => {
    alert(`Exporting STIX 2.1 Bundle for ${cve.id}...`);
  });
  document.getElementById("create-ticket-btn")?.addEventListener("click", () => {
    alert("Creating incident ticket in Jira...");
  });
  document.getElementById("back-to-cves-btn")?.addEventListener("click", () => {
    window.location.hash = "#/cves";
  });
}

// --- 4.4 Threat News View ---
function renderThreatNews(container) {
  // Render a placeholder UI immediately, then fetch live articles
  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <!-- Filters -->
      <div class="news-filter-bar">
        <div class="input-group">
          <label for="news-search">Search News / Keywords</label>
          <input type="text" id="news-search" class="form-control" placeholder="Search headline or summary..." value="${state.newsFilter.searchQuery}">
        </div>

        <div class="input-group">
          <label for="news-filter-source">News Source</label>
          <select id="news-filter-source" class="form-control">
            <option value="all">All Sources</option>
          </select>
        </div>

        <div class="input-group">
          <label for="news-filter-vendor">Target Vendor</label>
          <select id="news-filter-vendor" class="form-control">
            <option value="all">All Vendors</option>
          </select>
        </div>
      </div>

      <!-- News Cards Grid -->
      <div class="news-grid" id="news-cards-container">
        <div style="grid-column: span 2; width: 100%; text-align: center; padding: 4rem 2rem;">
          <div class="loader-container">
            <div class="cyber-spinner"></div>
            <p class="loader-text">Loading latest articles from backend...</p>
          </div>
        </div>
      </div>
    </div>
  `;

  // Attach basic event listeners (delegated updates will work after data load)
  document.getElementById("news-search").addEventListener("input", (e) => {
    state.newsFilter.searchQuery = e.target.value;
    updateNewsFeed();
  });

  document.getElementById("news-filter-source").addEventListener("change", (e) => {
    state.newsFilter.sourceFilter = e.target.value;
    updateNewsFeed();
  });

  document.getElementById("news-filter-vendor").addEventListener("change", (e) => {
    state.newsFilter.vendorFilter = e.target.value;
    updateNewsFeed();
  });

  // Fetch live articles from backend
  fetch('/api/rss/articles?page=1&per_page=100')
    .then(r => r.ok ? r.json() : Promise.reject(r))
    .then(payload => {
      // Expect payload.articles to be an array of article objects
      window.liveNews = (payload && Array.isArray(payload.articles)) ? payload.articles : [];

      // Build filter lists from live data, fallback to mockData if empty
      const sourceList = [...new Set((window.liveNews.length ? window.liveNews : window.mockData.news).map(n => n.source || 'Unknown'))];
      const vendorList = [...new Set((window.liveNews.length ? window.liveNews : window.mockData.news).map(n => n.vendor || 'Unknown'))];

      const srcSelect = document.getElementById('news-filter-source');
      const venSelect = document.getElementById('news-filter-vendor');

      // Populate selects (use single quotes to avoid HTML attribute issues)
      srcSelect.innerHTML = "<option value='all'>All Sources</option>" + sourceList.map(s => `<option value='${s}'>${s}</option>`).join('');
      venSelect.innerHTML = "<option value='all'>All Vendors</option>" + vendorList.map(v => `<option value='${v}'>${v}</option>`).join('');

      // Trigger initial render
      updateNewsFeed();
    })
    .catch(err => {
      console.error('Failed to fetch live articles:', err);
      // Ensure we have at least mock data available
      window.liveNews = [];
      updateNewsFeed();
    });
}

function updateNewsFeed() {
  const container = document.getElementById("news-cards-container");
  if (!container) return;

  // Guard: if liveNews has never been set, use mockData as fallback
  if (typeof window.liveNews === 'undefined') {
    window.liveNews = [];
  }
  const dataSource = (window.liveNews && window.liveNews.length) ? window.liveNews : window.mockData.news;

  const filtered = dataSource.filter(n => {
    const q = state.newsFilter.searchQuery.toLowerCase();
    const title = (n.title || '').toLowerCase();
    const summary = (n.summary || n.description || '').toLowerCase();
    const matchesSearch = !q || title.includes(q) || summary.includes(q);

    const matchesSource = state.newsFilter.sourceFilter === "all" || (n.source || '') === state.newsFilter.sourceFilter;

    const matchesVendor = state.newsFilter.vendorFilter === "all" || (n.vendor || '') === state.newsFilter.vendorFilter;

    return matchesSearch && matchesSource && matchesVendor;
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="grid-column: span 2; width: 100%; text-align: center; padding: 4rem 2rem;">
        <div class="empty-state">
          <i data-lucide="newspaper"></i>
          <h3>No Articles Found</h3>
          <p>Try modifying your search text or source filters.</p>
        </div>
      </div>
    `;
    if (typeof lucide !== "undefined") lucide.createIcons();
    return;
  }

  container.innerHTML = filtered.map(n => {
    // Attempt to extract CVE identifiers from tags or summary
    const tags = n.tags || '';
    const textForScan = (tags + ' ' + (n.summary || n.description || '')).toUpperCase();
    const cveMatches = Array.from(new Set((textForScan.match(/CVE-\d{4}-\d{4,7}/g) || [])));

    return `
    <article class="card news-card">
      <div>
        <div class="news-meta">
          <span class="news-source">${n.source || 'Unknown'}</span>
          <span>${n.published_date ? new Date(n.published_date).toLocaleString() : (n.date || '')}</span>
        </div>
        <h3>${n.title || ''}</h3>
        <p class="news-summary">${n.summary || n.description || ''}</p>
      </div>
      <div class="news-footer">
        <div class="news-tags">
          ${cveMatches.map(cveId => `
            <a href="#/cve/${cveId}" class="badge badge-accent" style="font-family: var(--font-mono);">${cveId}</a>
          `).join('')}
        </div>
        <button class="btn btn-secondary text-xs" data-article-url="${escapeHtml(n.url || n.link || '')}">
          Read Full Article <i data-lucide="external-link" style="width: 12px; height: 12px;"></i>
        </button>
      </div>
    </article>
    `;
  }).join("");

  // Attach click handlers to 'Read Full Article' buttons (safe; avoids inline onclick injection)
  container.querySelectorAll('[data-article-url]').forEach(btn => {
    btn.addEventListener('click', () => {
      const url = btn.dataset.articleUrl;
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
    });
  });

  if (typeof lucide !== "undefined") {
    lucide.createIcons();
  }
}

// --- 4.5 Analytics View ---
function renderAnalytics(container) {
  // Clear any existing charts from the global object to prevent canvas overlay bugs
  Object.keys(state.activeCharts).forEach(key => {
    if (state.activeCharts[key]) {
      state.activeCharts[key].destroy();
    }
  });
  state.activeCharts = {};

  container.innerHTML = `
    <div class="analytics-grid">
      <!-- Row 1 -->
      <div class="card chart-card">
        <div class="card-title">
          <span>Vulnerability Severity Distribution</span>
          <i data-lucide="pie-chart"></i>
        </div>
        <div class="chart-container">
          <canvas id="chart-severity"></canvas>
        </div>
      </div>

      <div class="card chart-card">
        <div class="card-title">
          <span>Top Affected Vendors</span>
          <i data-lucide="bar-chart-2"></i>
        </div>
        <div class="chart-container">
          <canvas id="chart-vendors"></canvas>
        </div>
      </div>

      <!-- Row 2 -->
      <div class="card chart-card full-width">
        <div class="card-title">
          <span>Monthly Vulnerability Discoveries (12-Month Trend)</span>
          <i data-lucide="trending-up"></i>
        </div>
        <div class="chart-container">
          <canvas id="chart-monthly"></canvas>
        </div>
      </div>

      <!-- Row 3 -->
      <div class="card chart-card">
        <div class="card-title">
          <span>EPSS Probability vs CVSS Score</span>
          <i data-lucide="scatter-chart"></i>
        </div>
        <div class="chart-container">
          <canvas id="chart-epss-cvss"></canvas>
        </div>
      </div>

      <div class="card chart-card">
        <div class="card-title">
          <span>CVSS Score Distribution</span>
          <i data-lucide="percent"></i>
        </div>
        <div class="chart-container">
          <canvas id="chart-cvss-dist"></canvas>
        </div>
      </div>
    </div>
  `;

  // Create Charts after Canvas is in DOM
  setTimeout(() => {
    initCharts();
  }, 50);
}

function initCharts() {
  const ctxSeverity = document.getElementById("chart-severity")?.getContext("2d");
  const ctxVendors = document.getElementById("chart-vendors")?.getContext("2d");
  const ctxMonthly = document.getElementById("chart-monthly")?.getContext("2d");
  const ctxEpssCvss = document.getElementById("chart-epss-cvss")?.getContext("2d");
  const ctxCvssDist = document.getElementById("chart-cvss-dist")?.getContext("2d");

  // Global Chart.js styling variables
  const gridColor = "#22314D";
  const textColor = "#94A3B8";
  const fontFamily = "'Inter', sans-serif";

  Chart.defaults.color = textColor;
  Chart.defaults.font.family = fontFamily;
  Chart.defaults.plugins.tooltip.backgroundColor = "#131C2E";
  Chart.defaults.plugins.tooltip.titleColor = "#F8FAFC";
  Chart.defaults.plugins.tooltip.bodyColor = "#F8FAFC";
  Chart.defaults.plugins.tooltip.borderColor = "#22314D";
  Chart.defaults.plugins.tooltip.borderWidth = 1;

  // Chart 1: Severity Distribution
  if (ctxSeverity) {
    const cves = state.cves;
    const critical = cves.filter(c => String(c.severity || "").toLowerCase() === "critical").length;
    const high = cves.filter(c => String(c.severity || "").toLowerCase() === "high").length;
    const medium = cves.filter(c => String(c.severity || "").toLowerCase() === "medium").length;
    const low = cves.filter(c => String(c.severity || "").toLowerCase() === "low").length;

    state.activeCharts.severity = new Chart(ctxSeverity, {
      type: "doughnut",
      data: {
        labels: ["Critical", "High", "Medium", "Low"],
        datasets: [{
          data: [critical, high, medium, low],
          backgroundColor: ["#EF4444", "#F97316", "#EAB308", "#3B82F6"],
          borderWidth: 2,
          borderColor: "#131C2E",
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "right",
            labels: { boxWidth: 12, padding: 15 }
          }
        }
      }
    });
  }

  // Chart 2: Top Affected Vendors
  if (ctxVendors) {
    const vendorCounts = {};
    state.cves.forEach(c => {
      const vendor = c.vendor || "Unknown";
      vendorCounts[vendor] = (vendorCounts[vendor] || 0) + 1;
    });
    const sortedVendors = Object.entries(vendorCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    state.activeCharts.vendors = new Chart(ctxVendors, {
      type: "bar",
      data: {
        labels: sortedVendors.map(v => v[0]),
        datasets: [{
          label: "Vulnerabilities",
          data: sortedVendors.map(v => v[1]),
          backgroundColor: "#3B82F6",
          hoverBackgroundColor: "#00C8FF",
          borderRadius: 4
        }]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: gridColor }, ticks: { color: textColor } },
          y: { grid: { display: false }, ticks: { color: textColor } }
        }
      }
    });
  }

  // Chart 3: Monthly Discoveries (12 Months)
  if (ctxMonthly) {
    state.activeCharts.monthly = new Chart(ctxMonthly, {
      type: "line",
      data: {
        labels: ["Jul 2025", "Aug 2025", "Sep 2025", "Oct 2025", "Nov 2025", "Dec 2025", "Jan 2026", "Feb 2026", "Mar 2026", "Apr 2026", "May 2026", "Jun 2026"],
        datasets: [
          {
            label: "All CVEs",
            data: [78, 85, 96, 110, 89, 95, 105, 120, 142, 135, 125, 140],
            borderColor: "#3B82F6",
            backgroundColor: "rgba(59, 130, 246, 0.1)",
            fill: true,
            tension: 0.3,
            borderWidth: 2
          },
          {
            label: "Critical CVEs",
            data: [5, 8, 12, 14, 7, 9, 11, 15, 22, 18, 12, 15],
            borderColor: "#EF4444",
            backgroundColor: "rgba(239, 68, 68, 0.05)",
            fill: true,
            tension: 0.3,
            borderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { grid: { color: gridColor }, ticks: { color: textColor } },
          y: { grid: { color: gridColor }, ticks: { color: textColor } }
        }
      }
    });
  }

  // Chart 4: EPSS vs CVSS Score (Scatter Plot)
  if (ctxEpssCvss) {
    const scatterData = state.cves.map(c => ({
      x: Number(c.cvss) || 0,
      y: (Number(c.epss) || 0) * 100
    }));

    state.activeCharts.epssCvss = new Chart(ctxEpssCvss, {
      type: "scatter",
      data: {
        datasets: [{
          label: "Vulnerabilities",
          data: scatterData,
          backgroundColor: "#00C8FF",
          pointRadius: 6,
          pointHoverRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function(context) {
                return `CVSS: ${context.parsed.x.toFixed(1)}, EPSS: ${context.parsed.y.toFixed(2)}%`;
              }
            }
          }
        },
        scales: {
          x: {
            title: { display: true, text: "CVSS Score", color: textColor },
            grid: { color: gridColor },
            ticks: { color: textColor },
            min: 0,
            max: 10
          },
          y: {
            title: { display: true, text: "EPSS Probability (%)", color: textColor },
            grid: { color: gridColor },
            ticks: { color: textColor },
            min: 0,
            max: 100
          }
        }
      }
    });
  }

  // Chart 5: CVSS Score Distribution
  if (ctxCvssDist) {
    const ranges = ["0.0-1.9", "2.0-3.9", "4.0-5.9", "6.0-7.9", "8.0-9.9", "10.0"];
    const counts = [0, 0, 0, 3, 11, 6]; // mapped based on our 20 mock CVEs
    
    state.activeCharts.cvssDist = new Chart(ctxCvssDist, {
      type: "bar",
      data: {
        labels: ranges,
        datasets: [{
          label: "Frequency",
          data: counts,
          backgroundColor: "#EAB308",
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: textColor } },
          y: { grid: { color: gridColor }, ticks: { color: textColor }, ticks: { precision: 0 } }
        }
      }
    });
  }
}

// --- 4.6 Global Search View ---
async function renderSearch(container, query) {
  await loadLiveCVEs();
  const decodedQuery = decodeURIComponent(query).trim().toLowerCase();

  if (!decodedQuery) {
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="search"></i>
        <h3>Global Threat Intelligence Search</h3>
        <p>Type a CVE ID, vendor, product, CWE, or news keywords into the search bar above.</p>
      </div>
    `;
    return;
  }

  // 1. Search CVEs
  const matchedCVEs = state.cves.filter(c => 
    String(c.id || "").toLowerCase().includes(decodedQuery) ||
    String(c.vendor || "").toLowerCase().includes(decodedQuery) ||
    String(c.product || "").toLowerCase().includes(decodedQuery) ||
    String(c.cwe || "").toLowerCase().includes(decodedQuery) ||
    String(c.description || "").toLowerCase().includes(decodedQuery)
  );

  // 2. Search News
  const matchedNews = window.mockData.news.filter(n => 
    n.title.toLowerCase().includes(decodedQuery) ||
    n.summary.toLowerCase().includes(decodedQuery) ||
    n.vendor.toLowerCase().includes(decodedQuery)
  );

  // 3. Extract unique Vendors / Products matched
  const matchedVendors = [...new Set(
    state.cves
      .filter(c => String(c.vendor || "").toLowerCase().includes(decodedQuery))
      .map(c => c.vendor)
      .filter(Boolean)
  )];

  const matchedProducts = [...new Set(
    state.cves
      .filter(c => String(c.product || "").toLowerCase().includes(decodedQuery))
      .map(c => c.product)
      .filter(Boolean)
  )];

  const totalResults = matchedCVEs.length + matchedNews.length + matchedVendors.length + matchedProducts.length;

  if (totalResults === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="search-slash"></i>
        <h3>No Intelligence Matches</h3>
        <p>No results found for "<strong>${query}</strong>". Try searching for "WinRAR", "CVE-2024-3094", or "CISA".</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div style="margin-bottom: 1.5rem;">
      <span class="subtitle" style="font-size: 0.875rem;">Found ${totalResults} results for "<strong>${query}</strong>"</span>
    </div>
    <div class="search-results-container">
      <!-- Section 1: CVE Vulnerabilities -->
      ${matchedCVEs.length > 0 ? `
        <div>
          <h3 class="search-section-header"><i data-lucide="shield-alert"></i> Vulnerabilities (${matchedCVEs.length})</h3>
          <div class="table-container">
            <table class="cve-table">
              <thead>
                <tr>
                  <th>CVE ID</th>
                  <th>Product</th>
                  <th>CVSS</th>
                  <th>Severity</th>
                  <th>EPSS</th>
                  <th>KEV</th>
                </tr>
              </thead>
              <tbody>
                ${matchedCVEs.map(c => `
                  <tr class="table-row-hover" onclick="window.location.hash='#/cve/${c.id}'">
                    <td>${escapeHtml(c.id)}</td>
                    <td>${escapeHtml(c.vendor || 'Unknown')} / ${escapeHtml(c.product || 'Unknown')}</td>
                    <td style="font-weight:600;">${formatScore(c.cvss)}</td>
                    <td><span class="badge badge-${escapeHtml(String(c.severity || 'unknown').toLowerCase())}">${escapeHtml(c.severity || 'Unknown')}</span></td>
                    <td style="font-family:var(--font-mono);">${formatPercent(c.epss)}</td>
                    <td>${c.kev ? '<span class="badge badge-kev">KEV</span>' : '<span style="color:var(--text-muted); font-size:0.75rem;">No</span>'}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      ` : ""}

      <!-- Section 2: News & Advisories -->
      ${matchedNews.length > 0 ? `
        <div>
          <h3 class="search-section-header"><i data-lucide="newspaper"></i> Threat Advisories & News (${matchedNews.length})</h3>
          <div class="search-grid">
            ${matchedNews.map(n => `
              <div class="card search-mini-card" style="cursor: pointer;" onclick="window.location.hash='#/news'">
                <div class="news-meta">
                  <span class="news-source">${n.source}</span>
                  <span>${n.date}</span>
                </div>
                <h4 class="search-mini-title" style="color:var(--text-primary);">${n.title}</h4>
                <p style="font-size:0.8rem; color:var(--text-secondary); display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden;">${n.summary}</p>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.5rem; font-size:0.75rem; border-top: 1px solid var(--border-color); padding-top:0.5rem;">
                  <span style="color:var(--accent-cyan); font-weight:600;">${n.vendor}</span>
                  <span style="font-family:var(--font-mono);">${n.cves.join(", ")}</span>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      ` : ""}

      <!-- Section 3: Vendors & Products -->
      ${(matchedVendors.length > 0 || matchedProducts.length > 0) ? `
        <div class="grid-cols-2">
          ${matchedVendors.length > 0 ? `
            <div>
              <h3 class="search-section-header"><i data-lucide="factory"></i> Matching Vendors (${matchedVendors.length})</h3>
              <div style="display:flex; flex-wrap:wrap; gap:0.5rem; margin-top:0.5rem;">
                ${matchedVendors.map(v => `
                  <button class="btn btn-secondary text-xs" onclick="window.location.hash='#/cves'; state.cveTable.searchQuery='${v}';">${v}</button>
                `).join("")}
              </div>
            </div>
          ` : ""}

          ${matchedProducts.length > 0 ? `
            <div>
              <h3 class="search-section-header"><i data-lucide="package"></i> Matching Products (${matchedProducts.length})</h3>
              <div style="display:flex; flex-wrap:wrap; gap:0.5rem; margin-top:0.5rem;">
                ${matchedProducts.map(p => `
                  <button class="btn btn-secondary text-xs" onclick="window.location.hash='#/cves'; state.cveTable.searchQuery='${p}';">${p}</button>
                `).join("")}
              </div>
            </div>
          ` : ""}
        </div>
      ` : ""}
    </div>
  `;
}

// --- 4.7 About View ---
function renderAbout(container) {
  container.innerHTML = `
    <div class="about-container">
      <section class="about-header">
        <h2>Aegis Threat Intelligence Platform</h2>
        <p>A comprehensive Security Operations Center CTI orchestrator and data enricher.</p>
      </section>

      <!-- Pipeline Visualization -->
      <div class="card">
        <h3 style="font-size: 1.15rem; margin-bottom: 0.5rem;">System Architecture & Data Pipeline</h3>
        <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 1.5rem;">
          Our platform continuously ingests, parses, enriches, and visualizes cybersecurity threat intelligence feeds.
        </p>
        
        <div class="pipeline-diagram">
          <div class="pipeline-node active">
            <div class="node-icon-wrapper">
              <i data-lucide="rss"></i>
            </div>
            <span class="node-label">RSS Ingestion</span>
          </div>
          
          <div class="pipeline-connector active"></div>

          <div class="pipeline-node active">
            <div class="node-icon-wrapper">
              <i data-lucide="regex"></i>
            </div>
            <span class="node-label">CVE Extraction</span>
          </div>

          <div class="pipeline-connector active"></div>

          <div class="pipeline-node active">
            <div class="node-icon-wrapper">
              <i data-lucide="shield-alert"></i>
            </div>
            <span class="node-label">NVD Enrichment</span>
          </div>

          <div class="pipeline-connector active"></div>

          <div class="pipeline-node">
            <div class="node-icon-wrapper">
              <i data-lucide="alert-octagon"></i>
            </div>
            <span class="node-label">CISA KEV Sync</span>
          </div>

          <div class="pipeline-connector"></div>

          <div class="pipeline-node">
            <div class="node-icon-wrapper">
              <i data-lucide="target"></i>
            </div>
            <span class="node-label">EPSS Fetch</span>
          </div>

          <div class="pipeline-connector"></div>

          <div class="pipeline-node">
            <div class="node-icon-wrapper">
              <i data-lucide="server"></i>
            </div>
            <span class="node-label">MySQL Store</span>
          </div>
        </div>
      </div>

      <!-- Explanation & Tech Stack -->
      <div class="grid-cols-2">
        <div class="card">
          <h3 style="font-size: 1.15rem; margin-bottom: 1rem;">Core Capabilities</h3>
          <ul style="list-style-type: none; display:flex; flex-direction:column; gap:0.75rem; font-size:0.85rem; color:var(--text-secondary);">
            <li style="display:flex; align-items:start; gap:0.5rem;">
              <i data-lucide="check-circle-2" style="width:16px; height:16px; color:var(--accent-cyan); flex-shrink:0; margin-top:2px;"></i>
              <span><strong>RSS Ingestion</strong>: Regularly pulls articles from security blogs and feeds (BleepingComputer, CISA, etc.).</span>
            </li>
            <li style="display:flex; align-items:start; gap:0.5rem;">
              <i data-lucide="check-circle-2" style="width:16px; height:16px; color:var(--accent-cyan); flex-shrink:0; margin-top:2px;"></i>
              <span><strong>Vulnerability Extraction</strong>: Parses headlines and summaries using regex to extract CVE identifiers.</span>
            </li>
            <li style="display:flex; align-items:start; gap:0.5rem;">
              <i data-lucide="check-circle-2" style="width:16px; height:16px; color:var(--accent-cyan); flex-shrink:0; margin-top:2px;"></i>
              <span><strong>API Enrichment</strong>: Queries NVD, FIRST EPSS, and CISA KEV to enrich vulnerabilities with severity and exploitability metrics.</span>
            </li>
            <li style="display:flex; align-items:start; gap:0.5rem;">
              <i data-lucide="check-circle-2" style="width:16px; height:16px; color:var(--accent-cyan); flex-shrink:0; margin-top:2px;"></i>
              <span><strong>Relational Storage</strong>: Consolidates threat intelligence in a structured MySQL schema for low-latency search and analytics.</span>
            </li>
          </ul>
        </div>

        <div class="card">
          <h3 style="font-size: 1.15rem; margin-bottom: 1rem;">Technology Stack</h3>
          <div class="tech-stack-grid">
            <div class="tech-card">
              <i data-lucide="file-code-2"></i>
              <div>
                <div class="tech-name">HTML5</div>
                <div class="tech-desc">Semantic structure</div>
              </div>
            </div>
            <div class="tech-card">
              <i data-lucide="palette"></i>
              <div>
                <div class="tech-name">CSS3</div>
                <div class="tech-desc">Custom properties & grids</div>
              </div>
            </div>
            <div class="tech-card">
              <i data-lucide="braces"></i>
              <div>
                <div class="tech-name">ES6+ JS</div>
                <div class="tech-desc">SPA router & logic</div>
              </div>
            </div>
            <div class="tech-card">
              <i data-lucide="pie-chart"></i>
              <div>
                <div class="tech-name">Chart.js</div>
                <div class="tech-desc">Data visualizations</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ==========================================================================
// 5. Polling Mechanism & Real-time Client
// ==========================================================================
let lastUpdatedTimestamp = null;
let pollingIntervalId = null;
let isConnectionLost = false;
let connectionLostIndicator = null;

function showConnectionLost() {
  if (!connectionLostIndicator) {
    connectionLostIndicator = document.createElement("div");
    connectionLostIndicator.id = "connection-lost-indicator";
    connectionLostIndicator.className = "connection-lost-banner";
    connectionLostIndicator.innerHTML = `
      <i data-lucide="wifi-off" class="inline-icon"></i>
      <span>Connection lost. Retrying...</span>
    `;
    document.body.appendChild(connectionLostIndicator);
    if (typeof lucide !== "undefined") {
      lucide.createIcons();
    }
  }
}

function hideConnectionLost() {
  if (connectionLostIndicator) {
    connectionLostIndicator.remove();
    connectionLostIndicator = null;
  }
}

function initPolling() {
  if (pollingIntervalId) clearInterval(pollingIntervalId);
  pollStatus(); // Initial check
  pollingIntervalId = setInterval(pollStatus, 5000);
}

async function pollStatus() {
  try {
    const response = await fetch('/api/dashboard/status');
    if (!response.ok) throw new Error("Dashboard status request failed");

    if (isConnectionLost) {
      isConnectionLost = false;
      hideConnectionLost();
    }

    const data = await response.json();
    const currentUpdated = data.last_updated;

    if (lastUpdatedTimestamp === null) {
      lastUpdatedTimestamp = currentUpdated;
    } else if (lastUpdatedTimestamp !== currentUpdated) {
      console.log("[Polling] Update detected! Refreshing dashboard...");
      lastUpdatedTimestamp = currentUpdated;
      await refreshDashboardData();
    }
  } catch (error) {
    console.warn("[Polling] Connection error:", error);
    if (!isConnectionLost) {
      isConnectionLost = true;
      showConnectionLost();
    }
  }
}

async function refreshDashboardData() {
  try {
    const response = await fetch('/api/dashboard/summary');
    if (!response.ok) throw new Error("Dashboard summary fetch failed");
    const payload = await response.json();

    state.cves = Array.isArray(payload.cves) ? payload.cves : [];

    const syncTimestamp = document.getElementById("sync-timestamp");
    if (syncTimestamp) {
      syncTimestamp.textContent = new Date().toLocaleTimeString();
    }

    const hash = window.location.hash || "#/dashboard";

    if (hash === "#/dashboard") {
      updateDashboardDOM(payload);
    } else if (hash === "#/cves") {
      updateCVETable();
    } else if (hash === "#/news") {
      const newsResponse = await fetch('/api/rss/articles?page=1&per_page=100');
      if (newsResponse.ok) {
        const newsPayload = await newsResponse.json();
        window.liveNews = (newsPayload && Array.isArray(newsPayload.articles)) ? newsPayload.articles : [];
        updateNewsFeed();
      }
    }
  } catch (error) {
    console.error("[Polling] Error refreshing data:", error);
  }
}

function updateDashboardDOM(payload) {
  const cves = (payload.cves || []).filter(Boolean);
  const total = cves.length || payload.cve_count || 0;
  const critical = cves.filter(c => (c.severity || '').toLowerCase() === 'critical').length;
  const high = cves.filter(c => (c.severity || '').toLowerCase() === 'high').length;
  const medium = cves.filter(c => (c.severity || '').toLowerCase() === 'medium').length;
  const low = cves.filter(c => (c.severity || '').toLowerCase() === 'low').length;
  const kevCount = cves.filter(c => c.kev || false).length;
  const avgEpss = total ? ((cves.reduce((sum, c) => sum + (Number(c.cvss) || 0), 0) / total)).toFixed(1) : '0.0';
  const recentCVEs = cves.slice(0, 5);
  const recentNews = (payload.recent_articles || []).slice(0, 4);

  // Update Stats values
  const totalCvesEl = document.getElementById("stat-total-cves");
  if (totalCvesEl) totalCvesEl.textContent = payload.cve_count || total;

  const critCvesEl = document.getElementById("stat-critical-cves");
  if (critCvesEl) critCvesEl.textContent = critical;
  const critFillEl = document.getElementById("stat-critical-fill");
  if (critFillEl) critFillEl.style.width = `${total ? (critical/total*100).toFixed(0) : 0}%`;

  const kevCvesEl = document.getElementById("stat-kev-cves");
  if (kevCvesEl) kevCvesEl.textContent = kevCount;
  const kevFillEl = document.getElementById("stat-kev-fill");
  if (kevFillEl) kevFillEl.style.width = `${total ? (kevCount/total*100).toFixed(0) : 0}%`;

  const avgEpssEl = document.getElementById("stat-avg-epss");
  if (avgEpssEl) avgEpssEl.textContent = `${avgEpss}%`;
  const epssFillEl = document.getElementById("stat-epss-fill");
  if (epssFillEl) epssFillEl.style.width = `${avgEpss}%`;

  // Update Recent CVEs Table Body
  const recentCvesTbody = document.getElementById("dashboard-recent-cves-body");
  if (recentCvesTbody) {
    recentCvesTbody.innerHTML = recentCVEs.map(c => {
      const cvss = c.cvss ? Number(c.cvss).toFixed(1) : 'N/A';
      const severity = c.severity ? c.severity : 'Unknown';
      const severityClass = c.severity ? c.severity.toLowerCase() : 'unknown';
      const epss = c.epss ? (Number(c.epss) * 100).toFixed(2) : 'N/A';
      const vendor = c.vendor || 'Not Enriched';
      const product = c.product || 'Unknown';
      return `
        <tr class="table-row-hover" onclick="window.location.hash='#/cve/${c.id}'">
          <td style="font-family: var(--font-mono); color: var(--accent-cyan);">${c.id}</td>
          <td>
            <div style="font-weight: 500;">${vendor}</div>
            <div style="font-size: 0.75rem; color: var(--text-muted);">${product}</div>
          </td>
          <td style="font-weight: 600; text-align: center;">${cvss}</td>
          <td><span class="badge badge-${severityClass}">${severity}</span></td>
          <td style="font-family: var(--font-mono); text-align: center;">${epss}${epss !== 'N/A' ? '%' : ''}</td>
          <td>${c.kev ? '<span class="badge badge-kev">KEV</span>' : '<span style="color: var(--text-muted); font-size: 0.75rem;">—</span>'}</td>
        </tr>
      `;
    }).join("");
  }

  // Update Recent News Grid
  const recentNewsGrid = document.getElementById("dashboard-recent-news-grid");
  if (recentNewsGrid) {
    recentNewsGrid.innerHTML = recentNews.map(n => `
      <div class="search-mini-card" style="justify-content: space-between; min-height: 140px; cursor: pointer;" onclick="window.location.hash='#/news'">
        <div>
          <div style="display: flex; justify-content: space-between; font-size: 0.7rem; color: var(--text-muted); margin-bottom: 0.25rem;">
            <span>${n.source || 'Unknown Feed'}</span>
            <span>${n.published_date ? new Date(n.published_date).toLocaleDateString() : 'No date'}</span>
          </div>
          <h4 style="font-size: 0.85rem; font-weight: 600; line-height: 1.3; color: var(--text-primary); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${n.title}</h4>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.5rem; font-size: 0.75rem;">
          <span style="color: var(--accent-cyan); font-weight: 500;">${n.tags || 'Threat Intel'}</span>
          <span style="color: var(--text-muted);">${n.url ? 'Read' : ''}</span>
        </div>
      </div>
    `).join("");
  }

  // Update Top Risk list
  const topRiskList = document.getElementById("dashboard-top-risk-list");
  if (topRiskList) {
    topRiskList.innerHTML = recentCVEs.map(c => {
      const cvss = c.cvss ? Number(c.cvss).toFixed(1) : 'N/A';
      const severity = c.severity || 'Unknown';
      const severityClass = (c.severity || 'unknown').toLowerCase();
      const product = c.product || 'Not Enriched';
      return `
        <div style="display: flex; align-items: center; justify-content: space-between; padding: 0.5rem; background-color: rgba(11, 18, 32, 0.4); border: 1px solid var(--border-color); border-radius: var(--radius-md); cursor: pointer;" onclick="window.location.hash='#/cve/${c.id}'">
          <div style="display: flex; flex-direction: column; gap: 0.15rem;">
            <span style="font-family: var(--font-mono); font-weight: 600; font-size: 0.85rem; color: var(--accent-cyan);">${c.id}</span>
            <span style="font-size: 0.7rem; color: var(--text-secondary); max-width: 150px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${product}</span>
          </div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <span class="badge badge-${severityClass}" style="font-size: 0.65rem; padding: 0.15rem 0.35rem; min-width: 35px; text-align: center;">${cvss}</span>
            ${c.kev ? '<span class="badge badge-kev" style="font-size: 0.6rem; padding: 0.15rem 0.3rem;">KEV</span>' : ''}
          </div>
        </div>
      `;
    }).join("");
  }

  // Update Timeline
  const dTimelineList = document.getElementById("dashboard-timeline-list");
  if (dTimelineList) {
    dTimelineList.innerHTML = recentCVEs.length > 0 ? recentCVEs.map(c => `
      <div class="timeline-item">
        <span class="timeline-marker info"></span>
        <div class="timeline-time">${c.published_date ? new Date(c.published_date).toLocaleDateString() : 'Recent'}</div>
        <h4 class="timeline-header">${c.id}</h4>
        <p class="timeline-desc">${c.description ? c.description.slice(0, 120) : 'CVE record available.'}</p>
      </div>
    `).join("") : '<div class="empty-state">No recent CVE activity yet.</div>';
  }

  if (typeof lucide !== "undefined") {
    lucide.createIcons();
  }
}
