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
  import TrashIcon from "@lucide/svelte/icons/trash"
  import { KeycodeButton } from "#lib/components/keycode-button/index.js"
  import { Button } from "#lib/components/ui/button/index.js"
  import { Input } from "#lib/components/ui/input/index.js"
  import * as ToggleGroupUI from "#lib/components/ui/toggle-group/index.js"
  import { macroActions } from "#lib/configurator/advanced-keys/metadata.js"
  import { keyboardDataContext } from "#lib/configurator/state/keyboard-data.svelte.js"
  import type { HMK_AKMacro } from "#lib/libhmk/advanced-keys.js"
  import { Keycode } from "#lib/libhmk/keycodes.js"
  import { HMK_MAX_MACRO_DELAY } from "#lib/libhmk/macro.js"
  import { unitToStyle } from "#lib/ui.js"
  import { clamp, cn, type WithoutChild } from "#lib/utils.js"
  import { ToggleGroup } from "bits-ui"
  import type { HTMLAttributes } from "svelte/elements"
  import { configMenuStateContext } from "../context.svelte"
  import { macroConfigMenuStateContext } from "./context.svelte"

  const {
    class: className,
    prevNodeId,
    macroNodeId,
    ...props
  }: WithoutChild<HTMLAttributes<HTMLDivElement>> & {
    prevNodeId: number | null
    macroNodeId: number
  } = $props()

  const configMenuState = configMenuStateContext.get()
  const action = $derived(configMenuState.advancedKey.action as HMK_AKMacro)
  const { macros } = $derived(configMenuState)
  const macroConfigMenuState = macroConfigMenuStateContext.get()
  const keyboardData = keyboardDataContext.get()

  const macroNode = $derived(macros[macroNodeId])

  const updateDelay = async (input: HTMLInputElement) => {
    const { delay } = macroNode
    const newDelay = Number.isNaN(input.valueAsNumber)
      ? delay
      : clamp(Math.round(input.valueAsNumber), [0, HMK_MAX_MACRO_DELAY])
    input.value = String(newDelay)
    if (newDelay === delay) return
    const isSuccessful = await keyboardData.macros.set({
      offset: macroNodeId,
      data: [{ ...macroNode, delay: newDelay }],
    })
    if (!isSuccessful) input.value = String(delay)
  }
</script>

<div
  class={cn(
    "flex w-full divide-x rounded-md border bg-card shadow-xs select-none",
    className,
  )}
  data-no-deselect
  {...props}
>
  <div class="flex shrink-0 items-center justify-center p-2 text-xs">
    <div class="p-0.5" style={unitToStyle()}>
      <ToggleGroup.Item data-keycode-target value={String(macroNodeId)}>
        {#snippet child({ props })}
          <KeycodeButton
            keycode={macroNode.keycode}
            oncontextmenu={(e) => {
              e.preventDefault()
              void keyboardData.macros.set({
                offset: macroNodeId,
                data: [{ ...macroNode, keycode: Keycode.KC_NO }],
              })
            }}
            {...props}
          />
        {/snippet}
      </ToggleGroup.Item>
    </div>
  </div>
  <div
    class="grid flex-1 auto-rows-[1fr] grid-cols-[max-content_1fr] items-center gap-2 p-2 pl-3 text-sm font-medium"
  >
    <span>Action</span>
    <ToggleGroupUI.Root
      bind:value={
        () => String(macroNode.action),
        (v) => {
          if (v === "") return
          void keyboardData.macros.set({
            offset: macroNodeId,
            data: [{ ...macroNode, action: Number(v) }],
          })
        }
      }
      size="sm"
      type="single"
      variant="outline"
    >
      {#each Object.entries(macroActions) as [actionName, action] (action)}
        <ToggleGroupUI.Item value={String(action)}>
          {actionName}
        </ToggleGroupUI.Item>
      {/each}
    </ToggleGroupUI.Root>
    <span>Delay</span>
    <div class="flex items-center gap-2">
      <Input
        class="w-36"
        aria-label="Delay"
        max={HMK_MAX_MACRO_DELAY}
        min={0}
        onchange={(e) => updateDelay(e.currentTarget)}
        step={1}
        type="number"
        value={macroNode.delay}
      />
      <span>ms</span>
    </div>
  </div>
  <div class="flex shrink-0 items-center p-2">
    <Button
      onclick={() => {
        if (macroConfigMenuState.macroNodeId === macroNodeId) {
          macroConfigMenuState.macroNodeId = null
        }
        if (prevNodeId === null) {
          void configMenuState.updateAction({ ...action, head: macroNode.next })
        } else {
          void keyboardData.macros.set({
            offset: prevNodeId,
            data: [{ ...macros[prevNodeId], next: macroNode.next }],
          })
        }
      }}
      size="icon"
      variant="outline"
    >
      <TrashIcon />
      <span class="sr-only">Delete</span>
    </Button>
  </div>
</div>
