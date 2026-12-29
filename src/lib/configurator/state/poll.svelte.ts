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

import { IsDocumentVisible } from "runed"
import { untrack } from "svelte"

export type PollOptions = {
  interval: number
  enabled?: () => boolean
}

export function poll(
  task: () => Promise<void>,
  { interval, enabled = () => true }: PollOptions,
) {
  const isDocumentVisible = new IsDocumentVisible()

  $effect(() => {
    if (!enabled() || !isDocumentVisible.current) return

    let isStopped = false
    let timeoutId: ReturnType<typeof setTimeout> | undefined

    const run = async () => {
      try {
        await task()
      } catch (err) {
        console.error(err)
      }
      if (!isStopped) timeoutId = setTimeout(run, interval)
    }
    void untrack(run)

    return () => {
      isStopped = true
      clearTimeout(timeoutId)
    }
  })
}
