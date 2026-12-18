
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
        admissionForm.addEventListener("submit", function (event) {
            event.preventDefault();

            if (!admissionForm.checkValidity()) {
                admissionForm.reportValidity();
                return;
            }

            alert(
                "Your admission form is ready. Online submission will be enabled after backend integration."
            );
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
