This is the firmware for this PCB: https://github.com/atoomnetmarc/Project-Decennium

# OTA Password

Copy `local_env-example.ini` to `local_env.ini` and fill in your own `hostname` and `ota_password`.

# Compile and upload the firmware

Compile and upload the firmware with `platformio`. I use `Visual Studio Code` with the `PlatformIO` extension.

# Wi-Fi configuration

Without a Wi-Fi configuration, the firmware starts an access point with SSID `decennium-`-something. Connect to it, then open http://192.168.4.1

If Wi-Fi is already configured, press reset twice to start the access point.

# Versioning

The firmware uses Calendar Versioning (`YYYY.MM.Micro`). [`version.ini`](Firmware/version.ini) is the single source of truth. Run `tools/bump-version.sh` from `Firmware/` on a code change. It keeps the `YYYY.MM` prefix current and resets `Micro` to 1 when the prefix changes. Only the human bumps `Micro`.
