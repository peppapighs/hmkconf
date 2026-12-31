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

/*
 * Copyright (c) 2016, Devan Lai
 *
 * Permission to use, copy, modify, and/or distribute this software for any
 * purpose with or without fee is hereby granted, provided that the above
 * copyright notice and this permission notice appear in all copies.
 *
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
 * WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
 * ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
 * WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
 * ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
 * OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
 */

import {
  chipFamilyNames,
  FLASH_BASE,
  type ChipFamily,
  type FirmwareFile,
} from "#lib/libhmk/firmware-file.js"
import { DfuDevice } from "./dfu-device"
import { getFlashSize, type Sector } from "./memory-map"
import { getChipFamily } from "./usb-device"

const FIRST_DATA_BLOCK = 2

export type UpdateStage = "erasing" | "writing" | "verifying" | "restarting"

export type UpdateProgress = {
  stage: UpdateStage
  done: number
  total: number
}

export type Bootloader = {
  usbDevice: USBDevice
  chipFamily: ChipFamily | null
  flashSize: number
}

type ProgressCallback = (progress: UpdateProgress) => void

export async function readBootloader(
  usbDevice: USBDevice,
): Promise<Bootloader> {
  const dfuDevice = await DfuDevice.open(usbDevice)
  await dfuDevice.close()
  return {
    usbDevice,
    chipFamily: getChipFamily(usbDevice),
    flashSize: getFlashSize(dfuDevice.sectors),
  }
}

export function assertCompatible(
  { data, chipFamily, flashSize }: FirmwareFile,
  bootloader: Bootloader,
) {
  if (
    chipFamily &&
    bootloader.chipFamily &&
    chipFamily !== bootloader.chipFamily
  ) {
    throw new Error(
      `The selected firmware is for ${chipFamilyNames[chipFamily]}, not ${chipFamilyNames[bootloader.chipFamily]}.`,
    )
  }
  if (flashSize && flashSize !== bootloader.flashSize) {
    throw new Error(
      `The selected firmware is for a chip with ${flashSize / 1024} KB of flash, not ${bootloader.flashSize / 1024} KB.`,
    )
  }
  if (data.length > bootloader.flashSize) {
    throw new Error(
      "The selected firmware is larger than the keyboard's flash.",
    )
  }
}

function getCoveredSectors(sectors: Sector[], length: number) {
  const covered = sectors.filter(
    ({ address, size }) =>
      address < FLASH_BASE + length && address + size > FLASH_BASE,
  )
  if (
    covered[0]?.address !== FLASH_BASE ||
    getFlashSize(covered) < length ||
    covered.some(({ erasable, writable }) => !erasable || !writable)
  ) {
    throw new Error(
      "The selected firmware does not fit in the keyboard's flash.",
    )
  }
  return covered
}

async function erase(
  dfuDevice: DfuDevice,
  sectors: Sector[],
  onProgress: ProgressCallback,
) {
  const total = getFlashSize(sectors)
  let done = 0
  onProgress({ stage: "erasing", done, total })
  await dfuDevice.abortToIdle()
  for (const { address, size } of sectors) {
    await dfuDevice.eraseSector(address)
    done += size
    onProgress({ stage: "erasing", done, total })
  }
}

async function write(
  dfuDevice: DfuDevice,
  data: Uint8Array<ArrayBuffer>,
  onProgress: ProgressCallback,
) {
  const total = data.length
  let done = 0
  onProgress({ stage: "writing", done, total })
  while (done < total) {
    const chunk = data.slice(done, done + dfuDevice.transferSize)
    await dfuDevice.setAddress(FLASH_BASE + done)
    await dfuDevice.download(FIRST_DATA_BLOCK, chunk)
    done += chunk.length
    onProgress({ stage: "writing", done, total })
  }
}

async function verify(
  dfuDevice: DfuDevice,
  data: Uint8Array<ArrayBuffer>,
  onProgress: ProgressCallback,
) {
  const total = data.length
  const flashSize = getFlashSize(dfuDevice.sectors)
  let done = 0
  onProgress({ stage: "verifying", done, total })
  await dfuDevice.setAddress(FLASH_BASE)
  await dfuDevice.abortToIdle()
  for (let block = FIRST_DATA_BLOCK; done < total; block++) {
    const expected = data.subarray(done, done + dfuDevice.transferSize)
    const actual = await dfuDevice.upload(
      block,
      Math.min(dfuDevice.transferSize, flashSize - done),
    )
    if (expected.some((byte, i) => byte !== actual[i])) {
      throw new Error(
        "The firmware on the keyboard does not match the selected firmware.",
      )
    }
    done += expected.length
    onProgress({ stage: "verifying", done, total })
  }
  await dfuDevice.abortToIdle()
}

async function runStage(stage: UpdateStage, run: () => Promise<void>) {
  try {
    await run()
  } catch (err) {
    if (!(err instanceof DOMException)) throw err
    throw new Error(`The connection to the bootloader failed while ${stage}.`, {
      cause: err,
    })
  }
}

export async function updateFirmware(
  usbDevice: USBDevice,
  data: Uint8Array<ArrayBuffer>,
  onProgress: ProgressCallback,
) {
  const dfuDevice = await DfuDevice.open(usbDevice)
  try {
    const sectors = getCoveredSectors(dfuDevice.sectors, data.length)
    await runStage("erasing", () => erase(dfuDevice, sectors, onProgress))
    await runStage("writing", () => write(dfuDevice, data, onProgress))
    if (dfuDevice.canUpload) {
      await runStage("verifying", () => verify(dfuDevice, data, onProgress))
    }

    onProgress({ stage: "restarting", done: data.length, total: data.length })
    try {
      await dfuDevice.leave(FLASH_BASE)
    } catch (err) {
      console.warn(err)
    }
    return { isVerified: dfuDevice.canUpload }
  } finally {
    await dfuDevice.close()
  }
}
