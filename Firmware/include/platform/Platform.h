/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 */

#pragma once

/*
 * The differences between the ESP8266 and the ESP32-S2: includes, types and calls.
 */

#include <Arduino.h>
#include <LittleFS.h>
#include <NeoPixelBus.h>

#if defined(ESP32)
#include <Network.h>
#include <WebServer.h>
#include <WiFi.h>
#include <esp_random.h>
#include <esp_system.h>
#define ESP_DRD_USE_LITTLEFS true
#else
#include <ESP8266WebServer.h>
#include <ESP8266WiFi.h>
#define ESP8266_DRD_USE_RTC true
#endif

#define DOUBLERESETDETECTOR_DEBUG true
#define DRD_TIMEOUT 2
#define DRD_ADDRESS 0
#include <ESP_DoubleResetDetector.h>

namespace platform {

#if defined(ESP32)
    using LedMethod = NeoEsp32RmtXSk6812Method;
    using HttpServer = WebServer;

    /* Prepare what the rest of the firmware expects to be ready at boot. */
    inline void begin() {
        LittleFS.begin(true); // The double reset detector does not format the file system
        Network.begin();      // The OTA listener opens a socket before WiFi starts
    }

    /* Call this in each pass of loop(). */
    inline void loop(DoubleResetDetector &drd) {
        drd.loop(); // The flag is in flash, so it must be cleared
        delay(1);
    }

    inline void printChipInfo() {
        Serial.printf("ESP.getSdkVersion(): %s\n", ESP.getSdkVersion());
        Serial.printf("esp_reset_reason(): %d\n", esp_reset_reason());
        Serial.printf("ESP.getChipModel(): %s\n", ESP.getChipModel());
    }

    inline void printFileSystemInfo() {
        Serial.printf("LittleFS totalBytes: %u\n", LittleFS.totalBytes());
        Serial.printf("LittleFS usedBytes: %u\n", LittleFS.usedBytes());
    }

    inline String macAddress() {
        return Network.macAddress();
    }

    inline uint32_t randomNumber() {
        return esp_random();
    }

    inline void onWifiEvents(void (*connected)(), void (*disconnected)()) {
        WiFi.onEvent([connected](arduino_event_id_t, arduino_event_info_t) { connected(); }, ARDUINO_EVENT_WIFI_STA_GOT_IP);
        WiFi.onEvent([disconnected](arduino_event_id_t, arduino_event_info_t) { disconnected(); }, ARDUINO_EVENT_WIFI_STA_DISCONNECTED);
        WiFi.setAutoReconnect(false); // The disconnected handler connects again
    }

    inline void beginStation(const char *hostname, const char *ssid, const char *password) {
        WiFi.setHostname(hostname);
        WiFi.mode(WIFI_STA);
        WiFi.setSleep(false);
        WiFi.begin(ssid, password);
    }

    inline bool isOpenNetwork(int encryptionType) {
        return encryptionType == WIFI_AUTH_OPEN;
    }

    inline bool isEnterpriseNetwork(int encryptionType) {
        switch (encryptionType) {
            case WIFI_AUTH_ENTERPRISE:
            case WIFI_AUTH_WPA_ENTERPRISE:
            case WIFI_AUTH_WPA3_ENTERPRISE:
            case WIFI_AUTH_WPA2_WPA3_ENTERPRISE:
            case WIFI_AUTH_WPA3_ENT_192:
                return true;
            default:
                return false;
        }
    }
#else
    using LedMethod = NeoEsp8266Uart1Sk6812Method;
    using HttpServer = ESP8266WebServer;

    /* Prepare what the rest of the firmware expects to be ready at boot. */
    inline void begin() {}

    /* Call this in each pass of loop(). */
    inline void loop(DoubleResetDetector &) {}

    inline void printChipInfo() {
        Serial.print(F("ESP.getFullVersion(): "));
        Serial.println(ESP.getFullVersion());
        Serial.print(F("ESP.getResetReason(): "));
        Serial.println(ESP.getResetReason());
        Serial.print(F("ESP.getChipId(): "));
        Serial.println(ESP.getChipId());
        Serial.print(F("ESP.getFlashChipRealSize(): "));
        Serial.println(ESP.getFlashChipRealSize());
    }

    inline void printFileSystemInfo() {
        FSInfo fs_info;
        LittleFS.info(fs_info);
        Serial.print(F("LittleFS totalBytes: "));
        Serial.println(fs_info.totalBytes);
        Serial.print(F("LittleFS usedBytes: "));
        Serial.println(fs_info.usedBytes);
    }

    inline String macAddress() {
        return WiFi.macAddress();
    }

    inline uint32_t randomNumber() {
        return ESP.random();
    }

    inline void onWifiEvents(void (*connected)(), void (*disconnected)()) {
        static WiFiEventHandler connectHandler = WiFi.onStationModeGotIP([connected](const WiFiEventStationModeGotIP &) { connected(); });
        static WiFiEventHandler disconnectHandler = WiFi.onStationModeDisconnected([disconnected](const WiFiEventStationModeDisconnected &) { disconnected(); });
    }

    inline void beginStation(const char *hostname, const char *ssid, const char *password) {
        WiFi.mode(WIFI_STA);
        WiFi.hostname(hostname);
        WiFi.begin(ssid, password);
        WiFi.setSleepMode(WIFI_NONE_SLEEP);
    }

    inline bool isOpenNetwork(int encryptionType) {
        return encryptionType == ENC_TYPE_NONE;
    }

    inline bool isEnterpriseNetwork(int encryptionType) {
        return encryptionType == ENC_TYPE_TKIP;
    }
#endif

} // namespace platform
