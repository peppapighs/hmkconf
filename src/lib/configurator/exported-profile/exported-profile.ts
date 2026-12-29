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

import type { Keyboard } from "#lib/keyboard/index.js"
import { isFeatureAvailable } from "#lib/libhmk/index.js"
import { errorMessage } from "#lib/utils.js"
import z from "zod"
import {
  createProfileSchemas,
  EXPORTED_PROFILE_VERSION,
  exportedProfileSchema,
  profileSectionNames,
  type ExportedProfile,
  type ProfileSection,
  type ProfileSections,
} from "./schema"

export type InvalidSection = { section: ProfileSection; message: string }

export type ParsedProfile = {
  sections: ProfileSections
  invalidSections: InvalidSection[]
}

function parseSections(
  keyboard: Keyboard,
  profile: ExportedProfile["profile"],
): ParsedProfile {
  const schemas = createProfileSchemas(keyboard)
  const schema = z.object(schemas).partial()

  const validProfile = { ...profile }
  const invalidSections: InvalidSection[] = []
  for (const section of schema.keyof().options) {
    if (profile[section] === undefined) continue
    const issue = schemas[section].safeParse(profile[section]).error?.issues[0]
    if (!issue) continue

    const path = z.core.toDotPath(issue.path)
    invalidSections.push({
      section,
      message: path ? `${issue.message} (at ${path}).` : `${issue.message}.`,
    })
    delete validProfile[section]
  }

  return { sections: schema.parse(validProfile), invalidSections }
}

export async function readProfile(keyboard: Keyboard, profile: number) {
  const { version, metadata } = keyboard
  const { vendorId, productId } = metadata

  const exportedProfile: ExportedProfile = {
    fileVersion: EXPORTED_PROFILE_VERSION,
    timestamp: new Date().toISOString(),
    metadata: { version, vendorId, productId },
    profile: {
      keymap: await keyboard.getKeymap({ profile }),
      actuationMap: await keyboard.getActuationMap({ profile }),
      advancedKeys: await keyboard.getAdvancedKeys({ profile }),
      macros: isFeatureAvailable("advancedKeyMacro", version)
        ? await keyboard.getMacros({ profile })
        : undefined,
      gamepadButtons: await keyboard.getGamepadButtons({ profile }),
      gamepadOptions: await keyboard.getGamepadOptions({ profile }),
      tickRate: await keyboard.getTickRate({ profile }),
    },
  }
  const { invalidSections } = parseSections(keyboard, exportedProfile.profile)

  return { exportedProfile, invalidSections }
}

export function parseExportedProfile(
  keyboard: Keyboard,
  json: unknown,
): ParsedProfile {
  const { data: versioned } = z.object({ fileVersion: z.int() }).safeParse(json)
  if (versioned && versioned.fileVersion > EXPORTED_PROFILE_VERSION) {
    throw new Error(
      "The selected file was exported by a newer version of hmkconf.",
    )
  }

  const { data: exportedProfile } = exportedProfileSchema.safeParse(json)
  if (!exportedProfile)
    throw new Error("The selected file is not a valid profile.")

  const { vendorId, productId, name } = keyboard.metadata
  if (
    exportedProfile.metadata.vendorId !== vendorId ||
    exportedProfile.metadata.productId !== productId
  ) {
    throw new Error(`The selected profile is not for ${name}.`)
  }

  const parsedProfile = parseSections(
    keyboard,
    isFeatureAvailable("advancedKeyMacro", keyboard.version)
      ? exportedProfile.profile
      : { ...exportedProfile.profile, macros: undefined },
  )
  if (Object.values(parsedProfile.sections).every((v) => v === undefined)) {
    throw new Error(
      "The selected profile has no settings that can be imported.",
    )
  }

  return parsedProfile
}

export async function writeProfile(
  keyboard: Keyboard,
  profile: number,
  sections: ProfileSections,
  onProgress?: (section: ProfileSection, index: number, total: number) => void,
) {
  const {
    keymap,
    actuationMap,
    macros,
    advancedKeys,
    gamepadButtons,
    gamepadOptions,
    tickRate,
  } = sections
  const offset = 0

  const tasks: { section: ProfileSection; write: () => Promise<void> }[] = []
  if (keymap) {
    tasks.push({
      section: "keymap",
      write: async () => {
        for (const [layer, data] of keymap.entries()) {
          await keyboard.setKeymap({ profile, layer, offset, data })
        }
      },
    })
  }
  if (actuationMap) {
    tasks.push({
      section: "actuationMap",
      write: () =>
        keyboard.setActuationMap({ profile, offset, data: actuationMap }),
    })
  }
  if (macros) {
    tasks.push({
      section: "macros",
      write: () => keyboard.setMacros({ profile, offset, data: macros }),
    })
  }
  if (advancedKeys) {
    tasks.push({
      section: "advancedKeys",
      write: () =>
        keyboard.setAdvancedKeys({ profile, offset, data: advancedKeys }),
    })
  }
  if (gamepadButtons) {
    tasks.push({
      section: "gamepadButtons",
      write: () =>
        keyboard.setGamepadButtons({ profile, offset, data: gamepadButtons }),
    })
  }
  if (gamepadOptions) {
    tasks.push({
      section: "gamepadOptions",
      write: () =>
        keyboard.setGamepadOptions({ profile, data: gamepadOptions }),
    })
  }
  if (tickRate !== undefined) {
    tasks.push({
      section: "tickRate",
      write: () => keyboard.setTickRate({ profile, data: tickRate }),
    })
  }

  for (const [index, { section, write }] of tasks.entries()) {
    onProgress?.(section, index, tasks.length)
    try {
      await write()
    } catch (err) {
      const message = errorMessage(err)
      throw new Error(
        `Import stopped at ${profileSectionNames[section]}. ${message}`,
        { cause: err },
      )
    }
  }
}
