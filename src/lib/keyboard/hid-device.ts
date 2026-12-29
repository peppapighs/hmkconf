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
  HMK_DEVICE_USAGE_ID,
  HMK_DEVICE_USAGE_PAGE,
} from "#lib/libhmk/index.js"
import { isWebHIDSSupported } from "#lib/utils.js"

function assertWebHIDSupported() {
  if (!isWebHIDSSupported()) {
    throw new Error("WebHID is not supported in this browser.")
  }
}

function isHMKDevice({ collections }: HIDDevice) {
  return collections.some(
    ({ usagePage, usage }) =>
      usagePage === HMK_DEVICE_USAGE_PAGE && usage === HMK_DEVICE_USAGE_ID,
  )
}

export async function getHidDevices(): Promise<HIDDevice[]> {
  assertWebHIDSupported()
  return (await navigator.hid.getDevices()).filter(isHMKDevice)
}

export async function requestHidDevice(): Promise<HIDDevice | null> {
  assertWebHIDSupported()
  const hidDevices = await navigator.hid.requestDevice({
    filters: [{ usagePage: HMK_DEVICE_USAGE_PAGE, usage: HMK_DEVICE_USAGE_ID }],
  })
  return hidDevices.find(isHMKDevice) ?? null
}
