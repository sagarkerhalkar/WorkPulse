import type { Employee, NotificationLog, Priority, Proof, Status, Task, TaskUpdate } from "./types";

// Deterministic pseudo-random generator so demo data is stable across reloads.
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const DAY = 86_400_000;

export const demoEmployees: Employee[] = [
  { id: "e1", name: "Aarav Mehta", email: "ceo@example.com", username: "ceo", active: true, role: "admin", title: "Chief Executive Officer", department: "Leadership", manager_id: null, whatsapp: "+910000000001", telegram_chat_id: null, city: "Bhopal", joined_at: "2021-04-01" },
  { id: "e2", name: "Riya Kapoor", email: "director@example.com", username: "director", active: true, role: "admin", title: "Director, Operations", department: "Leadership", manager_id: "e1", whatsapp: "+910000000002", telegram_chat_id: null, city: "Bhopal", joined_at: "2021-06-15" },
  { id: "e3", name: "Kabir Sharma", email: "marketing.head@example.com", username: "marketing.head", active: true, role: "manager", title: "Head of Marketing", department: "Marketing", manager_id: "e1", whatsapp: "+910000000003", telegram_chat_id: null, city: "Mumbai", joined_at: "2022-01-10" },
  { id: "e4", name: "Neha Verma", email: "it.head@example.com", username: "it.head", active: true, role: "manager", title: "IT Manager", department: "IT & Studio", manager_id: "e2", whatsapp: "+910000000004", telegram_chat_id: null, city: "Bhopal", joined_at: "2022-03-21" },
  { id: "e5", name: "Ishaan Gupta", email: "academics.head@example.com", username: "academics.head", active: true, role: "manager", title: "Head of Academics", department: "Academics", manager_id: "e1", whatsapp: "+910000000005", telegram_chat_id: null, city: "Delhi", joined_at: "2021-09-01" },
  { id: "e6", name: "Ananya Rao", email: "ananya@example.com", username: "ananya", active: true, role: "employee", title: "Content Strategist", department: "Marketing", manager_id: "e3", whatsapp: "+910000000006", telegram_chat_id: null, city: "Mumbai", joined_at: "2023-02-01" },
  { id: "e7", name: "Dev Malhotra", email: "dev@example.com", username: "dev", active: true, role: "employee", title: "Performance Marketer", department: "Marketing", manager_id: "e3", whatsapp: "+910000000007", telegram_chat_id: null, city: "Bengaluru", joined_at: "2023-07-12" },
  { id: "e8", name: "Sara Khan", email: "sara@example.com", username: "sara", active: true, role: "employee", title: "Social Media Lead", department: "Marketing", manager_id: "e3", whatsapp: "+910000000008", telegram_chat_id: null, city: "Dubai", joined_at: "2024-01-08" },
  { id: "e9", name: "Rohan Joshi", email: "rohan@example.com", username: "rohan", active: true, role: "employee", title: "Systems Engineer", department: "IT & Studio", manager_id: "e4", whatsapp: "+910000000009", telegram_chat_id: null, city: "Bhopal", joined_at: "2023-05-02" },
  { id: "e10", name: "Meera Iyer", email: "meera@example.com", username: "meera", active: true, role: "employee", title: "Studio Lead", department: "IT & Studio", manager_id: "e4", whatsapp: "+910000000010", telegram_chat_id: null, city: "Bhopal", joined_at: "2022-11-15" },
  { id: "e11", name: "Arjun Nair", email: "arjun@example.com", username: "arjun", active: true, role: "employee", title: "Video Editor", department: "IT & Studio", manager_id: "e4", whatsapp: "+910000000011", telegram_chat_id: null, city: "Pune", joined_at: "2024-04-01" },
  { id: "e12", name: "Tara Singh", email: "tara@example.com", username: "tara", active: true, role: "employee", title: "Faculty, Science", department: "Academics", manager_id: "e5", whatsapp: "+910000000012", telegram_chat_id: null, city: "Delhi", joined_at: "2022-08-19" },
  { id: "e13", name: "Vikram Bose", email: "vikram@example.com", username: "vikram", active: true, role: "employee", title: "Faculty, Mathematics", department: "Academics", manager_id: "e5", whatsapp: "+910000000013", telegram_chat_id: null, city: "Kolkata", joined_at: "2023-03-03" },
  { id: "e14", name: "Priya Desai", email: "priya@example.com", username: "priya", active: true, role: "manager", title: "Head of People", department: "HR", manager_id: "e2", whatsapp: "+910000000014", telegram_chat_id: null, city: "Bhopal", joined_at: "2022-05-09" },
  { id: "e15", name: "Liam Carter", email: "liam@example.com", username: "liam", active: true, role: "employee", title: "Partnerships, International", department: "Leadership", manager_id: "e2", whatsapp: null, telegram_chat_id: null, city: "London", joined_at: "2025-01-20" },
];

const TASK_TITLES: Record<string, string[]> = {
  Marketing: ["Board exam campaign creatives", "YouTube thumbnail A/B test", "Push notification calendar (week)", "Instagram reel series: toppers", "Meta ads budget re-allocation", "Director LinkedIn post", "Landing page copy refresh", "Influencer outreach list"],
  "IT & Studio": ["Studio camera calibration", "LMS server patching", "Backup verification report", "Lecture recording: Physics ch. 4", "Laptop inventory audit", "Network uptime report", "Edit live-class highlights", "Firewall rule review"],
  Academics: ["Class 10 sample paper review", "Doubt-session schedule", "Chapter test: Algebra", "NCERT alignment check", "Revision notes PDF", "Mock test analysis"],
  HR: ["Onboarding kit for new joiners", "Quarterly appraisal forms", "Hiring plan: video editors", "Team offsite proposal"],
  Leadership: ["Investor update deck", "Partnership MoU draft", "Quarterly OKR review", "International expansion memo"],
};

function build() {
  const r = rng(42);
  const now = Date.now();
  const tasks: Task[] = [];
  const updates: TaskUpdate[] = [];
  const proofs: Proof[] = [];
  const notifications: NotificationLog[] = [];
  const priorities: Priority[] = ["low", "medium", "medium", "high", "high", "critical"];
  const doers = demoEmployees.filter((e) => e.role !== "admin" || e.id === "e15");
  let n = 0;

  for (let i = 0; i < 140; i++) {
    const doer = doers[Math.floor(r() * doers.length)];
    const assigner = demoEmployees.find((e) => e.id === doer.manager_id) ?? demoEmployees[0];
    const titles = TASK_TITLES[doer.department] ?? TASK_TITLES.Leadership;
    // a fifth of tasks are fresh (this week), the rest spread over ~6 months
    const createdAgo = i % 5 === 0 ? Math.floor(r() * 6) : Math.floor(r() * 180);
    const created = now - createdAgo * DAY - Math.floor(r() * DAY);
    const deadline = created + (2 + Math.floor(r() * 10)) * DAY;
    let status: Status;
    const roll = r();
    const daysLate = (now - deadline) / DAY;
    if (deadline < now && daysLate > 12) status = "completed"; // old work has been closed
    else if (deadline < now) status = roll < 0.55 ? "completed" : roll < 0.7 ? "rework" : roll < 0.9 ? "in_progress" : "not_started";
    else status = roll < 0.3 ? "completed" : roll < 0.7 ? "in_progress" : "not_started";
    const id = `t${++n}`;
    const started = status === "not_started" ? null : created + Math.floor(r() * DAY);
    const lateness = r() < 0.22 ? (1 + Math.floor(r() * 3)) * DAY : -Math.floor(r() * 2 * DAY);
    const completed = status === "completed" ? Math.min(now, deadline + lateness) : null;
    const rating = status === "completed" && r() > 0.15 ? 3 + Math.floor(r() * 3) : null;
    tasks.push({
      id,
      title: titles[Math.floor(r() * titles.length)],
      description: "Deliver as discussed in the weekly review. Attach the final link or files as proof when done.",
      priority: priorities[Math.floor(r() * priorities.length)],
      status,
      assigned_by: assigner.id,
      assigned_to: doer.id,
      department: doer.department,
      deadline: new Date(deadline).toISOString(),
      created_at: new Date(created).toISOString(),
      started_at: started ? new Date(started).toISOString() : null,
      completed_at: completed ? new Date(completed).toISOString() : null,
      rating,
      review_comment: rating ? (rating >= 5 ? "Excellent work, exactly what we needed." : rating === 4 ? "Good job. Minor polish next time." : "Okay, but needs more attention to detail.") : null,
    });
    updates.push({ id: `u${id}a`, task_id: id, from_status: null, to_status: "not_started", by: assigner.id, at: new Date(created).toISOString(), note: "Task assigned" });
    if (started) updates.push({ id: `u${id}b`, task_id: id, from_status: "not_started", to_status: "in_progress", by: doer.id, at: new Date(started).toISOString(), note: null });
    if (status === "rework") updates.push({ id: `u${id}r`, task_id: id, from_status: "completed", to_status: "rework", by: assigner.id, at: new Date(Math.min(now, deadline)).toISOString(), note: "Please revise and resubmit" });
    if (completed) {
      updates.push({ id: `u${id}c`, task_id: id, from_status: "in_progress", to_status: "completed", by: doer.id, at: new Date(completed).toISOString(), note: "Submitted with proof" });
      proofs.push({ id: `p${id}`, task_id: id, kind: r() < 0.6 ? "link" : r() < 0.5 ? "photo" : "video", url: "https://drive.google.com/", label: "Final deliverable", by: doer.id, at: new Date(completed).toISOString() });
    }
  }

  const kinds = ["task_assigned", "daily_summary", "overdue_alert", "weekly_report"];
  const chans = ["email", "whatsapp", "telegram"] as const;
  for (let i = 0; i < 40; i++) {
    const e = demoEmployees[Math.floor(r() * demoEmployees.length)];
    const kind = kinds[Math.floor(r() * kinds.length)];
    notifications.push({
      id: `n${i}`,
      employee_id: e.id,
      channel: chans[Math.floor(r() * 3)],
      kind,
      subject: kind.replace("_", " "),
      status: r() < 0.92 ? "sent" : "failed",
      detail: null,
      at: new Date(now - Math.floor(r() * 7 * DAY)).toISOString(),
    });
  }
  notifications.sort((a, b) => b.at.localeCompare(a.at));
  return { tasks, updates, proofs, notifications };
}

export const demoSeed = build;
