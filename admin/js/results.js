
// ==========================================
// STUDENT RESULTS MANAGEMENT
// ==========================================

const resultsToken = localStorage.getItem("adminToken");

let resultsList = [];
let resultStudents = [];
let resultExams = [];
let editingResult = false;


// ==========================================
// API HELPER
// ==========================================

async function resultApi(url, options = {}) {
    const response = await fetch(`${API_BASE_URL}${url}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${resultsToken}`,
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
// ELEMENTS
// ==========================================

const resultsTableBody = document.getElementById("resultsTableBody");
const resultsMessage = document.getElementById("resultsMessage");
const resultModal = document.getElementById("resultModal");
const resultForm = document.getElementById("resultForm");

const resultStudent = document.getElementById("resultStudent");
const resultExam = document.getElementById("resultExam");


// ==========================================
// MESSAGE
// ==========================================

function showResultMessage(message, type = "success") {
    resultsMessage.textContent = message;
    resultsMessage.className =
        type === "error" ? "error-message" : "success-message";
}


// ==========================================
// LOAD STUDENTS
// ==========================================

async function loadResultStudents() {
    try {
        const data = await resultApi("/students");

        resultStudents = (data.students || []).filter(
            student => student.status === "active"
        );

        resultStudent.innerHTML =
            '<option value="">Select Student</option>';

        resultStudents.forEach(student => {
            const option = document.createElement("option");

            option.value = student.id;
            option.textContent =
                `${student.full_name} (${student.admission_number}) - ${student.class_name || ""} ${student.section || ""}`;

            resultStudent.appendChild(option);
        });

    } catch (error) {
        console.error("Load students error:", error);
        showResultMessage(error.message, "error");
    }
}


// ==========================================
// LOAD EXAMS
// ==========================================

async function loadResultExams() {
    try {
        const data = await resultApi("/exams");

        resultExams = data.exams || [];

        updateResultExamDropdown();

        document.getElementById("resultsTotalExams").textContent =
            resultExams.length;

    } catch (error) {
        console.error("Load exams error:", error);
        showResultMessage(error.message, "error");
    }
}


// ==========================================
// FILTER EXAMS BY STUDENT CLASS
// ==========================================

function updateResultExamDropdown(selectedExamId = "") {
    const studentId = Number(resultStudent.value);

    const student = resultStudents.find(
        item => Number(item.id) === studentId
    );

    resultExam.innerHTML =
        '<option value="">Select Examination</option>';

    if (!student) return;

    const matchingExams = resultExams.filter(
        exam => Number(exam.class_id) === Number(student.class_id)
    );

    matchingExams.forEach(exam => {
        const option = document.createElement("option");

        option.value = exam.id;
        option.textContent =
            `${exam.exam_name} (${exam.academic_session || ""})`;

        resultExam.appendChild(option);
    });

    if (selectedExamId) {
        resultExam.value = selectedExamId;
    }
}

resultStudent.addEventListener("change", () => {
    updateResultExamDropdown();
});


// ==========================================
// LOAD ALL RESULTS
// ==========================================

async function loadResults() {
    resultsTableBody.innerHTML = `
        <tr><td colspan="9">Loading results...</td></tr>
    `;

    try {
        const data = await resultApi("/results");

        resultsList = data.results || [];

        renderResults();

        document.getElementById("totalResults").textContent =
            data.totalResults ?? resultsList.length;

        const uniqueStudents = new Set(
            resultsList.map(item => Number(item.student_id))
        );

        document.getElementById("studentsWithResults").textContent =
            uniqueStudents.size;

    } catch (error) {
        console.error("Load results error:", error);

        resultsTableBody.innerHTML = `
            <tr><td colspan="9">Unable to load results.</td></tr>
        `;

        showResultMessage(error.message, "error");
    }
}


// ==========================================
// RENDER RESULTS
// ==========================================

function renderResults(searchText = "") {
    const search = searchText.toLowerCase();

    const filteredResults = resultsList.filter(result => {
        const searchableText = [
            result.student_name,
            result.admission_number,
            result.class_name,
            result.section,
            result.exam_name,
            result.subject,
            result.grade
        ].join(" ").toLowerCase();

        return searchableText.includes(search);
    });

    if (filteredResults.length === 0) {
        resultsTableBody.innerHTML = `
            <tr><td colspan="9">No results found.</td></tr>
        `;
        return;
    }

    resultsTableBody.innerHTML = filteredResults.map(result => `
        <tr>
            <td>${escapeResultHTML(result.student_name)}</td>
            <td>${escapeResultHTML(result.admission_number)}</td>
            <td>
                ${escapeResultHTML(result.class_name)}
                - ${escapeResultHTML(result.section)}
            </td>
            <td>${escapeResultHTML(result.exam_name)}</td>
            <td>${escapeResultHTML(result.subject)}</td>
            <td>${Number(result.total_marks)}</td>
            <td>${Number(result.obtained_marks)}</td>
            <td>${escapeResultHTML(result.grade)}</td>
            <td>
                <button class="action-btn edit-btn"
                    onclick="editResult(${Number(result.id)})">
                    Edit
                </button>

                <button class="action-btn delete-btn"
                    onclick="deleteResult(${Number(result.id)})">
                    Delete
                </button>
            </td>
        </tr>
    `).join("");
}


// ==========================================
// HTML ESCAPE
// ==========================================

function escapeResultHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}


// ==========================================
// OPEN ADD RESULT MODAL
// ==========================================

document.getElementById("addResultBtn").addEventListener("click", () => {
    editingResult = false;

    resultForm.reset();

    document.getElementById("resultId").value = "";

    resultStudent.disabled = false;
    resultExam.disabled = false;

    document.getElementById("resultModalTitle").textContent =
        "Add Student Result";

    document.getElementById("saveResultBtn").textContent =
        "Save Result";

    updateResultExamDropdown();

    resultModal.classList.add("active");
});


// ==========================================
// CLOSE MODAL
// ==========================================

function closeResultModal() {
    resultModal.classList.remove("active");
}

document.getElementById("closeResultModal")
    .addEventListener("click", closeResultModal);

document.getElementById("cancelResultBtn")
    .addEventListener("click", closeResultModal);


// ==========================================
// ADD / UPDATE RESULT
// ==========================================

resultForm.addEventListener("submit", async event => {
    event.preventDefault();

    const resultId = document.getElementById("resultId").value;

    const subject = document.getElementById("resultSubject").value.trim();
    const totalMarks = Number(
        document.getElementById("resultTotalMarks").value
    );
    const obtainedMarks = Number(
        document.getElementById("resultObtainedMarks").value
    );
    const grade = document.getElementById("resultGrade").value.trim();

    if (!subject || !grade || !totalMarks ||
        obtainedMarks < 0 || obtainedMarks > totalMarks) {
        showResultMessage("Please enter valid result details.", "error");
        return;
    }

    const resultData = {
        subject,
        totalMarks,
        obtainedMarks,
        grade
    };

    if (!editingResult) {
        resultData.studentId = Number(resultStudent.value);
        resultData.examId = Number(resultExam.value);

        if (!resultData.studentId || !resultData.examId) {
            showResultMessage(
                "Please select a student and examination.",
                "error"
            );
            return;
        }
    }

    const saveButton = document.getElementById("saveResultBtn");

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {
        const url = editingResult
            ? `/results/${resultId}`
            : "/results";

        const method = editingResult ? "PUT" : "POST";

        const data = await resultApi(url, {
            method,
            body: JSON.stringify(resultData)
        });

        closeResultModal();

        showResultMessage(data.message || "Result saved successfully.");

        await loadResults();

    } catch (error) {
        showResultMessage(error.message, "error");

    } finally {
        saveButton.disabled = false;
        saveButton.textContent = editingResult
            ? "Update Result"
            : "Save Result";
    }
});


// ==========================================
// EDIT RESULT
// ==========================================

function editResult(resultId) {
    const result = resultsList.find(
        item => Number(item.id) === resultId
    );

    if (!result) return;

    editingResult = true;

    resultForm.reset();

    document.getElementById("resultId").value = result.id;

    resultStudent.value = result.student_id;
    resultExam.value = result.exam_id;

    // Student and exam cannot be changed by update API
    resultStudent.disabled = true;
    resultExam.disabled = true;

    document.getElementById("resultSubject").value = result.subject;
    document.getElementById("resultTotalMarks").value = result.total_marks;
    document.getElementById("resultObtainedMarks").value =
        result.obtained_marks;
    document.getElementById("resultGrade").value = result.grade;

    document.getElementById("resultModalTitle").textContent =
        "Edit Student Result";

    document.getElementById("saveResultBtn").textContent =
        "Update Result";

    resultModal.classList.add("active");
}


// ==========================================
// DELETE RESULT
// ==========================================

async function deleteResult(resultId) {
    if (!confirm("Are you sure you want to delete this student result?")) {
        return;
    }

    try {
        const data = await resultApi(`/results/${resultId}`, {
            method: "DELETE"
        });

        showResultMessage(data.message || "Result deleted successfully.");

        await loadResults();

    } catch (error) {
        showResultMessage(error.message, "error");
    }
}


// ==========================================
// SEARCH RESULTS
// ==========================================

document.getElementById("resultSearch")
    .addEventListener("input", event => {
        renderResults(event.target.value);
    });


// ==========================================
// REFRESH
// ==========================================

document.getElementById("refreshResultsBtn")
    .addEventListener("click", async () => {
        await loadResultStudents();
        await loadResultExams();
        await loadResults();
    });


// ==========================================
// INITIALIZE PAGE
// ==========================================

async function initializeResultsPage() {
    if (!resultsToken) {
        showResultMessage("Please login again.", "error");
        return;
    }

    await loadResultStudents();
    await loadResultExams();
    await loadResults();
}

initializeResultsPage();
