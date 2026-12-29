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

import type { HMK_Actuation } from "#lib/libhmk/actuation.js"
import type { HMK_AdvancedKey } from "#lib/libhmk/advanced-keys.js"
import type { HMK_Calibration } from "#lib/libhmk/calibration.js"
import type { HMK_AnalogInfo } from "#lib/libhmk/commands/index.js"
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
import type { HMK_GamepadOptions } from "#lib/libhmk/gamepad.js"
import type { HMK_MacroNode } from "#lib/libhmk/macro.js"
import type { KeyboardMetadata } from "#lib/libhmk/metadata.js"
import type { HMK_Options } from "#lib/libhmk/options.js"
import { Context } from "runed"

export type KeyboardState = {
  id: string
  version: number
  metadata: KeyboardMetadata
  initialProfile: number
  demo: boolean
}

export type KeyboardAction = {
  disconnect(): Promise<void>
  forget(): Promise<void>

  reboot(): Promise<void>
  bootloader(): Promise<void>
  factoryReset(): Promise<void>
  recalibrate(): Promise<void>
  analogInfo(): Promise<HMK_AnalogInfo[]>
  getCalibration(): Promise<HMK_Calibration>
  setCalibration(params: SetCalibrationParams): Promise<void>
  getProfile(): Promise<number>
  getOptions(): Promise<HMK_Options>
  setOptions(params: SetOptionsParams): Promise<void>
  resetProfile(params: ResetProfileParams): Promise<void>
  duplicateProfile(params: DuplicateProfileParams): Promise<void>
  saveCalibrationThreshold(): Promise<void>

  getKeymap(params: GetKeymapParams): Promise<number[][]>
  setKeymap(params: SetKeymapParams): Promise<void>
  getActuationMap(params: GetActuationMapParams): Promise<HMK_Actuation[]>
  setActuationMap(params: SetActuationMapParams): Promise<void>
  getAdvancedKeys(params: GetAdvancedKeysParams): Promise<HMK_AdvancedKey[]>
  setAdvancedKeys(params: SetAdvancedKeysParams): Promise<void>
  getTickRate(params: GetTickRateParams): Promise<number>
  setTickRate(params: SetTickRateParams): Promise<void>
  getGamepadButtons(params: GetGamepadButtonsParams): Promise<number[]>
  setGamepadButtons(params: SetGamepadButtonsParams): Promise<void>
  getGamepadOptions(
    params: GetGamepadOptionsParams,
  ): Promise<HMK_GamepadOptions>
  setGamepadOptions(params: SetGamepadOptionsParams): Promise<void>
  getMacros(params: GetMacrosParams): Promise<HMK_MacroNode[]>
  setMacros(params: SetMacrosParams): Promise<void>
}

export type Keyboard = KeyboardState & KeyboardAction

export const keyboardContext = new Context<Keyboard>("hmk-keyboard")
