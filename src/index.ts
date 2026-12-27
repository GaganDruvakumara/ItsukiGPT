import { App } from "@slack/bolt";
import { config } from "dotenv";
import { Groq } from "groq-sdk";
import { readFileSync } from "node:fs";

config();
const groq = new Groq();
const systemPrompt = readFileSync("./src/system.txt", "utf-8");
const systemPromptGift = readFileSync("./src/systemGift.txt", "utf-8");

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
  app.event("app_mention", async ({ event, say, client }) => {
    var userInfo = await client.users.info({ user: event.user! });
    var displayName = userInfo.user?.profile?.display_name;
    var realName = userInfo.user?.profile?.real_name;
    var message = `<@${event.user}> (Display name: ${displayName}, Real name: ${realName}): ${event.text}`;
    await say({
      text: await askGroq(message, systemPrompt),
      thread_ts: event.ts
    })
    });
  app.command("/send-gift", async ({ command, ack, respond, client }) => {
    await ack();
    var giftInfo = await parseGift(command.text, command.user_id, client);
    if(giftInfo === null) {
      await respond({
        text: "You didn't mention a recipient."
      });
    } else {
      var prompt = JSON.stringify({...giftInfo, message: command.text});
      const response = JSON.parse(await askGroq(prompt, systemPromptGift));
      var message = response.introduction + `\n> ${command.text}\n` + response.reaction + `\n\nFrom <@${giftInfo.senderInfo.userId}>`;
      await sendDM(giftInfo.recipentInfo.userId, message);
      await respond({
        text: `Gift note sent to <@${giftInfo.recipentInfo.userId}>!\n${message}`
      });
    }
  });
  app.message(/\bRDEs?\b/i, async ({ message, say, client }) => {
    await keywordHandler("rde", { message, say, client });
  });
  app.message(/\bSu+a+\b/i, async ({ message, say, client }) => {
    await keywordHandler("sua", { message, say, client });
  });
  app.message(/\bGoo+d\s+Ki+d\b/i, async ({ message, say, client }) => {
    await keywordHandler("gk", { message, say, client });
  });
  app.message(/\bBri+ck+\b/i, async ({ message, say, client }) => {
    await keywordHandler("brick", { message, say, client });
  });
  app.message(/\bBri+ck+s+\b/i, async ({ message, say, client }) => {
    await keywordHandler("bricks", { message, say, client });
  });
  app.message(/\bBri+ck+ed+\b/i, async ({ message, say, client }) => {
    await keywordHandler("bricked", { message, say, client });
  });

  await app.start(process.env.PORT || 3000);
  console.log("EatsukiGPT is running!");
})();


async function askGroq(prompt: string, system: string) {
  const response = await groq.chat.completions.create({
    model: "openai/gpt-oss-120b",
    temperature: 0.7,
    messages: [
      {
        role: "system",
        content: system,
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
  } else if(keyword === "sua") {
    await say({
          text: "<@U0ALTA6A23F> Someone mentioned Sua!",
          thread_ts: message.ts
      });
    await client.reactions.add({
      channel: message.channel,
      timestamp: message.ts,
      name: "sua"
    });
  } else if(keyword === "gk") {
    await say({
          text: "<@U098EVBAAEN> Someone mentioned Good Kid!",
          thread_ts: message.ts
      });
    await client.reactions.add({
      channel: message.channel,
      timestamp: message.ts,
      name: "joseph-fu"
    });
  } else if(keyword === "brick") {
    await say({
          text: "<@U07PXU0657B> Someone mentioned Bricks!",
          thread_ts: message.ts
      });
    await client.reactions.add({
      channel: message.channel,
      timestamp: message.ts,
      name: "kate-brick"
    });
  } else if(keyword === "bricks") {
    await say({
          text: "<@U07PXU0657B> Someone mentioned Bricks!",
          thread_ts: message.ts
      });
    await client.reactions.add({
      channel: message.channel,
      timestamp: message.ts,
      name: "katebricks"
    });
  } else if(keyword === "bricked") {
    await say({
          text: "<@U098EVBAAEN>! <@" + message.user.id + "> said they're bricked :fear:",
          thread_ts: message.ts
      });
    await client.reactions.add({
      channel: message.channel,
      timestamp: message.ts,
      name: "joseph-fu"
    });
  }
}

async function getUserInfo(userId: string, client: any) {
  const userInfo = await client.users.info({ user: userId });
  var displayName = userInfo.user.profile.display_name || userInfo.user.real_name;
  var realName = userInfo.user.real_name;
  var pfpUrl = userInfo.user.profile.image_512;
  var pronouns = userInfo.user.profile.pronouns || "";
  return { userId, displayName, realName, pfpUrl, pronouns };
}

async function parseGift(text: string, senderId: string, client: any) {
  var splitText = text.match(/<@([^|<>]+)\|([^|<>]+)>/); // sum regex stuff that I barely understand :sob:
  if(!splitText) return null;
  else {
    var recipentId = splitText[1];
    var senderInfo = await getUserInfo(senderId, client);
    var recipentInfo = await getUserInfo(recipentId!, client);
    
    return { senderInfo, recipentInfo };
  }
}

async function sendDM(userId: string, message: string) {
  const dm = app.client.conversations.open({ users: userId });
  await app.client.chat.postMessage({
    channel: (await dm).channel?.id!,
    text: message
  });
}