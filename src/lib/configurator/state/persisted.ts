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
import { Context, PersistedState } from "runed"
import z from "zod"

export const persistedStateSchema = z.object({
  layoutOptions: z.array(z.int().min(0)),
})

export type ConfiguratorPersistedState = z.infer<typeof persistedStateSchema>

export const persistedStateContext = new Context<
  PersistedState<ConfiguratorPersistedState>
>("hmk-persisted-state")

export function setConfiguratorPersistedState() {
  const { id, metadata } = keyboardContext.get()
  const defaultPersistedState: ConfiguratorPersistedState = {
    layoutOptions: Array(metadata.layout.labels.length).fill(0),
  }
  persistedStateContext.set(
    new PersistedState(id, defaultPersistedState, {
      serializer: {
        serialize: JSON.stringify,
        deserialize: (val) => {
          try {
            return persistedStateSchema
              .refine(({ layoutOptions }) => {
                const { layout } = metadata
                const optionMaxValues = layout.labels.map((l) =>
                  typeof l === "string" ? 2 : l.length - 1,
                )
                return (
                  layoutOptions.length === layout.labels.length &&
                  layoutOptions.every((o, i) => o < optionMaxValues[i])
                )
              })
              .parse(JSON.parse(val))
          } catch (err) {
            console.error(err)
            return defaultPersistedState
          }
        },
      },
    }),
  )
}
