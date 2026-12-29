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
  advancedKeysStateContext,
  ConfiguratorAdvancedKeysState,
} from "../advanced-keys/context.svelte"
import {
  ConfiguratorGamepadState,
  gamepadStateContext,
} from "../gamepad/context.svelte"
import {
  ConfiguratorPerformanceState,
  performanceStateContext,
} from "../performance/context.svelte"
import {
  ConfiguratorRemapState,
  remapStateContext,
} from "../remap/context.svelte"
import { DisplayLayout, displayLayoutContext } from "./display-layout.svelte"
import { ConfiguratorGlobalState, globalStateContext } from "./global.svelte"
import { ConfiguratorHistory, historyContext } from "./history.svelte"
import { KeyboardData, keyboardDataContext } from "./keyboard-data.svelte"
import { setConfiguratorPersistedState } from "./persisted"

export function setConfiguratorStateContext() {
  remapStateContext.set(new ConfiguratorRemapState())
  performanceStateContext.set(new ConfiguratorPerformanceState())
  advancedKeysStateContext.set(new ConfiguratorAdvancedKeysState())
  gamepadStateContext.set(new ConfiguratorGamepadState())
  globalStateContext.set(new ConfiguratorGlobalState())
  setConfiguratorPersistedState()
  displayLayoutContext.set(new DisplayLayout())
  historyContext.set(new ConfiguratorHistory())
  keyboardDataContext.set(new KeyboardData())
}
