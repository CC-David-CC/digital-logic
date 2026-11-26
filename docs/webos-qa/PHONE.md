# Digital Logic on WebOS

November 26, 2026. Tested with Chrome 158.0.8127.92 on the physical Galaxy S10+ at 411 CSS pixels and with Chromium 158.0.8127.36 at 820 and 1300 CSS pixels. The loopback release replay used disposable signed-in sessions. The hosted replay used guest temporary My files.

## Run, save and reopen a half-adder

1. From **Electronics**, open **Digital Logic Simulator (DigitalJS)**. Select **Half-adder** and choose **Load example**.
2. Switch A and B through all four pairs. Exactly one input on produces Sum 1 and Carry 0. Both on produces Sum 0 and Carry 1.
3. Open **Truth table** and calculate the table. Save it through **Save truth table CSV**. A bare filename receives `.csv`. The saved bytes match all four displayed rows with the A, B, Sum and Carry headers.
4. Choose **Save As**. It suggests `/Half-adder.logic.json`. Enter a bare name to save an editable `.logic.json` project. Cancel leaves the original save path in place.
5. Close the app and open the project from **My files** in a fresh session. Under **Circuit JSON (advanced)**, edit the Sum lamp label and choose **Run**. **Save to My files** stores the revised circuit at the same path.
6. Try malformed JSON and choose **Run** or **Save to My files**. The last valid simulation and saved file remain available. Restore the JSON and use **Stop** then **Run** to start the diagram again.

The draw area uses the simulator's light schematic palette. The dark truth table has 13.32:1 text contrast. The compact disclosures and input switches have 44 CSS-pixel targets. Status stays visible while the app scrolls. The phone launcher returns after minimizing.

![Galaxy S10+ showing the half-adder diagram and its complete truth table](phone-truth-table.png)

![Galaxy S10+ showing the reopened half-adder and a verified edit saved to My files](phone-reopen.png)

## Workflow coverage

| Workflow | Physical S10+ | Desktop Chromium |
| --- | --- | --- |
| Run the half-adder and toggle all input pairs | Passed | Passed |
| Save, reopen and revise the editable circuit through My files | Passed | Passed |
| Export a measured truth table to CSV | Passed | Passed |
| Cancel Save As and save a separate project | Bare name and cancel passed | Passed, including a second copy with the explicit suffix |
| Reject malformed JSON and preserve work | Passed | Passed |
| Stop and restart the simulator | Passed | Passed |
| Verify all seven basic gate examples | Pending | Passed |
| Verify all eight full-adder rows | Pending | Passed |
| Verify both multiplexers, decoder, ripple-carry adder and comparator | Pending | Passed |
| Run a two-bit input and reject invalid binary digits | Pending | Passed |
| Open a legacy JSON file and save it in place | Pending | Pending |
| Resolve concurrent account file revisions | Pending | Pending |

Six of twelve phone workflows passed. Ten of twelve desktop workflows passed. The twelve shared WebOS Files association tests also passed. The app simulates combinational logic in the browser. The test does not measure electrical hardware.

## Build and release

The app uses `index.mjs` and `style.css` with the versions in `package-lock.json`. Install the dependencies with `npm ci --ignore-scripts`. Apply the two hash-checked DigitalJS patches in `app.json` before bundling. The verified esbuild 0.28.2 build uses ESM, ES2022, UTF-8 and external legal comments. The retained app licenses ship with the module.

Runtime source `89b5f22e5f39f753d80493fb3c0dfcbe78f7c691` and viewer `651878ead1378ac2357ce062f982978ef1ac09474f7424096e55b64e0d578a73`. All 18 changed paths passed the HTTPS comparison. The phone screenshots above come from the hosted guest replay.
