// Each location is an object: a name and the rectangle that counts as correct.
// Bounds are approximate, so check them against the CSUN map.
const locations = [
  {
    name: "Bayramian Hall",
    bounds: {
      north: 34.2408,
      south: 34.2397,
      east: -118.53,
      west: -118.5317,
    },
  },
  {
    name: "Jacaranda Hall",
    bounds: {
      north: 34.2423,
      south: 34.2409,
      east: -118.5277,
      west: -118.52996,
    },
  },
  {
    name: "Manzanita Hall",
    bounds: {
      north: 34.2379,
      south: 34.2368,
      east: -118.5294,
      west: -118.5308,
    },
  },
  {
    name: "Citrus Hall",
    bounds: {
      north: 34.2392,
      south: 34.2388,
      east: -118.5275,
      west: -118.5287,
    },
  },
  {
    name: "Physical Plant Management / Corp Yard",
    bounds: {
      north: 34.2435,
      south: 34.2428,
      east: -118.5303,
      west: -118.5309,
    },
  },
];

// Game state: these change while the player is playing
let map;
// Index of the location being asked (0 is the first one)
let current = 0;
// Number of right answers so far
let correctCount = 0;
// Time spent on the current game
let seconds = 0;
// Saved so the timer can be stopped later
let timerId;
// Rectangles on the map, kept so they can be removed on restart
let shapes = [];

// Called by the Google Maps script once it loads
function initMap() {
  map = new google.maps.Map(document.getElementById("map"), {
    center: { lat: 34.24, lng: -118.529 },
    zoom: 16.65,
    // Turn off all panning and zooming
    disableDefaultUI: true,
    disableDoubleClickZoom: true,
    gestureHandling: "none",
    keyboardShortcuts: false,
    clickableIcons: false,
    // Hide labels so the map does not give away answers
    styles: [{ elementType: "labels", stylers: [{ visibility: "off" }] }],
  });

  // Listen for answers (double click) and for the Play again button
  map.addListener("dblclick", checkAnswer);
  document.getElementById("restart").addEventListener("click", startGame);
  startGame();
}

// Reset everything and ask the first question
function startGame() {
  current = 0;
  correctCount = 0;
  seconds = 0;
  // Remove old rectangles and clear the old messages
  shapes.forEach((shape) => shape.setMap(null));
  shapes = [];
  document.getElementById("log").innerHTML = "";
  document.getElementById("score").textContent = "";
  document.getElementById("time").textContent = 0;
  showBest();

  // Stop any old timer, then count up once every second (1000 ms)
  clearInterval(timerId);
  timerId = setInterval(() => {
    seconds++;
    document.getElementById("time").textContent = seconds;
  }, 1000);

  askQuestion();
}

function askQuestion() {
  addLine("Where is " + locations[current].name + "?", "question");
}

// Adds a message to the panel; className controls its color in style.css
function addLine(text, className) {
  // Create a new list item and attach it to the log
  const line = document.createElement("li");
  line.textContent = text;
  line.className = className;
  document.getElementById("log").appendChild(line);
}

// Runs on every double click of the map
function checkAnswer(event) {
  // Open the browser console to read coordinates when fixing rectangles
  console.log(event.latLng.toString());

  // Ignore clicks after the game is over
  if (current >= locations.length) return;

  // Build the correct area from its southwest and northeast corners
  const box = locations[current].bounds;
  const area = new google.maps.LatLngBounds(
    { lat: box.south, lng: box.west },
    { lat: box.north, lng: box.east },
  );
  // contains() is true if the double click landed inside that area
  const isCorrect = area.contains(event.latLng);
  const color = isCorrect ? "#1b7a2f" : "#d0021b";

  // Show the correct area in green or red
  shapes.push(
    new google.maps.Rectangle({
      map: map,
      bounds: box,
      strokeColor: color,
      fillColor: color,
      fillOpacity: 0.4,
      clickable: false,
    }),
  );

  if (isCorrect) {
    correctCount++;
    addLine("Your answer is correct!", "correct");
  } else {
    addLine("Sorry, wrong location.", "wrong");
  }

  // Move on to the next question, or finish after the last one
  current++;
  if (current < locations.length) {
    askQuestion();
  } else {
    endGame();
  }
}

// Show the total and save a new high score
function endGame() {
  clearInterval(timerId);
  const wrong = locations.length - correctCount;
  document.getElementById("score").textContent =
    correctCount + " Correct, " + wrong + " Incorrect";

  // Higher score wins; a faster time breaks ties
  const best = JSON.parse(localStorage.getItem("mapQuizBest"));
  if (
    !best ||
    correctCount > best.score ||
    (correctCount === best.score && seconds < best.time)
  ) {
    localStorage.setItem(
      "mapQuizBest",
      JSON.stringify({ score: correctCount, time: seconds }),
    );
    showBest();
  }
}

// Reads the saved high score from the browser and displays it
function showBest() {
  const best = JSON.parse(localStorage.getItem("mapQuizBest"));
  if (best) {
    document.getElementById("best").textContent =
      best.score + "/5 in " + best.time + "s";
  }
}
