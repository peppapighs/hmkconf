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

import { HMK_AKType } from "#lib/libhmk/advanced-keys.js"
import { Context } from "runed"
import { getAdvancedKeyMetadata } from "./metadata"

export class ConfiguratorAdvancedKeysState {
  layer = $state(0)
  index: number | null = $state(null)
  binding: number | null = $state(null)
  create: {
    type: HMK_AKType
    keyIndex: number | null
    keys: (number | null)[]
  } | null = $state(null)

  reset() {
    this.layer = 0
    this.index = null
    this.binding = null
    this.create = null
  }
  setLayer(layer: number) {
    this.layer = layer
    this.index = null
    this.binding = null
    this.create = null
  }
  setIndex(index: number | null) {
    this.index = index
    this.binding = null
    this.create = null
  }
  createOpen(type: HMK_AKType) {
    if (type === HMK_AKType.NONE) return
    const { numKeys } = getAdvancedKeyMetadata(type)
    this.create = { type, keyIndex: 0, keys: Array(numKeys).fill(null) }
    this.index = null
    this.binding = null
  }
  createClose() {
    this.create = null
    this.index = null
    this.binding = null
  }
  createClearKeys() {
    if (!this.create) return
    this.createOpen(this.create.type)
  }
  createSetKeyIndex(index: number) {
    if (!this.create) return
    this.create.keyIndex = index
    if (this.create.keys[index] !== null) {
      this.create.keys[index] = null
    }
  }
  createSetKey(key: number) {
    if (!this.create) return
    let index = this.create.keys.indexOf(key)
    if (index !== -1) {
      this.create.keys[index] = null
      this.create.keyIndex = index
    } else if (this.create.keyIndex !== null) {
      this.create.keys[this.create.keyIndex] = key
      index = this.create.keys.indexOf(null)
      this.create.keyIndex = index === -1 ? null : index
    }
  }
}

export const advancedKeysStateContext =
  new Context<ConfiguratorAdvancedKeysState>("hmk-advanced-keys-state")
