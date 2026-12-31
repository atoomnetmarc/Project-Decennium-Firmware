// Runs the ESP32-S2 emulator and the MQTT broker, so that the page stays responsive.
//
// Receives { firmware: ArrayBuffer, nvs: Uint8Array | null, leds: MessagePort } once,
// then { input: string } for serial input and { topic, message } for the MQTT broker.
// Posts { output: string } for serial output, { nvs: Uint8Array } when the settings change,
// { subscribed: true } when the firmware listens to the MQTT broker
// and { error: string } when the emulator stops.

import init, { WasmEmulator } from "./emulator/pkg/esp_emu.js";
import { CosimPump } from "./emulator/cosim.js";
import { MqttBroker } from "./mqtt-broker.js";
import { Network } from "./network.js";

// Same network as nvs.csv
const WIFI_SSID = "Decennium-demo";
const CLOCK_INTERVAL_US = 10000;

// Same partition as in build.sh
const NVS_OFFSET = 0x9000;
const NVS_SIZE = 0x5000;
const NVS_CHECK_INTERVAL_MS = 1000;

let emulator;
const broker = new MqttBroker(() => postMessage({ subscribed: true }));

const postError = (error) => postMessage({ error: String(error?.message ?? error) });

const readNvs = () => emulator.flash_state().slice(NVS_OFFSET, NVS_OFFSET + NVS_SIZE);

/** Returns a function that posts the settings when they differ from the last time. */
function nvsWatcher() {
  let last = readNvs();
  let nextCheck = 0;
  return () => {
    if (performance.now() < nextCheck) return;
    nextCheck = performance.now() + NVS_CHECK_INTERVAL_MS;
    const nvs = readNvs();
    if (nvs.every((byte, i) => byte === last[i])) return;
    last = nvs;
    postMessage({ nvs });
  };
}

async function run({ firmware, nvs, leds }) {
  await init();
  const flash = new Uint8Array(firmware);
  if (nvs) flash.set(nvs, NVS_OFFSET);

  const machine = new WasmEmulator("esp32s2");
  machine.load_default_rom();
  machine.set_console("usb-cdc");
  machine.set_wifi_config(WIFI_SSID, "");
  machine.load_firmware(flash);
  emulator = machine;

  const network = new Network(emulator, broker);
  const watchNvs = nvsWatcher();
  const pump = new CosimPump(emulator, { leds }, CLOCK_INTERVAL_US);
  if (!(await pump.waitForDevice())) throw new Error("The virtual LEDs do not respond");
  pump.start((output) => postMessage({ output }), postError, {
    onBatch: () => {
      network.poll();
      watchNvs();
    },
  });
}

onmessage = ({ data }) => {
  if (data.firmware) run(data).catch(postError);
  else if (data.topic) broker.publish(data.topic, data.message);
  else emulator?.uart_input(new TextEncoder().encode(data.input));
};
