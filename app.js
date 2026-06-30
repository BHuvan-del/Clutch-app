let currentAnalysis = null;
let currentTaskId = null;
let nowTaskId = null;

// Load NOW engine on startup
window.addEventListener('load', async () => {
  await checkForCardView();
  await loadNowEngine();
});

async function loadNowEngine() {
  document.getElementById("nowLoading").classList.remove("hidden");
  document.getElementById("nowCard").classList.add("hidden");
  document.getElementById("nowEmpty").classList.add("hidden");

  try {
    const nowTask = await getNowTask();
    document.getElementById("nowLoading").classList.add("hidden");

    if (!nowTask) {
      document.getElementById("nowEmpty").classList.remove("hidden");
      return;
    }

    nowTaskId = nowTask.id;
    const deadline = new Date(nowTask.deadline);
    const hoursLeft = Math.round((deadline - new Date()) / (1000 * 60 * 60));

    document.getElementById("nowTaskDesc").textContent = nowTask.description;
    document.getElementById("nowDeadline").textContent =
      `Due ${deadline.toLocaleDateString()} · ${hoursLeft} hours left`;

    const badge = document.getElementById("nowRiskBadge");
    const score = nowTask.riskScore;
    if (score >= 75) {
      badge.className = "ml-4 px-3 py-1 rounded-full text-sm font-bold bg-red-900 text-red-300";
    } else if (score >= 50) {
      badge.className = "ml-4 px-3 py-1 rounded-full text-sm font-bold bg-yellow-900 text-yellow-300";
    } else {
      badge.className = "ml-4 px-3 py-1 rounded-full text-sm font-bold bg-green-900 text-green-300";
    }
    badge.textContent = `${score}% risk`;

    document.getElementById("nowAction").textContent =
      `→ Start with: ${nowTask.reversePlan?.[0]?.action || "Break this into smaller steps"}`;

    document.getElementById("nowCard").classList.remove("hidden");

  } catch (err) {
    console.error("NOW engine error:", err);
    document.getElementById("nowLoading").classList.add("hidden");
    document.getElementById("nowEmpty").classList.remove("hidden");
  }
}

async function handleNowStart() {
  if (nowTaskId) {
    const tasks = await getAllTasks();
    const task = tasks.find(t => t.id === nowTaskId);
    if (task) {
      currentAnalysis = task;
      document.getElementById("taskInput").value = task.description || "";
      await startForMe();
    }
  }
}

async function handleNowComplete() {
  if (nowTaskId) {
    await markTaskComplete(nowTaskId);
    await loadNowEngine();
  }
}

async function analyzeTask() {
  const taskInput = document.getElementById("taskInput").value.trim();
  const deadline = document.getElementById("deadlineInput").value;

  if (!taskInput) {
    alert("Please describe your task first.");
    return;
  }
  if (!deadline) {
    alert("Please set a deadline.");
    return;
  }

  document.getElementById("loadingState").classList.remove("hidden");
  document.getElementById("outputSection").classList.add("hidden");

  try {
    const analysis = await getRiskAndPlan(taskInput, deadline);
    currentAnalysis = analysis;

    // Save to Firebase
    const taskId = await saveTask({
      description: taskInput,
      deadline: deadline,
      riskScore: analysis.riskScore,
      riskLevel: analysis.riskLevel,
      taskType: analysis.taskType,
      estimatedHours: analysis.estimatedHours,
      reversePlan: analysis.reversePlan
    });
    currentTaskId = taskId;

    displayAnalysis(analysis);

    // Refresh NOW engine
    await loadNowEngine();

  } catch (err) {
    console.error(err);
    alert("Something went wrong. Check your API key and try again.\n\n" + err.message);
  } finally {
    document.getElementById("loadingState").classList.add("hidden");
  }
}

function displayAnalysis(analysis) {
  const riskCard = document.getElementById("riskCard");
  const score = analysis.riskScore;

  let borderColor, scoreColor;
  if (score >= 75) {
    borderColor = "border-red-700";
    scoreColor = "text-red-500";
  } else if (score >= 50) {
    borderColor = "border-yellow-600";
    scoreColor = "text-yellow-400";
  } else {
    borderColor = "border-green-700";
    scoreColor = "text-green-400";
  }

  riskCard.className = `rounded-2xl p-6 mb-6 border bg-gray-900 ${borderColor}`;
  document.getElementById("riskScore").className = `text-4xl font-bold ${scoreColor}`;
  document.getElementById("riskScore").textContent = `${score}%`;

  const reasonsDiv = document.getElementById("riskReasons");
  reasonsDiv.innerHTML = analysis.riskReasons
    .map(r => `
      <div class="flex items-start gap-2 text-sm text-gray-400">
        <span class="text-orange-500 mt-0.5">→</span>
        <span>${r}</span>
      </div>
    `).join("");

  const planDiv = document.getElementById("reversePlan");
  planDiv.innerHTML = analysis.reversePlan
    .map(step => `
      <div class="flex gap-4 items-start p-4 bg-gray-800 rounded-xl">
        <div class="text-orange-500 font-bold text-sm min-w-[60px]">
          ${step.day}
        </div>
        <div class="flex-1">
          <div class="font-medium text-white">${step.action}</div>
          <div class="text-xs text-gray-500 mt-1">
            ${step.duration} · ${step.checkpoint}
          </div>
        </div>
      </div>
    `).join("");

  const adviceDiv = document.createElement("div");
  adviceDiv.className = "mt-4 text-sm text-orange-400 italic";
  adviceDiv.textContent = `💡 ${analysis.startAdvice}`;
  planDiv.appendChild(adviceDiv);

  if (score >= 70) {
    document.getElementById("startForMeSection").classList.remove("hidden");
  } else {
    document.getElementById("startForMeSection").classList.add("hidden");
  }

  document.getElementById("outputSection").classList.remove("hidden");
  showCalendarBlock();
  document.getElementById("accountabilitySection").classList.remove("hidden");
  loadTaskList();
}

async function loadTaskList() {
  const tasks = await getAllTasks();
  const taskListDiv = document.getElementById("taskList");

  if (tasks.length === 0) {
    taskListDiv.innerHTML = `<p class="text-gray-600 text-sm">No tasks yet.</p>`;
    return;
  }

  taskListDiv.innerHTML = tasks.map(task => {
    const deadline = new Date(task.deadline);
    const score = task.riskScore;
    const scoreColor = score >= 75 ? "text-red-400" :
      score >= 50 ? "text-yellow-400" : "text-green-400";

    return `
      <div class="flex items-center justify-between p-4 bg-gray-900 
                  rounded-xl border border-gray-800 
                  ${task.completed ? 'opacity-40' : ''}">
        <div class="flex-1">
          <p class="text-sm font-medium text-white ${task.completed ? 'line-through' : ''}">
            ${task.description.substring(0, 60)}${task.description.length > 60 ? '...' : ''}
          </p>
          <p class="text-xs text-gray-600 mt-1">
            Due ${deadline.toLocaleDateString()}
          </p>
        </div>
        <div class="flex items-center gap-3 ml-4">
          <span class="text-sm font-bold ${scoreColor}">${score}%</span>
          ${!task.completed ? `
            <button onclick="completeTask('${task.id}')"
              class="text-xs text-gray-500 hover:text-green-400 transition-all">
              ✓
            </button>
          ` : ''}
        </div>
      </div>
    `;
  }).join("");
}

async function completeTask(taskId) {
  await markTaskComplete(taskId);
  await loadTaskList();
  await loadNowEngine();
}

async function startForMe() {
  if (!currentAnalysis) return;

  const taskInput = document.getElementById("taskInput").value.trim()
    || currentAnalysis.description
    || "";

  const btn = document.querySelector("#startForMeSection button");
  if (btn) {
    btn.textContent = "Generating your head start...";
    btn.disabled = true;
  }

  try {
    const draft = await getStarterDraft(taskInput, currentAnalysis.taskType);
    document.getElementById("draftContent").textContent = draft;
    document.getElementById("draftOutput").classList.remove("hidden");
  } catch (err) {
    alert("Draft generation failed. Try again.\n\n" + err.message);
  } finally {
    if (btn) {
      btn.textContent = "⚡ Start For Me — Generate First Draft";
      btn.disabled = false;
    }
  }
}

function copyDraft() {
  const content = document.getElementById("draftContent").textContent;
  navigator.clipboard.writeText(content).then(() => {
    alert("Copied to clipboard!");
  });
}

function showCalendarBlock() {
  if (typeof accessToken !== 'undefined' && accessToken) {
    document.getElementById("calendarSection").classList.remove("hidden");
  }
}

async function handleCalendarBlock() {
  const taskInput = document.getElementById("taskInput").value.trim();
  const hours = currentAnalysis ? currentAnalysis.estimatedHours : 2;
  const btn = document.querySelector("#calendarSection button");

  btn.textContent = "Finding best slot...";
  btn.disabled = true;

  try {
    const slot = await blockFocusTime(taskInput, Math.min(hours, 3));
    if (slot) {
      const confirmDiv = document.getElementById("calendarConfirm");
      confirmDiv.classList.remove("hidden");
      confirmDiv.textContent =
        `✅ Focus block booked: ${slot.start.toLocaleString()} — ${slot.end.toLocaleTimeString()}`;
    }
  } catch (err) {
    alert("Calendar booking failed: " + err.message);
  } finally {
    btn.textContent = "📅 Block Focus Time on Google Calendar";
    btn.disabled = false;
  }
}