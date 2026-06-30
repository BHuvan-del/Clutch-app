async function saveTask(taskData) {
  try {
    const { collection, addDoc } = window.firestoreModules;
    const docRef = await addDoc(collection(window.db, "tasks"), {
      description: taskData.description,
      deadline: taskData.deadline,
      riskScore: taskData.riskScore,
      riskLevel: taskData.riskLevel,
      taskType: taskData.taskType,
      estimatedHours: taskData.estimatedHours,
      completed: false,
      createdAt: new Date().toISOString(),
      completedAt: null
    });
    console.log("Task saved:", docRef.id);
    return docRef.id;
  } catch (err) {
    console.error("Save task error:", err);
    return null;
  }
}

async function getAllTasks() {
  try {
    const { collection, getDocs, query, orderBy } = window.firestoreModules;
    const q = query(
      collection(window.db, "tasks"),
      orderBy("createdAt", "desc")
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.error("Get tasks error:", err);
    return [];
  }
}

async function markTaskComplete(taskId) {
  try {
    const { doc, updateDoc } = window.firestoreModules;
    await updateDoc(doc(window.db, "tasks", taskId), {
      completed: true,
      completedAt: new Date().toISOString()
    });
    console.log("Task marked complete:", taskId);
    return true;
  } catch (err) {
    console.error("Complete task error:", err);
    return false;
  }
}

async function getNowTask() {
  const tasks = await getAllTasks();
  const pending = tasks.filter(t => !t.completed);
  
  if (pending.length === 0) return null;

  // Sort by combination of risk score and deadline proximity
  const now = new Date();
  
  const scored = pending.map(task => {
    const deadline = new Date(task.deadline);
    const hoursLeft = (deadline - now) / (1000 * 60 * 60);
    const urgencyScore = hoursLeft < 24 ? 100 : hoursLeft < 48 ? 70 : 40;
    const finalScore = (task.riskScore * 0.6) + (urgencyScore * 0.4);
    return { ...task, finalScore };
  });

  scored.sort((a, b) => b.finalScore - a.finalScore);
  return scored[0];
}