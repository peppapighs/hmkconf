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

import { uint32ToUInt8s } from "#lib/integer.js"
import { isInternalFlash, parseMemoryMap, type Sector } from "./memory-map"

const GET_DESCRIPTOR = 0x06
const DESCRIPTOR_CONFIGURATION = 0x02
const DESCRIPTOR_STRING = 0x03
const DESCRIPTOR_INTERFACE = 0x04
const DESCRIPTOR_DFU_FUNCTIONAL = 0x21
const LANGUAGE_ENGLISH_US = 0x0409

const DFU_INTERFACE_CLASS = 0xfe
const DFU_INTERFACE_SUBCLASS = 0x01
const DFU_INTERFACE_PROTOCOL = 0x02
const DFU_CAN_UPLOAD = 0x02

const STATUS_OK = 0x00
const BUSY_TIMEOUT_MS = 60000

enum DfuRequest {
  DNLOAD = 1,
  UPLOAD = 2,
  GETSTATUS = 3,
  CLRSTATUS = 4,
  ABORT = 6,
}

enum DfuState {
  dfuIDLE = 2,
  dfuDNLOAD_SYNC = 3,
  dfuDNBUSY = 4,
  dfuDNLOAD_IDLE = 5,
  dfuERROR = 10,
}

enum DfuseCommand {
  SET_ADDRESS = 0x21,
  ERASE = 0x41,
}

type DfuInterface = {
  interfaceNumber: number
  alternateSetting: number
  stringIndex: number
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function getDescriptor(
  usbDevice: USBDevice,
  type: number,
  descriptorIndex: number,
  index: number,
  length: number,
) {
  const { status, data } = await usbDevice.controlTransferIn(
    {
      requestType: "standard",
      recipient: "device",
      request: GET_DESCRIPTOR,
      value: (type << 8) | descriptorIndex,
      index,
    },
    length,
  )
  return status === "ok" && data ? data : null
}

async function getConfigurationDescriptor(usbDevice: USBDevice) {
  const header = await getDescriptor(
    usbDevice,
    DESCRIPTOR_CONFIGURATION,
    0,
    0,
    4,
  )
  const descriptor =
    header &&
    (await getDescriptor(
      usbDevice,
      DESCRIPTOR_CONFIGURATION,
      0,
      0,
      header.getUint16(2, true),
    ))
  if (!descriptor) {
    throw new Error("The bootloader's USB descriptors could not be read.")
  }
  return descriptor
}

async function getInterfaceName(
  usbDevice: USBDevice,
  { interfaceNumber, alternateSetting, stringIndex }: DfuInterface,
) {
  const name = usbDevice.configuration?.interfaces
    .find((i) => i.interfaceNumber === interfaceNumber)
    ?.alternates.find(
      (a) => a.alternateSetting === alternateSetting,
    )?.interfaceName
  if (name) return name
  if (stringIndex === 0) return ""

  const descriptor = await getDescriptor(
    usbDevice,
    DESCRIPTOR_STRING,
    stringIndex,
    LANGUAGE_ENGLISH_US,
    255,
  )
  if (!descriptor || descriptor.byteLength < 2) return ""
  return new TextDecoder("utf-16le").decode(
    new Uint8Array(
      descriptor.buffer,
      descriptor.byteOffset,
      Math.min(descriptor.getUint8(0), descriptor.byteLength),
    ).subarray(2),
  )
}

function parseConfigurationDescriptor(descriptor: DataView) {
  const dfuInterfaces: DfuInterface[] = []
  let isDfuInterface = false
  let attributes = 0
  let transferSize = 0

  let offset = 0
  while (offset + 2 <= descriptor.byteLength) {
    const length = descriptor.getUint8(offset)
    const type = descriptor.getUint8(offset + 1)
    if (length < 2 || offset + length > descriptor.byteLength) break

    if (type === DESCRIPTOR_INTERFACE && length >= 9) {
      isDfuInterface =
        descriptor.getUint8(offset + 5) === DFU_INTERFACE_CLASS &&
        descriptor.getUint8(offset + 6) === DFU_INTERFACE_SUBCLASS &&
        descriptor.getUint8(offset + 7) === DFU_INTERFACE_PROTOCOL
      if (isDfuInterface) {
        dfuInterfaces.push({
          interfaceNumber: descriptor.getUint8(offset + 2),
          alternateSetting: descriptor.getUint8(offset + 3),
          stringIndex: descriptor.getUint8(offset + 8),
        })
      }
    } else if (
      type === DESCRIPTOR_DFU_FUNCTIONAL &&
      isDfuInterface &&
      length >= 7
    ) {
      attributes = descriptor.getUint8(offset + 2)
      transferSize = descriptor.getUint16(offset + 5, true)
    }
    offset += length
  }

  if (transferSize === 0) {
    throw new Error("The bootloader's DFU functional descriptor is not valid.")
  }
  return {
    dfuInterfaces,
    transferSize,
    canUpload: (attributes & DFU_CAN_UPLOAD) !== 0,
  }
}

export class DfuDevice {
  readonly sectors: Sector[]
  readonly transferSize: number
  readonly canUpload: boolean
  readonly #usbDevice: USBDevice
  readonly #interfaceNumber: number

  private constructor(
    usbDevice: USBDevice,
    interfaceNumber: number,
    sectors: Sector[],
    transferSize: number,
    canUpload: boolean,
  ) {
    this.#usbDevice = usbDevice
    this.#interfaceNumber = interfaceNumber
    this.sectors = sectors
    this.transferSize = transferSize
    this.canUpload = canUpload
  }

  static async open(usbDevice: USBDevice) {
    try {
      await usbDevice.open()
      return await DfuDevice.#claim(usbDevice)
    } catch (err) {
      await usbDevice.close().catch(() => {})
      if (!(err instanceof DOMException)) throw err
      throw new Error(
        err.name === "SecurityError" || err.message.includes("Access denied")
          ? "The bootloader could not be accessed. Install its driver and try again."
          : "The bootloader could not be opened. Close other programs that may be using it and try again.",
        { cause: err },
      )
    }
  }

  static async #claim(usbDevice: USBDevice) {
    if (!usbDevice.configuration) {
      await usbDevice.selectConfiguration(
        usbDevice.configurations[0].configurationValue,
      )
    }

    const { dfuInterfaces, transferSize, canUpload } =
      parseConfigurationDescriptor(await getConfigurationDescriptor(usbDevice))
    for (const dfuInterface of dfuInterfaces) {
      const name = await getInterfaceName(usbDevice, dfuInterface)
      if (!isInternalFlash(name)) continue

      const sectors = parseMemoryMap(name)
      const { interfaceNumber, alternateSetting } = dfuInterface
      await usbDevice.claimInterface(interfaceNumber)
      if (dfuInterfaces.length > 1) {
        await usbDevice.selectAlternateInterface(
          interfaceNumber,
          alternateSetting,
        )
      }
      return new DfuDevice(
        usbDevice,
        interfaceNumber,
        sectors,
        transferSize,
        canUpload,
      )
    }
    throw new Error("The bootloader does not support accessing the flash.")
  }

  async close() {
    await this.#usbDevice.close().catch(() => {})
  }

  async abortToIdle() {
    let { state } = await this.#waitWhileBusy()
    if (state === DfuState.dfuERROR) {
      await this.#requestOut(DfuRequest.CLRSTATUS)
      state = (await this.#getStatus()).state
    }
    if (state !== DfuState.dfuIDLE) {
      await this.#requestOut(DfuRequest.ABORT)
      state = (await this.#getStatus()).state
    }
    if (state !== DfuState.dfuIDLE) {
      throw new Error(
        "The bootloader is not ready. Reconnect the keyboard and try again.",
      )
    }
  }

  setAddress(address: number) {
    return this.#sendCommand(DfuseCommand.SET_ADDRESS, address)
  }

  eraseSector(address: number) {
    return this.#sendCommand(DfuseCommand.ERASE, address)
  }

  async download(block: number, data: Uint8Array<ArrayBuffer>) {
    await this.#requestOut(DfuRequest.DNLOAD, block, data)
    const { status, state } = await this.#waitWhileBusy()
    if (status !== STATUS_OK || state !== DfuState.dfuDNLOAD_IDLE) {
      throw new Error(
        `The bootloader reported an error (status ${status}, state ${state}).`,
      )
    }
  }

  async upload(block: number, length: number) {
    const data = await this.#requestIn(DfuRequest.UPLOAD, block, length)
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
  }

  async leave(address: number) {
    await this.setAddress(address)
    await this.#requestOut(DfuRequest.DNLOAD)
    await this.#getStatus()
  }

  #sendCommand(command: DfuseCommand, address: number) {
    return this.download(0, Uint8Array.of(command, ...uint32ToUInt8s(address)))
  }

  async #getStatus() {
    const data = await this.#requestIn(DfuRequest.GETSTATUS, 0, 6)
    if (data.byteLength < 6) {
      throw new Error("The bootloader sent an invalid status.")
    }
    return {
      status: data.getUint8(0),
      pollTimeout: data.getUint16(1, true) | (data.getUint8(3) << 16),
      state: data.getUint8(4),
    }
  }

  async #waitWhileBusy() {
    const deadline = performance.now() + BUSY_TIMEOUT_MS
    while (true) {
      const status = await this.#getStatus()
      if (
        status.state !== DfuState.dfuDNLOAD_SYNC &&
        status.state !== DfuState.dfuDNBUSY
      ) {
        return status
      }
      const timeLeft = deadline - performance.now()
      if (timeLeft <= 0) {
        throw new Error("The bootloader did not finish in time.")
      }
      await sleep(Math.min(status.pollTimeout, timeLeft))
    }
  }

  async #requestOut(
    request: DfuRequest,
    value = 0,
    data?: Uint8Array<ArrayBuffer>,
  ) {
    const { status } = await this.#usbDevice.controlTransferOut(
      {
        requestType: "class",
        recipient: "interface",
        request,
        value,
        index: this.#interfaceNumber,
      },
      data,
    )
    if (status !== "ok") {
      throw new Error(
        `The bootloader rejected the ${DfuRequest[request]} request.`,
      )
    }
  }

  async #requestIn(request: DfuRequest, value: number, length: number) {
    const { status, data } = await this.#usbDevice.controlTransferIn(
      {
        requestType: "class",
        recipient: "interface",
        request,
        value,
        index: this.#interfaceNumber,
      },
      length,
    )
    if (status !== "ok" || !data) {
      throw new Error(
        `The bootloader rejected the ${DfuRequest[request]} request.`,
      )
    }
    return data
  }
}
