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

import { uint16HexSchema } from "#lib/integer-schema.js"
import z from "zod"

export const FLASH_BASE = 0x08000000

const SRAM_BASE = 0x20000000
const SRAM_MAX_SIZE = 0x80000
const FIRMWARE_MAX_SIZE = 0x200000
const COMPRESSED_METADATA_MAX_SIZE = 0x4000
const GZIP_HEADER = [0x1f, 0x8b, 0x08]

export type ChipFamily = "stm32" | "at32"

export const chipFamilyNames: Record<ChipFamily, string> = {
  stm32: "STM32",
  at32: "AT32",
}

const sramSizeChips = new Map<
  number,
  { chipFamily: ChipFamily; flashSize: number | null }
>([
  [0x20000, { chipFamily: "stm32", flashSize: null }],
  [0x19800, { chipFamily: "at32", flashSize: 0x40000 }],
  [0x10000, { chipFamily: "at32", flashSize: 0x20000 }],
])

const firmwareMetadataSchema = z.object({
  name: z.string().min(1),
  vendorId: uint16HexSchema,
  productId: uint16HexSchema,
  numKeys: z.int().min(1),
})

export type FirmwareMetadata = z.infer<typeof firmwareMetadataSchema>

export type FirmwareFile = {
  name: string
  data: Uint8Array<ArrayBuffer>
  chipFamily: ChipFamily | null
  flashSize: number | null
  metadata: FirmwareMetadata | null
}

async function writeBytes(
  stream: WritableStream<BufferSource>,
  data: Uint8Array,
) {
  const writer = stream.getWriter()
  for (const byte of data) await writer.write(Uint8Array.of(byte))
  await writer.close()
}

async function decompress(data: Uint8Array) {
  const { readable, writable } = new DecompressionStream("gzip")
  writeBytes(writable, data).catch(() => {})

  const reader = readable.getReader()
  const decoder = new TextDecoder()
  let text = ""
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) return text
      text += decoder.decode(value, { stream: true })
    }
  } catch {
    return text
  }
}

function parseMetadata(text: string) {
  try {
    return firmwareMetadataSchema.safeParse(JSON.parse(text)).data ?? null
  } catch {
    return null
  }
}

async function findMetadata(data: Uint8Array) {
  let offset = data.indexOf(GZIP_HEADER[0])
  while (offset !== -1) {
    if (GZIP_HEADER.every((byte, i) => data[offset + i] === byte)) {
      const metadata = parseMetadata(
        await decompress(
          data.subarray(offset, offset + COMPRESSED_METADATA_MAX_SIZE),
        ),
      )
      if (metadata) return metadata
    }
    offset = data.indexOf(GZIP_HEADER[0], offset + 1)
  }
  return null
}

function parseVectorTable({ buffer, byteLength }: Uint8Array<ArrayBuffer>) {
  if (byteLength < 8) return null
  const view = new DataView(buffer)
  const sramSize = view.getUint32(0, true) - SRAM_BASE
  const resetHandler = view.getUint32(4, true)
  if (
    sramSize < 0 ||
    sramSize > SRAM_MAX_SIZE ||
    resetHandler % 2 === 0 ||
    resetHandler < FLASH_BASE ||
    resetHandler >= FLASH_BASE + byteLength
  ) {
    return null
  }
  return { sramSize: Math.ceil(sramSize / 8) * 8 }
}

export async function parseFirmwareFile(file: File): Promise<FirmwareFile> {
  const data =
    file.size <= FIRMWARE_MAX_SIZE
      ? new Uint8Array(await file.arrayBuffer())
      : null
  const vectorTable = data && parseVectorTable(data)
  if (!vectorTable)
    throw new Error("The selected file is not a valid firmware.")

  const chip = sramSizeChips.get(vectorTable.sramSize)
  return {
    name: file.name,
    data,
    chipFamily: chip?.chipFamily ?? null,
    flashSize: chip?.flashSize ?? null,
    metadata: await findMetadata(data),
  }
}
