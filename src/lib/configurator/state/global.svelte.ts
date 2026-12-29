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
import { Context } from "runed"
import { SvelteSet } from "svelte/reactivity"
import {
  advancedKeysStateContext,
  type ConfiguratorAdvancedKeysState,
} from "../advanced-keys/context.svelte"
import {
  gamepadStateContext,
  type ConfiguratorGamepadState,
} from "../gamepad/context.svelte"
import {
  performanceStateContext,
  type ConfiguratorPerformanceState,
} from "../performance/context.svelte"
import {
  remapStateContext,
  type ConfiguratorRemapState,
} from "../remap/context.svelte"

export type ConfiguratorTabs =
  | "profiles"
  | "remap"
  | "performance"
  | "advanced-keys"
  | "gamepad"
  | "calibration"
  | "settings"

export class ConfiguratorGlobalState {
  #tab: ConfiguratorTabs = $state("remap")
  visitedTabs = new SvelteSet<ConfiguratorTabs>([this.#tab])
  profile = $state(keyboardContext.get().initialProfile)

  #remapState: ConfiguratorRemapState
  #performanceState: ConfiguratorPerformanceState
  #advancedKeysState: ConfiguratorAdvancedKeysState
  #gamepadState: ConfiguratorGamepadState

  constructor() {
    this.#remapState = remapStateContext.get()
    this.#performanceState = performanceStateContext.get()
    this.#advancedKeysState = advancedKeysStateContext.get()
    this.#gamepadState = gamepadStateContext.get()
  }

  get tab() {
    return this.#tab
  }
  set tab(tab: ConfiguratorTabs) {
    this.#tab = tab
    this.visitedTabs.add(tab)
  }

  setProfile(profile: number) {
    this.profile = profile
    this.#remapState.reset()
    this.#performanceState.reset()
    this.#advancedKeysState.reset()
    this.#gamepadState.reset()
  }
  clearKeys() {
    this.#remapState.key = null
    this.#performanceState.keys.clear()
    this.#advancedKeysState.createClearKeys()
    this.#gamepadState.key = null
  }
}

export const globalStateContext = new Context<ConfiguratorGlobalState>(
  "hmk-configurator-state",
)
