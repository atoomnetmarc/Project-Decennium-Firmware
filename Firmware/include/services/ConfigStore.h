/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 */

#pragma once

#include <ConfigStore.h>

namespace config {

    Storage &storage();
    bool openConfigStorage();
    void migrateLegacySettings();
    void applyDefaults(ConfigStore &store, const char *defaultHostname);

    const char *getOtaPassword(const ConfigStore &store);
    bool setOtaPassword(ConfigStore &store, const char *password);

    const char *getWifiSsid(const ConfigStore &store);
    const char *getWifiPassword(const ConfigStore &store);
    bool setWifiCredentials(ConfigStore &store, const char *ssid, const char *password);

} // namespace config
