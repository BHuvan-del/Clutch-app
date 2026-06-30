var currentCardId = null;

async function generateAccountabilityCard() {
  if (!currentAnalysis) {
    alert("Analyze a task first.");
    return;
  }

  const taskInput = document.getElementById("taskInput").value.trim();
  const deadline = document.getElementById("deadlineInput").value;

  try {
    const { collection, addDoc } = window.firestoreModules;

    const cardData = {
      taskDescription: taskInput,
      deadline: deadline,
      riskScore: currentAnalysis.riskScore,
      completed: false,
      createdAt: new Date().toISOString(),
      completedAt: null
    };

    const docRef = await addDoc(
      collection(window.db, "accountability_cards"),
      cardData
    );

    currentCardId = docRef.id;
    displayAccountabilityCard(docRef.id, taskInput, deadline);

  } catch (err) {
    console.error("Accountability card error:", err);
    alert("Failed to create card. Try again.");
  }
}

function displayAccountabilityCard(cardId, taskName, deadline) {
  const baseUrl = window.location.origin + window.location.pathname;
  const cardUrl = `${baseUrl}?card=${cardId}`;

  document.getElementById("cardTaskName").textContent = taskName;
  document.getElementById("cardLink").textContent = cardUrl;
  document.getElementById("accountabilityCard").classList.remove("hidden");
}

function copyCardLink() {
  const link = document.getElementById("cardLink").textContent;
  navigator.clipboard.writeText(link).then(() => {
    alert("Link copied! Share it with your accountability buddy.");
  });
}

async function checkForCardView() {
  const params = new URLSearchParams(window.location.search);
  const cardId = params.get("card");

  if (!cardId) return;

  try {
    const { doc, getDocs, collection, query } = window.firestoreModules;
    const { getDoc } = await import(
      "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js"
    );

    const cardRef = doc(window.db, "accountability_cards", cardId);
    const cardSnap = await getDoc(cardRef);

    if (!cardSnap.exists()) {
      showCardView(null);
      return;
    }

    showCardView({ id: cardSnap.id, ...cardSnap.data() });

  } catch (err) {
    console.error("Card view error:", err);
  }
}

function showCardView(card) {
  // Hide main app content
  document.getElementById("nowEngine").classList.add("hidden");
  document.querySelector(".border-t").classList.add("hidden");

  const mainDiv = document.querySelector(".max-w-2xl");

  if (!card) {
    mainDiv.innerHTML = `
      <div class="text-center py-20">
        <p class="text-4xl mb-4">❓</p>
        <h2 class="text-xl font-bold mb-2">Card not found</h2>
        <p class="text-gray-500">This accountability card doesn't exist.</p>
      </div>
    `;
    return;
  }

  const deadline = new Date(card.deadline);
  const isCompleted = card.completed;
  const isPast = deadline < new Date();

  mainDiv.innerHTML = `
    <div class="text-center py-12">
      <p class="text-gray-500 text-sm uppercase tracking-widest mb-2">
        Accountability Card
      </p>
      <h2 class="text-3xl font-bold mb-8">Did they do it?</h2>

      <div class="bg-gray-900 border ${isCompleted ? 'border-green-700' : isPast ? 'border-red-700' : 'border-gray-700'} 
                  rounded-2xl p-8 mb-6 text-left">
        <p class="text-white font-semibold text-lg mb-3">${card.taskDescription}</p>
        <p class="text-gray-500 text-sm mb-4">
          Deadline: ${deadline.toLocaleDateString()} at ${deadline.toLocaleTimeString()}
        </p>
        <div class="flex items-center gap-3">
          <span class="text-sm font-medium">Status:</span>
          <span class="px-3 py-1 rounded-full text-sm font-bold
            ${isCompleted 
              ? 'bg-green-900 text-green-300' 
              : isPast 
                ? 'bg-red-900 text-red-300' 
                : 'bg-yellow-900 text-yellow-300'}">
            ${isCompleted ? '✅ Completed' : isPast ? '❌ Missed' : '⏳ In Progress'}
          </span>
        </div>
        <div class="mt-4 flex items-center gap-2">
          <span class="text-sm text-gray-500">Risk Score:</span>
          <span class="text-orange-400 font-bold">${card.riskScore}%</span>
        </div>
      </div>

      ${!isCompleted ? `
        <p class="text-gray-600 text-sm">
          This page updates automatically when the task is marked complete.
        </p>
      ` : `
        <p class="text-green-400 text-sm">
          🎉 They did it! Task completed successfully.
        </p>
      `}

      <a href="${window.location.pathname}" 
         class="inline-block mt-8 text-orange-500 hover:text-orange-400 text-sm">
        ← Try CLUTCH yourself
      </a>
    </div>
  `;
}