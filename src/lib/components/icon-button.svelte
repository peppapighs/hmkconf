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
  import { mergeProps } from "bits-ui"
  import { Button, type ButtonProps } from "./ui/button"
  import * as Tooltip from "./ui/tooltip"

  let {
    ref = $bindable(null),
    children,
    disabled,
    label,
    shortcut,
    size = "icon",
    variant = "outline",
    ...props
  }: ButtonProps & { label: string; shortcut?: string } = $props()

  const expanded = $derived(String(props["aria-expanded"]) === "true")
  let open = $state(false)
</script>

<Tooltip.Root
  bind:open={() => open && !expanded, (v) => (open = v && !expanded)}
  ignoreNonKeyboardFocus
>
  <Tooltip.Trigger id={props.id ?? undefined} disabled={disabled ?? false}>
    {#snippet child({ props: triggerProps })}
      <Button bind:ref {size} {variant} {...mergeProps(triggerProps, props)}>
        {@render children?.()}
        <span class="sr-only">{label}</span>
      </Button>
    {/snippet}
  </Tooltip.Trigger>
  <Tooltip.Content>
    {label}{shortcut === undefined ? "" : ` (${shortcut})`}
  </Tooltip.Content>
</Tooltip.Root>
