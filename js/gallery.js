
const GALLERY_API_URL = "https://glorious-academy.onrender.com/api/gallery";
const GALLERY_IMAGE_BASE_URL = "https://glorious-academy.onrender.com";

const galleryContainer = document.getElementById("gallery");
const galleryFilters = document.getElementById("galleryFilters");
const lightbox = document.getElementById("galleryLightbox");
const lightboxImage = document.getElementById("lightboxImage");
const lightboxTitle = document.getElementById("lightboxTitle");
const closeLightbox = document.getElementById("closeGalleryLightbox");

let allGalleryImages = [];
let activeCategory = "All";

function escapeGalleryText(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function getGalleryImageUrl(path) {
    if (!path || !path.startsWith("/uploads/")) return "";
    return GALLERY_IMAGE_BASE_URL + path;
}

function renderGallery() {
    const filteredImages = activeCategory === "All"
        ? allGalleryImages
        : allGalleryImages.filter(image =>
            (image.category || "").toLowerCase() === activeCategory.toLowerCase()
        );

    if (filteredImages.length === 0) {
        galleryContainer.innerHTML = `
            <p class="lead">No images found in this category.</p>
        `;
        return;
    }

    galleryContainer.innerHTML = filteredImages.map(image => {
        const title = escapeGalleryText(image.title || "School Gallery");
        const category = escapeGalleryText(image.category || "General");
        const imageUrl = getGalleryImageUrl(image.image_path);

        if (!imageUrl) return "";

        return `
            <div class="card">
                <img
                    src="${escapeGalleryText(imageUrl)}"
                    alt="${title}"
                    loading="lazy"
                    data-image-url="${escapeGalleryText(imageUrl)}"
                    data-image-title="${title}"
                >
                <h3>${title}</h3>
                <p>${category}</p>
            </div>
        `;
    }).join("");
}

async function loadPublicGallery() {
    try {
        const response = await fetch(GALLERY_API_URL);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load gallery.");
        }

        allGalleryImages = data.images || [];
        renderGallery();

    } catch (error) {
        console.error("Gallery Error:", error);
        galleryContainer.innerHTML = `
            <p class="lead">Gallery images could not be loaded. Please try again later.</p>
        `;
    }
}

galleryFilters.addEventListener("click", event => {
    const button = event.target.closest("button[data-category]");
    if (!button) return;

    activeCategory = button.dataset.category;

    galleryFilters.querySelectorAll("button").forEach(item => {
        item.classList.toggle("active", item === button);
    });

    renderGallery();
});

galleryContainer.addEventListener("click", event => {
    const image = event.target.closest("img[data-image-url]");
    if (!image) return;

    lightboxImage.src = image.dataset.imageUrl;
    lightboxTitle.textContent = image.dataset.imageTitle;
    lightbox.classList.add("show");
});

function closeGalleryPreview() {
    lightbox.classList.remove("show");
    lightboxImage.src = "";
}

closeLightbox.addEventListener("click", closeGalleryPreview);

lightbox.addEventListener("click", event => {
    if (event.target === lightbox) {
        closeGalleryPreview();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeGalleryPreview();
    }
});

loadPublicGallery();
