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

import type { HistoryStep } from "#lib/configurator/state/history.svelte.js"
import { keyboardDataContext } from "#lib/configurator/state/keyboard-data.svelte.js"
import type { HMK_AdvancedKey } from "#lib/libhmk/advanced-keys.js"
import type { HMK_MacroNode } from "#lib/libhmk/macro.js"
import { Context } from "runed"

export type ConfigMenuStateProps = {
  index: number
  advancedKeys: HMK_AdvancedKey[]
  macros: HMK_MacroNode[]
}

export class ConfigMenuState {
  advancedKey: HMK_AdvancedKey
  advancedKeys: HMK_AdvancedKey[]
  macros: HMK_MacroNode[]

  #index: number
  #keyboardData = keyboardDataContext.get()

  constructor(props: () => ConfigMenuStateProps) {
    const { index, advancedKeys, macros } = $derived(props())
    this.#index = $derived(index)
    this.advancedKey = $derived(advancedKeys[index])
    this.advancedKeys = $derived(advancedKeys)
    this.macros = $derived(macros)
  }

  updateAction(action: HMK_AdvancedKey["action"], groupStep?: HistoryStep) {
    return this.#keyboardData.advancedKeys.set(
      { offset: this.#index, data: [{ ...this.advancedKey, action }] },
      groupStep,
    )
  }
}

export const configMenuStateContext = new Context<ConfigMenuState>(
  "hmk-config-menu-state",
)
