const crypto = require('crypto');

// 1. Our Master Key (Must perfectly match the one in our backend)
const ENCRYPTION_KEY = Buffer.from(
    process.env.ENCRYPTION_KEY || '8f434346648f6b96b34d283c79a40552d4b9671d2b8b9813589b9104c86b35d5',
    'hex'
);

// 2. Paste the encrypted string straight from your MySQL Database here!
// (It will look something like: "b3f4...:a9c2...")
const encryptedDataFromDB = "PASTE_YOUR_ENCRYPTED_STRING_HERE";

function decryptEvidence(encryptedText) {
    try {
        console.log("Starting manual AES-256-CBC Decryption...");
        
        // Split the IV (Initialization Vector) and the encrypted content
        const parts = encryptedText.split(':');
        const iv = Buffer.from(parts.shift(), 'hex');
        const encryptedContent = parts.join(':');

        // Initialize the Decipher tool with our Master Key and IV
        const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
        
        // Decrypt the text
        let decrypted = decipher.update(encryptedContent, 'hex', 'utf8');
        decrypted += decipher.final('utf8');

        console.log("\n✅ Decryption Successful!\n");
        console.log("--- DECRYPTED CONTENT ---");
        // Print the first 500 characters so it doesn't flood the terminal if it's a huge image
        console.log(decrypted.substring(0, 500) + (decrypted.length > 500 ? '...\n\n[Content truncated for terminal readability]' : ''));
        console.log("-------------------------\n");
    } catch (error) {
        console.error("\n❌ Decryption Failed. Did you paste the correct string? Error:", error.message);
    }
}

if (encryptedDataFromDB !== "PASTE_YOUR_ENCRYPTED_STRING_HERE") {
    decryptEvidence(encryptedDataFromDB);
} else {
    console.log("⚠️ Please open this file (decrypt_tool.js) and paste the encrypted string from your database into line 10.");
}
