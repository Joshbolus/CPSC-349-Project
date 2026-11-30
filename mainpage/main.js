// Main-page interactions for the study planner.
document.addEventListener("DOMContentLoaded", () => {
	const form = document.querySelector(".planner-form");
	const list = document.querySelector(".task-list ul");
	const screens = [...document.querySelectorAll("main .screen")];

	// script.js provides these helpers when loaded; this fallback keeps the
	// page functional if the helper script is not included.
	const apiAvailable = typeof window.getTasks === "function";
	let localTasks = [];
	if (!apiAvailable) {
		try {
			localTasks = JSON.parse(localStorage.getItem("studyPlannerTasks") || "[]");
		} catch {
			localTasks = [];
		}
	}
	const getTasks = () => apiAvailable ? window.getTasks() : localTasks;
	const saveLocalTasks = () => localStorage.setItem("studyPlannerTasks", JSON.stringify(localTasks));

	function getTaskStudySeconds(task, now = Date.now()) {
		if (apiAvailable && typeof window.getTaskStudySeconds === "function") {
			return window.getTaskStudySeconds(task, now);
		}

		if (!Number.isFinite(task.startedAt)) return 0;
		const endTime = task.completed ? task.completedAt : now;
		if (!Number.isFinite(endTime)) return 0;
		return Math.max(0, Math.floor((endTime - task.startedAt) / 1000));
	}

	function formatStudyTime(totalSeconds) {
		const hours = Math.floor(totalSeconds / 3600);
		const minutes = Math.floor((totalSeconds % 3600) / 60);
		const seconds = totalSeconds % 60;
		return `${hours}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;
	}

	function showScreen() {
		const hash = window.location.hash.slice(1);
		const activeId = screens.some(screen => screen.id === hash) ? hash : "home";
		screens.forEach(screen => {
			const active = screen.id === activeId;
			screen.classList.toggle("active", active);
			screen.hidden = !active;
		});
	}

	function updateProgress() {
		const allTasks = getTasks();
		const totalStudySeconds = apiAvailable && typeof window.calculateStudySeconds === "function"
			? window.calculateStudySeconds()
			: allTasks.reduce((total, task) => total + getTaskStudySeconds(task), 0);
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		const weekEnd = new Date(today);
		weekEnd.setDate(weekEnd.getDate() + 7);
		const deadlines = allTasks.filter(task => {
			if (task.completed || !task.deadline) return false;
			const date = new Date(`${task.deadline}T00:00:00`);
			return !Number.isNaN(date.getTime()) && date >= today && date <= weekEnd;
		}).length;

		document.querySelectorAll(".progress-card").forEach(card => {
			const title = card.querySelector("h3")?.textContent.trim().toLowerCase();
			const value = card.querySelector("p");
			if (title === "hours studied" && value) {
				value.textContent = formatStudyTime(totalStudySeconds);
			}
			if (title === "upcoming deadlines" && value) value.textContent = `${deadlines} this week`;
		});

		const tasksById = new Map(allTasks.map(task => [String(task.id), task]));
		document.querySelectorAll(".task-study-time").forEach(display => {
			const task = tasksById.get(display.dataset.taskId);
			if (!task) return;
			display.textContent = Number.isFinite(task.startedAt)
				? `Time: ${formatStudyTime(getTaskStudySeconds(task))}`
				: "Time: not recorded";
		});
	}

	function renderTasks() {
		if (!list) return;
		list.replaceChildren();
		const ordered = apiAvailable && typeof window.sortTasksByDeadline === "function"
			? window.sortTasksByDeadline()
			: [...getTasks()].sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

		if (ordered.length === 0) {
			const empty = document.createElement("li");
			empty.textContent = "No tasks yet. Add one using the form above.";
			list.append(empty);
		}

		ordered.forEach(task => {
			const item = document.createElement("li");
			const date = task.deadline
				? new Date(`${task.deadline}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
				: "No deadline";
			const label = document.createElement("span");
			label.textContent = `${task.subject}: ${task.taskName} — Due ${date} · ${task.priority} priority`;
			if (task.completed) label.style.textDecoration = "line-through";
			item.append(label, document.createTextNode(" "));

			const timerDisplay = document.createElement("span");
			timerDisplay.className = "task-study-time";
			timerDisplay.dataset.taskId = String(task.id);
			item.append(timerDisplay);

			if (!task.completed) {
				const complete = document.createElement("button");
				complete.type = "button";
				complete.textContent = "Complete";
				complete.addEventListener("click", () => {
					if (apiAvailable && typeof window.completeTask === "function") {
						window.completeTask(task.id);
					} else {
						const match = localTasks.find(entry => entry.id === task.id);
						if (match && !match.completed) {
							match.completed = true;
							match.completedAt = Date.now();
						}
						saveLocalTasks();
					}
					renderTasks();
				});
				item.append(complete, document.createTextNode(" "));
			}

			const remove = document.createElement("button");
			remove.type = "button";
			remove.textContent = "Delete";
			remove.addEventListener("click", () => {
				if (apiAvailable && typeof window.deleteTask === "function") {
					window.deleteTask(task.id);
				} else {
					localTasks = localTasks.filter(entry => entry.id !== task.id);
					saveLocalTasks();
				}
				renderTasks();
			});
			item.append(remove);
			list.append(item);
		});
		updateProgress();
	}

	if (form) {
		const subject = form.querySelector("#subject");
		const taskName = form.querySelector("#task");
		const deadline = form.querySelector("#deadline");
		const priority = form.querySelector("#priority");
		[subject, taskName, deadline].forEach(input => {
			if (input) input.required = true;
		});

		form.addEventListener("submit", event => {
			event.preventDefault();
			if (!form.reportValidity()) return;
			const newTask = apiAvailable && typeof window.createTask === "function"
				? window.createTask(subject.value.trim(), taskName.value.trim(), deadline.value, priority.value)
				: {
					id: Date.now(), subject: subject.value.trim(), taskName: taskName.value.trim(),
					deadline: deadline.value, priority: priority.value, completed: false,
					startedAt: Date.now()
				};

			if (apiAvailable && typeof window.addTask === "function") {
				window.addTask(newTask);
			} else {
				localTasks.push(newTask);
				saveLocalTasks();
			}
			form.reset();
			renderTasks();
		});
	}

	window.addEventListener("hashchange", showScreen);
	showScreen();
	renderTasks();
	window.setInterval(updateProgress, 1000);
});
