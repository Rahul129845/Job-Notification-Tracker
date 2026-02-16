/**
 * Job Notification Tracker — Dashboard, Saved, filters, modal
 */

(function () {
  var STORAGE_KEY = "job-tracker-saved";
  var PREFERENCES_KEY = "jobTrackerPreferences";
  var DIGEST_KEY_PREFIX = "jobTrackerDigest_";
  var STATUS_KEY = "jobTrackerStatus";
  var STATUS_LOG_KEY = "jobTrackerStatusLog";
  var STATUS_LOG_MAX = 30;
  var TEST_CHECKLIST_KEY = "jobTrackerTestChecklist";
  var TEST_CHECKLIST_LENGTH = 10;
  var PROOF_LINKS_KEY = "jobTrackerProofLinks";
  var ROUTES = {
    "": "landing",
    dashboard: "dashboard",
    saved: "saved",
    digest: "digest",
    settings: "settings",
    proof: "proof",
    "jt/07-test": "test",
    "jt/08-ship": "ship",
    "jt/proof": "proofFinal"
  };

  function getRouteKey() {
    var hash = window.location.hash.slice(1).replace(/^\/+|\/+$/g, "") || "";
    return ROUTES[hash] !== undefined ? (hash || "") : "";
  }

  function escapeHtml(s) {
    var div = document.createElement("div");
    div.textContent = s;
    return div.innerHTML;
  }

  function getSavedIds() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveJob(id) {
    var ids = getSavedIds();
    if (ids.indexOf(id) === -1) {
      ids.push(id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    }
  }

  function unsaveJob(id) {
    var ids = getSavedIds().filter(function (x) { return x !== id; });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  }

  function getJobs() {
    return window.JOB_DATA || [];
  }

  function getJobById(id) {
    return getJobs().filter(function (j) { return j.id === id; })[0] || null;
  }

  function getJobStatus(jobId) {
    try {
      var raw = localStorage.getItem(STATUS_KEY);
      var o = raw ? JSON.parse(raw) : null;
      if (o && typeof o === "object" && o[jobId]) {
        var s = o[jobId];
        if (s === "Applied" || s === "Rejected" || s === "Selected" || s === "Not Applied") return s;
      }
    } catch (e) { /* ignore */ }
    return "Not Applied";
  }

  function setJobStatus(jobId, status) {
    try {
      var raw = localStorage.getItem(STATUS_KEY);
      var o = raw ? JSON.parse(raw) : {};
      if (typeof o !== "object") o = {};
      o[jobId] = status;
      localStorage.setItem(STATUS_KEY, JSON.stringify(o));

      if (status === "Applied" || status === "Rejected" || status === "Selected") {
        var job = getJobById(jobId);
        var log = getStatusLog();
        log.unshift({
          jobId: jobId,
          title: job ? (job.title || "") : "",
          company: job ? (job.company || "") : "",
          status: status,
          date: new Date().toISOString()
        });
        log = log.slice(0, STATUS_LOG_MAX);
        localStorage.setItem(STATUS_LOG_KEY, JSON.stringify(log));
        showToast("Status updated: " + status);
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function getStatusLog() {
    try {
      var raw = localStorage.getItem(STATUS_LOG_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function getTestChecklist() {
    try {
      var raw = localStorage.getItem(TEST_CHECKLIST_KEY);
      var arr = raw ? JSON.parse(raw) : null;
      if (Array.isArray(arr) && arr.length === TEST_CHECKLIST_LENGTH) return arr;
    } catch (e) { /* ignore */ }
    var out = [];
    for (var i = 0; i < TEST_CHECKLIST_LENGTH; i++) out.push(false);
    return out;
  }

  function setTestChecklistItem(index, checked) {
    var arr = getTestChecklist();
    if (index < 0 || index >= arr.length) return false;
    arr[index] = !!checked;
    try {
      localStorage.setItem(TEST_CHECKLIST_KEY, JSON.stringify(arr));
      return true;
    } catch (e) {
      return false;
    }
  }

  function resetTestChecklist() {
    var arr = [];
    for (var i = 0; i < TEST_CHECKLIST_LENGTH; i++) arr.push(false);
    try {
      localStorage.setItem(TEST_CHECKLIST_KEY, JSON.stringify(arr));
      return true;
    } catch (e) {
      return false;
    }
  }

  function allTestsPassed() {
    var arr = getTestChecklist();
    for (var i = 0; i < arr.length; i++) {
      if (!arr[i]) return false;
    }
    return true;
  }

  function getProofLinks() {
    try {
      var raw = localStorage.getItem(PROOF_LINKS_KEY);
      var o = raw ? JSON.parse(raw) : null;
      if (o && typeof o === "object") {
        return {
          lovable: (o.lovable != null) ? String(o.lovable).trim() : "",
          github: (o.github != null) ? String(o.github).trim() : "",
          deployed: (o.deployed != null) ? String(o.deployed).trim() : ""
        };
      }
    } catch (e) { /* ignore */ }
    return { lovable: "", github: "", deployed: "" };
  }

  function setProofLinks(links) {
    try {
      localStorage.setItem(PROOF_LINKS_KEY, JSON.stringify(links));
      return true;
    } catch (e) {
      return false;
    }
  }

  function isValidUrl(s) {
    if (!s || typeof s !== "string") return false;
    var t = s.trim();
    if (t.length < 10) return false;
    return /^https?:\/\/[^\s]+$/i.test(t);
  }

  function allProofLinksProvided() {
    var links = getProofLinks();
    return isValidUrl(links.lovable) && isValidUrl(links.github) && isValidUrl(links.deployed);
  }

  function getProjectStatus() {
    var testsOk = allTestsPassed();
    var linksOk = allProofLinksProvided();
    if (testsOk && linksOk) return "shipped";
    var links = getProofLinks();
    var hasAnyLink = links.lovable || links.github || links.deployed;
    var checklist = getTestChecklist();
    var anyTestChecked = false;
    for (var i = 0; i < checklist.length; i++) {
      if (checklist[i]) { anyTestChecked = true; break; }
    }
    if (hasAnyLink || anyTestChecked) return "in_progress";
    return "not_started";
  }

  function showToast(message) {
    var el = document.getElementById("app-toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("app-toast--visible");
    clearTimeout(showToast._tid);
    showToast._tid = setTimeout(function () {
      el.classList.remove("app-toast--visible");
    }, 2500);
  }

  function getTodayDate() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function getPreferences() {
    try {
      var raw = localStorage.getItem(PREFERENCES_KEY);
      var o = raw ? JSON.parse(raw) : null;
      return o && typeof o === "object" ? o : null;
    } catch (e) {
      return null;
    }
  }

  function setPreferences(prefs) {
    try {
      localStorage.setItem(PREFERENCES_KEY, JSON.stringify(prefs));
      return true;
    } catch (e) {
      return false;
    }
  }

  function getDigestStorageKey(date) {
    return DIGEST_KEY_PREFIX + date;
  }

  function getStoredDigest(date) {
    try {
      var raw = localStorage.getItem(getDigestStorageKey(date));
      var o = raw ? JSON.parse(raw) : null;
      return o && o.date && Array.isArray(o.jobs) ? o : null;
    } catch (e) {
      return null;
    }
  }

  function setStoredDigest(date, payload) {
    try {
      localStorage.setItem(getDigestStorageKey(date), JSON.stringify(payload));
      return true;
    } catch (e) {
      return false;
    }
  }

  function generateDigest() {
    var prefs = getPreferences();
    if (!prefs) return { jobs: [], reason: "no_preferences" };
    var jobs = getJobs().slice();
    var mode = (prefs.mode || "").toLowerCase();
    var exp = (prefs.experienceLevel || prefs.experience || "").toLowerCase();
    var locationsStr = (prefs.locations || prefs.preferredLocations || "").trim();
    var locations = locationsStr ? locationsStr.split(/\s*,\s*/).map(function (s) { return s.trim(); }).filter(Boolean) : [];

    if (mode) {
      var modeMap = { remote: "Remote", hybrid: "Hybrid", onsite: "Onsite" };
      var modeVal = modeMap[mode] || mode.charAt(0).toUpperCase() + mode.slice(1);
      jobs = jobs.filter(function (j) { return (j.mode || "") === modeVal; });
    }
    if (exp) {
      var expMap = { intern: "Fresher", entry: "0-1", mid: "1-3", senior: "3-5", lead: "3-5", fresher: "Fresher" };
      var expVal = expMap[exp] || exp;
      jobs = jobs.filter(function (j) {
        var je = (j.experience || "").toLowerCase();
        return je === expVal || je === exp;
      });
    }
    if (locations.length > 0) {
      jobs = jobs.filter(function (j) {
        var loc = (j.location || "").trim();
        return locations.some(function (l) { return loc.toLowerCase() === l.toLowerCase(); });
      });
    }

    jobs.sort(function (a, b) {
      var sa = a.matchScore != null ? a.matchScore : 0;
      var sb = b.matchScore != null ? b.matchScore : 0;
      if (sb !== sa) return sb - sa;
      var da = a.postedDaysAgo != null ? a.postedDaysAgo : 999;
      var db = b.postedDaysAgo != null ? b.postedDaysAgo : 999;
      return da - db;
    });
    var top10 = jobs.slice(0, 10);
    return { jobs: top10, reason: top10.length === 0 ? "no_matches" : null };
  }

  function digestToPlainText(jobs, date) {
    var lines = ["Top 10 Jobs For You — 9AM Digest", date || getTodayDate(), ""];
    jobs.forEach(function (j, i) {
      lines.push((i + 1) + ". " + (j.title || "") + " | " + (j.company || "") + " | " + (j.location || "") + " | " + (j.experience || "") + " | Match: " + (j.matchScore != null ? j.matchScore + "%" : "—"));
      lines.push("   Apply: " + (j.applyUrl || ""));
      lines.push("");
    });
    lines.push("This digest was generated based on your preferences.");
    return lines.join("\r\n");
  }

  function getFilterState() {
    var main = document.getElementById("app-main");
    if (!main) return {};
    var kw = main.querySelector("#filter-keyword");
    var loc = main.querySelector("#filter-location");
    var mode = main.querySelector("#filter-mode");
    var exp = main.querySelector("#filter-experience");
    var src = main.querySelector("#filter-source");
    var sort = main.querySelector("#filter-sort");
    var status = main.querySelector("#filter-status");
    return {
      keyword: (kw && kw.value) ? kw.value.trim().toLowerCase() : "",
      location: (loc && loc.value) || "",
      mode: (mode && mode.value) || "",
      experience: (exp && exp.value) || "",
      source: (src && src.value) || "",
      sort: (sort && sort.value) || "latest",
      status: (status && status.value) || ""
    };
  }

  function filterAndSortJobs(jobs, state) {
    var list = jobs.slice();
    if (state.keyword) {
      var k = state.keyword;
      list = list.filter(function (j) {
        return (j.title || "").toLowerCase().indexOf(k) >= 0 ||
          (j.company || "").toLowerCase().indexOf(k) >= 0;
      });
    }
    if (state.location) {
      list = list.filter(function (j) { return (j.location || "") === state.location; });
    }
    if (state.mode) {
      list = list.filter(function (j) { return (j.mode || "") === state.mode; });
    }
    if (state.experience) {
      list = list.filter(function (j) { return (j.experience || "") === state.experience; });
    }
    if (state.source) {
      list = list.filter(function (j) { return (j.source || "") === state.source; });
    }
    if (state.status) {
      list = list.filter(function (j) { return getJobStatus(j.id) === state.status; });
    }
    list.sort(function (a, b) {
      var da = a.postedDaysAgo != null ? a.postedDaysAgo : 999;
      var db = b.postedDaysAgo != null ? b.postedDaysAgo : 999;
      return state.sort === "oldest" ? db - da : da - db;
    });
    return list;
  }

  function postedLabel(days) {
    if (days === 0) return "Today";
    if (days === 1) return "1 day ago";
    return days + " days ago";
  }

  function renderJobCard(job, isSaved) {
    var locMode = [job.location, job.mode].filter(Boolean).join(" · ");
    var status = getJobStatus(job.id);
    var statusSlug = status.replace(/\s+/g, "-").toLowerCase();
    var statusBtns = ["Not Applied", "Applied", "Rejected", "Selected"].map(function (s) {
      var slug = s.replace(/\s+/g, "-").toLowerCase();
      var active = s === status ? " job-status-btn--active job-status-btn--" + slug : "";
      return '<button type="button" class="job-status-btn' + active + '" data-action="set-status" data-id="' + escapeHtml(job.id) + '" data-status="' + escapeHtml(s) + '">' + escapeHtml(s) + '</button>';
    }).join("");
    return (
      '<article class="job-card" data-id="' + escapeHtml(job.id) + '">' +
        '<div class="job-card__meta">' +
          '<span class="job-card__source job-card__source--' + escapeHtml((job.source || "").toLowerCase()) + '">' + escapeHtml(job.source || "") + '</span>' +
          '<span class="job-card__posted">' + escapeHtml(postedLabel(job.postedDaysAgo)) + '</span>' +
        '</div>' +
        '<h3 class="job-card__title">' + escapeHtml(job.title || "") + '</h3>' +
        '<p class="job-card__company">' + escapeHtml(job.company || "") + '</p>' +
        '<p class="job-card__detail">' + escapeHtml(locMode) + '</p>' +
        '<p class="job-card__detail">' + escapeHtml(job.experience || "") + ' · ' + escapeHtml(job.salaryRange || "") + '</p>' +
        '<div class="job-card__status" role="group" aria-label="Job status">' + statusBtns + '</div>' +
        '<div class="job-card__actions">' +
          '<button type="button" class="kn-btn kn-btn--secondary kn-btn--small" data-action="view" data-id="' + escapeHtml(job.id) + '">View</button>' +
          (isSaved
            ? '<button type="button" class="kn-btn kn-btn--secondary kn-btn--small" data-action="unsave" data-id="' + escapeHtml(job.id) + '">Unsave</button>'
            : '<button type="button" class="kn-btn kn-btn--secondary kn-btn--small" data-action="save" data-id="' + escapeHtml(job.id) + '">Save</button>') +
          '<a href="' + escapeHtml(job.applyUrl || "#") + '" target="_blank" rel="noopener" class="kn-btn kn-btn--primary kn-btn--small" data-action="apply" data-id="' + escapeHtml(job.id) + '">Apply</a>' +
        '</div>' +
      '</article>'
    );
  }

  function renderFilterBar(locations) {
    var locOpts = locations.map(function (l) {
      return '<option value="' + escapeHtml(l) + '">' + escapeHtml(l) + '</option>';
    }).join("");
    return (
      '<form id="dashboard-filters" class="app-filters">' +
        '<input type="text" id="filter-keyword" class="kn-input app-filters__input" placeholder="Search title or company" aria-label="Keyword search" />' +
        '<select id="filter-location" class="kn-input kn-select app-filters__select" aria-label="Location">' +
          '<option value="">All locations</option>' + locOpts +
        '</select>' +
        '<select id="filter-mode" class="kn-input kn-select app-filters__select" aria-label="Mode">' +
          '<option value="">All modes</option>' +
          '<option value="Remote">Remote</option>' +
          '<option value="Hybrid">Hybrid</option>' +
          '<option value="Onsite">Onsite</option>' +
        '</select>' +
        '<select id="filter-experience" class="kn-input kn-select app-filters__select" aria-label="Experience">' +
          '<option value="">All experience</option>' +
          '<option value="Fresher">Fresher</option>' +
          '<option value="0-1">0-1</option>' +
          '<option value="1-3">1-3</option>' +
          '<option value="3-5">3-5</option>' +
        '</select>' +
        '<select id="filter-source" class="kn-input kn-select app-filters__select" aria-label="Source">' +
          '<option value="">All sources</option>' +
          '<option value="LinkedIn">LinkedIn</option>' +
          '<option value="Naukri">Naukri</option>' +
          '<option value="Indeed">Indeed</option>' +
        '</select>' +
        '<select id="filter-sort" class="kn-input kn-select app-filters__select" aria-label="Sort">' +
          '<option value="latest">Latest</option>' +
          '<option value="oldest">Oldest</option>' +
        '</select>' +
        '<select id="filter-status" class="kn-input kn-select app-filters__select" aria-label="Status">' +
          '<option value="">All</option>' +
          '<option value="Not Applied">Not Applied</option>' +
          '<option value="Applied">Applied</option>' +
          '<option value="Rejected">Rejected</option>' +
          '<option value="Selected">Selected</option>' +
        '</select>' +
      '</form>'
    );
  }

  function updateDashboardCards() {
    var container = document.getElementById("dashboard-cards");
    if (!container) return;
    var state = getFilterState();
    var jobs = filterAndSortJobs(getJobs(), state);
    var savedIds = getSavedIds();
    var html = jobs.length
      ? jobs.map(function (j) { return renderJobCard(j, savedIds.indexOf(j.id) >= 0); }).join("")
      : '<div class="kn-empty"><p class="kn-empty__title">No jobs match your filters.</p><p class="kn-empty__hint">Try adjusting filters or search.</p></div>';
    container.innerHTML = html;
  }

  function bindDashboardFilters() {
    var form = document.getElementById("dashboard-filters");
    if (!form) return;
    var events = ["input", "change"];
    events.forEach(function (ev) {
      form.addEventListener(ev, function () {
        updateDashboardCards();
      });
    });
  }

  function renderDashboard() {
    var jobs = getJobs();
    var locations = [];
    jobs.forEach(function (j) {
      if (j.location && locations.indexOf(j.location) === -1) locations.push(j.location);
    });
    locations.sort();
    var state = getFilterState();
    state.keyword = state.keyword || "";
    state.sort = state.sort || "latest";
    var filtered = filterAndSortJobs(jobs, state);
    var savedIds = getSavedIds();
    var cardsHtml = filtered.map(function (j) {
      return renderJobCard(j, savedIds.indexOf(j.id) >= 0);
    }).join("");
    if (!cardsHtml) {
      cardsHtml = '<div class="kn-empty"><p class="kn-empty__title">No jobs match your filters.</p><p class="kn-empty__hint">Try adjusting filters or search.</p></div>';
    }
    return (
      '<section class="app-route app-dashboard">' +
        '<h1 class="app-placeholder__heading">Dashboard</h1>' +
        renderFilterBar(locations) +
        '<div id="dashboard-cards" class="job-cards">' + cardsHtml + '</div>' +
      '</section>'
    );
  }

  function openModal(job) {
    var modal = document.getElementById("app-modal");
    var titleEl = modal && modal.querySelector("#modal-title");
    var bodyEl = modal && modal.querySelector(".app-modal__body");
    if (!modal || !titleEl || !bodyEl) return;
    titleEl.textContent = job.title + " at " + (job.company || "");
    var skills = (job.skills && job.skills.length) ? job.skills.join(", ") : "—";
    bodyEl.innerHTML =
      '<p class="app-modal__description">' + escapeHtml(job.description || "") + '</p>' +
      '<p class="app-modal__skills"><strong>Skills:</strong> ' + escapeHtml(skills) + '</p>';
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
  }

  function closeModal() {
    var modal = document.getElementById("app-modal");
    if (modal) {
      modal.hidden = true;
      modal.setAttribute("aria-hidden", "true");
    }
  }

  function renderLanding() {
    return (
      '<section class="app-landing">' +
        '<h1 class="app-landing__headline">Stop Missing The Right Jobs.</h1>' +
        '<p class="app-landing__subtext">Precision-matched job discovery delivered daily at 9AM.</p>' +
        '<a href="#/settings" class="kn-btn kn-btn--primary app-landing__cta">Start Tracking</a>' +
      '</section>'
    );
  }

  function renderSettings() {
    var prefs = getPreferences() || {};
    var role = escapeHtml((prefs.roleKeywords || "").toString());
    var locs = escapeHtml((prefs.locations || prefs.preferredLocations || "").toString());
    var mode = (prefs.mode || "").toLowerCase();
    var exp = (prefs.experienceLevel || prefs.experience || "").toLowerCase();
    return (
      '<section class="app-settings">' +
        '<h1 class="app-placeholder__heading">Settings</h1>' +
        '<p class="app-placeholder__subtext app-settings__intro">Configure your job preferences. Save to use them for your daily digest.</p>' +
        '<div class="kn-card app-settings__card">' +
          '<div class="app-form-group">' +
            '<label class="app-form-label" for="pref-role">Role keywords</label>' +
            '<input type="text" id="pref-role" class="kn-input" placeholder="e.g. Frontend, React, Product Manager" value="' + role + '" />' +
          '</div>' +
          '<div class="app-form-group">' +
            '<label class="app-form-label" for="pref-locations">Preferred locations</label>' +
            '<input type="text" id="pref-locations" class="kn-input" placeholder="e.g. Bangalore, Chennai, Remote" value="' + locs + '" />' +
          '</div>' +
          '<div class="app-form-group">' +
            '<label class="app-form-label" for="pref-mode">Mode</label>' +
            '<select id="pref-mode" class="kn-input kn-select" aria-label="Work mode">' +
              '<option value="">Select mode</option>' +
              '<option value="remote"' + (mode === "remote" ? " selected" : "") + '>Remote</option>' +
              '<option value="hybrid"' + (mode === "hybrid" ? " selected" : "") + '>Hybrid</option>' +
              '<option value="onsite"' + (mode === "onsite" ? " selected" : "") + '>Onsite</option>' +
            '</select>' +
          '</div>' +
          '<div class="app-form-group">' +
            '<label class="app-form-label" for="pref-experience">Experience level</label>' +
            '<select id="pref-experience" class="kn-input kn-select" aria-label="Experience level">' +
              '<option value="">Select level</option>' +
              '<option value="intern"' + (exp === "intern" ? " selected" : "") + '>Intern</option>' +
              '<option value="entry"' + (exp === "entry" ? " selected" : "") + '>Entry</option>' +
              '<option value="mid"' + (exp === "mid" ? " selected" : "") + '>Mid</option>' +
              '<option value="senior"' + (exp === "senior" ? " selected" : "") + '>Senior</option>' +
              '<option value="lead"' + (exp === "lead" ? " selected" : "") + '>Lead</option>' +
            '</select>' +
          '</div>' +
          '<button type="button" class="kn-btn kn-btn--primary" data-action="save-preferences">Save preferences</button>' +
        '</div>' +
      '</section>'
    );
  }

  function renderSaved() {
    var savedIds = getSavedIds();
    var jobs = savedIds.map(getJobById).filter(Boolean);
    var cardsHtml = jobs.length
      ? jobs.map(function (j) { return renderJobCard(j, true); }).join("")
      : (
          '<div class="kn-empty">' +
            '<p class="kn-empty__title">No saved jobs</p>' +
            '<p class="kn-empty__hint">Jobs you save from the Dashboard will appear here.</p>' +
          '</div>'
        );
    return (
      '<section class="app-route">' +
        '<h1 class="app-placeholder__heading">Saved</h1>' +
        '<div class="job-cards">' + cardsHtml + '</div>' +
      '</section>'
    );
  }

  function formatStatusDate(isoStr) {
    if (!isoStr) return "";
    try {
      var d = new Date(isoStr);
      var y = d.getFullYear();
      var m = d.getMonth();
      var day = d.getDate();
      var months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
      return (months[m] || "") + " " + day + ", " + y;
    } catch (e) {
      return isoStr;
    }
  }

  function renderRecentStatusUpdates() {
    var log = getStatusLog();
    if (log.length === 0) {
      return (
        '<section class="digest-status-section">' +
          '<h2 class="digest-status-section__title">Recent Status Updates</h2>' +
          '<p class="digest-status-section__empty">No status updates yet.</p>' +
        '</section>'
      );
    }
    var rows = log.slice(0, 15).map(function (entry) {
      return (
        '<div class="digest-status-row">' +
          '<span class="digest-status-row__title">' + escapeHtml(entry.title || "") + '</span>' +
          '<span class="digest-status-row__company">' + escapeHtml(entry.company || "") + '</span>' +
          '<span class="digest-status-row__status digest-status-row__status--' + escapeHtml((entry.status || "").replace(/\s+/g, "-").toLowerCase()) + '">' + escapeHtml(entry.status || "") + '</span>' +
          '<span class="digest-status-row__date">' + escapeHtml(formatStatusDate(entry.date)) + '</span>' +
        '</div>'
      );
    }).join("");
    return (
      '<section class="digest-status-section">' +
        '<h2 class="digest-status-section__title">Recent Status Updates</h2>' +
        '<div class="digest-status-list">' + rows + '</div>' +
      '</section>'
    );
  }

  function renderDigest() {
    var today = getTodayDate();
    var prefs = getPreferences();
    var hasPrefs = prefs && (prefs.mode || prefs.experienceLevel || prefs.experience || (prefs.locations && prefs.locations.trim()) || (prefs.roleKeywords && prefs.roleKeywords.trim()));
    var stored = getStoredDigest(today);
    var simulationNote = '<p class="digest-note">Demo Mode: Daily 9AM trigger simulated manually.</p>';
    var recentStatus = renderRecentStatusUpdates();

    if (!hasPrefs) {
      return (
        '<section class="app-route app-digest">' +
          '<h1 class="app-placeholder__heading">Digest</h1>' +
          '<div class="digest-block digest-block--message">' +
            '<p class="digest-block__title">Set preferences to generate a personalized digest.</p>' +
            '<p class="digest-block__hint">Go to <a href="#/settings">Settings</a> and save your role, locations, mode and experience.</p>' +
          '</div>' +
          recentStatus +
          simulationNote +
        '</section>'
      );
    }

    if (stored && stored.jobs && stored.jobs.length === 0) {
      return (
        '<section class="app-route app-digest">' +
          '<h1 class="app-placeholder__heading">Digest</h1>' +
          '<div class="digest-block digest-block--message">' +
            '<p class="digest-block__title">No matching roles today.</p>' +
            '<p class="digest-block__hint">Check again tomorrow.</p>' +
          '</div>' +
          recentStatus +
          simulationNote +
        '</section>'
      );
    }

    if (stored && stored.jobs && stored.jobs.length > 0) {
      var dateLabel = stored.date || today;
      var jobRows = stored.jobs.map(function (j, i) {
        var score = j.matchScore != null ? j.matchScore + "%" : "—";
        return (
          '<div class="digest-job">' +
            '<div class="digest-job__main">' +
              '<span class="digest-job__title">' + escapeHtml(j.title || "") + '</span>' +
              '<span class="digest-job__company">' + escapeHtml(j.company || "") + '</span>' +
              '<span class="digest-job__meta">' + escapeHtml(j.location || "") + ' · ' + escapeHtml(j.experience || "") + ' · Match ' + escapeHtml(score) + '</span>' +
            '</div>' +
            '<a href="' + escapeHtml(j.applyUrl || "#") + '" target="_blank" rel="noopener" class="kn-btn kn-btn--primary kn-btn--small">Apply</a>' +
          '</div>'
        );
      }).join("");
      return (
        '<section class="app-route app-digest">' +
          '<h1 class="app-placeholder__heading">Digest</h1>' +
          '<div class="digest-card">' +
            '<header class="digest-card__header">' +
              '<h2 class="digest-card__headline">Top 10 Jobs For You — 9AM Digest</h2>' +
              '<p class="digest-card__date">' + escapeHtml(dateLabel) + '</p>' +
            '</header>' +
            '<div class="digest-card__body">' + jobRows + '</div>' +
            '<footer class="digest-card__footer">' +
              '<p class="digest-card__footer-text">This digest was generated based on your preferences.</p>' +
              '<div class="digest-card__actions">' +
                '<button type="button" class="kn-btn kn-btn--secondary" data-action="copy-digest" data-digest-date="' + escapeHtml(dateLabel) + '">Copy Digest to Clipboard</button>' +
                '<button type="button" class="kn-btn kn-btn--secondary" data-action="email-draft" data-digest-date="' + escapeHtml(dateLabel) + '">Create Email Draft</button>' +
              '</div>' +
            '</footer>' +
          '</div>' +
          recentStatus +
          simulationNote +
        '</section>'
      );
    }

    return (
      '<section class="app-route app-digest">' +
        '<h1 class="app-placeholder__heading">Digest</h1>' +
        '<div class="digest-block">' +
          '<button type="button" class="kn-btn kn-btn--primary" data-action="generate-digest">Generate Today\'s 9AM Digest (Simulated)</button>' +
        '</div>' +
        '<div id="digest-no-matches" class="digest-block digest-block--message" style="display:none">' +
          '<p class="digest-block__title">No matching roles today.</p>' +
          '<p class="digest-block__hint">Check again tomorrow.</p>' +
        '</div>' +
        recentStatus +
        simulationNote +
      '</section>'
    );
  }

  function renderProof() {
    return (
      '<section class="app-route">' +
        '<h1 class="app-placeholder__heading">Proof</h1>' +
        '<p class="app-placeholder__subtext">Placeholder for artifact collection. This section will be built in a later step.</p>' +
      '</section>'
    );
  }

  var TEST_CHECKLIST_ITEMS = [
    { label: "Preferences persist after refresh", tooltip: "Save preferences in Settings, refresh the page, and confirm values are still there." },
    { label: "Match score calculates correctly", tooltip: "Generate a digest and confirm jobs are ordered by match score (highest first)." },
    { label: "\"Show only matches\" toggle works", tooltip: "Use the Dashboard filters; when available, toggle \"Show only matches\" and confirm list updates." },
    { label: "Save job persists after refresh", tooltip: "Save a job from Dashboard, refresh, then open Saved and confirm the job appears." },
    { label: "Apply opens in new tab", tooltip: "Click Apply on any job card and confirm the link opens in a new tab." },
    { label: "Status update persists after refresh", tooltip: "Set a job status to Applied/Rejected/Selected, refresh, and confirm the status is unchanged." },
    { label: "Status filter works correctly", tooltip: "Set some job statuses, then use the Status filter on Dashboard and confirm only matching jobs show." },
    { label: "Digest generates top 10 by score", tooltip: "Generate today's digest and confirm exactly 10 jobs, sorted by match score descending." },
    { label: "Digest persists for the day", tooltip: "Generate a digest, refresh the page, and confirm the same digest is still shown without regenerating." },
    { label: "No console errors on main pages", tooltip: "Open Dashboard, Saved, Digest, Settings, and Proof; confirm no errors in the browser console." }
  ];

  function renderTest() {
    var checklist = getTestChecklist();
    var passed = 0;
    for (var i = 0; i < checklist.length; i++) {
      if (checklist[i]) passed++;
    }
    var summaryClass = passed >= TEST_CHECKLIST_LENGTH ? "test-summary--pass" : "test-summary--warn";
    var warningHtml = passed < TEST_CHECKLIST_LENGTH
      ? '<p class="test-warning">Resolve all issues before shipping.</p>'
      : "";
    var itemsHtml = TEST_CHECKLIST_ITEMS.map(function (item, i) {
      var checked = checklist[i] ? ' checked' : '';
      var id = "test-item-" + i;
      var tooltipHtml = item.tooltip
        ? ' <span class="test-item__tooltip-trigger" title="How to test: ' + escapeHtml(item.tooltip) + '" aria-label="How to test">?</span>'
        : "";
      return (
        '<div class="test-item">' +
          '<input type="checkbox" id="' + id + '" class="test-item__checkbox" data-test-index="' + i + '"' + checked + ' />' +
          '<label for="' + id + '" class="test-item__label">' + escapeHtml(item.label) + '</label>' +
          tooltipHtml +
        '</div>'
      );
    }).join("");
    return (
      '<section class="app-route app-test">' +
        '<h1 class="app-placeholder__heading">Test Checklist</h1>' +
        '<div class="test-summary ' + summaryClass + '">' +
          '<span class="test-summary__count">Tests Passed: ' + passed + ' / ' + TEST_CHECKLIST_LENGTH + '</span>' +
          warningHtml +
        '</div>' +
        '<div class="test-checklist">' + itemsHtml + '</div>' +
        '<div class="test-actions">' +
          '<button type="button" class="kn-btn kn-btn--secondary kn-btn--small" data-action="reset-test-status">Reset Test Status</button>' +
        '</div>' +
      '</section>'
    );
  }

  function renderShip() {
    var status = getProjectStatus();
    var testsOk = allTestsPassed();
    var linksOk = allProofLinksProvided();
    var badgeLabel = status === "shipped" ? "Shipped" : status === "in_progress" ? "In Progress" : "Not Started";
    var badgeClass = "project-status-badge--" + status.replace("_", "-");

    if (!testsOk) {
      return (
        '<section class="app-route app-ship">' +
          '<h1 class="app-placeholder__heading">Ship</h1>' +
          '<div class="project-status-badge ' + badgeClass + '">' + badgeLabel + '</div>' +
          '<div class="ship-lock">' +
            '<p class="ship-lock__title">Complete all tests to unlock Ship.</p>' +
            '<p class="ship-lock__hint">Go to the <a href="#/jt/07-test">Test Checklist</a> and check all 10 items.</p>' +
          '</div>' +
        '</section>'
      );
    }
    if (!linksOk) {
      return (
        '<section class="app-route app-ship">' +
          '<h1 class="app-placeholder__heading">Ship</h1>' +
          '<div class="project-status-badge ' + badgeClass + '">' + badgeLabel + '</div>' +
          '<div class="ship-unlocked">' +
            '<p class="ship-unlocked__title">All tests passed. Add proof links on the <a href="#/jt/proof">Proof</a> page to mark as Shipped.</p>' +
          '</div>' +
        '</section>'
      );
    }
    return (
      '<section class="app-route app-ship">' +
        '<h1 class="app-placeholder__heading">Ship</h1>' +
        '<div class="project-status-badge ' + badgeClass + '">' + badgeLabel + '</div>' +
        '<div class="ship-unlocked ship-unlocked--shipped">' +
          '<p class="ship-unlocked__title">Project 1 Shipped Successfully.</p>' +
        '</div>' +
      '</section>'
    );
  }

  var PROOF_STEPS = [
    { label: "Landing & CTA", completed: function () { return true; } },
    { label: "Preferences", completed: function () { var p = getPreferences(); return !!(p && (p.mode || p.locations || p.roleKeywords || p.experienceLevel)); } },
    { label: "Dashboard & job cards", completed: function () { return getJobs().length > 0; } },
    { label: "Saved jobs", completed: function () { return getSavedIds().length > 0; } },
    { label: "Digest engine", completed: function () { var d = getStoredDigest(getTodayDate()); return !!(d && d.jobs && d.jobs.length > 0); } },
    { label: "Status tracking", completed: function () { return getStatusLog().length > 0; } },
    { label: "Test checklist", completed: function () { return allTestsPassed(); } },
    { label: "Proof & submission", completed: function () { return allProofLinksProvided(); } }
  ];

  function renderProofFinal() {
    var links = getProofLinks();
    var status = getProjectStatus();
    var statusLabel = status === "shipped" ? "Shipped" : status === "in_progress" ? "In Progress" : "Not Started";
    var statusClass = "project-status-badge--" + status.replace("_", "-");
    var stepsHtml = PROOF_STEPS.map(function (s, i) {
      var done = s.completed();
      return (
        '<div class="proof-step">' +
          '<span class="proof-step__status">' + (done ? "Completed" : "Pending") + '</span>' +
          '<span class="proof-step__label">' + escapeHtml(s.label) + '</span>' +
        '</div>'
      );
    }).join("");
    var lovableInvalid = links.lovable && !isValidUrl(links.lovable);
    var githubInvalid = links.github && !isValidUrl(links.github);
    var deployedInvalid = links.deployed && !isValidUrl(links.deployed);
    return (
      '<section class="app-route app-proof-final">' +
        '<h1 class="app-placeholder__heading">Project 1 — Job Notification Tracker</h1>' +
        '<div class="project-status-badge ' + statusClass + '">' + escapeHtml(statusLabel) + '</div>' +
        '<div class="proof-section">' +
          '<h2 class="proof-section__title">A) Step Completion Summary</h2>' +
          '<div class="proof-steps">' + stepsHtml + '</div>' +
        '</div>' +
        '<div class="proof-section">' +
          '<h2 class="proof-section__title">B) Artifact Collection</h2>' +
          '<div class="proof-artifacts">' +
            '<div class="app-form-group">' +
              '<label class="app-form-label" for="proof-lovable">Lovable Project Link</label>' +
              '<input type="url" id="proof-lovable" class="kn-input' + (lovableInvalid ? ' kn-input--error' : '') + '" placeholder="https://..." value="' + escapeHtml(links.lovable) + '" data-proof-field="lovable" />' +
              (lovableInvalid ? '<span class="proof-field-error">Enter a valid URL (https://...)</span>' : '') +
            '</div>' +
            '<div class="app-form-group">' +
              '<label class="app-form-label" for="proof-github">GitHub Repository Link</label>' +
              '<input type="url" id="proof-github" class="kn-input' + (githubInvalid ? ' kn-input--error' : '') + '" placeholder="https://github.com/..." value="' + escapeHtml(links.github) + '" data-proof-field="github" />' +
              (githubInvalid ? '<span class="proof-field-error">Enter a valid URL (https://...)</span>' : '') +
            '</div>' +
            '<div class="app-form-group">' +
              '<label class="app-form-label" for="proof-deployed">Deployed URL (Vercel or equivalent)</label>' +
              '<input type="url" id="proof-deployed" class="kn-input' + (deployedInvalid ? ' kn-input--error' : '') + '" placeholder="https://..." value="' + escapeHtml(links.deployed) + '" data-proof-field="deployed" />' +
              (deployedInvalid ? '<span class="proof-field-error">Enter a valid URL (https://...)</span>' : '') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="proof-actions">' +
          '<button type="button" class="kn-btn kn-btn--primary" data-action="copy-final-submission">Copy Final Submission</button>' +
        '</div>' +
      '</section>'
    );
  }

  var RENDERERS = {
    landing: renderLanding,
    dashboard: renderDashboard,
    saved: renderSaved,
    digest: renderDigest,
    settings: renderSettings,
    proof: renderProof,
    proofFinal: renderProofFinal,
    test: renderTest,
    ship: renderShip
  };

  function bindTestChecklist() {
    var main = document.getElementById("app-main");
    if (!main) return;
    main.querySelectorAll(".test-item__checkbox").forEach(function (cb) {
      cb.addEventListener("change", function () {
        var i = parseInt(cb.getAttribute("data-test-index"), 10);
        if (!isNaN(i)) {
          setTestChecklistItem(i, cb.checked);
          updatePage();
        }
      });
    });
  }

  function bindProofFinal() {
    var main = document.getElementById("app-main");
    if (!main) return;
    ["proof-lovable", "proof-github", "proof-deployed"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      function save() {
        var links = getProofLinks();
        var field = el.getAttribute("data-proof-field");
        if (field) links[field] = el.value.trim();
        setProofLinks(links);
        updatePage();
      }
      el.addEventListener("blur", save);
      el.addEventListener("input", function () {
        var links = getProofLinks();
        var field = el.getAttribute("data-proof-field");
        if (field) links[field] = el.value.trim();
        setProofLinks(links);
      });
    });
  }

  function getFinalSubmissionText() {
    var links = getProofLinks();
    return (
      "------------------------------------------\n" +
      "Job Notification Tracker — Final Submission\n" +
      "------------------------------------------\n\n" +
      "Lovable Project:\n" + (links.lovable || "") + "\n\n" +
      "GitHub Repository:\n" + (links.github || "") + "\n\n" +
      "Live Deployment:\n" + (links.deployed || "") + "\n\n" +
      "Core Features:\n" +
      "- Intelligent match scoring\n" +
      "- Daily digest simulation\n" +
      "- Status tracking\n" +
      "- Test checklist enforced\n" +
      "------------------------------------------"
    );
  }

  function render(routeKey) {
    var view = routeKey === "" ? "landing" : routeKey;
    var fn = RENDERERS[view];
    var main = document.getElementById("app-main");
    if (!main) return;
    main.innerHTML = fn ? fn() : "";
    if (view === "dashboard") bindDashboardFilters();
    if (view === "test") bindTestChecklist();
    if (view === "proofFinal") bindProofFinal();
  }

  function setActiveLink(routeKey) {
    var links = document.querySelectorAll(".app-nav__link");
    links.forEach(function (link) {
      var linkRoute = link.getAttribute("data-route") || "";
      link.classList.toggle("is-active", linkRoute === routeKey);
    });
  }

  function updatePage() {
    var routeKey = getRouteKey();
    var view = routeKey === "" ? "landing" : (ROUTES[routeKey] !== undefined ? ROUTES[routeKey] : routeKey);
    if (!RENDERERS[view]) {
      routeKey = "";
      view = "landing";
    }
    render(view);
    setActiveLink(routeKey);
  }

  document.addEventListener("click", function (e) {
    var target = e.target.closest("[data-action]");
    if (target) {
      var action = target.getAttribute("data-action");
      if (action === "save-preferences") {
        e.preventDefault();
        var roleEl = document.getElementById("pref-role");
        var locEl = document.getElementById("pref-locations");
        var modeEl = document.getElementById("pref-mode");
        var expEl = document.getElementById("pref-experience");
        var prefs = {
          roleKeywords: roleEl ? roleEl.value.trim() : "",
          locations: locEl ? locEl.value.trim() : "",
          mode: modeEl ? modeEl.value : "",
          experienceLevel: expEl ? expEl.value : ""
        };
        setPreferences(prefs);
        updatePage();
        return;
      }
      if (action === "generate-digest") {
        e.preventDefault();
        var today = getTodayDate();
        var existing = getStoredDigest(today);
        if (existing && existing.jobs && existing.jobs.length > 0) {
          updatePage();
          return;
        }
        var result = generateDigest();
        if (result.reason === "no_matches") {
          setStoredDigest(today, { date: today, jobs: [] });
        } else {
          setStoredDigest(today, { date: today, jobs: result.jobs });
        }
        updatePage();
        return;
      }
      if (action === "copy-digest") {
        e.preventDefault();
        var date = target.getAttribute("data-digest-date") || getTodayDate();
        var stored = getStoredDigest(date);
        if (stored && stored.jobs && stored.jobs.length > 0) {
          var text = digestToPlainText(stored.jobs, date);
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(function () { /* done */ });
          }
        }
        return;
      }
      if (action === "email-draft") {
        e.preventDefault();
        var date = target.getAttribute("data-digest-date") || getTodayDate();
        var stored = getStoredDigest(date);
        if (stored && stored.jobs && stored.jobs.length > 0) {
          var body = digestToPlainText(stored.jobs, date);
          var subject = "My 9AM Job Digest";
          var mailto = "mailto:?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
          window.location.href = mailto;
        }
        return;
      }
      if (action === "set-status") {
        e.preventDefault();
        var id = target.getAttribute("data-id");
        var status = target.getAttribute("data-status");
        if (id && status) {
          setJobStatus(id, status);
          var key = getRouteKey();
          if (key === "dashboard") updateDashboardCards();
          else if (key === "saved") updatePage();
        }
        return;
      }
      if (action === "reset-test-status") {
        e.preventDefault();
        resetTestChecklist();
        updatePage();
        return;
      }
      if (action === "copy-final-submission") {
        e.preventDefault();
        var text = getFinalSubmissionText();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { /* done */ });
        }
        return;
      }
    }

    target = e.target.closest("[data-action][data-id]");
    if (!target) {
      if (e.target.closest(".app-modal__backdrop") || e.target.closest(".app-modal__close")) {
        closeModal();
      }
      return;
    }
    var action = target.getAttribute("data-action");
    var id = target.getAttribute("data-id");
    if (action === "apply") return;
    e.preventDefault();
    if (action === "view") {
      var job = getJobById(id);
      if (job) openModal(job);
    } else if (action === "save") {
      saveJob(id);
      var key = getRouteKey();
      if (key === "dashboard") updateDashboardCards();
      else if (key === "saved") updatePage();
    } else if (action === "unsave") {
      unsaveJob(id);
      var key = getRouteKey();
      if (key === "dashboard") updateDashboardCards();
      else if (key === "saved") updatePage();
    }
  });

  function initHamburger() {
    var btn = document.querySelector(".app-topbar__hamburger");
    var nav = document.querySelector(".app-nav");
    if (!btn || !nav) return;
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open);
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    document.querySelectorAll(".app-nav__link").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
        btn.setAttribute("aria-label", "Open menu");
      });
    });
  }

  window.addEventListener("hashchange", updatePage);
  window.addEventListener("DOMContentLoaded", function () {
    updatePage();
    initHamburger();
  });
})();
