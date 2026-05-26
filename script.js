const API_URL = "http://localhost:3000/api";

const state = {
  user: null,
  role: "",
  selectedRole: "",
  section: "overview",
  jobs: [],
  applications: [],
  notifications: [],
  studentProfile: null,
  search: ""
};

const navConfig = {
  student: [
    { id: "overview", label: "Available Internships" },
    { id: "profile", label: "Academic Profile" },
    { id: "applications", label: "My Applications" },
    { id: "notifications", label: "Notifications" }
  ],
  employer: [
    { id: "overview", label: "My Jobs" },
    { id: "newpost", label: "Post Internship" },
    { id: "applications", label: "Candidates" },
    { id: "notifications", label: "Notifications" }
  ],
  admin: [
    { id: "overview", label: "Pending Review" },
    { id: "approved", label: "Approved Jobs" },
    { id: "rejected", label: "Declined Jobs" },
    { id: "applications", label: "Applications" },
    { id: "notifications", label: "Notifications" }
  ]
};

/* PAGE CONTROL */
function showPage(page) {
  ["landingPage", "loginPage", "registerPage", "dashboardPage"].forEach(id => {
    document.getElementById(id).classList.add("hidden");
  });

  const pageId = `${page}Page`;
  const pageElement = document.getElementById(pageId);

  if (pageElement) {
    pageElement.classList.remove("hidden");
  }
}

function showRegister(role = "") {
  showPage("register");

  const roleSelect = document.getElementById("registerRole");

  if (roleSelect && (role || state.selectedRole)) {
    roleSelect.value = role || state.selectedRole;
  }
}

function showLogin() {
  showPage("login");
}

function selectRoleFromHome(role) {
  state.selectedRole = role;
  showRegister(role);
}

function logoutToHome() {
  state.user = null;
  state.role = "";
  state.selectedRole = "";
  state.section = "overview";
  state.jobs = [];
  state.applications = [];
  state.notifications = [];
  state.studentProfile = null;
  state.search = "";

  showPage("landing");
}

/* DATA FETCHING */
async function fetchJSON(url) {
  const response = await fetch(url);
  return await response.json();
}

async function fetchStudentJobs() {
  state.jobs = await fetchJSON(`${API_URL}/jobs`);
}

async function fetchAllJobs() {
  state.jobs = await fetchJSON(`${API_URL}/admin/jobs`);
}

async function fetchStudentApplications() {
  state.applications = await fetchJSON(
    `${API_URL}/applications/student/${state.user.email}`
  );
}

async function fetchEmployerApplications() {
  state.applications = await fetchJSON(
    `${API_URL}/applications/employer/${state.user.email}`
  );
}

async function fetchAllApplications() {
  state.applications = await fetchJSON(`${API_URL}/applications`);
}

async function fetchStudentProfile() {
  state.studentProfile = await fetchJSON(
    `${API_URL}/student-profile/${state.user.email}`
  );
}

async function fetchNotifications() {
  state.notifications = await fetchJSON(
    `${API_URL}/notifications/${state.user.email}`
  );
}

/* UI HELPERS */
function metricCard(title, value, note) {
  return `
    <div class="card">
      <div class="metric-title"><strong>${title}</strong></div>
      <div class="metric-value">${value}</div>
      <div class="helper">${note}</div>
    </div>
  `;
}

function statusBadge(status) {
  if (status === "Approved") {
    return `<span class="badge success">Approved</span>`;
  }

  if (status === "Rejected") {
    return `<span class="badge danger">Declined</span>`;
  }

  return `<span class="badge pending">Pending</span>`;
}

function searchBox() {
  return `
    <div class="card">
      <div class="toolbar">
        <div class="search-wrap">
          <input 
            id="searchInput"
            type="text" 
            placeholder="Search by title, company, location, skills, source..." 
            value="${state.search}"
          />
        </div>

        <button class="btn primary" onclick="performSearch()">Search</button>
        <button class="btn outline" onclick="clearSearch()">Clear</button>
      </div>
    </div>
  `;
}

function performSearch() {
  const input = document.getElementById("searchInput");
  state.search = input ? input.value.toLowerCase().trim() : "";
  renderContent();
}

function clearSearch() {
  state.search = "";
  renderContent();
}

function filterJobs(jobs) {
  if (!state.search) return jobs;

  return jobs.filter(job =>
    `${job.title} ${job.company} ${job.location} ${job.skills} ${job.status} ${job.source}`
      .toLowerCase()
      .includes(state.search)
  );
}

function jobCard(job, role) {
  const applicantCount = state.applications.filter(
    app => app.jobId == job.id
  ).length;

  return `
    <div class="card">
      <div class="listing-header">
        <div>
          <h3 class="listing-title"><strong>${job.title}</strong></h3>

          <div class="helper"><strong>Company:</strong> ${job.company}</div>
          <div class="helper"><strong>Location:</strong> ${job.location}</div>
          <div class="helper"><strong>Salary:</strong> ${job.salary || "Not specified"}</div>
          <div class="helper"><strong>Deadline:</strong> ${job.deadline || "Not specified"}</div>
          <div class="helper"><strong>Type:</strong> ${job.jobType || "Not specified"}</div>
          <div class="helper"><strong>Skills:</strong> ${job.skills || "Not specified"}</div>
          <div class="helper"><strong>Description:</strong> ${job.description || "No description provided"}</div>
          <div class="helper"><strong>Source:</strong> ${job.source || "Employer"}</div>

          <div class="badges">
            ${statusBadge(job.status)}
          </div>
        </div>

        <div class="actions">
          ${
            role === "student"
              ? `<button class="btn primary" onclick="applyJob(${job.id})">Apply</button>`
              : ""
          }

          ${
            role === "admin" && job.status === "Pending"
              ? `
                <button class="btn primary" onclick="approveJob(${job.id})">Approve</button>
                <button class="btn danger" onclick="rejectJob(${job.id})">Decline</button>
              `
              : ""
          }

          ${
            role === "employer" && job.status === "Approved"
              ? `
                <button class="btn primary" onclick="switchSection('applications')">
                  View Candidates (${applicantCount})
                </button>
              `
              : ""
          }

          ${
            role === "employer" &&
            job.status === "Rejected" &&
            (job.declineCount || 0) < 2
              ? `
                <button class="btn primary" onclick="resubmitJob(${job.id})">Submit Again</button>
                <button class="btn danger" onclick="deleteJob(${job.id})">Delete</button>
              `
              : ""
          }

          ${
            role === "employer" &&
            job.status === "Rejected" &&
            (job.declineCount || 0) >= 2
              ? `<button class="btn danger" onclick="deleteJob(${job.id})">Delete</button>`
              : ""
          }
        </div>
      </div>
    </div>
  `;
}

function applicationCard(app, role) {
  const profile = app.studentProfile;

  return `
    <div class="card">
      <h3><strong>${app.jobTitle}</strong></h3>

      <div class="helper"><strong>Company:</strong> ${app.company}</div>
      <div class="helper"><strong>Student:</strong> ${app.studentName}</div>
      <div class="helper"><strong>Email:</strong> ${app.studentEmail}</div>
      <div class="helper"><strong>Status:</strong> ${app.status}</div>
      <div class="helper"><strong>Applied Date:</strong> ${app.appliedDate}</div>

      ${
        role === "employer" && profile
          ? `
            <hr>
            <h4><strong>Academic Profile</strong></h4>

            ${
              profile.profilePicture
                ? `<img src="${profile.profilePicture}" alt="Profile Picture" style="width:80px;height:80px;border-radius:50%;object-fit:cover;">`
                : ""
            }

            <div class="helper"><strong>Course:</strong> ${profile.course || "Not provided"}</div>
            <div class="helper"><strong>Campus:</strong> ${profile.campus || "Not provided"}</div>
            <div class="helper"><strong>Skills:</strong> ${profile.skills || "Not provided"}</div>
            <div class="helper"><strong>GPA:</strong> ${profile.gpa || "Not provided"}</div>
            <div class="helper"><strong>Availability:</strong> ${profile.availability || "Not provided"}</div>
            <div class="helper"><strong>Portfolio:</strong> ${profile.portfolioLink || "Not provided"}</div>
            <div class="helper"><strong>CV:</strong> ${profile.resumeLink || "Not provided"}</div>
          `
          : ""
      }
    </div>
  `;
}

/* STUDENT ACTIONS */
async function saveStudentProfile(event) {
  event.preventDefault();

  const profileData = {
    studentEmail: state.user.email,
    course: document.getElementById("profileCourse").value,
    campus: document.getElementById("profileCampus").value,
    skills: document.getElementById("profileSkills").value,
    gpa: document.getElementById("profileGpa").value,
    availability: document.getElementById("profileAvailability").value,
    portfolioLink: document.getElementById("profilePortfolio").value,
    resumeLink: document.getElementById("profileResume").value,
    profilePicture: document.getElementById("profilePicture").value
  };

  const response = await fetch(`${API_URL}/student-profile`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(profileData)
  });

  const data = await response.json();

  if (!response.ok) {
    alert(data.message);
    return;
  }

  alert("Academic profile saved successfully.");
  await renderContent();
}

async function applyJob(id) {
  if (!state.studentProfile) {
    alert("Please create your academic profile before applying.");
    await switchSection("profile");
    return;
  }

  const response = await fetch(`${API_URL}/applications`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      studentName: state.user.fullName,
      studentEmail: state.user.email,
      jobId: id
    })
  });

  const data = await response.json();

  if (!response.ok) {
    alert(data.message);
    return;
  }

  alert("Application submitted successfully.");
  await renderContent();
}

/* EMPLOYER ACTIONS */
async function submitJob(event) {
  event.preventDefault();

  const newJob = {
    title: document.getElementById("jobTitle").value,
    company: document.getElementById("jobCompany").value,
    location: document.getElementById("jobLocation").value,
    skills: document.getElementById("jobSkills").value,
    salary: document.getElementById("jobSalary").value,
    deadline: document.getElementById("jobDeadline").value,
    jobType: document.getElementById("jobType").value,
    description: document.getElementById("jobDescription").value,
    employerEmail: state.user.email
  };

  const response = await fetch(`${API_URL}/jobs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(newJob)
  });

  const data = await response.json();

  if (!response.ok) {
    alert(data.message);
    return;
  }

  alert("Job submitted successfully. Waiting for Career Services approval.");
  state.section = "overview";
  await renderContent();
}

/* ADMIN ACTIONS */
async function approveJob(id) {
  await fetch(`${API_URL}/jobs/${id}/approve`, {
    method: "PATCH"
  });

  alert("Job approved successfully.");
  await renderContent();
}

async function rejectJob(id) {
  await fetch(`${API_URL}/jobs/${id}/reject`, {
    method: "PATCH"
  });

  alert("Job declined successfully.");
  await renderContent();
}

async function resubmitJob(id) {
  const response = await fetch(`${API_URL}/jobs/${id}/resubmit`, {
    method: "PATCH"
  });

  const data = await response.json();

  alert(data.message);
  await renderContent();
}

async function deleteJob(id) {
  if (!confirm("Are you sure you want to delete this job?")) return;

  await fetch(`${API_URL}/jobs/${id}`, {
    method: "DELETE"
  });

  alert("Job deleted successfully.");
  await renderContent();
}

async function importJobsNow() {
  const response = await fetch(`${API_URL}/import-jobs`, {
    method: "POST"
  });

  const data = await response.json();

  alert(data.message);
  await renderContent();
}

/* SHARED VIEWS */
function notificationsView() {
  return `
    <h2 class="section-title"><strong>Notifications</strong></h2>

    ${
      state.notifications.length
        ? state.notifications
            .map(
              notification => `
                <div class="card">
                  <strong>${notification.message}</strong>
                  <div class="helper">${notification.date}</div>
                </div>
              `
            )
            .join("")
        : `<div class="card">No notifications yet.</div>`
    }
  `;
}

/* STUDENT VIEW */
function studentView() {
  if (state.section === "notifications") {
    return notificationsView();
  }

  if (state.section === "profile") {
    const p = state.studentProfile || {};

    return `
      <h2 class="section-title"><strong>Academic Profile</strong></h2>
      <p class="section-subtitle">Create your profile before applying for internships.</p>

      <div class="card">
        <form class="form-grid" onsubmit="saveStudentProfile(event)">
          <input id="profileCourse" type="text" placeholder="Course / Degree" value="${p.course || ""}" required />
          <input id="profileCampus" type="text" placeholder="Campus" value="${p.campus || ""}" />
          <input id="profileSkills" type="text" placeholder="Skills" value="${p.skills || ""}" required />
          <input id="profileGpa" type="text" placeholder="GPA" value="${p.gpa || ""}" />
          <input id="profileAvailability" type="text" placeholder="Availability e.g. 20 hours/week" value="${p.availability || ""}" />
          <input id="profilePortfolio" type="text" placeholder="Portfolio / LinkedIn link" value="${p.portfolioLink || ""}" />
          <input id="profilePicture" type="text" placeholder="Profile picture URL" value="${p.profilePicture || ""}" />
          <input id="profileResume" class="full" type="text" placeholder="CV / Resume link" value="${p.resumeLink || ""}" />

          <div class="full actions">
            <button type="submit" class="btn primary">Save Profile</button>
          </div>
        </form>
      </div>
    `;
  }

  if (state.section === "applications") {
    return `
      <h2 class="section-title"><strong>My Applications</strong></h2>

      ${
        state.applications.length
          ? state.applications
              .map(app => applicationCard(app, "student"))
              .join("")
          : `<div class="card">No applications submitted yet.</div>`
      }
    `;
  }

  const appliedJobIds = state.applications.map(app => app.jobId);

  const visibleJobs = filterJobs(state.jobs).filter(
    job => !appliedJobIds.includes(job.id)
  );

  return `
    <h2 class="section-title"><strong>Student Dashboard</strong></h2>
    <p class="section-subtitle">Only approved and not-yet-applied internships are visible.</p>

    <div class="grid-4">
      ${metricCard("Available Jobs", visibleJobs.length, "Jobs you have not applied for")}
      ${metricCard("Applications", state.applications.length, "Submitted applications")}
      ${metricCard("Profile", state.studentProfile ? "Created" : "Missing", "Required before applying")}
      ${metricCard("Notifications", state.notifications.length, "System updates")}
    </div>

    ${searchBox()}

    <div class="grid-2">
      ${
        visibleJobs.length
          ? visibleJobs.map(job => jobCard(job, "student")).join("")
          : `<div class="card">No new internships available.</div>`
      }
    </div>
  `;
}

/* EMPLOYER VIEW */
function employerView() {
  if (state.section === "notifications") {
    return notificationsView();
  }

  if (state.section === "newpost") {
    return `
      <h2 class="section-title"><strong>Post a New Internship</strong></h2>

      <div class="card">
        <form id="jobForm" class="form-grid" onsubmit="submitJob(event)">
          <input id="jobTitle" type="text" placeholder="Internship title" required />
          <input id="jobCompany" type="text" placeholder="Company name" required />
          <input id="jobLocation" type="text" placeholder="Location" required />
          <input id="jobSkills" type="text" placeholder="Required skills" required />
          <input id="jobSalary" type="text" placeholder="Salary / Stipend" />
          <input id="jobDeadline" type="date" />

          <select id="jobType">
            <option value="">Select job type</option>
            <option value="Remote">Remote</option>
            <option value="Hybrid">Hybrid</option>
            <option value="Onsite">Onsite</option>
          </select>

          <textarea id="jobDescription" class="full" placeholder="Internship description"></textarea>

          <div class="full actions">
            <button type="submit" class="btn primary">Submit for Approval</button>
            <button type="reset" class="btn outline">Clear</button>
          </div>
        </form>
      </div>
    `;
  }

  if (state.section === "applications") {
    return `
      <h2 class="section-title"><strong>Candidates</strong></h2>
      <p class="section-subtitle">Only students who applied to your jobs are visible here.</p>

      ${
        state.applications.length
          ? state.applications
              .map(app => applicationCard(app, "employer"))
              .join("")
          : `<div class="card">No candidates yet.</div>`
      }
    `;
  }

  const myJobs = filterJobs(
    state.jobs.filter(job => job.employerEmail === state.user.email)
  );

  return `
    <h2 class="section-title"><strong>Employer Dashboard</strong></h2>

    <div class="grid-4">
      ${metricCard("My Jobs", myJobs.length, "Jobs posted by you")}
      ${metricCard("Approved", myJobs.filter(job => job.status === "Approved").length, "Visible to students")}
      ${metricCard("Declined", myJobs.filter(job => job.status === "Rejected").length, "Needs action")}
      ${metricCard("Candidates", state.applications.length, "Applicants received")}
    </div>

    ${searchBox()}

    <div class="card">
      <button class="btn primary" onclick="switchSection('newpost')">Upload New Job</button>
    </div>

    <div class="grid-2">
      ${
        myJobs.length
          ? myJobs.map(job => jobCard(job, "employer")).join("")
          : `<div class="card">No jobs submitted yet.</div>`
      }
    </div>
  `;
}

/* ADMIN VIEW */
function adminView() {
  if (state.section === "notifications") {
    return notificationsView();
  }

  if (state.section === "applications") {
    return `
      <h2 class="section-title"><strong>All Applications</strong></h2>

      ${
        state.applications.length
          ? state.applications
              .map(app => applicationCard(app, "admin"))
              .join("")
          : `<div class="card">No applications yet.</div>`
      }
    `;
  }

  const pendingJobs = filterJobs(
    state.jobs.filter(job => job.status === "Pending")
  );

  const approvedJobs = filterJobs(
    state.jobs.filter(job => job.status === "Approved")
  );

  const rejectedJobs = filterJobs(
    state.jobs.filter(job => job.status === "Rejected")
  );

  if (state.section === "approved") {
    return `
      <h2 class="section-title"><strong>Approved Jobs</strong></h2>

      ${searchBox()}

      <div class="grid-2">
        ${
          approvedJobs.length
            ? approvedJobs.map(job => jobCard(job, "admin")).join("")
            : `<div class="card">No approved jobs.</div>`
        }
      </div>
    `;
  }

  if (state.section === "rejected") {
    return `
      <h2 class="section-title"><strong>Declined Jobs</strong></h2>

      ${searchBox()}

      <div class="grid-2">
        ${
          rejectedJobs.length
            ? rejectedJobs.map(job => jobCard(job, "admin")).join("")
            : `<div class="card">No declined jobs.</div>`
        }
      </div>
    `;
  }

  return `
    <h2 class="section-title"><strong>Career Services Dashboard</strong></h2>
    <p class="section-subtitle">Only jobs requiring approval or decline are shown here.</p>

    <div class="grid-4">
      ${metricCard("Pending", pendingJobs.length, "Needs approval/decline")}
      ${metricCard("Approved", approvedJobs.length, "Already approved")}
      ${metricCard("Declined", rejectedJobs.length, "Declined jobs")}
      ${metricCard("Notifications", state.notifications.length, "System updates")}
    </div>

    <div class="card">
      <button class="btn primary" onclick="importJobsNow()">Run Import Now</button>
      <p class="helper"><strong>Auto Import:</strong> backend imports jobs from multiple sources every 12 hours and prevents duplicates.</p>
    </div>

    ${searchBox()}

    <div class="grid-2">
      ${
        pendingJobs.length
          ? pendingJobs.map(job => jobCard(job, "admin")).join("")
          : `<div class="card">No pending jobs for review.</div>`
      }
    </div>
  `;
}

/* RENDER */
function renderNav() {
  const nav = document.getElementById("navContainer");
  const sidebarTitle = document.getElementById("sidebarTitle");
  const dashboardSubtitle = document.getElementById("dashboardSubtitle");

  const titles = {
    student: "Student Dashboard",
    employer: "Employer Dashboard",
    admin: "Career Services Dashboard"
  };

  sidebarTitle.textContent = titles[state.role];
  dashboardSubtitle.textContent = `${titles[state.role]} | ${state.user.fullName}`;

  nav.innerHTML = navConfig[state.role]
    .map(
      item => `
        <button class="${item.id === state.section ? "active" : ""}" onclick="switchSection('${item.id}')">
          ${item.label}
        </button>
      `
    )
    .join("");
}

async function loadDashboardData() {
  await fetchNotifications();

  if (state.role === "student") {
    await fetchStudentJobs();
    await fetchStudentApplications();
    await fetchStudentProfile();
  }

  if (state.role === "employer") {
    await fetchAllJobs();
    await fetchEmployerApplications();
  }

  if (state.role === "admin") {
    await fetchAllJobs();
    await fetchAllApplications();
  }
}

async function renderContent() {
  await loadDashboardData();

  const content = document.getElementById("content");

  if (state.role === "student") {
    content.innerHTML = studentView();
  }

  if (state.role === "employer") {
    content.innerHTML = employerView();
  }

  if (state.role === "admin") {
    content.innerHTML = adminView();
  }

  renderNav();
}

async function switchSection(section) {
  state.section = section;
  state.search = "";
  await renderContent();
}

/* REGISTER + LOGIN */
document.addEventListener("DOMContentLoaded", () => {
  const registerForm = document.getElementById("registerForm");
  const loginForm = document.getElementById("loginForm");

  registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const newUser = {
      fullName: document.getElementById("registerName").value,
      email: document.getElementById("registerEmail").value,
      password: document.getElementById("registerPassword").value,
      role: document.getElementById("registerRole").value
    };

    const response = await fetch(`${API_URL}/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(newUser)
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.message);
      return;
    }

    alert("Registration successful. Please login.");
    showLogin();
  });

  loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const loginData = {
      email: document.getElementById("loginEmail").value,
      password: document.getElementById("loginPassword").value
    };

    const response = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(loginData)
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.message);
      return;
    }

    state.user = data.user;
    state.role = data.user.role;
    state.section = "overview";
    state.search = "";

    await renderContent();
    showPage("dashboard");
  });

  showPage("landing");
});