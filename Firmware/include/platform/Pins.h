/*
 *
 * Copyright Marc Ketel
 * SPDX-License-Identifier: Apache-2.0
 *
 */

#pragma once

#include <Arduino.h>

/*
 * Pins of the PCB. The Wemos D1 mini (ESP8266) and the Wemos S2 Mini (ESP32-S2)
 * fit in the same position, so a pin on the PCB has a GPIO number for each board.
 */
#if defined(ESP32)
const uint8_t LED_PIN = 16; // D4
#else
const uint8_t LED_PIN = 2; // D4, the fixed output of UART1
#endif
