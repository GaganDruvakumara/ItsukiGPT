import { App } from "@slack/bolt";
import { config } from "dotenv";
import { Groq } from "groq-sdk";
import { readFileSync } from "node:fs";

config();
const groq = new Groq();
const systemPrompt = readFileSync("./src/system.txt", "utf-8");

const app = new App({
  token: process.env.SLACK_BOT_TOKEN!,
  signingSecret: process.env.SLACK_SIGNING_SECRET!
});


(async () => {
  app.event("member_joined_channel", async ({ event, say }) => {
    if(event.channel === process.env.CHANNEL_ID) {
      console.log(`User <@${event.user}> joined the channel.`);
      await say(`<@${event.user}> welcome to Gagan's playground!`);
    } else if(event.channel === process.env.CHANNEL_ID_PC) {
      console.log(`User <@${event.user}> joined the other channel.`);
      await say(`<@${event.user}> welcome Gagan's Gremlin Cave! You are now one of his gremlins :>`);
    }
  });
  app.event("app_mention", async ({ event, say }) => {
    console.log(`Received app mention from <@${event.user}>: ${event.text}`);
    await say({
      text: await askGroq(event.text),
      thread_ts: event.ts
    })
    });
  app.message(/\bRDEs?\b/i, async ({ message, say, client }) => {
    await keywordHandler("rde", { message, say, client });
  });

  await app.start(process.env.PORT || 3000);
  console.log("EatsukiGPT is running!");
})();


async function askGroq(prompt: string) {
  const response = await groq.chat.completions.create({
    model: "openai/gpt-oss-20b",
    messages: [
      {
        role: "system",
        content: systemPrompt,
      },
      {
        role: "user",
        content: prompt
      }
    ]
  });
  return response.choices[0]?.message.content ?? "";
}

async function keywordHandler(keyword: string, { message, say, client }: { message: any, say: any, client: any }) {
  if(keyword === "rde") {
    await say({
          text: "<@U0ALTPA0JES> Someone mentioned RDEs!",
          thread_ts: message.ts
      });
    await client.reactions.add({
      channel: message.channel,
      timestamp: message.ts,
      name: "rde"
    });
  }
}