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
import { firmwareVersion } from "#lib/libhmk/commands/firmware-version.js"
import { getMetadata } from "#lib/libhmk/commands/metadata.js"
import { getSerial } from "#lib/libhmk/commands/serial.js"
import {
  HMK_DEVICE_USAGE_ID,
  HMK_DEVICE_USAGE_PAGE,
  HMK_FIRMWARE_MIN_VERSION,
} from "#lib/libhmk/index.js"
import { displayVersion, isWebHIDSSupported } from "#lib/utils.js"
import type { Keyboard } from "."
import { Commander } from "./commander"
import { KeyboardInUseError } from "./errors"
import { HMKKeyboard, type HMKKeyboardProps } from "./hmk-keyboard.svelte"
import { acquireKeyboardLock } from "./keyboard-lock"

type ConnectOptions = {
  steal?: boolean
  onDisconnect?: HMKKeyboardProps["onDisconnect"]
}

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

async function getKeyboardInfo(commander: Commander) {
  const { hidDevice } = commander
  if (!hidDevice.opened) {
    await hidDevice.open()
  }

  const version = await commander.run(firmwareVersion)
  commander.firmwareVersion = version
  if (version < HMK_FIRMWARE_MIN_VERSION) {
    throw new Error(
      `Device firmware version ${displayVersion(version)} is outdated. Please update the firmware to ${displayVersion(HMK_FIRMWARE_MIN_VERSION)} or later.`,
    )
  }

  const serial = await commander.run(getSerial)
  const metadata = await commander.run(getMetadata)
  return {
    id: `${displayUInt16(hidDevice.vendorId)}-${displayUInt16(hidDevice.productId)}-${serial}`,
    version,
    metadata,
  }
}

export async function connect(
  hidDevice: HIDDevice,
  { steal = false, onDisconnect }: ConnectOptions = {},
): Promise<Keyboard> {
  let keyboard: HMKKeyboard | null = null
  const { promise: disconnected, reject } = Promise.withResolvers<never>()

  const releaseLock = await acquireKeyboardLock(hidDevice, {
    steal,
    onStolen: () => {
      if (keyboard) keyboard.disconnect(true)
      else reject(new KeyboardInUseError())
    },
  })

  const handleDisconnect = ({ device }: HIDConnectionEvent) => {
    if (device !== hidDevice) return
    if (keyboard) keyboard.disconnect()
    else reject(new Error("The keyboard was disconnected."))
  }
  navigator.hid.addEventListener("disconnect", handleDisconnect)

  const release = () => {
    navigator.hid.removeEventListener("disconnect", handleDisconnect)
    releaseLock()
  }

  const commander = new Commander(hidDevice, { maybePendingResponse: steal })
  try {
    const info = await Promise.race([disconnected, getKeyboardInfo(commander)])
    keyboard = new HMKKeyboard({ ...info, commander, release, onDisconnect })
    return keyboard
  } catch (err) {
    await commander.close()
    await hidDevice.close().catch(console.error)
    release()
    throw err
  }
}
