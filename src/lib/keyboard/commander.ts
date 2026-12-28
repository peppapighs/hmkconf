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

import {
  HMK_Command,
  HMK_CommandStatus,
  HMK_RAW_HID_EP_SIZE,
  type HMK_SendCommand,
} from "#lib/libhmk/commands/index.js"
import { isFeatureAvailable } from "#lib/libhmk/index.js"
import { ConnectionClosedError } from "./errors"

const COMMAND_TIMEOUT = 4000
const PENDING_RESPONSE_TIMEOUT = 1000
const PENDING_RESPONSE_MAX_ATTEMPTS = 3

const REJECTED_MESSAGE = "The keyboard rejected the request."

const commandErrorMessages: Partial<Record<number, string>> = {
  [HMK_CommandStatus.ERROR_UNKNOWN_COMMAND]: `${REJECTED_MESSAGE} It does not know this command.`,
  [HMK_CommandStatus.ERROR_INVALID]: `${REJECTED_MESSAGE} The request was invalid.`,
  [HMK_CommandStatus.ERROR_NOT_SAVED]:
    "The change was applied but could not be saved. It may be lost after a restart.",
  [HMK_CommandStatus.ERROR_REJECTED]: `${REJECTED_MESSAGE} Another request was still pending.`,
}

class TimeoutError extends Error {}

type PendingRequest = {
  command: HMK_Command
  resolve: (response: DataView) => void
  reject: (err: Error) => void
}

export class Commander {
  hidDevice: HIDDevice
  firmwareVersion = 0

  #lastTask: Promise<unknown> = Promise.resolve()
  #pendingRequest: PendingRequest | null = null
  #isClosed = false
  #maybePendingResponse: boolean
  #sessionId = 0

  constructor(hidDevice: HIDDevice, { maybePendingResponse = false } = {}) {
    this.hidDevice = hidDevice
    this.#maybePendingResponse = maybePendingResponse
    this.hidDevice.oninputreport = (e) => this.#handleResponse(e.data)
  }

  run<T>(task: (sendCommand: HMK_SendCommand) => Promise<T>): Promise<T> {
    const sessionId = this.#sessionId
    const result = this.#lastTask.then(() => {
      this.#assertSession(sessionId)
      return task((command, payload) =>
        this.#sendCommand(sessionId, command, payload),
      )
    })
    this.#lastTask = result.catch(() => {})
    return result
  }

  async close() {
    this.#isClosed = true
    this.hidDevice.oninputreport = null
    this.#pendingRequest?.reject(new ConnectionClosedError())
    await this.#lastTask
  }

  #assertSession(sessionId: number) {
    if (this.#isClosed) {
      throw new ConnectionClosedError()
    }
    if (sessionId !== this.#sessionId) {
      throw new Error(
        "The keyboard stopped responding. Reconnect it and try again.",
      )
    }
  }

  async #sendCommand(
    sessionId: number,
    command: HMK_Command,
    payload: number[] = [],
  ) {
    if (payload.length > HMK_RAW_HID_EP_SIZE - 1) {
      throw new Error(
        `Payload size exceeds maximum limit of ${HMK_RAW_HID_EP_SIZE - 1} bytes.`,
      )
    }

    this.#assertSession(sessionId)
    if (this.#maybePendingResponse) {
      await this.#discardPendingResponses()
      this.#assertSession(sessionId)
    }

    try {
      return await this.#sendRequest(command, payload, COMMAND_TIMEOUT)
    } catch (err) {
      this.#maybePendingResponse = true
      throw err
    }
  }

  async #discardPendingResponses() {
    for (let i = 0; i < PENDING_RESPONSE_MAX_ATTEMPTS && !this.#isClosed; i++) {
      try {
        await this.#sendRequest(
          HMK_Command.GET_SERIAL,
          [],
          PENDING_RESPONSE_TIMEOUT,
        )
        this.#maybePendingResponse = false
        return
      } catch (err) {
        if (!(err instanceof TimeoutError)) break
      }
    }
    this.#sessionId++
  }

  async #sendRequest(command: HMK_Command, payload: number[], timeout: number) {
    const commandBuffer = new Uint8Array(HMK_RAW_HID_EP_SIZE)
    commandBuffer.set([command, ...payload])

    let timeoutId: ReturnType<typeof setTimeout> | undefined
    try {
      return await new Promise<DataView>((resolve, reject) => {
        this.#pendingRequest = { command, resolve, reject }
        timeoutId = setTimeout(
          () => reject(new TimeoutError("The keyboard did not respond.")),
          timeout,
        )
        this.hidDevice.sendReport(0, commandBuffer).catch(reject)
      })
    } finally {
      clearTimeout(timeoutId)
      this.#pendingRequest = null
    }
  }

  #handleResponse(response: DataView) {
    if (response.byteLength !== HMK_RAW_HID_EP_SIZE) {
      console.error(
        `Unexpected input report length: ${response.byteLength} bytes. Expected ${HMK_RAW_HID_EP_SIZE} bytes.`,
      )
      return
    }

    const command = response.getUint8(0)
    if (command === this.#pendingRequest?.command) {
      this.#pendingRequest.resolve(new DataView(response.buffer.slice(1)))
    } else if (command === HMK_Command.UNKNOWN && !this.#maybePendingResponse) {
      this.#pendingRequest?.reject(this.#commandError(response.getUint8(1)))
    }
  }

  #commandError(status: number) {
    const hasStatus = isFeatureAvailable("commandStatus", this.firmwareVersion)
    return new Error(
      (hasStatus && commandErrorMessages[status]) || REJECTED_MESSAGE,
    )
  }
}
