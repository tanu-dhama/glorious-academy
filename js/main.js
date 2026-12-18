
document.addEventListener("DOMContentLoaded", () => {

    // =================================
    // MOBILE NAVIGATION
    // =================================

    const mobileNav = document.querySelector(".mobile-nav");

    if (mobileNav) {
        mobileNav.addEventListener("change", function () {
            if (this.value) {
                window.location.href = this.value;
            }
        });
    }


    // =================================
    // CONTACT FORM VALIDATION
    // =================================

    const contactForm = document.getElementById("contactForm");

    if (contactForm) {
        contactForm.addEventListener("submit", function (event) {
            event.preventDefault();

            if (!contactForm.checkValidity()) {
                contactForm.reportValidity();
                return;
            }

            const message = document.getElementById("contactMessage");

            if (message) {
                message.textContent =
                    "Your form is ready. Online submission will be enabled after backend integration.";
                message.style.color = "#0A2A5E";
            }
        });
    }


  

   
    // =================================
    // ADMISSION FORM VALIDATION
    // =================================

    const admissionForm = document.getElementById("admissionForm");

    if (admissionForm) {
        const submitButton = admissionForm.querySelector('button[type="submit"]');
        const originalText = submitButton.textContent;

        const message = document.createElement("p");
        message.id = "admissionResponse";
        message.style.cssText =
            "margin-top:15px;padding:12px;border-radius:8px;display:none;";
        admissionForm.appendChild(message);

        admissionForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            if (!admissionForm.reportValidity()) return;

            const payload = {
                studentName: document.getElementById("studentName").value.trim(),
                dob: document.getElementById("dob").value,
                gender: document.getElementById("gender").value,
                applyingClass: document.getElementById("classApplying").value,
                parentName:
                    "Father: " + document.getElementById("fatherName").value.trim() +
                    " | Mother: " + document.getElementById("motherName").value.trim(),
                phone: document.getElementById("parentPhone").value.trim(),
                email: document.getElementById("parentEmail").value.trim(),
                address: document.getElementById("address").value.trim()
            };

            submitButton.disabled = true;
            submitButton.textContent = "Submitting...";
            message.style.display = "none";

            try {
                const response = await fetch(
                    "https://glorious-academy.onrender.com/api/admissions",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(payload)
                    }
                );

                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(result.message || "Application submission failed.");
                }

                message.style.display = "block";
                message.style.background = "#e8f7ed";
                message.style.color = "#176b35";
                message.textContent =
                    "✓ " + result.message +
                    " Application ID: " + result.admissionId;

                admissionForm.reset();

            } catch (error) {
                message.style.display = "block";
                message.style.background = "#fdecec";
                message.style.color = "#a12626";
                message.textContent =
                    "Unable to submit application: " + error.message;

            } finally {
                submitButton.disabled = false;
                submitButton.textContent = originalText;
            }
        });
    }



    // =================================
    // RESULT FORM
    // =================================

    const resultForm = document.getElementById("resultForm");

    if (resultForm) {
        resultForm.addEventListener("submit", function (event) {
            event.preventDefault();

            if (!resultForm.checkValidity()) {
                resultForm.reportValidity();
                return;
            }

            const resultMessage =
                document.getElementById("resultMessage");

            if (resultMessage) {
                resultMessage.textContent =
                    "Result lookup will be available after the student database is connected.";
                resultMessage.style.color = "#0A2A5E";
            }
        });
    }


    // =================================
    // CURRENT YEAR IN FOOTER
    // =================================

    const yearElements = document.querySelectorAll(".current-year");

    yearElements.forEach((element) => {
        element.textContent = new Date().getFullYear();
    });


    // =================================
    // FAQ ACCORDION
    // =================================

    const faqQuestions = document.querySelectorAll(".faq-question");

    faqQuestions.forEach((question) => {
        question.addEventListener("click", function () {
            const answer = this.nextElementSibling;
            const isOpen = this.classList.contains("active");

            document.querySelectorAll(".faq-question").forEach((item) => {
                item.classList.remove("active");

                if (item.nextElementSibling) {
                    item.nextElementSibling.style.display = "none";
                }
            });

            if (!isOpen && answer) {
                this.classList.add("active");
                answer.style.display = "block";
            }
        });
    });

});
