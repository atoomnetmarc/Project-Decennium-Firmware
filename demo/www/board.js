// Draws the board: the picture of the PCB with the LEDs on top.

import { BOARD_WIDTH, HACKERSPACES } from "./hackerspaces.js";

// Size in millimetres
const LED = { width: 2.8, height: 3.3, lens: 1.25 };
const FRAME = 0.32; // White silkscreen around the hole for the LED
const GLOW_RADIUS = 7;

const FULL_VALUE = 8; // The firmware uses values up to 8, which are bright to the eye
const GAMMA = 3;

/** Colour as the eye sees it, with a little white, as in the photo of the board. */
function visibleColor(rgb) {
  return rgb.map((value) => Math.round(255 * Math.max(0.12, Math.min(1, value / FULL_VALUE) ** (1 / GAMMA))));
}

function circle(context, x, y, radius, fill) {
  context.fillStyle = fill;
  context.beginPath();
  context.arc(x, y, radius, 0, 2 * Math.PI);
  context.fill();
}

function drawLed(context, x, y, rgb) {
  const isOn = rgb.some((value) => value > 0);
  const color = visibleColor(rgb).join(" ");
  const left = x - LED.width / 2;
  const top = y - LED.height / 2;

  if (isOn) {
    const glow = context.createRadialGradient(x, y, 1, x, y, GLOW_RADIUS);
    glow.addColorStop(0, `rgb(${color} / 0.75)`);
    glow.addColorStop(0.45, `rgb(${color} / 0.22)`);
    glow.addColorStop(1, `rgb(${color} / 0)`);
    circle(context, x, y, GLOW_RADIUS, glow);
  }

  // The silkscreen, with gaps halfway the short sides
  context.fillStyle = "#e6e9ef";
  context.beginPath();
  context.roundRect(left - FRAME, top - FRAME, LED.width + 2 * FRAME, LED.height + 2 * FRAME, 0.4);
  context.fill();
  context.fillStyle = "#3b2f22";
  for (const gapY of [top - FRAME, top + LED.height]) {
    context.fillRect(x - 0.8, gapY, 0.4, FRAME);
    context.fillRect(x + 0.4, gapY, 0.4, FRAME);
  }

  // The LED behind the hole
  context.fillStyle = isOn ? `rgb(${color})` : "#7a6340";
  context.fillRect(left, top, LED.width, LED.height);
  if (isOn) {
    context.fillStyle = `rgb(${color} / 0.45)`; // Light on the silkscreen
    context.fillRect(left - FRAME, top - FRAME, LED.width + 2 * FRAME, LED.height + 2 * FRAME);
    const lens = context.createRadialGradient(x, y, 0, x, y, LED.lens);
    lens.addColorStop(0.55, "#fffdf8");
    lens.addColorStop(1, `rgb(${color})`);
    circle(context, x, y, LED.lens, lens);
  } else {
    circle(context, x, y, LED.lens, "#5f4c30");
    circle(context, x, y, LED.lens - 0.12, "#8b7350");
    circle(context, x, y + 0.4, 0.24, "#35211a");
  }
}

export class Board {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {ImageBitmap} picture the PCB without LEDs
   */
  constructor(canvas, picture) {
    canvas.width = picture.width;
    canvas.height = picture.height;
    this.context = canvas.getContext("2d");
    this.picture = picture;
    this.show(HACKERSPACES.map(() => [0, 0, 0]));
  }

  /** @param {number[][]} colors [red, green, blue] of each LED, as sent by the firmware */
  show(colors) {
    const { context, picture } = this;
    const scale = picture.width / BOARD_WIDTH;
    context.resetTransform();
    context.clearRect(0, 0, picture.width, picture.height);
    context.drawImage(picture, 0, 0);
    context.scale(scale, scale);
    HACKERSPACES.forEach(({ x, y }, i) => drawLed(context, x, y, colors[i]));
  }
}
