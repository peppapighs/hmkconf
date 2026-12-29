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
  import Redo2Icon from "@lucide/svelte/icons/redo-2"
  import Undo2Icon from "@lucide/svelte/icons/undo-2"
  import IconButton from "#lib/components/icon-button.svelte"
  import { historyContext } from "./state/history.svelte"
  import { keyboardDataContext } from "./state/keyboard-data.svelte"

  const { canUndo, canRedo } = $derived(historyContext.get())
  const keyboardData = keyboardDataContext.get()

  const isMac = navigator.userAgent.includes("Mac")
  const modifier = isMac ? "Cmd" : "Ctrl"
  const textInputs = "input, textarea, [contenteditable]"
  const openOverlays =
    "[role=dialog], [role=alertdialog], [role=listbox], [role=menu]"

  const isIgnored = ({ target }: KeyboardEvent) =>
    (target instanceof Element && target.closest(textInputs) !== null) ||
    document.querySelector(openOverlays) !== null ||
    [...document.querySelectorAll("[data-key-tester]")].some((keyTester) =>
      keyTester.checkVisibility(),
    )

  function onkeydown(e: KeyboardEvent) {
    if (!(isMac ? e.metaKey : e.ctrlKey) || e.altKey) return
    const key = e.key.toLowerCase()
    const isUndo = key === "z" && !e.shiftKey
    const isRedo = key === "z" ? e.shiftKey : key === "y" && !e.shiftKey
    if ((!isUndo && !isRedo) || isIgnored(e)) return

    e.preventDefault()
    if (isUndo) void keyboardData.undo()
    else void keyboardData.redo()
  }
</script>

<svelte:window {onkeydown} />

<IconButton
  disabled={!canUndo}
  label="Undo"
  onclick={() => keyboardData.undo()}
  shortcut="{modifier}+Z"
>
  <Undo2Icon />
</IconButton>
<IconButton
  disabled={!canRedo}
  label="Redo"
  onclick={() => keyboardData.redo()}
  shortcut="{modifier}+Shift+Z"
>
  <Redo2Icon />
</IconButton>
