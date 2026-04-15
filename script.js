// ============================================
// Task Quest — Gamified Kanban Board
// ============================================

class KanbanBoard {
  constructor() {
    this.tasks = JSON.parse(localStorage.getItem("kanbanTasks")) || [];
    this.users = JSON.parse(localStorage.getItem("kanbanUsers")) || [];
    this.achievements = JSON.parse(localStorage.getItem("achievements")) || {};
    this.draggedTask = null;
    this.selectedUser = null;
    this.editingTaskId = null;

    this.init();
  }

  // ---- Initialization ----
  init() {
    this.setupEventListeners();
    this.createDefaultUsers();
    this.render();
  }

  // ---- Event Listeners ----
  setupEventListeners() {
    // Task Modal
    const taskModal = document.getElementById("taskModal");
    const newTaskBtn = document.getElementById("newTaskBtn");
    const taskForm = document.getElementById("taskForm");

    newTaskBtn.addEventListener("click", () => this.openTaskModal());
    taskForm.addEventListener("submit", (e) => this.handleCreateTask(e));

    // User Modal
    const userModal = document.getElementById("userModal");
    const addUserBtn = document.getElementById("addUserBtn");
    const userForm = document.getElementById("userForm");

    addUserBtn.addEventListener("click", () => this.openUserModal());
    userForm.addEventListener("submit", (e) => this.handleCreateUser(e));

    // Leaderboard Modal
    const leaderboardBtn = document.getElementById("leaderboardBtn");
    const leaderboardModal = document.getElementById("leaderboardModal");
    leaderboardBtn.addEventListener("click", () => this.openLeaderboard());

    // Edit Task Modal
    const editTaskModal = document.getElementById("editTaskModal");
    const editTaskForm = document.getElementById("editTaskForm");
    const duplicateTaskBtn = document.getElementById("duplicateTaskBtn");
    const addSubtaskBtn = document.getElementById("addSubtaskBtn");
    const logTimeBtn = document.getElementById("logTimeBtn");

    editTaskForm.addEventListener("submit", (e) => this.handleEditTask(e));
    duplicateTaskBtn.addEventListener("click", () => this.duplicateTask());
    addSubtaskBtn.addEventListener("click", () => this.addSubtask());
    logTimeBtn.addEventListener("click", () => this.logTime());

    // Close buttons
    document.querySelectorAll(".close-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.target.closest(".modal").classList.remove("active");
      });
    });

    document.querySelectorAll(".close-btn-alt").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.target.closest(".modal").classList.remove("active");
      });
    });

    // Close modals when clicking outside
    document.querySelectorAll(".modal").forEach((modal) => {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) {
          modal.classList.remove("active");
        }
      });
    });

    // Search functionality
    const searchInput = document.getElementById("searchInput");
    searchInput.addEventListener("input", (e) =>
      this.handleSearch(e.target.value),
    );

    // Setup drag and drop
    this.setupDragAndDrop();
  }

  // ---- Default Data ----
  createDefaultUsers() {
    if (this.users.length === 0) {
      this.users = [
        { id: "user1", name: "Alice", color: "blue", points: 0, tasks: 0 },
        { id: "user2", name: "Bob", color: "green", points: 0, tasks: 0 },
        { id: "user3", name: "Carol", color: "purple", points: 0, tasks: 0 },
      ];
      this.save();
    }
  }

  // ---- Modals ----
  openTaskModal() {
    const modal = document.getElementById("taskModal");
    modal.classList.add("active");

    // Populate assignee dropdown
    const assigneeSelect = document.getElementById("taskAssignee");
    assigneeSelect.innerHTML = '<option value="">Select a user...</option>';
    this.users.forEach((user) => {
      const option = document.createElement("option");
      option.value = user.id;
      option.textContent = user.name;
      assigneeSelect.appendChild(option);
    });
  }

  openUserModal() {
    const modal = document.getElementById("userModal");
    modal.classList.add("active");
  }

  openLeaderboard() {
    const modal = document.getElementById("leaderboardModal");
    modal.classList.add("active");
    this.renderLeaderboard();
  }

  // ---- CRUD Operations ----
  handleCreateTask(e) {
    e.preventDefault();

    const title = document.getElementById("taskTitle").value;
    const desc = document.getElementById("taskDesc").value;
    const priority = document.getElementById("taskPriority").value;
    const assigneeId = document.getElementById("taskAssignee").value;
    const points = parseInt(document.getElementById("taskPoints").value) || 10;

    if (!title.trim()) {
      this.showToast("Please enter a task title", "error");
      return;
    }

    const task = {
      id: Date.now().toString(),
      title,
      desc,
      priority,
      assigneeId: assigneeId || null,
      points,
      status: "todo",
      createdAt: new Date().toISOString(),
      activityLog: [
        {
          type: "created",
          timestamp: new Date().toISOString(),
        },
      ],
      subtasks: [],
      tags: [],
      dueDate: null,
      estimatedHours: null,
      timeLog: [],
    };

    this.tasks.push(task);
    this.save();
    this.render();

    // Reset form
    e.target.reset();
    document.getElementById("taskModal").classList.remove("active");
    this.showToast(`✨ Task "${title}" created!`, "success");
  }

  handleCreateUser(e) {
    e.preventDefault();

    const name = document.getElementById("userName").value;
    const color = document.querySelector('input[name="color"]:checked').value;

    if (!name.trim()) {
      this.showToast("Please enter a name", "error");
      return;
    }

    const user = {
      id: "user" + Date.now(),
      name,
      color,
      points: 0,
      tasks: 0,
    };

    this.users.push(user);
    this.save();
    this.render();

    e.target.reset();
    document.getElementById("userModal").classList.remove("active");
    this.showToast(`👋 ${name} joined the team!`, "success");
  }

  handleSearch(query) {
    const cards = document.querySelectorAll(".task-card");
    query = query.toLowerCase();

    cards.forEach((card) => {
      const title = card.querySelector(".task-title").textContent.toLowerCase();
      const desc = card.querySelector(".task-desc").textContent.toLowerCase();

      if (title.includes(query) || desc.includes(query)) {
        card.style.display = "";
        card.classList.add("bounce");
        setTimeout(() => card.classList.remove("bounce"), 600);
      } else {
        card.style.display = "none";
      }
    });
  }

  // ---- Drag & Drop ----
  setupDragAndDrop() {
    // We'll use event delegation
    document.addEventListener("dragstart", (e) => this.handleDragStart(e));
    document.addEventListener("dragend", (e) => this.handleDragEnd(e));
    document.addEventListener("dragover", (e) => this.handleDragOver(e));
    document.addEventListener("drop", (e) => this.handleDrop(e));
  }

  handleDragStart(e) {
    if (e.target.classList.contains("task-card")) {
      this.draggedTask = e.target;
      e.target.classList.add("dragging");
      e.dataTransfer.effectAllowed = "move";
    }
  }

  handleDragEnd(e) {
    if (e.target.classList.contains("task-card")) {
      e.target.classList.remove("dragging");
    }
    document.querySelectorAll(".kanban-tasks").forEach((col) => {
      col.classList.remove("drag-over");
    });
  }

  handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";

    const kanbanTasks = e.target.closest(".kanban-tasks");
    if (kanbanTasks) {
      kanbanTasks.classList.add("drag-over");
    }
  }

  handleDrop(e) {
    e.preventDefault();
    const kanbanTasks = e.target.closest(".kanban-tasks");

    if (kanbanTasks && this.draggedTask) {
      const column = kanbanTasks.closest(".kanban-column");
      const newStatus = column.dataset.status;
      const taskId = this.draggedTask.dataset.id;

      this.updateTaskStatus(taskId, newStatus);
    }
  }

  updateTaskStatus(taskId, newStatus) {
    const task = this.tasks.find((t) => t.id === taskId);
    const oldStatus = task.status;
    task.status = newStatus;

    // Log activity
    if (!task.activityLog) task.activityLog = [];
    task.activityLog.push({
      type: "status_changed",
      timestamp: new Date().toISOString(),
      newStatus,
      oldStatus,
    });

    // Award points and badges if moving to done
    if (newStatus === "done" && oldStatus !== "done") {
      const user = this.users.find((u) => u.id === task.assigneeId);
      if (user) {
        user.points += task.points;
        user.tasks += 1;
        this.checkAchievements(user);
        this.showToast(
          `🎉 ${user.name} earned ${task.points} points!`,
          "success",
        );
      }
    }

    this.save();
    this.render();
  }

  // ---- Achievements & Gamification ----
  checkAchievements(user) {
    if (!this.achievements[user.id]) {
      this.achievements[user.id] = [];
    }

    const achievements = [
      {
        id: "first_task",
        name: "First Steps",
        icon: "👣",
        condition: user.tasks >= 1,
      },
      {
        id: "task_master",
        name: "Task Master",
        icon: "🎯",
        condition: user.tasks >= 5,
      },
      {
        id: "speedster",
        name: "Speedster",
        icon: "⚡",
        condition: user.tasks >= 10,
      },
      {
        id: "legendary",
        name: "Legendary",
        icon: "👑",
        condition: user.tasks >= 25,
      },
      {
        id: "points_500",
        name: "500 Points",
        icon: "💰",
        condition: user.points >= 500,
      },
      {
        id: "points_1000",
        name: "1000 Points",
        icon: "💎",
        condition: user.points >= 1000,
      },
    ];

    achievements.forEach((achievement) => {
      if (
        achievement.condition &&
        !this.achievements[user.id].includes(achievement.id)
      ) {
        this.achievements[user.id].push(achievement.id);
        this.showToast(
          `🏆 ${user.name} unlocked: ${achievement.name}!`,
          "info",
        );
      }
    });

    this.save();
  }

  deleteTask(taskId) {
    this.tasks = this.tasks.filter((t) => t.id !== taskId);
    this.save();
    this.render();
    this.showToast("Task deleted", "info");
  }

  // ---- Rendering ----
  render() {
    this.renderSidebar();
    this.renderBoard();
    this.renderStats();
  }

  renderSidebar() {
    const usersList = document.getElementById("usersList");
    usersList.innerHTML = "";

    this.users.forEach((user) => {
      const userDiv = document.createElement("div");
      userDiv.className = "user-badge";
      userDiv.innerHTML = `
                <div class="user-avatar avatar-${user.color}">
                    ${user.name.charAt(0).toUpperCase()}
                </div>
                <div class="user-info">
                    <div class="user-name">${user.name}</div>
                    <div class="user-points">⭐ ${user.points} pts</div>
                </div>
            `;
      usersList.appendChild(userDiv);
    });

    // Render achievements
    const achievementsList = document.getElementById("achievementsList");
    achievementsList.innerHTML = "";

    const allAchievements = {
      first_task: { icon: "👣", name: "First Steps" },
      task_master: { icon: "🎯", name: "Task Master" },
      speedster: { icon: "⚡", name: "Speedster" },
      legendary: { icon: "👑", name: "Legendary" },
      points_500: { icon: "💰", name: "500 Points" },
      points_1000: { icon: "💎", name: "1000 Points" },
    };

    Object.entries(allAchievements).forEach(([id, achievement]) => {
      const badge = document.createElement("div");
      badge.className = "achievement-badge";
      badge.textContent = achievement.icon;
      badge.title = achievement.name;

      // Check if unlocked
      let isUnlocked = false;
      for (let userId in this.achievements) {
        if (this.achievements[userId].includes(id)) {
          isUnlocked = true;
          break;
        }
      }

      if (isUnlocked) {
        badge.classList.add("unlocked");
      }

      achievementsList.appendChild(badge);
    });
  }

  renderBoard() {
    const columns = ["todo", "progress", "review", "done"];

    columns.forEach((status) => {
      const container = document.getElementById(`${status}-tasks`);
      const columnEl = document.querySelector(`[data-status="${status}"]`);
      const taskCount = columnEl.querySelector(".task-count");

      const statusTasks = this.tasks.filter((t) => t.status === status);
      taskCount.textContent = statusTasks.length;

      container.innerHTML = "";

      statusTasks.forEach((task) => {
        const taskCard = this.createTaskCard(task);
        container.appendChild(taskCard);
      });
    });
  }

  createTaskCard(task) {
    const card = document.createElement("div");
    card.className = "task-card";
    card.draggable = true;
    card.dataset.id = task.id;
    card.dataset.priority = task.priority;

    const user = this.users.find((u) => u.id === task.assigneeId);
    const priorityColor = {
      low: "🟢",
      medium: "🟡",
      high: "🔴",
    };

    // Calculate due date badge
    let dueBadge = "";
    if (task.dueDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const dueDate = new Date(task.dueDate);
      dueDate.setHours(0, 0, 0, 0);
      const daysUntilDue = Math.floor(
        (dueDate - today) / (1000 * 60 * 60 * 24),
      );

      let badgeClass = "on-time";
      let badgeText = "✓ On time";

      if (daysUntilDue < 0) {
        badgeClass = "overdue";
        badgeText = "⚠️ Overdue";
      } else if (daysUntilDue <= 3) {
        badgeClass = "due-soon";
        badgeText = `⏰ Due in ${daysUntilDue} days`;
      }

      dueBadge = `<div class="task-due-badge ${badgeClass}">${badgeText}</div>`;
    }

    // Tags
    let tagsHTML = "";
    if (task.tags && task.tags.length > 0) {
      tagsHTML = `<div class="task-tags">${task.tags
        .map((tag) => `<span class="task-tag">${tag}</span>`)
        .join("")}</div>`;
    }

    card.innerHTML = `
            <div class="task-header">
                <div class="task-title">
                    <span class="task-priority" title="${task.priority}">${priorityColor[task.priority]}</span>
                    ${task.title}
                </div>
                <div class="task-points">+${task.points}</div>
            </div>
            ${task.desc ? `<div class="task-desc">${task.desc}</div>` : ""}
            ${tagsHTML}
            ${dueBadge}
            <div class="task-footer">
                <div class="task-assignee">
                    ${
                      user
                        ? `
                        <div class="task-avatar avatar-${user.color}">
                            ${user.name.charAt(0).toUpperCase()}
                        </div>
                        <span style="font-size: 0.85rem; color: var(--text-light);">${user.name}</span>
                    `
                        : '<span style="font-size: 0.85rem; color: var(--text-light);">Unassigned</span>'
                    }
                </div>
                <div class="task-actions">
                    <button class="task-btn edit-task" title="Edit" onclick="event.stopPropagation(); board.openEditModal('${task.id}')">✏️</button>
                    <button class="task-btn delete-task" title="Delete">🗑️</button>
                </div>
            </div>
        `;

    card.querySelector(".delete-task").addEventListener("click", (e) => {
      e.stopPropagation();
      if (confirm("Delete this task?")) {
        this.deleteTask(task.id);
      }
    });

    return card;
  }

  renderStats() {
    const totalTasks = this.tasks.length;
    const completedTasks = this.tasks.filter((t) => t.status === "done").length;
    const progressTasks = this.tasks.filter(
      (t) => t.status === "progress",
    ).length;

    document.getElementById("totalTasks").textContent = totalTasks;
    document.getElementById("completedTasks").textContent = completedTasks;
    document.getElementById("progressTasks").textContent = progressTasks;
  }

  renderLeaderboard() {
    const leaderboardTable = document.getElementById("leaderboardTable");
    leaderboardTable.innerHTML = "";

    // Sort users by points
    const sortedUsers = [...this.users].sort((a, b) => b.points - a.points);

    sortedUsers.forEach((user, index) => {
      const row = document.createElement("div");
      row.className = "leaderboard-row";

      const medallion =
        index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : "•";

      const unlockedAchievements = this.achievements[user.id]
        ? this.achievements[user.id].length
        : 0;

      row.innerHTML = `
                <div class="rank rank-${index + 1}">${medallion}</div>
                <div class="leaderboard-user">
                    <div class="user-avatar avatar-${user.color}">
                        ${user.name.charAt(0).toUpperCase()}
                    </div>
                    <span>${user.name}</span>
                </div>
                <div class="leaderboard-stat">
                    <span class="leaderboard-stat-label">Tasks</span>
                    <span class="leaderboard-stat-value">${user.tasks}</span>
                </div>
                <div class="leaderboard-stat">
                    <span class="leaderboard-stat-label">Points</span>
                    <span class="leaderboard-stat-value">${user.points}</span>
                </div>
                <div class="leaderboard-stat">
                    <span class="leaderboard-stat-label">Badges</span>
                    <span class="leaderboard-stat-value">${unlockedAchievements}</span>
                </div>
            `;

      leaderboardTable.appendChild(row);
    });
  }

  // ---- Utilities ----
  showToast(message, type = "info") {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.className = `toast show ${type}`;

    setTimeout(() => {
      toast.classList.remove("show");
    }, 3000);
  }

  save() {
    localStorage.setItem("kanbanTasks", JSON.stringify(this.tasks));
    localStorage.setItem("kanbanUsers", JSON.stringify(this.users));
    localStorage.setItem("achievements", JSON.stringify(this.achievements));
  }

  // ---- Edit Task ----
  openEditModal(taskId) {
    this.editingTaskId = taskId;
    const task = this.tasks.find((t) => t.id === taskId);
    if (!task) return;

    // Populate form fields
    document.getElementById("editTaskTitle").value = task.title;
    document.getElementById("editTaskDesc").value = task.desc || "";
    document.getElementById("editTaskPriority").value = task.priority;
    document.getElementById("editTaskPoints").value = task.points;
    document.getElementById("editTaskDueDate").value = task.dueDate || "";
    document.getElementById("editTaskEstimated").value =
      task.estimatedHours || "";
    document.getElementById("editTaskTags").value = (task.tags || []).join(
      ", ",
    );
    document.getElementById("editTaskAssignee").value = task.assigneeId || "";

    // Populate assignee dropdown
    const assigneeSelect = document.getElementById("editTaskAssignee");
    assigneeSelect.innerHTML = '<option value="">Select a user...</option>';
    this.users.forEach((user) => {
      const option = document.createElement("option");
      option.value = user.id;
      option.textContent = user.name;
      if (user.id === task.assigneeId) option.selected = true;
      assigneeSelect.appendChild(option);
    });

    // Render activity log
    this.renderActivityLog(task);

    // Render subtasks
    this.renderSubtasks(task);

    // Update time tracking display
    document.getElementById("trackingEstimated").textContent =
      task.estimatedHours ? `${task.estimatedHours}h` : "-";

    // Open modal
    document.getElementById("editTaskModal").classList.add("active");
  }

  handleEditTask(e) {
    e.preventDefault();
    const task = this.tasks.find((t) => t.id === this.editingTaskId);
    if (!task) return;

    const oldData = JSON.parse(JSON.stringify(task));

    task.title = document.getElementById("editTaskTitle").value;
    task.desc = document.getElementById("editTaskDesc").value;
    task.priority = document.getElementById("editTaskPriority").value;
    task.points =
      parseInt(document.getElementById("editTaskPoints").value) || 10;
    task.dueDate = document.getElementById("editTaskDueDate").value;
    task.estimatedHours =
      parseFloat(document.getElementById("editTaskEstimated").value) || null;
    task.assigneeId = document.getElementById("editTaskAssignee").value || null;
    task.tags = document
      .getElementById("editTaskTags")
      .value.split(",")
      .map((t) => t.trim())
      .filter((t) => t);

    // Log activity
    if (!task.activityLog) task.activityLog = [];
    task.activityLog.push({
      type: "edited",
      timestamp: new Date().toISOString(),
      changes: this.detectChanges(oldData, task),
    });

    this.save();
    this.render();
    document.getElementById("editTaskModal").classList.remove("active");
    this.showToast(`✏️ Task "${task.title}" updated!`, "success");
  }

  detectChanges(oldData, newData) {
    const changes = [];
    if (oldData.title !== newData.title)
      changes.push(`Title: "${oldData.title}" → "${newData.title}"`);
    if (oldData.priority !== newData.priority)
      changes.push(`Priority: ${oldData.priority} → ${newData.priority}`);
    if (oldData.points !== newData.points)
      changes.push(`Points: ${oldData.points} → ${newData.points}`);
    if (oldData.assigneeId !== newData.assigneeId) {
      const oldUser = this.users.find((u) => u.id === oldData.assigneeId);
      const newUser = this.users.find((u) => u.id === newData.assigneeId);
      changes.push(
        `Assigned: ${oldUser?.name || "Unassigned"} → ${newUser?.name || "Unassigned"}`,
      );
    }
    return changes;
  }

  renderActivityLog(task) {
    const log = document.getElementById("taskActivityLog");
    log.innerHTML = "";

    const activities = task.activityLog || [];
    if (activities.length === 0) {
      log.innerHTML =
        '<div style="color: var(--text-light); font-size: 0.85rem;">No activity yet</div>';
      return;
    }

    activities.reverse().forEach((activity) => {
      const item = document.createElement("div");
      item.className = "activity-item";
      const date = new Date(activity.timestamp);
      const timeStr = date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      const dateStr = date.toLocaleDateString();

      let activityText = "";
      if (activity.type === "created") {
        activityText = "✨ Task created";
      } else if (activity.type === "edited") {
        activityText = "✏️ " + (activity.changes || []).join(" • ");
      } else if (activity.type === "status_changed") {
        activityText = `📤 Moved to ${activity.newStatus}`;
      } else if (activity.type === "logged_time") {
        activityText = `⏱️ Logged ${activity.hours}h`;
      }

      item.innerHTML = `
        <div>${activityText}</div>
        <div class="activity-time">${dateStr} ${timeStr}</div>
      `;
      log.appendChild(item);
    });
  }

  renderSubtasks(task) {
    const container = document.getElementById("taskSubtasks");
    container.innerHTML = "";

    if (!task.subtasks) task.subtasks = [];

    task.subtasks.forEach((subtask, index) => {
      const item = document.createElement("div");
      item.className = `subtask-item ${subtask.completed ? "completed" : ""}`;
      item.innerHTML = `
        <input type="checkbox" ${subtask.completed ? "checked" : ""} 
          onchange="board.toggleSubtask('${task.id}', ${index})">
        <span>${subtask.text}</span>
        <button class="subtask-delete" onclick="event.preventDefault(); board.deleteSubtask('${task.id}', ${index})">✕</button>
      `;
      container.appendChild(item);
    });
  }

  addSubtask() {
    const task = this.tasks.find((t) => t.id === this.editingTaskId);
    if (!task) return;

    const input = document.getElementById("newSubtaskInput");
    const text = input.value.trim();

    if (!text) {
      this.showToast("Enter a subtask", "error");
      return;
    }

    if (!task.subtasks) task.subtasks = [];
    task.subtasks.push({ text, completed: false });

    input.value = "";
    this.renderSubtasks(task);
    this.save();
    this.showToast("Subtask added", "success");
  }

  toggleSubtask(taskId, index) {
    const task = this.tasks.find((t) => t.id === taskId);
    if (!task) return;

    if (!task.subtasks) task.subtasks = [];
    task.subtasks[index].completed = !task.subtasks[index].completed;
    this.save();
    this.renderSubtasks(task);
  }

  deleteSubtask(taskId, index) {
    const task = this.tasks.find((t) => t.id === taskId);
    if (!task) return;

    task.subtasks.splice(index, 1);
    this.save();
    this.renderSubtasks(task);
  }

  logTime() {
    const task = this.tasks.find((t) => t.id === this.editingTaskId);
    if (!task) return;

    const input = document.getElementById("timeSpent");
    const hours = parseFloat(input.value);

    if (!hours || hours <= 0) {
      this.showToast("Enter valid hours", "error");
      return;
    }

    if (!task.timeLog) task.timeLog = [];
    task.timeLog.push({
      hours,
      date: new Date().toISOString(),
    });

    const totalSpent = task.timeLog.reduce((sum, log) => sum + log.hours, 0);

    if (!task.activityLog) task.activityLog = [];
    task.activityLog.push({
      type: "logged_time",
      timestamp: new Date().toISOString(),
      hours,
    });

    input.value = "";
    this.save();
    this.showToast(`⏱️ Logged ${hours}h`, "success");
  }

  duplicateTask() {
    const task = this.tasks.find((t) => t.id === this.editingTaskId);
    if (!task) return;

    const newTask = {
      id: Date.now().toString(),
      title: `${task.title} (Copy)`,
      desc: task.desc,
      priority: task.priority,
      assigneeId: task.assigneeId,
      points: task.points,
      status: "todo",
      dueDate: task.dueDate,
      estimatedHours: task.estimatedHours,
      tags: [...(task.tags || [])],
      subtasks: [],
      createdAt: new Date().toISOString(),
      activityLog: [
        {
          type: "created",
          timestamp: new Date().toISOString(),
        },
      ],
      timeLog: [],
    };

    this.tasks.push(newTask);
    this.save();
    this.render();
    document.getElementById("editTaskModal").classList.remove("active");
    this.showToast("✨ Task duplicated!", "success");
  }
}

// ---- Bootstrap ----
document.addEventListener("DOMContentLoaded", () => {
  window.board = new KanbanBoard();
});
