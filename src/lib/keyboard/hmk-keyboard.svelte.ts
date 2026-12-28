/*
 * This program is free software: you can redistribute it and/or modify it under
 * the terms of the GNU General Public License as published by the Free Software
 * Foundation, either version 3 of the License, or (at your option) any later
 * version.
 *
 * This program is distributed in the hope that it will be useful, but WITHOUT
 * ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS
 * FOR A PARTICULAR PURPOSE. See the GNU General Public License for more
 * details.
 *
 * You should have received a copy of the GNU General Public License along with
 * this program. If not, see <https://www.gnu.org/licenses/>.
 */

import { displayUInt16 } from "#lib/integer.js"
import {
  getActuationMap,
  setActuationMap,
} from "#lib/libhmk/commands/actuation-map.js"
import {
  getAdvancedKeys,
  setAdvancedKeys,
} from "#lib/libhmk/commands/advanced-keys.js"
import { analogInfo } from "#lib/libhmk/commands/analog-info.js"
import { bootloader } from "#lib/libhmk/commands/bootloader.js"
import {
  getCalibration,
  recalibrate,
  saveCalibrationThreshold,
  setCalibration,
} from "#lib/libhmk/commands/calibration.js"
import { factoryReset } from "#lib/libhmk/commands/factory-reset.js"
import { firmwareVersion } from "#lib/libhmk/commands/firmware-version.js"
import {
  getGamepadButtons,
  setGamepadButtons,
} from "#lib/libhmk/commands/gamepad-buttons.js"
import {
  getGamepadOptions,
  setGamepadOptions,
} from "#lib/libhmk/commands/gamepad-options.js"
import { getKeymap, setKeymap } from "#lib/libhmk/commands/keymap.js"
import { getMacros, setMacros } from "#lib/libhmk/commands/macros.js"
import { getMetadata } from "#lib/libhmk/commands/metadata.js"
import { getOptions, setOptions } from "#lib/libhmk/commands/options.js"
import type {
  DuplicateProfileParams,
  GetActuationMapParams,
  GetAdvancedKeysParams,
  GetGamepadButtonsParams,
  GetGamepadOptionsParams,
  GetKeymapParams,
  GetMacrosParams,
  GetTickRateParams,
  ResetProfileParams,
  SetActuationMapParams,
  SetAdvancedKeysParams,
  SetCalibrationParams,
  SetGamepadButtonsParams,
  SetGamepadOptionsParams,
  SetKeymapParams,
  SetMacrosParams,
  SetOptionsParams,
  SetTickRateParams,
} from "#lib/libhmk/commands/params.js"
import {
  duplicateProfile,
  getProfile,
  resetProfile,
} from "#lib/libhmk/commands/profile.js"
import { reboot } from "#lib/libhmk/commands/reboot.js"
import { getSerial } from "#lib/libhmk/commands/serial.js"
import { getTickRate, setTickRate } from "#lib/libhmk/commands/tick-rate.js"
import {
  HMK_DEVICE_USAGE_ID,
  HMK_DEVICE_USAGE_PAGE,
  HMK_FIRMWARE_MIN_VERSION,
} from "#lib/libhmk/index.js"
import type { KeyboardMetadata } from "#lib/libhmk/metadata.js"
import { displayVersion, isWebHIDSSupported } from "#lib/utils.js"
import type { Keyboard } from "."
import { Commander } from "./commander"

type HMKKeyboardProps = {
  id: string
  version: number
  metadata: KeyboardMetadata
  commander: Commander
  onDisconnect?: (keyboard: Keyboard) => void
}

class HMKKeyboard implements Keyboard {
  id: string
  demo = false
  version: number
  metadata: KeyboardMetadata
  commander: Commander
  onDisconnect?: (keyboard: Keyboard) => void

  constructor({
    id,
    version,
    metadata,
    commander,
    onDisconnect,
  }: HMKKeyboardProps) {
    this.id = id
    this.version = version
    this.metadata = metadata
    this.commander = commander
    this.onDisconnect = onDisconnect
  }

  async disconnect() {
    await this.commander.close()
    await this.commander.hidDevice.close()
    this.onDisconnect?.(this)
  }
  async forget() {
    await this.commander.close()
    await this.commander.hidDevice.forget()
    this.onDisconnect?.(this)
  }

  reboot() {
    return this.commander.run(reboot)
  }
  bootloader() {
    return this.commander.run(bootloader)
  }
  factoryReset() {
    return this.commander.run(factoryReset)
  }
  recalibrate() {
    return this.commander.run(recalibrate)
  }
  analogInfo() {
    return this.commander.run((sendCommand) =>
      analogInfo(sendCommand, this.metadata),
    )
  }
  getCalibration() {
    return this.commander.run(getCalibration)
  }
  setCalibration(params: SetCalibrationParams) {
    return this.commander.run((sendCommand) =>
      setCalibration(sendCommand, params),
    )
  }
  getProfile() {
    return this.commander.run(getProfile)
  }
  getOptions() {
    return this.commander.run(getOptions)
  }
  setOptions(params: SetOptionsParams) {
    return this.commander.run((sendCommand) => setOptions(sendCommand, params))
  }
  resetProfile(params: ResetProfileParams) {
    return this.commander.run((sendCommand) =>
      resetProfile(sendCommand, params),
    )
  }
  duplicateProfile(params: DuplicateProfileParams) {
    return this.commander.run((sendCommand) =>
      duplicateProfile(sendCommand, params),
    )
  }
  saveCalibrationThreshold() {
    return this.commander.run(saveCalibrationThreshold)
  }

  getKeymap(params: GetKeymapParams) {
    return this.commander.run((sendCommand) =>
      getKeymap(sendCommand, this.metadata, params),
    )
  }
  setKeymap(params: SetKeymapParams) {
    return this.commander.run((sendCommand) => setKeymap(sendCommand, params))
  }
  getActuationMap(params: GetActuationMapParams) {
    return this.commander.run((sendCommand) =>
      getActuationMap(sendCommand, this.metadata, params),
    )
  }
  setActuationMap(params: SetActuationMapParams) {
    return this.commander.run((sendCommand) =>
      setActuationMap(sendCommand, params),
    )
  }
  getAdvancedKeys(params: GetAdvancedKeysParams) {
    return this.commander.run((sendCommand) =>
      getAdvancedKeys(this.version, sendCommand, this.metadata, params),
    )
  }
  setAdvancedKeys(params: SetAdvancedKeysParams) {
    return this.commander.run((sendCommand) =>
      setAdvancedKeys(this.version, sendCommand, this.metadata, params),
    )
  }
  getTickRate(params: GetTickRateParams) {
    return this.commander.run((sendCommand) => getTickRate(sendCommand, params))
  }
  setTickRate(params: SetTickRateParams) {
    return this.commander.run((sendCommand) => setTickRate(sendCommand, params))
  }
  getGamepadButtons(params: GetGamepadButtonsParams) {
    return this.commander.run((sendCommand) =>
      getGamepadButtons(sendCommand, this.metadata, params),
    )
  }
  setGamepadButtons(params: SetGamepadButtonsParams) {
    return this.commander.run((sendCommand) =>
      setGamepadButtons(sendCommand, params),
    )
  }
  getGamepadOptions(params: GetGamepadOptionsParams) {
    return this.commander.run((sendCommand) =>
      getGamepadOptions(sendCommand, params),
    )
  }
  setGamepadOptions(params: SetGamepadOptionsParams) {
    return this.commander.run((sendCommand) =>
      setGamepadOptions(sendCommand, params),
    )
  }
  getMacros(params: GetMacrosParams) {
    return this.commander.run((sendCommand) =>
      getMacros(this.version, sendCommand, this.metadata, params),
    )
  }
  setMacros(params: SetMacrosParams) {
    return this.commander.run((sendCommand) =>
      setMacros(this.version, sendCommand, params),
    )
  }
}

export async function connect(
  onDisconnect?: (keyboard: Keyboard) => void,
): Promise<Keyboard | null> {
  if (!isWebHIDSSupported()) {
    throw new Error("WebHID is not supported in this browser.")
  }

  const devices = (await navigator.hid.getDevices()).filter(
    (device) =>
      device.collections[0].usagePage === HMK_DEVICE_USAGE_PAGE &&
      device.collections[0].usage === HMK_DEVICE_USAGE_ID,
  )

  if (devices.length === 0) {
    devices.push(
      ...(await navigator.hid.requestDevice({
        filters: [
          { usagePage: HMK_DEVICE_USAGE_PAGE, usage: HMK_DEVICE_USAGE_ID },
        ],
      })),
    )
  }

  if (devices.length === 0) return null

  const commander = new Commander(devices[0])
  if (!commander.hidDevice.opened) {
    await commander.hidDevice.open()
  }

  try {
    const version = await commander.run(firmwareVersion)
    commander.firmwareVersion = version
    if (version < HMK_FIRMWARE_MIN_VERSION) {
      throw new Error(
        `Device firmware version ${displayVersion(version)} is outdated. Please update the firmware to ${displayVersion(HMK_FIRMWARE_MIN_VERSION)} or later.`,
      )
    }

    const serial = await commander.run(getSerial)
    const metadata = await commander.run(getMetadata)
    const keyboard = new HMKKeyboard({
      id: `${displayUInt16(commander.hidDevice.vendorId)}-${displayUInt16(commander.hidDevice.productId)}-${serial}`,
      version,
      metadata,
      commander,
      onDisconnect,
    })

    navigator.hid.addEventListener("disconnect", async function handler() {
      navigator.hid.removeEventListener("disconnect", handler)
      await keyboard.disconnect()
    })

    return keyboard
  } catch (err) {
    await commander.close()
    await commander.hidDevice.forget()

    throw err
  }
}
