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

import { keyboardContext } from "#lib/keyboard/index.js"
import { HMK_AKType } from "#lib/libhmk/advanced-keys.js"
import {
  HMK_FIRMWARE_MAX_VERSION,
  isFeatureAvailable,
} from "#lib/libhmk/index.js"
import { SvelteDate } from "svelte/reactivity"
import { globalStateContext } from "../state/global.svelte"
import { keyboardDataContext } from "../state/keyboard-data.svelte"
import { keyboardConfigSchema } from "./schema"

export class KeyboardConfig {
  #keyboard = keyboardContext.get()
  #schema = keyboardConfigSchema.superRefine((val, ctx) => {
    const {
      vendorId,
      productId,
      numLayers,
      numKeys,
      numAdvancedKeys,
      numMacroNodes,
      numDynamicKeystrokeMaxBindings,
    } = this.#keyboard.metadata
    const {
      metadata,
      profile: { keymap, actuationMap, advancedKeys, macros, gamepadButtons },
    } = val

    if (metadata.version > HMK_FIRMWARE_MAX_VERSION) {
      ctx.addIssue({
        code: "custom",
        message: "Unsupported firmware version",
      })
      return
    }

    if (metadata.vendorId !== vendorId || metadata.productId !== productId) {
      ctx.addIssue({
        code: "custom",
        message: "The keyboard does not match the configuration",
      })
      return
    }

    if (keymap !== undefined) {
      if (keymap.length !== numLayers) {
        ctx.addIssue({
          code: "custom",
          message: `Expected keymap to have exactly ${numLayers} layers.`,
        })
      }
      if (keymap.some((layer) => layer.length !== numKeys)) {
        ctx.addIssue({
          code: "custom",
          message: `Expected ${numKeys} keys for each keymap layer`,
        })
      }
    }

    if (actuationMap !== undefined && actuationMap.length !== numKeys) {
      ctx.addIssue({
        code: "custom",
        message: `Expected actuation map to have exactly ${numKeys} entries.`,
      })
    }

    if (advancedKeys !== undefined) {
      if (advancedKeys.length !== numAdvancedKeys) {
        ctx.addIssue({
          code: "custom",
          message: `Expected advanced keys to have exactly ${numAdvancedKeys} entries.`,
        })
      }
      if (
        advancedKeys.some(
          ({ action }) =>
            action.type === HMK_AKType.DYNAMIC_KEYSTROKE &&
            (action.keycodes.length !== numDynamicKeystrokeMaxBindings ||
              action.bitmap.length !== numDynamicKeystrokeMaxBindings),
        )
      ) {
        ctx.addIssue({
          code: "custom",
          message: `Expected dynamic keystroke to have exactly ${numDynamicKeystrokeMaxBindings} bindings.`,
        })
      }
    }

    if (macros !== undefined && macros.length !== numMacroNodes) {
      ctx.addIssue({
        code: "custom",
        message: `Expected macros to have exactly ${numMacroNodes} entries.`,
      })
    }

    if (gamepadButtons !== undefined && gamepadButtons.length !== numKeys) {
      ctx.addIssue({
        code: "custom",
        message: `Expected gamepad buttons to have exactly ${numKeys} entries.`,
      })
    }
  })

  #profile = $derived(globalStateContext.get().profile)
  #keyboardData = keyboardDataContext.get()

  async getConfig(profile: number) {
    const version = this.#keyboard.version
    const { vendorId, productId } = this.#keyboard.metadata

    return this.#schema.parse({
      timestamp: new SvelteDate().toISOString(),
      metadata: { version, vendorId, productId },
      profile: {
        keymap: await this.#keyboard.getKeymap({ profile }),
        actuationMap: await this.#keyboard.getActuationMap({ profile }),
        advancedKeys: await this.#keyboard.getAdvancedKeys({ profile }),
        macros: isFeatureAvailable("advancedKeyMacro", version)
          ? await this.#keyboard.getMacros({ profile })
          : undefined,
        gamepadButtons: await this.#keyboard.getGamepadButtons({ profile }),
        gamepadOptions: await this.#keyboard.getGamepadOptions({ profile }),
        tickRate: await this.#keyboard.getTickRate({ profile }),
      },
    })
  }

  async setConfig(profile: number, config: unknown) {
    const {
      profile: {
        keymap,
        actuationMap,
        advancedKeys,
        macros,
        gamepadButtons,
        gamepadOptions,
        tickRate,
      },
    } = this.#schema.parse(config)
    const shouldRefetch = this.#profile === profile

    if (keymap !== undefined) {
      await Promise.all(
        keymap.map((layer, i) =>
          this.#keyboard.setKeymap({
            profile,
            layer: i,
            offset: 0,
            data: layer,
          }),
        ),
      )
      if (shouldRefetch) this.#keyboardData.keymap.refetch()
    }

    if (actuationMap !== undefined) {
      await this.#keyboard.setActuationMap({
        profile,
        offset: 0,
        data: actuationMap,
      })
      if (shouldRefetch) this.#keyboardData.actuationMap.refetch()
    }

    if (advancedKeys !== undefined) {
      await this.#keyboard.setAdvancedKeys({
        profile,
        offset: 0,
        data: advancedKeys,
      })
      if (shouldRefetch) this.#keyboardData.advancedKeys.refetch()
    }

    if (macros !== undefined) {
      await this.#keyboard.setMacros({ profile, offset: 0, data: macros })
      if (shouldRefetch) this.#keyboardData.macros.refetch()
    }

    if (gamepadButtons !== undefined) {
      await this.#keyboard.setGamepadButtons({
        profile,
        offset: 0,
        data: gamepadButtons,
      })
      if (shouldRefetch) this.#keyboardData.gamepadButtons.refetch()
    }

    if (gamepadOptions !== undefined) {
      await this.#keyboard.setGamepadOptions({ profile, data: gamepadOptions })
      if (shouldRefetch) this.#keyboardData.gamepadOptions.refetch()
    }

    if (tickRate !== undefined) {
      await this.#keyboard.setTickRate({ profile, data: tickRate })
      if (shouldRefetch) this.#keyboardData.tickRate.refetch()
    }
  }
}
