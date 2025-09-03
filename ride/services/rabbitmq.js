// rabbitmq.js
require("dotenv").config();
const amqp = require("amqplib");
const RABBITMQ_URL = process.env.RABBIT_URL;
console.log("RABBIT_URL:", process.env.RABBIT_URL);
let connection, channel;

async function connect() {
  if (channel) return channel;

  try {
    connection = await amqp.connect(RABBITMQ_URL);

    connection.on("error", (err) => {
      console.error("❌ RabbitMQ connection error:", err.message);
      connection = null;
      channel = null;
    });

    connection.on("close", () => {
      console.warn("⚠️ RabbitMQ connection closed. Reconnecting...");
      connection = null;
      channel = null;
      setTimeout(connect, 5000); // retry after 5 sec
    });

    channel = await connection.createChannel();
    console.log("✅ Connected to RabbitMQ");

    return channel;
  } catch (err) {
    console.error("❌ RabbitMQ connect error:", err.message);
    setTimeout(connect, 5000); // retry on failure
  }
}

// Producer
async function publishToQueue(queueName, data) {
  if (!channel) await connect();
  await channel.assertQueue(queueName, { durable: true });

  const payload = typeof data === "string" ? data : JSON.stringify(data);

  channel.sendToQueue(queueName, Buffer.from(payload), { persistent: true });
  console.log(`📤 Sent to ${queueName}:`, payload);
}

// Consumer
async function subscribeToQueue(queueName, callback) {
  if (!channel) await connect();
  await channel.assertQueue(queueName, { durable: true });

  channel.consume(queueName, async (message) => {
    if (!message) return;

    try {
      const content = message.content.toString();
      let parsed;
      try {
        parsed = JSON.parse(content);
      } catch {
        parsed = content; // fallback for plain strings
      }

      await callback(parsed);
      channel.ack(message);
    } catch (err) {
      console.error("❌ Error processing message:", err);
      channel.nack(message, false, true); // requeue on error
    }
  });

  console.log(`👂 Subscribed to ${queueName}`);
}

module.exports = {
  connect,
  publishToQueue,
  subscribeToQueue,
};
