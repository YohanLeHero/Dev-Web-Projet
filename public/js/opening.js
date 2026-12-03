
document.addEventListener("DOMContentLoaded", () => {
    const page = document.getElementById("openingPage");

    if (!page) return;

    const openButton = document.getElementById("openBoosterButton");
    const message = document.getElementById("openingMessage");
    const boosterPreview = document.getElementById("boosterPreview");

    const cardsOpening = document.getElementById("cardsOpening");
    const card = document.getElementById("openingCard");
    const cardInner = document.getElementById("openingCardInner");

    const cardImage = document.getElementById("revealedCardImage");
    const cardName = document.getElementById("revealedCardName");
    const cardGame = document.getElementById("revealedCardGame");
    const cardRarity = document.getElementById("revealedCardRarity");

    const currentNumber = document.getElementById("currentCardNumber");
    const totalNumber = document.getElementById("totalCards");

    const nextButton = document.getElementById("nextCardButton");
    const instruction = document.getElementById("swipeInstruction");
    const finished = document.getElementById("openingFinished");

    let cards = [];
    let currentIndex = 0;
    let isFlipped = false;
    let startX = 0;
    let startY = 0;
    let requestToken = null;

    function showMessage(text, isError = false) {
        message.textContent = text;
        message.classList.toggle("error", isError);
    }

    function flipCard() {
        if (!cards.length || finished.hidden === false) return;

        isFlipped = !isFlipped;
        cardInner.classList.toggle("is-flipped", isFlipped);

        nextButton.hidden = !isFlipped;
    }

    function displayCard(index) {
        if (index >= cards.length) {
            finishOpening();
            return;
        }

        const current = cards[index];

        currentIndex = index;
        isFlipped = false;

        cardInner.classList.remove("is-flipped");

        cardImage.src = `/api/cards/${current.Id_Carte}/image`;
        cardImage.alt = current.Nom_Personage || "Carte";

        cardName.textContent = current.Nom_Personage || "Carte inconnue";
        cardGame.textContent = current.Nom_Jeu || "";

        cardRarity.textContent = current.Rarete || "Commun";
        const raritySlug = (current.Rarete || "commune")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-");
        card.dataset.rarity = raritySlug;
        cardRarity.dataset.rarity = raritySlug;

        currentNumber.textContent = index + 1;
        totalNumber.textContent = cards.length;

        nextButton.hidden = true;
        instruction.hidden = false;
        card.hidden = false;
    }

    function nextCard() {
        if (!isFlipped) {
            flipCard();
            return;
        }

        displayCard(currentIndex + 1);
    }

    function finishOpening() {
        card.hidden = true;
        nextButton.hidden = true;
        instruction.hidden = true;
        finished.hidden = false;

        showMessage("Toutes tes cartes ont été révélées !");
    }

    async function openBooster() {
        openButton.disabled = true;
        openButton.textContent = "Ouverture en cours...";
        showMessage("Le booster est en cours d'ouverture...");

        requestToken = requestToken ||
            (window.crypto?.randomUUID
                ? window.crypto.randomUUID()
                : `${Date.now()}-${Math.random()}-${Math.random()}`);

        try {
            const response = await fetch(page.dataset.openUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    token: requestToken
                })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.error || "Impossible d'ouvrir le booster.");
            }

            if (!Array.isArray(data.cards) || data.cards.length === 0) {
                throw new Error("Ce booster ne contient aucune carte.");
            }

            cards = data.cards;
            currentIndex = 0;

            boosterPreview.hidden = true;
            openButton.hidden = true;
            cardsOpening.hidden = false;

            finished.hidden = true;

            displayCard(0);
            showMessage("Ton booster est ouvert !");

        } catch (error) {
            console.error(error);
            showMessage(error.message, true);

            openButton.disabled = false;
            openButton.textContent = "Réessayer";
        }
    }

    openButton.addEventListener("click", openBooster);

    card.addEventListener("click", flipCard);

    card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            flipCard();
        }
    });

    nextButton.addEventListener("click", nextCard);

    // Gestion des gestes tactiles et de la souris
    card.addEventListener("pointerdown", (event) => {
        startX = event.clientX;
        startY = event.clientY;
    });

    card.addEventListener("pointerup", (event) => {
        const deltaX = event.clientX - startX;
        const deltaY = event.clientY - startY;

        if (Math.abs(deltaX) < 60 || Math.abs(deltaX) < Math.abs(deltaY)) {
            return;
        }

        if (isFlipped) {
            nextCard();
        } else {
            flipCard();
        }
    });
});
