# Project Decennium browser demo

This demo runs the ESP32-S2 firmware on an emulated chip in the browser. The page shows the PCB with its LEDs and the serial console. The visitor installs nothing.

The page plays the MQTT server. The states of the hackerspaces are live or simulated:

- **Live:** The page asks <https://api.spaceapi.io/> every 5 minutes for the states of the real hackerspaces and sends each change to the firmware. The server has no data of Bhack (Zwolle), Frack (Leeuwarden) and Sk1llz (Almere), so their LEDs are off. When the server does not answer, the page simulates the states and keeps trying with longer and longer pauses. A hidden page does not ask.
- **Simulated:** The states are made up. A click on an LED sends the next state to the firmware: open, closed, unknown or off.

The real board gets each change over MQTT from `hoera10jaar.revspace.nl`, so it is truly live. A browser cannot connect to that server, because it has no MQTT over websocket.

`www/demo.css` gives the page the look of [DevicePortal](https://github.com/atoomnetmarc/DevicePortal).

# Build and run

You need PlatformIO, Python 3 and curl. PlatformIO also needs `Firmware/local_env.ini`: copy it from `Firmware/local_env-example.ini`. The demo does not use its values.

```
./build.sh
python3 -m http.server -d dist
```

Open <http://localhost:8000>. The folder `dist` is a static site, so any web server can host it.

# How it works

| File | Purpose |
| ---- | ------- |
| `build.sh` | Builds the firmware, downloads the emulator and puts the site in `dist` |
| `nvs.csv` | Settings in the firmware image: the emulated WiFi network |
| `www/main.js` | Connects the page, the LEDs and the emulator, and sends the states |
| `www/hackerspaces.js` | The topic, the first state and the LED position of each hackerspace |
| `www/live-feed.js` | Asks SpaceAPI for the states of the real hackerspaces |
| `www/emulator-worker.js` | Runs the emulator and the MQTT broker in a web worker |
| `www/network.js` | The network behind the emulated WiFi: answers DNS and connects the firmware to the broker |
| `www/mqtt-broker.js` | A very small MQTT broker |
| `www/led-strip.js` | Decodes the colours from the waveform on the data pin of the LEDs |
| `www/board.js` | Draws the LEDs on the picture of the PCB |
| `www/board.webp` | Picture of the PCB, made from its KiCad file with the colours of a photo |
| `www/settings-store.js` | Keeps the settings in the browser |

The emulator is [esp-emu](https://github.com/espressif/esp-emulator) by Espressif (Apache-2.0). The firmware is the same as for the real device.

The browser keeps the settings partition (NVS) of the firmware in `localStorage`, so settings survive a page reload. The button "Reset the demo" restores the settings from `nvs.csv`.

The emulated WiFi network has no internet access. The configuration page and the OTA update of the firmware are not reachable.
