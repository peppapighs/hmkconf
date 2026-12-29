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
  import PlusIcon from "@lucide/svelte/icons/plus"
  import FixedScrollArea from "#lib/components/fixed-scroll-area.svelte"
  import { Button } from "#lib/components/ui/button/index.js"
  import * as Empty from "#lib/components/ui/empty/index.js"
  import * as Tabs from "#lib/components/ui/tabs/index.js"
  import { advancedKeysStateContext } from "#lib/configurator/advanced-keys/context.svelte.js"
  import {
    findEmptyMacroNode,
    getMacroSequence,
  } from "#lib/configurator/advanced-keys/metadata.js"
  import { historyContext } from "#lib/configurator/state/history.svelte.js"
  import { keyboardDataContext } from "#lib/configurator/state/keyboard-data.svelte.js"
  import type { HMK_AKMacro } from "#lib/libhmk/advanced-keys.js"
  import { Keycode } from "#lib/libhmk/keycodes.js"
  import { HMK_MACRO_NODE_NONE, HMK_MacroAction } from "#lib/libhmk/macro.js"
  import { numberNullable, stringNullable } from "#lib/utils.js"
  import { ToggleGroup } from "bits-ui"
  import BindingsPanel from "../bindings-panel.svelte"
  import { configMenuStateContext } from "../context.svelte"
  import KeyTesterTab from "../key-tester-tab.svelte"
  import TickRateSlider from "../tick-rate-slider.svelte"
  import MacroBindingsTab from "./macro-bindings-tab.svelte"
  import MacroNode from "./macro-node.svelte"

  const advancedKeysState = advancedKeysStateContext.get()
  const configMenuState = configMenuStateContext.get()
  const action = $derived(configMenuState.advancedKey.action as HMK_AKMacro)
  const { advancedKeys, macros } = $derived(configMenuState)
  const keyboardData = keyboardDataContext.get()
  const history = historyContext.get()

  const macroSequence = $derived(getMacroSequence(macros, action.head))
  const emptyMacroNode = $derived(findEmptyMacroNode(macros, advancedKeys))

  const binding = $derived(
    advancedKeysState.binding !== null &&
      macroSequence.includes(advancedKeysState.binding)
      ? advancedKeysState.binding
      : null,
  )

  let isAdding = $state(false)

  const addMacroNode = async () => {
    if (emptyMacroNode === null || isAdding) return
    isAdding = true

    const head = emptyMacroNode
    const newAction = { ...action, head }
    const tail = macroSequence.at(-1)
    const tailNode = tail === undefined ? undefined : macros[tail]

    await history.group(async (step) => {
      const isSuccessful = await keyboardData.macros.set(
        {
          offset: head,
          data: [
            {
              keycode: Keycode.KC_NO,
              action: HMK_MacroAction.TAP,
              delay: 0,
              next: HMK_MACRO_NODE_NONE,
            },
          ],
        },
        step,
      )
      if (!isSuccessful) return
      if (tail === undefined || !tailNode) {
        await configMenuState.updateAction(newAction, step)
      } else {
        await keyboardData.macros.set(
          { offset: tail, data: [{ ...tailNode, next: head }] },
          step,
        )
      }
    })

    isAdding = false
  }
</script>

<BindingsPanel>
  <div class="grid text-sm">
    <span class="font-medium">Configure Macro Actions</span>
    <span class="text-muted-foreground">
      Create a sequence of actions to be triggered when the key is pressed.
      Select a binding, then press or choose a keycode. Right-click a binding to
      clear it.
    </span>
  </div>
  <div class="flex flex-col gap-4">
    <div class="flex justify-end">
      <Button
        disabled={emptyMacroNode === null || isAdding}
        onclick={addMacroNode}
        size="sm"
        variant="outline"
      >
        <PlusIcon /> Add
      </Button>
    </div>
    {#if macroSequence.length === 0}
      <Empty.Root class="border border-dashed">
        <Empty.Header>
          <Empty.Description>No macro actions...</Empty.Description>
        </Empty.Header>
      </Empty.Root>
    {:else}
      <ToggleGroup.Root
        bind:value={
          () => stringNullable(binding),
          (v) => (advancedKeysState.binding = numberNullable(v))
        }
        class="grid grid-flow-row auto-rows-[1fr] gap-2"
        type="single"
      >
        {#each macroSequence as macroNodeId, i (macroNodeId)}
          <MacroNode
            {macroNodeId}
            prevNodeId={i === 0 ? null : macroSequence[i - 1]}
          />
        {/each}
      </ToggleGroup.Root>
    {/if}
  </div>
</BindingsPanel>
<FixedScrollArea class="flex flex-col gap-4 p-4 pt-0">
  <Tabs.Root value="bindings">
    <Tabs.List>
      <Tabs.Trigger value="bindings">Bindings</Tabs.Trigger>
      <Tabs.Trigger value="advanced">Advanced</Tabs.Trigger>
      <Tabs.Trigger value="key-tester">Key Tester</Tabs.Trigger>
    </Tabs.List>
    <div class="p-2">
      <Tabs.Content value="bindings">
        {#snippet child({ props })}
          <MacroBindingsTab {binding} {...props} />
        {/snippet}
      </Tabs.Content>
      <Tabs.Content value="advanced">
        {#snippet child({ props })}
          <TickRateSlider {...props} />
        {/snippet}
      </Tabs.Content>
      <Tabs.Content value="key-tester">
        {#snippet child({ props })}
          <KeyTesterTab {...props} />
        {/snippet}
      </Tabs.Content>
    </div>
  </Tabs.Root>
</FixedScrollArea>
