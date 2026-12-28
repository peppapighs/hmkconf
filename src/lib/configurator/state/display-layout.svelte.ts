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
import type { KeyboardLayout } from "#lib/libhmk/metadata.js"
import { Context } from "runed"
import { persistedStateContext } from "./persisted"

export type DisplayLayoutKey = {
  key: number
  w: number
  h: number
  x: number
  y: number
}

function getKeyCoordinates({ keymap }: KeyboardLayout) {
  const coordinates: [number, number][] = []
  const position = [0, 0]

  for (const row of keymap) {
    for (const { w, x, y } of row) {
      position[0] += x
      position[1] += y
      coordinates.push([position[0], position[1]])
      position[0] += w
    }
    position[0] = 0
    position[1]++
  }

  return coordinates
}

export class DisplayLayout {
  width: number
  height: number
  displayKeys: DisplayLayoutKey[]

  #layout = keyboardContext.get().metadata.layout
  #layoutOptions = $derived(persistedStateContext.get().current.layoutOptions)

  constructor() {
    const keys = this.#layout.keymap.flat()
    const coordinates = getKeyCoordinates(this.#layout)
    const [width, height] = keys.reduce(
      (acc, { w, h, option }, i) => {
        if (option !== undefined && option[1] !== 0) return acc
        acc[0] = Math.max(acc[0], coordinates[i][0] + w)
        acc[1] = Math.max(acc[1], coordinates[i][1] + h)
        return acc
      },
      [0, 0],
    )
    const optionAnchors = keys.reduce(
      (acc, { option }, i) => {
        if (option === undefined) return acc
        const [k, v] = option
        acc[k][v][0] = Math.min(acc[k][v][0], coordinates[i][0])
        acc[k][v][1] = Math.min(acc[k][v][1], coordinates[i][1])
        return acc
      },
      this.#layout.labels.map((l) =>
        [...Array(typeof l === "string" ? 2 : l.length - 1)].map(() => [
          Number.MAX_SAFE_INTEGER,
          Number.MAX_SAFE_INTEGER,
        ]),
      ),
    )

    this.width = width
    this.height = height
    this.displayKeys = $derived.by(() =>
      keys.reduce((acc, { key, w, h, option }, i) => {
        let [x, y] = coordinates[i]
        if (option !== undefined) {
          const [k, v] = option
          if (v !== this.#layoutOptions[k]) {
            return acc
          } else {
            x += optionAnchors[k][0][0] - optionAnchors[k][v][0]
            y += optionAnchors[k][0][1] - optionAnchors[k][v][1]
          }
        }
        acc.push({ key, w, h, x, y })
        return acc
      }, [] as DisplayLayoutKey[]),
    )
  }
}

export const displayLayoutContext = new Context<DisplayLayout>(
  "hmk-display-layout",
)
