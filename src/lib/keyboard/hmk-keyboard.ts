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
import {
  getGamepadButtons,
  setGamepadButtons,
} from "#lib/libhmk/commands/gamepad-buttons.js"
import {
  getGamepadOptions,
  setGamepadOptions,
} from "#lib/libhmk/commands/gamepad-options.js"
import type { HMK_SendCommand } from "#lib/libhmk/commands/index.js"
import { getKeymap, setKeymap } from "#lib/libhmk/commands/keymap.js"
import { getMacros, setMacros } from "#lib/libhmk/commands/macros.js"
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
import { getTickRate, setTickRate } from "#lib/libhmk/commands/tick-rate.js"
import type { KeyboardMetadata } from "#lib/libhmk/metadata.js"
import type { Keyboard } from "."
import type { Commander } from "./commander"

const DISCONNECT_TIMEOUT = 1000

export type HMKKeyboardProps = {
  id: string
  version: number
  metadata: KeyboardMetadata
  initialProfile: number
  commander: Commander
  release: () => void
  onDisconnect?: (keyboard: Keyboard, isStolen: boolean) => void
}

export class HMKKeyboard implements Keyboard {
  id: string
  demo = false
  version: number
  metadata: KeyboardMetadata
  initialProfile: number
  commander: Commander
  release: () => void
  onDisconnect?: (keyboard: Keyboard, isStolen: boolean) => void

  #isDisconnected = false
  #disconnected = Promise.withResolvers<void>()

  constructor({
    id,
    version,
    metadata,
    initialProfile,
    commander,
    release,
    onDisconnect,
  }: HMKKeyboardProps) {
    this.id = id
    this.version = version
    this.metadata = metadata
    this.initialProfile = initialProfile
    this.commander = commander
    this.release = release
    this.onDisconnect = onDisconnect
  }

  disconnect(isStolen = false) {
    return this.#close(() => this.commander.hidDevice.close(), isStolen)
  }
  forget() {
    return this.#close(() => this.commander.hidDevice.forget())
  }

  async #close(closeDevice: () => Promise<void>, isStolen = false) {
    if (this.#isDisconnected) return this.#disconnected.promise
    this.#isDisconnected = true

    try {
      await this.commander.close()
      await closeDevice()
    } catch (err) {
      console.error(err)
    }
    this.release()
    this.#disconnected.resolve()
    this.onDisconnect?.(this, isStolen)
  }

  async #restart(task: (sendCommand: HMK_SendCommand) => Promise<void>) {
    try {
      await this.commander.run(task)
    } catch (err) {
      if (this.#isDisconnected) return
      await new Promise<void>((resolve, reject) => {
        void this.#disconnected.promise.then(resolve)
        setTimeout(() => reject(err), DISCONNECT_TIMEOUT)
      })
    }
  }

  reboot() {
    return this.#restart(reboot)
  }
  bootloader() {
    return this.#restart(bootloader)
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
