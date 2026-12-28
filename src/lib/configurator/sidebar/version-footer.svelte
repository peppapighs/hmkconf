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
  import * as Sidebar from "#lib/components/ui/sidebar/index.js"
  import { keyboardContext } from "#lib/keyboard/index.js"
  import { displayVersion } from "#lib/utils.js"

  const { version } = keyboardContext.get()
</script>

<Sidebar.Menu>
  <Sidebar.MenuItem>
    <Sidebar.GroupLabel class="truncate text-sm">
      hmkconf {displayVersion(version)}
    </Sidebar.GroupLabel>
  </Sidebar.MenuItem>
</Sidebar.Menu>
