const CATEGORIES = ["Scholarship", "Internship", "Competition", "Hackathon", "Online course"];
const STATUSES = ["Saved", "Preparing", "Applied", "Selected", "Rejected"];
const ELIGIBLE = ["Not sure", "Eligible", "Not eligible"];
const $ = id => document.getElementById(id);
const form = $("form");

// ---------- Data ----------
const dateText = d => d.toLocaleDateString("en-CA"); // YYYY-MM-DD
const inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return dateText(d); };
const sample = (name, category, days) => ({ id: Date.now() + days, name, category, deadline: inDays(days),
  status: "Saved", eligible: "Not sure", link: "", notes: "Sample entry, edit or delete me",
  checklist: [{ text: "Update resume", done: false }] });
let items = JSON.parse(localStorage.getItem("opportune")) ||
  [sample("Sample Hackathon", "Hackathon", 4), sample("Sample Scholarship", "Scholarship", 20)];
function save() { localStorage.setItem("opportune", JSON.stringify(items)); render(); }

// ---------- Helpers ----------
const safe = text => String(text).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const daysLeft = item => Math.round((new Date(item.deadline) - new Date(inDays(0))) / 86400000);
const open = item => item.status === "Saved" || item.status === "Preparing";
const when = n => n < 0 ? "Deadline passed" : n === 0 ? "Due today" : n === 1 ? "1 day left" : n + " days left";

function card(item) {
  const n = daysLeft(item);
  const done = item.checklist.filter(t => t.done).length;
  return `<article class="item ${open(item) && n <= 7 ? "urgent" : ""}">
    <h4>${safe(item.name)}</h4>
    <p>${item.category}, ${item.status}, ${item.eligible}</p>
    <p><strong>${when(n)}</strong> (${item.deadline})</p>
    ${item.checklist.length ? `<progress value="${done}" max="${item.checklist.length}"></progress>` : ""}
    ${item.checklist.map((t, i) => `<label><input type="checkbox" data-id="${item.id}" data-task="${i}" ${t.done ? "checked" : ""}> ${safe(t.text)}</label>`).join("")}
    <p>${safe(item.notes)}</p>
    ${item.link.startsWith("http") ? `<p><a href="${safe(item.link)}" target="_blank" rel="noopener">Open official page</a></p>` : ""}
    <button data-edit="${item.id}">Edit</button> <button data-delete="${item.id}">Delete</button>
  </article>`;
}

// ---------- Screens ----------
function render() {
  const sorted = [...items].sort((a, b) => a.deadline.localeCompare(b.deadline));
  const upcoming = sorted.filter(i => open(i) && daysLeft(i) >= 0);
  const next = upcoming[0];
  $("next").innerHTML = `<div class="next">${next
    ? `Next deadline: ${safe(next.name)}<b>${when(daysLeft(next))}</b>`
    : "No upcoming deadlines. Add an opportunity to start."}</div>`;
  const stats = { Saved: items.length, Upcoming: upcoming.length,
    Completed: items.filter(i => !open(i)).length, Pending: items.filter(open).length };
  $("stats").innerHTML = Object.entries(stats).map(([k, v]) => `<div class="stat"><b>${v}</b>${k}</div>`).join("");
  $("soon").innerHTML = upcoming.slice(0, 3).map(card).join("");

  const q = $("search").value.toLowerCase(), due = $("fDue").value;
  const shown = sorted.filter(i =>
    (i.name + " " + i.notes).toLowerCase().includes(q) &&
    (!$("fCategory").value || i.category === $("fCategory").value) &&
    (!$("fStatus").value || i.status === $("fStatus").value) &&
    (!$("fEligible").value || i.eligible === $("fEligible").value) &&
    (!due || (due === "past" ? daysLeft(i) < 0 : daysLeft(i) >= 0 && daysLeft(i) <= Number(due))));
  $("list").innerHTML = shown.map(card).join("") || "<p>Nothing matches. Change a filter or add an opportunity.</p>";
  drawCalendar();
}

let month = new Date(); month.setDate(1);
function drawCalendar() {
  const y = month.getFullYear(), m = month.getMonth();
  $("month").textContent = month.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  let html = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => `<strong>${d}</strong>`).join("");
  html += "<div></div>".repeat(month.getDay());
  for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
    const date = dateText(new Date(y, m, d));
    html += `<div class="day">${d}${items.filter(i => i.deadline === date)
      .map(i => `<span data-edit="${i.id}">${safe(i.name)}</span>`).join("")}</div>`;
  }
  $("days").innerHTML = html;
}

// ---------- Add, edit, delete ----------
const options = list => list.map(x => `<option>${x}</option>`).join("");
form.category.innerHTML = options(CATEGORIES);
form.status.innerHTML = options(STATUSES);
form.eligible.innerHTML = options(ELIGIBLE);
[["fCategory", "All categories", CATEGORIES], ["fStatus", "All statuses", STATUSES], ["fEligible", "Any eligibility", ELIGIBLE]]
  .forEach(([id, all, list]) => $(id).innerHTML = `<option value="">${all}</option>` + options(list));

let editing = null;
function showForm(item) {
  editing = item;
  form.reset();
  $("formTitle").textContent = item ? "Edit opportunity" : "Add opportunity";
  if (item) {
    for (const key of ["name", "category", "deadline", "status", "eligible", "link", "notes"]) form.elements[key].value = item[key];
    form.checklist.value = item.checklist.map(t => t.text).join("\n");
  }
  $("dialog").showModal();
}
form.addEventListener("submit", () => {
  const data = Object.fromEntries(new FormData(form));
  data.checklist = data.checklist.split("\n").map(t => t.trim()).filter(Boolean)
    .map(text => ({ text, done: !!editing?.checklist.find(t => t.text === text)?.done }));
  if (editing) Object.assign(editing, data);
  else items.push({ id: Date.now(), ...data });
  save();
});
$("add").onclick = () => showForm(null);
$("cancel").onclick = () => $("dialog").close();

document.addEventListener("click", e => {
  const { edit, delete: del, page } = e.target.dataset;
  if (edit) showForm(items.find(i => i.id == edit));
  if (del && confirm("Delete this opportunity?")) { items = items.filter(i => i.id != del); save(); }
  if (page) showPage(page);
});
document.addEventListener("change", e => {
  const { id, task } = e.target.dataset;
  if (task !== undefined) { items.find(i => i.id == id).checklist[task].done = e.target.checked; save(); }
});

// ---------- Navigation and extras ----------
function showPage(name) {
  document.querySelectorAll(".page").forEach(p => p.hidden = p.id !== name);
  document.querySelectorAll("[data-page]").forEach(b => b.classList.toggle("active", b.dataset.page === name));
}
["search", "fCategory", "fStatus", "fEligible", "fDue"].forEach(id => $(id).addEventListener("input", render));
$("prev").onclick = () => { month.setMonth(month.getMonth() - 1); drawCalendar(); };
$("nextMonth").onclick = () => { month.setMonth(month.getMonth() + 1); drawCalendar(); };
document.documentElement.dataset.theme = localStorage.getItem("theme") || "light";
$("theme").onclick = () => {
  const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = t;
  localStorage.setItem("theme", t);
};
$("export").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(items)], { type: "application/json" }));
  a.download = "opportune-backup.json";
  a.click();
};
$("import").onchange = async e => {
  try {
    const data = JSON.parse(await e.target.files[0].text());
    if (!Array.isArray(data)) throw new Error();
    if (confirm("Replace your current list with this backup?")) { items = data; save(); }
  } catch { alert("That file isn't an Opportune backup."); }
};

showPage("dashboard");
render();