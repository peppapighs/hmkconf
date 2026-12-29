<!--
This program is free software: you can redistribute it and/or modify it under
the terms of the GNU General Public License as published by the Free Software
Foundation, either version 3 of the License, or (at your option) any later
version.

This program is distributed in the hope that it will be useful, but WITHOUT
ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS
FOR A PARTICULAR PURPOSE. See the GNU General Public License for more
details.

You should have received a copy of the GNU General Public License along with
this program. If not, see <https://www.gnu.org/licenses/>.
-->

<script lang="ts">
  import { webCodeToKeycode } from "#lib/keycodes/index.js"
  import { SvelteSet } from "svelte/reactivity"
  import { globalStateContext } from "../state/global.svelte"
  import { remapStateContext } from "./context.svelte"

  const {
    onKeycodeSelected,
  }: {
    onKeycodeSelected: (keycode: number) => void
  } = $props()

  const modifierKeys = ["Control", "Shift", "Alt", "AltGraph", "Meta"]
  const ignoredTargets =
    "input, [role=dialog], [role=alertdialog], [role=listbox], [role=menu], [aria-haspopup][aria-expanded=true]"

  const globalState = globalStateContext.get()
  const remapState = remapStateContext.get()

  const heldWebCodes = new SvelteSet<string>()
  let focusVisibleOutside = false

  const isIgnored = ({ target }: KeyboardEvent) =>
    remapState.key === null ||
    globalState.tab !== "remap" ||
    focusVisibleOutside ||
    (target instanceof Element && target.closest(ignoredTargets) !== null)

  function onfocusin({ target }: FocusEvent) {
    focusVisibleOutside =
      target instanceof Element &&
      target.matches(":focus-visible") &&
      target.closest("[data-remap-keyboard]") === null
  }

  function onkeydowncapture(e: KeyboardEvent) {
    if (isIgnored(e)) return
    if (
      !modifierKeys.includes(e.key) &&
      (e.ctrlKey || e.altKey || e.shiftKey || e.metaKey)
    ) {
      heldWebCodes.clear()
      return
    }

    e.preventDefault()
    e.stopPropagation()
    if (e.key === "AltGraph") heldWebCodes.delete("ControlLeft")
    if (!e.repeat) heldWebCodes.add(e.code)
  }

  function onkeyupcapture(e: KeyboardEvent) {
    const held = heldWebCodes.delete(e.code)
    if (isIgnored(e) || (!held && e.code !== "PrintScreen")) return

    e.preventDefault()
    e.stopPropagation()
    const keycode = webCodeToKeycode(e.code)
    if (keycode !== undefined) onKeycodeSelected(keycode)
  }
</script>

<svelte:window
  {onfocusin}
  onfocusout={() => (focusVisibleOutside = false)}
  {onkeydowncapture}
  {onkeyupcapture}
  onblur={() => heldWebCodes.clear()}
/>
