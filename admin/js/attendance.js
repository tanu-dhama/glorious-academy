
// ==========================================
// GLORIOUS ACADEMY - ATTENDANCE MANAGEMENT
// ==========================================

const attendancePageToken = localStorage.getItem("adminToken");

let attendancePageStudents = [];
let attendancePageClassId = "";
let attendancePageDate = "";

const attendanceClassSelect = document.getElementById("attendanceClass");
const attendanceDateInput = document.getElementById("attendanceDate");
const attendanceTableBody = document.getElementById("attendanceTableBody");
const attendanceMessageBox = document.getElementById("attendanceMessage");

const attendanceStatusOptions = [
    { value: "present", label: "Present" },
    { value: "absent", label: "Absent" },
    { value: "late", label: "Late" },
    { value: "leave", label: "Leave" }
];

// ==========================================
// MESSAGE
// ==========================================

function showAttendanceMessage(message, type = "success") {
    attendanceMessageBox.textContent = message;
    attendanceMessageBox.className = `form-message ${type}`;
}

function clearAttendanceMessage() {
    attendanceMessageBox.textContent = "";
    attendanceMessageBox.className = "form-message";
}

// ==========================================
// DATE
// ==========================================

function getAttendanceToday() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// ==========================================
// API REQUEST
// ==========================================

async function attendanceApiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${attendancePageToken}`,
            ...(options.headers || {})
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || data.error || "Something went wrong.");
    }

    return data;
}

// ==========================================
// LOAD CLASSES
// ==========================================

async function loadAttendanceClasses() {
    attendanceClassSelect.innerHTML =
        '<option value="">Loading classes...</option>';

    try {
        const data = await attendanceApiRequest(
            `${API_BASE_URL}/classes`
        );

        const classes = Array.isArray(data.classes)
            ? data.classes
            : [];

        attendanceClassSelect.innerHTML =
            '<option value="">Select Class</option>';

        if (classes.length === 0) {
            attendanceClassSelect.innerHTML =
                '<option value="">No classes found</option>';

            showAttendanceMessage("No classes found. Please add a class first.", "error");
            return;
        }

        classes.forEach((schoolClass) => {
            const option = document.createElement("option");

            option.value = schoolClass.id;
            option.textContent =
                `${schoolClass.class_name} - Section ${schoolClass.section}`;

            attendanceClassSelect.appendChild(option);
        });

        // Automatically select the first class
        attendanceClassSelect.value = classes[0].id;

        clearAttendanceMessage();
        await loadAttendanceStudents();

    } catch (error) {
        console.error("Attendance classes error:", error);

        attendanceClassSelect.innerHTML =
            '<option value="">Unable to load classes</option>';

        showAttendanceMessage(
            error.message || "Unable to load classes. Please refresh the page.",
            "error"
        );
    }
}

// ==========================================
// LOAD STUDENTS FOR SELECTED CLASS AND DATE
// ==========================================

async function loadAttendanceStudents() {
    const classId = attendanceClassSelect.value;
    const attendanceDate = attendanceDateInput.value;

    if (!classId) {
        showAttendanceMessage("Please select a class.", "error");
        return;
    }

    if (!attendanceDate) {
        showAttendanceMessage("Please select an attendance date.", "error");
        return;
    }

    attendancePageClassId = classId;
    attendancePageDate = attendanceDate;

    attendanceTableBody.innerHTML = `
        <tr>
            <td colspan="4" class="empty-message">Loading students...</td>
        </tr>
    `;

    document.getElementById("saveAttendanceBtn").disabled = true;
    clearAttendanceMessage();

    try {
        const data = await attendanceApiRequest(
            `${API_BASE_URL}/attendance/class/${classId}/date-report?date=${encodeURIComponent(attendanceDate)}`
        );

        attendancePageStudents = Array.isArray(data.students)
            ? data.students
            : [];

        renderAttendanceStudents();

        document.getElementById("attendanceListInfo").textContent =
            `${data.class?.class_name || "Selected Class"} | ${attendanceDate}`;

        document.getElementById("saveAttendanceBtn").disabled =
            attendancePageStudents.length === 0;

        updateAttendanceSummary();

    } catch (error) {
        console.error("Attendance students error:", error);

        attendancePageStudents = [];

        attendanceTableBody.innerHTML = `
            <tr>
                <td colspan="4" class="empty-message">
                    ${escapeAttendanceHTML(error.message)}
                </td>
            </tr>
        `;

        updateAttendanceSummary();

        showAttendanceMessage(
            error.message || "Unable to load students.",
            "error"
        );
    }
}

// ==========================================
// RENDER STUDENTS
// ==========================================

function renderAttendanceStudents() {
    if (attendancePageStudents.length === 0) {
        attendanceTableBody.innerHTML = `
            <tr>
                <td colspan="4" class="empty-message">
                    No active students found in this class.
                </td>
            </tr>
        `;

        return;
    }

    attendanceTableBody.innerHTML = attendancePageStudents.map((student, index) => {
        const currentStatus =
            student.attendance_status || student.status || "";

        const optionsHTML = `
            <option value="">Select Status</option>
            ${attendanceStatusOptions.map(option => `
                <option value="${option.value}"
                    ${currentStatus === option.value ? "selected" : ""}>
                    ${option.label}
                </option>
            `).join("")}
        `;

        return `
            <tr>
                <td>${index + 1}</td>
                <td>${escapeAttendanceHTML(student.admission_number || "-")}</td>
                <td>${escapeAttendanceHTML(student.student_name || "Unknown Student")}</td>
                <td>
                    <select
                        class="attendance-status-select"
                        data-student-id="${student.student_id}"
                        onchange="handleAttendanceStatusChange()">
                        ${optionsHTML}
                    </select>
                </td>
            </tr>
        `;
    }).join("");
}

// ==========================================
// UPDATE SUMMARY
// ==========================================

function updateAttendanceSummary() {
    let present = 0;
    let absent = 0;
    let unmarked = 0;

    attendancePageStudents.forEach(student => {
        const select = document.querySelector(
            `.attendance-status-select[data-student-id="${student.student_id}"]`
        );

        const status = select
            ? select.value
            : (student.attendance_status || student.status || "");

        if (status === "present") present++;
        else if (status === "absent") absent++;
        else if (!status) unmarked++;
    });

    document.getElementById("attendanceTotal").textContent =
        attendancePageStudents.length;

    document.getElementById("attendancePresent").textContent = present;
    document.getElementById("attendanceAbsent").textContent = absent;
    document.getElementById("attendanceUnmarked").textContent = unmarked;
}

function handleAttendanceStatusChange() {
    updateAttendanceSummary();
}

// ==========================================
// MARK ALL PRESENT
// ==========================================

document.getElementById("markAllPresentBtn").addEventListener("click", () => {
    if (attendancePageStudents.length === 0) {
        showAttendanceMessage("Load students first.", "error");
        return;
    }

    document.querySelectorAll(".attendance-status-select").forEach(select => {
        select.value = "present";
    });

    updateAttendanceSummary();
    showAttendanceMessage("All students marked Present.");
});

// ==========================================
// SAVE ATTENDANCE
// ==========================================

async function saveAttendanceRecords() {
    if (attendancePageStudents.length === 0) {
        showAttendanceMessage("No students available to save.", "error");
        return;
    }

    const attendanceRecords = [];

    for (const student of attendancePageStudents) {
        const select = document.querySelector(
            `.attendance-status-select[data-student-id="${student.student_id}"]`
        );

        const status = select ? select.value : "";

        if (!status) {
            showAttendanceMessage(
                `Please select attendance status for ${student.student_name}.`,
                "error"
            );

            select?.focus();
            return;
        }

        attendanceRecords.push({
            studentId: Number(student.student_id),
            status: status
        });
    }

    const saveButton = document.getElementById("saveAttendanceBtn");

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {
        const data = await attendanceApiRequest(
            `${API_BASE_URL}/attendance/bulk`,
            {
                method: "POST",
                body: JSON.stringify({
                    attendanceDate: attendancePageDate,
                    classId: Number(attendancePageClassId),
                    attendance: attendanceRecords
                })
            }
        );

        showAttendanceMessage(
            data.message || "Attendance saved successfully."
        );

        await loadAttendanceStudents();

    } catch (error) {
        console.error("Save attendance error:", error);

        showAttendanceMessage(
            error.message || "Unable to save attendance.",
            "error"
        );

    } finally {
        saveButton.disabled = attendancePageStudents.length === 0;
        saveButton.textContent = "Save Attendance";
    }
}

// ==========================================
// HTML ESCAPE
// ==========================================

function escapeAttendanceHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// ==========================================
// EVENT LISTENERS
// ==========================================

document.getElementById("loadAttendanceBtn").addEventListener("click", () => {
    loadAttendanceStudents();
});

document.getElementById("saveAttendanceBtn").addEventListener("click", () => {
    saveAttendanceRecords();
});

// ==========================================
// PAGE INITIALIZATION
// ==========================================

document.addEventListener("DOMContentLoaded", async () => {
    if (!attendancePageToken) {
        showAttendanceMessage("Please login again to continue.", "error");
        attendanceClassSelect.innerHTML =
            '<option value="">Login required</option>';
        return;
    }

    attendanceDateInput.value = getAttendanceToday();

    await loadAttendanceClasses();
});
// ==========================================
// ADMIN PROFILE NAME
// ==========================================

function loadAttendanceAdminProfile() {
    try {
        const savedAdmin = JSON.parse(
            localStorage.getItem("adminUser") || "null"
        );

        if (!savedAdmin) return;

        const adminFullName =
            savedAdmin.full_name ||
            savedAdmin.fullName ||
            savedAdmin.name ||
            "Administrator";

        const adminNameElement = document.getElementById("adminName");
        const adminAvatarElement = document.querySelector(".user-avatar");

        if (adminNameElement) {
            adminNameElement.textContent = adminFullName;
        }

        if (adminAvatarElement) {
            adminAvatarElement.textContent =
                adminFullName.charAt(0).toUpperCase();
        }

    } catch (error) {
        console.error("Admin profile error:", error);
    }
}

loadAttendanceAdminProfile();