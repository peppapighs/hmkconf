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

export class ConfiguratorRemapState {
  layer = $state(0)
  key: number | null = $state(null)

  reset() {
    this.layer = 0
    this.key = null
  }
  setLayer(layer: number) {
    this.layer = layer
    this.key = null
  }
}

export const remapStateContext = new Context<ConfiguratorRemapState>(
  "hmk-remap-state",
)
