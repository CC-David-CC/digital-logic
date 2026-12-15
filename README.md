# Digital Logic

## Try a circuit in WebOS

Open **Electronics → Digital Logic Simulator (DigitalJS)**. Turn on A and B.
The AND output lights up. Load XOR and try again. With XOR, exactly one input
must be on for the lamp to light. Expand **Truth table** to compare all four
combinations and save them as CSV.

**Guests** can save a circuit and CSV temporarily. Download both from Files
before closing or reloading the tab. **Signed-in users** can open the saved
`.logic.json` document from Files or from the simulator.

### Browser compatibility

| Chromium renderer and layout | Hosted guest checks |
| --- | --- |
| NVIDIA RTX PRO 6000, 1366 px desktop | AND and XOR, truth-table CSV, circuit reopen, and resize, tile, maximize and restore. First circuit task took 2.28 s. |
| SwiftShader software, 390 px emulated phone | AND and XOR, truth-table CSV, circuit reopen and full-width layout. The output lamp and label fit. First circuit task took 2.55 s. |

Verified on [ksu.codes](https://ksu.codes) with viewer `30ba80bff412e2534ba27bbacbb2f3a7ff87028889efce2f2e8c832b20286640` and application bundle `37544e19f896ae0157ef00ffc31f67f69e084bc7164b711524085ca13d9fb773`.

Both guest cases verified the downloaded circuit bytes, recovered from invalid
or missing circuits and confirmed that temporary files stayed in the original
session. The guidance keeps the running gate visible while a different example
is selected. Choose **Load example** to change the diagram. Reopening the saved
XOR circuit restored its instructions, and a custom circuit showed its own
status without selecting a built-in example.

Signed-in desktop cases on both renderers compared the truth-table command with
the controls and CSV, then reopened the exact circuit with its XOR guidance
through the picker and Files after a fresh sign-in.

Physical touch remains untested for this release.

## Working with circuits

A browser-local DigitalJS circuit simulator. Choose AND, OR, XOR, NAND, NOR,
XNOR, NOT, Half-adder, Full adder, 2-to-1 multiplexer, 4-to-1 multiplexer, enabled 2-to-4 decoder, 2-bit ripple-carry adder, or 2-bit comparator and select **Load example** to start an interactive circuit. The 4-to-1 multiplexer uses S1 S0 to select D0–D3. The half-adder adds two bits; the full adder adds A, B, and Carry in, showing the sum bit and Carry out; the multiplexer uses Select to choose A (0) or B (1).
Toggle the inputs in the diagram and observe the output lamp. Loading an
example starts a new unsaved circuit; it does not overwrite the previous
file. Open or save DigitalJS JSON through My files. Edit that JSON and run it
to inspect other small digital circuits. **Save As** suggests a circuit name.
Typing a bare name adds `.logic.json` so Files opens the project in Digital
Logic. To import from your computer, upload in Files
first. Expand **Circuit JSON (advanced)** to edit the circuit definition; the
example, simulation, and truth table remain available without editing JSON.
Invalid input leaves the existing editor and simulation intact, and
unsaved edits prompt on close. Saving currently requires valid, supported JSON.
If a circuit is missing or invalid when a window is restored, the default circuit
stays available and the broken file is no longer treated as its saved source.
A conflict or temporary storage error keeps the saved reference for recovery.
Use **Retry saved circuit** after storage is available again. If the default
save path matches the unresolved source, the app suggests a separate recovery
filename. Retrying asks before replacing an edited draft.
The original file is not changed; save a new circuit to a different path.
This is a netlist viewer and simulator, not yet a drag-and-drop schematic
editor, HDL compiler, analog solver, or MCU simulator. Only buttons, lamps, and basic gates in feed-forward circuits are supported;
feedback, sequential devices and subcircuits are not yet supported. Large or malformed circuits can be slow, so this first version
limits input size and device count. Save stores the circuit definition, not the
transient simulator state.

When the JSON draft differs from the running diagram, a persistent warning
beside the diagram says to select Run. The warning remains while calculating a
truth table or if Run fails; a successful Run updates the diagram and clears
it. Stopping the simulation removes the old diagram.

Open **Truth table** and select **Calculate truth table** to enumerate a
combinational circuit from the current JSON draft. This uses a separate
DigitalJS simulation and does not change the diagram's switches; select **Run**
to update the diagram itself. The table supports one-bit gates, 1–6 buttons,
and 1–16 lamps. `X` means an undefined signal, such as an unconnected input.
Changing the draft clears the old table. Select **Save truth table CSV** to put the calculated result in My files; choose another folder or filename if needed. CSV column names that could be interpreted as spreadsheet formulas are prefixed with an apostrophe. The table is a snapshot, not the circuit project; calculate again after edits. It is a logic model, not timing,
electrical, or hardware validation.

If two inputs or outputs have the same label, their controls, output readout,
truth-table headers, and exported CSV headers add the device ID to distinguish
them. Circuit labels in the diagram and saved JSON stay as authored. For example,
buttons labeled `A` with IDs `a` and `b` appear in the table as `A [a]` and
`A [b]`. This makes it possible to tell which signal a column represents.

DigitalJS 0.14.2 is BSD-2-Clause, jQuery 3.7.1 is MIT; see dependency notices
and package lock for transitive licenses. Build dependencies are installed with
`npm ci --prefix apps/system/digital-logic --ignore-scripts`. A hash-checked build patch omits DigitalJS’s jQuery UI dialog imports;
advanced dialogs are unavailable. Each window
owns and shuts down its own simulator and diagram when closed. The
[WebOS device checks](docs/webos-qa/PHONE.md) cover the current release.

For the isolated browser test, from the SIMPLIFIED directory:

```sh
python3 -m venv .venv
.venv/bin/pip install -r active-system/requirements.lock
npm ci --prefix active-system/tools/app-builder --ignore-scripts
npm ci --prefix tests --ignore-scripts
npm ci --prefix apps/system/digital-logic --ignore-scripts
python3 active-system/scripts/build-public-apps.py --output .build/digital-logic-test --apps digital-logic
python3 tests/prepare-digital-logic-harness.py
python3 -m http.server 18160 --bind 127.0.0.1 --directory .build/digital-logic-test
```

With a disposable Chromium debugging on port 19255, run these from a second
shell:

```sh
node tests/digital-logic-browser.test.mjs
CODI_PHONE=1 node tests/digital-logic-browser.test.mjs
```

The test covers CSV escaping, cancelled overwrite and changes during save. It compares generated and interactive results for all seven gate examples, the half-adder and multiplexer, undefined signals, cancellation, declining example
replacement, rejected feedback, save and reopen with a mock desktop file
service, and close/reopen.

For the separate registered-account integration test, start an isolated
desktop preview using the same app bundle:

```sh
.venv/bin/python -B active-system/scripts/run-simplified-local.py --port 18161 --isolated --apps-bundle .build/digital-logic-test
```

In another shell with Chromium debugging on port 19255:

```sh
node tests/digital-logic-desktop.test.mjs
CODI_PHONE=1 node tests/digital-logic-desktop.test.mjs
```

It registers an isolated account, launches from the Electronics menu, saves,
verifies server disk content after sync, closes the app, and reopens the file.
`CODI_TEST_URL`, `CODI_BROWSER_URL`, and `CODI_TEST_ACCOUNT_DIR` override the
default local addresses and isolated account-data path. Never point this
test at production; it creates accounts and inspects local server files.

Local desktop and emulated-phone account tests and a live emulated-phone account test also save and reopen the half-adder, save its truth table CSV, sync it and open it in Data Explorer. Earlier local and live account tests at desktop and emulated phone sizes cover upload, sync, direct opening from Files, malformed-file recovery, close warning and fresh-session recovery. A separate local simulator test checks the AND truth table and disposal. Physical touch and general circuit correctness beyond these tests are not established.

Saved-circuit change notices and overwrite checks use account file metadata when available, so they do not need to reread the circuit just to check its version. Opening a circuit still reads its contents; newer or conflicting files must be resolved or saved separately.

Circuit saves capture the JSON draft and destination when Save is selected. If either changes while storage is responding, the original snapshot is saved to the original destination and later edits remain unsaved.

Discard and replacement confirmations use desktop dialogs. If the circuit or
selected example changes while a discard confirmation is open, the operation
stops and leaves the newer work intact. Replacement checks also protect files
that changed while confirmation was pending.

The app asks before closing while saving a circuit or truth-table
CSV, even when the circuit was clean when the save began. A cancelled or failed
save restores the earlier unsaved state unless the circuit changed meanwhile.
A file write already sent to storage may still complete after closing.

The **2-bit ripple-carry adder** connects a low-bit adder to a high-bit adder. Enter each two-bit number with A1/A0 and B1/B0; read the result as Carry out, Sum1, Sum0. Calculate its truth table to check all 16 combinations, or save the circuit and CSV to My files. Local desktop, emulated-phone and 4K and live emulated-phone account tests checked all truth-table rows and interactive input combinations, sync and reopening. This idealized logic model does not validate timing or a physical circuit.

The **2-bit comparator** compares unsigned A1 A0 and B1 B0. Toggle the four inputs and read the A > B, A = B and A < B lamps. Calculate and save its truth table or save the editable circuit project in My files. Local desktop, emulated-phone and 4K and live emulated-phone account tests checked all 16 combinations in the diagram and table, CSV sync and fresh-session reopening. It is idealized logic without propagation-delay or physical-hardware validation.

Separate notices report when synchronization detects a changed, missing or conflicting circuit or saved truth-table CSV; ordinary simulation status does not dismiss them. The current editor and calculated table stay open. Save a circuit copy or resolve conflicting files in Files. Loading a new unsaved example clears the prior circuit association for desktop restoration. Local desktop, emulated-phone and 4K and live emulated-phone two-session tests cover both notices, a real CSV conflict and fresh-session circuit reopen; immediate conflict results were injected separately. Physical touch remains unverified.

Connections between devices with different bit widths are rejected with an
explanation before the simulator is replaced. The existing running diagram
remains usable while the JSON draft is corrected. Equal-width multi-bit devices
can still be simulated; truth tables remain limited to one-bit devices.

Each input accepts one connection. Multiple outputs connected to the same
input are rejected before simulation or truth-table calculation; output
fan-out to multiple inputs remains supported. This is a logic model, not an
electrical bus or contention simulator.

Connections must run from a device's existing output port to another device's
existing input port. Missing, reversed, or out-of-range port names are rejected
before replacing the diagram or calculating a truth table.

New circuit saves use `.logic.json` so Files opens them in Digital Logic. An
existing opened `.json` circuit may still be saved in place; save a copy with
`.logic.json` if you want Files to recognize it automatically.

Local account-backed recovery tests check the actual AND truth table before
saving, syncing and reopening a recovered circuit. A separate injected-failure
test verifies that conflict and temporary storage errors retain their desktop
references. Phone tests use viewport/touch emulation; electrical behavior and
physical-device interaction remain outside this simulator.

Custom device `propagation` delays must be whole numbers from 0 to 1024
simulation ticks. Invalid delays are rejected while retaining the current
simulation; the table represents logical outputs, not real circuit timing.

Circuit and truth-table folder selection is serialized with file operations.
If the filename or circuit changes while a folder chooser is open, the old
selection is discarded and the user can choose again. A recalculated truth
table also invalidates its pending folder selection. Local registered-account
desktop and emulated-phone tests cover stale selections, save, server sync,
and reopening the circuit and CSV; physical touch remains unverified.

The JSON editor starts collapsed under **Circuit JSON (advanced)**, leaving
examples, switches, and truth tables immediately available. Expanding it
retains the full editable definition; select **Run** after editing. Local
registered-account desktop and emulated-phone tests checked the disclosure,
editing, running and syncing the circuit, plus all 16 two-bit-adder diagram
and truth-table combinations with CSV and project reopening. Physical touch
and electrical timing remain unverified.

Truth-table CSV defaults to the same My files folder as the last successfully
saved or opened circuit; before a circuit is saved it defaults to the account
root. A destination the user has changed stays in place when a different
circuit is saved or opened in the same window. Local registered-account desktop
and emulated-phone tests calculate the AND table, save and sync both files,
retain an explicit CSV path, and reopen the circuit from a fresh session.
Physical touch remains unverified.

The circuit’s one-bit inputs also appear as labeled on/off controls above the
simulation. They can be operated by keyboard or touch and stay in sync when a
switch in the diagram is clicked. One-bit output values appear as text as well
as lamps; `X` means undefined. Multi-bit inputs also have labeled binary-entry controls: enter up to the shown bit width using 0 and 1, then select Set; shorter values are padded with leading zeroes. Multi-bit outputs are shown as binary text. The input controls follow diagram changes when they are not being edited.
Local registered-account desktop and emulated-phone tests exercised keyboard
input, diagram input, the real AND output, server sync and fresh-session reopen;
the two-bit comparator’s complete interactive and truth-table regression also
passed locally. Physical touch and assistive technology remain unverified.

Local registered-account desktop and emulated-phone tests ran a 4-bit input through a buffer and checked binary output, invalid input preservation, server sync and fresh-session reopen. The ordinary one-bit keyboard and diagram regression also passed on desktop. Physical touch, other multi-bit circuits and physical hardware remain unverified.

The **2-to-4 decoder** demonstrates address selection with an active-high
enable. When Enable is off, Y0–Y3 are all off. When it is on, the two-bit
address A1 A0 selects one output: 00 → Y0, 01 → Y1, 10 → Y2, 11 → Y3.
Use the switches and truth table to inspect all eight combinations; save the
editable circuit and CSV to My files. Local registered-account desktop and
emulated-phone tests checked every truth-table row, interactive enabled
selection, server sync and fresh-session circuit reopen. It models ideal
combinational logic, not electrical levels, propagation timing, or hardware.

## Browser commands

An open Digital Logic window exposes the `truth-table` command through the
browser desktop command registry. It calculates the current JSON draft using
Digital Logic's simulator and returns column names and rows. It rejects invalid
circuits and changes made during calculation; if a file operation is in progress,
wait for it to finish and try again. The result indicates whether the displayed
diagram matches the draft. This is a digital simulation, not verification on
physical hardware. The command is available only in the signed-in desktop page;
it is not a remote agent connection.
