import sodium from 'libsodium-wrappers';

// Initialize sodium
await sodium.ready;

export class EncryptionService {
  // Generate a new key pair for E2E encryption
  static generateKeyPair() {
    const keyPair = sodium.crypto_box_keypair();
    return {
      publicKey: sodium.to_base64(keyPair.publicKey),
      privateKey: sodium.to_base64(keyPair.privateKey)
    };
  }

  // Encrypt a message for a recipient
  static encrypt(message, recipientPublicKey, senderPrivateKey) {
    const recipientPubKeyUint = sodium.from_base64(recipientPublicKey);
    const senderPrivKeyUint = sodium.from_base64(senderPrivateKey);
    
    const messageUint = sodium.from_string(message);
    const nonce = sodium.randombytes_buf(sodium.crypto_box_NONCEBYTES);
    
    const encrypted = sodium.crypto_box_easy(messageUint, nonce, recipientPubKeyUint, senderPrivKeyUint);
    
    return {
      encrypted: sodium.to_base64(encrypted),
      nonce: sodium.to_base64(nonce)
    };
  }

  // Decrypt a message
  static decrypt(encryptedMessage, nonce, senderPublicKey, recipientPrivateKey) {
    const encryptedUint = sodium.from_base64(encryptedMessage);
    const nonceUint = sodium.from_base64(nonce);
    const senderPubKeyUint = sodium.from_base64(senderPublicKey);
    const recipientPrivKeyUint = sodium.from_base64(recipientPrivateKey);
    
    const decrypted = sodium.crypto_box_open_easy(encryptedUint, nonceUint, senderPubKeyUint, recipientPrivKeyUint);
    return sodium.to_string(decrypted);
  }

  // Generate a random key for symmetric encryption (group chats)
  static generateSymmetricKey() {
    const key = sodium.randombytes_buf(sodium.crypto_secretbox_KEYBYTES);
    return sodium.to_base64(key);
  }

  // Encrypt with symmetric key
  static symmetricEncrypt(message, key) {
    const messageUint = sodium.from_string(message);
    const nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
    const keyUint = sodium.from_base64(key);
    
    const encrypted = sodium.crypto_secretbox_easy(messageUint, nonce, keyUint);
    
    return {
      encrypted: sodium.to_base64(encrypted),
      nonce: sodium.to_base64(nonce)
    };
  }

  // Decrypt with symmetric key
  static symmetricDecrypt(encryptedMessage, nonce, key) {
    const encryptedUint = sodium.from_base64(encryptedMessage);
    const nonceUint = sodium.from_base64(nonce);
    const keyUint = sodium.from_base64(key);
    
    const decrypted = sodium.crypto_secretbox_open_easy(encryptedUint, nonceUint, keyUint);
    return sodium.to_string(decrypted);
  }

  // Hash for verification
  static hash(data) {
    const hash = sodium.crypto_generichash(32, sodium.from_string(data));
    return sodium.to_base64(hash);
  }
}

export default EncryptionService;
