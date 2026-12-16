/**
 * Kit 6: the holiday greeting template (decorations drawn with table cells and text, no pictures)
 * plus a centred bullet list, in light and dark mode.
 *
 *   pnpm tsx scripts/outlook-test-kit-6.ts   ->  ./outlook-test-kit-6/  and  ./outlook-test-kit-6.zip
 *
 * A kit that has gone to a helper is never rebuilt: a new test is a new numbered kit and a new script.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { EXAMPLES } from "../src/lib/email/examples";
import { applyOperations } from "../src/lib/email/operations";
import { oftExporter } from "../src/lib/export/exporters";
import { prepareExportInput } from "../src/lib/export/pipeline";

const KIT = 6;
const out = path.resolve(`outlook-test-kit-${KIT}`);
const FILE = `Kit ${KIT} - Holiday greeting`;

const README = `OUTLOOK TEST, KIT ${KIT} - about 5 minutes
=====================================

Thank you for helping again. This kit checks a holiday email whose
decorations (a Christmas tree, red and white stripes, snowflakes) are
drawn without any pictures. One file, two screenshots.

You need a Windows computer with Outlook. Nothing here can harm your
computer or your mailbox. The test email is only ever sent to yourself.

To take a screenshot: hold the Windows key and Shift, press S,
drag a box around the area, then paste it into your reply (Ctrl+V).


STEPS
-----
1. Save this folder somewhere easy, like your Desktop.
   If it arrived as a .zip file, right-click it and choose
   "Extract All" first.

2. Double-click the file called "${FILE}".
   A new email should open, ready to send.

3. In the "To" box, type your own email address. Click Send.

4. Wait for it to arrive in your inbox, and open it.

5. Look for a small sun or moon button at the top right of the
   email. Click it until the email shows on a WHITE background.
   (No such button and the email is already white? Carry on.)

6. Screenshot the whole email, from the red and white stripe at
   the top down to the small grey "Kit ${KIT}" at the very bottom.
   If it does not fit, take two screenshots.      -> Screenshot 1

7. Now make it dark. Click the sun or moon button so the email
   shows on a DARK background.
   If there is no such button: File > Office Account >
   Office Theme > choose "Black", then open the email again.

8. Screenshot the whole email again, the same way. -> Screenshot 2


SEND US
-------
Reply with the screenshots and these answers:

 a) Does the tree look like one solid tree, or are there white
    lines or gaps between its rows?
 b) Is there a yellow star on top and yellow dots on the tree?
 c) Are the red and white stripes one neat strip across the
    full width of the email, top and bottom?
 d) Do you see snowflake shapes, or empty boxes / question marks?
 e) Under "Bullet test": do the three bullet points line up with
    each other on their left side, sitting near the middle of
    the email?
 f) On the DARK background: is anything hard to see, the wrong
    colour, or broken?
 g) Anything else that looked squashed or out of place?

If you changed the theme in step 7, you can set it back the same
way: File > Office Account > Office Theme.

That's everything. Thank you!
`;

async function main() {
  if (existsSync(out)) throw new Error(`Kit ${KIT} already exists at ${out}. A new test needs a new kit number and its own script.`);
  const base = EXAMPLES.find((e) => e.id === "holiday-greeting")!.build();
  const text = (content: Record<string, unknown>, settings: Record<string, unknown>) => ({ op: "add_module" as const, moduleType: "text", index: null, ref: null, content, settings });
  const applied = applyOperations({ ...base, title: FILE, subject: `Kit ${KIT} holiday greeting` }, [
    text({ headline: "Bullet test", body: "These three points should line up on their left side, near the middle:\n\n- First point\n- A second point that is quite a bit longer\n- Third" }, { align: "center", headlineSize: 22 }),
    text({ headline: "", body: `Kit ${KIT}` }, { align: "center", bodySize: 12 }),
  ]);
  if (!applied.ok) throw new Error(applied.errors.map((e) => e.message).join("; "));

  const input = await prepareExportInput(applied.doc, async () => null);
  const [oft] = await oftExporter.export(input);
  const files: Record<string, Uint8Array | string> = { [`${FILE}.oft`]: oft.data, "READ ME FIRST.txt": README.replace(/\n/g, "\r\n") };
  mkdirSync(out, { recursive: true });
  const zip = new JSZip();
  for (const [name, data] of Object.entries(files)) {
    writeFileSync(path.join(out, name), data);
    zip.file(`Outlook test kit ${KIT}/${name}`, data);
  }
  writeFileSync(`${out}.zip`, await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" }));
  // For looking at the email in a browser; not part of what the helper gets.
  writeFileSync(`${out}-preview.html`, (input.windows ?? input).htmlCid);
  console.log(`wrote ${Object.keys(files).join(", ")} to ${out} and ${out}.zip`);
}
main();
