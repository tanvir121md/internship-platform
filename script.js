const state = {
  role: '',
  section: 'overview',
  uploadedFiles: []
};

const internships = [
  { id: 1, title: 'Frontend Developer Intern', company: 'TechNova', location: 'Melbourne', mode: 'Hybrid', stipend: '$850/week', skills: ['React', 'CSS', 'JavaScript'], match: 94, status: 'Approved', deadline: '2026-05-10' },
  { id: 2, title: 'Business Analyst Intern', company: 'DataBridge', location: 'Sydney', mode: 'Remote', stipend: '$780/week', skills: ['SQL', 'Excel', 'Communication'], match: 88, status: 'Approved', deadline: '2026-05-08' },
  { id: 3, title: 'Cloud Support Intern', company: 'BlueStack', location: 'Brisbane', mode: 'Onsite', stipend: '$900/week', skills: ['AWS', 'Linux', 'Networking'], match: 82, status: 'Pending', deadline: '2026-05-15' }
];

const navConfig = {
  student: [
    { id: 'overview', label: 'Overview' },
    { id: 'internships', label: 'Internships' },
    { id: 'saved', label: 'Saved' },
    { id: 'alerts', label: 'Alerts' }
  ],
  admin: [
    { id: 'overview', label: 'Overview' },
    { id: 'approvals', label: 'Approvals' },
    { id: 'employers', label: 'Employers' },
    { id: 'students', label: 'Students' }
  ],
  employer: [
    { id: 'overview', label: 'Overview' },
    { id: 'postings', label: 'My Listings' },
    { id: 'newpost', label: 'Post Internship' },
    { id: 'applications', label: 'Applications' }
  ]
};

// PAGE CONTROL
function showPage(page) {
  document.getElementById('landingPage').classList.add('hidden');
  document.getElementById('loginPage').classList.add('hidden');
  document.getElementById('dashboardPage').classList.add('hidden');

  if (page === 'landing') document.getElementById('landingPage').classList.remove('hidden');
  if (page === 'login') document.getElementById('loginPage').classList.remove('hidden');
  if (page === 'dashboard') document.getElementById('dashboardPage').classList.remove('hidden');
}

function showLogin(role = '') {
  showPage('login');
  const roleSelect = document.getElementById('roleSelect');
  if (role && roleSelect) roleSelect.value = role;
}

function logoutToHome() {
  state.role = '';
  showPage('landing');
}

// UI BUILDERS
function metricCard(title, value, note) {
  return `
    <div class="card">
      <div class="metric-title">${title}</div>
      <div class="metric-value">${value}</div>
      <div class="helper">${note}</div>
    </div>
  `;
}

function listingCard(item, role) {
  return `
    <div class="card">
      <h3>${item.title}</h3>
      <p class="helper">${item.company} • ${item.location}</p>
      <div class="badges">
        ${item.skills.map(s => `<span class="badge">${s}</span>`).join('')}
      </div>
      <div class="actions">
        ${role === 'student' ? '<button class="btn primary">Apply</button>' : ''}
        ${role === 'admin' ? `
  <button class="btn primary">Approve</button>
  <button class="btn danger">Reject</button>
` : ''}
        ${role === 'employer' ? '<button class="btn primary">View</button>' : ''}
      </div>
    </div>
  `;
}

// VIEWS
function studentView() {
  return `
    <h2 class="section-title">Student Dashboard</h2>
    <div class="grid-3">
      ${internships.map(i => listingCard(i, 'student')).join('')}
    </div>
  `;
}

function adminView() {
  return `
    <h2 class="section-title">Career Services Dashboard</h2>
    ${internships.map(i => listingCard(i, 'admin')).join('')}
  `;
}

function employerView() {
  return `
    <h2 class="section-title">Employer Dashboard</h2>
    <button class="btn primary" onclick="switchSection('newpost')">Upload Job</button>
  `;
}

// NAV + CONTENT
function renderNav() {
  const nav = document.getElementById('navContainer');
  if (!nav) return;

  nav.innerHTML = navConfig[state.role].map(item => `
    <button onclick="switchSection('${item.id}')">${item.label}</button>
  `).join('');
}

function renderContent() {
  const content = document.getElementById('content');
  if (!content) return;

  if (state.role === 'student') content.innerHTML = studentView();
  if (state.role === 'admin') content.innerHTML = adminView();
  if (state.role === 'employer') content.innerHTML = employerView();
}

function switchSection(section) {
  state.section = section;
  renderContent();
}

// LOGIN
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('loginForm');

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      const role = document.getElementById('roleSelect').value;
      if (!role) {
        alert('Please select a role');
        return;
      }

      state.role = role;
      renderNav();
      renderContent();
      showPage('dashboard');
    });
  }

  showPage('landing');
});