


const admissionToken = localStorage.getItem("adminToken");

let admissionApplications = [];

// DOM Elements
const admissionsTableBody = document.getElementById("admissionsTableBody");
const admissionsMessage = document.getElementById("admissionsMessage");
const admissionSearch = document.getElementById("admissionSearch");
const admissionStatusFilter = document.getElementById("admissionStatusFilter");

// Show Message
function showAdmissionsMessage(message, type = "info") {
    admissionsMessage.textContent = message;
    admissionsMessage.style.color =
        type === "error" ? "#dc2626" :
        type === "success" ? "#16a34a" : "#475569";
}

// Load Admissions
async function loadAdmissions() {
    try {
        showAdmissionsMessage("Loading admission applications...");

        const response = await fetch(`${API_BASE_URL}/admissions`, {
            headers: {
                Authorization: `Bearer ${admissionToken}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load applications.");
        }

        admissionApplications = data.admissions || [];

        updateAdmissionStats();
        renderAdmissions();

        showAdmissionsMessage(
            `${admissionApplications.length} application(s) loaded.`,
            "success"
        );

    } catch (error) {
        console.error("Admissions Error:", error);
        showAdmissionsMessage(error.message, "error");

        admissionsTableBody.innerHTML = `
            <tr>
                <td colspan="8">Unable to load admission applications.</td>
            </tr>
        `;
    }
}

// Update Statistics
function updateAdmissionStats() {
    const total = admissionApplications.length;

    const pending = admissionApplications.filter(
        item => item.status === "pending"
    ).length;

    const approved = admissionApplications.filter(
        item => item.status === "approved"
    ).length;

    const rejected = admissionApplications.filter(
        item => item.status === "rejected"
    ).length;

    document.getElementById("admissionTotal").textContent = total;
    document.getElementById("admissionPending").textContent = pending;
    document.getElementById("admissionApproved").textContent = approved;
    document.getElementById("admissionRejected").textContent = rejected;
}

// Render Applications
function renderAdmissions() {
    const searchText = admissionSearch.value.trim().toLowerCase();
    const selectedStatus = admissionStatusFilter.value;

    const filtered = admissionApplications.filter(item => {
        const searchableText = [
            item.student_name,
            item.parent_name,
            item.phone,
            item.email,
            item.applying_class
        ].join(" ").toLowerCase();

        const matchesSearch = searchableText.includes(searchText);

        const matchesStatus =
            selectedStatus === "all" ||
            item.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    if (filtered.length === 0) {
        admissionsTableBody.innerHTML = `
            <tr>
                <td colspan="8">No admission applications found.</td>
            </tr>
        `;
        return;
    }

    admissionsTableBody.innerHTML = filtered.map(item => {
        const date = item.created_at
            ? new Date(item.created_at).toLocaleDateString("en-IN")
            : "—";

        const statusClass =
            item.status === "approved" ? "approved" :
            item.status === "rejected" ? "rejected" : "pending";

        return `
            <tr>
                <td>${escapeAdmissionHTML(item.id)}</td>
                <td>${escapeAdmissionHTML(item.student_name)}</td>
                <td>${escapeAdmissionHTML(item.applying_class)}</td>
                <td>${escapeAdmissionHTML(item.parent_name)}</td>
                <td>${escapeAdmissionHTML(item.phone)}</td>
                <td>${escapeAdmissionHTML(date)}</td>
                <td>
                    <span class="admission-status ${statusClass}">
                        ${escapeAdmissionHTML(item.status)}
                    </span>
                </td>
                <td>
                    <button
                        class="admission-action-btn"
                        onclick="viewAdmission(${Number(item.id)})">
                        View
                    </button>

                    ${
                        item.status === "pending"
                        ? `
                            <button class="admission-action-btn approve-btn"
                                onclick="updateAdmissionStatus(${Number(item.id)}, 'approved')">
                                Approve
                            </button>

                            <button class="admission-action-btn reject-btn"
                                onclick="updateAdmissionStatus(${Number(item.id)}, 'rejected')">
                                Reject
                            </button>
                        `
                        : `
                            <button class="admission-action-btn"
                                onclick="updateAdmissionStatus(${Number(item.id)}, 'pending')">
                                Reset
                            </button>
                        `
                    }
                </td>
            </tr>
        `;
    }).join("");
}

// Escape HTML
function escapeAdmissionHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// View Admission Details
function viewAdmission(id) {
    const item = admissionApplications.find(
        admission => Number(admission.id) === Number(id)
    );

    if (!item) return;

    alert(
        `ADMISSION DETAILS\n\n` +
        `Student: ${item.student_name}\n` +
        `Date of Birth: ${item.date_of_birth}\n` +
        `Gender: ${item.gender}\n` +
        `Applying Class: ${item.applying_class}\n\n` +
        `Parent: ${item.parent_name}\n` +
        `Phone: ${item.phone}\n` +
        `Email: ${item.email}\n` +
        `Address: ${item.address}\n\n` +
        `Status: ${item.status}`
    );
}

// Update Admission Status
async function updateAdmissionStatus(id, status) {
    const action = status === "approved"
        ? "approve"
        : status === "rejected"
        ? "reject"
        : "reset";

    if (!confirm(`Are you sure you want to ${action} this application?`)) {
        return;
    }

    try {
        const response = await fetch(
            `${API_BASE_URL}/admissions/${id}/status`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${admissionToken}`
                },
                body: JSON.stringify({ status })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Status update failed.");
        }

        showAdmissionsMessage("Application status updated successfully.", "success");

        await loadAdmissions();

    } catch (error) {
        console.error("Status Update Error:", error);
        showAdmissionsMessage(error.message, "error");
    }
}

// Search and Filter
admissionSearch.addEventListener("input", renderAdmissions);
admissionStatusFilter.addEventListener("change", renderAdmissions);

// Refresh
document.getElementById("refreshAdmissions").addEventListener(
    "click",
    loadAdmissions
);

// Initial Load
document.addEventListener("DOMContentLoaded", () => {
    if (!admissionToken) {
        showAdmissionsMessage("Admin login required. Please login again.", "error");
        return;
    }

    loadAdmissions();
});
