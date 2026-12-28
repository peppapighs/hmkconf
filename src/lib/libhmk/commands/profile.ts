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
import { HMK_Command, type HMK_Commander } from "."
import type { DuplicateProfileParams, ResetProfileParams } from "./params"

export async function getProfile(commander: HMK_Commander) {
  return new DataViewReader(
    await commander.sendCommand({ command: HMK_Command.GET_PROFILE }),
  ).uint8()
}

export async function resetProfile(
  commander: HMK_Commander,
  { profile }: ResetProfileParams,
) {
  await commander.sendCommand({
    command: HMK_Command.RESET_PROFILE,
    payload: [profile],
  })
}

export async function duplicateProfile(
  commander: HMK_Commander,
  { profile, srcProfile }: DuplicateProfileParams,
) {
  await commander.sendCommand({
    command: HMK_Command.DUPLICATE_PROFILE,
    payload: [profile, srcProfile],
  })
}
