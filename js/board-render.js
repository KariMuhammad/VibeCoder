// ============================================
// board-render.js — Rendering (Sidebar, Board, Cards, Stats, Leaderboard)
// ============================================

KanbanBoard.prototype.render = function () {
  this.renderSidebar();
  this.renderBoard();
  this.renderStats();
};

KanbanBoard.prototype.renderSidebar = function () {
  const usersList = document.getElementById("usersList");
  usersList.innerHTML = "";

  this.users.forEach((user) => {
    const div = document.createElement("div");
    div.className = "user-badge";
    div.innerHTML = `
      <div class="user-avatar avatar-${user.color}">${user.name.charAt(0).toUpperCase()}</div>
      <div class="user-info">
        <div class="user-name">${user.name}</div>
        <div class="user-points">⭐ ${user.points} pts</div>
      </div>
    `;
    usersList.appendChild(div);
  });

  // Achievements
  const list = document.getElementById("achievementsList");
  list.innerHTML = "";
  const defs = {
    first_task: { icon: "👣", name: "First Steps" },
    task_master: { icon: "🎯", name: "Task Master" },
    speedster: { icon: "⚡", name: "Speedster" },
    legendary: { icon: "👑", name: "Legendary" },
    points_500: { icon: "💰", name: "500 Points" },
    points_1000: { icon: "💎", name: "1000 Points" },
  };

  Object.entries(defs).forEach(([id, a]) => {
    const badge = document.createElement("div");
    badge.className = "achievement-badge";
    badge.textContent = a.icon;
    badge.title = a.name;
    let unlocked = false;
    for (const uid in this.achievements) {
      if (this.achievements[uid].includes(id)) { unlocked = true; break; }
    }
    if (unlocked) badge.classList.add("unlocked");
    list.appendChild(badge);
  });
};

KanbanBoard.prototype.renderBoard = function () {
  ["todo", "progress", "review", "done"].forEach((status) => {
    const container = document.getElementById(`${status}-tasks`);
    const column = document.querySelector(`[data-status="${status}"]`);
    const tasks = this.tasks.filter((t) => t.status === status);

    column.querySelector(".task-count").textContent = tasks.length;
    container.innerHTML = "";
    tasks.forEach((task) => container.appendChild(this.createTaskCard(task)));
  });
};

KanbanBoard.prototype.createTaskCard = function (task) {
  const card = document.createElement("div");
  card.className = "task-card";
  card.draggable = true;
  card.dataset.id = task.id;
  card.dataset.priority = task.priority;

  const user = this.users.find((u) => u.id === task.assigneeId);
  const icons = { low: "🟢", medium: "🟡", high: "🔴" };

  // Due badge
  let dueBadge = "";
  if (task.dueDate) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const due = new Date(task.dueDate); due.setHours(0, 0, 0, 0);
    const days = Math.floor((due - today) / 864e5);
    const [cls, txt] = days < 0 ? ["overdue", "⚠️ Overdue"]
      : days <= 3 ? ["due-soon", `⏰ Due in ${days}d`]
      : ["on-time", "✓ On time"];
    dueBadge = `<div class="task-due-badge ${cls}">${txt}</div>`;
  }

  // Tags
  const tags = task.tags?.length
    ? `<div class="task-tags">${task.tags.map((t) => `<span class="task-tag">${t}</span>`).join("")}</div>`
    : "";

  card.innerHTML = `
    <div class="task-header">
      <div class="task-title">
        <span class="task-priority" title="${task.priority}">${icons[task.priority]}</span>
        ${task.title}
      </div>
      <div class="task-points">+${task.points}</div>
    </div>
    ${task.desc ? `<div class="task-desc">${task.desc}</div>` : ""}
    ${tags}${dueBadge}
    <div class="task-footer">
      <div class="task-assignee">
        ${user
          ? `<div class="task-avatar avatar-${user.color}">${user.name.charAt(0).toUpperCase()}</div>
             <span style="font-size:0.8rem;color:var(--text-muted)">${user.name}</span>`
          : '<span style="font-size:0.8rem;color:var(--text-muted)">Unassigned</span>'}
      </div>
      <div class="task-actions">
        <button class="task-btn edit-task" title="Edit">✏️</button>
        <button class="task-btn delete-task" title="Delete">🗑️</button>
      </div>
    </div>
  `;

  card.querySelector(".edit-task").addEventListener("click", (e) => {
    e.stopPropagation();
    this.openEditModal(task.id);
  });
  card.querySelector(".delete-task").addEventListener("click", (e) => {
    e.stopPropagation();
    if (confirm("Delete this task?")) this.deleteTask(task.id);
  });

  return card;
};

KanbanBoard.prototype.renderStats = function () {
  document.getElementById("totalTasks").textContent = this.tasks.length;
  document.getElementById("completedTasks").textContent = this.tasks.filter((t) => t.status === "done").length;
  document.getElementById("progressTasks").textContent = this.tasks.filter((t) => t.status === "progress").length;
};

KanbanBoard.prototype.renderLeaderboard = function () {
  const table = document.getElementById("leaderboardTable");
  table.innerHTML = "";
  const sorted = [...this.users].sort((a, b) => b.points - a.points);

  sorted.forEach((user, i) => {
    const row = document.createElement("div");
    row.className = "leaderboard-row";
    const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : "•";
    const badges = this.achievements[user.id]?.length || 0;
    row.innerHTML = `
      <div class="rank rank-${i + 1}">${medal}</div>
      <div class="leaderboard-user">
        <div class="user-avatar avatar-${user.color}">${user.name.charAt(0).toUpperCase()}</div>
        <span>${user.name}</span>
      </div>
      <div class="leaderboard-stat"><span class="leaderboard-stat-label">Tasks</span><span class="leaderboard-stat-value">${user.tasks}</span></div>
      <div class="leaderboard-stat"><span class="leaderboard-stat-label">Points</span><span class="leaderboard-stat-value">${user.points}</span></div>
      <div class="leaderboard-stat"><span class="leaderboard-stat-label">Badges</span><span class="leaderboard-stat-value">${badges}</span></div>
    `;
    table.appendChild(row);
  });
};
