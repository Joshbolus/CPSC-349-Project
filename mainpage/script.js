// ================================
// Student Study Planner Logic
// Isabel Gargallo
// ================================

// Task Storage
let tasks = [];
let studyTimer = {
    elapsedMilliseconds: 0,
    startedAt: null
};

/*
================================
Task Object Creation
================================
*/
function createTask(subject, taskName, deadline, priority, eventType = "Assignment") {
    return {
        id: Date.now(),
        subject: subject,
        taskName: taskName,
        deadline: deadline,
        priority: priority,
        eventType: eventType,
        completed: false
    };
}

/*
================================
Add Task
================================
*/
function addTask(task) {
    tasks.push(task);
    saveTasks();
}

/*
================================
Delete Task
================================
*/
function deleteTask(taskId) {
    tasks = tasks.filter(task => task.id !== taskId);
    saveTasks();
}

/*
================================
Mark Task Complete
================================
*/
function completeTask(taskId) {
    const task = tasks.find(task => task.id === taskId);

    if (task && !task.completed) {
        task.completed = true;
        saveTasks();
    }
}

/*
================================
Get All Tasks
================================
*/
function getTasks() {
    return tasks;
}

/*
================================
Sort Tasks By Deadline
================================
*/
function sortTasksByDeadline() {
    return [...tasks].sort((a, b) =>
        new Date(a.deadline) - new Date(b.deadline)
    );
}

/*
================================
Filter Tasks By Priority
================================
*/
function getTasksByPriority(priority) {
    return tasks.filter(task =>
        task.priority === priority
    );
}

/*
================================
Count Completed Tasks
================================
*/
function getCompletedTasksCount() {
    return tasks.filter(task =>
        task.completed
    ).length;
}

/*
================================
Count Remaining Tasks
================================
*/
function getRemainingTasksCount() {
    return tasks.filter(task =>
        !task.completed
    ).length;
}

/*
================================
Calculate Progress Percentage
================================
*/
function calculateProgress() {

    if (tasks.length === 0) {
        return 0;
    }

    const completed = getCompletedTasksCount();

    return Math.round(
        (completed / tasks.length) * 100
    );
}

function startStudyTimer(now = Date.now()) {
    if (studyTimer.startedAt !== null) {
        return;
    }

    studyTimer.startedAt = now;
    saveStudyTimer();
}

function pauseStudyTimer(now = Date.now()) {
    if (studyTimer.startedAt === null) {
        return;
    }

    studyTimer.elapsedMilliseconds += Math.max(0, now - studyTimer.startedAt);
    studyTimer.startedAt = null;
    saveStudyTimer();
}

function isStudyTimerRunning() {
    return studyTimer.startedAt !== null;
}

function getStudyTimerMilliseconds(now = Date.now()) {
    const runningMilliseconds = studyTimer.startedAt === null
        ? 0
        : Math.max(0, now - studyTimer.startedAt);
    return studyTimer.elapsedMilliseconds + runningMilliseconds;
}

function calculateStudySeconds(now = Date.now()) {
    return Math.floor(getStudyTimerMilliseconds(now) / 1000);
}

function calculateHoursStudied() {
    return getStudyTimerMilliseconds() / 3600000;
}

/*
================================
Find Upcoming Deadlines
================================
*/
function getUpcomingDeadlines() {

    const today = new Date();

    return tasks.filter(task =>
        new Date(task.deadline) >= today
    );
}

/*
================================
Local Storage Save
================================
*/
function saveTasks() {
    localStorage.setItem(
        "studyPlannerTasks",
        JSON.stringify(tasks)
    );
}

function saveStudyTimer() {
    localStorage.setItem("studyPlannerStudyTimer", JSON.stringify(studyTimer));
}

/*
================================
Local Storage Load
================================
*/
function loadTasks() {

    const savedTasks =
        localStorage.getItem("studyPlannerTasks");

    if (savedTasks) {
        tasks = JSON.parse(savedTasks);
    }
}

function loadStudyTimer() {
    const savedTimer = localStorage.getItem("studyPlannerStudyTimer");
    if (!savedTimer) {
        return;
    }

    const parsedTimer = JSON.parse(savedTimer);
    if (
        !parsedTimer ||
        !Number.isFinite(parsedTimer.elapsedMilliseconds) ||
        parsedTimer.elapsedMilliseconds < 0 ||
        (parsedTimer.startedAt !== null &&
            (!Number.isFinite(parsedTimer.startedAt) || parsedTimer.startedAt < 0))
    ) {
        throw new Error("Saved study timer data is invalid.");
    }

    studyTimer = {
        elapsedMilliseconds: parsedTimer.elapsedMilliseconds,
        startedAt: parsedTimer.startedAt
    };
}

/*
================================
Application Startup
================================
*/
loadTasks();
loadStudyTimer();