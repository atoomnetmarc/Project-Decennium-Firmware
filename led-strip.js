// The LEDs on the board: reads the waveform on the data pin and decodes the colours.
//
// The strip talks to the emulator with the co-simulation messages of esp-emu
// (proto/esp_cosim.proto in the esp-emulator repository).

import protobuf from "./emulator/vendor/esp_cosim_pb.js";
import { unpackFrame } from "./emulator/cosim.js";

const { EmulatorMessage, ProtoVersion } = protobuf.esp_cosim.v1;

const DATA_PIN = 16; // Same pin as LED_PIN in Firmware/include/platform/Pins.h
const ONE_MIN_NS = 600; // A SK6812 reads a shorter pulse as 0 and a longer pulse as 1

export class LedStrip {
  /**
   * @param {MessagePort} port channel to the emulator
   * @param {number} count number of LEDs
   * @param {(colors: number[][]) => void} onColors called with [red, green, blue] of each LED
   * @param {(reason: string) => void} onError called when the emulator refuses the strip
   */
  constructor(port, count, onColors, onError) {
    this.port = port;
    this.count = count;
    this.onColors = onColors;
    this.onError = onError;
    this.reset();
    port.onmessage = (event) => this.receive(new Uint8Array(event.data));
    this.send({
      register: {
        protoVersion: ProtoVersion.PROTO_VERSION_CURRENT,
        name: "decennium-leds",
        claims: [{ gpio: { edgePins: 1 << DATA_PIN } }],
      },
    });
  }

  /** Emulated time starts at zero on each chip reset. */
  reset() {
    this.bytes = [];
    this.byte = 1; // The leading 1 marks how many bits have arrived
    this.level = false;
    this.lastEdgeNs = 0;
  }

  send(message) {
    const bytes = EmulatorMessage.encode(EmulatorMessage.create(message)).finish().slice();
    this.port.postMessage(bytes.buffer, [bytes.buffer]);
  }

  receive(frame) {
    const message = EmulatorMessage.decode(unpackFrame(frame).payload);
    if (message.gpioEdges) this.onEdges(message.gpioEdges, Number(message.simTimeNs));
    else if (message.chipReset) this.reset();
    else if (message.registerAck && !message.registerAck.accepted) this.onError(message.registerAck.rejectReason);
  }

  /** The first edge of the run ends the level that was on the pin until then. */
  onEdges({ firstLevel, widthsNs }, startNs) {
    if (this.level) this.onPulse(startNs - this.lastEdgeNs);
    this.level = firstLevel;
    this.lastEdgeNs = startNs;
    for (const width of widthsNs) {
      if (this.level) this.onPulse(width);
      this.level = !this.level;
      this.lastEdgeNs += width;
    }
  }

  onPulse(widthNs) {
    this.byte = (this.byte << 1) | (widthNs > ONE_MIN_NS);
    if (this.byte < 256) return;
    this.bytes.push(this.byte & 255);
    this.byte = 1;
    if (this.bytes.length < this.count * 3) return;
    const colors = Array.from({ length: this.count }, (_, i) => {
      const [green, red, blue] = this.bytes.slice(i * 3);
      return [red, green, blue];
    });
    this.bytes = [];
    this.onColors(colors);
  }
}
