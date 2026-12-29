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

import { uint8Schema, uint16Schema } from "#lib/integer-schema.js"
import type { Keyboard } from "#lib/keyboard/index.js"
import { hmkActuationSchema } from "#lib/libhmk/actuation.js"
import {
  HMK_AKType,
  HMK_NullBindBehavior,
  hmkAKDynamicKeystrokeSchema,
  hmkAKMacroSchema,
  hmkAKNoneSchema,
  hmkAKNullBindSchema,
  hmkAKTapHoldSchema,
  hmkAKToggleSchema,
} from "#lib/libhmk/advanced-keys.js"
import {
  HMK_GamepadButton,
  hmkGamepadOptionsSchema,
} from "#lib/libhmk/gamepad.js"
import { featureVersionMap, isFeatureAvailable } from "#lib/libhmk/index.js"
import {
  HMK_MACRO_NODE_NONE,
  HMK_MacroAction,
  hmkMacroNodeSchema,
} from "#lib/libhmk/macro.js"
import { displayVersion } from "#lib/utils.js"
import z from "zod"

export const EXPORTED_PROFILE_VERSION = 1

export const exportedProfileSchema = z.object({
  fileVersion: z.int().min(1).optional(),
  timestamp: z.iso.datetime(),
  metadata: z.object({
    version: uint16Schema,
    vendorId: uint16Schema,
    productId: uint16Schema,
  }),
  profile: z.record(z.string(), z.unknown()),
})

export type ExportedProfile = z.infer<typeof exportedProfileSchema>

export function createProfileSchemas({ version, metadata }: Keyboard) {
  const {
    numLayers,
    numKeys,
    numAdvancedKeys,
    numMacroNodes,
    numDynamicKeystrokeMaxBindings,
  } = metadata

  const keySchema = uint8Schema.max(
    numKeys - 1,
    `This keyboard only has ${numKeys} keys`,
  )
  const layerSchema = uint8Schema.max(
    numLayers - 1,
    `This keyboard only has ${numLayers} layers`,
  )
  const macroNodeIndexSchema = uint8Schema.refine(
    (index) => index < numMacroNodes || index === HMK_MACRO_NODE_NONE,
    `This keyboard only has ${numMacroNodes} macro nodes`,
  )

  const advancedKeySchema = z
    .object({
      layer: uint8Schema,
      key: uint8Schema,
      action: z.discriminatedUnion(
        "type",
        [
          hmkAKNoneSchema,
          hmkAKNullBindSchema.extend({
            secondaryKey: keySchema,
            behavior: z.enum(
              HMK_NullBindBehavior,
              "Unknown null bind behavior",
            ),
          }),
          hmkAKDynamicKeystrokeSchema.refine(
            ({ keycodes }) =>
              keycodes.length === numDynamicKeystrokeMaxBindings,
            `Expected ${numDynamicKeystrokeMaxBindings} dynamic keystroke bindings`,
          ),
          hmkAKTapHoldSchema,
          hmkAKToggleSchema,
          hmkAKMacroSchema
            .extend({ head: macroNodeIndexSchema })
            .refine(
              () => isFeatureAvailable("advancedKeyMacro", version),
              `Macros require firmware ${displayVersion(featureVersionMap.advancedKeyMacro)} or later, but this keyboard has ${displayVersion(version)}`,
            ),
        ],
        "Unknown advanced key type",
      ),
    })
    .superRefine(({ layer, key, action }, ctx) => {
      if (action.type === HMK_AKType.NONE) return
      const result = z
        .object({ layer: layerSchema, key: keySchema })
        .safeParse({ layer, key })
      for (const { path, message } of result.error?.issues ?? []) {
        ctx.addIssue({ code: "custom", path, message })
      }
    })

  return {
    keymap: z
      .array(
        z
          .array(uint8Schema)
          .length(numKeys, `Expected ${numKeys} keys for each layer`),
      )
      .length(numLayers, `Expected ${numLayers} layers`),
    actuationMap: z
      .array(hmkActuationSchema)
      .length(numKeys, `Expected ${numKeys} keys`),
    macros: z
      .array(
        hmkMacroNodeSchema.extend({
          action: z.enum(HMK_MacroAction, "Unknown macro action"),
          next: macroNodeIndexSchema,
        }),
      )
      .length(numMacroNodes, `Expected ${numMacroNodes} macro nodes`),
    advancedKeys: z
      .array(advancedKeySchema)
      .length(numAdvancedKeys, `Expected ${numAdvancedKeys} advanced keys`),
    gamepadButtons: z
      .array(z.enum(HMK_GamepadButton, "Unknown gamepad button"))
      .length(numKeys, `Expected ${numKeys} keys`),
    gamepadOptions: hmkGamepadOptionsSchema,
    tickRate: uint8Schema,
  }
}

type ProfileSchemas = ReturnType<typeof createProfileSchemas>

export type ProfileSection = keyof ProfileSchemas
export type ProfileSections = {
  [S in ProfileSection]?: z.infer<ProfileSchemas[S]>
}

export const profileSectionNames: Record<ProfileSection, string> = {
  keymap: "Keymap",
  actuationMap: "Actuation Map",
  macros: "Macros",
  advancedKeys: "Advanced Keys",
  gamepadButtons: "Gamepad Buttons",
  gamepadOptions: "Gamepad Options",
  tickRate: "Tick Rate",
}
