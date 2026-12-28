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

import type { Commander } from "#lib/keyboard/commander.js"
import { HMK_Command } from "."

const SERIAL_MAX_LENGTH = 32

export async function getSerial(commander: Commander) {
  const decoder = new TextDecoder("utf-8")
  const view = await commander.sendCommand({ command: HMK_Command.GET_SERIAL })
  return decoder
    .decode(view.buffer.slice(0, SERIAL_MAX_LENGTH))
    .replace(/\0/g, "")
}
