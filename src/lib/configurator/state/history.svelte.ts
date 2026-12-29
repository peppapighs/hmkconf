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

import { Context } from "runed"
import { globalStateContext, type ConfiguratorView } from "./global.svelte"

export type HistoryChange = {
  undo: () => Promise<boolean>
  redo: () => Promise<boolean>
}

export type HistoryStep = {
  profile: number | null
  view: ConfiguratorView
  changes: HistoryChange[]
}

export class ConfiguratorHistory {
  #globalState = globalStateContext.get()
  #undoSteps: HistoryStep[] = $state.raw([])
  #redoSteps: HistoryStep[] = $state.raw([])
  #currentStep: HistoryStep | null = null
  #numOpenGroups = 0

  #undoStep = $derived(this.#findLastStep(this.#undoSteps))
  #redoStep = $derived(this.#findLastStep(this.#redoSteps))
  canUndo = $derived(this.#undoStep !== undefined)
  canRedo = $derived(this.#redoStep !== undefined)

  record(
    profile: number | null,
    change: HistoryChange,
    groupStep?: HistoryStep,
  ) {
    const step = groupStep ?? this.#getCurrentStep()
    step.profile = profile
    step.changes.push(change)
    if (!this.#undoSteps.includes(step)) {
      this.#undoSteps = [...this.#undoSteps, step]
    }
    this.#redoSteps = []
  }
  async group(task: (step: HistoryStep) => Promise<void>) {
    this.#numOpenGroups++
    try {
      await task(this.#createStep())
    } finally {
      this.#numOpenGroups--
    }
  }

  async undo() {
    const step = this.#undoStep
    if (!step || this.#numOpenGroups > 0) return
    this.#undoSteps = this.#undoSteps.filter((s) => s !== step)
    this.#redoSteps = [...this.#redoSteps, step]
    const writes = step.changes.toReversed().map(({ undo }) => undo())
    this.#restoreView(step)
    await Promise.all(writes)
  }
  async redo() {
    const step = this.#redoStep
    if (!step || this.#numOpenGroups > 0) return
    this.#redoSteps = this.#redoSteps.filter((s) => s !== step)
    this.#undoSteps = [...this.#undoSteps, step]
    const writes = step.changes.map(({ redo }) => redo())
    this.#restoreView(step)
    await Promise.all(writes)
  }

  removeChange(change: HistoryChange) {
    for (const step of [...this.#undoSteps, ...this.#redoSteps]) {
      step.changes = step.changes.filter((c) => c !== change)
    }
    this.#filterSteps(({ changes }) => changes.length > 0)
  }
  removeProfile(profile: number) {
    this.#filterSteps((step) => step.profile !== profile)
  }
  clear() {
    this.#filterSteps(() => false)
  }

  #createStep(): HistoryStep {
    return { profile: null, view: this.#globalState.getView(), changes: [] }
  }
  #getCurrentStep() {
    if (!this.#currentStep) {
      this.#currentStep = this.#createStep()
      queueMicrotask(() => (this.#currentStep = null))
    }
    return this.#currentStep
  }
  #findLastStep(steps: HistoryStep[]) {
    return steps.findLast(
      ({ profile }) =>
        profile === null || profile === this.#globalState.profile,
    )
  }
  #restoreView({ profile, view }: HistoryStep) {
    if (profile === null) this.#globalState.tab = view.tab
    else this.#globalState.restoreView(view)
  }
  #filterSteps(predicate: (step: HistoryStep) => boolean) {
    this.#undoSteps = this.#undoSteps.filter(predicate)
    this.#redoSteps = this.#redoSteps.filter(predicate)
  }
}

export const historyContext = new Context<ConfiguratorHistory>(
  "hmk-configurator-history",
)
