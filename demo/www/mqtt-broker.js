// A very small MQTT 3.1.1 broker: keeps the last message of each topic and sends it at QoS 0.

const PACKET = { connect: 1, connack: 2, publish: 3, subscribe: 8, suback: 9, pingreq: 12, pingresp: 13 };
const RETAIN = 1;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function packet(type, flags, body) {
  const length = [];
  let rest = body.length;
  do {
    length.push((rest % 128) | (rest > 127 ? 128 : 0));
    rest = Math.floor(rest / 128);
  } while (rest);
  return Uint8Array.of((type << 4) | flags, ...length, ...body);
}

function publishPacket(topic, message, flags) {
  const name = encoder.encode(topic);
  return packet(PACKET.publish, flags, [name.length >> 8, name.length & 255, ...name, ...encoder.encode(message)]);
}

/** Takes the first complete packet from the start of `bytes`, or returns null. */
function readPacket(bytes) {
  let length = 0;
  for (let at = 1; at < bytes.length; at++) {
    length += (bytes[at] & 127) * 128 ** (at - 1);
    if (bytes[at] & 128) continue;
    const end = at + 1 + length;
    return bytes.length < end ? null : { type: bytes[0] >> 4, body: bytes.slice(at + 1, end), size: end };
  }
  return null;
}

/** `+` stands for one level of the topic, `#` for all that follow. */
function matches(filter, topic) {
  const levels = topic.split("/");
  const parts = filter.split("/");
  const wildcard = parts.indexOf("#");
  if (wildcard < 0 && parts.length !== levels.length) return false;
  return parts.slice(0, wildcard < 0 ? undefined : wildcard).every((part, i) => part === "+" || part === levels[i]);
}

export class MqttBroker {
  /** @param {() => void} onSubscribe called when a client subscribes */
  constructor(onSubscribe) {
    this.onSubscribe = onSubscribe;
    this.messages = new Map();
    this.clients = new Set();
  }

  publish(topic, message) {
    this.messages.set(topic, message);
    for (const { filters, send } of this.clients) {
      if (filters.some((filter) => matches(filter, topic))) send(publishPacket(topic, message, 0));
    }
  }

  /**
   * Accepts a connection.
   * @param {(bytes: Uint8Array) => void} send
   * @returns {{ receive: (bytes: Uint8Array) => void, close: () => void }}
   */
  connect(send) {
    const client = { filters: [], send };
    let buffer = [];
    this.clients.add(client);
    return {
      receive: (bytes) => {
        buffer = [...buffer, ...bytes];
        for (let next = readPacket(buffer); next; next = readPacket(buffer)) {
          buffer = buffer.slice(next.size);
          this.handle(client, next);
        }
      },
      close: () => this.clients.delete(client),
    };
  }

  handle(client, { type, body }) {
    if (type === PACKET.connect) client.send(packet(PACKET.connack, 0, [0, 0]));
    else if (type === PACKET.pingreq) client.send(packet(PACKET.pingresp, 0, []));
    else if (type === PACKET.subscribe) this.subscribe(client, body);
  }

  subscribe(client, body) {
    const results = [];
    for (let at = 2; at < body.length;) {
      const end = at + 2 + (body[at] << 8) + body[at + 1];
      client.filters.push(decoder.decode(Uint8Array.from(body.slice(at + 2, end))));
      results.push(0); // Granted QoS
      at = end + 1;
    }
    client.send(packet(PACKET.suback, 0, [body[0], body[1], ...results]));
    for (const [topic, message] of this.messages) {
      if (client.filters.some((filter) => matches(filter, topic))) client.send(publishPacket(topic, message, RETAIN));
    }
    this.onSubscribe();
  }
}
