
(() => {
    "use strict";

    const API_URL = `${API_BASE_URL}/classes`;
    const TEACHERS_URL = `${API_BASE_URL}/teachers`;
    const token = localStorage.getItem("adminToken");

    const tableBody = document.getElementById("classesTableBody");
    const searchInput = document.getElementById("classSearch");
    const refreshBtn = document.getElementById("refreshClassesBtn");

    const modal = document.getElementById("classModal");
    const modalTitle = document.getElementById("classModalTitle");
    const classForm = document.getElementById("classForm");
    const editingClassId = document.getElementById("editingClassId");

    const classNameInput = document.getElementById("className");
    const sectionInput = document.getElementById("classSection");
    const teacherInput = document.getElementById("classTeacher");

    const formMessage = document.getElementById("classFormMessage");
    const saveBtn = document.getElementById("saveClassBtn");
    const cancelBtn = document.getElementById("cancelClassBtn");

    const addBtn = document.querySelector(
        '[onclick*="classModal"], #addClassBtn'
    );

    const totalClassesCount = document.getElementById("totalClassesCount");
    const classStudentsCount = document.getElementById("classStudentsCount");
    const assignedTeachersCount = document.getElementById("assignedTeachersCount");

    let classes = [];
    let teachers = [];

    if (!tableBody) return;

    // API Request Helper
    async function apiRequest(url, options = {}) {
        const response = await fetch(url, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
                ...options.headers
            }
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.message || data.error || "Something went wrong.");
        }

        return data;
    }

    // HTML Escape
    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    // Show Message
    function showMessage(message, type = "success") {
        const container = document.getElementById("classesMessage");
        if (!container) return;

        container.textContent = message;
        container.className = `admin-message ${type}`;
        container.style.display = "block";

        setTimeout(() => {
            container.style.display = "none";
        }, 4000);
    }

    function showFormMessage(message, type = "error") {
        if (!formMessage) return;

        formMessage.textContent = message;
        formMessage.className = `admin-message ${type}`;
        formMessage.style.display = "block";
    }

    function clearFormMessage() {
        if (!formMessage) return;

        formMessage.textContent = "";
        formMessage.style.display = "none";
    }

    // Load Classes and Teachers
    async function loadClasses() {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7">Loading classes...</td>
            </tr>
        `;

        try {
            const [classData, teacherData] = await Promise.all([
                apiRequest(API_URL),
                apiRequest(TEACHERS_URL)
            ]);

            classes = classData.classes || [];
            teachers = (teacherData.teachers || []).filter(
                teacher => Number(teacher.is_active) === 1
            );

            populateTeacherOptions();
            renderClasses();
            updateStatistics();

        } catch (error) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7">${escapeHTML(error.message)}</td>
                </tr>
            `;
            showMessage(error.message, "error");
        }
    }

    // Populate Teacher Dropdown
    function populateTeacherOptions(selectedId = "") {
        if (!teacherInput) return;

        teacherInput.innerHTML = `
            <option value="">No Class Teacher</option>
            ${teachers.map(teacher => `
                <option value="${escapeHTML(teacher.id)}"
                    ${String(teacher.id) === String(selectedId) ? "selected" : ""}>
                    ${escapeHTML(teacher.full_name)}
                </option>
            `).join("")}
        `;
    }

    // Update Statistics
    function updateStatistics() {
        if (totalClassesCount) {
            totalClassesCount.textContent = classes.length;
        }

        if (classStudentsCount) {
            classStudentsCount.textContent = classes.reduce(
                (total, item) => total + Number(item.total_students || 0),
                0
            );
        }

        if (assignedTeachersCount) {
            assignedTeachersCount.textContent = classes.filter(
                item => item.class_teacher_id !== null &&
                        item.class_teacher_id !== undefined
            ).length;
        }
    }

    // Render Classes Table
    function renderClasses() {
        const search = (searchInput?.value || "").trim().toLowerCase();

        const filteredClasses = classes.filter(item => {
            const teacherName = item.class_teacher || "";

            return (
                String(item.class_name || "").toLowerCase().includes(search) ||
                String(item.section || "").toLowerCase().includes(search) ||
                String(teacherName).toLowerCase().includes(search)
            );
        });

        if (!filteredClasses.length) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7">No classes found.</td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = filteredClasses.map((item, index) => {
            const teacherName = item.class_teacher || "Not Assigned";

            return `
                <tr>
                    <td>${index + 1}</td>
                    <td>${escapeHTML(item.class_name)}</td>
                    <td>${escapeHTML(item.section)}</td>
                    <td>${escapeHTML(teacherName)}</td>
                    <td>${Number(item.total_students || 0)}</td>
                    <td>
                        <span class="status-badge active">Active</span>
                    </td>
                    <td>
                        <button type="button"
                            class="action-btn edit-btn"
                            data-action="edit"
                            data-id="${Number(item.id)}">
                            Edit
                        </button>

                        <button type="button"
                            class="action-btn"
                            data-action="teacher"
                            data-id="${Number(item.id)}">
                            Teacher
                        </button>

                        <button type="button"
                            class="action-btn delete-btn"
                            data-action="delete"
                            data-id="${Number(item.id)}">
                            Delete
                        </button>
                    </td>
                </tr>
            `;
        }).join("");
    }

    // Open Modal
    function openModal(item = null) {
        if (!modal || !classForm) return;

        classForm.reset();
        clearFormMessage();

        editingClassId.value = item ? item.id : "";

        if (modalTitle) {
            modalTitle.textContent = item ? "Edit Class" : "Add New Class";
        }

        if (saveBtn) {
            saveBtn.textContent = item ? "Update Class" : "Save Class";
        }

        if (item) {
            classNameInput.value = item.class_name || "";
            sectionInput.value = item.section || "";
            populateTeacherOptions(item.class_teacher_id ?? "");
        } else {
            populateTeacherOptions();
        }

        modal.classList.add("show");
    }

    // Close Modal
    function closeModal() {
        if (!modal) return;

        modal.classList.remove("show");
        classForm?.reset();
        clearFormMessage();
        editingClassId.value = "";
    }

    // Add / Update Class
    async function saveClass(event) {
        event.preventDefault();
        clearFormMessage();

        const className = classNameInput.value.trim();
        const section = sectionInput.value.trim();
        const teacherValue = teacherInput.value;

        if (!className || !section) {
            showFormMessage("Please select class and section.");
            return;
        }

        const payload = {
            className,
            section,
            classTeacherId: teacherValue ? Number(teacherValue) : null
        };

        const id = editingClassId.value;
        const url = id ? `${API_URL}/${id}` : API_URL;
        const method = id ? "PUT" : "POST";

        try {
            if (saveBtn) {
                saveBtn.disabled = true;
                saveBtn.textContent = "Saving...";
            }

            const result = await apiRequest(url, {
                method,
                body: JSON.stringify(payload)
            });

            closeModal();
            showMessage(result.message || (id
                ? "Class updated successfully."
                : "Class created successfully."
            ));

            await loadClasses();

        } catch (error) {
            showFormMessage(error.message);
        } finally {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.textContent = editingClassId.value
                    ? "Update Class"
                    : "Save Class";
            }
        }
    }

    // Edit Class
    function editClass(id) {
        const item = classes.find(item => Number(item.id) === id);

        if (!item) {
            showMessage("Class not found.", "error");
            return;
        }

        openModal(item);
    }

    // Assign / Change Teacher
    async function assignTeacher(id) {
        const item = classes.find(item => Number(item.id) === id);
        if (!item) return;

        const teacherOptions = [
            "0. No Class Teacher",
            ...teachers.map(teacher =>
                `${teacher.id}. ${teacher.full_name}`
            )
        ].join("\n");

        const choice = prompt(
            `Select teacher for ${item.class_name} - ${item.section}:\n\n${teacherOptions}\n\nEnter teacher ID, or 0 to unassign:`,
            item.class_teacher_id ?? "0"
        );

        if (choice === null) return;

        const teacherId = Number(choice);

        if (
            !Number.isInteger(teacherId) ||
            (teacherId !== 0 && !teachers.some(t => Number(t.id) === teacherId))
        ) {
            showMessage("Please enter a valid teacher ID.", "error");
            return;
        }

        try {
            const result = await apiRequest(`${API_URL}/${id}/teacher`, {
                method: "PATCH",
                body: JSON.stringify({
                classTeacherId: teacherId === 0 ? null : teacherId
                })
            });

            showMessage(result.message || "Class teacher updated successfully.");
            await loadClasses();

        } catch (error) {
            showMessage(error.message, "error");
        }
    }

    // Delete Class
    async function deleteClass(id) {
        const item = classes.find(item => Number(item.id) === id);
        if (!item) return;

        const confirmed = confirm(
            `Are you sure you want to delete ${item.class_name} - ${item.section}?`
        );

        if (!confirmed) return;

        try {
            const result = await apiRequest(`${API_URL}/${id}`, {
                method: "DELETE"
            });

            showMessage(result.message || "Class deleted successfully.");
            await loadClasses();

        } catch (error) {
            showMessage(error.message, "error");
        }
    }

    // Table Action Buttons
    tableBody.addEventListener("click", event => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const id = Number(button.dataset.id);
        const action = button.dataset.action;

        if (action === "edit") editClass(id);
        if (action === "teacher") assignTeacher(id);
        if (action === "delete") deleteClass(id);
    });

    // Form Submit
    classForm?.addEventListener("submit", saveClass);

    // Add Class Button
    if (addBtn) {
        addBtn.addEventListener("click", event => {
            event.preventDefault();
            openModal();
        });
    }

    // Cancel Button
    cancelBtn?.addEventListener("click", closeModal);

    // Search
    searchInput?.addEventListener("input", renderClasses);

    // Refresh
    refreshBtn?.addEventListener("click", loadClasses);

    // Initial Load
    loadClasses();

})();
