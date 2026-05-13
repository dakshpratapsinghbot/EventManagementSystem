const crypto = require("crypto");
const User = require("../models/User");

const tokenSecret = process.env.TOKEN_SECRET || "dev-token-secret-change-me";

function base64Url(input) {
  return Buffer.from(input).toString("base64url");
}

function signPayload(payload) {
  return crypto.createHmac("sha256", tokenSecret).update(payload).digest("base64url");
}

function createToken(user) {
  const payload = base64Url(
    JSON.stringify({
      sub: user._id.toString(),
      role: user.role,
      exp: Date.now() + 1000 * 60 * 60 * 24,
    })
  );
  return `${payload}.${signPayload(payload)}`;
}

function readToken(token) {
  if (!token || !token.includes(".")) {
    return null;
  }

  const [payload, signature] = token.split(".");
  if (signature !== signPayload(payload)) {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.exp || data.exp < Date.now()) {
      return null;
    }
    return data;
  } catch (error) {
    return null;
  }
}

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const payload = readToken(token);

  if (!payload) {
    return res.status(401).json({ message: "Please log in to continue." });
  }

  try {
    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ message: "Your session is no longer valid." });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not verify your session." });
  }
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({ message: "You do not have permission for this action." });
    }
    next();
  };
}

module.exports = {
  createToken,
  requireAuth,
  requireRole,
};
