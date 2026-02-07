const STORAGE_KEY = "hspm_staff_v1";
const SETTINGS_KEY = "hspm_settings_v1";
const PAYWALL_KEY = "hspm_paid_v1";

const roles = [
  "Attending Physician",
  "Resident Physician",
  "Nurse",
  "Charge Nurse",
  "Nurse Practitioner",
  "Physician Assistant",
  "Surgeon",
  "Pharmacist",
  "Radiologist",
  "Lab Technician",
  "Therapist",
  "Administrative Staff"
];

const staffBody = document.getElementById("staffBody");
const addStaffBtn = document.getElementById("addStaffBtn");
const exportBtn = document.getElementById("exportBtn");
const modal = document.getElementById("modal");
const modalTitle = document.getElementById("modalTitle");
const closeModal = document.getElementById("closeModal");
const deleteBtn = document.getElementById("deleteBtn");
const staffForm = document.getElementById("staffForm");
const nameInput = document.getElementById("nameInput");
const roleInput = document.getElementById("roleInput");
const payInput = document.getElementById("payInput");
const startInput = document.getElementById("startInput");
const endInput = document.getElementById("endInput");
const annualHoursInput = document.getElementById("annualHours");
const defaultStartInput = document.getElementById("defaultStart");
const defaultEndInput = document.getElementById("defaultEnd");
const staffCount = document.getElementById("staffCount");
const payrollTotal = document.getElementById("payrollTotal");
const paywall = document.getElementById("paywall");
const paidBtn = document.getElementById("paidBtn");

let staff = loadStaff();
let settings = loadSettings();
let editIndex = null;

function loadStaff() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}

function saveStaff() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(staff));
  renderTable();
}

function loadSettings() {
  const raw = localStorage.getItem(SETTINGS_KEY);
  return raw
    ? JSON.parse(raw)
    : { annualHours: 2080, defaultStart: "08:00", defaultEnd: "17:00" };
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function setPaywall() {
  const paid = localStorage.getItem(PAYWALL_KEY) === "true";
  paywall.classList.toggle("hidden", paid);
}

function hoursBetween(start, end) {
  const startParts = start.split(":").map(Number);
  const endParts = end.split(":").map(Number);
  const startMinutes = startParts[0] * 60 + startParts[1];
  const endMinutes = endParts[0] * 60 + endParts[1];
  const diff = Math.max(0, endMinutes - startMinutes);
  return +(diff / 60).toFixed(2);
}

function formatCurrency(value) {
  return value.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function renderTable() {
  staffBody.innerHTML = "";
  let totalPayroll = 0;

  staff.forEach((person, index) => {
    const hours = hoursBetween(person.shiftStart, person.shiftEnd);
    const hourly = person.annualPay / settings.annualHours;
    const payroll = hourly * hours;
    totalPayroll += payroll;

    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${person.name}</td>
      <td>${person.role}</td>
      <td>${formatCurrency(person.annualPay)}</td>
      <td>${formatCurrency(hourly)}</td>
      <td>${person.shiftStart}</td>
      <td>${person.shiftEnd}</td>
      <td>${hours}</td>
      <td>${formatCurrency(payroll)}</td>
      <td><button class="btn" data-edit="${index}">Edit</button></td>
    `;
    staffBody.appendChild(row);
  });

  staffCount.textContent = staff.length;
  payrollTotal.textContent = formatCurrency(totalPayroll);
}

function openModal(mode, index = null) {
  modal.classList.remove("hidden");
  if (mode === "edit") {
    const person = staff[index];
    editIndex = index;
    modalTitle.textContent = "Edit Staff";
    nameInput.value = person.name;
    roleInput.value = person.role;
    payInput.value = person.annualPay;
    startInput.value = person.shiftStart;
    endInput.value = person.shiftEnd;
    deleteBtn.classList.remove("hidden");
  } else {
    editIndex = null;
    modalTitle.textContent = "Add Staff";
    staffForm.reset();
    payInput.value = 40000;
    startInput.value = settings.defaultStart;
    endInput.value = settings.defaultEnd;
    deleteBtn.classList.add("hidden");
  }
}

function closeModalFn() {
  modal.classList.add("hidden");
}

function exportCsv() {
  const rows = [
    [
      "Name",
      "Role",
      "AnnualPay",
      "ShiftStart",
      "ShiftEnd",
      "Hours",
      "HourlyRate",
      "Payroll"
    ]
  ];

  staff.forEach((person) => {
    const hours = hoursBetween(person.shiftStart, person.shiftEnd);
    const hourly = person.annualPay / settings.annualHours;
    const payroll = hourly * hours;
    rows.push([
      person.name,
      person.role,
      person.annualPay,
      person.shiftStart,
      person.shiftEnd,
      hours,
      hourly.toFixed(2),
      payroll.toFixed(2)
    ]);
  });

  const csv = rows.map((row) => row.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "payroll.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function initRoles() {
  roleInput.innerHTML = "";
  roles.forEach((role) => {
    const option = document.createElement("option");
    option.value = role;
    option.textContent = role;
    roleInput.appendChild(option);
  });
}

addStaffBtn.addEventListener("click", () => openModal("add"));
closeModal.addEventListener("click", closeModalFn);
exportBtn.addEventListener("click", exportCsv);

staffBody.addEventListener("click", (event) => {
  const target = event.target;
  if (target.matches("button[data-edit]")) {
    const index = Number(target.dataset.edit);
    openModal("edit", index);
  }
});

staffForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const annualPay = Number(payInput.value);
  if (annualPay < 40000 || annualPay > 80000) {
    alert("Annual pay must be between $40,000 and $80,000.");
    return;
  }
  const person = {
    name: nameInput.value.trim(),
    role: roleInput.value,
    annualPay,
    shiftStart: startInput.value,
    shiftEnd: endInput.value
  };

  if (editIndex === null) {
    staff.push(person);
  } else {
    staff[editIndex] = person;
  }
  saveStaff();
  closeModalFn();
});

deleteBtn.addEventListener("click", () => {
  if (editIndex !== null) {
    staff.splice(editIndex, 1);
    saveStaff();
    closeModalFn();
  }
});

annualHoursInput.addEventListener("input", () => {
  settings.annualHours = Number(annualHoursInput.value);
  saveSettings();
  renderTable();
});

defaultStartInput.addEventListener("input", () => {
  settings.defaultStart = defaultStartInput.value;
  saveSettings();
});

defaultEndInput.addEventListener("input", () => {
  settings.defaultEnd = defaultEndInput.value;
  saveSettings();
});

paidBtn.addEventListener("click", () => {
  localStorage.setItem(PAYWALL_KEY, "true");
  setPaywall();
});

function init() {
  initRoles();
  annualHoursInput.value = settings.annualHours;
  defaultStartInput.value = settings.defaultStart;
  defaultEndInput.value = settings.defaultEnd;
  setPaywall();
  renderTable();
}

init();
