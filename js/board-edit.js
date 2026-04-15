// ============================================
// board-edit.js — Edit Modal, Subtasks, Time Tracking, Duplicate
// ============================================

KanbanBoard.prototype.openEditModal = function (taskId) {
  this.editingTaskId = taskId;
  const task = this.tasks.find((t) => t.id === taskId);
  if (!task) return;

  document.getElementById("editTaskTitle").value = task.title;
  document.getElementById("editTaskDesc").value = task.desc || "";
  document.getElementById("editTaskPriority").value = task.priority;
  document.getElementById("editTaskPoints").value = task.points;
  document.getElementById("editTaskDueDate").value = task.dueDate || "";
  document.getElementById("editTaskEstimated").value = task.estimatedHours || "";
  document.getElementById("editTaskTags").value = (task.tags || []).join(", ");

  const select = document.getElementById("editTaskAssignee");
  select.innerHTML = '<option value="">Select a user...</option>';
  this.users.forEach((u) => {
    const opt = document.createElement("option");
    opt.value = u.id;
    opt.textContent = u.name;
    if (u.id === task.assigneeId) opt.selected = true;
    select.appendChild(opt);
  });

  this.renderActivityLog(task);
  this.renderSubtasks(task);
  document.getElementById("trackingEstimated").textContent = task.estimatedHours ? `${task.estimatedHours}h` : "-";
  document.getElementById("editTaskModal").classList.add("active");
};

KanbanBoard.prototype.handleEditTask = function (e) {
  e.preventDefault();
  const task = this.tasks.find((t) => t.id === this.editingTaskId);
  if (!task) return;

  const old = JSON.parse(JSON.stringify(task));
  task.title = document.getElementById("editTaskTitle").value;
  task.desc = document.getElementById("editTaskDesc").value;
  task.priority = document.getElementById("editTaskPriority").value;
  task.points = parseInt(document.getElementById("editTaskPoints").value) || 10;
  task.dueDate = document.getElementById("editTaskDueDate").value;
  task.estimatedHours = parseFloat(document.getElementById("editTaskEstimated").value) || null;
  task.assigneeId = document.getElementById("editTaskAssignee").value || null;
  task.tags = document.getElementById("editTaskTags").value.split(",").map((t) => t.trim()).filter(Boolean);

  if (!task.activityLog) task.activityLog = [];
  task.activityLog.push({ type: "edited", timestamp: new Date().toISOString(), changes: this.detectChanges(old, task) });

  this.save();
  this.render();
  document.getElementById("editTaskModal").classList.remove("active");
  this.showToast(`✏️ Task "${task.title}" updated!`, "success");
};

KanbanBoard.prototype.detectChanges = function (old, cur) {
  const c = [];
  if (old.title !== cur.title) c.push(`Title: "${old.title}" → "${cur.title}"`);
  if (old.priority !== cur.priority) c.push(`Priority: ${old.priority} → ${cur.priority}`);
  if (old.points !== cur.points) c.push(`Points: ${old.points} → ${cur.points}`);
  if (old.assigneeId !== cur.assigneeId) {
    const a = this.users.find((u) => u.id === old.assigneeId);
    const b = this.users.find((u) => u.id === cur.assigneeId);
    c.push(`Assigned: ${a?.name || "Unassigned"} → ${b?.name || "Unassigned"}`);
  }
  return c;
};

KanbanBoard.prototype.renderActivityLog = function (task) {
  const log = document.getElementById("taskActivityLog");
  log.innerHTML = "";
  const items = task.activityLog || [];
  if (!items.length) { log.innerHTML = '<div style="color:var(--text-muted);font-size:0.8rem">No activity yet</div>'; return; }

  [...items].reverse().forEach((a) => {
    const el = document.createElement("div");
    el.className = "activity-item";
    const d = new Date(a.timestamp);
    let text = "";
    if (a.type === "created") text = "✨ Task created";
    else if (a.type === "edited") text = "✏️ " + (a.changes || []).join(" • ");
    else if (a.type === "status_changed") text = `📤 Moved to ${a.newStatus}`;
    else if (a.type === "logged_time") text = `⏱️ Logged ${a.hours}h`;
    el.innerHTML = `<div>${text}</div><div class="activity-time">${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>`;
    log.appendChild(el);
  });
};

KanbanBoard.prototype.renderSubtasks = function (task) {
  const container = document.getElementById("taskSubtasks");
  container.innerHTML = "";
  if (!task.subtasks) task.subtasks = [];

  task.subtasks.forEach((sub, i) => {
    const el = document.createElement("div");
    el.className = `subtask-item ${sub.completed ? "completed" : ""}`;
    el.innerHTML = `
      <input type="checkbox" ${sub.completed ? "checked" : ""}>
      <span>${sub.text}</span>
      <button class="subtask-delete">✕</button>
    `;
    el.querySelector("input").addEventListener("change", () => this.toggleSubtask(task.id, i));
    el.querySelector(".subtask-delete").addEventListener("click", (e) => { e.preventDefault(); this.deleteSubtask(task.id, i); });
    container.appendChild(el);
  });
};

KanbanBoard.prototype.addSubtask = function () {
  const task = this.tasks.find((t) => t.id === this.editingTaskId);
  if (!task) return;
  const input = document.getElementById("newSubtaskInput");
  const text = input.value.trim();
  if (!text) { this.showToast("Enter a subtask", "error"); return; }
  if (!task.subtasks) task.subtasks = [];
  task.subtasks.push({ text, completed: false });
  input.value = "";
  this.renderSubtasks(task);
  this.save();
  this.showToast("Subtask added", "success");
};

KanbanBoard.prototype.toggleSubtask = function (taskId, index) {
  const task = this.tasks.find((t) => t.id === taskId);
  if (!task?.subtasks) return;
  task.subtasks[index].completed = !task.subtasks[index].completed;
  this.save();
  this.renderSubtasks(task);
};

KanbanBoard.prototype.deleteSubtask = function (taskId, index) {
  const task = this.tasks.find((t) => t.id === taskId);
  if (!task) return;
  task.subtasks.splice(index, 1);
  this.save();
  this.renderSubtasks(task);
};

KanbanBoard.prototype.logTime = function () {
  const task = this.tasks.find((t) => t.id === this.editingTaskId);
  if (!task) return;
  const input = document.getElementById("timeSpent");
  const hours = parseFloat(input.value);
  if (!hours || hours <= 0) { this.showToast("Enter valid hours", "error"); return; }

  if (!task.timeLog) task.timeLog = [];
  task.timeLog.push({ hours, date: new Date().toISOString() });
  if (!task.activityLog) task.activityLog = [];
  task.activityLog.push({ type: "logged_time", timestamp: new Date().toISOString(), hours });

  input.value = "";
  this.save();
  this.showToast(`⏱️ Logged ${hours}h`, "success");
};

KanbanBoard.prototype.duplicateTask = function () {
  const task = this.tasks.find((t) => t.id === this.editingTaskId);
  if (!task) return;
  this.tasks.push({
    id: Date.now().toString(),
    title: `${task.title} (Copy)`, desc: task.desc, priority: task.priority,
    assigneeId: task.assigneeId, points: task.points, status: "todo",
    dueDate: task.dueDate, estimatedHours: task.estimatedHours,
    tags: [...(task.tags || [])], subtasks: [],
    createdAt: new Date().toISOString(),
    activityLog: [{ type: "created", timestamp: new Date().toISOString() }],
    timeLog: [],
  });
  this.save();
  this.render();
  document.getElementById("editTaskModal").classList.remove("active");
  this.showToast("✨ Task duplicated!", "success");
};
