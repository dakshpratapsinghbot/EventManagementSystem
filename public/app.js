const eventsApi = "/api/events";
const authApi = "/api/auth";

const authSection = document.getElementById("authSection");
const authForm = document.getElementById("authForm");
const authSubmit = document.getElementById("authSubmit");
const authMessage = document.getElementById("authMessage");
const createEventForm = document.getElementById("createEventForm");
const createMessage = document.getElementById("createMessage");
const eventsContainer = document.getElementById("eventsContainer");
const refreshButton = document.getElementById("refreshEvents");
const eventCardTemplate = document.getElementById("eventCardTemplate");
const adminPanel = document.getElementById("adminPanel");
const sessionLabel = document.getElementById("sessionLabel");
const sessionName = document.getElementById("sessionName");
const logoutButton = document.getElementById("logoutButton");

let currentRole = "user";
let authMode = "login";
let session = JSON.parse(localStorage.getItem("eventHubSession") || "null");

function authHeaders() {
  return session?.token ? { Authorization: `Bearer ${session.token}` } : {};
}

function setMessage(element, message, type = "error") {
  element.textContent = message;
  element.dataset.type = type;
}

function updateAuthControls() {
  document.querySelectorAll("[data-role-tab]").forEach((button) => {
    button.classList.toggle("active", button.dataset.roleTab === currentRole);
  });

  document.querySelectorAll("[data-auth-mode]").forEach((button) => {
    button.classList.toggle("active", button.dataset.authMode === authMode);
  });

  document.querySelectorAll(".signup-only").forEach((element) => {
    element.classList.toggle("hidden", authMode !== "signup");
  });

  document.querySelector(".admin-code").classList.toggle(
    "hidden",
    authMode !== "signup" || currentRole !== "admin"
  );

  const roleLabel = currentRole === "admin" ? "Admin" : "Student";
  authSubmit.textContent = `${authMode === "signup" ? "Signup" : "Login"} as ${roleLabel}`;
}

function updateSessionUI() {
  const user = session?.user;
  const isAdmin = user?.role === "admin";

  authSection.classList.toggle("hidden", Boolean(user));
  adminPanel.classList.toggle("hidden", !isAdmin);
  logoutButton.classList.toggle("hidden", !user);
  sessionLabel.textContent = user ? `${user.role} workspace` : "Browsing as guest";
  sessionName.textContent = user ? user.name : "Sign in to register or manage events";
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}

async function fetchEvents() {
  try {
    const events = await requestJson(eventsApi);
    renderEvents(events);
  } catch (error) {
    showError("Unable to load events. Check the server and database connection.");
  }
}

function showError(message) {
  eventsContainer.innerHTML = `<div class="error-message">${message}</div>`;
}

function formatDateParts(dateValue) {
  const date = new Date(dateValue);
  return {
    month: date.toLocaleString(undefined, { month: "short" }),
    day: date.toLocaleString(undefined, { day: "2-digit" }),
    time: date.toLocaleString(undefined, {
      weekday: "short",
      hour: "numeric",
      minute: "2-digit",
    }),
  };
}

function renderEvents(events) {
  if (!events.length) {
    eventsContainer.innerHTML = "<p class=\"empty-state\">No events yet. Admins can create the first one.</p>";
    return;
  }

  eventsContainer.innerHTML = "";

  events.forEach((event) => {
    const clone = eventCardTemplate.content.cloneNode(true);
    const dateParts = formatDateParts(event.date);
    const messageBox = clone.querySelector(".message");
    const registerButton = clone.querySelector(".register-event");
    const deleteButton = clone.querySelector(".delete-event");
    const isRegistered = session?.user && event.participants.some((p) => p.email === session.user.email);
    const isFull = event.participants.length >= event.capacity;

    clone.querySelector(".event-month").textContent = dateParts.month;
    clone.querySelector(".event-day").textContent = dateParts.day;
    clone.querySelector(".event-title").textContent = event.title;
    clone.querySelector(".event-description").textContent = event.description;
    clone.querySelector(".event-location").textContent = event.location;
    clone.querySelector(".event-time").textContent = dateParts.time;
    clone.querySelector(".event-capacity").textContent = event.capacity;
    clone.querySelector(".event-registered").textContent = event.participants.length;

    if (!session?.user) {
      registerButton.textContent = "Login to Register";
    } else if (isRegistered) {
      registerButton.textContent = "Registered";
      registerButton.disabled = true;
    } else if (isFull) {
      registerButton.textContent = "Full";
      registerButton.disabled = true;
    }

    registerButton.addEventListener("click", async () => {
      if (!session?.user) {
        setMessage(messageBox, "Please login as a student or admin first.");
        return;
      }

      try {
        await requestJson(`${eventsApi}/${event._id}/register`, { method: "POST", body: "{}" });
        setMessage(messageBox, "Registered successfully.", "success");
        fetchEvents();
      } catch (error) {
        setMessage(messageBox, error.message);
      }
    });

    if (session?.user?.role === "admin") {
      deleteButton.classList.remove("hidden");
      deleteButton.addEventListener("click", async () => {
        if (!confirm(`Delete event "${event.title}"?`)) {
          return;
        }

        try {
          await requestJson(`${eventsApi}/${event._id}`, { method: "DELETE" });
          fetchEvents();
        } catch (error) {
          setMessage(messageBox, error.message);
        }
      });
    }

    eventsContainer.appendChild(clone);
  });
}

document.querySelectorAll("[data-role-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    currentRole = button.dataset.roleTab;
    authMessage.textContent = "";
    updateAuthControls();
  });
});

document.querySelectorAll("[data-auth-mode]").forEach((button) => {
  button.addEventListener("click", () => {
    authMode = button.dataset.authMode;
    authForm.reset();
    authMessage.textContent = "";
    updateAuthControls();
  });
});

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(authForm);
  const endpoint = authMode === "signup" ? "signup" : "login";
  const payload = {
    role: currentRole,
    email: formData.get("email").trim(),
    password: formData.get("password"),
  };

  if (authMode === "signup") {
    payload.name = formData.get("name").trim();
    payload.adminCode = formData.get("adminCode");
  }

  try {
    session = await requestJson(`${authApi}/${endpoint}`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    localStorage.setItem("eventHubSession", JSON.stringify(session));
    authForm.reset();
    setMessage(authMessage, "Welcome in.", "success");
    updateSessionUI();
    fetchEvents();
  } catch (error) {
    setMessage(authMessage, error.message);
  }
});

createEventForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(createEventForm);
  const payload = {
    title: formData.get("title").trim(),
    description: formData.get("description").trim(),
    location: formData.get("location").trim(),
    date: formData.get("date"),
    capacity: Number(formData.get("capacity")),
  };

  try {
    await requestJson(eventsApi, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    createEventForm.reset();
    setMessage(createMessage, "Event created.", "success");
    fetchEvents();
  } catch (error) {
    setMessage(createMessage, error.message);
  }
});

logoutButton.addEventListener("click", () => {
  session = null;
  localStorage.removeItem("eventHubSession");
  updateSessionUI();
  fetchEvents();
});

refreshButton.addEventListener("click", fetchEvents);
updateAuthControls();
updateSessionUI();
fetchEvents();
