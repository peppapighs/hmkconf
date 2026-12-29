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

import { DataViewReader } from "#lib/data-view-reader.js"
import { uint16ToUInt8s } from "#lib/integer.js"
import { HMK_Command, type HMK_SendCommand } from "."
import type { HMK_Calibration } from "../calibration"
import type { SetCalibrationParams } from "./params"

export async function recalibrate(sendCommand: HMK_SendCommand) {
  await sendCommand(HMK_Command.RECALIBRATE)
}

export async function getCalibration(
  sendCommand: HMK_SendCommand,
): Promise<HMK_Calibration> {
  const reader = new DataViewReader(
    await sendCommand(HMK_Command.GET_CALIBRATION),
  )

  return {
    initialRestValue: reader.uint16(),
    initialBottomOutThreshold: reader.uint16(),
  }
}

export async function setCalibration(
  sendCommand: HMK_SendCommand,
  {
    data: { initialRestValue, initialBottomOutThreshold },
  }: SetCalibrationParams,
) {
  await sendCommand(HMK_Command.SET_CALIBRATION, [
    ...uint16ToUInt8s(initialRestValue),
    ...uint16ToUInt8s(initialBottomOutThreshold),
  ])
}

export async function saveCalibrationThreshold(sendCommand: HMK_SendCommand) {
  await sendCommand(HMK_Command.SAVE_CALIBRATION_THRESHOLD)
}
