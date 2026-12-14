// Main-page interactions for the study planner.
document.addEventListener("DOMContentLoaded", () => {
	const form = document.querySelector(".planner-form");
	const list = document.querySelector(".task-list ul");
	const screens = [...document.querySelectorAll("main .screen")];
	const calendarGrid = document.querySelector("#calendar-grid");
	const calendarMonthLabel = document.querySelector("#calendar-month");
	const selectedDayTitle = document.querySelector("#selected-day-title");
	const selectedDayEvents = document.querySelector("#selected-day-events");
	const deadlineInput = document.querySelector("#deadline");
	const studyTimeDisplay = document.querySelector("#study-time-display");
	const studyTimerToggle = document.querySelector("#study-timer-toggle");
	const studyTimerStatus = document.querySelector("#study-timer-status");
	const today = new Date();
	let calendarMonth = new Date(today.getFullYear(), today.getMonth(), 1);
	let selectedDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());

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

	// =================================
	// Utility functions
	// =================================
	function formatStudyTime(totalMilliseconds) {
		const totalSeconds = Math.floor(totalMilliseconds / 1000);
		const hours = Math.floor(totalSeconds / 3600);
		const minutes = Math.floor((totalSeconds % 3600) / 60);
		const seconds = totalSeconds % 60;
		return `${hours}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;
	}

	function updateStudyTimerDisplay() {
		if (!studyTimeDisplay || !studyTimerToggle || !studyTimerStatus) return;
		if (
			typeof window.getStudyTimerMilliseconds !== "function" ||
			typeof window.isStudyTimerRunning !== "function"
		) {
			throw new Error("Study timer functions were not loaded from script.js.");
		}

		const isRunning = window.isStudyTimerRunning();
		studyTimeDisplay.textContent = formatStudyTime(window.getStudyTimerMilliseconds());
		studyTimerToggle.textContent = isRunning ? "Pause timer" : "Start timer";
		studyTimerToggle.setAttribute("aria-pressed", String(isRunning));
		studyTimerStatus.textContent = isRunning ? "Timer running" : "Timer paused";
	}

	function dateKey(date) {
		const year = date.getFullYear();
		const month = String(date.getMonth() + 1).padStart(2, "0");
		const day = String(date.getDate()).padStart(2, "0");
		return `${year}-${month}-${day}`;
	}

	function dateFromKey(value) {
		const [year, month, day] = value.split("-").map(Number);
		return new Date(year, month - 1, day);
	}
	
	function getDeadlineCountdown(task, now = new Date()) {
		if (task.completed) return { text: "Completed", status: "completed" };
		if (!task.deadline) return { text: "No due date", status: "no-date" };

		const deadline = dateFromKey(task.deadline);
		if (Number.isNaN(deadline.getTime()) || dateKey(deadline) !== task.deadline) {
			return { text: "No due date", status: "no-date" };
		}

		const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
		const daysUntil = Math.round(
			(Date.UTC(deadline.getFullYear(), deadline.getMonth(), deadline.getDate()) -
				Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) /
				86400000
		);

		if (daysUntil < 0) {
			const daysOverdue = Math.abs(daysUntil);
			return {
				text: `Overdue by ${daysOverdue} day${daysOverdue === 1 ? "" : "s"}`,
				status: "overdue"
			};
		}
		if (daysUntil === 0) return { text: "Due today", status: "due-today" };

		const secondsLeft = Math.max(0, Math.ceil((deadline.getTime() - now.getTime()) / 1000));
		const days = Math.floor(secondsLeft / 86400);
		const hours = Math.floor((secondsLeft % 86400) / 3600);
		const minutes = Math.floor((secondsLeft % 3600) / 60);
		const seconds = secondsLeft % 60;

		return {
			text: `Due in ${days}d ${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`,
			status: "countdown"
		};
	}

	function formatCalendarDate(date) {
		return date.toLocaleDateString(undefined, {
			weekday: "long",
			month: "long",
			day: "numeric",
			year: "numeric"
		});
	}

	// =================================
	// Rendering functions
	// =================================
	function renderSelectedDay() {
		if (!selectedDayTitle || !selectedDayEvents) return;

		selectedDayTitle.textContent = formatCalendarDate(selectedDate);
		selectedDayEvents.replaceChildren();
		const events = getTasks().filter(task => task.deadline === dateKey(selectedDate));

		if (events.length === 0) {
			const empty = document.createElement("li");
			empty.textContent = "No assignments or tests scheduled.";
			selectedDayEvents.append(empty);
			return;
		}

		events.forEach(task => {
			const item = document.createElement("li");
			const type = task.eventType || "Assignment";
			item.textContent = `${type}: ${task.taskName} (${task.subject})${task.completed ? " - Completed" : ""}`;
			selectedDayEvents.append(item);
		});
	}

	function renderCalendar() {
		if (!calendarGrid || !calendarMonthLabel) return;

		calendarMonthLabel.textContent = calendarMonth.toLocaleDateString(undefined, {
			month: "long",
			year: "numeric"
		});
		calendarGrid.replaceChildren();

		const firstOfMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
		const gridStart = new Date(
			firstOfMonth.getFullYear(),
			firstOfMonth.getMonth(),
			1 - firstOfMonth.getDay()
		);
		const eventsByDate = new Map();
		getTasks().forEach(task => {
			if (!task.deadline) return;
			const events = eventsByDate.get(task.deadline) || [];
			events.push(task);
			eventsByDate.set(task.deadline, events);
		});

		for (let dayOffset = 0; dayOffset < 42; dayOffset += 1) {
			const date = new Date(gridStart);
			date.setDate(gridStart.getDate() + dayOffset);
			const key = dateKey(date);
			const events = eventsByDate.get(key) || [];
			const dayButton = document.createElement("button");
			dayButton.type = "button";
			dayButton.className = "calendar-day";
			dayButton.setAttribute("aria-pressed", String(key === dateKey(selectedDate)));
			const eventSummary = events
				.map(task => `${task.eventType || "Assignment"} ${task.taskName}`)
				.join("; ");
			dayButton.setAttribute("aria-label", `${formatCalendarDate(date)}${eventSummary ? `: ${eventSummary}` : ""}`);

			if (date.getMonth() !== calendarMonth.getMonth()) {
				dayButton.classList.add("other-month");
			}
			if (key === dateKey(selectedDate)) {
				dayButton.classList.add("selected");
			}
			if (key === dateKey(today)) {
				dayButton.classList.add("today");
			}

			const dayNumber = document.createElement("span");
			dayNumber.className = "calendar-day-number";
			dayNumber.textContent = String(date.getDate());
			dayButton.append(dayNumber);

			events.slice(0, 2).forEach(task => {
				const eventLabel = document.createElement("span");
				const type = task.eventType || "Assignment";
				eventLabel.className = `calendar-event${type === "Test" ? " calendar-event-test" : ""}`;
				if (task.completed) eventLabel.classList.add("completed");
				eventLabel.textContent = `${type}: ${task.taskName}`;
				dayButton.append(eventLabel);
			});

			if (events.length > 2) {
				const more = document.createElement("span");
				more.className = "calendar-more";
				more.textContent = `+${events.length - 2} more`;
				dayButton.append(more);
			}

			dayButton.addEventListener("click", () => {
				selectedDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
				calendarMonth = new Date(date.getFullYear(), date.getMonth(), 1);
				if (deadlineInput) deadlineInput.value = key;
				renderCalendar();
			});
			calendarGrid.append(dayButton);
		}

		renderSelectedDay();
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
			if (title === "upcoming deadlines" && value) value.textContent = `${deadlines} this week`;
		});
		updateStudyTimerDisplay();

		const tasksById = new Map(allTasks.map(task => [String(task.id), task]));
		document.querySelectorAll(".task-countdown").forEach(display => {
			const task = tasksById.get(display.dataset.taskId);
			if (!task) return;
			const countdown = getDeadlineCountdown(task);
			display.textContent = countdown.text;
			display.classList.toggle("is-overdue", countdown.status === "overdue");
			display.classList.toggle("is-due-today", countdown.status === "due-today");
			display.classList.toggle("is-completed", countdown.status === "completed");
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
			label.textContent = `${task.eventType || "Assignment"}: ${task.subject}: ${task.taskName} — Due ${date} · ${task.priority} priority`;
			if (task.completed) label.style.textDecoration = "line-through";
			item.append(label, document.createTextNode(" "));

			const countdownDisplay = document.createElement("span");
			countdownDisplay.className = "task-countdown";
			countdownDisplay.dataset.taskId = String(task.id);
			item.append(countdownDisplay);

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
		renderCalendar();
	}

	if (form) {
		const subject = form.querySelector("#subject");
		const taskName = form.querySelector("#task");
		const eventType = form.querySelector("#event-type");
		const deadline = form.querySelector("#deadline");
		const priority = form.querySelector("#priority");
		[subject, taskName, deadline].forEach(input => {
			if (input) input.required = true;
		});

		form.addEventListener("submit", event => {
			event.preventDefault();
			if (!form.reportValidity()) return;
			const newTask = apiAvailable && typeof window.createTask === "function"
				? window.createTask(subject.value.trim(), taskName.value.trim(), deadline.value, priority.value, eventType.value)
				: {
					id: Date.now(), subject: subject.value.trim(), taskName: taskName.value.trim(),
					deadline: deadline.value, priority: priority.value, eventType: eventType.value, completed: false
				};

			if (apiAvailable && typeof window.addTask === "function") {
				window.addTask(newTask);
			} else {
				localTasks.push(newTask);
				saveLocalTasks();
			}
			selectedDate = dateFromKey(newTask.deadline);
			calendarMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
			form.reset();
			renderTasks();
		});
	}

	studyTimerToggle?.addEventListener("click", () => {
		if (typeof window.startStudyTimer !== "function" || typeof window.pauseStudyTimer !== "function") {
			throw new Error("Study timer functions were not loaded from script.js.");
		}

		if (window.isStudyTimerRunning()) {
			window.pauseStudyTimer();
		} else {
			window.startStudyTimer();
		}
		updateStudyTimerDisplay();
	});

	document.querySelector("#calendar-previous")?.addEventListener("click", () => {
		calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1);
		renderCalendar();
	});

	document.querySelector("#calendar-next")?.addEventListener("click", () => {
		calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1);
		renderCalendar();
	});

	window.addEventListener("hashchange", showScreen);
	showScreen();
	renderTasks();
	window.setInterval(updateProgress, 1000);
});
