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

import type { HMK_Actuation } from "../actuation"
import type { HMK_AdvancedKey } from "../advanced-keys"
import type { HMK_Calibration } from "../calibration"
import type { HMK_GamepadOptions } from "../gamepad"
import type { HMK_MacroNode } from "../macro"
import type { HMK_Options } from "../options"

type SetParams<T> = { data: T }

export type SetCalibrationParams = SetParams<HMK_Calibration>

export type SetOptionsParams = SetParams<HMK_Options>

export type ResetProfileParams = { profile: number }
export type DuplicateProfileParams = { profile: number; srcProfile: number }

type GetProfileParams = { profile: number }
type SetProfileParams<T> = { profile: number; data: T }
type SetProfileArrayParams<T> = { profile: number; offset: number; data: T[] }

export type GetKeymapParams = GetProfileParams
export type SetKeymapParams = SetProfileArrayParams<number> & { layer: number }

export type GetActuationMapParams = GetProfileParams
export type SetActuationMapParams = SetProfileArrayParams<HMK_Actuation>

export type GetAdvancedKeysParams = GetProfileParams
export type SetAdvancedKeysParams = SetProfileArrayParams<HMK_AdvancedKey>

export type GetTickRateParams = GetProfileParams
export type SetTickRateParams = SetProfileParams<number>

export type GetMacrosParams = GetProfileParams
export type SetMacrosParams = SetProfileArrayParams<HMK_MacroNode>

export type GetGamepadButtonsParams = GetProfileParams
export type SetGamepadButtonsParams = SetProfileArrayParams<number>
export type GetGamepadOptionsParams = GetProfileParams
export type SetGamepadOptionsParams = SetProfileParams<HMK_GamepadOptions>
