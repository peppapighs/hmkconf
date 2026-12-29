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

import { bitmapToIntervals } from "#lib/configurator/advanced-keys/metadata.js"
import { HMK_DKSAction } from "#lib/libhmk/advanced-keys.js"
import { Context } from "runed"

export type DKSActionsStateProps = {
  bitmap: HMK_DKSAction[]
  updateBitmap: (bitmap: HMK_DKSAction[]) => void
}

export class DKSActionsState {
  bitmap: HMK_DKSAction[]
  intervals: [number, number][]
  currentBitmap: HMK_DKSAction[]
  currentIntervals: [number, number][]
  updateBitmap: (bitmap: HMK_DKSAction[]) => void
  isDragging = $state(false)

  constructor(props: () => DKSActionsStateProps) {
    const { bitmap, updateBitmap } = $derived(props())
    this.bitmap = $derived(bitmap)
    this.intervals = $derived(bitmapToIntervals(bitmap))
    this.currentBitmap = $state(Array(4).fill(HMK_DKSAction.HOLD))
    this.currentIntervals = $derived(bitmapToIntervals(this.currentBitmap))
    this.updateBitmap = $derived(updateBitmap)

    $effect(() => {
      this.currentBitmap = this.bitmap
    })
  }
}

export const dksActionsStateContext = new Context<DKSActionsState>(
  "hmk-dks-actions-state",
)
