// ================================
// Student Study Planner Logic
// Isabel Gargallo
// ================================

// Task Storage
let tasks = [];

/*
================================
Task Object Creation
================================
*/
function createTask(subject, taskName, deadline, priority) {
    return {
        id: Date.now(),
        subject: subject,
        taskName: taskName,
        deadline: deadline,
        priority: priority,
        completed: false,
        startedAt: Date.now()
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
        task.completedAt = Date.now();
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

function getTaskStudySeconds(task, now = Date.now()) {
    if (!Number.isFinite(task.startedAt)) {
        return 0;
    }

    const endTime = task.completed ? task.completedAt : now;
    if (!Number.isFinite(endTime)) {
        return 0;
    }

    return Math.max(0, Math.floor((endTime - task.startedAt) / 1000));
}

function calculateStudySeconds(now = Date.now()) {
    return tasks.reduce(
        (total, task) => total + getTaskStudySeconds(task, now),
        0
    );
}

function calculateHoursStudied() {
    return calculateStudySeconds() / 3600;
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

/*
================================
Application Startup
================================
*/
loadTasks();