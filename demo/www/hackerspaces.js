// The hackerspaces on the board, in the order of the LEDs in the firmware.
//
// `x` and `y` are the position of the LED in millimetres from the top left of the board. They come
// from the KiCad file of the PCB. The states are made up, for the simulation. `spaceApiName` is only there when
// SpaceAPI has another name for the hackerspace.

export const BOARD_WIDTH = 129.5;
export const BOARD_HEIGHT = 159.5;

export const HACKERSPACES = [
  { name: "ACKspace", topic: "heerlen", x: 88.37, y: 144.35, state: "red" },
  { name: "TDvenlo", topic: "venlo", x: 94.88, y: 120.57, state: "red" },
  { name: "Hackalot", topic: "eindhoven", x: 69.91, y: 116.61, state: "green" },
  { name: "Hackerspace Nijmegen", topic: "nijmegen", x: 89.69, y: 94.37, state: "off" },
  { name: "NURDspace", topic: "wageningen", x: 79.78, y: 88.07, state: "red" },
  { name: "Hack42", topic: "arnhem", x: 90.39, y: 84.89, state: "green" },
  { name: "TkkrLab", topic: "enschede", x: 117.9, y: 75.29, state: "yellow" },
  { name: "Bhack", topic: "zwolle", x: 90.52, y: 60.06, state: "off" },
  { name: "Frack", topic: "leeuwarden", x: 80.32, y: 26.01, state: "red" },
  { name: "Pixelbar", topic: "rotterdam", x: 38.12, y: 93.45, state: "red" },
  { name: "RevSpace", topic: "denhaag", x: 36.24, y: 84.09, state: "green" },
  { name: "RandomData", topic: "utrecht", x: 61.58, y: 83.26, state: "off" },
  { name: "Bitlair", topic: "amersfoort", x: 69.21, y: 78.09, state: "green" },
  { name: "Sk1llz", topic: "almere", x: 64.66, y: 68.58, state: "off" },
  { name: "TechInc", spaceApiName: "Technologia Incognita", topic: "amsterdam", x: 52.79, y: 68.41, state: "red" },
];
