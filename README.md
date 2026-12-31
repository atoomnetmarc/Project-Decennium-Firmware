This is the firmware for this PCB: https://github.com/atoomnetmarc/Project-Decennium

# Demo

Try the board in your browser: <https://atoomnetmarc.github.io/Project-Decennium-Firmware/>

The [browser demo](demo/README.md) runs the firmware on an emulated ESP32-S2 and shows which hackerspaces are open.

# Boards

The firmware supports two boards that fit in the same position on the PCB:

| Board | PlatformIO environment |
| ----- | ---------------------- |
| Wemos D1 mini (ESP8266) | `d1_mini-ota` or `d1_mini-serial` |
| Wemos S2 Mini (ESP32-S2) | `lolin_s2_mini-serial` |

The S2 Mini support is tested only in the [browser demo](demo/README.md), not on real hardware.

# OTA Password

Copy `local_env-example.ini` to `local_env.ini` and fill in your own `hostname` and `ota_password`.

# Compile and upload the firmware

Compile and upload the firmware with `platformio`. I use `Visual Studio Code` with the `PlatformIO` extension.

# Wi-Fi configuration

Without a Wi-Fi configuration, the firmware starts an access point with SSID `decennium-`-something. Connect to it, then open http://192.168.4.1

If Wi-Fi is already configured, press reset twice to start the access point.

# Versioning

The firmware uses Calendar Versioning (`YYYY.MM.Micro`). [`version.ini`](Firmware/version.ini) is the single source of truth. Run `tools/bump-version.sh` from `Firmware/` on a code change. It keeps the `YYYY.MM` prefix current and resets `Micro` to 1 when the prefix changes. Only the human bumps `Micro`.
