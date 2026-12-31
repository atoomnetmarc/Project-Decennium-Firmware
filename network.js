// The network behind the emulated WiFi: a DNS server and the MQTT broker.

const EVENT = { open: 1, data: 2, close: 3, udp: 4 };
const DNS_PORT = 53;
const MQTT_PORT = 1883;
const BROKER_ADDRESS = [192, 0, 2, 1]; // Every host name has this address, which is reserved for examples

const DNS_HEADER_SIZE = 12;
const DNS_TYPE_A = 1;

/** Answers a DNS query: BROKER_ADDRESS for an IPv4 query, nothing for other types. */
function dnsAnswer(query) {
  const questionEnd = query.indexOf(0, DNS_HEADER_SIZE) + 5; // The name ends with 0, then type and class
  const isIpv4 = query[questionEnd - 3] === DNS_TYPE_A;
  const answer = isIpv4 ? [0xc0, DNS_HEADER_SIZE, 0, DNS_TYPE_A, 0, 1, 0, 0, 0, 60, 0, 4, ...BROKER_ADDRESS] : [];
  return Uint8Array.of(
    query[0], query[1], 0x81, 0x80, 0, 1, 0, Number(isIpv4), 0, 0, 0, 0,
    ...query.subarray(DNS_HEADER_SIZE, questionEnd),
    ...answer,
  );
}

export class Network {
  /**
   * @param {import("./emulator/pkg/esp_emu.js").WasmEmulator} emulator
   * @param {import("./mqtt-broker.js").MqttBroker} broker
   */
  constructor(emulator, broker) {
    this.emulator = emulator;
    this.broker = broker;
    this.connections = new Map();
    emulator.net_enable(true);
  }

  /** Handles the network events since the last call. */
  poll() {
    const events = this.emulator.net_event_drain();
    const view = new DataView(events.buffer, events.byteOffset, events.byteLength);
    for (let at = 0; at < events.length;) {
      const end = at + 4 + view.getUint32(at, true);
      this.handle(events[at + 4], new DataView(events.buffer, events.byteOffset + at + 5, end - at - 5), events.slice(at + 5, end));
      at = end;
    }
  }

  handle(type, view, body) {
    if (type === EVENT.udp) {
      if (view.getUint16(6, true) !== DNS_PORT) return;
      this.emulator.net_udp_send(view.getUint16(0, true), body.slice(2, 6), DNS_PORT, dnsAnswer(body.subarray(8)));
      return;
    }
    const id = view.getUint32(0, true);
    if (type === EVENT.open) {
      const isMqtt = view.getUint16(8, true) === MQTT_PORT;
      this.emulator.net_tcp_opened(id, isMqtt);
      if (isMqtt) this.connections.set(id, this.broker.connect((bytes) => this.emulator.net_tcp_send(id, bytes)));
    } else if (type === EVENT.data) {
      this.connections.get(id)?.receive(body.subarray(4));
    } else if (type === EVENT.close) {
      this.connections.get(id)?.close();
      this.connections.delete(id);
      this.emulator.net_tcp_close(id, false);
    }
  }
}
