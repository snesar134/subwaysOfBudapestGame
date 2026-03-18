
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
    const secs = (seconds % 60).toString().padStart(2, '0');
    return `${minutes}:${secs}`;
};

const getStationById = (id) => gameState.stations.find(station => station.id === id);

const coordinateToPixels = (x, y) => ({
    x: x * 70 + 35,
    y: y * 70 + 35
});

const createPairKey = (stationA, stationB) => {
    const [first, second] = stationA < stationB ? [stationA, stationB] : [stationB, stationA];
    return `${first}-${second}`;
};

const getCardDisplayText = (letter) => letter === "Joker" ? "★" : letter;

const gameState = {
    player: "",
    startedAt: 0,
    timerHandle: null,
    elapsedSeconds: 0,
    stations: [],
    lines: [],
    boardSize: 10,
    currentRound: 0,
    lineOrder: [],
    round: null,
    globalSegments: [],
    usedPairs: new Set(),
    stationToLines: new Map(),
    totalRoundScore: 0,
    railwayScore: 0,
    railwayTrack: [0, 1, 2, 4, 6, 8, 11, 14, 17, 21, 25],
};

async function loadGameData() {
    try {
        console.log("Loading game data...");
        const [stationsResponse, linesResponse] = await Promise.all([
            fetch('stations.json'),
            fetch('lines.json')
        ]);

        if (!stationsResponse.ok || !linesResponse.ok) {
            throw new Error('Failed to load game data');
        }

        const [stations, lines] = await Promise.all([
            stationsResponse.json(),
            linesResponse.json()
        ]);

        gameState.stations = stations;
        gameState.lines = lines;
        console.log("Data loaded successfully:", {
            stations: stations.length,
            lines: lines.length
        });
    } catch (error) {
        console.error("Error loading data:", error);
        loadFallbackData();
    }
}

function loadFallbackData() {
    console.log("Using fallback data...");

    gameState.stations = [
        {id: 1, x: 1, y: 1, type: "A", district: 1, train: true, side: "left"},
        {id: 2, x: 2, y: 1, type: "B", district: 1, train: false, side: "left"},
        {id: 3, x: 3, y: 1, type: "C", district: 1, train: false, side: "left"},
        {id: 4, x: 1, y: 2, type: "D", district: 1, train: false, side: "left"},
        {id: 5, x: 2, y: 2, type: "A", district: 1, train: true, side: "left"},
        {id: 6, x: 3, y: 2, type: "B", district: 1, train: false, side: "left"},
        {id: 7, x: 6, y: 1, type: "C", district: 2, train: false, side: "right"},
        {id: 8, x: 7, y: 1, type: "D", district: 2, train: true, side: "right"},
        {id: 9, x: 8, y: 1, type: "A", district: 2, train: false, side: "right"},
        {id: 10, x: 6, y: 2, type: "B", district: 2, train: false, side: "right"},
        {id: 11, x: 7, y: 2, type: "C", district: 2, train: false, side: "right"},
        {id: 12, x: 8, y: 2, type: "D", district: 2, train: true, side: "right"},
        {id: 13, x: 1, y: 6, type: "A", district: 3, train: false, side: "left"},
        {id: 14, x: 2, y: 6, type: "B", district: 3, train: true, side: "left"},
        {id: 15, x: 3, y: 6, type: "C", district: 3, train: false, side: "left"},
        {id: 16, x: 1, y: 7, type: "D", district: 3, train: false, side: "left"},
        {id: 17, x: 2, y: 7, type: "A", district: 3, train: false, side: "left"},
        {id: 18, x: 3, y: 7, type: "B", district: 3, train: true, side: "left"},
        {id: 19, x: 6, y: 6, type: "C", district: 4, train: false, side: "right"},
        {id: 20, x: 7, y: 6, type: "D", district: 4, train: true, side: "right"},
        {id: 21, x: 8, y: 6, type: "A", district: 4, train: false, side: "right"},
        {id: 22, x: 6, y: 7, type: "B", district: 4, train: false, side: "right"},
        {id: 23, x: 7, y: 7, type: "C", district: 4, train: false, side: "right"},
        {id: 24, x: 8, y: 7, type: "D", district: 4, train: true, side: "right"},
        {id: 25, x: 4, y: 3, type: "A", district: 5, train: false, side: "left"},
        {id: 26, x: 5, y: 3, type: "B", district: 5, train: false, side: "right"},
        {id: 27, x: 4, y: 4, type: "C", district: 5, train: false, side: "left"},
        {id: 28, x: 5, y: 4, type: "D", district: 5, train: false, side: "right"},
        {id: 29, x: 4, y: 5, type: "A", district: 5, train: false, side: "left"},
        {id: 30, x: 5, y: 5, type: "?", district: 5, train: false, side: "right"},
        {id: 31, x: 0, y: 4, type: "B", district: 1, train: false, side: "left"},
        {id: 32, x: 9, y: 4, type: "C", district: 2, train: false, side: "right"},
        {id: 33, x: 4, y: 0, type: "D", district: 1, train: false, side: "left"},
        {id: 34, x: 5, y: 0, type: "A", district: 2, train: false, side: "right"},
        {id: 35, x: 4, y: 9, type: "B", district: 3, train: false, side: "left"},
        {id: 36, x: 5, y: 9, type: "C", district: 4, train: false, side: "right"}
    ];

    gameState.lines = [
        {id: 1, name: "Red Line", color: "red", start: 1},
        {id: 2, name: "Blue Line", color: "blue", start: 8},
        {id: 3, name: "Green Line", color: "green", start: 14},
        {id: 4, name: "Yellow Line", color: "yellow", start: 20}
    ];

    console.log("Fallback data loaded:", gameState.stations.length, "stations");
}

function createDeck() {
    const types = ["center", "side"];
    const letters = ["A", "B", "C", "D", "Joker"];
    const deck = [];

    for (const type of types) {
        for (const letter of letters) {
            deck.push({ letter, kind: type });
        }
    }

    return shuffleDeck(deck);
}

function shuffleDeck(deck) {
    const shuffled = [...deck];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

function startGame() {
    console.log("Starting game...");

    const playerNameInput = $("#playerName");
    if (!playerNameInput) {
        console.error("Player name input not found");
        return;
    }

    gameState.player = playerNameInput.value.trim() || "Player";

    gameState.startedAt = Date.now();
    gameState.elapsedSeconds = 0;

    updateElement("#who", gameState.player);
    updateElement("#timer", "00:00");

    startTimer();
    randomizeLineOrder();
    resetGameState();
    startNewRound();
    showScreen("game");
}

function startTimer() {
    if (gameState.timerHandle) {
        clearInterval(gameState.timerHandle);
    }

    gameState.timerHandle = setInterval(() => {
        gameState.elapsedSeconds = Math.floor((Date.now() - gameState.startedAt) / 1000);
        const timerElement = $("#timer");
        if (timerElement) {
            timerElement.textContent = formatTime(gameState.elapsedSeconds);
        }
    }, 1000);
}

function randomizeLineOrder() {
    const lineIds = gameState.lines.map(line => line.id);
    gameState.lineOrder = shuffleDeck(lineIds);
}

function resetGameState() {
    gameState.currentRound = 0;
    gameState.globalSegments = [];
    gameState.usedPairs = new Set();
    gameState.stationToLines = new Map();
    gameState.totalRoundScore = 0;
    gameState.railwayScore = 0;
}

function startNewRound() {
    if (gameState.currentRound >= gameState.lineOrder.length) {
        console.error("No more rounds available");
        return;
    }

    const lineId = gameState.lineOrder[gameState.currentRound];
    const line = gameState.lines.find(l => l.id === lineId);

    if (!line) {
        console.error("Line not found:", lineId);
        return;
    }

    const startStationId = line.start;

    gameState.round = {
        lineId,
        color: line.color,
        startStationId,
        endpoints: new Set([startStationId]),
        visitedStations: new Set([startStationId]),
        segments: [],
        cardsDrawn: 0,
        railwayTouches: 0,
        deck: createDeck(),
        currentCard: null,
    };

    console.log(`Starting round ${gameState.currentRound + 1} with line ${line.name}`);
    renderBoard();
    updateGameInterface();
}

function finishRound() {
    const roundScores = calculateRoundScore();
    gameState.totalRoundScore += roundScores.totalPoints;

    updateElement("#sumFP", gameState.totalRoundScore);

    gameState.round = null;
    proceedToNextRound();
}

function proceedToNextRound() {
    gameState.currentRound++;

    if (gameState.currentRound >= 4) {
        endGame();
        return;
    }

    startNewRound();
}

function endGame() {
    const finalScore = calculateFinalScore();
    saveGameResult(finalScore);
    alert(`Game over! Final score: ${finalScore}`);
    showScreen("menu");
    renderHighScores();
}

function drawCard() {
    if (!gameState.round) {
        console.error("No active round");
        return;
    }

    if (gameState.round.cardsDrawn >= 8) {
        const drawButton = $("#btnDraw");
        if (drawButton) drawButton.disabled = true;
        return;
    }

    if (gameState.round.deck.length === 0) {
        gameState.round.deck = createDeck();
    }

    gameState.round.currentCard = gameState.round.deck.pop();
    gameState.round.cardsDrawn++;

    updateElement("#cardFace", getCardDisplayText(gameState.round.currentCard.letter));
    updateElement("#cardType", gameState.round.currentCard.kind);
    updateElement("#drawnCount", gameState.round.cardsDrawn);

    highlightValidTargets();

    if (gameState.round.cardsDrawn >= 8) {
        const drawButton = $("#btnDraw");
        if (drawButton) drawButton.disabled = true;
    }
}

function renderBoard() {
    const board = $("#board");
    if (!board) {
        console.error("Board element not found");
        return;
    }

    clearBoard(board);
    renderStations(board);
    renderLines();
    updateGameInterface();
    attachStationClickHandlers();
}

function clearBoard(board) {
    $$(".station", board).forEach(element => element.remove());
    const linesLayer = $("#linesLayer");
    if (linesLayer) {
        linesLayer.innerHTML = "";
    }
}

function renderStations(board) {
    for (const station of gameState.stations) {
        const stationElement = createStationElement(station);
        board.appendChild(stationElement);
    }
}

function createStationElement(station) {
    const element = document.createElement("div");
    element.className = "station";

    if (station.id === gameState.round.startStationId) {
        element.classList.add("start");
    }

    if (station.train) {
        element.classList.add("train");
    }

    element.dataset.id = station.id;
    element.dataset.train = station.train ? "true" : "false";

    const position = coordinateToPixels(station.x, station.y);
    element.style.left = `${position.x}px`;
    element.style.top = `${position.y}px`;

    element.textContent = station.type === "?" ? "?" : station.type;

    if (station.train) {
        const trainIcon = createTrainIcon();
        element.appendChild(trainIcon);
    }

    return element;
}

function createTrainIcon() {
    const trainIcon = document.createElement("div");
    trainIcon.className = "train-icon";
    trainIcon.textContent = "🚆";
    trainIcon.style.position = "absolute";
    trainIcon.style.top = "-8px";
    trainIcon.style.right = "-8px";
    trainIcon.style.fontSize = "12px";
    return trainIcon;
}

function renderLines() {
    for (const segment of gameState.globalSegments) {
        drawLineSegment(segment, segment.color);
    }
}

function drawLineSegment(segment, color) {
    const stationA = getStationById(segment.aId);
    const stationB = getStationById(segment.bId);

    if (!stationA || !stationB) return;

    const positionA = coordinateToPixels(stationA.x, stationA.y);
    const positionB = coordinateToPixels(stationB.x, stationB.y);

    const linesLayer = $("#linesLayer");
    if (!linesLayer) return;

    const lineElement = document.createElementNS("http://www.w3.org/2000/svg", "line");
    lineElement.setAttribute("x1", positionA.x);
    lineElement.setAttribute("y1", positionA.y);
    lineElement.setAttribute("x2", positionB.x);
    lineElement.setAttribute("y2", positionB.y);
    lineElement.setAttribute("stroke", color);
    lineElement.setAttribute("stroke-width", "8");
    lineElement.setAttribute("class", "seg");

    linesLayer.appendChild(lineElement);
}

function updateGameInterface() {
    if (!gameState.round) return;

    const currentLine = gameState.lines.find(l => l.id === gameState.round.lineId);

    const interfaceData = {
        "#roundIdx": gameState.currentRound + 1,
        "#lineName": currentLine?.name || "Unknown",
        "#who": gameState.player,
        "#drawnCount": gameState.round.cardsDrawn,
        "#cardFace": gameState.round.currentCard ? getCardDisplayText(gameState.round.currentCard.letter) : "?",
        "#cardType": gameState.round.currentCard ? gameState.round.currentCard.kind : "—",
        "#railScore": gameState.railwayScore
    };

    for (const [selector, value] of Object.entries(interfaceData)) {
        updateElement(selector, value);
    }

    const lineDot = $("#lineDot");
    if (lineDot) {
        lineDot.style.background = gameState.round.color;
    }

    renderRailwaySlider();
    updateScoreDisplay();
}

function updateElement(selector, value) {
    const element = $(selector);
    if (element) {
        element.textContent = value;
    }
}

function renderRailwaySlider() {
    const container = $("#railSlider");
    if (!container || !gameState.round) return;

    container.innerHTML = gameState.railwayTrack.map((value, index) => `
    <div class="bubble ${index <= gameState.round.railwayTouches ? 'on' : ''}" title="${value}">${value}</div>
  `).join("");
}

function attachStationClickHandlers() {
    $$(".station").forEach(stationElement => {
        const newElement = stationElement.cloneNode(true);
        stationElement.parentNode.replaceChild(newElement, stationElement);
    });

    $$(".station").forEach(stationElement => {
        stationElement.addEventListener("click", () => {
            const stationId = parseInt(stationElement.dataset.id, 10);
            console.log("Station clicked:", stationId);
            attemptPlacement(stationId);
        });
    });
}

function highlightValidTargets() {
    $$(".station").forEach(element => element.classList.remove("target"));

    const card = gameState.round.currentCard;
    if (!card) return;

    const endpoints = Array.from(gameState.round.endpoints)
        .map(id => getStationById(id))
        .filter(station => station);

    const validTargets = findValidTargets(endpoints, card);

    const uniqueTargets = [...new Set(validTargets)];
    uniqueTargets.forEach(targetId => {
        const element = $(`.station[data-id="${targetId}"]`);
        if (element) element.classList.add("target");
    });
}

function findValidTargets(endpoints, card) {
    const targets = [];

    for (const endpoint of endpoints) {
        for (const station of gameState.stations) {
            if (station.id === endpoint.id) continue;
            if (!isLetterMatch(station, card)) continue;

            const isValid = validateSegment(endpoint.id, station.id, gameState.round.lineId, true);
            if (isValid) {
                targets.push(station.id);
            }
        }
    }

    return targets;
}

function isLetterMatch(station, card) {
    if (station.id === 30) return true;
    if (card.letter === "Joker") return true;
    return station.type === card.letter;
}

function attemptPlacement(targetStationId) {
    const card = gameState.round.currentCard;
    if (!card) return;

    const endpoints = Array.from(gameState.round.endpoints);

    for (const endpointId of endpoints) {
        const targetStation = getStationById(targetStationId);

        if (!isLetterMatch(targetStation, card)) continue;
        if (!validateSegment(endpointId, targetStationId, gameState.round.lineId)) continue;

        placeSegment(endpointId, targetStationId);
        clearCurrentCard();
        highlightValidTargets();
        updateGameInterface();
        return;
    }
}

function clearCurrentCard() {
    gameState.round.currentCard = null;
    updateElement("#cardFace", "?");
    updateElement("#cardType", "—");

    const drawButton = $("#btnDraw");
    if (drawButton) {
        drawButton.disabled = gameState.round.cardsDrawn >= 8;
    }
}

function placeSegment(startId, endId) {
    const line = gameState.lines.find(l => l.id === gameState.round.lineId);
    const segment = {
        aId: startId,
        bId: endId,
        color: line.color,
        lineId: line.id
    };

    gameState.globalSegments.push(segment);
    gameState.round.segments.push(segment);
    gameState.usedPairs.add(createPairKey(startId, endId));

    drawLineSegment(segment, segment.color);

    updateEndpoints(startId, endId);
    gameState.round.visitedStations.add(endId);

    handleRailwayScoring(endId);
    recordLineAtStation(startId, line.id);
    recordLineAtStation(endId, line.id);

    updateScoreDisplay();
}

function updateEndpoints(startId, endId) {
    gameState.round.endpoints.delete(startId);
    gameState.round.endpoints.add(endId);

    if (gameState.round.segments.length === 1) {
        gameState.round.endpoints.add(startId);
    }
}

function handleRailwayScoring(stationId) {
    const station = getStationById(stationId);
    if (!station || !station.train) return;

    gameState.round.railwayTouches++;
    const trackIndex = Math.min(gameState.round.railwayTouches, gameState.railwayTrack.length - 1);
    gameState.railwayScore = gameState.railwayTrack[trackIndex];

    renderRailwaySlider();
}

function recordLineAtStation(stationId, lineId) {
    if (!gameState.stationToLines.has(stationId)) {
        gameState.stationToLines.set(stationId, new Set());
    }
    gameState.stationToLines.get(stationId).add(lineId);
}

function validateSegment(startId, endId, lineId, isPreview = false) {
    const stationA = getStationById(startId);
    const stationB = getStationById(endId);

    if (!stationA || !stationB) return false;
    if (!isValidDirection(stationA, stationB)) return false;
    if (!gameState.round.endpoints.has(startId)) return false;
    if (gameState.round.visitedStations.has(endId)) return false;
    if (gameState.usedPairs.has(createPairKey(startId, endId))) return false;
    if (pathPassesThroughStations(stationA, stationB, startId, endId)) return false;
    if (segmentCrossesExistingLines(stationA, stationB, startId, endId)) return false;

    return true;
}

function isValidDirection(stationA, stationB) {
    const deltaX = Math.abs(stationA.x - stationB.x);
    const deltaY = Math.abs(stationA.y - stationB.y);

    const isStraightHorizontal = deltaX > 0 && deltaY === 0;
    const isStraightVertical = deltaY > 0 && deltaX === 0;
    const isDiagonal = deltaX === deltaY && deltaX > 0;

    return isStraightHorizontal || isStraightVertical || isDiagonal;
}

function pathPassesThroughStations(stationA, stationB, startId, endId) {
    const intermediatePoints = getIntermediateGridPoints(stationA, stationB);

    for (const point of intermediatePoints) {
        const blockingStation = gameState.stations.find(s =>
            s.x === point.x && s.y === point.y && s.id !== startId && s.id !== endId
        );

        if (blockingStation) return true;
    }

    return false;
}

function getIntermediateGridPoints(stationA, stationB) {
    const points = [];
    const stepX = Math.sign(stationB.x - stationA.x);
    const stepY = Math.sign(stationB.y - stationA.y);
    const steps = Math.max(Math.abs(stationB.x - stationA.x), Math.abs(stationB.y - stationA.y));

    for (let i = 1; i < steps; i++) {
        points.push({
            x: stationA.x + i * stepX,
            y: stationA.y + i * stepY
        });
    }

    return points;
}

function segmentCrossesExistingLines(stationA, stationB, startId, endId) {
    for (const segment of gameState.globalSegments) {
        if (segment.aId === startId || segment.aId === endId ||
            segment.bId === startId || segment.bId === endId) {
            continue;
        }

        const stationC = getStationById(segment.aId);
        const stationD = getStationById(segment.bId);

        if (doSegmentsIntersect(stationA, stationB, stationC, stationD)) {
            return true;
        }
    }

    return false;
}

function doSegmentsIntersect(pointA, pointB, pointC, pointD) {
    const crossProduct = (p, q, r) => {
        return (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
    };

    const isPointOnSegment = (p, q, r) => {
        return Math.min(p.x, q.x) <= r.x && r.x <= Math.max(p.x, q.x) &&
            Math.min(p.y, q.y) <= r.y && r.y <= Math.max(p.y, q.y) &&
            Math.abs(crossProduct(p, q, r)) < 1e-10;
    };

    const orientation1 = crossProduct(pointA, pointB, pointC);
    const orientation2 = crossProduct(pointA, pointB, pointD);
    const orientation3 = crossProduct(pointC, pointD, pointA);
    const orientation4 = crossProduct(pointC, pointD, pointB);

    if (orientation1 * orientation2 < 0 && orientation3 * orientation4 < 0) {
        return true;
    }

    if (Math.abs(orientation1) < 1e-10 && isPointOnSegment(pointA, pointB, pointC)) return true;
    if (Math.abs(orientation2) < 1e-10 && isPointOnSegment(pointA, pointB, pointD)) return true;
    if (Math.abs(orientation3) < 1e-10 && isPointOnSegment(pointC, pointD, pointA)) return true;
    if (Math.abs(orientation4) < 1e-10 && isPointOnSegment(pointC, pointD, pointB)) return true;

    return false;
}

function calculateRoundScore() {
    const segments = gameState.round.segments;
    const stationIds = new Set();

    for (const segment of segments) {
        stationIds.add(segment.aId);
        stationIds.add(segment.bId);
    }

    const districtCounts = new Map();
    for (const stationId of stationIds) {
        const station = getStationById(stationId);
        if (station && station.district) {
            const count = districtCounts.get(station.district) || 0;
            districtCounts.set(station.district, count + 1);
        }
    }

    const districtsCovered = districtCounts.size;
    const maxStationsInDistrict = districtCounts.size ? Math.max(...districtCounts.values()) : 0;

    let danubeCrossings = 0;
    for (const segment of segments) {
        const stationA = getStationById(segment.aId);
        const stationB = getStationById(segment.bId);

        if (stationA && stationB && stationA.side && stationB.side && stationA.side !== stationB.side) {
            danubeCrossings++;
        }
    }

    const totalPoints = (districtsCovered * maxStationsInDistrict) + danubeCrossings;

    return {
        districtsCovered,
        maxStationsInDistrict,
        danubeCrossings,
        totalPoints
    };
}

function calculateJunctionScore() {
    let twoLineJunctions = 0;
    let threeLineJunctions = 0;
    let fourLineJunctions = 0;

    for (const [stationId, linesSet] of gameState.stationToLines.entries()) {
        const lineCount = linesSet.size;

        if (lineCount === 2) twoLineJunctions++;
        else if (lineCount === 3) threeLineJunctions++;
        else if (lineCount === 4) fourLineJunctions++;
    }

    return 2 * twoLineJunctions + 5 * threeLineJunctions + 9 * fourLineJunctions;
}

function calculateFinalScore() {
    const junctionScore = calculateJunctionScore();
    return gameState.totalRoundScore + junctionScore + gameState.railwayScore;
}

function updateScoreDisplay() {
    const scores = calculateRoundScore();

    updateElement("#pk", scores.districtsCovered);
    updateElement("#pm", scores.maxStationsInDistrict);
    updateElement("#pd", scores.danubeCrossings);
    updateElement("#roundScore", scores.totalPoints);

    const junctionScore = calculateJunctionScore();
    updateElement("#jx", junctionScore);
    updateElement("#sumFP", gameState.totalRoundScore + scores.totalPoints);
    updateElement("#railScore", gameState.railwayScore);
    updateElement("#finalScore", gameState.totalRoundScore + scores.totalPoints + junctionScore + gameState.railwayScore);
}

function renderHighScores() {
    const tableBody = $("#scoreTable tbody");
    if (!tableBody) {
        console.error("Score table tbody not found");
        return;
    }

    const scores = JSON.parse(localStorage.getItem("sob_scores") || "[]");
    const topScores = scores.sort((a, b) => b.score - a.score).slice(0, 20);

    const rows = topScores.map((record, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${record.name}</td>
      <td>${record.score}</td>
      <td>${record.time}</td>
      <td>${new Date(record.date).toLocaleString()}</td>
    </tr>
  `).join("");

    tableBody.innerHTML = rows || '<tr><td colspan="5">No results yet.</td></tr>';
}

function saveGameResult(finalScore) {
    const record = {
        name: gameState.player,
        score: finalScore,
        time: formatTime(gameState.elapsedSeconds),
        date: Date.now()
    };

    const scores = JSON.parse(localStorage.getItem("sob_scores") || "[]");
    scores.push(record);
    localStorage.setItem("sob_scores", JSON.stringify(scores));
}

function showScreen(screenName) {
    const screens = ["menu", "rules", "game"];

    screens.forEach(screen => {
        const element = $(`#screen-${screen}`);
        if (element) {
            element.style.display = screen === screenName ? "block" : "none";
        }
    });
}

function bindEventHandlers() {
    console.log("Binding event handlers...");

    const buttonHandlers = {
        "#btnRules": () => showScreen("rules"),
        "#btnBackMenu": () => showScreen("menu"),
        "#btnStart": startGame,
        "#btnDraw": drawCard,
        "#btnSkip": drawCard,
        "#btnEndRound": finishRound
    };

    for (const [selector, handler] of Object.entries(buttonHandlers)) {
        const element = $(selector);
        if (element) {
            console.log(`Binding ${selector}`);
            element.addEventListener("click", handler);
        } else {
            console.error(`Element not found: ${selector}`);
        }
    }
}

async function initializeGame() {
    console.log("Initializing game...");

    try {
        await loadGameData();
        bindEventHandlers();
        renderHighScores();
        showScreen("menu");
        console.log("Game initialized successfully");
    } catch (error) {
        console.error("Initialization failed:", error);
        bindEventHandlers();
        showScreen("menu");
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeGame);
} else {
    initializeGame();
}