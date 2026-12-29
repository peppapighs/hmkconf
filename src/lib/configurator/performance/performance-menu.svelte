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
  import DistanceSlider from "#lib/components/distance-slider.svelte"
  import FixedScrollArea from "#lib/components/fixed-scroll-area.svelte"
  import Switch from "#lib/components/switch.svelte"
  import {
    DEFAULT_ACTUATION_POINT,
    DEFAULT_RT_SENSITIVITY,
    type HMK_Actuation,
  } from "#lib/libhmk/actuation.js"
  import { setToIntervals } from "#lib/utils.js"
  import { keyboardDataContext } from "../state/keyboard-data.svelte"
  import { performanceStateContext } from "./context.svelte"

  const { keys } = $derived(performanceStateContext.get())

  const keyboardData = keyboardDataContext.get()
  const { current: actuationMap } = $derived(keyboardData.actuationMap)

  const { disabled, currentActuation, rtEnabled, separatedRT } = $derived.by(
    () => {
      if (keys.size === 0 || !actuationMap) {
        return { disabled: true } as const
      }

      const [firstKey] = keys
      const currentActuation = actuationMap[firstKey]
      return {
        disabled: false,
        currentActuation,
        rtEnabled: currentActuation.rtDown > 0,
        separatedRT: currentActuation.rtUp > 0,
      } as const
    },
  )

  const updateActuation = (
    update: Partial<HMK_Actuation>,
    filter: (actuation: HMK_Actuation) => boolean = () => true,
  ) => {
    if (!actuationMap) return
    const filteredKeys = [...keys].filter((key) => filter(actuationMap[key]))
    for (const [offset, len] of setToIntervals(new Set(filteredKeys))) {
      void keyboardData.actuationMap.set({
        offset,
        data: actuationMap
          .slice(offset, offset + len)
          .map((actuation) => ({ ...actuation, ...update })),
      })
    }
  }
</script>

<div class="grid size-full grid-cols-[minmax(0,1fr)_24rem]">
  <FixedScrollArea class="flex flex-col gap-4 p-4">
    <DistanceSlider
      bind:committed={
        () => currentActuation?.actuationPoint ?? DEFAULT_ACTUATION_POINT,
        (v) => updateActuation({ actuationPoint: v })
      }
      description={rtEnabled
        ? "Set the specific distance at which Rapid Trigger activates and deactivates."
        : "Set the specific distance at which a key press and release is registered."}
      {disabled}
      title="Actuation Point"
    />
    <DistanceSlider
      bind:committed={
        () => currentActuation?.rtDown ?? DEFAULT_RT_SENSITIVITY,
        (v) => updateActuation({ rtDown: v }, ({ rtDown }) => rtDown > 0)
      }
      description={separatedRT
        ? "Set the minimum distance change required for Rapid Trigger to register a key press."
        : "Set the minimum distance change required for Rapid Trigger to register a key press or release."}
      disabled={disabled || !rtEnabled}
      title={separatedRT
        ? "Rapid Trigger Press Sensitivity"
        : "Rapid Trigger Sensitivity"}
    />
    {#if separatedRT}
      <DistanceSlider
        bind:committed={
          () => currentActuation?.rtUp ?? DEFAULT_RT_SENSITIVITY,
          (v) => updateActuation({ rtUp: v }, ({ rtUp }) => rtUp > 0)
        }
        description="Set the minimum distance change required for Rapid Trigger to register a key release."
        disabled={disabled || !rtEnabled}
        title="Rapid Trigger Release Sensitivity"
      />
    {/if}
  </FixedScrollArea>
  <FixedScrollArea class="flex flex-col gap-4 p-4">
    <Switch
      bind:checked={
        () => rtEnabled ?? false,
        (v) =>
          updateActuation(
            {
              rtDown: v ? DEFAULT_RT_SENSITIVITY : 0,
              rtUp: 0,
              continuous: false,
            },
            ({ rtDown }) => rtDown > 0 !== v,
          )
      }
      description="Rapid Trigger registers key presses and releases based on changes in key distance rather than absolute position. It activates and deactivates at the actuation point."
      {disabled}
      id="rapid-trigger"
      title="Enable Rapid Trigger"
    />

    <Switch
      bind:checked={
        () => separatedRT ?? false,
        (v) =>
          updateActuation(
            { rtUp: v ? DEFAULT_RT_SENSITIVITY : 0 },
            ({ rtDown, rtUp }) => rtDown > 0 && rtUp > 0 !== v,
          )
      }
      description="Configure sensitivity for key presses and releases independently."
      disabled={disabled || !rtEnabled}
      id="separate-rt"
      title="Separate Press/Release Sensitivity"
    />
    <Switch
      bind:checked={
        () => currentActuation?.continuous ?? false,
        (v) =>
          updateActuation(
            { continuous: v },
            ({ rtDown, continuous }) => rtDown > 0 && continuous !== v,
          )
      }
      description="Deactivates Rapid Trigger only when the key is fully released, instead of at the actuation point."
      disabled={disabled || !rtEnabled}
      id="continuous-rapid-trigger"
      title="Continuous Rapid Trigger"
    />
  </FixedScrollArea>
</div>
