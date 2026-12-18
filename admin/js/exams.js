
// ==========================================
// EXAMS MANAGEMENT
// ==========================================

const examsToken = localStorage.getItem("adminToken");

let examsList = [];
let classesList = [];

// HTML ELEMENTS
const examsTableBody = document.getElementById("examsTableBody");
const examsMessage = document.getElementById("examsMessage");
const examModal = document.getElementById("examModal");
const examForm = document.getElementById("examForm");


// ==========================================
// API REQUEST HELPER
// ==========================================

async function examApi(url, options = {}) {
    const response = await fetch(`${API_BASE_URL}${url}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${examsToken}`,
            ...(options.headers || {})
        }
    });

    const data = await response.json();

    if (!response.ok || data.success === false) {
        throw new Error(data.message || "Something went wrong.");
    }

    return data;
}


// ==========================================
// SHOW MESSAGE
// ==========================================

function showExamMessage(message, type = "success") {
    examsMessage.textContent = message;
    examsMessage.className =
        type === "error" ? "error-message" : "success-message";
}


// ==========================================
// LOAD CLASSES
// ==========================================

async function loadExamClasses() {
    const select = document.getElementById("examClass");

    try {
        const data = await examApi("/classes");

        classesList = data.classes || [];

        select.innerHTML = '<option value="">Select Class</option>';

        classesList.forEach(classItem => {
            const option = document.createElement("option");

            option.value = classItem.id;
            option.textContent =
                `${classItem.class_name} - Section ${classItem.section}`;

            select.appendChild(option);
        });

        document.getElementById("examTotalClasses").textContent =
            classesList.length;

    } catch (error) {
        console.error("Load classes error:", error);
        showExamMessage(error.message, "error");
    }
}


// ==========================================
// LOAD ALL EXAMS
// ==========================================

async function loadExams() {
    examsTableBody.innerHTML = `
        <tr>
            <td colspan="6">Loading examinations...</td>
        </tr>
    `;

    try {
        const data = await examApi("/exams");

        examsList = data.exams || [];

        renderExams();

        document.getElementById("totalExams").textContent =
            data.totalExams ?? examsList.length;

        const totalResults = examsList.reduce(
            (sum, exam) => sum + Number(exam.studentsWithResults || 0),
            0
        );

        document.getElementById("examResultsCount").textContent =
            totalResults;

    } catch (error) {
        console.error("Load exams error:", error);

        examsTableBody.innerHTML = `
            <tr>
                <td colspan="6">Unable to load examinations.</td>
            </tr>
        `;

        showExamMessage(error.message, "error");
    }
}


// ==========================================
// RENDER EXAMS
// ==========================================

function renderExams() {
    if (examsList.length === 0) {
        examsTableBody.innerHTML = `
            <tr>
                <td colspan="6">No examinations found.</td>
            </tr>
        `;
        return;
    }

    examsTableBody.innerHTML = examsList.map(exam => `
        <tr>
            <td>${escapeExamHTML(exam.exam_name)}</td>

            <td>
                ${escapeExamHTML(exam.class_name)}
                - ${escapeExamHTML(exam.section)}
            </td>

            <td>${escapeExamHTML(exam.exam_date || "-")}</td>

            <td>${escapeExamHTML(exam.academic_session || "-")}</td>

            <td>${Number(exam.studentsWithResults || 0)}</td>

            <td>
                <button class="action-btn edit-btn"
                    onclick="editExam(${Number(exam.id)})">
                    Edit
                </button>

                <button class="action-btn delete-btn"
                    onclick="deleteExam(${Number(exam.id)})">
                    Delete
                </button>
            </td>
        </tr>
    `).join("");
}


// ==========================================
// HTML ESCAPE
// ==========================================

function escapeExamHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}


// ==========================================
// OPEN CREATE EXAM MODAL
// ==========================================

document.getElementById("addExamBtn").addEventListener("click", () => {
    examForm.reset();

    document.getElementById("examId").value = "";

    document.getElementById("examModalTitle").textContent =
        "Create Examination";

    document.getElementById("saveExamBtn").textContent =
        "Save Examination";

    examModal.classList.add("active");
});


// ==========================================
// CLOSE MODAL
// ==========================================

function closeExamModal() {
    examModal.classList.remove("active");
}

document.getElementById("closeExamModal")
    .addEventListener("click", closeExamModal);

document.getElementById("cancelExamBtn")
    .addEventListener("click", closeExamModal);


// ==========================================
// CREATE / UPDATE EXAM
// ==========================================

examForm.addEventListener("submit", async event => {
    event.preventDefault();

    const examId = document.getElementById("examId").value;

    const examData = {
        examName: document.getElementById("examName").value.trim(),
        classId: Number(document.getElementById("examClass").value),
        examDate: document.getElementById("examDate").value,
        academicSession: document.getElementById("academicSession").value.trim()
    };

    if (!examData.examName || !examData.classId ||
        !examData.examDate || !examData.academicSession) {
        showExamMessage("Please fill in all examination details.", "error");
        return;
    }

    const saveButton = document.getElementById("saveExamBtn");
    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {
        const url = examId
            ? `/exams/${examId}`
            : "/exams";

        const method = examId ? "PUT" : "POST";

        const data = await examApi(url, {
            method,
            body: JSON.stringify(examData)
        });

        closeExamModal();

        showExamMessage(data.message || "Examination saved successfully.");

        await loadExams();

    } catch (error) {
        showExamMessage(error.message, "error");

    } finally {
        saveButton.disabled = false;
        saveButton.textContent = examId
            ? "Update Examination"
            : "Save Examination";
    }
});


// ==========================================
// EDIT EXAM
// ==========================================

function editExam(examId) {
    const exam = examsList.find(item => Number(item.id) === examId);

    if (!exam) return;

    examForm.reset();

    document.getElementById("examId").value = exam.id;
    document.getElementById("examName").value = exam.exam_name;
    document.getElementById("examClass").value = exam.class_id;
    document.getElementById("examDate").value = exam.exam_date || "";
    document.getElementById("academicSession").value =
        exam.academic_session || "";

    document.getElementById("examModalTitle").textContent =
        "Edit Examination";

    document.getElementById("saveExamBtn").textContent =
        "Update Examination";

    examModal.classList.add("active");
}


// ==========================================
// DELETE EXAM
// ==========================================

async function deleteExam(examId) {
    const confirmDelete = confirm(
        "Are you sure you want to delete this exam? Its associated student results will also be deleted."
    );

    if (!confirmDelete) return;

    try {
        const data = await examApi(`/exams/${examId}`, {
            method: "DELETE"
        });

        showExamMessage(data.message || "Examination deleted successfully.");

        await loadExams();

    } catch (error) {
        showExamMessage(error.message, "error");
    }
}


// ==========================================
// REFRESH BUTTON
// ==========================================

document.getElementById("refreshExamsBtn")
    .addEventListener("click", async () => {
        await loadExamClasses();
        await loadExams();
    });


// ==========================================
// INITIAL LOAD
// ==========================================

async function initializeExamsPage() {
    if (!examsToken) {
        showExamMessage("Please login again.", "error");
        return;
    }

    await loadExamClasses();
    await loadExams();
}

initializeExamsPage();
