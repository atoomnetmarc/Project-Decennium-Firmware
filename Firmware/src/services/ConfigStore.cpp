/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 */

#include "services/ConfigStore.h"

#if defined(ESP32)
#include <esp32/PreferencesStorage.h>
#else
#include <esp8266/LittleFsFileStorage.h>
#endif
#include <LittleFS.h>

#include <cstdio>
#include <cstring>

namespace config {
    namespace {
#if defined(ESP32)
        using BoardStorage = esp32::PreferencesStorage;
        const char *const STORAGE_NAME = "decennium"; // NVS namespace
#else
        using BoardStorage = esp8266::LittleFsFileStorage;
        const char *const STORAGE_NAME = "/cfg_"; // Prefix of the file names
#endif

        BoardStorage &boardStorage() {
            static BoardStorage instance(STORAGE_NAME);
            return instance;
        }

        bool readLegacyFile(const char *path, char *out, size_t outSize) {
            if (path == nullptr || out == nullptr || outSize == 0) {
                return false;
            }
            File file = LittleFS.open(path, "r");
            if (!file) {
                return false;
            }
            const size_t count = file.readBytes(out, outSize - 1);
            file.close();
            out[count] = '\0';
            return true;
        }
    }

    Storage &storage() {
        return boardStorage();
    }

    bool openConfigStorage() {
        return boardStorage().begin();
    }

    void migrateLegacySettings() {
        Storage &store = storage();
        char value[256];

        if (readLegacyFile("/wifi-ssid", value, sizeof(value))) {
            store.putString("wifi0_ssid", value);
            LittleFS.remove("/wifi-ssid");
        }
        if (readLegacyFile("/wifi-password", value, sizeof(value))) {
            store.putString("wifi0_pass", value);
            LittleFS.remove("/wifi-password");
        }
        if (readLegacyFile("/ota-password", value, sizeof(value))) {
            store.putString("password_hash", value);
            LittleFS.remove("/ota-password");
        }
    }

    void applyDefaults(ConfigStore &store, const char *defaultHostname) {
        if (store.hostname()[0] == '\0' && defaultHostname != nullptr) {
            store.setHostname(defaultHostname);
        }
    }

    const char *getOtaPassword(const ConfigStore &store) {
        return store.passwordHash();
    }

    bool setOtaPassword(ConfigStore &store, const char *password) {
        if (password == nullptr) {
            return false;
        }
        return store.setPasswordHash(password);
    }

    const char *getWifiSsid(const ConfigStore &store) {
        static WifiNetwork empty = {};
        return store.wifiNetworkCount() > 0 ? store.wifiNetwork(0).ssid : empty.ssid;
    }

    const char *getWifiPassword(const ConfigStore &store) {
        static WifiNetwork empty = {};
        return store.wifiNetworkCount() > 0 ? store.wifiNetwork(0).pass : empty.pass;
    }

    bool setWifiCredentials(ConfigStore &store, const char *ssid, const char *password) {
        if (ssid == nullptr || password == nullptr) {
            return false;
        }
        WifiNetwork network = {};
        std::strncpy(network.ssid, ssid, CFG_MAX_SSID_LEN - 1);
        std::strncpy(network.pass, password, CFG_MAX_PASS_LEN - 1);
        return store.setWifiNetworks(&network, 1);
    }
}
