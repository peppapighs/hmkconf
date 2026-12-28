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

import type { HMK_Command, HMK_SendCommand } from "."

const SET_STAGED_BYTES_PER_PACKET = 59

export async function getStagedBytes(
  sendCommand: HMK_SendCommand,
  command: HMK_Command,
  profile: number,
  totalBytes: number,
) {
  const buffer = new Uint8Array(totalBytes)
  for (let i = 0; i < totalBytes;) {
    const view = await sendCommand(command, [
      profile,
      i & 0xff,
      (i >> 8) & 0xff,
    ])
    const numBytes = view.getUint8(0)
    const maxBytes = Math.min(totalBytes - i, view.byteLength - 1)
    if (numBytes === 0 || numBytes > maxBytes) {
      throw new Error(
        `The keyboard sent an invalid data length: ${numBytes} bytes. Expected 1 to ${maxBytes} bytes.`,
      )
    }
    buffer.set(new Uint8Array(view.buffer, 1, numBytes), i)
    i += numBytes
  }

  return buffer
}

export async function setStagedBytes(
  sendCommand: HMK_SendCommand,
  command: HMK_Command,
  profile: number,
  byteOffset: number,
  data: number[],
) {
  for (let i = 0; i < data.length; i += SET_STAGED_BYTES_PER_PACKET) {
    const part = data.slice(i, i + SET_STAGED_BYTES_PER_PACKET)
    const partOffset = byteOffset + i
    await sendCommand(command, [
      profile,
      partOffset & 0xff,
      (partOffset >> 8) & 0xff,
      part.length,
      ...part,
    ])
  }
}
