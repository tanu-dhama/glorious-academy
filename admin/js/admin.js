
const API_BASE_URL = "https://glorious-academy.onrender.com/api";

// Update current year
document.querySelectorAll(".current-year").forEach(element => {
    element.textContent = new Date().getFullYear();
});

// Login form
const loginForm = document.getElementById("adminLoginForm");

if (loginForm) {
    // Already logged-in admin should go to dashboard
    const existingToken = localStorage.getItem("adminToken");
    const existingUser = JSON.parse(localStorage.getItem("adminUser") || "null");

    if (existingToken && existingUser?.role === "admin") {
        window.location.href = "dashboard.html";
    }

    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const message = document.getElementById("loginMessage");
        const button = document.getElementById("loginButton");

        message.textContent = "";
        message.className = "message";
        button.disabled = true;
        button.textContent = "Signing In...";

        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Login failed. Please check your details.");
            }

            if (data.user.role !== "admin") {
                throw new Error("Access denied. Only administrators can log in here.");
            }

            localStorage.setItem("adminToken", data.token);
            localStorage.setItem("adminUser", JSON.stringify(data.user));

            message.textContent = "Login successful! Redirecting...";
            message.className = "message success";

            window.location.href = "dashboard.html";

        } catch (error) {
            message.textContent = error.message;
            message.className = "message error";
        } finally {
            button.disabled = false;
            button.textContent = "Sign In to Dashboard";
        }
    });
}

// Admin dashboard authentication
const dashboardPage = document.querySelector(".admin-body");

if (dashboardPage) {
    const token = localStorage.getItem("adminToken");
    const user = JSON.parse(localStorage.getItem("adminUser") || "null");

    if (!token || !user || user.role !== "admin") {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminUser");
        window.location.replace("login.html");
    } else {
        const adminName = user.full_name || user.fullName || user.name || "Administrator";

        const nameElement = document.getElementById("adminName");
        const welcomeElement = document.getElementById("welcomeName");
        const avatarElement = document.querySelector(".user-avatar");

        if (nameElement) nameElement.textContent = adminName;
        if (welcomeElement) welcomeElement.textContent = adminName.split(" ")[0];
        if (avatarElement) avatarElement.textContent = adminName.charAt(0).toUpperCase();
    }
}

// Logout
const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {
    logoutButton.addEventListener("click", function () {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminUser");
        window.location.replace("login.html");
    });
}

// Mobile sidebar
const menuToggle = document.getElementById("menuToggle");
const sidebar = document.getElementById("sidebar");

if (menuToggle && sidebar) {
    menuToggle.addEventListener("click", function () {
        sidebar.classList.toggle("open");
    });
}

// ==========================================
// GALLERY MANAGEMENT
// ==========================================

const galleryPage = document.getElementById("galleryGrid");

if (galleryPage) {
    const token = localStorage.getItem("adminToken");
    const user = JSON.parse(localStorage.getItem("adminUser") || "null");

    if (!token || !user || user.role !== "admin") {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminUser");
        window.location.replace("login.html");
    } else {
        initializeGallery();
    }
}

function initializeGallery() {
    const galleryModal = document.getElementById("galleryModal");
    const galleryForm = document.getElementById("galleryForm");
    const openModalButton = document.getElementById("openUploadModal");
    const closeModalButton = document.getElementById("closeGalleryModal");
    const cancelModalButton = document.getElementById("cancelGalleryModal");
    const imageInput = document.getElementById("galleryImage");
    const categoryFilter = document.getElementById("galleryCategoryFilter");

    let galleryImages = [];
    let previewUrl = null;

    const token = localStorage.getItem("adminToken");
    const galleryBaseUrl = "https://glorious-academy.onrender.com";

    function showGalleryMessage(message, type) {
        const element = document.getElementById("galleryMessage");
        element.textContent = message;
        element.className = `gallery-message ${type}`;

        window.scrollTo({ top: 0, behavior: "smooth" });

        setTimeout(() => {
            element.textContent = "";
            element.className = "gallery-message";
        }, 5000);
    }

    function showFormMessage(message, type) {
        const element = document.getElementById("galleryFormMessage");
        element.textContent = message;
        element.className = `message ${type}`;
    }

    function closeModal() {
        galleryModal.classList.remove("show");
        galleryForm.reset();

        document.getElementById("galleryImageId").value = "";
        document.getElementById("galleryModalTitle").textContent = "Upload New Image";
        document.getElementById("saveGalleryButton").textContent = "Upload Image";
        document.getElementById("galleryPreview").classList.remove("show");
        document.getElementById("galleryFormMessage").textContent = "";

        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            previewUrl = null;
        }

        document.getElementById("galleryPreviewImage").src = "";
        imageInput.required = true;
    }

    function openUploadModal() {
        closeModal();
        galleryModal.classList.add("show");
    }

    openModalButton.addEventListener("click", openUploadModal);
    closeModalButton.addEventListener("click", closeModal);
    cancelModalButton.addEventListener("click", closeModal);

    galleryModal.addEventListener("click", function (event) {
        if (event.target === galleryModal) {
            closeModal();
        }
    });

    imageInput.addEventListener("change", function () {
        const file = imageInput.files[0];

        if (!file) return;

        const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

        if (!allowedTypes.includes(file.type)) {
            imageInput.value = "";
            showFormMessage("Only JPG, PNG and WEBP images are allowed.", "error");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            imageInput.value = "";
            showFormMessage("Image size must not exceed 5 MB.", "error");
            return;
        }

        if (previewUrl) URL.revokeObjectURL(previewUrl);

        previewUrl = URL.createObjectURL(file);

        document.getElementById("galleryPreviewImage").src = previewUrl;
        document.getElementById("galleryPreview").classList.add("show");
        document.getElementById("galleryFormMessage").textContent = "";
    });

    categoryFilter.addEventListener("change", renderGallery);

    async function loadGallery() {
        const grid = document.getElementById("galleryGrid");
        grid.innerHTML = '<div class="gallery-loading">Loading gallery images...</div>';

        try {
            const response = await fetch(`${API_BASE_URL}/gallery`, {
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to load gallery images.");
            }

            galleryImages = data.images || [];

            document.getElementById("totalGalleryImages").textContent =
                galleryImages.length;

            const categories = new Set(
                galleryImages.map(image => image.category).filter(Boolean)
            );

            document.getElementById("totalGalleryCategories").textContent =
                categories.size;

            renderGallery();

        } catch (error) {
            grid.innerHTML = `<div class="gallery-empty">${escapeGalleryText(error.message)}</div>`;
        }
    }

    function renderGallery() {
        const grid = document.getElementById("galleryGrid");
        const selectedCategory = categoryFilter.value;

        const filteredImages = selectedCategory
            ? galleryImages.filter(image => image.category === selectedCategory)
            : galleryImages;

        if (filteredImages.length === 0) {
            grid.innerHTML = `
                <div class="gallery-empty">
                    <h3>No Images Found</h3>
                    <p>Upload a new image or select another category.</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = filteredImages.map(image => {
            const imageUrl = `${galleryBaseUrl}${image.image_path}`;

            return `
                <article class="gallery-card">
                    <div class="gallery-card-image">
                        <img
                            src="${escapeGalleryAttribute(imageUrl)}"
                            alt="${escapeGalleryAttribute(image.title)}"
                            loading="lazy"
                            onerror="this.style.opacity='0.2'; this.alt='Image could not be loaded';"
                        >
                    </div>

                    <div class="gallery-card-content">
                        <h3>${escapeGalleryText(image.title)}</h3>
                        <span class="gallery-category">
                            ${escapeGalleryText(image.category || "Other")}
                        </span>

                        <div class="gallery-card-actions">
                            <button class="gallery-edit-btn"
                                data-gallery-edit="${Number(image.id)}">
                                Edit
                            </button>

                            <button class="gallery-delete-btn"
                                data-gallery-delete="${Number(image.id)}">
                                Delete
                            </button>
                        </div>
                    </div>
                </article>
            `;
        }).join("");
    }

    function escapeGalleryText(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]);
    }

    function escapeGalleryAttribute(value) {
        return escapeGalleryText(value);
    }

    gridClickHandler();

    function gridClickHandler() {
        document.getElementById("galleryGrid").addEventListener("click", function (event) {
            const editButton = event.target.closest("[data-gallery-edit]");
            const deleteButton = event.target.closest("[data-gallery-delete]");

            if (editButton) {
                const imageId = Number(editButton.dataset.galleryEdit);
                editGalleryImage(imageId);
            }

            if (deleteButton) {
                const imageId = Number(deleteButton.dataset.galleryDelete);
                deleteGalleryImage(imageId);
            }
        });
    }

    function editGalleryImage(imageId) {
        const image = galleryImages.find(item => Number(item.id) === imageId);

        if (!image) return;

        closeModal();

        document.getElementById("galleryImageId").value = image.id;
        document.getElementById("galleryTitle").value = image.title || "";
        document.getElementById("galleryCategory").value = image.category || "Other";

        document.getElementById("galleryModalTitle").textContent = "Edit Gallery Image";
        document.getElementById("saveGalleryButton").textContent = "Save Changes";

        imageInput.required = false;

        document.getElementById("galleryPreviewImage").src =
            `${galleryBaseUrl}${image.image_path}`;

        document.getElementById("galleryPreview").classList.add("show");
        galleryModal.classList.add("show");
    }

    async function deleteGalleryImage(imageId) {
        const image = galleryImages.find(item => Number(item.id) === imageId);

        if (!image) return;

        const confirmed = confirm(
            `Are you sure you want to delete "${image.title}"? This action cannot be undone.`
        );

        if (!confirmed) return;

        try {
            const response = await fetch(`${API_BASE_URL}/gallery/${imageId}`, {
                method: "DELETE",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to delete image.");
            }

            showGalleryMessage("Gallery image deleted successfully.", "success");
            await loadGallery();

        } catch (error) {
            showGalleryMessage(error.message, "error");
        }
    }

    galleryForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const imageId = document.getElementById("galleryImageId").value;
        const title = document.getElementById("galleryTitle").value.trim();
        const category = document.getElementById("galleryCategory").value;
        const file = imageInput.files[0];
        const saveButton = document.getElementById("saveGalleryButton");

        if (!title || !category) {
            showFormMessage("Please complete all required fields.", "error");
            return;
        }

        if (!imageId && !file) {
            showFormMessage("Please select an image to upload.", "error");
            return;
        }

        if (file && (file.size > 5 * 1024 * 1024 ||
            !["image/jpeg", "image/png", "image/webp"].includes(file.type))) {
            showFormMessage("Please choose a valid JPG, PNG or WEBP image under 5 MB.", "error");
            return;
        }

        const formData = new FormData();
        formData.append("title", title);
        formData.append("category", category);

        if (file) {
            formData.append("image", file);
        }

        saveButton.disabled = true;
        saveButton.textContent = imageId ? "Saving..." : "Uploading...";

        try {
            const url = imageId
                ? `${API_BASE_URL}/gallery/${imageId}`
                : `${API_BASE_URL}/gallery`;

            const response = await fetch(url, {
                method: imageId ? "PUT" : "POST",
                headers: {
                    "Authorization": `Bearer ${token}`
                },
                body: formData
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to save gallery image.");
            }

            closeModal();

            showGalleryMessage(
                imageId
                    ? "Gallery image updated successfully."
                    : "Gallery image uploaded successfully.",
                "success"
            );

            await loadGallery();

        } catch (error) {
            showFormMessage(error.message, "error");
        } finally {
            saveButton.disabled = false;
            saveButton.textContent = imageId ? "Save Changes" : "Upload Image";
        }
    });

    loadGallery();
}

// =================================
// DASHBOARD LIVE STATISTICS
// =================================

(() => {
    const statsContainer = document.getElementById("dashboardStats");

    // Run only on the dashboard page
    if (!statsContainer) return;

    const message = document.getElementById("dashboardStatsMessage");
    const refreshButton = document.getElementById("refreshDashboard");

    const formatNumber = (value) =>
        Number(value || 0).toLocaleString("en-IN");

    const formatCurrency = (value) =>
        "₹" + Number(value || 0).toLocaleString("en-IN", {
            maximumFractionDigits: 2
        });

    async function loadDashboardStats() {
        const token = localStorage.getItem("adminToken");

        if (!token) {
            window.location.href = "login.html";
            return;
        }

        if (message) {
            message.textContent = "Loading dashboard statistics...";
        }

        if (refreshButton) {
            refreshButton.disabled = true;
            refreshButton.textContent = "Loading...";
        }

        try {
            const response = await fetch(`${API_BASE_URL}/dashboard/stats`, {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            });

            const result = await response.json();

            if (response.status === 401 || response.status === 403) {
                localStorage.removeItem("adminToken");
                localStorage.removeItem("adminUser");
                window.location.href = "login.html";
                return;
            }

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Unable to load statistics.");
            }

            const data = result.dashboard;
            const fees = data.fees || {};

            document.getElementById("totalStudents").textContent =
                formatNumber(data.totalStudents);

            document.getElementById("totalTeachers").textContent =
                formatNumber(data.totalTeachers);

            document.getElementById("totalAdmissions").textContent =
                formatNumber(data.totalAdmissions);

            document.getElementById("pendingAdmissions").textContent =
                formatNumber(data.pendingAdmissions);

            document.getElementById("totalClasses").textContent =
                formatNumber(data.totalClasses);

            document.getElementById("totalEnquiries").textContent =
                formatNumber(data.totalEnquiries);

            document.getElementById("collectedFees").textContent =
                formatCurrency(fees.collectedFees);

            document.getElementById("pendingFees").textContent =
                formatCurrency(fees.pendingFees);

            document.getElementById("totalGalleryImages").textContent =
                formatNumber(data.totalGalleryImages);

            if (message) {
                message.textContent = "Dashboard statistics updated successfully.";
            }

        } catch (error) {
            console.error("Dashboard Statistics Error:", error);

            if (message) {
                message.textContent = error.message || "Unable to connect to the server.";
            }

        } finally {
            if (refreshButton) {
                refreshButton.disabled = false;
                refreshButton.textContent = "↻ Refresh";
            }
        }
    }

    if (refreshButton) {
        refreshButton.addEventListener("click", loadDashboardStats);
    }

    loadDashboardStats();
})();


/* =========================================
   STUDENT MANAGEMENT
========================================= */

(function () {
    const studentTable = document.getElementById("studentsTableBody");

    // Run only on Student Management page
    if (!studentTable) return;

    const token = localStorage.getItem("adminToken");

    const studentModal = document.getElementById("studentModal");
    const parentModal = document.getElementById("parentModal");

    const studentForm = document.getElementById("studentForm");
    const parentForm = document.getElementById("parentForm");

    const studentMessage = document.getElementById("studentMessage");
    const studentFormMessage = document.getElementById("studentFormMessage");
    const parentFormMessage = document.getElementById("parentFormMessage");

    const classFilter = document.getElementById("classFilter");
    const classSelect = document.getElementById("classId");
    const searchInput = document.getElementById("studentSearch");

    let allStudents = [];
    let allClasses = [];

    const headers = {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
    };

    // Safe HTML output
    function escapeStudentHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    // Show messages
    function showStudentMessage(element, message, type = "") {
        element.textContent = message;
        element.className = `form-message ${type}`;
    }

    // API request helper
    async function studentRequest(url, options = {}) {
        const response = await fetch(`${API_BASE_URL}${url}`, {
            ...options,
            headers: {
                ...headers,
                ...(options.headers || {})
            }
        });

        const data = await response.json().catch(() => ({}));

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("adminToken");
            localStorage.removeItem("adminUser");
            window.location.href = "login.html";
            throw new Error("Session expired. Please login again.");
        }

        if (!response.ok || data.success === false) {
            throw new Error(data.message || "Something went wrong.");
        }

        return data;
    }

    // Load Classes
    async function loadStudentClasses() {
        try {
            const data = await studentRequest("/classes");

            allClasses = data.classes || [];

            classSelect.innerHTML = '<option value="">Select Class</option>';
            classFilter.innerHTML = '<option value="">All Classes</option>';

            allClasses.forEach(classItem => {
                const className = classItem.class_name;
                const section = classItem.section
                    ? ` - ${classItem.section}`
                    : "";

                const optionText = className + section;

                classSelect.innerHTML += `
                    <option value="${classItem.id}">
                        ${escapeStudentHTML(optionText)}
                    </option>
                `;

                classFilter.innerHTML += `
                    <option value="${escapeStudentHTML(className)}">
                        ${escapeStudentHTML(optionText)}
                    </option>
                `;
            });

        } catch (error) {
            showStudentMessage(studentMessage, error.message, "error");
        }
    }

    // Load Students
    async function loadStudents() {
        studentTable.innerHTML = `
            <tr><td colspan="8">Loading students...</td></tr>
        `;

        try {
            const data = await studentRequest("/students");

            allStudents = data.students || [];

            updateStudentStatistics();
            renderStudents();

            showStudentMessage(studentMessage, "Student records loaded successfully.", "success");

        } catch (error) {
            studentTable.innerHTML = `
                <tr><td colspan="8">Unable to load students.</td></tr>
            `;

            showStudentMessage(studentMessage, error.message, "error");
        }
    }

    // Update Statistics
    function updateStudentStatistics() {
        const total = allStudents.length;

        const active = allStudents.filter(student =>
            student.status === "active"
        ).length;

        document.getElementById("studentTotal").textContent = total;
        document.getElementById("activeStudents").textContent = active;
        document.getElementById("inactiveStudents").textContent = total - active;
    }

    // Render Students
    
// Render Students
function renderStudents() {
    const search = searchInput.value.trim().toLowerCase();
    const selectedClass = classFilter.value;

    const filteredStudents = allStudents.filter(student => {
        const searchableText = [
            student.full_name,
            student.admission_number,
            student.email,
            student.class_name,
            student.parent_name,
            student.parent_phone
        ].join(" ").toLowerCase();

        const matchesSearch = searchableText.includes(search);
        const matchesClass = !selectedClass ||
            student.class_name === selectedClass;

        return matchesSearch && matchesClass;
    });

    if (filteredStudents.length === 0) {
        studentTable.innerHTML = `
            <tr>
                <td colspan="8">No students found.</td>
            </tr>
        `;
        return;
    }

    studentTable.innerHTML = filteredStudents.map(student => {
        const status = student.status || "active";

        return `
            <tr>
                <td>${escapeStudentHTML(student.admission_number)}</td>

                <td>
                    <strong>${escapeStudentHTML(student.full_name)}</strong>
                </td>

                <td>
                    ${escapeStudentHTML(student.class_name || "N/A")}
                    ${student.section
                        ? ` - ${escapeStudentHTML(student.section)}`
                        : ""}
                </td>

                <td>${escapeStudentHTML(student.email)}</td>

                <td>${escapeStudentHTML(student.parent_name || "—")}</td>

                <td>${escapeStudentHTML(student.parent_phone || "—")}</td>

                <td>
                    <span class="status-badge status-${escapeStudentHTML(status)}">
                        ${escapeStudentHTML(status)}
                    </span>
                </td>

                <td>
                    <button class="edit-btn" data-action="edit"
                        data-id="${student.id}">
                        Edit
                    </button>

                    <button class="parent-btn" data-action="parent"
                        data-id="${student.id}">
                        Parent
                    </button>

                    <button class="delete-btn" data-action="delete"
                        data-id="${student.id}">
                        Delete
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}


    // Open Add Student Modal
    document.getElementById("addStudentButton").addEventListener("click", () => {
        studentForm.reset();

        document.getElementById("studentId").value = "";
        document.getElementById("studentModalTitle").textContent = "Add New Student";
        document.getElementById("passwordGroup").style.display = "flex";
        document.getElementById("studentPassword").required = true;
        document.getElementById("saveStudentButton").textContent = "Save Student";

        showStudentMessage(studentFormMessage, "");
        studentModal.classList.add("show");
    });

    // Close Student Modal
    function closeStudentModal() {
        studentModal.classList.remove("show");
        studentForm.reset();
    }

    document.getElementById("closeStudentModal").addEventListener("click", closeStudentModal);
    document.getElementById("cancelStudentForm").addEventListener("click", closeStudentModal);

    // Add / Update Student
    studentForm.addEventListener("submit", async event => {
        event.preventDefault();

        const studentId = document.getElementById("studentId").value;

        const payload = {
            fullName: document.getElementById("fullName").value.trim(),
            email: document.getElementById("studentEmail").value.trim(),
            phone: document.getElementById("studentPhone").value.trim(),
            admissionNumber: document.getElementById("admissionNumber").value.trim(),
            dateOfBirth: document.getElementById("dateOfBirth").value || null,
            gender: document.getElementById("gender").value || null,
            classId: Number(classSelect.value),
            address: document.getElementById("studentAddress").value.trim(),
            admissionDate: document.getElementById("admissionDate").value || null
        };

        if (!studentId) {
            payload.password = document.getElementById("studentPassword").value;
        } else {
            payload.status = document.getElementById("studentStatus").value;
        }

        const saveButton = document.getElementById("saveStudentButton");

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        try {
            const url = studentId
                ? `/students/${studentId}`
                : "/students";

            await studentRequest(url, {
                method: studentId ? "PUT" : "POST",
                body: JSON.stringify(payload)
            });

            showStudentMessage(
                studentFormMessage,
                studentId
                    ? "Student updated successfully."
                    : "Student added successfully.",
                "success"
            );

            await loadStudents();

            setTimeout(closeStudentModal, 700);

        } catch (error) {
            showStudentMessage(studentFormMessage, error.message, "error");
        } finally {
            saveButton.disabled = false;
            saveButton.textContent = studentId ? "Update Student" : "Save Student";
        }
    });

    // Table Actions: Edit, Parent, Delete
    studentTable.addEventListener("click", async event => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const studentId = button.dataset.id;
        const action = button.dataset.action;

        const student = allStudents.find(item =>
            String(item.id) === String(studentId)
        );

        if (!student) return;

        // Edit Student
        if (action === "edit") {
            try {
                const data = await studentRequest(`/students/${studentId}`);
                const record = data.student || data;

                studentForm.reset();

                document.getElementById("studentId").value = record.id;
                document.getElementById("fullName").value = record.full_name || "";
                document.getElementById("admissionNumber").value = record.admission_number || "";
                document.getElementById("studentEmail").value = record.email || "";
                document.getElementById("dateOfBirth").value =
                    record.date_of_birth ? record.date_of_birth.substring(0, 10) : "";
                document.getElementById("gender").value = record.gender || "";
                document.getElementById("classId").value = record.class_id || "";
                document.getElementById("admissionDate").value =
                    record.admission_date ? record.admission_date.substring(0, 10) : "";
                document.getElementById("studentPhone").value = record.phone || "";
                document.getElementById("studentStatus").value = record.status || "active";
                document.getElementById("studentAddress").value = record.address || "";

                document.getElementById("studentModalTitle").textContent = "Edit Student";
                document.getElementById("passwordGroup").style.display = "none";
                document.getElementById("studentPassword").required = false;
                document.getElementById("saveStudentButton").textContent = "Update Student";

                showStudentMessage(studentFormMessage, "");
                studentModal.classList.add("show");

            } catch (error) {
                showStudentMessage(studentMessage, error.message, "error");
            }
        }

        // Link Parent
        if (action === "parent") {
            document.getElementById("parentStudentId").value = studentId;
            document.getElementById("parentUserId").value = "";

            showStudentMessage(parentFormMessage, "");
            parentModal.classList.add("show");
        }

        // Delete Student
        if (action === "delete") {
            const confirmed = confirm(
                `Are you sure you want to delete ${student.full_name}? This action may permanently delete associated student records.`
            );

            if (!confirmed) return;

            try {
                await studentRequest(`/students/${studentId}`, {
                    method: "DELETE"
                });

                showStudentMessage(studentMessage, "Student deleted successfully.", "success");
                await loadStudents();

            } catch (error) {
                showStudentMessage(studentMessage, error.message, "error");
            }
        }
    });

    // Parent Modal
    function closeParentModal() {
        parentModal.classList.remove("show");
        parentForm.reset();
    }

    document.getElementById("closeParentModal").addEventListener("click", closeParentModal);
    document.getElementById("cancelParentForm").addEventListener("click", closeParentModal);

   
// Link Parent Account
parentForm.addEventListener("submit", async event => {
    event.preventDefault();

    const studentId = document.getElementById("parentStudentId").value;
    const parentUserId = Number(document.getElementById("parentUserId").value);

    try {
        await studentRequest(`/students/${studentId}/link-parent`, {
            method: "PUT",
            body: JSON.stringify({ parentUserId })
        });

        showStudentMessage(
            parentFormMessage,
            "Parent linked successfully.",
            "success"
        );

        await loadStudents();

        setTimeout(closeParentModal, 700);

    } catch (error) {
        showStudentMessage(parentFormMessage, error.message, "error");
    }
});


    // Search and Class Filter
    searchInput.addEventListener("input", renderStudents);
    classFilter.addEventListener("change", renderStudents);

    // Refresh
    document.getElementById("refreshStudents").addEventListener("click", async () => {
        await loadStudentClasses();
        await loadStudents();
    });

    // Close modals on outside click
    [studentModal, parentModal].forEach(modal => {
        modal.addEventListener("click", event => {
            if (event.target === modal) {
                modal.classList.remove("show");
            }
        });
    });

    // Initial Load
    async function initializeStudentPage() {
        await loadStudentClasses();
        await loadStudents();
    }

    initializeStudentPage();

})();
// ==========================================
// TEACHER MANAGEMENT
// ==========================================

(() => {
    const tableBody = document.getElementById("teachersTableBody");

    // Run only on Teacher Management page
    if (!tableBody) return;

    const API_URL = `${API_BASE_URL}/teachers`;

    const teacherModal = document.getElementById("teacherModal");
    const teacherForm = document.getElementById("teacherForm");
    const message = document.getElementById("teachersMessage");
    const formMessage = document.getElementById("teacherFormMessage");

    const addButton = document.getElementById("addTeacherBtn");
    const refreshButton = document.getElementById("refreshTeachersBtn");
    const closeButton = document.getElementById("closeTeacherModal");
    const cancelButton = document.getElementById("cancelTeacherBtn");

    let teachers = [];
    let editingTeacherId = null;

    const fields = {
        fullName: document.getElementById("teacherFullName"),
        email: document.getElementById("teacherEmail"),
        password: document.getElementById("teacherPassword"),
        phone: document.getElementById("teacherPhone"),
        qualification: document.getElementById("teacherQualification"),
        subject: document.getElementById("teacherSubject"),
        joiningDate: document.getElementById("teacherJoiningDate"),
        status: document.getElementById("teacherStatus")
    };

    // Safe HTML output
    function escapeTeacherHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    // API request helper
    async function teacherRequest(url, options = {}) {
        const token = localStorage.getItem("adminToken");

        const response = await fetch(url, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
                ...(options.headers || {})
            }
        });

        const data = await response.json();

        if (!response.ok || data.success === false) {
            throw new Error(data.message || "Something went wrong.");
        }

        return data;
    }

    // Load all teachers
    async function loadTeachers() {
        tableBody.innerHTML = `
            <tr><td colspan="7">Loading teachers...</td></tr>
        `;

        message.textContent = "";

        try {
            const data = await teacherRequest(API_URL);

            teachers = data.teachers || [];

            renderTeachers();
            updateTeacherStats();

        } catch (error) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7">${escapeTeacherHTML(error.message)}</td>
                </tr>
            `;

            message.textContent = error.message;
        }
    }

    // Display teacher records
    function renderTeachers() {
        const search = document.getElementById("teacherSearch")
            .value.trim().toLowerCase();

        const filtered = teachers.filter(teacher => {
            const searchableText = [
                teacher.full_name,
                teacher.email,
                teacher.subject,
                teacher.qualification,
                teacher.phone
            ].join(" ").toLowerCase();

            return searchableText.includes(search);
        });

        if (!filtered.length) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7">No teachers found.</td>
                </tr>
            `;
            return;
        }

        tableBody.innerHTML = filtered.map(teacher => {
            const active = Number(teacher.is_active) === 1;

            return `
                <tr>
                    <td>
                        <strong>${escapeTeacherHTML(teacher.full_name)}</strong>
                    </td>

                    <td>${escapeTeacherHTML(teacher.email)}</td>

                    <td>${escapeTeacherHTML(teacher.subject)}</td>

                    <td>${escapeTeacherHTML(teacher.qualification)}</td>

                    <td>${escapeTeacherHTML(
                        teacher.joining_date || "Not provided"
                    )}</td>

                    <td>
                        <span class="status-badge ${active ? "status-active" : "status-inactive"}">
                            ${active ? "Active" : "Inactive"}
                        </span>
                    </td>

                    <td>
                        <button
                            type="button"
                            class="secondary-btn"
                            data-action="edit"
                            data-id="${teacher.id}">
                            Edit
                        </button>

                        <button
                            type="button"
                            class="secondary-btn"
                            data-action="toggle"
                            data-id="${teacher.id}">
                            ${active ? "Deactivate" : "Activate"}
                        </button>
                    </td>
                </tr>
            `;
        }).join("");
    }

    // Update teacher statistics
    function updateTeacherStats() {
        const total = teachers.length;
        const active = teachers.filter(
            teacher => Number(teacher.is_active) === 1
        ).length;

        document.getElementById("totalTeachersCount").textContent = total;
        document.getElementById("activeTeachersCount").textContent = active;
        document.getElementById("inactiveTeachersCount").textContent = total - active;
    }

    // Open add teacher modal
    function openAddModal() {
        editingTeacherId = null;
        teacherForm.reset();

        document.getElementById("teacherModalTitle").textContent =
            "Add New Teacher";

        document.getElementById("saveTeacherBtn").textContent =
            "Save Teacher";

        document.getElementById("teacherPasswordGroup").style.display = "";
        document.getElementById("teacherStatusGroup").style.display = "none";

        fields.password.required = true;
        formMessage.textContent = "";

        teacherModal.classList.add("active");
    }

    // Open edit teacher modal
    async function openEditModal(id) {
        try {
            const data = await teacherRequest(`${API_URL}/${id}`);
            const teacher = data.teacher;

            if (!teacher) {
                throw new Error("Teacher record not found.");
            }

            editingTeacherId = id;
            teacherForm.reset();

            fields.fullName.value = teacher.full_name || "";
            fields.email.value = teacher.email || "";
            fields.password.value = "";
            fields.phone.value = teacher.phone || "";
            fields.qualification.value = teacher.qualification || "";
            fields.subject.value = teacher.subject || "";
            fields.joiningDate.value =
                teacher.joining_date ? teacher.joining_date.substring(0, 10) : "";

            fields.status.value = Number(teacher.is_active) === 1 ? "1" : "0";

            document.getElementById("teacherModalTitle").textContent =
                "Edit Teacher";

            document.getElementById("saveTeacherBtn").textContent =
                "Update Teacher";

            document.getElementById("teacherPasswordGroup").style.display = "none";
            document.getElementById("teacherStatusGroup").style.display = "";

            fields.password.required = false;
            formMessage.textContent = "";

            teacherModal.classList.add("active");

        } catch (error) {
            message.textContent = error.message;
        }
    }

    // Close modal
    function closeModal() {
        teacherModal.classList.remove("active");
        teacherForm.reset();
        editingTeacherId = null;
    }

    // Add or update teacher
    teacherForm.addEventListener("submit", async event => {
        event.preventDefault();

        const payload = {
            fullName: fields.fullName.value.trim(),
            email: fields.email.value.trim(),
            qualification: fields.qualification.value.trim(),
            subject: fields.subject.value.trim(),
            phone: fields.phone.value.trim(),
            joiningDate: fields.joiningDate.value || null
        };

        if (!editingTeacherId) {
            payload.password = fields.password.value;
        } else {
            payload.isActive = Number(fields.status.value);
        }

        const saveButton = document.getElementById("saveTeacherBtn");

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        formMessage.textContent = "";

        try {
            if (editingTeacherId) {
                await teacherRequest(`${API_URL}/${editingTeacherId}`, {
                    method: "PUT",
                    body: JSON.stringify(payload)
                });

                message.textContent = "Teacher updated successfully.";

            } else {
                await teacherRequest(API_URL, {
                    method: "POST",
                    body: JSON.stringify(payload)
                });

                message.textContent = "Teacher added successfully.";
            }

            closeModal();
            await loadTeachers();

        } catch (error) {
            formMessage.textContent = error.message;

        } finally {
            saveButton.disabled = false;
            saveButton.textContent = editingTeacherId
                ? "Update Teacher"
                : "Save Teacher";
        }
    });

    // Activate / deactivate teacher
    async function toggleTeacher(id) {
        const teacher = teachers.find(item => Number(item.id) === Number(id));

        if (!teacher) return;

        const currentlyActive = Number(teacher.is_active) === 1;
        const action = currentlyActive ? "deactivate" : "activate";

        if (!confirm(`Are you sure you want to ${action} ${teacher.full_name}?`)) {
            return;
        }

        try {
            if (currentlyActive) {
                await teacherRequest(`${API_URL}/${id}`, {
                    method: "DELETE"
                });
            } else {
                await teacherRequest(`${API_URL}/${id}`, {
                    method: "PUT",
                    body: JSON.stringify({
                        fullName: teacher.full_name,
                        email: teacher.email,
                        qualification: teacher.qualification,
                        subject: teacher.subject,
                        phone: teacher.phone || "",
                        joiningDate: teacher.joining_date || null,
                        isActive: 1
                    })
                });
            }

            message.textContent = `Teacher ${action}d successfully.`;
            await loadTeachers();

        } catch (error) {
            message.textContent = error.message;
        }
    }

    // Table actions
    tableBody.addEventListener("click", event => {
        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const id = Number(button.dataset.id);

        if (button.dataset.action === "edit") {
            openEditModal(id);
        }

        if (button.dataset.action === "toggle") {
            toggleTeacher(id);
        }
    });

    // Search
    document.getElementById("teacherSearch")
        .addEventListener("input", renderTeachers);

    // Buttons
    addButton.addEventListener("click", openAddModal);
    refreshButton.addEventListener("click", loadTeachers);
    closeButton.addEventListener("click", closeModal);
    cancelButton.addEventListener("click", closeModal);

    // Close modal when clicking outside
    teacherModal.addEventListener("click", event => {
        if (event.target === teacherModal) {
            closeModal();
        }
    });

    // Initial load
    loadTeachers();

})();



/* =========================================
   PARENT MANAGEMENT
========================================= */

(() => {
    const API_URL = `${API_BASE_URL}/parents`;
    const STUDENTS_API_URL = `${API_BASE_URL}/students`;

    const tableBody = document.getElementById("parentsTableBody");

    // Run only on Parents page
    if (!tableBody) return;

    const parentModal = document.getElementById("parentModal");
    const linkParentModal = document.getElementById("linkParentModal");

    const parentForm = document.getElementById("parentForm");
    const linkParentForm = document.getElementById("linkParentForm");

    const searchInput = document.getElementById("parentSearch");

    let allParents = [];

    // Admin token
    const getToken = () => {
        return localStorage.getItem("adminToken");
    };

    // API request helper
    const request = async (url, options = {}) => {
        const response = await fetch(url, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${getToken()}`,
                ...(options.headers || {})
            }
        });

        const data = await response.json().catch(() => ({}));

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("adminToken");
            localStorage.removeItem("adminUser");
            window.location.replace("login.html");

            throw new Error("Session expired. Please login again.");
        }

        if (!response.ok || data.success === false) {
            throw new Error(data.message || "Something went wrong.");
        }

        return data;
    };

    // Safe HTML output
    const escapeHTML = (value) => {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    };

    // Messages
    const showMessage = (elementId, message, type = "success") => {
        const element = document.getElementById(elementId);

        if (!element) return;

        element.textContent = message;
        element.style.color =
            type === "error" ? "#dc2626" : "#15803d";

        element.style.marginTop = "12px";
    };

    const clearMessage = (elementId) => {
        const element = document.getElementById(elementId);

        if (element) {
            element.textContent = "";
        }
    };

    // Format date
    const formatDate = (value) => {
        if (!value) return "—";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return "—";

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    // Load parents
    const loadParents = async () => {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7">Loading parents...</td>
            </tr>
        `;

        try {
            const data = await request(API_URL);

            allParents = data.parents || [];

            renderParents(allParents);
            updateParentStats();

            showMessage(
                "parentsMessage",
                `${allParents.length} parent account(s) loaded.`
            );

        } catch (error) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7">Unable to load parents.</td>
                </tr>
            `;

            showMessage(
                "parentsMessage",
                error.message,
                "error"
            );
        }
    };

    
    // Render parent table
    const renderParents = (parents) => {
        if (!parents.length) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7">No parents found.</td>
                </tr>
            `;

            return;
        }

        tableBody.innerHTML = parents.map(parent => {
            const active = Number(parent.is_active) === 1;

            return `
                <tr>
                    <td>${Number(parent.id)}</td>

                    <td>
                        <strong>${escapeHTML(parent.full_name)}</strong>
                    </td>

                    <td>${escapeHTML(parent.email)}</td>

                    <td>${escapeHTML(parent.phone || "—")}</td>

                    <td>
                        <span class="status-badge ${
                            active ? "status-active" : "status-inactive"
                        }">
                            ${active ? "Active" : "Inactive"}
                        </span>
                    </td>

                    <td>${formatDate(parent.created_at)}</td>

                    <td>
                        <button
                            type="button"
                            class="secondary-btn"
                            data-action="link"
                            data-id="${Number(parent.id)}">
                            Link Student
                        </button>
                    </td>
                </tr>
            `;
        }).join("");
    };


    // Update parent statistics
    const updateParentStats = () => {
        const total = allParents.length;

        const active = allParents.filter(
            parent => Number(parent.is_active) === 1
        ).length;

        document.getElementById("totalParentsCount").textContent = total;

        document.getElementById("activeParentsCount").textContent = active;

        // Linked parent count is not currently provided by the API.
        document.getElementById("linkedParentsCount").textContent = "—";
    };

    // Load students for linking
    const loadStudents = async () => {
        const select = document.getElementById("linkStudentSelect");

        select.innerHTML = `
            <option value="">Loading students...</option>
        `;

        try {
            const data = await request(STUDENTS_API_URL);

            const students = data.students || [];

            if (!students.length) {
                select.innerHTML = `
                    <option value="">No students available</option>
                `;

                return;
            }

            select.innerHTML = `
                <option value="">Select a student</option>

                ${students.map(student => `
                    <option value="${Number(student.id)}">
                        ${escapeHTML(student.full_name)}
                        ${student.admission_number
                            ? ` (${escapeHTML(student.admission_number)})`
                            : ""}
                    </option>
                `).join("")}
            `;

        } catch (error) {
            select.innerHTML = `
                <option value="">Unable to load students</option>
            `;

            showMessage(
                "linkParentMessage",
                error.message,
                "error"
            );
        }
    };

    // Open Add Parent modal
    const openAddModal = () => {
        parentForm.reset();

        clearMessage("parentFormMessage");

        parentModal.classList.add("active");
    };

    // Close Add Parent modal
    const closeAddModal = () => {
        parentModal.classList.remove("active");

        parentForm.reset();

        clearMessage("parentFormMessage");
    };

    // Open Link Parent modal
    const openLinkModal = async (parentId) => {
        document.getElementById("selectedParentId").value = parentId;

        linkParentForm.reset();

        clearMessage("linkParentMessage");

        linkParentModal.classList.add("active");

        await loadStudents();
    };

    // Close Link Parent modal
    const closeLinkModal = () => {
        linkParentModal.classList.remove("active");

        linkParentForm.reset();

        clearMessage("linkParentMessage");
    };

    // Add Parent
    parentForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const saveButton = document.getElementById("saveParentBtn");

        const parentData = {
            fullName: document.getElementById("parentFullName").value.trim(),
            email: document.getElementById("parentEmail").value.trim(),
            password: document.getElementById("parentPassword").value,
            phone: document.getElementById("parentPhone").value.trim()
        };

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        try {
            const data = await request(API_URL, {
                method: "POST",
                body: JSON.stringify(parentData)
            });

            showMessage(
                "parentFormMessage",
                data.message || "Parent added successfully."
            );

            await loadParents();

            setTimeout(closeAddModal, 700);

        } catch (error) {
            showMessage(
                "parentFormMessage",
                error.message,
                "error"
            );

        } finally {
            saveButton.disabled = false;
            saveButton.textContent = "Save Parent";
        }
    });

    // Link Parent With Student
    linkParentForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const studentId =
            document.getElementById("linkStudentSelect").value;

        const parentUserId =
            document.getElementById("selectedParentId").value;

        if (!studentId || !parentUserId) {
            showMessage(
                "linkParentMessage",
                "Please select a student.",
                "error"
            );

            return;
        }

        const saveButton =
            document.getElementById("saveLinkParentBtn");

        saveButton.disabled = true;
        saveButton.textContent = "Linking...";

        try {
            const data = await request(
                `${STUDENTS_API_URL}/${studentId}/link-parent`,
                {
                    method: "PUT",
                    body: JSON.stringify({
                        parentUserId: Number(parentUserId)
                    })
                }
            );

            showMessage(
                "linkParentMessage",
                data.message || "Parent linked successfully."
            );

            setTimeout(closeLinkModal, 700);

        } catch (error) {
            showMessage(
                "linkParentMessage",
                error.message,
                "error"
            );

        } finally {
            saveButton.disabled = false;
            saveButton.textContent = "Link Student";
        }
    });

    // Parent table actions
    tableBody.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const parentId = button.dataset.id;

        if (button.dataset.action === "link") {
            openLinkModal(parentId);
        }
    });

    // Search parents
    searchInput.addEventListener("input", () => {
        const query = searchInput.value.toLowerCase().trim();

        const filtered = allParents.filter(parent => {
            return [
                parent.full_name,
                parent.email,
                parent.phone
            ].some(value =>
                String(value || "").toLowerCase().includes(query)
            );
        });

        renderParents(filtered);
    });

    // Buttons
    document.getElementById("addParentBtn")
        .addEventListener("click", openAddModal);

    document.getElementById("closeParentModal")
        .addEventListener("click", closeAddModal);

    document.getElementById("cancelParentBtn")
        .addEventListener("click", closeAddModal);

    document.getElementById("closeLinkParentModal")
        .addEventListener("click", closeLinkModal);

    document.getElementById("cancelLinkParentBtn")
        .addEventListener("click", closeLinkModal);

    document.getElementById("refreshParentsBtn")
        .addEventListener("click", () => {
            searchInput.value = "";
            loadParents();
        });

    // Close modal on backdrop click
    parentModal.addEventListener("click", (event) => {
        if (event.target === parentModal) {
            closeAddModal();
        }
    });

    linkParentModal.addEventListener("click", (event) => {
        if (event.target === linkParentModal) {
            closeLinkModal();
        }
    });

    // Initial load
    loadParents();

})();

