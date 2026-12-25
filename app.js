const STORAGE = {
  slots: "slimmerikz-slots",
  bookings: "slimmerikz-bookings",
  username: "slimmerikz-admin-username",
  password: "slimmerikz-admin-password"
};

const defaults = [
  ["09:00", "10:30", "13:00", "15:30", "17:00"],
  ["09:30", "11:00", "14:00", "16:00", "18:00"]
];

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function setupSlots() {
  let slots = read(STORAGE.slots, null);
  if (!slots) {
    slots = [];
    for (let i = 1; i <= 14; i++) {
      const date = new Date();
      date.setHours(12, 0, 0, 0);
      date.setDate(date.getDate() + i);
      if (date.getDay() === 0) continue;
      const times = defaults[i % 2];
      times.forEach(time => slots.push({ id: `${date.toISOString().slice(0, 10)}-${time}`, date: date.toISOString().slice(0, 10), time }));
    }
    write(STORAGE.slots, slots);
  }
  return slots;
}

let slots = setupSlots();
let bookings = read(STORAGE.bookings, []);
let selectedDate = "";

const dateOptions = document.querySelector("#date-options");
const timeOptions = document.querySelector("#time-options");
const bookingForm = document.querySelector("#booking-form");
const schoolType = document.querySelector("#school-type");
const schoolLevel = document.querySelector("#school-level");
const schoolSubject = document.querySelector("#school-subject");
const reviewTrack = document.querySelector(".review-track");

if (reviewTrack) {
  const reviews = [...reviewTrack.children];
  reviews.forEach(review => {
    const duplicate = review.cloneNode(true);
    duplicate.setAttribute("aria-hidden", "true");
    reviewTrack.append(duplicate);
  });
  reviewTrack.style.setProperty("--review-shift", `${reviewTrack.children[reviews.length].offsetLeft}px`);
}

const educationOptions = {
  "Middelbare school": {
    levelLabel: "Niveau",
    levels: ["Vmbo basis", "Vmbo kader", "Vmbo gemengde leerweg", "Vmbo theoretische leerweg (mavo)", "Havo", "Vwo"],
    subjects: ["Nederlands", "Engels", "Frans", "Duits", "Spaans", "Wiskunde", "Rekenen", "Natuurkunde", "Scheikunde", "Biologie", "Natuur, leven en technologie (NLT)", "Economie", "Bedrijfseconomie", "Geschiedenis", "Aardrijkskunde", "Maatschappijleer", "Maatschappijwetenschappen", "Informatica", "Latijn", "Grieks", "Techniek", "Tekenen", "Muziek", "CKV"]
  },
  Basisschool: {
    levelLabel: "Groep",
    levels: ["Groep 1", "Groep 2", "Groep 3", "Groep 4", "Groep 5", "Groep 6", "Groep 7", "Groep 8"],
    subjects: ["Rekenen", "Taal", "Spelling", "Schrijven", "Technisch lezen", "Begrijpend lezen", "Woordenschat", "Engels", "Wereldoriëntatie"]
  }
};

function renderEducationOptions() {
  const options = educationOptions[schoolType.value];
  document.querySelector("#level-label").firstChild.textContent = `${options.levelLabel} `;
  schoolLevel.innerHTML = options.levels.map(level => `<option value="${level}">${level}</option>`).join("");
  schoolSubject.innerHTML = options.subjects.map(subject => `<option value="${subject}">${subject}</option>`).join("");
}

schoolType.addEventListener("change", renderEducationOptions);
renderEducationOptions();

function formatDate(dateString) {
  const date = new Date(`${dateString}T12:00:00`);
  return new Intl.DateTimeFormat("nl-NL", { weekday: "short", day: "numeric", month: "short" }).format(date);
}

function renderDates() {
  const dates = [...new Set(slots.map(slot => slot.date))].sort();
  dateOptions.innerHTML = "";
  if (!dates.length) {
    dateOptions.innerHTML = '<p class="empty-state">Er zijn nog geen beschikbare dagen.</p>';
    timeOptions.innerHTML = "";
    return;
  }
  selectedDate = dates.includes(selectedDate) ? selectedDate : dates[0];
  dates.slice(0, 5).forEach((date, index) => {
    const [weekday, rest] = formatDate(date).split(/(?= \d)/);
    dateOptions.insertAdjacentHTML("beforeend", `
      <input id="date-${index}" type="radio" name="date" value="${date}" ${date === selectedDate ? "checked" : ""}>
      <label for="date-${index}">
        <span><small>${weekday}</small>${rest}</span>
      </label>
    `);
  });
  renderTimes();
}

function renderTimes() {
  const used = new Set(bookings.filter(item => item.status !== "geannuleerd").map(item => `${item.date}-${item.time}`));
  const available = slots.filter(slot => slot.date === selectedDate);
  timeOptions.innerHTML = "";
  if (!available.length) {
    timeOptions.innerHTML = '<p class="empty-state">Geen tijden op deze dag.</p>';
    return;
  }
  available.forEach((slot, index) => {
    const booked = used.has(`${slot.date}-${slot.time}`);
    timeOptions.insertAdjacentHTML("beforeend", `
      <input id="time-${index}" type="radio" name="time" value="${slot.time}" ${index === 0 && !booked ? "checked" : ""} ${booked ? "disabled" : ""}>
      <label class="${booked ? "booked" : ""}" for="time-${index}">${slot.time}</label>
    `);
  });
}

dateOptions.addEventListener("change", event => {
  selectedDate = event.target.value;
  renderTimes();
});

document.querySelectorAll("[data-school-type]").forEach(link => {
  link.addEventListener("click", () => {
    schoolType.value = link.dataset.schoolType;
    renderEducationOptions();
  });
});

bookingForm.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(bookingForm);
  const time = data.get("time");
  if (!time) return;
  const used = bookings.some(item => item.status !== "geannuleerd" && item.date === selectedDate && item.time === time);
  if (used) {
    alert("Dit tijdstip is zojuist geboekt. Kies een ander moment.");
    renderTimes();
    return;
  }
  const booking = {
    id: crypto.randomUUID(),
    schoolType: data.get("schoolType"),
    level: data.get("level"),
    subject: data.get("subject"),
    date: selectedDate,
    time,
    name: data.get("name"),
    email: data.get("email"),
    status: "nieuw",
    createdAt: new Date().toISOString()
  };
  bookings.unshift(booking);
  write(STORAGE.bookings, bookings);
  bookingForm.hidden = true;
  const success = document.querySelector("#booking-success");
  success.hidden = false;
  document.querySelector("#success-detail").textContent =
    `${booking.subject} (${booking.schoolType}, ${booking.level}) op ${formatDate(booking.date)} om ${booking.time}. Je afspraak wordt nu in het beheeroverzicht opgeslagen.`;
  renderAdmin();
});

document.querySelector("#new-booking").addEventListener("click", () => {
  bookingForm.reset();
  renderEducationOptions();
  bookingForm.hidden = false;
  document.querySelector("#booking-success").hidden = true;
  renderDates();
});

const menuButton = document.querySelector(".menu-button");
const navLinks = document.querySelector("#nav-links");
menuButton.addEventListener("click", () => {
  const open = navLinks.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(open));
});
navLinks.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  navLinks.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
}));

document.querySelector("#year").textContent = new Date().getFullYear();

const dialog = document.querySelector("#admin-dialog");
const loginSection = document.querySelector("#admin-login");
const panelSection = document.querySelector("#admin-panel");

document.querySelector("#open-admin").addEventListener("click", () => {
  dialog.showModal();
  const passwordSaved = localStorage.getItem(STORAGE.password);
  document.querySelector("#confirm-password-wrap").hidden = Boolean(passwordSaved);
  document.querySelector("#admin-password-confirm").required = !passwordSaved;
  document.querySelector("#login-button").textContent = passwordSaved ? "Inloggen" : "Beveiligd account aanmaken";
  document.querySelector("#admin-message").textContent = "";
});
document.querySelector("#close-admin").addEventListener("click", () => dialog.close());

document.querySelector("#login-form").addEventListener("submit", event => {
  event.preventDefault();
  const username = document.querySelector("#admin-username").value.trim();
  const password = document.querySelector("#admin-password").value;
  const passwordSaved = localStorage.getItem(STORAGE.password);

  if (username !== "ss") {
    document.querySelector("#admin-message").textContent = "Gebruikersnaam niet juist.";
    return;
  }

  if (!passwordSaved) {
    const confirmation = document.querySelector("#admin-password-confirm").value;
    if (password !== confirmation) {
      document.querySelector("#admin-message").textContent = "De wachtwoorden komen niet overeen.";
      return;
    }
    localStorage.setItem(STORAGE.username, username);
    localStorage.setItem(STORAGE.password, password);
  } else if (password !== passwordSaved) {
    document.querySelector("#admin-message").textContent = "Wachtwoord niet juist.";
    return;
  }
  loginSection.hidden = true;
  panelSection.hidden = false;
  document.querySelector("#admin-password").value = "";
  document.querySelector("#admin-password-confirm").value = "";
  renderAdmin();
});

document.querySelector("#admin-lock").addEventListener("click", () => {
  panelSection.hidden = true;
  loginSection.hidden = false;
  document.querySelector("#admin-message").textContent = "";
});

document.querySelectorAll("[data-admin-tab]").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-admin-tab]").forEach(tab => tab.classList.remove("active"));
    button.classList.add("active");
    document.querySelector("#admin-inbox").hidden = button.dataset.adminTab !== "inbox";
    document.querySelector("#admin-bookings").hidden = button.dataset.adminTab !== "bookings";
    document.querySelector("#admin-slots").hidden = button.dataset.adminTab !== "slots";
  });
});

function renderAdmin() {
  const container = document.querySelector("#admin-bookings");
  const inbox = document.querySelector("#admin-inbox");
  container.innerHTML = "";
  inbox.innerHTML = "";
  document.querySelector("#booking-count").textContent = bookings.filter(item => item.status !== "geannuleerd").length;
  document.querySelector("#inbox-count").textContent = bookings.filter(item => item.status === "nieuw").length;
  const inboxItems = bookings.filter(item => item.status === "nieuw");
  if (!inboxItems.length) {
    inbox.innerHTML = '<div class="empty-state">Je inbox is leeg. Nieuwe aanmeldingen verschijnen hier.</div>';
  } else {
    inboxItems.forEach(item => {
      inbox.insertAdjacentHTML("beforeend", `
        <div class="booking-row">
          <div>
            <strong>${escapeHtml(item.name)} · ${escapeHtml(item.subject)}</strong>
            <p>${escapeHtml(item.schoolType || "Schooltype niet opgegeven")} · ${escapeHtml(item.level || "Niveau niet opgegeven")} · ${formatDate(item.date)} om ${item.time} · ${escapeHtml(item.email)} · nieuwe aanvraag</p>
          </div>
          <div class="row-actions">
            <button type="button" data-confirm="${item.id}">Bevestigen</button>
            <button type="button" data-cancel="${item.id}">Annuleren</button>
          </div>
        </div>
      `);
    });
  }
  if (!bookings.length) {
    container.innerHTML = '<div class="empty-state">Nog geen afspraken.</div>';
  } else {
    bookings.forEach(item => {
      container.insertAdjacentHTML("beforeend", `
        <div class="booking-row">
          <div>
            <strong>${escapeHtml(item.name)} · ${escapeHtml(item.subject)}</strong>
            <p>${escapeHtml(item.schoolType || "Schooltype niet opgegeven")} · ${escapeHtml(item.level || "Niveau niet opgegeven")} · ${formatDate(item.date)} om ${item.time} · ${escapeHtml(item.email)} · ${item.status}</p>
          </div>
          <div class="row-actions">
            ${item.status !== "geannuleerd" ? `<button type="button" data-cancel="${item.id}">Annuleren</button>` : ""}
            ${item.status === "nieuw" ? `<button type="button" data-confirm="${item.id}">Bevestigen</button>` : ""}
          </div>
        </div>
      `);
    });
  }
  renderSlotAdmin();
}

function renderSlotAdmin() {
  const list = document.querySelector("#slot-list");
  list.innerHTML = "";
  if (!slots.length) {
    list.innerHTML = '<div class="empty-state">Geen beschikbare tijden ingesteld.</div>';
  } else {
    [...slots].sort((a,b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)).forEach(slot => {
      list.insertAdjacentHTML("beforeend", `
        <div class="slot-row">
          <div><strong>${formatDate(slot.date)}</strong><p>${slot.time}</p></div>
          <div class="row-actions"><button type="button" data-delete-slot="${slot.id}">Verwijderen</button></div>
        </div>
      `);
    });
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[char]);
}

function handleAdminBookingAction(event) {
  const confirmId = event.target.dataset.confirm;
  const cancelId = event.target.dataset.cancel;
  if (confirmId) {
    const item = bookings.find(booking => booking.id === confirmId);
    if (item) item.status = "bevestigd";
  }
  if (cancelId) {
    const item = bookings.find(booking => booking.id === cancelId);
    if (item) item.status = "geannuleerd";
  }
  if (confirmId || cancelId) {
    write(STORAGE.bookings, bookings);
    renderDates();
    renderAdmin();
  }
}

document.querySelector("#admin-bookings").addEventListener("click", handleAdminBookingAction);
document.querySelector("#admin-inbox").addEventListener("click", handleAdminBookingAction);

document.querySelector("#slot-form").addEventListener("submit", event => {
  event.preventDefault();
  const date = document.querySelector("#slot-date").value;
  const time = document.querySelector("#slot-time").value;
  if (!date || !time) return;
  const id = `${date}-${time}`;
  if (!slots.some(slot => slot.id === id)) slots.push({ id, date, time });
  write(STORAGE.slots, slots);
  event.target.reset();
  renderDates();
  renderAdmin();
});

document.querySelector("#slot-list").addEventListener("click", event => {
  const id = event.target.dataset.deleteSlot;
  if (!id) return;
  slots = slots.filter(slot => slot.id !== id);
  write(STORAGE.slots, slots);
  renderDates();
  renderAdmin();
});

renderDates();
