import "dotenv/config";

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const SECRET = process.env.TELEGRAM_WEBHOOK_SECRET ?? "";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

if (!TOKEN) {
  console.error("TELEGRAM_BOT_TOKEN is missing in .env");
  process.exit(1);
}

let offset = 0;

async function poll() {
  try {
    const res = await fetch(
      `https://api.telegram.org/bot${TOKEN}/getUpdates?offset=${offset}&timeout=25`,
      { signal: AbortSignal.timeout(35000) }
    );
    const data = await res.json();

    if (data.ok && Array.isArray(data.result)) {
      for (const update of data.result) {
        offset = update.update_id + 1;
        const fromId = update.message?.from?.id;
        const text = update.message?.text ?? (update.message?.photo ? "[PHOTO]" : "[OTHER]");
        console.log(`[TG] Update #${update.update_id} from ${fromId}: ${text}`);

        const webhookRes = await fetch(`${APP_URL}/api/telegram/webhook`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Telegram-Bot-Api-Secret-Token": SECRET,
          },
          body: JSON.stringify(update),
        });
        const replyData = await webhookRes.json();
        console.log("[TG] Bot reply:", replyData.reply ?? replyData);
      }
    }
  } catch (err) {
    console.error("[TG] Polling error:", err instanceof Error ? err.message : err);
    await new Promise((r) => setTimeout(r, 3000));
  }

  setImmediate(poll);
}

console.log(`Telegram local polling started for ${APP_URL}/api/telegram/webhook`);
console.log("Open @kanzacollection_admin_bot on Telegram and send a product photo to test!");
poll();
