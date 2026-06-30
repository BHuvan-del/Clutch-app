var GOOGLE_CLIENT_ID = "786825760881-v9mqgpqnsld6kdsji2eqr42pnd61urv1.apps.googleusercontent.com";
var accessToken = null;
var calendarEvents = [];

function signInWithGoogle() {
  const client = google.accounts.oauth2.initTokenClient({
    client_id: GOOGLE_CLIENT_ID,
    scope: [
      "https://www.googleapis.com/auth/calendar",
      "https://www.googleapis.com/auth/userinfo.profile",
      "https://www.googleapis.com/auth/userinfo.email"
    ].join(" "),
    callback: async (response) => {
      if (response.error) {
        console.error("Auth error:", response);
        alert("Google sign in failed: " + response.error);
        return;
      }
      accessToken = response.access_token;
      await onSignInSuccess();
    }
  });
  client.requestAccessToken();
}

function signOut() {
  accessToken = null;
  calendarEvents = [];
  document.getElementById("signInBtn").classList.remove("hidden");
  document.getElementById("userInfo").classList.add("hidden");
}

async function onSignInSuccess() {
  // Show connected immediately without waiting for userinfo
  document.getElementById("signInBtn").classList.add("hidden");
  document.getElementById("userInfo").classList.remove("hidden");
  document.getElementById("userInfo").classList.add("flex");
  document.getElementById("userName").textContent = "📅 Calendar connected";

  // Try to get name but don't block on it
  try {
    const userResp = await fetch(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (userResp.ok) {
      const userInfo = await userResp.json();
      const name = userInfo.name || userInfo.email || "Calendar";
      document.getElementById("userName").textContent = `📅 ${name} connected`;
    }
  } catch (err) {
    console.log("Could not fetch user info, continuing anyway");
  }

  // Fetch calendar events
  await fetchCalendarEvents();
}

async function fetchCalendarEvents() {
  if (!accessToken) return [];
  
  try {
    const now = new Date();
    const in48Hours = new Date(now.getTime() + 48 * 60 * 60 * 1000);

    const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?` +
      `timeMin=${now.toISOString()}&` +
      `timeMax=${in48Hours.toISOString()}&` +
      `singleEvents=true&` +
      `orderBy=startTime`;

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    if (!response.ok) {
      console.error("Calendar fetch failed:", response.status);
      return [];
    }

    const data = await response.json();
    calendarEvents = data.items || [];
    console.log(`Fetched ${calendarEvents.length} calendar events`);
    return calendarEvents;
  } catch (err) {
    console.error("Calendar fetch error:", err);
    return [];
  }
}

async function blockFocusTime(taskName, durationHours) {
  if (!accessToken) {
    alert("Please connect Google Calendar first.");
    return null;
  }

  const freeSlot = findFreeSlot(durationHours);

  if (!freeSlot) {
    alert("No free slot found in the next 24 hours.");
    return null;
  }

  const event = {
    summary: `⚡ CLUTCH Focus: ${taskName}`,
    description: "Focus block created by CLUTCH AI",
    start: { dateTime: freeSlot.start.toISOString() },
    end: { dateTime: freeSlot.end.toISOString() },
    colorId: "6"
  };

  try {
    const response = await fetch(
      "https://www.googleapis.com/calendar/v3/calendars/primary/events",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(event)
      }
    );

    const created = await response.json();
    if (created.id) {
      console.log("Calendar event created:", created.id);
      return freeSlot;
    }
    return null;
  } catch (err) {
    console.error("Block focus time error:", err);
    return null;
  }
}

function findFreeSlot(durationHours) {
  const now = new Date();
  now.setMinutes(0, 0, 0);
  now.setHours(now.getHours() + 1);

  const endSearch = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const durationMs = durationHours * 60 * 60 * 1000;
  let current = new Date(now);

  while (current < endSearch) {
    const hour = current.getHours();

    if (hour < 8) {
      current.setHours(8, 0, 0, 0);
      continue;
    }
    if (hour >= 23) {
      current.setDate(current.getDate() + 1);
      current.setHours(8, 0, 0, 0);
      continue;
    }

    const slotEnd = new Date(current.getTime() + durationMs);

    const hasConflict = calendarEvents.some(event => {
      const eventStart = new Date(event.start.dateTime || event.start.date);
      const eventEnd = new Date(event.end.dateTime || event.end.date);
      return current < eventEnd && slotEnd > eventStart;
    });

    if (!hasConflict) {
      return { start: new Date(current), end: slotEnd };
    }

    current.setMinutes(current.getMinutes() + 30);
  }

  return null;
}

function getCalendarContext() {
  if (!calendarEvents || calendarEvents.length === 0) {
    return "No calendar events found in the next 48 hours.";
  }

  return calendarEvents.map(event => {
    const start = new Date(event.start.dateTime || event.start.date);
    const end = new Date(event.end.dateTime || event.end.date);
    return `- ${event.summary}: ${start.toLocaleString()} to ${end.toLocaleTimeString()}`;
  }).join("\n");
}