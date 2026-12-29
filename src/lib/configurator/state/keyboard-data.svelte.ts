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
import type { HMK_AnalogInfo } from "#lib/libhmk/commands/index.js"
import type {
  DuplicateProfileParams,
  ResetProfileParams,
  SetActuationMapParams,
  SetAdvancedKeysParams,
  SetCalibrationParams,
  SetGamepadButtonsParams,
  SetGamepadOptionsParams,
  SetKeymapParams,
  SetMacrosParams,
  SetOptionsParams,
  SetTickRateParams,
} from "#lib/libhmk/commands/params.js"
import { Context } from "runed"
import { toast } from "svelte-sonner"
import { advancedKeysStateContext } from "../advanced-keys/context.svelte"
import { showKeyboardError } from "../errors"
import { globalStateContext } from "./global.svelte"
import { historyContext } from "./history.svelte"
import { KeyboardResource } from "./keyboard-resource.svelte"
import { poll } from "./poll.svelte"

const PROFILE_POLL_INTERVAL = 1000
const ANALOG_INFO_POLL_INTERVAL = 1000 / 12

function updateArray<T>(
  current: T[],
  { offset, data }: { offset: number; data: T[] },
) {
  return current.toSpliced(offset, data.length, ...data)
}

function invertArray<T>(
  current: T[],
  { offset, data }: { offset: number; data: T[] },
) {
  return { offset, data: current.slice(offset, offset + data.length) }
}

export class KeyboardData {
  #keyboard = keyboardContext.get()
  #globalState = globalStateContext.get()
  #advancedKeysState = advancedKeysStateContext.get()
  #history = historyContext.get()

  currentProfile = $state.raw(this.#keyboard.initialProfile)
  analogInfo: HMK_AnalogInfo[] | undefined = $state.raw()

  calibration = new KeyboardResource({
    source: () => null,
    get: () => this.#keyboard.getCalibration(),
    set: (_, params: SetCalibrationParams) =>
      this.#keyboard.setCalibration(params),
    update: (_, { data }) => data,
    invert: (data) => ({ data }),
  })
  options = new KeyboardResource({
    source: () => null,
    get: () => this.#keyboard.getOptions(),
    set: (_, params: SetOptionsParams) => this.#keyboard.setOptions(params),
    update: (_, { data }) => data,
    invert: (data) => ({ data }),
  })
  keymap = new KeyboardResource({
    source: () => this.#globalState.profile,
    get: (profile) => this.#keyboard.getKeymap({ profile }),
    set: (profile, params: Omit<SetKeymapParams, "profile">) =>
      this.#keyboard.setKeymap({ ...params, profile }),
    update: (current, params) =>
      current.with(params.layer, updateArray(current[params.layer], params)),
    invert: (current, params) => ({
      layer: params.layer,
      ...invertArray(current[params.layer], params),
    }),
  })
  actuationMap = new KeyboardResource({
    source: () => this.#globalState.profile,
    get: (profile) => this.#keyboard.getActuationMap({ profile }),
    set: (profile, params: Omit<SetActuationMapParams, "profile">) =>
      this.#keyboard.setActuationMap({ ...params, profile }),
    update: updateArray,
    invert: invertArray,
  })
  advancedKeys = new KeyboardResource({
    source: () => this.#globalState.profile,
    get: (profile) => this.#keyboard.getAdvancedKeys({ profile }),
    set: (profile, params: Omit<SetAdvancedKeysParams, "profile">) =>
      this.#keyboard.setAdvancedKeys({ ...params, profile }),
    update: updateArray,
    invert: invertArray,
  })
  macros = new KeyboardResource({
    source: () => this.#globalState.profile,
    get: (profile) => this.#keyboard.getMacros({ profile }),
    set: (profile, params: Omit<SetMacrosParams, "profile">) =>
      this.#keyboard.setMacros({ ...params, profile }),
    update: updateArray,
    invert: invertArray,
  })
  gamepadButtons = new KeyboardResource({
    source: () => this.#globalState.profile,
    get: (profile) => this.#keyboard.getGamepadButtons({ profile }),
    set: (profile, params: Omit<SetGamepadButtonsParams, "profile">) =>
      this.#keyboard.setGamepadButtons({ ...params, profile }),
    update: updateArray,
    invert: invertArray,
  })
  gamepadOptions = new KeyboardResource({
    source: () => this.#globalState.profile,
    get: (profile) => this.#keyboard.getGamepadOptions({ profile }),
    set: (profile, params: Omit<SetGamepadOptionsParams, "profile">) =>
      this.#keyboard.setGamepadOptions({ ...params, profile }),
    update: (_, { data }) => data,
    invert: (data) => ({ data }),
  })
  tickRate = new KeyboardResource({
    source: () => this.#globalState.profile,
    get: (profile) => this.#keyboard.getTickRate({ profile }),
    set: (profile, params: Omit<SetTickRateParams, "profile">) =>
      this.#keyboard.setTickRate({ ...params, profile }),
    update: (_, { data }) => data,
    invert: (data) => ({ data }),
  })

  constructor() {
    poll(
      async () => {
        this.currentProfile = await this.#keyboard.getProfile()
      },
      { interval: PROFILE_POLL_INTERVAL },
    )
    poll(
      async () => {
        this.analogInfo = await this.#keyboard.analogInfo()
      },
      {
        interval: ANALOG_INFO_POLL_INTERVAL,
        enabled: () =>
          !this.#keyboard.demo && this.#globalState.tab === "calibration",
      },
    )
  }

  async undo() {
    const task = this.#history.undo()
    this.#closeEmptyAdvancedKey()
    await task
    this.#closeEmptyAdvancedKey()
  }
  async redo() {
    const task = this.#history.redo()
    this.#closeEmptyAdvancedKey()
    await task
    this.#closeEmptyAdvancedKey()
  }

  async factoryReset() {
    await this.#run(() => this.#keyboard.factoryReset())
    this.#history.clear()
    void this.calibration.refetch()
    void this.options.refetch()
    this.refetchProfile(this.#globalState.profile)
  }
  async resetProfile(params: ResetProfileParams) {
    await this.#run(() => this.#keyboard.resetProfile(params))
    this.refetchProfile(params.profile)
  }
  async duplicateProfile(params: DuplicateProfileParams) {
    await this.#run(() => this.#keyboard.duplicateProfile(params))
    this.refetchProfile(params.profile)
  }
  async recalibrate() {
    await this.#run(() => this.#keyboard.recalibrate())
  }
  async saveCalibrationThreshold() {
    if (await this.#run(() => this.#keyboard.saveCalibrationThreshold())) {
      toast.success("Successfully saved calibration threshold.")
    }
  }

  refetchProfile(profile: number) {
    this.#history.removeProfile(profile)
    if (this.#globalState.profile !== profile) return
    this.#advancedKeysState.setIndex(null)
    void this.keymap.refetch()
    void this.actuationMap.refetch()
    void this.advancedKeys.refetch()
    void this.macros.refetch()
    void this.gamepadButtons.refetch()
    void this.gamepadOptions.refetch()
    void this.tickRate.refetch()
  }

  #closeEmptyAdvancedKey() {
    const { index } = this.#advancedKeysState
    if (index === null) return
    const { type } = this.advancedKeys.current?.[index].action ?? {}
    if (type === undefined || type === HMK_AKType.NONE) {
      this.#advancedKeysState.setIndex(null)
    }
  }

  async #run(task: () => Promise<void>) {
    try {
      await task()
      return true
    } catch (err) {
      showKeyboardError(err)
      return false
    }
  }
}

export const keyboardDataContext = new Context<KeyboardData>(
  "hmk-keyboard-data",
)
