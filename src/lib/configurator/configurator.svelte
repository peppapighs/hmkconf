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
  import { keyboardContext, type Keyboard } from "#lib/keyboard/index.js"
  import { Tabs } from "bits-ui"
  import ConfiguratorLayout from "./layout.svelte"
  import { setConfiguratorStateContext } from "./state"
  import {
    globalStateContext,
    type ConfiguratorTabs,
  } from "./state/global.svelte"

  const { keyboard }: { keyboard: Keyboard } = $props()

  const tabs = [
    { value: "profiles", module: import("./profiles/profiles-tab.svelte") },
    { value: "remap", module: import("./remap/remap-tab.svelte") },
    {
      value: "performance",
      module: import("./performance/performance-tab.svelte"),
    },
    {
      value: "advanced-keys",
      module: import("./advanced-keys/advanced-keys-tab.svelte"),
    },
    { value: "gamepad", module: import("./gamepad/gamepad-tab.svelte") },
    {
      value: "calibration",
      module: import("./calibration/calibration-tab.svelte"),
    },
    { value: "settings", module: import("./settings/settings-tab.svelte") },
  ] satisfies { value: ConfiguratorTabs; module: Promise<unknown> }[]

  // svelte-ignore state_referenced_locally
  keyboardContext.set(keyboard)
  setConfiguratorStateContext()

  const { visitedTabs } = globalStateContext.get()
</script>

<ConfiguratorLayout>
  {#each tabs as { value, module } (value)}
    {#if visitedTabs.has(value)}
      {#await module then { default: Tab }}
        <Tabs.Content {value}>
          {#snippet child({ props })}
            <Tab {...props} />
          {/snippet}
        </Tabs.Content>
      {/await}
    {/if}
  {/each}
</ConfiguratorLayout>
