// Demo page: connects the emulated ESP32-S2 to the board and plays the source of the MQTT messages.

import { Board } from "./board.js";
import { BOARD_HEIGHT, BOARD_WIDTH, HACKERSPACES } from "./hackerspaces.js";
import { LedStrip } from "./led-strip.js";
import { LiveFeed } from "./live-feed.js";
import { clearSettings, loadSettings, saveSettings } from "./settings-store.js";

const CONSOLE_LINES = 500;
const STATES = ["green", "red", "yellow", "off"]; // The order in which a click changes the state

const SOURCE_NOTES = {
  connecting: "Asking for the states of the real hackerspaces...",
  live: "These are the states of the real hackerspaces. An LED that is off has no live data.",
  fallback: "The server with the live data does not answer. The states are made up until it does. Click an LED to change its state.",
  simulated: "The states are made up. Click an LED to change its state.",
};

const deviceElement = document.getElementById("device");
const statusElement = document.getElementById("status");
const sourceSelect = document.getElementById("source");
const sourceNote = document.getElementById("source-note");
const shuffleButton = document.getElementById("shuffle");
const consoleElement = document.getElementById("console");
const commandForm = document.getElementById("command-form");
const commandInput = document.getElementById("command");
const resetButton = document.getElementById("reset");

function showError(text) {
  statusElement.textContent = `The demo stopped: ${text}`;
  statusElement.className = "error";
}

function showOutput(text) {
  consoleElement.textContent = (consoleElement.textContent + text).split("\n").slice(-CONSOLE_LINES).join("\n");
  consoleElement.scrollTop = consoleElement.scrollHeight;
}

/** Puts an invisible button on the LED of a hackerspace. */
function addLedButton({ name, x, y }, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "led";
  button.title = `Change the state of ${name}`;
  button.ariaLabel = button.title;
  button.style.left = `${(100 * x) / BOARD_WIDTH}%`;
  button.style.top = `${(100 * y) / BOARD_HEIGHT}%`;
  button.onclick = onClick;
  deviceElement.append(button);
  return button;
}

async function start() {
  const [response, pictureResponse] = await Promise.all([fetch("firmware.bin"), fetch("board.webp")]);
  if (!response.ok) throw new Error(`cannot load the firmware (HTTP ${response.status})`);
  if (!pictureResponse.ok) throw new Error(`cannot load the picture of the board (HTTP ${pictureResponse.status})`);
  const firmware = await response.arrayBuffer();
  const picture = await createImageBitmap(await pictureResponse.blob());

  const channel = new MessageChannel();
  const board = new Board(document.getElementById("board"), picture);
  new LedStrip(channel.port1, HACKERSPACES.length, (colors) => board.show(colors), showError);

  const worker = new Worker("emulator-worker.js", { type: "module" });
  worker.onmessage = ({ data }) => {
    if (data.error) showError(data.error);
    else if (data.nvs) saveSettings(data.nvs);
    else if (data.subscribed) statusElement.textContent = "Running";
    else showOutput(data.output);
  };
  worker.onerror = (event) => showError(event.message);

  const states = HACKERSPACES.map(() => "off");
  const publish = (i, state) => {
    if (states[i] === state) return;
    states[i] = state;
    worker.postMessage({ topic: `hoera10jaar/${HACKERSPACES[i].topic}`, message: state });
  };
  const ledButtons = HACKERSPACES.map((space, i) =>
    addLedButton(space, () => publish(i, STATES[(STATES.indexOf(states[i]) + 1) % STATES.length])));
  shuffleButton.onclick = () => {
    HACKERSPACES.forEach((_, i) => publish(i, STATES[Math.floor(Math.random() * STATES.length)]));
  };


  let source;
  const setSource = (newSource) => {
    if (source === newSource) return;
    source = newSource;
    sourceNote.textContent = SOURCE_NOTES[source];
    const isSimulated = source === "simulated" || source === "fallback";
    for (const button of [...ledButtons, shuffleButton]) button.hidden = !isSimulated;
    if (isSimulated) HACKERSPACES.forEach(({ state }, i) => publish(i, state));
  };
  const showLive = (isOpen) => {
    setSource("live");
    HACKERSPACES.forEach(({ name, spaceApiName = name }, i) => {
      const key = spaceApiName.toLowerCase();
      if (!isOpen.has(key)) publish(i, "off");
      else publish(i, { true: "green", false: "red" }[isOpen.get(key)] ?? "yellow");
    });
  };
  let liveFeed;
  const selectSource = () => {
    liveFeed?.close();
    const isLive = sourceSelect.value === "live";
    setSource(isLive ? "connecting" : "simulated");
    liveFeed = isLive ? new LiveFeed(showLive, () => setSource("fallback")) : null;
  };
  sourceSelect.onchange = selectSource;
  selectSource();

  worker.postMessage({ firmware, nvs: loadSettings(), leds: channel.port2 }, [firmware, channel.port2]);

  commandForm.onsubmit = (event) => {
    event.preventDefault();
    worker.postMessage({ input: `${commandInput.value}\r` });
    commandInput.value = "";
  };
  resetButton.onclick = () => {
    worker.terminate(); // So that it does not save the settings again
    clearSettings();
    location.reload();
  };
  statusElement.textContent = "Starting. Blue means that the device connects.";
}

start().catch((error) => showError(error.message));
