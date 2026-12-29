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

import { ConnectionClosedError } from "#lib/keyboard/errors.js"
import { errorMessage } from "#lib/utils.js"
import { toast } from "svelte-sonner"

export function showKeyboardError(err: unknown) {
  if (err instanceof ConnectionClosedError) return
  console.error(err)
  toast.error(errorMessage(err), {
    id: "keyboard-error",
  })
}
