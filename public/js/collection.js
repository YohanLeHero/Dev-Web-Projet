
document.addEventListener("DOMContentLoaded", () => {
    const cards = document.querySelectorAll(".collection-card");

    const modal = document.getElementById("card-modal");
    const overlay = document.getElementById("modal-overlay");
    const closeButton = document.getElementById("modal-close");

    const modalImage = document.getElementById("modal-image");
    const modalName = document.getElementById("modal-name");
    const modalGame = document.getElementById("modal-game");
    const modalDescription = document.getElementById("modal-description");
    const modalRarity = document.getElementById("modal-rarity");
    const modalGenre = document.getElementById("modal-genre");
    const modalQuantity = document.getElementById("modal-quantity");

    const search = document.getElementById("collection-search");
    const gameFilter = document.getElementById("collection-game");
    const genreFilter = document.getElementById("collection-genre");
    const rarityFilter = document.getElementById("collection-rarity");

    function openModal(card) {
        modalImage.src = card.dataset.image;
        modalImage.alt = card.dataset.name || "";

        modalName.textContent = card.dataset.name || "";
        modalGame.textContent = "Jeu : " + (card.dataset.game || "Inconnu");
        modalDescription.textContent =
            card.dataset.description || "Aucune description disponible.";

        modalRarity.textContent = card.dataset.rarity || "";
        modalGenre.textContent = "Genre : " + (card.dataset.genre || "Inconnu");

        const badge = card.querySelector(".duplicate-badge");
        modalQuantity.textContent = badge
            ? "Quantité : " + badge.textContent.replace("×", "").trim()
            : "Quantité : 1";

        modal.hidden = false;
        document.body.classList.add("modal-open");
    }

    function closeModal() {
        modal.hidden = true;
        document.body.classList.remove("modal-open");
    }

    cards.forEach(card => {
        card.addEventListener("click", () => openModal(card));
    });

    closeButton.addEventListener("click", closeModal);
    overlay.addEventListener("click", closeModal);

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !modal.hidden) {
            closeModal();
        }
    });

    function filterCards() {
        const searchValue = search.value.toLowerCase();
        const gameValue = gameFilter.value;
        const genreValue = genreFilter.value;
        const rarityValue = rarityFilter.value;

        cards.forEach(card => {
            const matches =
                card.dataset.name.toLowerCase().includes(searchValue) &&
                (!gameValue || card.dataset.game === gameValue) &&
                (!genreValue || card.dataset.genre === genreValue) &&
                (!rarityValue || card.dataset.rarity === rarityValue);

            card.style.display = matches ? "" : "none";
        });
    }

    search.addEventListener("input", filterCards);
    gameFilter.addEventListener("change", filterCards);
    genreFilter.addEventListener("change", filterCards);
    rarityFilter.addEventListener("change", filterCards);
});
