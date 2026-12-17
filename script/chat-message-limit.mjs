export const CHAT_MESSAGE_LIMIT=250;
export const chatMessageLength=text=>[...text.normalize("NFC").trim()].length;
