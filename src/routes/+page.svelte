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
  import CableIcon from "@lucide/svelte/icons/cable"
  import ShapesIcon from "@lucide/svelte/icons/shapes"
  import screenshotDark from "#lib/assets/screenshot-dark.png"
  import screenshot from "#lib/assets/screenshot.png"
  import Footer from "#lib/components/footer.svelte"
  import { Button } from "#lib/components/ui/button/index.js"
  import { KeyboardInUseError } from "#lib/keyboard/errors.js"
  import { getHidDevices, requestHidDevice } from "#lib/keyboard/hid-device.js"
  import type { Keyboard } from "#lib/keyboard/index.js"
  import { HMK_FIRMWARE_MAX_VERSION } from "#lib/libhmk/index.js"
  import { errorMessage } from "#lib/utils.js"
  import { onDestroy, type Component } from "svelte"
  import { toast } from "svelte-sonner"
  import KeyboardInUseDialog from "./keyboard-in-use-dialog.svelte"
  import SelectKeyboardDialog from "./select-keyboard-dialog.svelte"

  let Configurator: Component<{ keyboard: Keyboard }> | null = $state.raw(null)
  let keyboard: Keyboard | null = $state(null)
  let isConnecting = $state(false)
  let isDestroyed = false

  let hidDevices: HIDDevice[] = $state.raw([])
  let isSelectOpen = $state(false)

  let hidDeviceInUse: HIDDevice | null = $state.raw(null)
  let isInUseOpen = $state(false)

  const handleDisconnect = (
    { metadata: { name } }: Keyboard,
    isStolen: boolean,
  ) => {
    if (isDestroyed) return
    if (isStolen) toast.info(`${name} is now used in another tab.`)
    else toast.success(`${name} disconnected.`)
    keyboard = null
  }

  const handleError = (err: unknown, hidDevice: HIDDevice | null) => {
    if (isDestroyed) return
    if (err instanceof KeyboardInUseError) {
      hidDeviceInUse = hidDevice
      isInUseOpen = true
      return
    }
    toast.error(
      errorMessage(err),
      hidDevice
        ? {
            action: {
              label: "Select Another",
              onClick: () => handleConnect(requestHidDevice),
            },
          }
        : undefined,
    )
  }

  const selectHidDevice = async () => {
    hidDevices = await getHidDevices()
    if (hidDevices.length > 1) {
      isSelectOpen = true
      return null
    }
    return hidDevices[0] ?? requestHidDevice()
  }

  const loadConfigurator = async () => {
    try {
      const [configurator, { connect }] = await Promise.all([
        import("#lib/configurator/configurator.svelte"),
        import("#lib/keyboard/connect.js"),
      ])
      Configurator = configurator.default
      return connect
    } catch (err) {
      console.error(err)
      if (!isDestroyed) {
        toast.error(
          "hmkconf could not be loaded. Reload the page and try again.",
        )
      }
      return null
    }
  }

  const handleConnect = async (
    getHidDevice: () => HIDDevice | null | Promise<HIDDevice | null>,
    steal = false,
  ) => {
    if (keyboard || isConnecting || isDestroyed) return

    isConnecting = true
    let hidDevice: HIDDevice | null = null
    try {
      hidDevice = await getHidDevice()
      if (!hidDevice || isDestroyed) return
      const connect = await loadConfigurator()
      if (!connect || isDestroyed) return

      const connectedKeyboard = await connect(hidDevice, {
        steal,
        onDisconnect: handleDisconnect,
      })
      if (isDestroyed) {
        await connectedKeyboard.disconnect()
        return
      }

      keyboard = connectedKeyboard
      if (keyboard.version > HMK_FIRMWARE_MAX_VERSION) {
        toast.warning(
          `Connected to ${keyboard.metadata.name}. Its firmware is newer than this version of hmkconf, which may not support all of its settings.`,
        )
        return
      }
      let message = `Successfully connected to ${keyboard.metadata.name}.`
      if (keyboard.version < HMK_FIRMWARE_MAX_VERSION) {
        message += " Newer version of the firmware is available."
      }
      toast.success(message)
    } catch (err) {
      handleError(err, hidDevice)
    } finally {
      isConnecting = false
    }
  }

  onDestroy(() => {
    isDestroyed = true
    void keyboard?.disconnect()
  })
</script>

{#if keyboard && Configurator}
  <Configurator {keyboard} />
{:else}
  <main class="py-24">
    <div class="mx-auto max-w-7xl px-6">
      <div class="mx-auto max-w-2xl text-center">
        <h1 class="text-5xl font-semibold tracking-tight">hmkconf</h1>
        <p class="mt-4 text-lg font-medium text-wrap text-muted-foreground">
          A web-based configurator for libhmk keyboards. Customize keyboard
          bindings, adjust actuation points, enable Rapid Trigger, and more.
        </p>
        <div class="mt-6 flex items-center justify-center gap-4">
          <Button
            disabled={isConnecting}
            onclick={() => handleConnect(selectHidDevice)}
            size="lg"
          >
            <CableIcon /> Connect Keyboard
          </Button>
          <Button href="/demo" size="lg" variant="outline">
            <ShapesIcon /> Try Demo
          </Button>
        </div>
        <p class="mt-4 text-sm text-muted-foreground">
          Need to install or update firmware?
          <a
            class="font-medium text-primary underline underline-offset-4"
            href="/firmware"
          >
            Flash Firmware
          </a>
        </p>
      </div>
      <div class="mt-16 grid place-items-center">
        <div class="overflow-hidden rounded-xl border shadow-md">
          <img
            class="dark:hidden"
            alt="Screenshot"
            src={screenshot}
            width="1024"
            height="768"
          />
          <img
            class="not-dark:hidden"
            alt="Screenshot"
            src={screenshotDark}
            width="1024"
            height="768"
          />
        </div>
      </div>
    </div>
  </main>
  <Footer />
  <SelectKeyboardDialog
    bind:open={isSelectOpen}
    {hidDevices}
    onSelect={(hidDevice) => handleConnect(() => hidDevice)}
    onSelectAnother={() => handleConnect(requestHidDevice)}
  />
  <KeyboardInUseDialog
    bind:open={isInUseOpen}
    hidDevice={hidDeviceInUse}
    onUseHere={() => handleConnect(() => hidDeviceInUse, true)}
    onSelectAnother={() => handleConnect(requestHidDevice)}
  />
{/if}
