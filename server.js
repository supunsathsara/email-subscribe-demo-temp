const express = require("express");
const nodemailer = require("nodemailer");
const cors = require("cors");
require("dotenv").config();
const axios = require("axios");

const app = express();
const PORT = process.env.PORT || 3001;

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = ['http://localhost:3000', 'http://127.0.0.1:3000'];
    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  preflightContinue: false,
  optionsSuccessStatus: 200
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Nodemailer setup
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD
  }
});

// Root route
app.get("/", (req, res) => {
  res.json({ 
    message: "DEV@Deakin Server is running!", 
    status: "active",
    timestamp: new Date().toISOString()
  });
});

// ✅ Mail Subscription Route
app.post("/subscribe", async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ success: false, message: "Email is required." });
  }

  console.log("✅ Received email:", email);

  const mailOptions = {
    from: process.env.GMAIL_USER,
    to: email,
    subject: "Welcome to DEV@Deakin!",
    text: "Thanks for subscribing to DEV@Deakin!",
    html: `
      <h2>Welcome to DEV@Deakin!</h2>
      <p>Thank you for subscribing to our newsletter.</p>
      <p>You'll receive the latest updates about development, tutorials, and community news.</p>
      <p>Best regards,<br>The DEV@Deakin Team</p>
    `
  };

  const openaiApiKey = process.env.OPENAI_API_KEY;

  if (!openaiApiKey) {
    console.log("❌ OpenAI Key not loaded.");
  } else {
    console.log("🧠 OpenAI Key Loaded:", true);
  }

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("📧 Email sent successfully:", info.messageId);
    return res.json({ 
      success: true, 
      message: "Welcome email sent successfully!",
      messageId: info.messageId
    });
  } catch (error) {
    console.log("🔍 Full Email Error:", error);
    console.error("❌ Email Error:", error.message);
    
    // Provide specific error messages
    if (error.code === 'EAUTH') {
      return res.status(500).json({ 
        success: false, 
        message: "Email authentication failed. Please check your Gmail credentials and app password.",
        details: "Make sure you're using an App Password, not your regular Gmail password."
      });
    } else if (error.code === 'EENVELOPE') {
      return res.status(500).json({ 
        success: false, 
        message: "Invalid email address provided."
      });
    }
    
    return res.status(500).json({ 
      success: false, 
      message: "Failed to send email. Please try again later.",
      error: error.message 
    });
  }
});

// ✅ GPT Assistant Route
app.post("/ask", async (req, res) => {
  const { prompt } = req.body;

  if (!prompt) {
    return res.status(400).json({ success: false, message: "Prompt is required." });
  }

  try {
    const response = await axios.post(
      "https://api.openai.com/v1/chat/completions",
      {
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
      },
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
      }
    );

    const reply = response.data.choices[0].message.content;
    console.log("🤖 GPT reply:", reply);
    res.json({ success: true, reply });
  } catch (error) {
    console.error("❌ GPT Error:", error.response?.data || error.message);
    res.status(500).json({ success: false, message: "GPT request failed." });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
  console.log("� Gmail User:", process.env.GMAIL_USER);
  console.log("🔐 Gmail App Password:", process.env.GMAIL_APP_PASSWORD ? "✅ Set" : "❌ Not Set");
  console.log("🧠 OpenAI Key Loaded:", !!process.env.OPENAI_API_KEY);
  console.log("✅ Server is ready to accept requests!");
  
  // Keep-alive message every 30 seconds
  setInterval(() => {
    console.log(`💓 Server heartbeat - ${new Date().toLocaleTimeString()}`);
  }, 30000);
});
