// ============================================
// board-dnd.js — Drag & Drop
// ============================================

KanbanBoard.prototype.setupDragAndDrop = function () {
  document.addEventListener("dragstart", (e) => this.handleDragStart(e));
  document.addEventListener("dragend", (e) => this.handleDragEnd(e));
  document.addEventListener("dragover", (e) => this.handleDragOver(e));
  document.addEventListener("drop", (e) => this.handleDrop(e));
};

KanbanBoard.prototype.handleDragStart = function (e) {
  if (e.target.classList.contains("task-card")) {
    this.draggedTask = e.target;
    e.target.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
  }
};

KanbanBoard.prototype.handleDragEnd = function (e) {
  if (e.target.classList.contains("task-card")) {
    e.target.classList.remove("dragging");
  }
  document.querySelectorAll(".kanban-tasks").forEach((col) => col.classList.remove("drag-over"));
};

KanbanBoard.prototype.handleDragOver = function (e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = "move";
  const zone = e.target.closest(".kanban-tasks");
  if (zone) zone.classList.add("drag-over");
};

KanbanBoard.prototype.handleDrop = function (e) {
  e.preventDefault();
  const zone = e.target.closest(".kanban-tasks");
  if (zone && this.draggedTask) {
    const status = zone.closest(".kanban-column").dataset.status;
    this.updateTaskStatus(this.draggedTask.dataset.id, status);
  }
};
