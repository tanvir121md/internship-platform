const express = require("express");
const cors = require("cors");
const fs = require("fs");

const app = express();
const PORT = 3000;
const DB_FILE = "./database.json";

app.use(cors());
app.use(express.json());

function readDB() {
  const data = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));

  data.users = data.users || [];
  data.studentProfiles = data.studentProfiles || [];
  data.jobs = data.jobs || [];
  data.applications = data.applications || [];
  data.notifications = data.notifications || [];

  return data;
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

function today() {
  return new Date().toISOString().split("T")[0];
}

function addNotification(db, email, role, message) {
  if (!email) return;

  db.notifications.push({
    id: Date.now() + Math.floor(Math.random() * 10000),
    email,
    role,
    message,
    date: today(),
    read: false
  });
}

function isDuplicateJob(db, title, company) {
  return db.jobs.some(
    job =>
      job.title.toLowerCase() === title.toLowerCase() &&
      job.company.toLowerCase() === company.toLowerCase()
  );
}

/* =========================
   REGISTER
========================= */
app.post("/api/register", (req, res) => {
  const db = readDB();
  const { fullName, email, password, role } = req.body;

  if (!fullName || !email || !password || !role) {
    return res.status(400).json({ message: "All fields are required" });
  }

  if (db.users.find(user => user.email === email)) {
    return res.status(400).json({ message: "Email already registered" });
  }

  const user = {
    id: Date.now(),
    fullName,
    email,
    password,
    role
  };

  db.users.push(user);
  addNotification(db, email, role, `Welcome ${fullName}. Your account has been created.`);

  writeDB(db);

  res.json({ message: "Registration successful", user });
});

/* =========================
   LOGIN
========================= */
app.post("/api/login", (req, res) => {
  const db = readDB();
  const { email, password } = req.body;

  const user = db.users.find(
    user => user.email === email && user.password === password
  );

  if (!user) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  res.json({ message: "Login successful", user });
});

/* =========================
   NOTIFICATIONS
========================= */
app.get("/api/notifications/:email", (req, res) => {
  const db = readDB();

  const notifications = db.notifications.filter(
    notification => notification.email === req.params.email
  );

  res.json(notifications);
});

/* =========================
   STUDENT PROFILE
========================= */
app.post("/api/student-profile", (req, res) => {
  const db = readDB();

  const {
    studentEmail,
    course,
    campus,
    skills,
    gpa,
    availability,
    portfolioLink,
    resumeLink,
    profilePicture
  } = req.body;

  if (!studentEmail) {
    return res.status(400).json({ message: "Student email is required" });
  }

  let profile = db.studentProfiles.find(
    profile => profile.studentEmail === studentEmail
  );

  if (profile) {
    profile.course = course;
    profile.campus = campus;
    profile.skills = skills;
    profile.gpa = gpa;
    profile.availability = availability;
    profile.portfolioLink = portfolioLink;
    profile.resumeLink = resumeLink;
    profile.profilePicture = profilePicture;
    profile.updatedDate = today();
  } else {
    profile = {
      id: Date.now(),
      studentEmail,
      course,
      campus,
      skills,
      gpa,
      availability,
      portfolioLink,
      resumeLink,
      profilePicture,
      updatedDate: today()
    };

    db.studentProfiles.push(profile);
  }

  addNotification(db, studentEmail, "student", "Your academic profile has been saved.");

  writeDB(db);

  res.json({ message: "Academic profile saved successfully", profile });
});

app.get("/api/student-profile/:email", (req, res) => {
  const db = readDB();

  const profile = db.studentProfiles.find(
    profile => profile.studentEmail === req.params.email
  );

  res.json(profile || null);
});

/* =========================
   JOBS
========================= */
app.get("/api/jobs", (req, res) => {
  const db = readDB();

  const approvedJobs = db.jobs.filter(job => job.status === "Approved");

  res.json(approvedJobs);
});

app.get("/api/admin/jobs", (req, res) => {
  const db = readDB();

  res.json(db.jobs);
});

app.post("/api/jobs", (req, res) => {
  const db = readDB();

  const {
    title,
    company,
    location,
    skills,
    salary,
    deadline,
    jobType,
    description,
    employerEmail
  } = req.body;

  if (!title || !company || !location || !skills || !employerEmail) {
    return res.status(400).json({ message: "Required fields missing" });
  }

  const job = {
    id: Date.now(),
    title,
    company,
    location,
    skills,
    salary: salary || "Not specified",
    deadline: deadline || "Not specified",
    jobType: jobType || "Not specified",
    description: description || "No description provided",
    employerEmail,
    status: "Pending",
    source: "Employer",
    declineCount: 0,
    postedDate: today()
  };

  db.jobs.push(job);

  db.users
    .filter(user => user.role === "admin")
    .forEach(admin => {
      addNotification(db, admin.email, "admin", `New internship submitted: ${title}`);
    });

  addNotification(db, employerEmail, "employer", `Your job "${title}" has been submitted for review.`);

  writeDB(db);

  res.json({ message: "Job submitted successfully", job });
});

app.patch("/api/jobs/:id/approve", (req, res) => {
  const db = readDB();

  const job = db.jobs.find(job => job.id == req.params.id);

  if (!job) {
    return res.status(404).json({ message: "Job not found" });
  }

  job.status = "Approved";

  addNotification(db, job.employerEmail, "employer", `Your job "${job.title}" has been approved.`);

  db.users
    .filter(user => user.role === "student")
    .forEach(student => {
      addNotification(db, student.email, "student", `New approved internship available: ${job.title}`);
    });

  writeDB(db);

  res.json({ message: "Job approved successfully" });
});

app.patch("/api/jobs/:id/reject", (req, res) => {
  const db = readDB();

  const job = db.jobs.find(job => job.id == req.params.id);

  if (!job) {
    return res.status(404).json({ message: "Job not found" });
  }

  job.status = "Rejected";
  job.declineCount = (job.declineCount || 0) + 1;

  if (job.declineCount >= 2) {
    addNotification(db, job.employerEmail, "employer", `Your job "${job.title}" was declined twice. You can only delete it now.`);
  } else {
    addNotification(db, job.employerEmail, "employer", `Your job "${job.title}" was declined. You may submit it again once.`);
  }

  writeDB(db);

  res.json({ message: "Job rejected successfully" });
});

app.patch("/api/jobs/:id/resubmit", (req, res) => {
  const db = readDB();

  const job = db.jobs.find(job => job.id == req.params.id);

  if (!job) {
    return res.status(404).json({ message: "Job not found" });
  }

  if (job.status !== "Rejected") {
    return res.status(400).json({ message: "Only declined jobs can be submitted again" });
  }

  if ((job.declineCount || 0) >= 2) {
    return res.status(400).json({ message: "This job was declined twice and cannot be submitted again" });
  }

  job.status = "Pending";

  db.users
    .filter(user => user.role === "admin")
    .forEach(admin => {
      addNotification(db, admin.email, "admin", `Declined job resubmitted: ${job.title}`);
    });

  writeDB(db);

  res.json({ message: "Job submitted again for review" });
});

app.delete("/api/jobs/:id", (req, res) => {
  const db = readDB();

  db.jobs = db.jobs.filter(job => job.id != req.params.id);
  db.applications = db.applications.filter(app => app.jobId != req.params.id);

  writeDB(db);

  res.json({ message: "Job deleted successfully" });
});

/* =========================
   APPLICATIONS
========================= */
app.post("/api/applications", (req, res) => {
  const db = readDB();

  const { studentName, studentEmail, jobId } = req.body;

  const job = db.jobs.find(job => job.id == jobId);

  if (!job) {
    return res.status(404).json({ message: "Job not found" });
  }

  if (job.status !== "Approved") {
    return res.status(400).json({ message: "You can only apply for approved jobs" });
  }

  const profile = db.studentProfiles.find(
    profile => profile.studentEmail === studentEmail
  );

  if (!profile) {
    return res.status(400).json({ message: "Please create your academic profile before applying" });
  }

  const alreadyApplied = db.applications.find(
    app => app.studentEmail === studentEmail && app.jobId == jobId
  );

  if (alreadyApplied) {
    return res.status(400).json({ message: "You already applied for this job" });
  }

  const application = {
    id: Date.now(),
    studentName,
    studentEmail,
    jobId,
    jobTitle: job.title,
    company: job.company,
    employerEmail: job.employerEmail,
    status: "Applied",
    appliedDate: today()
  };

  db.applications.push(application);

  addNotification(db, studentEmail, "student", `You applied for "${job.title}".`);
  addNotification(db, job.employerEmail, "employer", `New candidate applied for "${job.title}".`);

  writeDB(db);

  res.json({ message: "Application submitted successfully", application });
});

app.get("/api/applications/student/:email", (req, res) => {
  const db = readDB();

  const apps = db.applications.filter(
    app => app.studentEmail === req.params.email
  );

  res.json(apps);
});

app.get("/api/applications/employer/:email", (req, res) => {
  const db = readDB();

  const apps = db.applications
    .filter(app => app.employerEmail === req.params.email)
    .map(app => {
      const profile = db.studentProfiles.find(
        profile => profile.studentEmail === app.studentEmail
      );

      return {
        ...app,
        studentProfile: profile || null
      };
    });

  res.json(apps);
});

app.get("/api/applications", (req, res) => {
  const db = readDB();

  res.json(db.applications);
});

/* =========================
   MULTI-SOURCE JOB AGGREGATION
   Safe approach:
   1 real public API + 2 simulated sources
========================= */
const simulatedFeeds = [
  {
    source: "LinkedIn-style Feed",
    jobs: [
      {
        title: "Frontend Developer Intern",
        company: "TechNova",
        location: "Sydney",
        skills: "HTML, CSS, JavaScript, React",
        salary: "$700/week",
        deadline: "2026-07-15",
        jobType: "Hybrid",
        description: "Imported from LinkedIn-style Feed for Career Services review."
      },
      {
        title: "Cyber Security Intern",
        company: "SecureNet",
        location: "Canberra",
        skills: "Networking, Linux, Security",
        salary: "$850/week",
        deadline: "2026-07-18",
        jobType: "Onsite",
        description: "Imported from LinkedIn-style Feed for Career Services review."
      }
    ]
  },
  {
    source: "Company Career Feed",
    jobs: [
      {
        title: "Cloud Computing Intern",
        company: "CloudPeak",
        location: "Melbourne",
        skills: "AWS, Linux, Docker",
        salary: "$800/week",
        deadline: "2026-07-22",
        jobType: "Remote",
        description: "Imported from company career page feed for Career Services review."
      },
      {
        title: "IT Support Intern",
        company: "HelpDeskPro",
        location: "Brisbane",
        skills: "Windows, Troubleshooting",
        salary: "$650/week",
        deadline: "2026-07-20",
        jobType: "Onsite",
        description: "Imported from company career page feed for Career Services review."
      }
    ]
  }
];

async function importArbeitnowJobs(db) {
  try {
    const response = await fetch("https://www.arbeitnow.com/api/job-board-api");
    const data = await response.json();

    const apiJobs = (data.data || []).slice(0, 5);
    let imported = 0;

    apiJobs.forEach(apiJob => {
      const title = apiJob.title || "Imported Internship";
      const company = apiJob.company_name || "External Company";

      if (!isDuplicateJob(db, title, company)) {
        db.jobs.push({
          id: Date.now() + Math.floor(Math.random() * 10000),
          title,
          company,
          location: apiJob.location || "Remote",
          skills: "Imported from API",
          salary: "Not specified",
          deadline: "Open",
          jobType: "Remote",
          description: "Imported from Arbeitnow Public Job API. Career Services must review before publishing.",
          employerEmail: "external-api@system.local",
          status: "Pending",
          source: "Arbeitnow API",
          declineCount: 0,
          postedDate: today()
        });

        imported++;
      }
    });

    return imported;
  } catch (error) {
    console.log("Arbeitnow import failed:", error.message);
    return 0;
  }
}

function importSimulatedJobs(db) {
  let imported = 0;

  simulatedFeeds.forEach(feed => {
    feed.jobs.forEach(job => {
      if (!isDuplicateJob(db, job.title, job.company)) {
        db.jobs.push({
          id: Date.now() + Math.floor(Math.random() * 10000),
          ...job,
          employerEmail: "external-feed@system.local",
          status: "Pending",
          source: feed.source,
          declineCount: 0,
          postedDate: today()
        });

        imported++;
      }
    });
  });

  return imported;
}

async function importExternalJobs() {
  const db = readDB();

  let importedCount = 0;

  importedCount += await importArbeitnowJobs(db);
  importedCount += importSimulatedJobs(db);

  if (importedCount > 0) {
    db.users
      .filter(user => user.role === "admin")
      .forEach(admin => {
        addNotification(db, admin.email, "admin", `${importedCount} jobs imported from multiple sources.`);
      });
  }

  writeDB(db);

  return importedCount;
}

app.post("/api/import-jobs", async (req, res) => {
  const count = await importExternalJobs();

  res.json({
    message: `${count} new jobs imported from multiple sources.`,
    importedCount: count
  });
});

setInterval(async () => {
  const count = await importExternalJobs();
  console.log(`[Auto Import] ${count} jobs imported`);
}, 12 * 60 * 60 * 1000);

/* =========================
   TEST
========================= */
app.get("/", (req, res) => {
  res.send("Backend server is running");
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});