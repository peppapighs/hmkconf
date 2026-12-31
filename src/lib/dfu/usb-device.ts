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

import type { ChipFamily } from "#lib/libhmk/firmware-file.js"

const DFU_PRODUCT_ID = 0xdf11

const vendorChipFamilies = new Map<number, ChipFamily>([
  [0x0483, "stm32"],
  [0x2e3c, "at32"],
])

export async function requestUsbDevice(): Promise<USBDevice | null> {
  if (!navigator.usb) {
    throw new Error("WebUSB is not supported in this browser.")
  }
  try {
    return await navigator.usb.requestDevice({
      filters: [...vendorChipFamilies.keys()].map((vendorId) => ({
        vendorId,
        productId: DFU_PRODUCT_ID,
      })),
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === "NotFoundError") return null
    throw err
  }
}

export function getChipFamily({ vendorId }: USBDevice) {
  return vendorChipFamilies.get(vendorId) ?? null
}
