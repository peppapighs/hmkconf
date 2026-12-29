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

import { deepEqual } from "#lib/utils.js"
import { untrack } from "svelte"
import { showKeyboardError } from "../errors"
import {
  historyContext,
  type HistoryChange,
  type HistoryStep,
} from "./history.svelte"

const REFETCH_RETRY_DELAY = 1000

export type KeyboardResourceOptions<S, T, P> = {
  source: () => S
  get: (source: S) => Promise<T>
  set: (source: S, params: P) => Promise<void>
  update: (current: T, params: P) => T
  invert: (current: T, params: P) => P
}

export class KeyboardResource<S extends number | null, T, P> {
  #options: KeyboardResourceOptions<S, T, P>
  #history = historyContext.get()
  #state: { source: S; value: T } | undefined = $state.raw()
  #pendingUpdates: { source: S; params: P }[] = $state.raw([])

  current: T | undefined = $derived.by(() => {
    const source = this.#options.source()
    if (!this.#state || this.#state.source !== source) return undefined
    return this.#pendingUpdates
      .filter((pending) => pending.source === source)
      .reduce(
        (value, { params }) => this.#options.update(value, params),
        this.#state.value,
      )
  })

  constructor(options: KeyboardResourceOptions<S, T, P>) {
    this.#options = options

    $effect(() => {
      this.#options.source()
      void untrack(() => this.refetch())
    })
  }

  async refetch() {
    const source = this.#options.source()
    try {
      await this.#fetch(source)
    } catch {
      await new Promise((resolve) => setTimeout(resolve, REFETCH_RETRY_DELAY))
      if (this.#options.source() !== source) return
      try {
        await this.#fetch(source)
      } catch (err) {
        if (this.#options.source() === source) showKeyboardError(err)
      }
    }
  }

  set(params: P, groupStep?: HistoryStep) {
    const source = this.#options.source()
    const change = this.#createChange(source, params)
    if (change) this.#history.record(source, change, groupStep)
    return this.#write(source, params, change)
  }

  #createChange(source: S, params: P) {
    if (this.current === undefined) return undefined
    const inverse = this.#options.invert(this.current, params)
    if (deepEqual(inverse, params)) return undefined
    const change: HistoryChange = {
      undo: () => this.#write(source, inverse, change),
      redo: () => this.#write(source, params, change),
    }
    return change
  }

  async #write(source: S, params: P, change: HistoryChange | undefined) {
    const pendingUpdate = { source, params }
    this.#pendingUpdates = [...this.#pendingUpdates, pendingUpdate]

    try {
      await this.#options.set(source, params)
    } catch (err) {
      this.#removePendingUpdate(pendingUpdate)
      if (change) this.#history.removeChange(change)
      showKeyboardError(err)
      if (this.#options.source() === source) void this.refetch()
      return false
    }

    if (this.#state?.source === source) {
      const value = this.#options.update(this.#state.value, params)
      this.#state = { source, value }
    }
    this.#removePendingUpdate(pendingUpdate)
    return true
  }

  async #fetch(source: S) {
    const value = await this.#options.get(source)
    if (this.#options.source() === source) this.#state = { source, value }
  }

  #removePendingUpdate(pendingUpdate: { source: S; params: P }) {
    this.#pendingUpdates = this.#pendingUpdates.filter(
      (pending) => pending !== pendingUpdate,
    )
  }
}
