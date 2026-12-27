import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import styles from "./preview-banner.module.css";

async function exitPreview() {
  "use server";
  (await draftMode()).disable();
  redirect("/");
}

export async function PreviewBanner() {
  const { isEnabled } = await draftMode();
  if (!isEnabled) return null;
  return (
    <aside className={styles.banner} aria-label="Preview">
      <p>You’re previewing unpublished changes.</p>
      <form action={exitPreview}>
        <button type="submit" className="button">Exit preview</button>
      </form>
    </aside>
  );
}
