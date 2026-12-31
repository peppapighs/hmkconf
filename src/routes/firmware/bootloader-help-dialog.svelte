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
  import { Button } from "#lib/components/ui/button/index.js"
  import * as Dialog from "#lib/components/ui/dialog/index.js"

  const { disabled = false }: { disabled?: boolean } = $props()

  const udevRules = `SUBSYSTEM=="usb", ATTR{idVendor}=="0483", ATTR{idProduct}=="df11", TAG+="uaccess"
SUBSYSTEM=="usb", ATTR{idVendor}=="2e3c", ATTR{idProduct}=="df11", TAG+="uaccess"`
</script>

<Dialog.Root>
  <Dialog.Trigger {disabled}>
    {#snippet child({ props })}
      <Button size="sm" variant="ghost" {...props}>
        Bootloader Not Found?
      </Button>
    {/snippet}
  </Dialog.Trigger>
  <Dialog.Content
    class="max-h-[calc(100%-2rem)] grid-rows-[auto_minmax(0,1fr)]"
  >
    <Dialog.Header>
      <Dialog.Title>Bootloader Not Found?</Dialog.Title>
      <Dialog.Description>
        Try the following, then select the bootloader again.
      </Dialog.Description>
    </Dialog.Header>
    <div class="flex flex-col gap-4 overflow-y-auto text-sm wrap-anywhere">
      <div>
        <h3 class="font-medium">BOOT Button</h3>
        <p class="text-muted-foreground">
          Unplug the keyboard, then hold the BOOT button while plugging it back
          in.
        </p>
      </div>
      <div>
        <h3 class="font-medium">Windows</h3>
        <p class="text-muted-foreground">
          Install the WinUSB driver with
          <a
            class="font-medium text-primary underline underline-offset-4"
            href="https://zadig.akeo.ie/"
            rel="noopener noreferrer"
            target="_blank"
          >
            Zadig
          </a>. Turn on List All Devices in its Options menu, then select the
          device with USB ID
          <code class="inline-block font-mono text-xs">2E3C DF11</code>
          or <code class="inline-block font-mono text-xs">0483 DF11</code>. Do
          not replace the driver of any other device.
        </p>
      </div>
      <div>
        <h3 class="font-medium">Linux</h3>
        <p class="text-muted-foreground">
          Create <code class="inline-block font-mono text-xs">
            /etc/udev/rules.d/70-libhmk-dfu.rules
          </code>
          with the following rules, then run
          <code class="inline-block font-mono text-xs">
            sudo udevadm control --reload-rules
          </code> and reconnect the keyboard.
        </p>
        <pre
          class="mt-2 overflow-x-auto rounded bg-muted p-2 font-mono text-xs">{udevRules}</pre>
      </div>
    </div>
  </Dialog.Content>
</Dialog.Root>
