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

import { displayUInt16 } from "#lib/integer.js"
import { KeyboardInUseError } from "./errors"

type KeyboardLockOptions = {
  steal: boolean
  onStolen: () => void
}

export function acquireKeyboardLock(
  { vendorId, productId }: HIDDevice,
  { steal, onStolen }: KeyboardLockOptions,
): Promise<() => void> {
  return new Promise((resolve, reject) => {
    let isAcquired = false
    navigator.locks
      .request(
        `hmk-keyboard-${displayUInt16(vendorId)}-${displayUInt16(productId)}`,
        steal ? { steal } : { ifAvailable: true },
        (lock) => {
          if (!lock) throw new KeyboardInUseError()
          isAcquired = true
          return new Promise<void>((release) => resolve(release))
        },
      )
      .catch((err) => {
        if (isAcquired) onStolen()
        else reject(err)
      })
  })
}
