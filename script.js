"use strict";

// Preview on hover or keyboard focus. Links retain native navigation.
const routes = [...document.querySelectorAll(".route-link")];
const preview = document.querySelector(".division-preview");
const previewImage = document.querySelector("#preview-image");
const previewLabel = document.querySelector("#preview-label");
const previewTitle = document.querySelector("#preview-title");

function previewDivision(route) {
    if (!preview || !previewImage || !previewLabel || !previewTitle) return;
    routes.forEach((item) => item.classList.toggle("is-previewed", item === route));
    preview.dataset.preview = route.dataset.division;
    previewImage.src = route.querySelector(".route-thumb").src;
    previewLabel.textContent = route.querySelector(".route-label").textContent;
    previewTitle.textContent = route.querySelector(".route-copy strong").firstChild.textContent.trim();
}

for (const route of routes) {
    route.addEventListener("pointerenter", (event) => {
        if (event.pointerType !== "touch") previewDivision(route);
    });
    route.addEventListener("focus", () => previewDivision(route));
}
