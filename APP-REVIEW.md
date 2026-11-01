# Digital Logic app review

Review date: 2026-11-01

Branch: `app-review/digital-logic`

## Student workflow

Digital Logic now presents a single working workflow for opening, editing,
simulating, saving, closing, and reopening a circuit through **My files**:

1. Open an existing `.logic.json` circuit from My files.
2. Toggle inputs in the running diagram and calculate a truth table.
3. Save the circuit and optional CSV to account files.
4. Close the window, including the unsaved-change guard.
5. Reopen the circuit from Files or a fresh account session.

Files is the only computer-upload entry point. Digital Logic itself has no file
input. The account test asserts that separation and checks that the app makes
no request to another origin.

## Changes made

- Save requires a `.logic.json` name so Files can route a saved circuit back to
  Digital Logic. Other JSON names are rejected without writing a file.
- The mock test host now implements the same desktop confirmation contract as
  the real shell.
- Account tests inspect the server-backed file mirror, exercise Files upload,
  and assert no local upload control or external request in Digital Logic.
- Test cleanup removes only each test's named fixtures.
- Test setup now uses the assigned preview/debug ports and includes the Files
  and Data Explorer support apps required by the account workflow.

No vendor sign-in, cloud project service, or remote asset dependency was added.
Existing DigitalJS's optional jQuery UI dialogs remain disabled by the reviewed,
hash-checked build patch. The JSON editor, truth tables, built-in gate examples,
adders, multiplexer, comparator, file version checks, and conflict notices
remain available.

## Verified environment

- Ubuntu 26.04 LTS, Linux 7.2.11-surface-1 x86_64
- Chromium 156.0.8078.47
- Python 3.14.4
- Git 2.53.0
- Node.js 22.23.4 and npm 10.9.9 from a checksum-verified local toolchain

The host did not have Node or npm preinstalled. A task-local Node 22.23.4
release was used for the build and tests; it is not part of the source commit.
The Data Explorer dependency tree also needs its documented `npm ci` before an
account-test bundle can be built.

## Tested

The local preview used `127.0.0.1:18312`; Chromium debugging used
`127.0.0.1:19262`; the account state was under the isolated
`active-system/.build/simplified-local-test-18312` directory.

All of the following passed:

- Mock-host workflow at desktop and 412x915 emulated-phone sizes.
- Registered-account workflow at desktop and emulated-phone sizes: save, sync,
  server-disk verification, Files-only upload, malformed-file recovery,
  close/reopen, fresh-session recovery, CSV sync, and Data Explorer reopen.
- Desktop dialog safety, pending-save close guard, metadata-only overwrite
  checks, delayed-storage save races, changed-file and conflict notices.
- Full adder, 2-bit ripple-carry adder, 2-bit comparator, width mismatch,
  multiple-driver rejection, and invalid-port recovery.
- Desktop and phone layouts had no document or app horizontal overflow, and
  visible controls had at least 40px desktop and 44px phone height.

Commands are documented in [README.md](README.md). Tests were run with
`CODI_TEST_URL=http://127.0.0.1:18312/`,
`CODI_BROWSER_URL=http://127.0.0.1:19262`, and
`CODI_TEST_CDP=http://127.0.0.1:19262` as applicable.

## Remaining limitations

- This is a DigitalJS JSON netlist viewer, not a drag-and-drop schematic editor.
- Only basic combinational devices in feed-forward circuits are supported.
  Sequential devices, subcircuits, feedback, timing, analog behavior, HDL, and
  physical-hardware validation remain out of scope.
- Truth tables are snapshots restricted to 1-6 one-bit buttons and 1-16 lamps.
- Physical-device touch input was not tested; the emulated phone interaction
  path passed.
- DigitalJS's advanced jQuery UI dialogs remain unavailable.

No deployment or shared desktop service was changed.

Integration note: this is the contributor's historical branch review. In the
integrated implementation, new save destinations require `.logic.json` so
Files can route them, while an existing opened `.json` may still be saved in
place; saving a copy with `.logic.json` enables direct reopening from Files.
The listed debugger port must be passed explicitly through the test's
`CODI_BROWSER_URL` or `CODI_TEST_CDP` environment variable where applicable.
